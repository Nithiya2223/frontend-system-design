// cart.component.spec.ts: Angular TestBed with Testing Library. Not run in the book sandbox (no npm). VERIFY APIs for your Angular version.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CartComponent } from './cart.component';

describe('CartComponent', () => {
  it('shows the discounted total after a valid coupon', async () => {
    await render(CartComponent, { providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);

    await userEvent.type(screen.getByLabelText(/coupon/i), 'SAVE10');
    await userEvent.click(screen.getByRole('button', { name: /apply/i }));

    http.expectOne('/api/coupon').flush({ discount: 0.1 });                  // the test decides what the server answers
    expect(await screen.findByRole('status')).toHaveTextContent('Total: 50.99');
    http.verify();                                                           // fails if the component made a request the test did not expect
  });
});
// TestBed builds a small Angular module for one component. Prefer rendering the component and finding things by role, as above. Avoid reaching into
// fixture.componentInstance to set fields: that tests implementation. Use signals and OnPush-friendly patterns: call fixture.detectChanges() only when needed.
