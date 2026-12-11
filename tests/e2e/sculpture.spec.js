import { expect, test } from '@playwright/test';
import { freshSnapshot, storageKey } from '../../src/core/state.js';
import { checkPostcard, checkSvgPostcard } from './postcard.js';
import { previewStorageKey } from '../../src/preview/state.js';

/** @typedef {import('@playwright/test').Page} Page */
/** @typedef {import('../../src/core/state.js').Snapshot} Snapshot */

test.use({ reducedMotion: 'reduce' });

/** @param {string} name */
function base(name) {
  const address = process.env[name];
  if (!address) throw new Error(`Falta ${name}`);
  return address;
}

/** @param {Page} page @param {'webgl' | 'svg'} [mode] */
async function openPreview(page, mode = 'webgl') {
  const url = new URL('fase2.html', base('SINFONIA_TEST_SCULPTURE'));
  await page.goto(url.href);
  await expect(page.getByRole('heading', { name: 'Nuestra sinfonía' })).toBeVisible();
  await expect(page.locator('.escultura')).toHaveAttribute('data-renderer', mode, { timeout: 10000 });
}

/** @param {Page} page */
async function saved(page) {
  const raw = await page.evaluate((key) => localStorage.getItem(key), previewStorageKey);
  if (!raw) throw new Error('Falta la composición guardada');
  return /** @type {Snapshot} */ (JSON.parse(raw));
}

/** @param {Page} page @param {string} name */
async function profile(page, name) {
  const select = page.locator('#perfil');
  if (!await select.isVisible()) await page.getByText('Ajustes', { exact: true }).click();
  await select.selectOption(name);
  await expect(page.locator('.escultura')).toHaveAttribute('data-profile', name);
  await page.getByText('Ajustes', { exact: true }).click();
}

/** @param {Page} page */
async function drawSignature(page) {
  await page.getByRole('button', { name: 'La complicidad' }).click();
  const plane = await page.locator('#gesto-dibujo').boundingBox();
  if (!plane) throw new Error('El plano de dibujo está oculto');
  const trace = [[0.17, 0.62], [0.31, 0.29], [0.82, 0.36], [0.64, 0.58], [0.30, 0.63], [0.59, 0.82]];
  await page.mouse.move(plane.x + trace[0][0] * plane.width, plane.y + trace[0][1] * plane.height);
  await page.mouse.down();
  for (const [x, y] of trace.slice(1)) await page.mouse.move(plane.x + x * plane.width, plane.y + y * plane.height, { steps: 6 });
  await expect(page.locator('#borrador')).toHaveAttribute('d', /^M.+L/);
  await page.mouse.up();
  await expect(page.locator('#gesto-dibujo')).toBeHidden();
  const latest = await saved(page);
  await page.getByRole('button', { name: 'Volver a dibujar' }).click();
  await expect(page.locator('#gesto-dibujo')).toBeVisible();
  expect(await saved(page)).toEqual(latest);
  await page.getByRole('button', { name: 'Conservar mi trazo' }).click();
  await expect(page.getByRole('button', { name: 'La complicidad' })).toBeFocused();
}

test('the sculpture preview is excluded from both production mount points', async ({ request, page }) => {
  for (const name of ['SINFONIA_TEST_ROOT', 'SINFONIA_TEST_PREFIX']) {
    const url = new URL('fase2.html', base(name));
    const response = await request.get(url.href);
    expect(response.status()).toBe(404);
  }
  /** @type {string[]} */
  const requests = [];
  page.on('request', (request) => requests.push(request.url()));
  await openPreview(page);
  await page.evaluate(() => document.fonts.ready);
  expect(requests.every((url) => url.startsWith(base('SINFONIA_TEST_SCULPTURE')))).toBe(true);
  await expect(page.locator('#obra-webgl')).toBeVisible();
});

