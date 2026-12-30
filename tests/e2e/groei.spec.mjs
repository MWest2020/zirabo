// Groei (flag 'groei', 'preview': on at localhost; issue #130): Instellingen › Voortgang (Uit/Aan, the link to Groei
// only while it is on); the page with Voortgang off; a Reeksen answer with the clock on shows up as the player's own
// day (the line in words, the bar chart, the time chart, the table, the method); kept days at two levels and the
// level switch; "Wis mijn voortgang" asked once more; with the flag forced off nothing shows and nothing is kept;
// English; no request to another host.
import { test, expect } from '@playwright/test';
import { makePuzzle } from '../../public/js/klassiek/reeksen.js';
import { makeSeries } from '../../public/js/klassiek/draaiblok.js';
import { withoutFocus } from './flags.mjs';

withoutFocus(test);
test.use({ serviceWorkers: 'block' });

const P = 'honeybomb:v1:klassiek:pref:';
const KEY = `${P}groei:dagen`;

/** Voortgang on (and the clock of `clock` games on) before the page's scripts run. */
const keep = (page, { clock = [], groei = null, flags = null } = {}) => page.addInitScript(({ P, KEY, clock, groei, flags }) => {
  if (flags) window.__zbTestFlags = flags; // every page of the test
  if (sessionStorage.getItem('zb-e2e-seeded')) return; // the storage once per test: a reload keeps what the page wrote
  sessionStorage.setItem('zb-e2e-seeded', '1');
  localStorage.setItem(`${P}kijken:voortgang`, 'true');
  for (const g of clock) localStorage.setItem(`${P}klok:${g}`, 'true');
  if (groei) localStorage.setItem(KEY, JSON.stringify(groei));
}, { P, KEY, clock, groei, flags });

const local = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return local(d); };

function watchHosts(page) {
  const outside = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.hostname !== 'localhost') outside.push(u.href); });
  return outside;
}

test('groei: Instellingen › Voortgang: off by default, Aan shows the way to Groei, Uit hides it and forgets', async ({ page }) => {
  await page.goto('/puzzels/instellingen/');
  const card = page.locator('#progressCard');
  await expect(card).toBeVisible();
  await expect(card.locator('[data-choice="uit"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#groeiLink')).toBeHidden();
  await card.locator('[data-choice="aan"]').click();
  await expect(card.locator('[data-choice="aan"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#groeiLink')).toBeVisible();
  expect(await page.evaluate((k) => localStorage.getItem(k), `${P}kijken:voortgang`)).toBe('true');
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify({ reeksen: { normaal: { '2026-12-30': [1, 1, 0, 0, 0] } } })]);
  // with kept days, Uit asks once more (the next test); here it is confirmed
  await card.locator('[data-choice="uit"]').click();
  await page.locator('#progressOffYes').click();
  await expect(page.locator('#groeiLink')).toBeHidden();
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBeNull();
  // nothing kept: Uit and Aan switch at once
  await card.locator('[data-choice="aan"]').click();
  await card.locator('[data-choice="uit"]').click();
  await expect(page.locator('#progressAsk')).toBeHidden();
  await expect(card.locator('[data-choice="uit"]')).toHaveAttribute('aria-pressed', 'true');
  await card.locator('[data-choice="aan"]').click();
  await page.locator('#groeiLink a').click();
  await expect(page).toHaveURL(/\/puzzels\/groei\/$/);
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('h1')).toHaveText('Groei');
});

test('groei: with Voortgang off the page says so and shows no course', async ({ page }) => {
  await page.goto('/puzzels/groei/');
  await expect(page.locator('#offCard')).toBeVisible();
  await expect(page.locator('#offCard a')).toHaveAttribute('href', '/puzzels/instellingen/');
  await expect(page.locator('.gr-game')).toHaveCount(0);
  await expect(page.locator('#wipeCard')).toBeHidden();
});

