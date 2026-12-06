import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addRestaurant, addTag, backupText, collectPlaces, distanceMeters, eligiblePlaces,
  filterChoices, groupVisits, inspectEligibility, koreaDate, newState, parseBackup, pickPlace, recentStart,
  recordVisit, sortPlaces, updatePlace, updateSettings, walkMinutes
} from '../js/core.js';
import { reward } from '../js/bones.js';
import { recommendationLines, recommendationLine } from '../js/texts.js';
import { lunchPlaces } from './fixtures.mjs';

const ids = places => places.map(place => place.id);
const all = state => collectPlaces(lunchPlaces, state);
const today = '2026-12-07';

test('Korean date at midnight and recent weekday boundaries', () => {
  assert.equal(koreaDate(new Date('2026-12-06T14:59:59Z')), '2026-12-06');
  assert.equal(koreaDate(new Date('2026-12-06T15:00:00Z')), today);
  assert.equal(recentStart('2027-01-04', 5), '2026-12-29');
  assert.equal(recentStart('2026-03-01', 1), '2026-02-27');
  assert.equal(recentStart('2026-03-01', 0), null);
  assert.equal(recentStart('2026-03-01', 1.5), null);
  assert.equal(recentStart('2024-03-01', 2), '2024-02-29');
});

test('Haversine meters, walk rounding and unknown coordinates', () => {
  assert.equal(distanceMeters({ lat: 0, lng: 0 }, { lat: 0, lng: 0 }), 0);
  assert.ok(Math.abs(distanceMeters({ lat: 0, lng: 0 }, { lat: 0, lng: 1 }) - 111195) < 1);
  assert.equal(walkMinutes(300), 5);
  assert.equal(walkMinutes(301), 6);
  assert.equal(walkMinutes(0), 0);
  assert.equal(distanceMeters(lunchPlaces[0], lunchPlaces[2]), null);
  assert.equal(walkMinutes(null), null);
});

test('unions inside groups, intersections across groups and inclusive distance', () => {
  const places = all(newState());
  const bound = places[0].distance;
  assert.deepEqual(ids(eligiblePlaces(places, {
    category: ['면', '백반정식'], price: ['만원이하'], area: ['경복궁역'], situation: ['혼밥']
  })), ['fixture-noodles']);
  assert.deepEqual(ids(eligiblePlaces(places, { maxDistance: bound })), ['fixture-noodles']);
  assert.deepEqual(ids(eligiblePlaces(places, { maxDistance: bound - 1 })), []);
  assert.deepEqual(ids(eligiblePlaces(places, { search: '  국숫집 ' })), ['fixture-noodles']);
  assert.deepEqual(ids(eligiblePlaces(places, { condition: ['해장'] })), []);
});

test('recent visits cover the cutoff and weekends without blocking future records', () => {
  let state = newState();
  for (const [i, date] of ['2026-12-06', '2026-12-08', '2026-12-03'].entries()) {
    state = recordVisit(state, lunchPlaces[i], date, '2026-12-09', 'event-' + i).state;
  }
  const places = all(state);
  assert.deepEqual(ids(eligiblePlaces(places, { recentDays: 2 }, today)), ['fixture-rice', 'fixture-cafe']);
  assert.deepEqual(ids(eligiblePlaces(places, { recentDays: 0 }, today)), ids(places));
});

test('recommendation diagnostics count each step and report all exclusion reasons', () => {
  const passing = { ...all(newState())[0], personalTags: ['또 갈 곳'] };
  const failures = {
    hidden: { hidden: true }, category: { category: '한식' }, price: { price: '1-1.5만' },
    area: { area: '서촌' }, tags: { tags: [] }, coordinates: { distance: null },
    distance: { distance: 501 }, recent: { datesVisited: [today] }
  };
  const places = [
    passing,
    ...Object.entries(failures).map(([id, changes]) => ({ ...passing, ...changes, id })),
    { ...passing, hidden: true, distance: null, datesVisited: [today], id: 'multiple' }
  ];
  const filters = {
    category: ['면'], price: ['만원이하'], area: ['경복궁역'],
    situation: ['혼밥'], personal: ['또 갈 곳'], maxDistance: 500, recentDays: 2
  };
  const inspection = inspectEligibility(places, filters, today);
  assert.equal(inspection.total, 10);
  assert.deepEqual(inspection.stages, [
    ['hidden', 8], ['search', 8], ['category', 7], ['price', 6], ['area', 5],
    ['tags', 4], ['coordinates', 3], ['distance', 2], ['recent', 1]
  ]);
  assert.deepEqual(ids(inspection.candidates), ids(eligiblePlaces(places, filters, today)));
  assert.deepEqual(ids(inspection.candidates), [passing.id]);
  assert.deepEqual(inspection.excluded.map(({ place, reasons }) => [place.id, reasons]), [
    ...Object.keys(failures).map(id => [id, [id]]),
    ['multiple', ['hidden', 'coordinates', 'recent']]
  ]);
  const noDistanceLimit = inspectEligibility(places, { ...filters, maxDistance: null }, today);
  assert.ok(ids(noDistanceLimit.candidates).includes('coordinates'));
  assert.ok(ids(noDistanceLimit.candidates).includes('distance'));
});

