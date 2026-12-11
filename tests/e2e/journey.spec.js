import { expect, test } from '@playwright/test';
import { storageKey } from '../../src/core/state.js';
import { checkPostcard, checkSvgPostcard } from './postcard.js';

/** @typedef {import('@playwright/test').Page} Page */
/** @typedef {import('@playwright/test').Locator} Locator */
/** @typedef {import('../../src/core/state.js').Snapshot} Snapshot */

const titles = ['El comienzo', 'La conexión', 'La armonía', 'La complicidad', 'El crecimiento', 'Nosotros'];
const startLabels = ['Encender nuestra luz', 'Unir nuestras luces', 'Conservar esta armonía', 'Conservar mi trazo',
  'Hacer crecer nuestra flor', 'Unir nuestra sinfonía'];

test.use({ launchOptions: { args: process.platform === 'win32' ? ['--enable-gpu', '--use-angle=d3d11'] : [] } });

/** @param {'ROOT' | 'PREFIX'} mount */
function url(mount) {
  const address = process.env['SINFONIA_TEST_' + mount];
  if (!address) throw new Error('Falta la URL de Playwright');
  return address;
}

/** @param {Page} page @returns {Promise<Snapshot>} */
async function saved(page) {
  const raw = await page.evaluate((key) => localStorage.getItem(key), storageKey);
  if (!raw) throw new Error('Falta el progreso persistido');
  return JSON.parse(raw);
}

/** @param {Page} page */
async function forceSvg(page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = /** @type {typeof original} */ (function (/** @type {string} */ mode, ...args) {
      return mode === 'webgl2' ? null : Reflect.apply(original, this, [mode, ...args]);
    });
  });
}

/** @param {Page} page @param {number} index */
async function interaction(page, index) {
  await expect(page.getByRole('heading', { name: titles[index], exact: true })).toBeVisible();
  await expect(page.locator('.escenario')).toHaveAttribute('data-transicion', '');
  await expect(page.locator('#paso')).toHaveText(String(index + 1) + ' de 6');
  await expect(page.locator('#interaccion')).toBeVisible();
}

/** @param {Page} page @param {number} index */
async function reflection(page, index) {
  await expect(page.locator('#mensaje')).toBeVisible({ timeout: 10000 });
  expect(await saved(page)).toMatchObject({
    completedCount: index + 1, checkpoint: { route: 'act', index, substate: 'reflection' },
  });
}

/** @param {Page} page */
async function alternatives(page) {
  const details = page.locator('#alternativas');
  if (!(await details.evaluate((element) => element.hasAttribute('open')))) await details.locator('summary').click();
}

/** @param {Page} page @param {number} index @param {boolean} [useStar] */
async function equivalent(page, index, useStar = true) {
  if (index !== 2 && index !== 3) await alternatives(page);
  if (index === 3 && useStar) {
    await alternatives(page);
    await page.getByRole('button', { name: 'Usar una estrella' }).click();
  }
  await page.getByRole('button', { name: startLabels[index], exact: true }).click();
}

/** @param {Locator} locator */
async function center(locator) {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  if (!box) throw new Error('No se encontró el objetivo del gesto');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** @param {Page} page @param {{x: number, y: number}} from @param {{x: number, y: number}} to */
async function drag(page, from, to) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 10 });
  await page.mouse.up();
}

/** @param {Page} page */
async function resume(page) {
  await page.reload();
  await page.getByRole('button', { name: 'Continuar mi regalo' }).click();
}

