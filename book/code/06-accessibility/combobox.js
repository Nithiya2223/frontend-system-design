// combobox.js (browser): an accessible autocomplete, following the WAI-ARIA Authoring Practices "combobox with listbox popup".
// DOM focus STAYS in the input. The highlighted option is announced through aria-activedescendant, so typing is never interrupted.
function makeCombobox({ input, list, status, items }) {
  let active = -1, shown = [];
  const setOpen = (open) => { list.hidden = !open; input.setAttribute('aria-expanded', String(open)); if (!open) { active = -1; input.removeAttribute('aria-activedescendant'); } };
  const render = () => {
    const q = input.value.trim().toLowerCase(); shown = q ? items.filter((i) => i.toLowerCase().includes(q)) : [];
    list.innerHTML = shown.map((t, i) => `<li role="option" id="${list.id}-o${i}" aria-selected="false">${t}</li>`).join('');
    setOpen(shown.length > 0);
    status.textContent = q ? (shown.length ? `${shown.length} suggestion${shown.length > 1 ? 's' : ''} available. Use up and down arrows.` : 'No suggestions.') : '';
  };
  const highlight = (i) => {
    list.querySelectorAll('[role=option]').forEach((o, j) => o.setAttribute('aria-selected', String(j === i)));
    active = i; input.setAttribute('aria-activedescendant', `${list.id}-o${i}`);
    list.querySelector(`#${list.id}-o${i}`).scrollIntoView({ block: 'nearest' });
  };
  input.addEventListener('input', render);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (list.hidden) render(); if (shown.length) highlight((active + 1) % shown.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) highlight((active - 1 + shown.length) % shown.length); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); input.value = shown[active]; setOpen(false); status.textContent = `${input.value} selected.`; }
    else if (e.key === 'Escape') { if (!list.hidden) { e.preventDefault(); setOpen(false); } else input.value = ''; }
  });
  input.addEventListener('blur', () => setTimeout(() => setOpen(false), 100));
  list.addEventListener('mousedown', (e) => { const o = e.target.closest('[role=option]'); if (o) { e.preventDefault(); input.value = o.textContent; setOpen(false); input.focus(); } });
  setOpen(false);
}
