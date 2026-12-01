// checkout.cy.js: the same flow in Cypress. Not run in the book sandbox (needs cypress). VERIFY the API for your version.
// Cypress runs INSIDE the browser with your app, retries commands and assertions automatically, and has a time-travel debugger.
describe('checkout', () => {
  beforeEach(() => { cy.request('POST', '/test-api/reset', { user: 'asha', cart: [{ sku: 'TRAIL-1', qty: 2 }] }); });

  it('lets a signed-in user pay for the cart', () => {
    cy.intercept('POST', '/api/pay', { statusCode: 200, body: { orderId: 7 } }).as('pay');      // network stub, like page.route
    cy.visit('/cart');
    cy.findByLabelText('Coupon').type('SAVE10');                                                // from @testing-library/cypress
    cy.findByRole('button', { name: 'Apply' }).click();
    cy.findByRole('status').should('have.text', 'Total: 50.99');                                // retried until it passes
    cy.findByRole('button', { name: 'Checkout' }).click();
    cy.findByRole('button', { name: 'Pay' }).click();
    cy.wait('@pay');
    cy.url().should('match', /\/orders\/\d+/);
  });
});
// cypress.config.js:  export default { e2e: { baseUrl: 'http://localhost:4173', retries: { runMode: 1, openMode: 0 } } };
// Differences to remember: Cypress commands are queued, not awaited (do not use async and await with cy.*). Historically it had limits with multiple
// tabs and cross-origin pages, and ran in Chromium-family browsers and Firefox, with WebKit support experimental (VERIFY the current state).