/** @param {Page} page */
async function finishLetter(page) {
  await page.getByRole('button', { name: 'Leer mi carta', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Auriana:', exact: true })).toBeFocused();
  await expect(page.locator('#cuerpo-carta p')).toHaveCount(7);
  await expect(page.locator('#firma-carta')).toContainText('Con mucho amor,');
  await page.getByRole('button', { name: 'Volver a nuestra sinfonía', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Nuestra sinfonía', exact: true })).toBeFocused();
}

test('the public route completes six real gestures and exports the accepted work from an orbited gallery', async ({ page }) => {
  test.setTimeout(150000);
  await page.setViewportSize({ width: 1366, height: 768 });
  /** @type {string[]} */
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(url('ROOT'));
  await page.getByRole('button', { name: 'Abrir mi regalo' }).click();
  await interaction(page, 0);

  await page.locator('#gesto-nucleo').dblclick();
  await reflection(page, 0);
  await page.locator('#siguiente').evaluate((element) => {
    if (element instanceof HTMLButtonElement) { element.click(); element.click(); }
  });
  await interaction(page, 1);
  await expect(page.locator('#obra')).toHaveAttribute('data-renderer', 'webgl', { timeout: 10000 });

  const rose = await center(page.locator('#gesto-rosa'));
  const lavender = await center(page.locator('#gesto-lavanda'));
  await drag(page, rose, { x: rose.x + 25, y: rose.y + 44 });
  await expect(page.locator('#gesto-rosa')).toBeVisible();
  expect((await saved(page)).completedCount).toBe(1);
  await drag(page, await center(page.locator('#gesto-rosa')), lavender);
  await reflection(page, 1);
  await page.locator('#siguiente').click();
  await interaction(page, 2);

  await alternatives(page);
  await page.locator('#anillo').selectOption('2');
  await page.getByRole('button', { name: 'Girar a la izquierda' }).click();
  const ring = await center(page.locator('#gesto-anillo'));
  await drag(page, { x: ring.x + 35, y: ring.y + 7 }, { x: ring.x + 148, y: ring.y + 7 });
  expect((await saved(page)).ringOffsetsDeg.some((degrees) => degrees !== 0 && degrees !== -5)).toBe(true);
  await page.getByRole('button', { name: 'Conservar esta armonía' }).click();
  await reflection(page, 2);
  const rings = (await saved(page)).ringOffsetsDeg;
  await page.locator('#siguiente').click();
  await interaction(page, 3);

  const drawing = await page.locator('#gesto-dibujo').boundingBox();
  if (!drawing) throw new Error('Falta el plano de dibujo');
  const { x, y, width: w, height: h } = drawing;
  await page.mouse.move(x + w * 0.22, y + h * 0.7);
  await page.mouse.down();
  for (const [u, v] of [[0.36, 0.2], [0.74, 0.29], [0.54, 0.53], [0.78, 0.71], [0.33, 0.77]]) {
    await page.mouse.move(x + w * u, y + h * v, { steps: 8 });
  }
  await expect(page.locator('#borrador')).toHaveAttribute('d', /^M/);
  await page.mouse.up();
  const ink = (await saved(page)).drawing;
  expect(ink?.kind).toBe('custom');
  expect(ink?.points.length).toBeGreaterThan(20);
  await page.getByRole('button', { name: 'Volver a dibujar' }).click();
  const newDrawing = await center(page.locator('#gesto-dibujo'));
  await page.mouse.move(newDrawing.x, newDrawing.y);
  await page.mouse.down();
  await page.mouse.move(newDrawing.x + 24, newDrawing.y + 35, { steps: 4 });
  await page.setViewportSize({ width: 1320, height: 768 });
  await expect(page.locator('#borrador')).toHaveAttribute('d', '');
  await page.mouse.up();
  expect((await saved(page)).drawing).toEqual(ink);
  await resume(page);
  await interaction(page, 3);
  await page.getByRole('button', { name: 'Conservar mi trazo' }).click();
  await reflection(page, 3);
  await page.locator('#siguiente').click();
  await interaction(page, 4);

  const core = page.locator('#gesto-nucleo');
  await core.evaluate((target) => target.addEventListener('pointerdown', (event) => {
    if (target instanceof HTMLElement && event instanceof PointerEvent) target.dataset.punteroPrueba = String(event.pointerId);
  }, { once: true }));
  const light = await center(core);
  await page.mouse.move(light.x, light.y);
  await page.mouse.down();
  await expect.poll(() => core.evaluate((el) => Number.parseFloat(el.style.getPropertyValue('--crecimiento')))).toBeGreaterThan(11);
  await core.evaluate((target) => {
    target.dispatchEvent(new PointerEvent('pointercancel', { pointerId: Number(target.dataset.punteroPrueba), bubbles: true }));
  });
  await page.mouse.up();
  const partial = (await saved(page)).growth;
  expect(partial).toBeGreaterThan(0);
  expect(partial).toBeLessThan(1);
  await page.getByText('Ajustes', { exact: true }).click();
  await page.getByRole('button', { name: 'Pausar el regalo' }).click();
  await expect(page.locator('#continuar')).toBeFocused();
  expect((await saved(page)).growth).toBe(partial);
  await page.locator('#continuar').click();
  await page.mouse.move(light.x, light.y);
  await page.mouse.down();
  await reflection(page, 4);
  await page.mouse.up();
  await page.locator('#siguiente').click();
  await interaction(page, 5);

  const handle = await center(page.locator('#gesto-union'));
  const halo = await center(page.locator('#aro-temporal'));
  await drag(page, handle, halo);
  await reflection(page, 5);
  expect(await saved(page)).toMatchObject({ ringOffsetsDeg: rings, drawing: ink, growth: 1, completedCount: 6 });
  const start = Date.now();
  await page.getByRole('button', { name: 'Ver nuestra sinfonía', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Leer mi carta', exact: true })).toBeVisible({ timeout: 18000 });
  expect(Date.now() - start).toBeGreaterThanOrEqual(9500);
  await expect(page.getByRole('heading', { name: 'Aarón y Auriana' })).toBeVisible();
  await finishLetter(page);

  const orbit = await center(page.locator('#giro-de-vista'));
  await drag(page, orbit, { x: orbit.x + 132, y: orbit.y + 79 });
  const final = await saved(page);
  expect(final).toMatchObject({ ringOffsetsDeg: rings, drawing: ink, finaleSeen: true, checkpoint: { route: 'gallery' } });
  await checkPostcard(page, final);
  await expect(page.getByRole('link', { name: 'Abrir imagen para guardarla' })).toBeVisible();
  await page.locator('#obra-webgl').evaluate((canvas) => {
    if (canvas instanceof HTMLCanvasElement) canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
  });
  await expect(page.locator('#obra')).toHaveAttribute('data-renderer', 'svg');
  await expect(page.locator('#obra-svg [data-firma]')).toHaveAttribute('d', /^M/);
  expect(await saved(page)).toEqual(final);
  expect(errors).toEqual([]);
});

test('every movement survives reload before, during and after its stable commit', async ({ page }) => {
  test.setTimeout(105000);
  await forceSvg(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url('PREFIX'));
  await page.getByRole('button', { name: 'Abrir mi regalo' }).click();
  for (let index = 0; index < titles.length; index++) {
    await interaction(page, index);
    await resume(page);
    await interaction(page, index);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    if (index === 2) {
      await alternatives(page);
      await page.locator('#anillo').selectOption('1');
      await page.getByRole('button', { name: 'Girar a la derecha' }).click();
    }
    await equivalent(page, index);
    await expect(page.locator('.escenario')).toHaveAttribute('data-transicion', 'movement', { timeout: 6500 });
    expect((await saved(page)).completedCount).toBe(index);
    const draft = await saved(page);
    await resume(page);
    await interaction(page, index);
    expect(await saved(page)).toEqual(draft);

    await equivalent(page, index, false);
    await expect(page.locator('.escenario')).toHaveAttribute('data-transicion', 'movement', { timeout: 6500 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await reflection(page, index);
    const complete = await saved(page);
    await resume(page);
    await reflection(page, index);
    expect(await saved(page)).toEqual(complete);
    if (index !== 5) await page.locator('#siguiente').click();
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.getByRole('button', { name: 'Ver nuestra sinfonía', exact: true }).click();
  await expect(page.locator('.escenario')).toHaveAttribute('data-transicion', 'finale');
  await resume(page);
  await expect(page.getByRole('button', { name: 'Ver nuestra sinfonía', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Ver el resultado', exact: true }).click();
  await resume(page);
  await expect(page.getByRole('button', { name: 'Leer mi carta' })).toBeVisible();
  await page.getByRole('button', { name: 'Leer mi carta' }).click();
  await resume(page);
  await expect(page.getByRole('heading', { name: 'Auriana:' })).toBeVisible();
  await page.getByRole('button', { name: 'Volver a nuestra sinfonía' }).click();
  await resume(page);
  await expect(page.getByRole('heading', { name: 'Nuestra sinfonía', exact: true })).toBeVisible();
  expect(await saved(page)).toMatchObject({ completedCount: 6, ringOffsetsDeg: [0, 5, 0], drawing: { kind: 'star' },
    finaleSeen: true, checkpoint: { route: 'gallery' } });
});

/** @param {Page} page @param {Locator} target */
async function keyboardActivate(page, target) {
  await expect(target).toBeVisible();
  for (let tab = 0; tab < 25; tab++) {
    if (await target.evaluate((element) => element === document.activeElement)) {
      await page.keyboard.press('Enter');
      return;
    }
    await page.keyboard.press('Tab');
  }
  throw new Error('No se alcanzó el control por teclado');
}

test('keyboard reaches the letter and read-only replays return to the same SVG gallery', async ({ page }) => {
  test.setTimeout(70000);
  await forceSvg(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url('ROOT'));
  await keyboardActivate(page, page.getByRole('button', { name: 'Abrir mi regalo' }));
  for (let index = 0; index < titles.length; index++) {
    await interaction(page, index);
    if (index !== 4) await keyboardActivate(page, page.locator('#alternativas summary'));
    if (index === 2) await keyboardActivate(page, page.getByRole('button', { name: 'Girar a la derecha' }));
    if (index === 3) await keyboardActivate(page, page.getByRole('button', { name: 'Usar una estrella' }));
    await keyboardActivate(page, page.getByRole('button', { name: startLabels[index], exact: true }));
    await reflection(page, index);
    await keyboardActivate(page, page.locator('#siguiente'));
  }
  await keyboardActivate(page, page.getByRole('button', { name: 'Leer mi carta' }));
  await expect(page.getByRole('heading', { name: 'Auriana:' })).toBeFocused();
  await keyboardActivate(page, page.getByRole('button', { name: 'Volver a nuestra sinfonía' }));
  await expect(page.getByRole('heading', { name: 'Nuestra sinfonía', exact: true })).toBeFocused();
  const composition = await saved(page);

  await keyboardActivate(page, page.getByRole('button', { name: 'Repetir el final' }));
  await expect(page.getByRole('heading', { name: 'Nuestra sinfonía', exact: true })).toBeFocused();
  await keyboardActivate(page, page.locator('#reproducciones summary'));
  await keyboardActivate(page, page.getByRole('button', { name: 'La complicidad', exact: true }));
  await expect(page.getByRole('heading', { name: 'Nuestra sinfonía', exact: true })).toBeFocused();
  expect(await saved(page)).toEqual(composition);

  await page.evaluate(() => { HTMLCanvasElement.prototype.toBlob = (/** @type {BlobCallback} */ callback) => callback(null); });
  await keyboardActivate(page, page.getByRole('button', { name: 'Guardar este recuerdo' }));
  const svg = page.getByRole('link', { name: 'Guardar el recuerdo en SVG' });
  await expect(svg).toBeVisible();
  const download = page.waitForEvent('download');
  await keyboardActivate(page, svg);
  await checkSvgPostcard(page, await download, composition);
  expect(await saved(page)).toEqual(composition);
});

test('touch alternatives complete the entire gift on narrow SVG with storage denied', async ({ browser }) => {
  test.setTimeout(70000);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 },
    hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    await forceSvg(page);
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('denied', 'SecurityError'); },
    }));
    await page.goto(url('PREFIX'));
    await page.getByRole('button', { name: 'Abrir mi regalo' }).tap();
    for (let index = 0; index < titles.length; index++) {
      await interaction(page, index);
      if (index !== 2 && index !== 4) await page.locator('#alternativas summary').tap();
      if (index === 3) await page.getByRole('button', { name: 'Usar una estrella' }).tap();
      await page.getByRole('button', { name: startLabels[index], exact: true }).tap();
      await expect(page.locator('#mensaje')).toBeVisible();
      await page.locator('#siguiente').tap();
    }
    await page.getByRole('button', { name: 'Leer mi carta' }).tap();
    await page.getByRole('button', { name: 'Volver a nuestra sinfonía' }).tap();
    await expect(page.getByRole('heading', { name: 'Nuestra sinfonía', exact: true })).toBeVisible();
    await expect(page.locator('#aviso-datos')).toContainText('Esta vez podría no recordar');
    await expect(page.locator('#obra-svg [data-petalo]')).toHaveCount(6);
    await expect(page.locator('#obra-svg [data-firma]')).toHaveAttribute('d', /^M/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  } finally {
    await context.close();
  }
});
