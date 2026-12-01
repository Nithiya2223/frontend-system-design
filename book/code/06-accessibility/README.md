# Chapter 6 code: Accessibility

Node 20 or newer. Run from this folder. Each demo prints the inaccessible version, the accessible version, and what changed for assistive technology users.

```bash
npm install                         # once (Playwright for the browser demos)
npx playwright install chromium     # once
node a11y-tree.js                   # then any demo below
```

The browser demos read Chrome's **accessibility tree** through the DevTools protocol (`lib.js`, `axNodes`), which is what screen readers receive, and drive the page with the keyboard. **They cannot hear a screen reader.** They check markup and behaviour that a screen reader depends on. Always finish with a real screen reader test.

## Node-only demos
| File | Topic | What it shows |
| --- | --- | --- |
| `contrast.js` | 6.6 | WCAG contrast ratios for ten colour pairs, thresholds and a suggested fix |

## Browser demos (need Playwright)
| File | Topic | What it shows |
| --- | --- | --- |
| `a11y-tree.js` | 6.2 | Div soup against semantic HTML: roles, landmarks and Tab stops |
| `semantic-vs-div.js` | 6.2, 6.3 | A clickable div against a button, with Tab, Enter and Space |
| `keyboard-widgets.js` (with `tabs-widget.js`) | 6.3 | Roving tabindex tabs, skip link, keyboard trap |
| `hiding-content.js` | 6.4 | Eight ways to hide content: seen, heard, focusable |
| `form-a11y.js` | 6.4 | Placeholders against labels, hints and linked errors |
| `live-regions.js` (with `announcer.js`) | 6.4 | The markup contract for announcements |
| `focus-modal.js` | 6.5 | A div dialog, the native `<dialog>` and an `inert` dialog |
| `spa-route-focus.js` | 6.5 | Title, focus and announcement after a route change |
| `media-preferences.js` | 6.6 | Reduced motion, dark mode, more contrast, forced colors |
| `reflow-zoom.js` | 6.6 | Zoom to 400%, text at 200%, small touch targets |
| `mini-audit.js` (with `bad-page.html`, `good-page.html`) | 6.7, 6.8 | A small automated checker and what it cannot find |
| `combobox-test.js` (with `combobox.js`) | 6.9 | An accessible autocomplete, driven by the keyboard |

## Not run in the book sandbox (no network for npm)
`eslint.config.js`, `storybook-a11y.js` and `playwright-axe.spec.js` were syntax-checked only. `Dialog.jsx`, `route-focus.jsx`, `angular-a11y.ts`, `jest-axe.test.js` and `a11y-ci.yml` were not parsed or run. Library option names are marked VERIFY in the chapter.
