// ErrorBoundary.jsx (React). Needs: npm install react. Not run in the book sandbox (no npm access).
// An error boundary catches errors thrown while RENDERING its children (and in lifecycle methods), shows a fallback, and reports.
// It does NOT catch: event handlers, async code, timers, server rendering errors, or errors in the boundary itself.
import { Component } from 'react';
import { report } from './report';                                  // your logger from this chapter: report(error, extra)

export class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }     // switch to the fallback UI on the next render
  componentDidCatch(error, info) {                                    // the place to report. info.componentStack says which components were rendering
    report(error, { componentStack: info.componentStack, boundary: this.props.name });
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return this.props.fallback ?? (
      <div role="alert"><p>Something went wrong in this part of the page.</p><button onClick={() => this.setState({ failed: false })}>Try again</button></div>);
  }
}

// Use several small boundaries, not one at the root: a broken recommendations widget must not blank the checkout.
export const Page = () => (
  <ErrorBoundary name="app">
    <Header />
    <ErrorBoundary name="recommendations" fallback={null}><Recommendations /></ErrorBoundary>
    <Checkout />
  </ErrorBoundary>
);

// Errors React does not catch still need reporting: wire the global handlers once at start-up (see global-error-handler.js).
// For event handlers and async code, catch and call report() yourself.
