import { useEffect, useRef } from 'react';
import Icon from './Icons.jsx';

export default function Modal({ title, onClose, children, tone = 'cyan', wide = false, closable = true }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    const el = ref.current;
    const first = el && el.querySelector('button, input, [tabindex]');
    if (first) first.focus({ preventScroll: true });
    const key = (e) => { if (e.key === 'Escape' && closable && onClose) onClose(); };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); if (prev && prev.focus) prev.focus({ preventScroll: true }); };
  }, [onClose, closable]);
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
