import { statSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const { VITE_MUSIC_ENABLED } = loadEnv(mode, process.cwd());
  const track = new URL('./public/audio/musica.mp3', import.meta.url);
  const musicEnabled = VITE_MUSIC_ENABLED === '1' ||
    (VITE_MUSIC_ENABLED !== '0' && statSync(track, { throwIfNoEntry: false })?.isFile() === true);
  return {
    base: './',
    appType: 'mpa',
    server: { watch: { ignored: ['**/.tmp/**'] } },
    optimizeDeps: { entries: ['index.html', 'fase2.html'] },
    define: { 'import.meta.env.VITE_MUSIC_ENABLED': JSON.stringify(musicEnabled ? '1' : '0') },
    build: {
      target: ['chrome111', 'edge111', 'firefox114', 'safari16.4'],
      rolldownOptions: {
        output: {
          codeSplitting: { groups: [{ name: 'three-core', test: /[\\/]three[\\/]build[\\/]three\.core\.js$/ }] },
        },
      },
    },
  };
});
