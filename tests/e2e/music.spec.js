import { existsSync } from 'node:fs';
import { expect, test } from '@playwright/test';

/** @typedef {import('@playwright/test').Page} Page */
/** @typedef {{media: HTMLAudioElement[], gesture: boolean[], outputs: GainNode[], sources: number}} AudioProbe */

const track = new URL('../../public/audio/musica.mp3', import.meta.url);
test.skip(!existsSync(track), 'Esta comprobación usa el MP3 elegido para el regalo.');

/** @param {Page} page @param {boolean} direct */
async function observeAudio(page, direct) {
  await page.addInitScript((direct) => {
    /** @type {AudioProbe} */
    const probe = { media: [], gesture: [], outputs: [], sources: 0 };
    Object.defineProperty(window, 'musicProbe', { value: probe });
    window.Audio = new Proxy(window.Audio, {
      construct(Audio, args) {
        const media = Reflect.construct(Audio, args);
        probe.media.push(media);
        return media;
      },
    });
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      probe.gesture.push(navigator.userActivation.isActive);
      return play.call(this);
    };
    if (direct) Object.defineProperty(window, 'AudioContext', { value: undefined });
    else {
      const source = AudioContext.prototype.createMediaElementSource;
      AudioContext.prototype.createMediaElementSource = function (/** @type {HTMLMediaElement} */ media) {
        probe.sources++;
        return source.call(this, media);
      };
      const gain = AudioContext.prototype.createGain;
      AudioContext.prototype.createGain = function () {
        const output = gain.call(this);
        probe.outputs.push(output);
        return output;
      };
    }
    // The SVG core exposes the same visual response without requiring GPU readback.
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = /** @type {typeof getContext} */ (function (/** @type {string} */ mode, ...args) {
      return mode === 'webgl2' ? null : Reflect.apply(getContext, this, [mode, ...args]);
    });
  }, direct);
}

/** @param {Page} page */
function playback(page) {
  return page.evaluate(() => {
    const probe = /** @type {AudioProbe} */ (Reflect.get(window, 'musicProbe'));
    const player = probe.media.at(-1);
    if (!player) throw new Error('Falta el elemento de audio');
    return { time: player.currentTime, duration: player.duration, paused: player.paused, muted: player.muted,
      volume: player.volume, gain: probe.outputs[0]?.gain.value, tracks: probe.media.length, sources: probe.sources,
      gestures: probe.gesture, url: player.currentSrc, playing: probe.media.filter((media) => !media.paused).length };
  });
}

/** @param {'ROOT' | 'PREFIX'} mount */
function url(mount) {
  const address = process.env['SINFONIA_TEST_AUDIO_' + mount];
  if (!address) throw new Error('Falta el servidor con la pista');
  return address;
}

test('the local MP3 starts with the opening gesture, loops, and follows retained audio preferences', async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 390, height: 844 });
  await observeAudio(page, false);
  const base = url('PREFIX');
  await page.goto(base);
  expect(await playback(page)).toMatchObject({ paused: true, url: '', gestures: [] });
  await page.getByRole('button', { name: 'Abrir mi regalo', exact: true }).click();
  await expect.poll(() => playback(page)).toMatchObject({
    paused: false, gestures: [true], tracks: 1, sources: 1, gain: expect.closeTo(0.35, 2),
    url: new URL('audio/musica.mp3', base).href,
  });
  await expect.poll(async () => (await playback(page)).time).toBeGreaterThan(0);

  await page.locator('#gesto-nucleo').click();
  await expect(page.locator('#mensaje')).toBeVisible();
  await page.getByRole('button', { name: 'Pausar música', exact: true }).click();
  await expect(page.locator('#obra-plana-halo stop').first()).toHaveAttribute('stop-opacity', '0.8');
  const baseline = page.locator('#obra-svg circle[fill$="-nucleo)"]');
  const radius = Number(await baseline.getAttribute('r'));
  await page.getByRole('button', { name: 'Reanudar música', exact: true }).click();
  await expect.poll(async () => Number(await baseline.getAttribute('r'))).toBeGreaterThan(radius);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(async () => Number(await baseline.getAttribute('r'))).toBe(radius);

  await page.locator('#ajustes').click();
  await page.getByRole('slider', { name: 'Volumen de la música' }).fill('54');
  await expect.poll(async () => (await playback(page)).gain).toBeCloseTo(0.54);
  const mute = page.getByRole('checkbox', { name: 'Silenciar música' });
  await mute.check();
  await expect.poll(async () => (await playback(page)).gain).toBeCloseTo(0);
  await mute.uncheck();

  await page.evaluate(() => {
    const probe = /** @type {AudioProbe} */ (Reflect.get(window, 'musicProbe'));
    probe.media[0].currentTime = probe.media[0].duration - 0.3;
  });
  await expect.poll(async () => (await playback(page)).time).toBeLessThan(3);
  expect(await playback(page)).toMatchObject({ tracks: 1, sources: 1, playing: 1 });
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const paused = await playback(page);
  expect(paused.paused).toBe(true);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(await playback(page)).toMatchObject({ paused: true, time: paused.time });
  await page.locator('#continuar').click();
  await expect.poll(async () => (await playback(page)).time).toBeGreaterThan(paused.time);
  await page.locator('#ajustes').click();
  await mute.check();
  await page.reload();
  expect(await playback(page)).toMatchObject({ paused: true, gestures: [] });
  await page.getByRole('button', { name: 'Continuar mi regalo', exact: true }).click();
  await page.locator('#ajustes').click();
  await expect(mute).toBeChecked();
  await expect(page.getByRole('slider', { name: 'Volumen de la música' })).toHaveValue('54');
  await expect.poll(async () => (await playback(page)).gain).toBeCloseTo(0);
});

test('the same build plays the MP3 directly on a browser without Web Audio', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await observeAudio(page, true);
  const base = url('ROOT');
  await page.goto(base);
  await page.getByRole('button', { name: 'Abrir mi regalo', exact: true }).click();
  await expect.poll(() => playback(page)).toMatchObject({
    paused: false, tracks: 1, sources: 0, volume: 0.35,
    url: new URL('audio/musica.mp3', base).href,
  });
  await expect.poll(async () => (await playback(page)).time).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Pausar música', exact: true }).click();
  expect(await playback(page)).toMatchObject({ paused: true, tracks: 1 });
});
