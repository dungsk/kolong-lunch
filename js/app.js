import { $, toast, saveBlob } from './ui.js';
import { RESTAURANTS } from './restaurants.js';
import {
  addRestaurant, addTag, backupText, collectPlaces, eligiblePlaces, filterChoices, groupVisits,
  inspectEligibility, koreaDate, newState, parseBackup, pickPlace, recordVisit, updatePlace, updateSettings
} from './core.js';
import { recommendationLine } from './texts.js';
import { mapLinks, placeFacts, recommendation, restaurantList } from './browse.js';
import { addView, detailView, settingsView, visitsView } from './personal.js';
import { readState, STATE_KEY, withStateLock, writeState } from './state.js';
import { reward } from './bones.js';

const officialIds = new Set(RESTAURANTS.map(place => place.id));
const tabs = [...document.querySelectorAll('[data-view]')];
const views = tabs.map(tab => tab.dataset.view);
const DEV = new URLSearchParams(location.search).get('dev') === '1';
const today = () => koreaDate(new Date());
const preferred = () => ({ recent: true, maxDistance: null });
let state = newState();
let view = 'recommend';
let lastTab = 'recommend';
let recommendFilters = preferred();
const defaultListFilters = () => ({ sort: 'distance', search: '', maxDistance: null });
let listFilters = defaultListFilters();
const openFilters = new Set();
let selectedId = null;
let previousPick = null;
let recommendationDate = '';
let lineIndex = 0;
let pendingRestore = null;
let readingBackup = 0;
let settingsDraft = null;
let pendingSave = null;

function load() {
  try { state = readState(); $('storage-warning').hidden = true; }
  catch { $('storage-warning').hidden = false; }
}

function navigate(next) {
  if (view === 'settings' && next !== view) {
    settingsDraft = null;
    cancelRestore();
  }
  if (views.includes(next)) lastTab = next;
  view = next;
  render();
  window.scrollTo(0, 0);
  $('view').focus({ preventScroll: true });
}

function detail(place) {
  selectedId = place.id;
  navigate('detail');
}

function add() {
  navigate('add');
}

function filtersChanged(filters, changes, id) {
  const wrapper = $(id);
  const originallyOpen = wrapper.open;
  const button = document.activeElement;
  const activeText = button?.textContent;
  if (originallyOpen) openFilters.add(id);
  else openFilters.delete(id);
  const top = window.scrollY;
  Object.assign(filters, changes);
  render();
  window.scrollTo(0, top);
  const newButton = [...$('view').querySelectorAll('.lunch-chip')].find(node => node.textContent === activeText);
  newButton?.focus({ preventScroll: true });
}

function reroll() {
  previousPick = pickPlace(currentCandidates(), previousPick, Math.random())?.id ?? null;
  lineIndex += 1;
  render();
  ($('reroll') ?? $('view')).focus({ preventScroll: true });
}

function currentFilters() {
  return {
    ...recommendFilters, recentDays: recommendFilters.recent ? state.settings.recentDays : 0
  };
}

function currentCandidates(places = collectPlaces(RESTAURANTS, state), filters = currentFilters()) {
  return eligiblePlaces(places, filters, recommendationDate);
}

function commit(change, { done, restoring = false, queue = false } = {}) {
  if (pendingSave && !queue) return;
  const save = (pendingSave ?? Promise.resolve()).then(() => withStateLock(() => {
    const current = restoring ? state : readState();
    const next = change(current);
    if (!next) return;
    writeState(next);
    state = next;
    $('storage-warning').hidden = true;
    done?.();
    render();
  })).catch(() => {
    toast('이 기기에 저장하지 못했어요.');
  }).finally(() => {
    if (pendingSave === save) pendingSave = null;
  });
  pendingSave = save;
}

function saveSettings(changes) {
  const submittedDraft = settingsDraft;
  commit(current => updateSettings(current, changes), { queue: true, done: () => {
    if (settingsDraft === submittedDraft) settingsDraft = null;
    toast('추천 조건을 저장했어요.');
  } });
}

function visit(place, date = today()) {
  let grant;
  commit(current => {
    const result = recordVisit(current, place, date, today(), crypto.randomUUID());
    if (!result) { toast('오늘이나 지난 날짜를 골라 주세요.'); return null; }
    grant = result.reward;
    return result.state;
  }, { done: () => {
    const rewarded = grant && reward(...grant);
    navigate('visits');
    toast(rewarded ? '점심 기록했어요. 뼈다귀 10개를 물고 왔어요!' : '점심 기록했어요.');
  } });
}