test('groei: a Reeksen answer with the clock on is the player\'s own day: words, two charts, a table and the method', async ({ page }) => {
  const outside = watchHosts(page);
  await keep(page, { clock: ['reeksen'] });
  const seed = 'e2egr001';
  const p = makePuzzle(seed, 'makkelijk');
  await page.goto(`/klassiek/reeksen/?niveau=makkelijk&nr=${seed}`);
  await expect(page.locator('.rs-opt')).toHaveCount(p.options.length);
  await expect(page.locator('#timer')).toBeVisible();
  await page.waitForTimeout(1200);
  await page.locator(`.rs-opt[data-i="${p.answerIndex}"]`).click();
  await page.locator('#pickBtn').click();
  await expect(page.locator('#verdict')).toHaveText('Goed!');
  const kept = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY));
  const row = kept.reeksen.makkelijk[Object.keys(kept.reeksen.makkelijk)[0]];
  expect(row.slice(0, 3)).toEqual([1, 1, 1]);
  expect(row[3]).toBeGreaterThan(900);

  await page.goto('/puzzels/groei/');
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  // the areas in the home's order, each game under its own
  await expect(page.locator('.gr-area-title')).toHaveText(['Kijken', 'Logica', 'Onthouden', 'Klassiekers']);
  const card = page.locator('.gr-game[data-game="reeksen"]');
  await expect(card.locator('h3')).toHaveText('Reeksen');
  await expect(card.locator('.gr-level')).toHaveText('Niveau: Makkelijk');
  await expect(card.locator('.gr-summary')).toContainText('1 speeldag op dit niveau.');
  await expect(card.locator('.gr-summary')).toContainText('1 van 1 goed');
  await expect(card.locator('.gr-summary')).toContainText('Met de klok aan: 0:0');
  await expect(card.locator('[data-chart="main"] .gr-bar')).toHaveCount(1);
  await expect(card.locator('[data-chart="time"] .gr-dot')).toHaveCount(1);
  await expect(card.locator('svg.gr-svg').first()).toHaveAttribute('aria-hidden', 'true');
  await card.locator('.gr-table summary').click();
  await expect(card.locator('.gr-table tbody tr')).toHaveCount(1);
  await expect(card.locator('.gr-table tbody td').first()).toHaveText(/1 van 1 \(100\s?%\)/);
  await expect(card.locator('.gr-method')).toContainText('Simon en Kotovsky, 1963');
  // a game without kept days says how to begin
  await expect(page.locator('.gr-game[data-game="schijn"] .gr-empty')).toContainText('Nog niets bewaard.');
  await expect(page.locator('.gr-game[data-game="schijn"] .gr-method')).toContainText('Müller-Lyer (1889)');
  await expect(page.locator('.gr-game[data-game="draaiblok"] .gr-method')).toContainText('Shepard en Metzler (1971)');
  await expect(page.locator('.gr-game[data-game="patroonraam"] .gr-method')).toContainText('Carpenter, Just en Shell, 1990');
  // no score, no norm: the page says so, and nothing else is compared
  await expect(page.locator('.gr-intro')).toContainText('Geen score, geen norm en geen vergelijking met anderen');
  expect(outside).toEqual([]);
});

