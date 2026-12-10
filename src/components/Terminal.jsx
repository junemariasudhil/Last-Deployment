import { useEffect, useRef, useState } from 'react';
import { audio } from '../lib/audio.js';
import { useReducedMotion } from '../lib/hooks.js';

// Simulated terminal. Commands type out character by character; output lines
// appear one at a time. Lines appended later animate in the same way.
export default function Terminal({ title = 'ops@campusai: ~', lines, animate = true, speed = 22, className = '' }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(animate && !reduced ? 0 : lines.length);
  const [chars, setChars] = useState(0);
  const body = useRef(null);

  useEffect(() => {
    if (reduced && shown < lines.length) { setShown(lines.length); return undefined; }
    if (shown >= lines.length) return undefined;
    const line = lines[shown];
    let id;
    if (line.t === 'cmd' && chars < line.s.length) {
      id = setTimeout(() => { setChars((c) => c + 1); audio.play('type'); }, speed);
    } else {
      id = setTimeout(() => { setShown((n) => n + 1); setChars(0); }, line.t === 'cmd' ? 260 : 90);
    }
    return () => clearTimeout(id);
  }, [shown, chars, lines, speed, reduced]);

  useEffect(() => {
    if (body.current) body.current.scrollTop = body.current.scrollHeight;
  }, [shown, chars]);

  const typing = shown < lines.length && lines[shown].t === 'cmd' ? lines[shown] : null;

  return (
    <div className={`term ${className}`}>
      <div className="term__bar">
        <span className="term__dots"><i /><i /><i /></span>
        <span className="term__title">{title}</span>
      </div>
      <div className="term__body" ref={body} role="log" aria-live="polite">
        {lines.slice(0, shown).map((l, i) => <Line key={i} l={l} />)}
        {typing && (
          <div className="tl tl--cmd"><span className="tl__ps">$</span> {typing.s.slice(0, chars)}<span className="caret" /></div>
        )}
        {!typing && shown >= lines.length && <div className="tl tl--cmd"><span className="tl__ps">$</span> <span className="caret" /></div>}
      </div>
    </div>
  );
}

function Line({ l }) {
  if (l.t === 'cmd') return <div className="tl tl--cmd"><span className="tl__ps">$</span> {l.s}</div>;
  return <div className={`tl tl--${l.t}`}>{l.s}</div>;
}
