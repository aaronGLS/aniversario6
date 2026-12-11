import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { build, preview } from 'vite';

const require = createRequire(import.meta.url);
const playwright = join(dirname(require.resolve('@playwright/test/package.json')), 'cli.js');
const scratch = resolve('.tmp');
await mkdir(scratch, { recursive: true });
const run = await mkdtemp(join(scratch, 'e2e-'));
const browsers = process.env.PLAYWRIGHT_BROWSERS_PATH ?? join(scratch, 'playwright-browsers');
const systemTemp = join(run, 'temp');
await mkdir(systemTemp);
process.env.TMP = systemTemp;
process.env.TEMP = systemTemp;
process.env.TMPDIR = systemTemp;
process.env.PLAYWRIGHT_BROWSERS_PATH = browsers;
process.env.SINFONIA_TEST_OUTPUT = join(run, 'results');

/** @param {string[]} args */
async function runPlaywright(args) {
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [playwright, ...args], { stdio: 'inherit' });
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (code === 0) resolve(undefined);
      else reject(new Error(`Playwright terminó con ${code ?? signal}`));
    });
  });
}

/** @type {Awaited<ReturnType<typeof preview>>[]} */
const servers = [];
/** @param {string} outDir @param {string} base */
async function serve(outDir, base) {
  const server = await preview({ base, build: { outDir }, preview: { host: '127.0.0.1', port: 0, strictPort: true } });
  servers.push(server);
  const address = server.httpServer.address();
  if (!address || typeof address === 'string') throw new Error('Falta el puerto local de preview');
  return `http://127.0.0.1:${address.port}${base}`;
}

try {
  await runPlaywright(['install', 'chromium']);
  const silent = join(run, 'dist');
  const audio = join(run, 'dist-audio');
  const sculpture = join(run, 'dist-escultura');
  process.env.VITE_MUSIC_ENABLED = '0';
  await build({ build: { outDir: silent, emptyOutDir: false } });
  if (existsSync(resolve('public/audio/musica.mp3'))) delete process.env.VITE_MUSIC_ENABLED;
  else process.env.VITE_MUSIC_ENABLED = '1';
  await build({ build: { outDir: audio, emptyOutDir: false } });
  process.env.VITE_MUSIC_ENABLED = '0';
  await build({ build: { outDir: sculpture, emptyOutDir: false, rolldownOptions: { input: resolve('fase2.html') } } });
  process.env.SINFONIA_TEST_ROOT = await serve(silent, '/');
  process.env.SINFONIA_TEST_PREFIX = await serve(silent, '/sinfonia-de-nosotros/');
  process.env.SINFONIA_TEST_AUDIO_ROOT = await serve(audio, '/');
  process.env.SINFONIA_TEST_AUDIO_PREFIX = await serve(audio, '/sinfonia-de-nosotros/');
  process.env.SINFONIA_TEST_SCULPTURE = await serve(sculpture, '/sinfonia-de-nosotros/');
  await runPlaywright(['test', ...process.argv.slice(2)]);
} finally {
  await Promise.all(servers.map((server) => server.close()));
}
