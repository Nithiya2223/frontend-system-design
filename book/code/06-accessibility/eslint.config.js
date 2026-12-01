// eslint.config.js: catch accessibility mistakes in JSX while you type. Needs: npm install -D eslint eslint-plugin-jsx-a11y. Not run here (VERIFY).
import jsxA11y from 'eslint-plugin-jsx-a11y';

export default [
  jsxA11y.flatConfigs.recommended,                    // alt text, labels, valid ARIA, no autofocus, click handlers need key handlers, and more
  {
    files: ['**/*.{jsx,tsx}'],
    rules: {
      'jsx-a11y/no-autofocus': 'error',
      'jsx-a11y/anchor-is-valid': 'error',
      'jsx-a11y/no-noninteractive-tabindex': 'error',
      'jsx-a11y/tabindex-no-positive': 'error',
    },
  },
];
// A linter sees only static markup in your own components. It cannot see what a component renders at run time, so it complements the tools below.
