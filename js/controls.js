import { el } from './ui.js';

export const action = (label, onclick, { style = '', id } = {}) => el('button', {
  type: 'button', className: 'btn ' + style, onclick, ...(id ? { id } : {})
}, label);

export const row = (...children) => el('div', { className: 'row' }, ...children);
export const card = (...children) => el('section', { className: 'card' }, ...children);
export const muted = text => el('p', { className: 'muted' }, text);
export const empty = text => el('p', { className: 'empty' }, text);
export const field = (label, control) => el('label', {}, label, control);
export function select(id, choices, selected, onchange) {
  const input = el('select', { id, ...(onchange ? { onchange } : {}) }, ...choices.map(([value, label]) =>
    el('option', { value }, label)));
  input.value = selected;
  return input;
}
