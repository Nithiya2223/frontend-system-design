// Dialog.jsx (React). Needs: npm install react. Not run in the book sandbox (no npm access).
// A modal built on the native <dialog>: the browser handles the focus trap, Esc, the backdrop and making the page behind inert.
import { useEffect, useRef, useId } from 'react';

export function Dialog({ open, onClose, title, children }) {
  const ref = useRef(null);
  const titleId = useId();
  const opener = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) {
      opener.current = document.activeElement;             // remember what had focus, so we can give it back
      dialog.showModal();                                   // focus moves into the dialog, the rest of the page becomes inert
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={() => { onClose(); opener.current?.focus(); }}   // fires on Esc and on close(): always return focus
      onClick={(e) => { if (e.target === ref.current) onClose(); }}   // a click on the backdrop closes it
    >
      <h2 id={titleId}>{title}</h2>
      {children}
      <button type="button" onClick={onClose}>Close</button>
    </dialog>
  );
}
// Notes: do not render the dialog conditionally with {open && <Dialog/>}, or the close animation and focus return are lost.
// Put autofocus on the least destructive control (for a confirm dialog, Cancel). The native element restores focus on close in current
// browsers, and the explicit focus() above makes it work in older ones (VERIFY).
