// Cart.test.jsx: a component test with React Testing Library. Not run in the book sandbox (no npm). VERIFY API names for your versions.
// The rule from Testing Library: test what the user sees and does, find things by role and name, never by class name or component internals.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, test, expect } from 'vitest';
import { Cart } from './Cart';

test('applying a valid coupon shows the new total', async () => {
  const user = userEvent.setup();
  render(<Cart items={[{ id: 1, name: 'Trail Shoe', price: 25, qty: 2 }]} />);

  await user.type(screen.getByLabelText(/coupon/i), 'SAVE10');            // found like a user would: by its label
  await user.click(screen.getByRole('button', { name: /apply/i }));       // found by role and name
  expect(await screen.findByRole('status')).toHaveTextContent('Total: 50.99');   // findBy waits for the update
});

test('shows an error message for an unknown coupon', async () => {
  const user = userEvent.setup();
  render(<Cart items={[{ id: 1, name: 'Trail Shoe', price: 25, qty: 2 }]} />);
  await user.type(screen.getByLabelText(/coupon/i), 'NOPE');
  await user.click(screen.getByRole('button', { name: /apply/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/not a valid coupon/i);
});

test('calls onCheckout once with the order when Checkout is pressed', async () => {
  const onCheckout = vi.fn();                                              // a spy for something the component sends OUT
  render(<Cart items={[{ id: 1, name: 'Trail Shoe', price: 25, qty: 2 }]} onCheckout={onCheckout} />);
  await userEvent.click(screen.getByRole('button', { name: /checkout/i }));
  expect(onCheckout).toHaveBeenCalledTimes(1);
});

// Avoid: expect(wrapper.state('coupon')).toBe('SAVE10'), container.querySelector('.btn-primary'), or asserting how many times render() ran.
// Those test HOW the component works, so every refactor breaks them even when the behaviour is unchanged.
