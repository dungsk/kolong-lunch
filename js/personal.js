import { el } from './ui.js';
import { AREA_NAMES, CATEGORIES, MAX_RECENT_DAYS, ORIGIN_LABELS, PRICES, PRICE_LABELS } from './core.js';
import { action, card, empty, field, muted, row, select } from './controls.js';

const submitButton = text => el('button', { type: 'submit', className: 'btn' }, text);
const options = (values, labels = {}) => values.map(value => [value, labels[value] ?? value]);
const prevent = fn => event => { event.preventDefault(); fn(); };
const heading = (text, back) => el('div', { className: 'page-heading' },
  el('h2', {}, text), back ? action('돌아가기', back, { style: 'plain small' }) : null);

export function detailView({ place, facts, maps, tags, today, actions }) {
  const date = el('input', { id: 'visit-date', type: 'date', max: today, value: today, required: true });
  const memo = el('textarea', { id: 'place-memo', value: place.memo, maxLength: 1000, rows: 3 });
  const rating = select('place-rating', [['', '평점 없음'], ...[1, 2, 3, 4, 5].map(value => [String(value), value + '점'])],
    String(place.rating ?? ''));
  const checks = tags.map(tag => [tag, el('input', { type: 'checkbox', checked: place.personalTags.includes(tag) })]);
  const tag = el('input', { id: 'new-tag', maxLength: 31, placeholder: '예: 또 갈 곳' });
  return el('div', { className: 'page-stack' }, heading(place.name, actions.back),
    card(facts, maps,
      el('form', { className: 'fields visit-form', onsubmit: prevent(() => actions.visit(place, date.value)) },
        field('방문 날짜', date), submitButton('여기 갔어'))),
    card(el('h3', {}, '내 태그와 메모'),
      el('form', { className: 'fields', onsubmit: prevent(() => actions.save({
        memo: memo.value, rating: rating.value ? Number(rating.value) : null,
        tags: checks.filter(([, input]) => input.checked).map(([value]) => value)
      }, tag.value)) },
        field('내 메모', memo), field('내 평점', rating),
        checks.length ? el('fieldset', {}, el('legend', {}, '붙일 태그'),
          el('div', { className: 'chips check-tags' }, ...checks.map(([value, input]) =>
            el('label', { className: 'lunch-chip' }, input, el('span', {}, '#' + value))))) : null,
        field('새 태그', tag), muted('새 태그는 저장하면 이 식당에도 붙어요.'),
        row(submitButton('내 정보 저장'), action('숨기기', actions.hide, { style: 'plain small' })))));
}

export function addView({ actions }) {
  const name = el('input', { id: 'new-name', required: true, maxLength: 100 });
  const category = select('new-category', options(CATEGORIES), CATEGORIES[0]);
  const price = select('new-price', options(PRICES, PRICE_LABELS), '확인필요');
  const area = select('new-area', options(AREA_NAMES), '경복궁역');
  const coordinate = (id, min, max) => el('input', { id, type: 'number', inputMode: 'decimal', step: 'any', min, max });
  const lat = coordinate('new-lat', -90, 90);
  const lng = coordinate('new-lng', -180, 180);
  return el('div', { className: 'page-stack' }, heading('식당 추가', actions.back),
    card(el('form', { className: 'fields', onsubmit: prevent(() => actions.save({
      name: name.value, category: category.value, price: price.value, area: area.value, lat: lat.value, lng: lng.value
    })) },
      field('식당 이름', name), field('종류', category), field('가격대', price), field('동네', area),
      el('div', { className: 'two' }, field('위도', lat), field('경도', lng)),
      muted('좌표 없이도 저장할 수 있어요. 거리는 미상으로 표시해요.'),
      row(submitButton('식당 저장')))));
}

export function visitsView({ days, frequent, placeById, open }) {
  const link = (id, name) => placeById.has(id)
    ? el('button', { type: 'button', className: 'lunch-place-link', onclick: () => open(placeById.get(id)) }, name)
    : name;
  return el('div', { className: 'page-stack' }, heading('방문 기록'),
    card(el('h3', {}, '자주 간 곳'),
      frequent.length ? el('ul', { className: 'visits-list' }, ...frequent.map(({ id, name, count }) =>
        el('li', {}, link(id, name), el('span', {}, count + '번')))) : empty('아직 기록한 점심이 없어요.')),
    card(el('h3', {}, '날짜별 기록'),
      days.length ? el('div', { id: 'visit-days' }, ...days.map(({ date, visits }) =>
        el('section', { className: 'visit-day' }, el('h4', {}, date), el('ul', { className: 'visits-list' },
          ...visits.map(visit => el('li', {}, link(visit.restaurantId, visit.name))))))) : empty('식당에서 여기 갔어를 누르면 날짜별로 모아 볼 수 있어요.')));
}

export function settingsView({ settings, hidden, pendingRestore, actions }) {
  const draft = () => actions.draft({ recentDays: recent.value, origin: origin.value });
  const recent = el('input', { id: 'recent-days', type: 'number', inputMode: 'numeric',
    value: settings.recentDays, min: 0, max: MAX_RECENT_DAYS, required: true, oninput: draft });
  const origin = select('distance-origin', options(AREA_NAMES, ORIGIN_LABELS), settings.origin, draft);
  const backup = el('input', { id: 'backup-file', type: 'file', accept: '.json,application/json',
    onchange: event => { const file = event.target.files[0]; if (file) actions.inspect(file); } });
  return el('div', { className: 'page-stack' }, heading('설정'),
    card(el('h3', {}, '추천 조건'),
      el('form', { className: 'fields', onsubmit: prevent(() =>
        actions.settings({ recentDays: Number(recent.value), origin: origin.value })) },
        field('최근 방문 제외 (평일 수)', recent),
        muted('오늘부터 월요일~금요일을 세요. 공휴일은 따로 빼지 않아요. 0이면 최근 방문도 추천해요.'),
        field('거리 기준점', origin), row(submitButton('추천 조건 저장')))),
    card(el('h3', {}, '숨긴 식당'), hidden.length
      ? el('ul', { className: 'visits-list' }, ...hidden.map(place => el('li', {}, place.name,
        action('다시 보이기', () => actions.show(place.id), { style: 'plain small' }))))
      : empty('숨긴 식당이 없어요.')),
    card(el('h3', {}, '내 점심 백업'),
      muted('방문, 메모, 태그, 평점과 직접 추가한 식당은 이 기기에 저장해요.'),
      row(action('JSON 내보내기', actions.export, { style: 'plain' })),
      el('div', { className: 'fields backup-input' }, field('백업 파일 선택', backup)),
      pendingRestore ? el('div', { className: 'confirm', role: 'alert' },
        el('p', {}, '이 파일로 복원하면 이 기기의 점심 기록과 설정을 모두 바꿔요. 바꿀까요?'),
        action('기존 데이터 교체', actions.restore, { style: 'danger small', id: 'restore-confirm' }),
        action('취소', actions.cancel, { style: 'plain small' })) : null));
}