test('groei: kept days at two levels: the level switch, the last level first, a tooltip; Lichtspoor\'s trails per order', async ({ page }) => {
  const groei = {
    patroonraam: {
      makkelijk: { [daysAgo(9)]: [6, 3, 0, 0, 0], [daysAgo(8)]: [5, 4, 5, 60000, 0] },
      normaal: { [daysAgo(3)]: [4, 1, 4, 80000, 0], [daysAgo(2)]: [4, 0, 0, 0, 0], [daysAgo(1)]: [6, 5, 6, 66000, 0] },
    },
    lichtspoor: { 'normaal:achteruit': { [daysAgo(4)]: [6, 3, 0, 0, 5], [daysAgo(0)]: [7, 4, 0, 0, 7] } },
    tegelberg: { moeilijk: { [daysAgo(5)]: [2, 1, 2, 1200000, 0] } },
  };
  await keep(page, { groei });
  await page.goto('/puzzels/groei/');
  const pr = page.locator('.gr-game[data-game="patroonraam"]');
  await expect(pr.locator('.gr-levels button')).toHaveText(['Makkelijk', 'Normaal']);
  await expect(pr.locator('[data-level="normaal"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(pr.locator('.gr-summary')).toContainText('3 speeldagen op dit niveau.');
  await expect(pr.locator('.gr-summary')).toContainText('1 van 4 goed');
  await expect(pr.locator('.gr-summary')).toContainText('Met de klok aan: eerst 0:20, laatst 0:11 per antwoord.');
  // a day of none right is still a day: a mark on the baseline
  await expect(pr.locator('[data-chart="main"] .gr-bar')).toHaveCount(2);
  await expect(pr.locator('[data-chart="main"] .gr-zero')).toHaveCount(1);
  // the line breaks on the day without the clock: two dots
  await expect(pr.locator('[data-chart="time"] .gr-dot')).toHaveCount(2);
  await page.locator('.gr-game[data-game="patroonraam"] [data-level="makkelijk"]').click();
  const pr2 = page.locator('.gr-game[data-game="patroonraam"]');
  await expect(pr2.locator('[data-level="makkelijk"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(pr2.locator('[data-level="makkelijk"]')).toBeFocused();
  await expect(pr2.locator('.gr-summary')).toContainText('2 speeldagen op dit niveau.');
  await expect(pr2.locator('.gr-summary')).toContainText('Met de klok aan: 0:12 per antwoord.');
  const hit = pr2.locator('[data-chart="main"] .gr-hit').nth(1);
  await hit.hover();
  await expect(pr2.locator('[data-chart="main"] .gr-tip')).toBeVisible();
  await expect(pr2.locator('[data-chart="main"] .gr-tip')).toContainText('4 van 5 goed');
  // Lichtspoor: the longest trail per day, backwards as its own level, no time chart
  const ls = page.locator('.gr-game[data-game="lichtspoor"]');
  await expect(ls.locator('.gr-level')).toHaveText('Niveau: Normaal, achterstevoren');
  await expect(ls.locator('.gr-summary')).toContainText('Langste spoor: 7 vakjes · 4 van 7 pogingen goed');
  await expect(ls.locator('[data-chart="main"] .gr-bar')).toHaveCount(2);
  await expect(ls.locator('[data-chart="time"]')).toHaveCount(0);
  // Mahjong: done without help, its time capped per round
  const tb = page.locator('.gr-game[data-game="tegelberg"]');
  await expect(tb.locator('.gr-summary')).toContainText('1 van 2 zonder hulp opgelost');
  await expect(tb.locator('.gr-summary')).toContainText('Met de klok aan: 10:00 per puzzel.');
  await expect(tb.locator('.gr-method')).toHaveCount(0);
});

test('groei: "Wis mijn voortgang" asks once more, then every kept tally and day is gone; Voortgang stays on', async ({ page }) => {
  await keep(page, { groei: { reeksen: { makkelijk: { [daysAgo(1)]: [3, 2, 0, 0, 0] } } } });
  await page.addInitScript(([k]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ makkelijk: { right: 2, all: 3, run: 1, best: 2 } })); }, [`${P}tally:reeksen`]);
  await page.goto('/puzzels/groei/');
  await expect(page.locator('.gr-game[data-game="reeksen"] .gr-bar')).toHaveCount(1);
  await page.locator('#wipeBtn').click();
  await expect(page.locator('#wipeAsk')).toBeVisible();
  await expect(page.locator('#wipeNo')).toBeFocused();
  await page.locator('#wipeNo').click();
  await expect(page.locator('#wipeAsk')).toBeHidden();
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).not.toBeNull();
  await page.locator('#wipeBtn').click();
  await page.locator('#wipeYes').click();
  await expect(page.locator('#wipeDone')).toHaveText('Gewist. Voortgang staat nog aan; vanaf nu telt alles opnieuw.');
  await expect(page.locator('.gr-game[data-game="reeksen"] .gr-empty')).toBeVisible();
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBeNull();
  expect(await page.evaluate((k) => localStorage.getItem(k), `${P}tally:reeksen`)).toBeNull();
  expect(await page.evaluate((k) => localStorage.getItem(k), `${P}kijken:voortgang`)).toBe('true');
});

test('groei: the flag off (as on cortibo.nl): no card in Instellingen, the page goes home, a game keeps no day', async ({ page }) => {
  await keep(page, { clock: ['reeksen'], flags: { groei: false } });
  await page.goto('/puzzels/instellingen/');
  await expect(page.locator('#full')).not.toBeEmpty();
  await expect(page.locator('#progressCard')).toBeHidden();
  await page.goto('/puzzels/groei/');
  await expect(page).toHaveURL(/\/puzzels\/$/);
  const seed = 'e2egr002';
  const p = makePuzzle(seed, 'makkelijk');
  await page.goto(`/klassiek/reeksen/?niveau=makkelijk&nr=${seed}`);
  await page.locator(`.rs-opt[data-i="${p.answerIndex}"]`).click();
  await page.locator('#pickBtn').click();
  await expect(page.locator('#verdict')).toHaveText('Goed!');
  // the game's own tally works as before; Groei keeps nothing
  expect(await page.evaluate((k) => localStorage.getItem(k), `${P}tally:reeksen`)).not.toBeNull();
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBeNull();
});

