import { el } from './ui.js';
import { mountDevNotes } from './devnotes.js';

const SCREEN_NAMES = {
  recommend: '추천', list: '목록', add: '목록', detail: '상세', visits: '기록', settings: '설정'
};

const FILTER_NAMES = {
  hidden: '숨김', search: '이름 검색', category: '종류', price: '가격', area: '위치', tags: '태그',
  coordinates: '좌표 미상', distance: '거리 초과', recent: '최근 방문'
};

function recommendationDetails({ total, stages, excluded }, reasonsOpen) {
  const counts = el('ol', {}, ...stages.map(([key, count]) => el('li', {}, FILTER_NAMES[key] + ' · ' + count + '곳')));
  const reasons = el('details', { open: reasonsOpen },
    el('summary', {}, '제외된 식당과 이유 (' + excluded.length + '곳)'),
    excluded.length ? el('ul', {}, ...excluded.map(({ place, reasons }) =>
      el('li', {}, el('strong', {}, place.name), ' ' + reasons.map(key => FILTER_NAMES[key]).join(', ')))) : null);
  return [el('p', {}, '전체 ' + total + '곳에서 각 조건을 차례로 걸렀어요.'), counts, reasons];
}

export function mountDevView(host) {
  let screen = SCREEN_NAMES.recommend;
  const heading = el('h2', {});
  const diagnostics = el('div', {});
  const notesHost = el('div', {});
  host.append(el('section', { id: 'lunch-dev' },
    el('div', { className: 'card' }, heading, diagnostics), notesHost));
  const notes = mountDevNotes(notesHost, { app: '점심', screen: () => screen });

  return (view, inspection) => {
    const next = SCREEN_NAMES[view];
    heading.textContent = '개발자 보기 (' + next + ')';
    const reasonsOpen = diagnostics.querySelector('details')?.open ?? false;
    diagnostics.replaceChildren(...(inspection ? recommendationDetails(inspection, reasonsOpen) : []));
    if (screen !== next) {
      screen = next;
      notes.refresh();
    }
  };
}
