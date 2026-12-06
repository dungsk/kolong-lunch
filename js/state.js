import { backupText, newState, parseBackup } from './core.js';

export const STATE_KEY = 'kolong-lunch-v1';

export function readState() {
  const text = localStorage.getItem(STATE_KEY);
  if (text === null) return newState();
  const state = parseBackup(text);
  if (!state) throw new Error('Invalid stored lunch data');
  return state;
}

export function writeState(state) {
  localStorage.setItem(STATE_KEY, backupText(state));
}

export function withStateLock(work) {
  return navigator.locks ? navigator.locks.request(STATE_KEY, work) : work();
}
