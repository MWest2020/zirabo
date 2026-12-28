// No flashing (Mark, mail 28 Dec 2026: "flashes when [b]locks turn? Very bad for epileptics!"). On a phone, every
// tap on the Kiezels tray (a tap turns the group) laid the browser's see-through tap highlight over the whole tray:
// at four taps a second the tray blinked blue four times a second. Measured here frame by frame: Chromium's own
// screencast while the group is turned six times, and the share of the tray whose light changes by 10% or more
// of the full range (WCAG 2.3.1's step) from one frame to the next. Turning moves four pebbles (a few per cent
// of the tray); the highlight changed all of it. tests/unit/no-flash.test.mjs holds the stylesheet rules.
import { test, expect } from '@playwright/test';
import { withoutFocus } from './flags.mjs';

withoutFocus(test);
test.use({ serviceWorkers: 'block' });

/** Per frame, each 4×4 block's relative luminance inside the box (decoded in a blank page's canvas). */
async function lumaGrids(context, frames, box) {
  const ana = await context.newPage();
  const out = [];
  for (const data of frames) {
    out.push(await ana.evaluate(async ({ data, box }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const c = new OffscreenCanvas(img.width, img.height);
      const x = c.getContext('2d');
      x.drawImage(img, 0, 0);
      const k = img.width / box.vw; // the frame may be scaled (a blank page's own width is no guide on a phone)
      const bx = Math.round(box.x * k), by = Math.round(box.y * k), bw = Math.round(box.width * k), bh = Math.round(box.height * k);
      const { data: px } = x.getImageData(bx, by, bw, bh);
      const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const cells = [];
      for (let y = 0; y + 4 <= bh; y += 4) for (let xx = 0; xx + 4 <= bw; xx += 4) {
        let s = 0;
        for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 4; dx++) {
          const i = ((y + dy) * bw + xx + dx) * 4;
          s += 0.2126 * lin(px[i]) + 0.7152 * lin(px[i + 1]) + 0.0722 * lin(px[i + 2]);
        }
        cells.push(s / 16);
      }
      return cells;
    }, { data, box }));
  }
  await ana.close();
  return out;
}

test('Kiezels on a phone: turning the group by taps does not blink the tray', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium' || !test.info().project.use.hasTouch, "Chromium's screencast, on a touch phone");
  await page.goto('/klassiek/kiezels/');
  await expect(page.locator('#tray .kz-cell.live')).toHaveCount(4);
  // the how-to card counts as seen (playwright.config.mjs); on another port it is not: close it
  if (await page.locator('#howDialog[open]').count()) await page.keyboard.press('Escape');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  // the rule itself: no tap highlight on the tray (or anywhere)
  expect(await page.locator('#tray').evaluate((el) => getComputedStyle(el).webkitTapHighlightColor)).toBe('rgba(0, 0, 0, 0)');
  const box = await page.locator('#tray').boundingBox();
  await page.waitForFunction(() => !!window.__kzTest);
  const rot0 = await page.evaluate(() => window.__kzTest.state().piece.rot);
  const cdp = await context.newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', (f) => {
    frames.push(f.data);
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  const vp = page.viewportSize();
  await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1, maxWidth: vp.width, maxHeight: vp.height });
  await page.waitForTimeout(200);
  for (let i = 0; i < 6; i++) {
    await page.locator('#tray').tap({ position: { x: box.width / 2, y: box.height * 0.75 } });
    await page.waitForTimeout(150);
  }
  await page.waitForTimeout(300);
  await cdp.send('Page.stopScreencast');
  // the taps reached the tray: the group turned six quarter turns (frames alone prove nothing, it also falls)
  expect(await page.evaluate(() => window.__kzTest.state().piece.rot)).toBe((rot0 + 6) % 4);
  expect(frames.length).toBeGreaterThanOrEqual(3);
  const grids = await lumaGrids(context, frames, { ...box, vw: vp.width });
  let worst = 0;
  for (let k = 1; k < grids.length; k++) {
    let changed = 0;
    for (let i = 0; i < grids[k].length; i++) if (Math.abs(grids[k][i] - grids[k - 1][i]) >= 0.1) changed++;
    worst = Math.max(worst, changed / grids[k].length);
  }
  // four pebbles moving change a few per cent of the tray; the highlight changed all of it
  expect(worst, `the most of the tray that changed its light in one frame: ${(100 * worst).toFixed(1)}%`).toBeLessThan(0.2);
});
