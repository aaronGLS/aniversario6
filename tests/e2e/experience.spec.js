import { expect, test } from '@playwright/test';
import { freshSnapshot, storageKey } from '../../src/core/state.js';

/** @param {string} name */
function url(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Falta ${name}`);
  return value;
}

test('opens on the same artifact at both mount points with local resources and no audio requests', async ({ page, browser }) => {
  console.log(`Chromium ${browser.version()} en ${process.platform} ${process.arch}`);
  for (const base of [url('SINFONIA_TEST_ROOT'), url('SINFONIA_TEST_PREFIX')]) {
    /** @type {Set<string>} */
    const requested = new Set();
    /** @type {string[]} */
    const failures = [];
    /** @param {import('@playwright/test').Request} request */
    const observe = (request) => requested.add(request.url());
    /** @param {import('@playwright/test').Response} response */
    const checkResponse = (response) => {
      if (response.status() >= 400) failures.push(response.url());
    };
    page.on('request', observe);
    page.on('response', checkResponse);
    await page.goto(base);
    await page.evaluate(async () => { await document.fonts.ready; });
    const art = page.locator('#obra-velo svg');
    const frame = await art.boundingBox();
    expect(frame).not.toBeNull();
    await page.getByRole('button', { name: 'Abrir mi regalo' }).click();
    await expect(page.getByRole('heading', { name: 'El comienzo' })).toBeFocused();
    await page.evaluate(async () => { await document.fonts.ready; });
    expect(await art.boundingBox()).toEqual(frame);
    expect([...requested].every((address) => address.startsWith(base))).toBe(true);
    expect([...requested].some((address) => address.includes('/audio/'))).toBe(false);
    for (const font of ['cormorant-600.woff2', 'manrope-400-600.woff2']) {
      expect(requested.has(new URL('fonts/' + font, base).href)).toBe(true);
    }
    expect(failures).toEqual([]);
    await page.reload();
    await page.getByRole('button', { name: 'Continuar mi regalo' }).click();
    await expect(page.getByRole('heading', { name: 'El comienzo' })).toBeVisible();
    page.off('request', observe);
    page.off('response', checkResponse);
  }
});

test('keyboard opens once and can resume the checkpoint before the opening ends', async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    document.addEventListener('DOMContentLoaded', () => { document.body.dataset.writes = '0'; });
    /** @this {Storage} @param {string} key @param {string} value */
    Storage.prototype.setItem = function (key, value) {
      document.body.dataset.writes = String(Number(document.body.dataset.writes) + 1);
      return original.call(this, key, value);
    };
  });
  await page.goto(url('SINFONIA_TEST_ROOT'));
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Abrir mi regalo' })).toBeFocused();
  await page.keyboard.press('Space');
  await page.locator('#abrir').evaluate((button) => button.dispatchEvent(new MouseEvent('click')));
  await expect(page.locator('body')).toHaveAttribute('data-writes', '1');
  const saved = await page.evaluate((key) => localStorage.getItem(key), storageKey);
  expect(saved && JSON.parse(saved)).toMatchObject({
    completedCount: 0, checkpoint: { route: 'act', index: 0, substate: 'interaction' },
  });
  await expect(page.locator('#movimiento')).toBeHidden();
  await page.reload();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'El comienzo' })).toBeFocused();
});

test('touch and reduced motion work at narrow and horizontal viewports', async ({ browser }) => {
  for (const viewport of [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
    const context = await browser.newContext({ hasTouch: true, reducedMotion: 'reduce', viewport });
    const page = await context.newPage();
    await page.goto(url('SINFONIA_TEST_PREFIX'));
    const button = page.getByRole('button', { name: 'Abrir mi regalo' });
    const box = await button.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(48);
    await page.evaluate(async () => { await document.fonts.ready; });
    const art = page.locator('#obra-velo svg');
    const frame = await art.boundingBox();
    expect(frame).not.toBeNull();
    expect(await documentSize(page)).toEqual([viewport.width, viewport.height]);
    await button.tap();
    await expect(page.getByRole('heading', { name: 'El comienzo' })).toBeFocused({ timeout: 1200 });
    expect(await art.boundingBox()).toEqual(frame);
    expect(await documentSize(page)).toEqual([viewport.width, viewport.height]);
    await context.close();
  }
});

/** @param {import('@playwright/test').Page} page */
function documentSize(page) {
  return page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
}

test('changing reduced motion ends the opening and the manual setting survives reload', async ({ page }) => {
  await page.goto(url('SINFONIA_TEST_ROOT'));
  await page.getByRole('button', { name: 'Abrir mi regalo' }).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.getByRole('heading', { name: 'El comienzo' })).toBeFocused({ timeout: 1200 });
  await page.getByText('Ajustes', { exact: true }).click();
  await page.getByRole('checkbox', { name: 'Menos movimiento' }).check();
  await page.reload();
  await page.getByRole('button', { name: 'Continuar mi regalo' }).click();
  await page.getByText('Ajustes', { exact: true }).click();
  await expect(page.getByRole('checkbox', { name: 'Menos movimiento' })).toBeChecked();
});

test('reset requires confirmation and leaves unrelated values alone', async ({ page }) => {
  await page.goto(url('SINFONIA_TEST_ROOT'));
  await page.evaluate(({ key, saved }) => {
    localStorage.setItem(key, JSON.stringify(saved));
    localStorage.setItem('other', 'keep');
  }, { key: storageKey, saved: freshSnapshot() });
  await page.reload();
  await page.getByRole('button', { name: 'Empezar de nuevo', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Seguir donde estaba' }).click();
  await expect(page.getByRole('button', { name: 'Continuar mi regalo' })).toBeVisible();
  await page.getByRole('button', { name: 'Empezar de nuevo', exact: true }).click();
  await page.getByRole('button', { name: 'Sí, empezar de nuevo' }).click();
  await expect(page.getByRole('button', { name: 'Abrir mi regalo' })).toBeFocused();
  expect(await page.evaluate((key) => [localStorage.getItem(key), localStorage.getItem('other')], storageKey))
    .toEqual([null, 'keep']);
});

test('corrupt data is recoverable and denied storage permits opening', async ({ page }) => {
  const base = url('SINFONIA_TEST_ROOT');
  await page.goto(base);
  await page.evaluate((key) => localStorage.setItem(key, '{'), storageKey);
  await page.reload();
  await expect(page.getByText('No pude recuperar el recorrido anterior.', { exact: false })).toBeVisible();
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new DOMException('denied', 'SecurityError'); },
  }));
  await page.reload();
  await expect(page.getByText('Esta vez podría no recordar', { exact: false })).toHaveCount(1);
  await page.getByRole('button', { name: 'Abrir mi regalo' }).click();
  await expect(page.getByRole('heading', { name: 'El comienzo' })).toBeVisible();
});

test('music is attempted in the gesture and a denial can be retried at both bases', async ({ browser }) => {
  for (const base of [url('SINFONIA_TEST_AUDIO_ROOT'), url('SINFONIA_TEST_AUDIO_PREFIX')]) {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    await context.addInitScript(() => {
      let attempts = 0;
      const sources = new Set();
      Object.defineProperty(window, 'AudioContext', { value: undefined });
      HTMLMediaElement.prototype.play = function () {
        sources.add(this);
        document.body.dataset.music = JSON.stringify({
          attempts: ++attempts, url: this.src, active: navigator.userActivation.isActive,
          elements: sources.size, volume: this.volume, loop: this.loop,
        });
        if (attempts === 1) return Promise.reject(new DOMException('blocked', 'NotAllowedError'));
        return Promise.resolve();
      };
    });
    const page = await context.newPage();
    await page.goto(base);
    const body = page.locator('body');
    await expect(body).not.toHaveAttribute('data-music', /./);
    await page.getByRole('button', { name: 'Abrir mi regalo' }).click();
    await expect(page.getByRole('heading', { name: 'El comienzo' })).toBeVisible();
    await page.getByRole('button', { name: 'Activar música' }).click();
    await expect(page.getByRole('button', { name: 'Pausar música' })).toBeVisible();
    const state = await body.getAttribute('data-music');
    expect(state && JSON.parse(state)).toEqual({
      attempts: 2, url: new URL('audio/musica.mp3', base).href, active: true,
      elements: 1, volume: 0.35, loop: true,
    });
    await context.close();
  }
});

for (const failure of ['404', 'red', 'inválido']) {
  test(`audio ${failure} leaves the visual shell available`, async ({ page }) => {
    const base = url('SINFONIA_TEST_AUDIO_PREFIX');
    await page.route(new URL('audio/musica.mp3', base).href, (route) => {
      if (failure === 'red') return route.abort('failed');
      if (failure === '404') return route.fulfill({ status: 404 });
      return route.fulfill({ contentType: 'audio/mpeg', body: 'invalid MP3' });
    });
    await page.goto(base);
    const request = page.waitForRequest(new URL('audio/musica.mp3', base).href);
    await page.getByRole('button', { name: 'Abrir mi regalo' }).click();
    await request;
    await expect(page.getByText('La música no está disponible ahora, pero tu regalo sigue aquí.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'El comienzo' })).toBeVisible();
  });
}
