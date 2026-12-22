// The end card: one look for every game. It lies over the board inside the play panel (.kl-panel), so
// nothing on the page moves when a game ends: a medal in the puzzle's colour with a short, calm burst
// (none under prefers-reduced-motion), the title in the display face, the numbers as one list of
// label and value, one main button, and a quiet way to look at the board again.
// Tweeling, Kiezels and Schenken keep their own card in the page (their ids are part of the games);
// decorateEnd gives it the same medal. The other games get theirs from showEnd.
import { tx } from './lang.js';

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};

/** The medal with its eight dots, as the card's first child (once). kind: 'won' (a tick) or 'over' (a flag, no burst). */
export function decorateEnd(card, kind = 'won') {
  card.classList.add('z-end');
  card.dataset.kind = kind;
  endMenu(card);
  if (card.querySelector('.z-end-top')) return card;
  const top = el('div', { class: 'z-end-top', 'aria-hidden': 'true' }, el('span', { class: 'z-end-medal' }));
  for (let i = 0; i < 8; i++) top.append(el('i', { class: `z-end-dot z-end-dot${i}` }));
  card.prepend(top);
  return card;
}

/**
 * Focus (flag 'focus', shell.js): the page's switch and bar stay out of view while the card is open, so nothing
 * moves when a game ends; the card offers them instead, under its main button: "Niveau en meer" opens the
 * page's menu (the levels, a new puzzle, the archive). Only where the page has the menu.
 */
function endMenu(card) {
  const menu = document.getElementById('menuBtn');
  if (!menu || card.querySelector('.z-end-menu')) return;
  const b = el('button', { type: 'button', class: 'kl-btn z-end-menu', id: card.id ? `${card.id}Menu` : null }, tx('Niveau en meer', 'Level and more'));
  b.addEventListener('click', () => menu.click());
  const main = card.querySelector('.kl-primary');
  if (main) main.after(b); else card.append(b);
}

/**
 * Shows the end card of a puzzle that was just finished. lines: [[label, value], ...]; kind 'won' or
 * 'over'. The main button presses the page's own "Nieuwe puzzel" (shell.js renderMore), so it follows the
 * same rules (the free level, the full version). Returns the card.
 */
export function showEnd({ title, lines = [], kind = 'won', note = '' }) {
  const panel = document.querySelector('.kl-panel');
  if (!panel) return null;
  document.getElementById('endCard')?.remove();
  const again = el('button', { type: 'button', class: 'kl-btn kl-primary', id: 'endNew' }, tx('Nieuwe puzzel', 'New puzzle'));
  again.addEventListener('click', () => document.getElementById('newPuzzle')?.click());
  const peek = el('button', { type: 'button', class: 'kl-link z-end-peek', id: 'endPeek' }, tx('Bord bekijken', 'View the board'));
  const card = el('section', { class: 'z-end', id: 'endCard', 'aria-labelledby': 'endTitle' },
    el('h2', { id: 'endTitle' }, title),
    ...lines.map(([label, value]) => el('p', { class: 'z-end-line' }, el('span', {}, label), ' ', el('strong', {}, String(value)))),
    note ? el('p', { class: 'z-end-note' }, note) : '',
    again, peek);
  peek.addEventListener('click', () => card.remove());
  decorateEnd(card, kind);
  panel.append(card);
  // a "Nieuwe puzzel" that the page does not offer here (a daily puzzle without the full version still has it)
  if (!document.getElementById('newPuzzle')) again.hidden = true;
  // the card takes the focus, not its button: an Enter typed out of habit after the last letter must not
  // start a new puzzle before the card is seen
  card.tabIndex = -1;
  if (!document.querySelector('dialog[open]')) card.focus({ preventScroll: true });
  return card;
}
