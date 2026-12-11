const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

const UI_NO_LLAMA_API =
  'La UI no debe llamar la API: mové la llamada a services/ y usá el servicio. ' +
  'Para URLs de imágenes, importá BASE_URL desde "@/api/base-url".';

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/**', '.expo/**', '.expo-smoke/**', 'coverage/**', 'playwright-report/**', 'test-results/**'],
  },
  {
    rules: {
      'react-hooks/immutability': 'warn',
    },
  },
  {

files: [
      'app/**/*.{ts,tsx}',
      'components/**/*.{ts,tsx}',
      'hooks/**/*.{ts,tsx}',
      'context/**/*.{ts,tsx}',
      'store/**/*.{ts,tsx}',
      'features/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: '@/api/client', message: UI_NO_LLAMA_API },
            { name: '@/api/client-safe', message: UI_NO_LLAMA_API },
          ],
        },
      ],
    },
  },
  {

files: ['hooks/**/*.{ts,tsx}', 'features/**/hooks/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: '@/api/client', message: UI_NO_LLAMA_API },
            { name: '@/api/client-safe', message: UI_NO_LLAMA_API },
          ],
          patterns: [
            {
              group: ['@/components/*', '@/components/**'],
              message:
                'Los hooks no dependen de components/: mové lo compartido a types/ o utils/.',
            },
          ],
        },
      ],
    },
  },
]);