test('groei: English, every word of the page', async ({ page }) => {
  await keep(page, { groei: { reeksen: { makkelijk: { [daysAgo(2)]: [3, 2, 3, 30000, 0], [daysAgo(1)]: [4, 4, 0, 0, 0] } } } });
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:pref:taal', '"en"'));
  await page.goto('/puzzels/groei/');
  await expect(page.locator('h1')).toHaveText('Growth');
  await expect(page.locator('.gr-area-title').first()).toHaveText('Seeing');
  const card = page.locator('.gr-game[data-game="reeksen"]');
  await expect(card.locator('h3')).toHaveText('Sequences');
  await expect(card.locator('.gr-summary')).toContainText('2 days played at this level.');
  await expect(card.locator('.gr-summary')).toContainText('4 of 4 right');
  await expect(card.locator('figcaption').first()).toHaveText('Right per day played');
  await expect(card.locator('.gr-method')).toContainText('Simon and Kotovsky');
  const text = await page.locator('#app').innerText();
  expect(text).not.toMatch(/\b(speeldag|speeldagen|niveau|goed|Groei|Voortgang|Wis mijn|Nog niets|klok)\b/);
});

test('groei: German, French and Spanish: every word translated, nothing wider than a 360 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const groei = {
    reeksen: { makkelijk: { [daysAgo(2)]: [3, 2, 3, 30000, 0], [daysAgo(1)]: [4, 4, 0, 0, 0] }, normaal: { [daysAgo(1)]: [2, 1, 0, 0, 0] } },
    lichtspoor: { 'moeilijk:achteruit': { [daysAgo(1)]: [5, 3, 0, 0, 6] } },
  };
  const H1 = { de: 'Entwicklung', fr: 'Évolution', es: 'Evolución' };
  // Dutch words of the page that no other language shares
  const DUTCH = /\b(speeldagen?|niveau op dit|goed\b|zonder hulp|Voortgang|Wis mijn|Nog niets|klok|Eerste dag|Laatste dag|per antwoord|vakjes?|pogingen|Als tabel|achterstevoren|Alleen op dit toestel|Annuleren|Groei)\b/;
  for (const l of ['de', 'fr', 'es']) {
    await page.context().clearCookies();
    await page.evaluate(() => { try { sessionStorage.clear(); localStorage.clear(); } catch { /* the first page */ } }).catch(() => {});
    await keep(page, { groei });
    await page.addInitScript((x) => localStorage.setItem('honeybomb:v1:klassiek:pref:taal', JSON.stringify(x)), l);
    await page.goto('/puzzels/groei/');
    await expect(page.locator('html')).toHaveAttribute('lang', l);
    await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
    await expect(page.locator('h1')).toHaveText(H1[l]);
    for (const d of await page.locator('.gr-table').all()) await d.locator('summary').click();
    await page.locator('#wipeBtn').click();
    const text = await page.locator('#app').innerText();
    expect(text, l).not.toMatch(DUTCH);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(wide, `${l}: wider than the phone`).toBeLessThanOrEqual(0);
  }
});

test('groei: a reload after an answer counts nothing twice; a Draaiblok series with the clock on gives its time once', async ({ page }) => {
  await keep(page, { clock: ['draaiblok'] });
  const seed = 'e2egr003';
  const p = makePuzzle(seed, 'makkelijk');
  await page.goto(`/klassiek/reeksen/?niveau=makkelijk&nr=${seed}`);
  await page.locator(`.rs-opt[data-i="${p.answerIndex}"]`).click();
  await page.locator('#pickBtn').click();
  await expect(page.locator('#verdict')).toHaveText('Goed!');
  const before = await page.evaluate((k) => localStorage.getItem(k), KEY);
  await page.reload();
  await expect(page.locator('#verdict')).toHaveText('Goed!');
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBe(before);
  // Draaiblok: six answers, the series' time once, not again after a reload
  const series = makeSeries('e2egr004', 'makkelijk');
  await page.goto('/klassiek/draaiblok/?niveau=makkelijk&nr=e2egr004');
  for (let i = 0; i < 6; i++) {
    await page.locator(series[i].answer === 'same' ? '#sameBtn' : '#mirrorBtn').click();
    if (i < 5) { await expect(page.locator('#nextBtn')).toBeVisible(); await page.locator('#nextBtn').click(); }
  }
  const rows = async () => Object.values(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY)).draaiblok.makkelijk)[0];
  const row = await rows();
  expect(row.slice(0, 3)).toEqual([6, 6, 6]);
  expect(row[3]).toBeGreaterThan(0);
  await page.reload();
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await page.waitForTimeout(300);
  expect(await rows()).toEqual(row);
});

