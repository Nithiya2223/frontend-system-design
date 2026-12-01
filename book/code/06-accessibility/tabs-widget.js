// tabs-widget.js (browser): an accessible tabs component with a roving tabindex. One Tab stop for the whole tab list, arrow keys inside it.
// Pattern from the WAI-ARIA Authoring Practices Guide "Tabs" (automatic activation).
function makeTabs(root) {
  const list = root.querySelector('[role=tablist]'), tabs = [...list.querySelectorAll('[role=tab]')], panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
  const select = (i, focus = true) => {
    tabs.forEach((t, j) => { t.setAttribute('aria-selected', j === i); t.tabIndex = j === i ? 0 : -1; panels[j].hidden = j !== i; });   // roving tabindex: only the selected tab is a Tab stop
    if (focus) tabs[i].focus();
  };
  list.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement); const last = tabs.length - 1;
    const next = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i - 1 + tabs.length) % tabs.length, Home: 0, End: last }[e.key];
    if (next !== undefined) { e.preventDefault(); select(next); }
  });
  tabs.forEach((t, i) => t.addEventListener('click', () => select(i, false)));
  select(0, false);
}
