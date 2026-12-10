import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { audio } from './audio.js';

// Pointer-events drag and drop that works the same for touch, mouse and pen.
// Draggables call begin(e, opts) on pointerdown; drop zones are any element with
// data-drop="<id>" data-scope="<puzzle>". Every puzzle also supports tap-to-place,
// so dragging is never required.

const DragCtx = createContext(null);

export function DragProvider({ children }) {
  const [active, setActive] = useState(null);
  const [hover, setHover] = useState(null);
  const ghost = useRef(null);
  const st = useRef(null);
  const lastDragEnd = useRef(0);

  const zoneAt = (x, y, scope) => {
    const el = document.elementFromPoint(x, y);
    const z = el && el.closest('[data-drop]');
    if (!z || z.dataset.scope !== scope) return null;
    return z.dataset.drop;
  };

  const begin = useCallback((e, opts) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const s = { opts, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, started: false, pid: e.pointerId, hover: null, raf: 0 };
    st.current = s;

    const place = () => {
      if (ghost.current) ghost.current.style.transform = `translate3d(${s.x}px, ${s.y}px, 0) translate(-50%, -60%)`;
      const h = zoneAt(s.x, s.y, opts.scope);
      if (h !== s.hover) {
        s.hover = h;
        setHover(h ? `${opts.scope}:${h}` : null);
      }
    };
    const scrollLoop = () => {
      if (!s.started) return;
      const edge = 84;
      const H = window.innerHeight;
      let dy = 0;
      if (s.y < edge) dy = -Math.ceil((edge - s.y) / 5);
      else if (s.y > H - edge) dy = Math.ceil((s.y - (H - edge)) / 5);
      if (dy) {
        window.scrollBy(0, dy);
        place();
      }
      s.raf = requestAnimationFrame(scrollLoop);
    };
    const move = (ev) => {
      if (ev.pointerId !== s.pid) return;
      s.x = ev.clientX;
      s.y = ev.clientY;
      if (!s.started && Math.hypot(s.x - s.x0, s.y - s.y0) > 7) {
        s.started = true;
        document.body.classList.add('is-dragging');
        setActive({ label: opts.label, kind: opts.kind || 'chip' });
        audio.play('pick');
        s.raf = requestAnimationFrame(scrollLoop);
      }
      if (s.started) {
        if (ev.cancelable) ev.preventDefault();
        place();
      }
    };
    const end = (ev) => {
      if (ev.pointerId !== s.pid) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      cancelAnimationFrame(s.raf);
      if (s.started) {
        document.body.classList.remove('is-dragging');
        lastDragEnd.current = performance.now();
        const id = ev.type === 'pointerup' ? zoneAt(s.x, s.y, opts.scope) : null;
        setActive(null);
        setHover(null);
        if (id != null) {
          audio.play('drop');
          opts.onDrop && opts.onDrop(id);
        }
      }
      st.current = null;
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }, []);

  // A click that ends a drag must not also count as a tap.
  const justDragged = useCallback(() => performance.now() - lastDragEnd.current < 120, []);

  useEffect(() => {
    if (active && ghost.current && st.current) {
      ghost.current.style.transform = `translate3d(${st.current.x}px, ${st.current.y}px, 0) translate(-50%, -60%)`;
    }
  }, [active]);

  return (
    <DragCtx.Provider value={{ begin, hover, justDragged, dragging: !!active }}>
      {children}
      {active && (
        <div ref={ghost} className={`drag-ghost drag-ghost--${active.kind}`} aria-hidden="true">
          {active.label}
        </div>
      )}
    </DragCtx.Provider>
  );
}

export const useDrag = () => useContext(DragCtx);