test('ring drag, keyboard adjustments and a finished stroke survive reload and backend changes', async ({ page }) => {
  await openPreview(page);
  const original = JSON.stringify(freshSnapshot());
  await page.evaluate(({ key, original }) => localStorage.setItem(key, original), { key: storageKey, original });
  const target = await page.locator('#gesto-anillo').boundingBox();
  if (!target) throw new Error('Falta el área de arrastre');
  const y = target.y + target.height * 0.54;
  await page.mouse.move(target.x + target.width * 0.28, y);
  await page.mouse.down();
  await page.mouse.move(target.x + target.width * 0.66, y, { steps: 10 });
  const dragged = Number((await page.locator('#angulo').textContent())?.replace('°', ''));
  expect(dragged).toBeCloseTo(26.6, 0);
  expect(await page.evaluate((key) => localStorage.getItem(key), previewStorageKey)).toBeNull();
  await page.mouse.up();

  await page.locator('#anillo').selectOption('1');
  await page.getByRole('button', { name: 'Girar a la izquierda' }).focus();
  await page.keyboard.press('Space');
  await page.locator('#anillo').selectOption('2');
  await page.getByRole('button', { name: 'Girar a la derecha' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Conservar esta armonía' }).click();
  await drawSignature(page);

  const edited = await saved(page);
  expect(edited.ringOffsetsDeg).toEqual([dragged, -5, 5]);
  expect(edited.drawing).toMatchObject({ kind: 'custom' });
  expect(edited.drawing?.points.length).toBeGreaterThan(5);
  await profile(page, 'svg');
  await expect(page.locator('#obra-svg [data-petalo]')).toHaveCount(6);
  const finalPaths = await page.locator('#obra-svg [data-anillo], #obra-svg [data-firma]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('d')));
  await page.reload();
  await expect(page.locator('#angulo')).toHaveText(`${dragged}°`);
  await profile(page, 'svg');
  expect(await page.locator('#obra-svg [data-anillo], #obra-svg [data-firma]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('d')))).toEqual(finalPaths);
  await profile(page, 'light');
  await expect(page.locator('#obra-webgl')).toBeVisible();
  expect(await saved(page)).toEqual(edited);
  expect(await page.evaluate((key) => localStorage.getItem(key), storageKey)).toBe(original);
});

test('orientation change and lost capture restore the last stable edits', async ({ page }) => {
  await openPreview(page);
  await page.getByRole('button', { name: 'Girar a la derecha' }).click();
  const stable = await saved(page);
  const ring = await page.locator('#gesto-anillo').boundingBox();
  if (!ring) throw new Error('Falta el área de arrastre');
  await page.mouse.move(ring.x + ring.width * 0.24, ring.y + ring.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(ring.x + ring.width * 0.95, ring.y + ring.height * 0.5);
  await expect(page.locator('#angulo')).toHaveText('35°');
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator('#angulo')).toHaveText('5°');
  await page.mouse.up();

  await page.getByRole('button', { name: 'La complicidad' }).click();
  const target = page.locator('#gesto-dibujo');
  await target.evaluate((node) => node.addEventListener('pointerdown', (event) => {
    if (event instanceof PointerEvent) node.setAttribute('data-pointer', String(event.pointerId));
  }, { once: true }));
  const plane = await target.boundingBox();
  if (!plane) throw new Error('Falta el plano de dibujo');
  await page.mouse.move(plane.x + 15, plane.y + 15);
  await page.mouse.down();
  await page.mouse.move(plane.x + 70, plane.y + 70);
  const pointerId = Number(await target.getAttribute('data-pointer'));
  await target.evaluate((node, id) => node.releasePointerCapture(id), pointerId);
  await page.mouse.move(plane.x + 90, plane.y + 90);
  await expect(page.locator('#borrador')).toHaveAttribute('d', '');
  await page.mouse.up();
  expect(await saved(page)).toEqual(stable);
});

test('touch alternatives work in SVG when WebGL and storage are unavailable', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  try {
    await context.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: function (/** @type {string} */ type, /** @type {unknown} */ options) {
        return type === 'webgl2' ? null : Reflect.apply(getContext, this, [type, options]);
      } });
      Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } });
    });
    const page = await context.newPage();
    await openPreview(page, 'svg');
    await expect(page.locator('#aviso-grafico')).toContainText('una versión más ligera');
    const left = page.getByRole('button', { name: 'Girar a la izquierda' });
    expect((await left.boundingBox())?.height).toBeGreaterThanOrEqual(48);
    await left.tap();
    await expect(page.locator('#angulo')).toHaveText('-5°');
    await page.getByRole('button', { name: 'La complicidad' }).tap();
    await page.locator('#gesto-dibujo').tap();
    const circle = await page.locator('#obra-svg [data-firma]').getAttribute('d');
    expect(circle?.split('L')).toHaveLength(32);
    await page.getByRole('button', { name: 'Usar una estrella' }).tap();
    expect(await page.locator('#obra-svg [data-firma]').getAttribute('d')).not.toBe(circle);
    await expect(page.locator('#aviso-datos')).toContainText('podría no recordar');
  } finally {
    await context.close();
  }
});

