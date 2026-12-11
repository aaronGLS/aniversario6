import { expect, test } from '@playwright/test';
import { freshSnapshot, storageKey } from '../../src/core/state.js';

/** @typedef {import('@playwright/test').Page} Page */
/** @typedef {import('../../src/core/state.js').Snapshot} Snapshot */

test.use({ launchOptions: { args: process.platform === 'win32' ? ['--enable-gpu', '--use-angle=d3d11'] : [] } });

/** @param {Page} page @param {string} [query] */
async function openGallery(page, query = '') {
  const base = process.env.SINFONIA_TEST_ROOT;
  if (!base) throw new Error('Falta el servidor de Playwright');
  /** @type {Snapshot} */
  const snapshot = { ...freshSnapshot(), completedCount: 6, finaleSeen: true, growth: 1,
    checkpoint: { route: 'gallery' }, ringOffsetsDeg: [30, -20, 15],
    drawing: { kind: 'custom', points: [{ x: 0.18, y: 0.26 }, { x: 0.53, y: 0.79 }, { x: 0.83, y: 0.33 }] } };
  await page.addInitScript(({ key, snapshot }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(snapshot));
  }, { key: storageKey, snapshot });
  await page.goto(base + query);
  await page.getByRole('button', { name: 'Continuar mi regalo' }).click();
  await expect(page.locator('#obra')).toHaveAttribute('data-renderer', 'webgl', { timeout: 10000 });
  return snapshot;
}

/** @param {Page} page @param {boolean} restore */
async function loseContext(page, restore) {
  await page.locator('#obra-webgl').evaluate((element, restore) => {
    if (!(element instanceof HTMLCanvasElement)) throw new Error('Falta el canvas');
    const driver = element.getContext('webgl2')?.getExtension('WEBGL_lose_context');
    if (!driver) throw new Error('Falta WEBGL_lose_context');
    if (restore) {
      element.addEventListener('webglcontextlost', () => window.setTimeout(() => driver.restoreContext(), 120), { once: true });
    }
    driver.loseContext();
  }, restore);
}

test('restores WebGL once and a later loss keeps the same personalized composition in SVG', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const before = await openGallery(page);
  const art = page.locator('#obra');
  await loseContext(page, true);
  await expect(art).toHaveAttribute('data-renderer', 'svg');
  await expect(art).toHaveAttribute('data-renderer', 'webgl', { timeout: 8000 });
  await expect(page.locator('#aviso-grafico')).toBeEmpty();
  await loseContext(page, false);
  await expect(art).toHaveAttribute('data-fallback', '');
  await expect(page.locator('#obra-svg [data-firma]')).toHaveAttribute('d', /^M.+L/);
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '{}'), storageKey)).toEqual(before);
});

test('soft effects persist apart from motion and use the saved composition', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const before = await openGallery(page);
  await page.locator('#ajustes').click();
  await page.getByRole('checkbox', { name: 'Efectos suaves' }).check();
  await expect(page.locator('#obra')).toHaveAttribute('data-profile', 'light');
  await expect(page.getByRole('checkbox', { name: 'Menos movimiento' })).not.toBeChecked();
  await expect.poll(() => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '{}'), storageKey))
    .toEqual({ ...before, settings: { ...before.settings, effects: 'soft' } });
  await page.reload();
  await page.getByRole('button', { name: 'Continuar mi regalo' }).click();
  await expect(page.locator('#obra')).toHaveAttribute('data-profile', 'light');
  await page.locator('#ajustes').click();
  await page.getByRole('checkbox', { name: 'Efectos suaves' }).uncheck();
  await expect(page.locator('#obra')).toHaveAttribute('data-profile', 'standard');
});

test('sustained slow frames descend through WebGL and fall back without mutating progress', async ({ page }) => {
  test.setTimeout(65000);
  // Thin out the ticker callbacks using real time, independently of the app policy.
  await page.addInitScript(() => {
    const original = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => {
      const ready = performance.now() + 64;
      return original(function frame(time) {
        if (time < ready) original(frame);
        else callback(time);
      });
    };
  });
  const before = await openGallery(page);
  const art = page.locator('#obra');
  await expect(art).toHaveAttribute('data-profile', 'standard');
  await expect(art).toHaveAttribute('data-profile', 'light', { timeout: 18000 });
  await expect(art).toHaveAttribute('data-fallback', '', { timeout: 22000 });
  await expect(page.locator('#obra-svg [data-firma]')).toHaveAttribute('d', /^M.+L/);
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '{}'), storageKey)).toEqual(before);
});

test('the opt-in measurement saves real frame statistics and skips suspended time', async ({ page }) => {
  test.setTimeout(45000);
  await openGallery(page, '?medir=1');
  await page.getByText('Medición gráfica', { exact: true }).click();
  await page.getByRole('button', { name: 'Iniciar medición' }).click();
  await expect(page.getByText(/de 120 segundos activos/)).toBeVisible({ timeout: 10000 });
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const panel = page.locator('.medicion [role="status"]');
  const before = await panel.textContent();
  await page.waitForTimeout(15000);
  expect(await panel.textContent()).toBe(before);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.locator('#continuar').click();
  await expect(panel).not.toHaveText(before || '', { timeout: 5000 });
  await page.getByRole('button', { name: 'Detener medición' }).click();
  const next = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Guardar informe' }).click();
  const download = await next;
  const stream = await download.createReadStream();
  let body = '';
  for await (const chunk of stream) body += String(chunk);
  const report = JSON.parse(body);
  expect(report.seconds).toBeGreaterThan(0);
  expect(report.seconds).toBeLessThan(12);
  expect(report.perfiles[0]).toMatchObject({ profile: 'standard', maxDrawCalls: expect.any(Number), scenes: ['gallery'] });
});
