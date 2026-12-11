import { readFile } from 'node:fs/promises';
import { expect } from '@playwright/test';
import { finalSculpture, fitSculpture, signaturePoint } from '../../src/graphics/shape.js';
import { pathData } from '../../src/graphics/svg-sculpture.js';

/** @typedef {import('@playwright/test').Page} Page */
/** @typedef {import('../../src/core/state.js').Snapshot} Snapshot */

/** @param {Page} page @param {Snapshot} composition */
export async function checkPostcard(page, composition) {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Guardar este recuerdo' }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe('Nuestra_sinfonia_6_meses.png');
  const file = await readFile(await download.path());
  const model = finalSculpture(composition);
  const { project } = fitSculpture(1080, 1012);
  const anchors = model.drawing?.points.filter((_, i) => i % 6 === 0).map((point) => project(signaturePoint(point))) ?? [];
  expect(anchors.length).toBeGreaterThan(3);
  const result = await page.evaluate(async ({ bytes, anchors }) => {
    const image = await createImageBitmap(new Blob([Uint8Array.from(atob(bytes), (character) => character.charCodeAt(0))], { type: 'image/png' }));
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo leer la postal');
    ctx.drawImage(image, 0, 0);
    const hits = anchors.filter(({ x, y }) => {
      const pixels = ctx.getImageData(Math.round(x) - 4, Math.round(y) + 131, 9, 9).data;
      for (let index = 0; index < pixels.length; index += 4) {
        if (pixels[index] > 160 && pixels[index + 1] > 120 && pixels[index] > pixels[index + 2]) return true;
      }
      return false;
    });
    image.close();
    return { size: [canvas.width, canvas.height], ink: hits.length / anchors.length };
  }, { bytes: file.toString('base64'), anchors });
  expect(result.size).toEqual([1080, 1350]);
  expect(result.ink).toBeGreaterThan(0.8);
}

/** @param {Page} page @param {import('@playwright/test').Download} download @param {Snapshot} composition */
export async function checkSvgPostcard(page, download, composition) {
  expect(download.suggestedFilename()).toBe('Nuestra_sinfonia_6_meses.svg');
  const source = await readFile(await download.path(), 'utf8');
  const result = await page.evaluate((xml) => {
    const parse = new DOMParser().parseFromString(xml, 'image/svg+xml');
    return {
      dimensions: parse.documentElement.getAttribute('viewBox'),
      ink: parse.querySelector('[data-firma]')?.getAttribute('d'),
      labels: Array.from(parse.querySelectorAll('text'), (node) => node.textContent),
    };
  }, source);
  const { project } = fitSculpture(1080, 1012);
  const ink = pathData(composition.drawing?.points.map((point) => project(signaturePoint(point))) ?? []);
  expect(ink).toMatch(/^M/);
  expect(result).toEqual({
    dimensions: '0 0 1080 1350',
    ink,
    labels: ['Seis meses contigo', 'La sinfonía de nosotros', 'Aarón y Auriana'],
  });
}
