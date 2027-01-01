/* Nomes completos (id-length) e variáveis sem declaração ou sem uso. Sem regras de estilo: isso é do Prettier. */
const globals = require('globals');

const rules = {
  'id-length': ['error', { min: 3, properties: 'never', exceptions: ['id', 'on', 'kg', 'xp', 'XP', 'bf', 'km', 'ok'] }],
  'no-undef': 'error',
  'no-unused-vars': ['error', { caughtErrors: 'none' }],
};

module.exports = [
  {
    files: ['app/**/*.js'],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: 'script',
      globals: { ...globals.browser, ...globals.serviceworker, module: 'readonly' },
    },
    rules: rules,
  },
  {
    files: ['tests/**/*.js', 'eslint.config.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: globals.node },
    rules: rules,
  },
];
