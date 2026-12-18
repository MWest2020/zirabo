// The "Eigen foto" card (flag 'legpuzzel-foto'), one for Legpuzzel and Schuifpuzzel: take a photo or pick
// one from the gallery (the browser's or the app's own picker; the capture input asks for the camera where
// the device has one), or go back to the last one. The photo is read, turned upright, cut and made smaller
// on the device (foto.js) and kept in this device's storage under the game's own key; then the game opens
// the puzzle of that photo (its seed). Nothing is sent anywhere.
import { loadPhoto, savePhoto, processPhoto, KEY, SQUARE_KEY } from './foto.js';
import { $, h, puzzleUrl } from './shell.js';
import { tx } from './lang.js';

/**
 * The bar's "Eigen foto" button, after "Nieuwe puzzel". opts(): the card's options when it opens (the
 * level and the puzzle then), see openFotoCard.
 */
export function fotoButton(opts) {
  const b = h('button', { type: 'button', class: 'kl-btn', id: 'fotoBtn' }, tx('Eigen foto', 'Your own photo'));
  b.addEventListener('click', () => openFotoCard(opts()));
  $('newPuzzle')?.after(b);
  return b;
}

/**
 * Opens the card. opts: { game, level, seed (the puzzle being played), key (foto.js: KEY or SQUARE_KEY),
 * shape ('jigsaw' or 'square'), intro: [nl, en] (what the photo becomes) }.
 */
export function openFotoCard({ game, level, seed, shape = 'jigsaw', key = shape === 'square' ? SQUARE_KEY : KEY, intro }) {
  let dlg = $('fotoDialog');
  if (!dlg) {
    dlg = h('dialog', { id: 'fotoDialog', 'aria-labelledby': 'fotoTitle' });
    $('app').append(dlg);
  }
  dlg.textContent = '';
  const camera = h('input', { type: 'file', accept: 'image/*', capture: 'environment', id: 'fotoCamera', hidden: true });
  const pick = h('input', { type: 'file', accept: 'image/*', id: 'fotoKies', hidden: true });
  const note = h('p', { class: 'kl-hint', id: 'fotoStatus', role: 'status' });
  const take = h('button', { type: 'button', class: 'kl-btn kl-primary', id: 'fotoMaken' }, tx('Foto maken', 'Take a photo'));
  const gallery = h('button', { type: 'button', class: 'kl-btn', id: 'fotoGalerij' }, tx('Uit galerij kiezen', 'Choose from gallery'));
  const cancel = h('button', { type: 'button', class: 'kl-btn', id: 'fotoAnnuleren' }, tx('Annuleren', 'Cancel'));
  take.addEventListener('click', () => camera.click());
  gallery.addEventListener('click', () => pick.click());
  cancel.addEventListener('click', () => dlg.close());
  const kept = loadPhoto(globalThis.localStorage, key);
  const again = kept && kept.seed !== seed
    ? h('button', { type: 'button', class: 'kl-btn', id: 'fotoVerder' }, tx('Je vorige foto', 'Your last photo'))
    : null;
  again?.addEventListener('click', () => location.replace(puzzleUrl(game, level, { seed: kept.seed })));
  // a photo still being read when the card closes is dropped (it never replaces the kept one)
  let turn = 0;
  dlg.addEventListener('close', () => { turn += 1; }, { once: true });
  const chosen = async (input) => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const mine = turn;
    note.textContent = tx('Even geduld…', 'One moment…');
    for (const b of [take, gallery, again]) if (b) b.disabled = true;
    try {
      let photo = await processPhoto(file, { shape });
      // a busy photo that does not fit the storage: once more, smaller
      if (mine === turn && !savePhoto(photo, globalThis.localStorage, key)) {
        photo = await processPhoto(file, { seed: photo.seed, max: 900, quality: 0.7, shape });
        if (mine === turn && !savePhoto(photo, globalThis.localStorage, key)) throw new Error('storage');
      }
      if (mine !== turn) return;
      location.replace(puzzleUrl(game, level, { seed: photo.seed }));
    } catch (e) {
      if (mine !== turn) return;
      note.textContent = e?.message === 'storage'
        ? tx('Er is op dit apparaat geen plek om de foto te bewaren.', 'There is no room on this device to keep the photo.')
        : tx('Deze foto kan de puzzel niet lezen. Kies een andere.', 'The puzzle cannot read this photo. Choose another one.');
      for (const b of [take, gallery, again]) if (b) b.disabled = false;
    }
  };
  camera.addEventListener('change', () => chosen(camera));
  pick.addEventListener('change', () => chosen(pick));
  dlg.append(
    h('h2', { id: 'fotoTitle' }, tx('Eigen foto', 'Your own photo')),
    h('p', {}, tx(intro[0], intro[1])),
    h('p', { class: 'kl-hint' }, tx('De foto blijft op dit apparaat. Hij wordt nergens heen gestuurd.', 'The photo stays on this device. It is never sent anywhere.')),
    note, camera, pick,
    h('div', { class: 'kl-actions' }, take, gallery, again, cancel),
  );
  dlg.showModal();
}
