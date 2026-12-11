import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['.tmp/', 'dist/'] },
  js.configs.recommended,
  { files: ['**/*.js'], languageOptions: { globals: globals.node } },
  { files: ['src/**/*.js', 'tests/e2e/**/*.js'], languageOptions: { globals: globals.browser } },
];