test('groei: Instellingen › Uit asks once more when Groei holds days; Annuleren keeps them', async ({ page }) => {
  await keep(page, { groei: { reeksen: { makkelijk: { [daysAgo(1)]: [3, 2, 0, 0, 0] } } } });
  await page.goto('/puzzels/instellingen/');
  const card = page.locator('#progressCard');
  await expect(card.locator('[data-choice="aan"]')).toHaveAttribute('aria-pressed', 'true');
  await card.locator('[data-choice="uit"]').click();
  await expect(page.locator('#progressAsk')).toBeVisible();
  await expect(page.locator('#progressOffNo')).toBeFocused();
  await page.locator('#progressOffNo').click();
  await expect(page.locator('#progressAsk')).toBeHidden();
  await expect(card.locator('[data-choice="aan"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).not.toBeNull();
  await card.locator('[data-choice="uit"]').click();
  await page.locator('#progressOffYes').click();
  await expect(card.locator('[data-choice="uit"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#groeiLink')).toBeHidden();
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBeNull();
});

test('groei: at 360 px in German every Lichtspoor level can be tapped, a day\'s label stays on its dark box, more than 30 days say so', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const lv = {};
  for (const l of ['makkelijk', 'normaal', 'moeilijk', 'makkelijk:achteruit', 'normaal:achteruit', 'moeilijk:achteruit']) lv[l] = { [daysAgo(3)]: [5, 3, 0, 0, 4], [daysAgo(1)]: [6, 3, 0, 0, 5] };
  const many = {};
  for (let d = 40; d >= 1; d--) many[daysAgo(d)] = [4, d % 4, 0, 0, 0];
  await keep(page, { groei: { lichtspoor: lv, reeksen: { makkelijk: many } } });
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:pref:taal', '"de"'));
  await page.goto('/puzzels/groei/');
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  const ls = page.locator('.gr-game[data-game="lichtspoor"]');
  const box = await ls.boundingBox();
  const buttons = ls.locator('.gr-levels button');
  await expect(buttons).toHaveCount(6);
  for (const b of await buttons.all()) {
    const r = await b.boundingBox();
    expect(r.x).toBeGreaterThanOrEqual(box.x);
    expect(r.x + r.width).toBeLessThanOrEqual(box.x + box.width + 0.5);
  }
  // a tap shows the day's label inside the card, on its own box; a second tap hides it
  const hit = ls.locator('[data-chart="main"] .gr-hit').last();
  await hit.dispatchEvent('pointerdown', { pointerType: 'touch' });
  const tip = ls.locator('[data-chart="main"] .gr-tip');
  await expect(tip).toBeVisible();
  const fits = await tip.evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= innerWidth && el.getBoundingClientRect().left >= 0);
  expect(fits).toBe(true);
  await hit.dispatchEvent('pointerdown', { pointerType: 'touch' });
  await expect(tip).toBeHidden();
  // 40 kept days: the words count them all and say the chart shows the last 30
  const rs = page.locator('.gr-game[data-game="reeksen"]');
  await expect(rs.locator('.gr-summary')).toContainText('40 Tage mit Spiel auf diesem Level; hier die letzten 30.');
  await expect(rs.locator('.gr-summary')).toContainText('Erster gezeigter Tag');
  await expect(rs.locator('[data-chart="main"] .gr-hit')).toHaveCount(30);
});

test('groei: a game\'s Voortgang switch asks before it erases kept days; no question when nothing is kept', async ({ page }) => {
  await keep(page, { groei: { reeksen: { makkelijk: { [daysAgo(1)]: [3, 2, 0, 0, 0] } } } });
  await page.goto('/klassiek/reeksen/?niveau=makkelijk&nr=e2egr005');
  await expect(page.locator('#progressBtn')).toHaveAttribute('aria-pressed', 'true');
  const asked = [];
  page.once('dialog', (d) => { asked.push(d.message()); d.dismiss(); });
  await page.locator('#progressBtn').click();
  await expect.poll(() => asked.length).toBe(1);
  expect(asked[0]).toContain('ook je groei');
  await expect(page.locator('#progressBtn')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).not.toBeNull();
  page.once('dialog', (d) => d.accept());
  await page.locator('#progressBtn').click();
  await expect(page.locator('#progressBtn')).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBeNull();
  // nothing kept: on and off at once, no question
  let more = 0;
  page.on('dialog', (d) => { more++; d.dismiss(); });
  await page.locator('#progressBtn').click();
  await page.locator('#progressBtn').click();
  await expect(page.locator('#progressBtn')).toHaveAttribute('aria-pressed', 'false');
  expect(more).toBe(0);
});
