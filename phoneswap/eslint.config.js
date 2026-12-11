// Lint the browser bundle, the dev server, and the Cloudflare functions.
// Two environments, one config: `site/` is a browser ES module, everything
// else runs on Node or in a Worker with no DOM.
export default [
  { ignores: ['node_modules/**', 'site/lib/*.min.js'] },

  // Browser code
  {
    files: ['site/**/*.js', 'site/**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: {
        document: 'readonly', window: 'readonly', FormData: 'readonly',
        fetch: 'readonly', TextDecoder: 'readonly', console: 'readonly',
        crypto: 'readonly', AbortController: 'readonly', URL: 'readonly',
      },
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['error', { args: 'none' }],
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always'],
      'no-implicit-globals': 'error',
      'no-console': 'off',
    },
  },

  // Node / Worker code
  {
    files: ['dev-server.mjs', 'functions/**/*.js', 'functions/**/*.mjs', 'tests/**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: {
        process: 'readonly', console: 'readonly', Buffer: 'readonly',
        fetch: 'readonly', Response: 'readonly', Request: 'readonly',
        Headers: 'readonly', TransformStream: 'readonly', TextDecoder: 'readonly',
        TextEncoder: 'readonly', URL: 'readonly', crypto: 'readonly',
        setTimeout: 'readonly', setInterval: 'readonly', clearTimeout: 'readonly',
        performance: 'readonly',
        globalThis: 'readonly',
      },
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['error', { args: 'none' }],
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always'],
      'no-console': 'off',
    },
  },
];
