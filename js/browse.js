import { el } from './ui.js';
import { eligiblePlaces, filterChoices, ORIGIN_LABELS, PRICE_LABELS, sortPlaces } from './core.js';
import { action, card, empty, field, muted, row, select } from './controls.js';

const GROUP_LABELS = {
  category: '종류', price: '가격', area: '동네', situation: '상황', condition: '날씨와 컨디션',
  queue: '줄과 예약', other: '식당 태그', personal: '내 태그'
};
const TAG_LABELS = {
  팀점심: '팀 점심', 빨리: '빨리', 여유있게: '여유 있게', 회식가능: '회식 가능', 손님접대: '손님 접대',
  비오는날: '비 오는 날', 추운날: '추운 날', 더운날: '더운 날', 웨이팅있음: '웨이팅 있음',
  예약가능: '예약 가능', '11시반전에가야': '11시 반 전에 가야', 가볍게: '가볍게', 든든하게: '든든하게'
};
const tagLabel = tag => Object.hasOwn(TAG_LABELS, tag) ? TAG_LABELS[tag] : tag;
const chip = (label, pressed, onclick, title = '') => el('button', {
  className: 'lunch-chip', type: 'button', 'aria-pressed': String(pressed), onclick, title
}, label);

function filterChips(choices, filters, onChange, id, recent, recentDays) {
  const origin = el('span', { className: 'muted' }, ORIGIN_LABELS[filters.origin] + ' 기준');
  return el('div', { className: 'conditions' },
    el('div', { className: 'chips' }, origin, ...[null, 300, 500, 750, 1000].map(value =>
      chip(value === null ? '거리 전체' : value === 1000 ? '1km' : value + 'm',
        (filters.maxDistance ?? null) === value, () => onChange({ maxDistance: value }))),
      ...(recent ? [chip(recentDays ? '최근 방문 제외' : '최근 제외 꺼짐', filters.recent && !!recentDays,
        () => onChange({ recent: !filters.recent }), recentDays ? '' : '설정에서 평일 수를 정할 수 있어요')] : [])),
    el('details', { id, className: 'filter-groups' },
      el('summary', {}, '종류, 가격, 태그 더 보기'),
      ...Object.entries(choices).filter(([, values]) => values.length).map(([group, values]) =>
        el('fieldset', {},
          el('legend', {}, GROUP_LABELS[group]),
          el('div', { className: 'chips' }, ...values.map(value => {
            const chosen = filters[group] ?? [];
            const pressed = chosen.includes(value);
            return chip((group === 'price' ? PRICE_LABELS[value] : tagLabel(value)), pressed, () =>
              onChange({ [group]: pressed ? chosen.filter(item => item !== value) : [...chosen, value] }),
            { 팀점심: '4명 이상', 빨리: '20분 안팎' }[value]);
          })),
          group === 'situation' ? muted('팀 점심은 4명 이상, 빨리는 20분 안팎이에요.') : null))));
}

export function mapLinks(place) {
  const maps = [
    [place.kakaoUrl, ['map.kakao.com'], '카카오 지도'],
    [place.naverUrl, ['map.naver.com'], '네이버 지도']
  ];
  const links = maps.flatMap(([value, hosts, label]) => {
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' && !url.username && !url.password && hosts.includes(url.hostname)) {
        return [el('a', { href: url.href, target: '_blank', rel: 'noopener noreferrer' }, label)];
      }
    } catch { /* A catalogue entry can omit either map. */ }
    return [];
  });
  return links.length ? el('div', { className: 'map-links' }, ...links) : null;
}

export function placeFacts(place) {
  const where = place.distance === null ? '거리 미상' : place.distance < 1000
    ? Math.round(place.distance) + 'm' : (place.distance / 1000).toFixed(1) + 'km';
  return el('div', { className: 'place-facts' },
    el('p', { className: 'place-meta' },
      ...[place.category, PRICE_LABELS[place.price], place.area].map(value => el('span', {}, value))),
    el('p', { className: 'walk-fact' }, where,
      place.minutes === null ? null : ' / 도보 약 ' + place.minutes + '분'),
    place.buildingCoordinates && place.distance !== null ? muted('건물 좌표로 어림한 거리예요.') : null,
    el('p', { className: 'muted' }, place.lastVisit ? '마지막 방문 ' + place.lastVisit : '아직 방문 기록이 없어요.'),
    place.rating ? muted('내 평점 ' + place.rating + ' / 5') : null,
    el('div', { className: 'chips' }, ...[...new Set([...place.tags, ...place.personalTags])].map(tag =>
      el('span', { className: 'lunch-label' }, '#' + tagLabel(tag)))),
    place.memo ? el('p', { className: 'place-memo' }, place.memo) : null,
    place.needsVerification ? muted('영업시간과 가격은 가기 전에 확인해 주세요.') : null);
}

export function recommendation({ choices, filters, place, candidateCount, message, recentDays, actions, hasPlaces }) {
  return el('div', { className: 'page-stack' },
    el('div', { className: 'page-heading' }, el('h2', {}, '오늘 뭐 먹지')),
    filterChips(choices, filters, actions.filter, 'recommend-filters', true, recentDays),
    el('div', { className: 'hello' }, el('img', { src: 'sprites/curious.webp', alt: '코롱이', width: 84, height: 74 }),
      el('p', { className: 'say' }, message)),
    place ? card(
      el('h3', { id: 'recommend-name' }, place.name),
      placeFacts(place),
      row(action('여기 갔어', () => actions.visit(place), { id: 'quick-visit' }),
        action('상세 보기', () => actions.detail(place), { style: 'plain', id: 'recommend-detail' })),
      mapLinks(place),
      candidateCount > 1 ? action('다른 데', actions.reroll, { style: 'plain small', id: 'reroll' }) : null)
    : card(empty(hasPlaces ? '지금 조건에 맞는 곳이 없어요.' : '목록에 보이는 식당이 아직 없어요.'),
      row(hasPlaces ? action('조건 풀기', actions.reset, { id: 'reset-conditions' }) : action('식당 추가', actions.add))));
}

export function restaurantList({ places, tags, filters, actions }) {
  const choices = filterChoices(places, tags);
  const result = el('div', { className: 'page-stack' });
  const redraw = () => {
    const visible = sortPlaces(eligiblePlaces(places, filters), filters.sort);
    result.replaceChildren(muted('식당 ' + visible.length + '곳'),
      ...visible.map(place => card(
        el('h3', {}, el('button', { type: 'button', className: 'lunch-place-link', onclick: () => actions.detail(place) }, place.name)),
        placeFacts(place))),
      visible.length ? null : empty('조건에 맞는 식당이 없어요.'));
  };
  const search = el('input', { id: 'restaurant-search', type: 'search', value: filters.search,
    placeholder: '식당 이름', oninput: event => { filters.search = event.target.value; redraw(); } });
  const sort = select('restaurant-sort', [['distance', '가까운 순'], ['visited', '최근 방문 순'], ['rating', '내 평점 순']],
    filters.sort, event => { filters.sort = event.target.value; redraw(); });
  redraw();
  return el('div', { className: 'page-stack' },
    el('div', { className: 'page-heading' }, el('h2', {}, '식당 목록'), action('식당 추가', actions.add, { style: 'small' })),
    el('div', { className: 'fields two-controls' }, field('이름 검색', search), field('정렬', sort)),
    filterChips(choices, filters, actions.filter, 'list-filters', false),
    result);
}
