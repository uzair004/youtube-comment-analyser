const js = require('@eslint/js')
const globals = require('globals')

// Shared browser functions defined in public/constants.js
const sharedBrowserGlobals = {
  EMOTION_COLORS: 'readonly',
  EMOTION_EMOJIS: 'readonly',
  getEmotionColor: 'readonly',
  getEmotionEmoji: 'readonly',
  escapeHtml: 'readonly',
  formatNumber: 'readonly',
  formatDate: 'readonly',
  truncate: 'readonly',
}

module.exports = [
  js.configs.recommended,
  // Node.js files (default)
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'commonjs',
      globals: {
        ...globals.node,
        ...globals.commonjs,
        ...globals.jest,
        Atomics: 'readonly',
        SharedArrayBuffer: 'readonly',
      },
    },
    rules: {
      'no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          ignoreRestSiblings: true,
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      'no-undef': 'error',
      'prefer-const': 'error',
      'no-var': 'error',
    },
  },
  // constants.js - defines globals used by other browser files
  {
    files: ['public/constants.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'script',
      globals: {
        ...globals.browser,
      },
    },
    rules: {
      'no-unused-vars': 'off', // These are used by other files
      'prefer-const': 'error',
      'no-var': 'error',
    },
  },
  // Other browser files in public/
  {
    files: ['public/**/*.js'],
    ignores: ['public/constants.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'script',
      globals: {
        ...globals.browser,
        ...sharedBrowserGlobals,
      },
    },
    rules: {
      'no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      'no-undef': 'error',
      'prefer-const': 'error',
      'no-var': 'error',
    },
  },
  {
    // The frontend is TypeScript and is checked with `tsc`
    ignores: ['node_modules/**', 'prisma/**', 'frontend/**', '.planning/**'],
  },
]
