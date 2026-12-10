import { useEffect, useRef } from 'react';
import Icon from './Icons.jsx';

export default function Modal({ title, onClose, children, tone = 'cyan', wide = false, closable = true }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = closable ? onClose : null;
  // Focus once when the dialog opens (an input first, else the first button).
  // Re-running this on every render stole focus after each typed letter.
  useEffect(() => {
    const prev = document.activeElement;
    const el = ref.current;
    const first = el && (el.querySelector('input, textarea') || el.querySelector('.modal__body button, button'));
    if (first) first.focus({ preventScroll: true });
    const key = (e) => { if (e.key === 'Escape' && closeRef.current) closeRef.current(); };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); if (prev && prev.focus) prev.focus({ preventScroll: true }); };
  }, []);
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal__scrim" onClick={closable ? onClose : undefined} />
      <div className={`modal__panel modal__panel--${tone} ${wide ? 'modal__panel--wide' : ''}`} ref={ref}>
        <div className="modal__head">
          <h2>{title}</h2>
          {closable && onClose && (
            <button className="iconbtn" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
          )}
        </div>
        <div className="modal__body">{children}</div>
      </div>
    </div>
  );
}