test('location, personal tags, hidden restaurants and distinct sorts', () => {
  let state = addTag(newState(), '#또 갈 곳');
  state = updatePlace(state, lunchPlaces[1].id, { rating: 5, tags: ['또 갈 곳'] });
  state = recordVisit(state, lunchPlaces[1], today, today, 'event-1').state;
  let places = all(state);
  assert.deepEqual(ids(eligiblePlaces(places, { personal: ['또 갈 곳'] })), ['fixture-rice']);
  assert.deepEqual(filterChoices(places, state.tags).personal, ['또 갈 곳']);
  assert.equal(sortPlaces(places, 'rating')[0].id, 'fixture-rice');
  assert.equal(sortPlaces(places, 'visited')[0].id, 'fixture-rice');
  assert.equal(sortPlaces(places, 'distance')[0].id, 'fixture-noodles');
  state = updateSettings(state, { origin: '서촌' });
  assert.equal(sortPlaces(all(state), 'distance')[0].id, 'fixture-rice');
  state = updatePlace(state, lunchPlaces[1].id, { hidden: true });
  places = all(state);
  assert.deepEqual(ids(eligiblePlaces(places)), ['fixture-noodles', 'fixture-cafe']);
});

test('reroll skips last among multiple candidates and handles empty or singleton', () => {
  const places = all(newState());
  assert.equal(pickPlace(places, places[0].id, 0).id, places[1].id);
  assert.equal(pickPlace(places, places[0].id, 0.999).id, places[2].id);
  assert.equal(pickPlace([places[0]], places[0].id, 0).id, places[0].id);
  assert.equal(pickPlace([], null, 0), null);
});

test('multiple visits and today-only reward across days and meadow collection', () => {
  const entries = new Map();
  globalThis.localStorage = {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value)
  };
  try {
    let state = newState();
    const first = recordVisit(state, lunchPlaces[0], today, today, 'first');
    state = first.state;
    assert.deepEqual(first.reward, ['lunch:' + today, 10, '점심 기록']);
    assert.equal(reward(...first.reward), true);
    const second = recordVisit(state, lunchPlaces[1], today, today, 'second');
    assert.equal(second.reward, null);
    assert.equal(reward(...first.reward), false);
    const old = recordVisit(second.state, lunchPlaces[0], '2026-12-06', today, 'old');
    assert.equal(old.reward, null);
    assert.equal(recordVisit(old.state, lunchPlaces[0], '2026-12-08', today, 'future'), null);
    assert.equal(recordVisit(old.state, lunchPlaces[0], today, today, 'first'), null);
    assert.equal(groupVisits(old.state.visits).days[0].visits.length, 2);
    assert.equal(groupVisits(old.state.visits).frequent[0].count, 2);
    const ledger = JSON.parse(entries.get('kolong-bones'));
    assert.equal(ledger.pending.length, 1);
    entries.set('kolong-bones', JSON.stringify({ pending: [], paid: [ledger.pending[0].id] }));
    const restored = parseBackup(backupText(old.state));
    assert.equal(recordVisit(restored, lunchPlaces[0], today, today, 'third').reward, null);
    assert.equal(reward(...first.reward), false);
    const later = '2026-12-08';
    assert.equal(reward(...recordVisit(restored, lunchPlaces[0], later, later, 'later').reward), true);
  } finally {
    delete globalThis.localStorage;
  }
});

test('local data and backup round trip and damaged files are rejected', () => {
  let state = addTag(newState(), '다시 갈 곳');
  state = addRestaurant(state, { name: '  내 식당 ', category: '한식', price: '만원이하', area: '서촌',
    lat: '', lng: '' }, 'personal-place');
  assert.ok(state);
  assert.equal(state.added[0].name, '내 식당');
  assert.equal(state.added[0].kakaoUrl, '');
  assert.equal(state.added[0].lat, null);
  assert.equal(addRestaurant(state, { ...state.added[0], lat: 91, lng: 1 }, 'bad'), null);
  assert.equal(addRestaurant(state, { ...state.added[0], lat: 37, lng: '' }, 'bad'), null);
  state = updatePlace(state, 'personal-place', { tags: ['다시 갈 곳'], memo: '한글 메모', rating: 4, hidden: true });
  state = updateSettings(state, { recentDays: 0 });
  state = recordVisit(state, state.added[0], today, today, 'a-visit').state;
  const serialized = backupText(state);
  assert.deepEqual(parseBackup(serialized), state);
  const envelope = JSON.parse(serialized);
  for (const broken of [
    '!', '{}', JSON.stringify({ ...envelope, version: 2 }),
    serialized.replace('2026-12-07', '2026-02-30'),
    serialized.replace('personal-place', '__proto__'),
    JSON.stringify({ ...envelope, state: { ...state, settings: { ...state.settings, recentDays: -1 } } }),
    JSON.stringify({ ...envelope, state: { ...state, visits: [...state.visits, ...state.visits] } })
  ]) assert.equal(parseBackup(broken), null);
  assert.deepEqual(parseBackup(serialized), state);
});

test('Korong lines are distinct in wording and ending and unadorned', () => {
  assert.ok(recommendationLines.length >= 6);
  assert.equal(new Set(recommendationLines).size, recommendationLines.length);
  assert.equal(new Set(recommendationLines.map(line => line.split(' ').at(-1))).size, recommendationLines.length);
  for (const line of recommendationLines) {
    assert.match(line, /[가-힣]/);
    assert.doesNotMatch(line, /[—–]|\p{Extended_Pictographic}|물론이죠|좋은 질문|결론적으로/u);
  }
  assert.notEqual(recommendationLine(0), recommendationLine(1));
  assert.equal(recommendationLine(recommendationLines.length), recommendationLine(0));
});
