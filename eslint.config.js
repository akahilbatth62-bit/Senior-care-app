// ESLint "flat config" for the whole monorepo.
// WHY one config at the root? One `npm run lint` checks both apps with consistent rules.
const js = require('@eslint/js');
const globals = require('globals');
const reactHooks = require('eslint-plugin-react-hooks');
// This plugin ships as an ES module, so its plugin object is on .default
const reactRefresh = require('eslint-plugin-react-refresh').default;
const jsxA11y = require('eslint-plugin-jsx-a11y');
const prettier = require('eslint-config-prettier');

module.exports = [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/coverage/**',
      'server/.data/**',
      '.mongodb-binaries/**',
    ],
  },
  js.configs.recommended,

  // Node / Express code (CommonJS)
  {
    files: ['server/**/*.js', 'scripts/**/*.js', 'eslint.config.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['server/tests/**/*.js'],
    languageOptions: { globals: { ...globals.jest } },
  },

  // React code (ES modules + JSX). jsx-a11y catches accessibility mistakes early,
  // which matters a lot for an app whose users are seniors.
  {
    files: ['client/**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'jsx-a11y': jsxA11y,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.configs.recommended.rules,
      // Our sign-up role cards nest the label text a few elements deep.
      'jsx-a11y/label-has-associated-control': ['error', { depth: 4 }],
      // ESLint core does not understand that <Foo /> "uses" Foo; this rule fixes that.
      'no-unused-vars': [
        'error',
        { varsIgnorePattern: '^[A-Z_]', argsIgnorePattern: '^(_|[A-Z])' },
      ],
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  {
    files: ['client/**/*.test.{js,jsx}', 'client/src/test/**/*.js'],
    // Vitest "globals: true" provides describe/test/expect/vi like Jest.
    languageOptions: { globals: { ...globals.node, ...globals.vitest } },
  },
  {
    files: ['client/vite.config.js'],
    languageOptions: { globals: { ...globals.node } },
  },

  // Turn off stylistic rules that would fight with Prettier.
  prettier,
];
