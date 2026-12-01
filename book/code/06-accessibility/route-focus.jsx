// route-focus.jsx (React Router). Needs: npm install react react-router-dom. Not run in the book sandbox.
// After every client-side navigation: set the title, move focus to the new page's heading, and let screen readers know.
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

export function RouteFocus({ titles }) {
  const { pathname } = useLocation();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }              // the first load already behaves correctly
    document.title = `${titles[pathname] ?? 'Page'} - Shop`;
    const h1 = document.querySelector('main h1');
    if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: false }); }   // tabindex -1: focusable by script, not a Tab stop
  }, [pathname, titles]);
  return null;
}
// Skip the focus move when the change is only a filter or a hash on the same page: moving focus on every query-string change is annoying.
