export const ORIGINS = {
  경복궁역: { lat: 37.57583, lng: 126.97358 },
  서촌: { lat: 37.58079, lng: 126.97040 },
  광화문역: { lat: 37.57164, lng: 126.97642 }
};
export const ORIGIN_LABELS = { 경복궁역: '경복궁역', 서촌: '서촌 통인시장', 광화문역: '광화문역' };
export const CATEGORIES = [
  '한식', '국밥탕', '면', '고기', '백반정식', '중식', '일식', '초밥회',
  '돈가스', '양식', '파스타피자', '버거샌드위치', '아시안', '분식', '샐러드건강식', '카페브런치'
];
export const PRICES = ['만원이하', '1-1.5만', '1.5만이상', '확인필요'];
export const PRICE_LABELS = {
  만원이하: '1만 원 이하', '1-1.5만': '1만 원 초과 ~ 1만 5천 원',
  '1.5만이상': '1만 5천 원 초과', 확인필요: '가격 확인 필요'
};
export const AREA_NAMES = Object.keys(ORIGINS);
export const TAG_GROUPS = {
  situation: ['혼밥', '둘이', '팀점심', '회식가능', '손님접대', '빨리', '여유있게'],
  condition: ['비오는날', '추운날', '더운날', '해장', '가볍게', '든든하게'],
  queue: ['웨이팅있음', '예약가능', '11시반전에가야']
};
export const MAX_RECENT_DAYS = 365;
const DAY = 86400000;
const dateFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
});
const knownTags = Object.values(TAG_GROUPS).flat();
const compareName = (a, b) => a.localeCompare(b, 'ko');
const distinct = values => [...new Set(values)];
const bounded = (number, min, max) => Number.isInteger(number) && number >= min && number <= max;
const textIn = (value, max) => typeof value === 'string' && value.length > 0 && value.length <= max && value.trim() === value;
const hasKeys = (value, keys) => value !== null && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const validId = id => textIn(id, 120) && !/[\u0000-\u001f\u007f]/.test(id)
  && !['__proto__', 'constructor', 'prototype'].includes(id);
const validTag = tag => textIn(tag, 30) && !tag.includes('#') && !/[\r\n\t]/.test(tag);
const validTags = tags => Array.isArray(tags) && tags.every(validTag) && new Set(tags).size === tags.length;
const validDate = date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
  && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
const point = ({ lat, lng }, missingAllowed = false) =>
  (missingAllowed && lat === null && lng === null)
  || (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180);

export function koreaDate(date) {
  return dateFormat.format(date);
}

export function recentStart(today, weekdays) {
  if (!validDate(today) || !bounded(weekdays, 1, MAX_RECENT_DAYS)) return null;
  let time = Date.parse(today);
  let counted = 0;
  for (;;) {
    const date = new Date(time);
    if (date.getUTCDay() >= 1 && date.getUTCDay() <= 5) counted += 1;
    if (counted === weekdays) return date.toISOString().slice(0, 10);
    time -= DAY;
  }
}

