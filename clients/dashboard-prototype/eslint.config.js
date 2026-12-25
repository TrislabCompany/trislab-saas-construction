import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
// The same lint as clients/dashboard, so what passes here passes there. eslint-plugin-jsx-a11y has no ESLint 10
// release, so this is the es-tooling fork, registered under the original `jsx-a11y` name.
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
import i18next from 'eslint-plugin-i18next';
import i18nextDefaults from 'eslint-plugin-i18next/lib/options/defaults.js';
import tseslint from 'typescript-eslint';
import { defineConfig } from 'eslint/config';

const jsxA11yRecommended = Object.fromEntries(
  Object.entries(jsxA11y.configs.recommended.rules).map(([rule, level]) => [
    rule.replace(/^jsx-a11y-x\//, 'jsx-a11y/'),
    level,
  ]),
);

export default defineConfig(
  { ignores: ['dist', 'node_modules', '*.config.js'] },
  {
    extends: [...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'jsx-a11y': jsxA11y,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11yRecommended,
      // A file that exports a component exports only components.
      'react-refresh/only-export-components': ['error', { allowConstantExport: true }],
      'jsx-a11y/no-autofocus': 'off',
      'jsx-a11y/no-noninteractive-element-interactions': [
        'error',
        { handlers: ['onClick', 'onMouseDown', 'onMouseUp', 'onKeyPress', 'onKeyDown', 'onKeyUp'] },
      ],
      'jsx-a11y/no-noninteractive-element-to-interactive-role': 'error',
      'jsx-a11y/no-aria-hidden-on-focusable': 'error',
      'jsx-a11y/anchor-has-content': 'error',
    },
  },
  {
    // Text rendered in JSX goes through t(): an unwrapped literal would ship in English to every language.
    files: ['src/pages/**/*.tsx', 'src/components/**/*.tsx'],
    plugins: { i18next },
    rules: {
      'i18next/no-literal-string': [
        'error',
        {
          mode: 'jsx-text-only',
          'jsx-components': { exclude: [...i18nextDefaults['jsx-components'].exclude, 'code', 'kbd'] },
          words: {
            exclude: [
              ...i18nextDefaults.words.exclude,
              // Separators, units and glyphs (·, %, /, ✓) carry no words to translate.
              /^[\p{P}\p{S}\p{N}\s]+$/u,
            ],
          },
        },
      ],
    },
  },
);
