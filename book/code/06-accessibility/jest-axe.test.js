// jest-axe.test.js: run axe-core on a rendered component in a unit test. Needs: npm install -D jest jest-axe @testing-library/react. Not run here.
import { render } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { LoginForm } from './LoginForm';

expect.extend(toHaveNoViolations);

test('login form has no automatically detectable accessibility violations', async () => {
  const { container } = render(<LoginForm />);
  expect(await axe(container)).toHaveNoViolations();     // fails with a readable list: rule, element, and a link to the fix
});
// jsdom has no layout or real styles, so colour contrast and visibility rules cannot run here. Cover those in a real browser (next file).
