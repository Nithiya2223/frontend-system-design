// storybook-a11y.js (.storybook/main.js and preview.js): run axe on every story. Needs: npm install -D @storybook/addon-a11y. Not run here (VERIFY).
// .storybook/main.js
export default { stories: ['../src/**/*.stories.@(js|jsx|ts|tsx)'], addons: ['@storybook/addon-a11y'] };

// .storybook/preview.js
export const parameters = {
  a11y: { config: { rules: [{ id: 'color-contrast', enabled: true }] } },   // shows violations per story in a panel
};
// A story is a component in one state (empty, error, loading, long text). Accessibility problems often appear only in the error and
// empty states, so write stories for them. In CI, use the Storybook test runner to fail the build on a violation.
