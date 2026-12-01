// Button.stories.js: Storybook stories as tests. Not run in the book sandbox (needs storybook). VERIFY the API for your version (this is the CSF 3 format).
// Each story is one component state. The same stories feed: the visual review UI, accessibility checks, interaction tests ("play"), and Chromatic snapshots.
import { expect, userEvent, within, fn } from '@storybook/test';
import { Button } from './Button';

export default { title: 'Components/Button', component: Button, args: { onClick: fn() } };

export const Primary = { args: { children: 'Save changes' } };
export const Disabled = { args: { children: 'Save changes', disabled: true } };
export const Loading = { args: { children: 'Saving', loading: true } };
export const LongLabel = { args: { children: 'A very long label that tests wrapping in a narrow container' }, parameters: { viewport: { defaultViewport: 'mobile1' } } };

export const ClickCallsHandler = {                        // an interaction test: runs in the browser, shown step by step in Storybook
  args: { children: 'Save changes' },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};
// Run the stories as tests in CI with the Storybook test runner, and upload them to Chromatic (npx chromatic) for visual review.
// A story for EVERY state (empty, loading, error, long text, right-to-left, dark mode) is the cheapest visual and accessibility coverage you can buy.