test('losing WebGL after editing presents the same composition in SVG', async ({ page }) => {
  await openPreview(page);
  await page.getByRole('button', { name: 'Girar a la derecha' }).click();
  const before = await saved(page);
  await page.locator('#obra-webgl').evaluate((canvas) => {
    if (!(canvas instanceof HTMLCanvasElement)) throw new Error('Falta el canvas');
    const loss = canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context');
    if (!loss) throw new Error('No se puede simular la pérdida');
    loss.loseContext();
  });
  await expect(page.locator('#aviso-grafico')).toContainText('una versión más ligera');
  await expect(page.locator('#obra-svg [data-anillo]').first()).toBeVisible();
  await expect(page.locator('#angulo')).toHaveText('5°');
  expect(await saved(page)).toEqual(before);
});

test('exports the personalized trace to PNG from WebGL and SVG and keeps the WebGL frame editable', async ({ page }) => {
  await openPreview(page);
  await drawSignature(page);
  const composition = await saved(page);
  const dimensions = () => page.locator('#obra-webgl').evaluate((canvas) => [canvas.getAttribute('width'), canvas.getAttribute('height')]);
  const before = await dimensions();
  await page.evaluate(() => {
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    /** @this {CanvasRenderingContext2D} @param {CanvasImageSource} image @param {...number} coordinates */
    const observe = function (image, ...coordinates) {
      if (image instanceof HTMLCanvasElement && image.id === 'obra-webgl') {
        document.body.dataset.postcardMode = 'webgl';
        if (document.body.dataset.forceFlat === 'true') throw new Error('Lectura simulada');
      } else if (image instanceof HTMLImageElement && image.src.startsWith('blob:')) document.body.dataset.postcardMode = 'svg';
      Reflect.apply(draw, this, [image, ...coordinates]);
    };
    CanvasRenderingContext2D.prototype.drawImage = observe;
  });
  await checkPostcard(page, composition);
  await expect(page.locator('body')).toHaveAttribute('data-postcard-mode', 'webgl');
  expect(await dimensions()).toEqual(before);
  await page.evaluate(() => { document.body.dataset.forceFlat = 'true'; });
  await checkPostcard(page, composition);
  await expect(page.locator('body')).toHaveAttribute('data-postcard-mode', 'svg');
  expect(await dimensions()).toEqual(before);
  await page.getByRole('button', { name: 'La armonía' }).click();
  await page.getByRole('button', { name: 'Girar a la derecha' }).click();
  await expect(page.locator('#angulo')).toHaveText('5°');
  await page.getByRole('button', { name: 'Conservar esta armonía' }).click();
  await profile(page, 'svg');
  await checkPostcard(page, await saved(page));
});

test('a failed PNG encoder offers a downloadable SVG with the drawing and names', async ({ page }) => {
  await openPreview(page);
  await drawSignature(page);
  await profile(page, 'svg');
  await page.evaluate(() => { HTMLCanvasElement.prototype.toBlob = (/** @type {BlobCallback} */ callback) => callback(null); });
  await page.getByRole('button', { name: 'Guardar este recuerdo' }).click();
  const link = page.getByRole('link', { name: 'Guardar el recuerdo en SVG' });
  await expect(link).toBeVisible();
  const pending = page.waitForEvent('download');
  await link.click();
  await checkSvgPostcard(page, await pending, await saved(page));
});