export function distanceMeters(from, to) {
  if (!point(from) || !point(to)) return null;
  const radians = degrees => degrees * Math.PI / 180;
  const lat = radians(to.lat - from.lat);
  const lng = radians(to.lng - from.lng);
  const h = Math.sin(lat / 2) ** 2 + Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.sin(lng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export const walkMinutes = distance => distance === null ? null : Math.ceil(distance * 1.25 / 75);

export function newState() {
  return { tags: [], added: [], places: {}, visits: [], settings: { recentDays: 5, origin: '경복궁역' } };
}

export function collectPlaces(catalogue, state) {
  const dates = new Map();
  for (const visit of state.visits) {
    if (!dates.has(visit.restaurantId)) dates.set(visit.restaurantId, []);
    dates.get(visit.restaurantId).push(visit.date);
  }
  const originalIds = new Set(catalogue.map(place => place.id));
  return [...catalogue, ...state.added.filter(place => !originalIds.has(place.id))].map(place => {
    const details = Object.hasOwn(state.places, place.id) ? state.places[place.id] : null;
    const datesVisited = dates.get(place.id) ?? [];
    const distance = distanceMeters(ORIGINS[state.settings.origin], place);
    return {
      ...place, personalTags: details?.tags ?? [], memo: details?.memo ?? '',
      rating: details?.rating ?? null, hidden: details?.hidden ?? false,
      lastVisit: datesVisited.reduce((last, date) => date > last ? date : last, ''),
      datesVisited, distance, minutes: walkMinutes(distance),
      buildingCoordinates: originalIds.has(place.id)
    };
  });
}

function eligibilityChecks(filters, today) {
  const matches = (options, values) => !options?.length || options.some(option => values.includes(option));
  const search = (filters.search ?? '').trim().toLocaleLowerCase('ko');
  const cutoff = today && recentStart(today, filters.recentDays);
  const tagGroups = [...Object.keys(TAG_GROUPS), 'other'];
  return [
    ['hidden', place => !place.hidden],
    ['search', place => place.name.toLocaleLowerCase('ko').includes(search)],
    ['category', place => matches(filters.category, [place.category])],
    ['price', place => matches(filters.price, [place.price])],
    ['area', place => matches(filters.area, [place.area])],
    ['tags', place => tagGroups.every(group => matches(filters[group], place.tags))
      && matches(filters.personal, place.personalTags)],
    ['coordinates', place => filters.maxDistance == null || place.distance !== null],
    ['distance', place => filters.maxDistance == null || place.distance === null || place.distance <= filters.maxDistance],
    ['recent', place => !cutoff || !place.datesVisited.some(date => date >= cutoff && date <= today)]
  ];
}

export function eligiblePlaces(places, filters = {}, today) {
  const checks = eligibilityChecks(filters, today);
  return places.filter(place => checks.every(([, passes]) => passes(place)));
}

export function inspectEligibility(places, filters = {}, today) {
  const checks = eligibilityChecks(filters, today);
  const stages = checks.map(([key]) => [key, 0]);
  const candidates = [];
  const excluded = [];
  for (const place of places) {
    const reasons = [];
    checks.forEach(([key, passes], index) => {
      if (!passes(place)) reasons.push(key);
      if (!reasons.length) stages[index][1] += 1;
    });
    if (reasons.length) excluded.push({ place, reasons });
    else candidates.push(place);
  }
  return { total: places.length, stages, candidates, excluded };
}

export function filterChoices(places, personal) {
  const tags = distinct(places.filter(place => !place.hidden).flatMap(place => place.tags));
  return {
    category: CATEGORIES, price: PRICES, area: AREA_NAMES, ...TAG_GROUPS,
    other: tags.filter(tag => !knownTags.includes(tag) && !AREA_NAMES.includes(tag)).sort(compareName),
    personal
  };
}

export function sortPlaces(places, sort) {
  const distanceOrder = (a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity);
  const order = {
    distance: distanceOrder,
    visited: (a, b) => b.lastVisit.localeCompare(a.lastVisit),
    rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0)
  }[sort];
  return [...places].sort((a, b) => order(a, b) || distanceOrder(a, b) || compareName(a.name, b.name));
}

export function pickPlace(places, previous, fraction) {
  const candidates = places.length > 1 ? places.filter(place => place.id !== previous) : places;
  return candidates[Math.floor(candidates.length * fraction)] ?? null;
}

export function addTag(state, input) {
  const tag = input.trim().replace(/^#+\s*/, '');
  if (!validTag(tag)) return null;
  return state.tags.includes(tag) ? state : { ...state, tags: [...state.tags, tag] };
}

function validDetails(details, tags) {
  return hasKeys(details, ['tags', 'memo', 'rating', 'hidden'])
    && validTags(details.tags) && details.tags.every(tag => tags.includes(tag))
    && typeof details.memo === 'string' && details.memo.length <= 1000
    && (details.rating === null || bounded(details.rating, 1, 5))
    && typeof details.hidden === 'boolean';
}

export function updatePlace(state, id, changes) {
  if (!validId(id)) return null;
  const details = { tags: [], memo: '', rating: null, hidden: false, ...state.places[id], ...changes };
  if (!validDetails(details, state.tags)) return null;
  return { ...state, places: { ...state.places, [id]: details } };
}

function validAdded(place) {
  return hasKeys(place, ['id', 'name', 'category', 'price', 'area', 'lat', 'lng', 'tags', 'kakaoUrl', 'naverUrl', 'needsVerification'])
    && validId(place.id) && textIn(place.name, 100)
    && CATEGORIES.includes(place.category) && PRICES.includes(place.price) && AREA_NAMES.includes(place.area)
    && point(place, true) && validTags(place.tags) && place.kakaoUrl === '' && place.naverUrl === ''
    && place.needsVerification === false;
}

export function addRestaurant(state, input, id) {
  const coordinate = value => value == null || String(value).trim() === '' ? null : Number(value);
  const place = {
    id, name: input.name.trim(), category: input.category, price: input.price, area: input.area,
    lat: coordinate(input.lat), lng: coordinate(input.lng), tags: [], kakaoUrl: '', naverUrl: '', needsVerification: false
  };
  if (!validAdded(place) || state.added.some(added => added.id === id)) return null;
  return { ...state, added: [...state.added, place] };
}

function validSettings(settings) {
  return hasKeys(settings, ['recentDays', 'origin'])
    && bounded(settings.recentDays, 0, MAX_RECENT_DAYS) && AREA_NAMES.includes(settings.origin);
}

export function updateSettings(state, changes) {
  const settings = { ...state.settings, ...changes };
  return validSettings(settings) ? { ...state, settings } : null;
}

function validVisit(visit) {
  return hasKeys(visit, ['id', 'restaurantId', 'date', 'name'])
    && validId(visit.id) && validId(visit.restaurantId) && validDate(visit.date) && textIn(visit.name, 100);
}

export function recordVisit(state, restaurant, date, today, id) {
  const visit = { id, restaurantId: restaurant.id, date, name: restaurant.name };
  if (!validVisit(visit) || !validDate(today) || date > today || state.visits.some(saved => saved.id === id)) return null;
  return {
    state: { ...state, visits: [...state.visits, visit] },
    reward: date === today && !state.visits.some(saved => saved.date === today)
      ? ['lunch:' + today, 10, '점심 기록'] : null
  };
}

export function groupVisits(visits) {
  const days = new Map();
  const totals = new Map();
  for (const visit of [...visits].reverse().sort((a, b) => b.date.localeCompare(a.date))) {
    if (!days.has(visit.date)) days.set(visit.date, []);
    days.get(visit.date).push(visit);
    const current = totals.get(visit.restaurantId);
    totals.set(visit.restaurantId, {
      id: visit.restaurantId, name: current?.name ?? visit.name, count: (current?.count ?? 0) + 1
    });
  }
  return {
    days: [...days].map(([date, dayVisits]) => ({ date, visits: dayVisits })),
    frequent: [...totals.values()].sort((a, b) => b.count - a.count || compareName(a.name, b.name))
  };
}

const FORMAT = 'kolong-lunch';
const VERSION = 1;

export function backupText(state) {
  return JSON.stringify({ format: FORMAT, version: VERSION, state }, null, 2);
}

export function parseBackup(text) {
  let data;
  try { data = JSON.parse(text); } catch { return null; }
  if (!hasKeys(data, ['format', 'version', 'state']) || data.format !== FORMAT || data.version !== VERSION) return null;
  const { state } = data;
  if (!hasKeys(state, ['tags', 'added', 'places', 'visits', 'settings']) || !validTags(state.tags)
      || !validSettings(state.settings) || !Array.isArray(state.added) || !state.added.every(validAdded)
      || distinct(state.added.map(place => place.id)).length !== state.added.length
      || !Array.isArray(state.visits) || !state.visits.every(validVisit)
      || distinct(state.visits.map(visit => visit.id)).length !== state.visits.length
      || state.places === null || typeof state.places !== 'object' || Array.isArray(state.places)
      || !Object.entries(state.places).every(([id, details]) => validId(id) && validDetails(details, state.tags))) {
    return null;
  }
  return state;
}