function saveDetails(place, changes, tagInput) {
  commit(current => {
    let next = current;
    if (tagInput.trim()) {
      next = addTag(current, tagInput);
      if (!next) { toast('태그 이름을 1~30자로 적어 주세요.'); return null; }
      const tag = tagInput.trim().replace(/^#+\s*/, '');
      changes.tags = [...new Set([...changes.tags, tag])];
    }
    return updatePlace(next, place.id, changes);
  }, { done: () => toast('내 태그와 메모를 저장했어요.') });
}

function addPlace(input) {
  const id = 'mine-' + crypto.randomUUID();
  commit(current => {
    const next = addRestaurant(current, input, id);
    if (!next) toast('식당 이름을 적어 주세요. 좌표를 넣을 땐 위도와 경도를 둘 다 적어 주세요.');
    return next;
  }, { done: () => { detail({ id }); toast('식당을 추가했어요.'); } });
}

function setHidden(id, hidden) {
  commit(current => updatePlace(current, id, { hidden }), { done: () => {
    if (hidden) navigate(lastTab);
    toast(hidden ? '숨겼어요. 설정에서 다시 보이게 할 수 있어요.' : '목록에 다시 보여요.');
  } });
}

function cancelRestore() {
  pendingRestore = null;
  readingBackup += 1;
}

async function inspectBackup(file) {
  cancelRestore();
  const reading = readingBackup;
  let parsed;
  try { parsed = parseBackup((await file.text()).replace(/^\uFEFF/, '')); } catch { parsed = null; }
  if (reading !== readingBackup || view !== 'settings') return;
  if (!parsed || parsed.added.some(place => officialIds.has(place.id))) {
    toast('읽을 수 없는 점심 백업이에요. 지금 기록은 그대로예요.');
  } else {
    pendingRestore = parsed;
  }
  render();
  if (pendingRestore) $('restore-confirm').focus();
}

function restore() {
  if (!pendingRestore) return;
  const replacement = pendingRestore;
  commit(() => replacement, { restoring: true, done: () => {
    cancelRestore();
    settingsDraft = null;
    recommendFilters = preferred();
    listFilters = defaultListFilters();
    toast('백업에서 내 점심 기록을 가져왔어요.');
  } });
}

function render() {
  const places = collectPlaces(RESTAURANTS, state);
  const date = today();
  if (date !== recommendationDate) {
    previousPick = null;
    recommendationDate = date;
  }
  const placeById = new Map(places.map(place => [place.id, place]));
  const place = placeById.get(selectedId);
  let page;
  let inspection;
  if (view === 'list') {
    listFilters.origin = state.settings.origin;
    page = restaurantList({ places, tags: state.tags, filters: listFilters, actions: {
      filter: change => filtersChanged(listFilters, change, 'list-filters'), detail, add
    } });
  } else if (view === 'detail' && place) {
    page = detailView({ place, today: date, facts: placeFacts(place), maps: mapLinks(place), tags: state.tags, actions: {
      back: () => navigate(lastTab), visit,
      save: (changes, tag) => saveDetails(place, changes, tag), hide: () => setHidden(place.id, true)
    } });
  } else if (view === 'add') {
    page = addView({ actions: { back: () => navigate(lastTab), save: addPlace } });
  } else if (view === 'visits') {
    page = visitsView({ ...groupVisits(state.visits), placeById, open: detail });
  } else if (view === 'settings') {
    page = settingsView({ settings: settingsDraft ?? state.settings, hidden: places.filter(place => place.hidden), pendingRestore, actions: {
      draft: input => { settingsDraft = input; },
      settings: saveSettings,
      show: id => setHidden(id, false),
      export: () => saveBlob(new Blob([backupText(state)], { type: 'application/json' }), 'kolong-lunch-' + date + '.json'),
      inspect: inspectBackup, restore,
      cancel: () => { cancelRestore(); render(); $('backup-file').focus(); }
    } });
  } else {
    const filters = currentFilters();
    if (updateDevView) inspection = inspectEligibility(places, filters, recommendationDate);
    const candidates = inspection?.candidates ?? currentCandidates(places, filters);
    const selected = candidates.find(item => item.id === previousPick) ?? pickPlace(candidates, null, Math.random());
    previousPick = selected?.id ?? null;
    const message = selected ? recommendationLine(lineIndex) : '오늘 점심, 어디서 먹을까요?';
    page = recommendation({
      choices: filterChoices(places, state.tags), filters: { ...recommendFilters, origin: state.settings.origin },
      place: selected, candidateCount: candidates.length, message, recentDays: state.settings.recentDays,
      hasPlaces: places.some(item => !item.hidden), actions: {
        filter: change => filtersChanged(recommendFilters, change, 'recommend-filters'), reroll, detail, visit, add,
        reset: () => { recommendFilters = { ...preferred(), recent: false }; render(); }
      }
    });
  }
  const activeId = document.activeElement?.id;
  $('view').replaceChildren(page);
  if (settingsDraft && ['recent-days', 'distance-origin'].includes(activeId)) $(activeId)?.focus({ preventScroll: true });
  updateDevView?.(inspection ? 'recommend' : view, inspection);
  for (const id of ['recommend-filters', 'list-filters']) {
    const group = $(id);
    if (!group) continue;
    group.open = openFilters.has(id);
    group.addEventListener('toggle', () => {
      if (group.open) openFilters.add(id);
      else openFilters.delete(id);
    });
  }
  for (const tab of tabs) {
    if (tab.dataset.view === lastTab) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
}

const updateDevView = DEV ? (await import('./dev-view.js')).mountDevView($('app')) : null;
for (const tab of tabs) tab.addEventListener('click', () => navigate(tab.dataset.view));
window.addEventListener('storage', event => {
  if (event.key === STATE_KEY || event.key === null) { load(); render(); }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && recommendationDate !== today()) render();
});

load();
render();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
