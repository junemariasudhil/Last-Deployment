import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icons.jsx';
import { audio } from '../lib/audio.js';
import { getRec } from '../lib/store.js';
import { HINT_PENALTY } from '../lib/missions.js';
import { useReducedMotion } from '../lib/hooks.js';

// One challenge panel: lock state, content, feedback, hint and resolved summary.
// children is a render function receiving { wrong, note, solve, solving }.
export default function Challenge({ c, state, dispatch, locked, explain, summary, children }) {
  const r = getRec(state, c.id);
  const [fb, setFb] = useState(null);
  const [shake, setShake] = useState(false);
  const [solving, setSolving] = useState(false);
  const el = useRef(null);
  const wasLocked = useRef(locked);
  const solvingRef = useRef(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (wasLocked.current && !locked && el.current) {
      audio.play('unlock');
      setTimeout(() => el.current && el.current.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }), 120);
    }
    wasLocked.current = locked;
  }, [locked, reduced]);

  const api = useMemo(() => ({
    wrong(msg) {
      audio.play('wrong');
      setFb({ kind: 'error', msg, k: Date.now() });
      setShake(true);
      setTimeout(() => setShake(false), 650);
      dispatch({ type: 'WRONG', id: c.id });
    },
    note(msg) {
      audio.play('notify');
      setFb({ kind: 'info', msg, k: Date.now() });
    },
    // solve() = fully correct. solve({ quality: 0.6, msg }) = accepted with partial credit.
    solve(opts = {}) {
      if (solvingRef.current) return;
      solvingRef.current = true;
      setSolving(true);
      audio.play('correct');
      setFb({ kind: 'ok', msg: opts.msg || 'Correct. Applying fix…', k: Date.now() });
      setTimeout(() => dispatch({ type: 'SOLVE', id: c.id, quality: opts.quality ?? 1 }), opts.msg ? 2600 : 750);
    },
  }), [c.id, dispatch]);

  const status = r.done ? 'done' : locked ? 'locked' : 'active';

  return (
    <section ref={el} id={`ch-${c.id}`} className={`chal chal--${status}${shake ? ' chal--err' : ''}${solving && !r.done ? ' chal--ok' : ''}`}>
      <header className="chal__head">
        <span className="chal__tag">Challenge {c.label}{c.part ? ` · ${c.part}` : ''}</span>
        <h3 className="chal__name">{c.name}</h3>
        <span className={`chip chip--${status}`}>
          {status === 'done' ? <><Icon name="check" size={14} /> +{r.pts} pts{r.quality < 1 ? ' · partial' : ''}</> : status === 'locked' ? <><Icon name="lock" size={14} /> Locked</> : 'Active'}
        </span>
      </header>

      {status === 'locked' && <p className="chal__locked">Resolve the previous challenge to unlock this one.</p>}

      {status === 'active' && (
        <>
          <div className="chal__body">{children({ ...api, solving })}</div>
          {fb && <Feedback fb={fb} />}
          <div className="hintrow">
            {r.hints > 0 ? (
              <div className="hintbox"><Icon name="hint" size={18} /><p><b>Hint.</b> {c.hint}</p></div>
            ) : (
              <button className="btn btn--ghost btn--sm" onClick={() => { audio.play('click'); dispatch({ type: 'HINT', id: c.id }); }}>
                <Icon name="hint" size={16} /> Reveal hint <span className="muted">−{HINT_PENALTY} pts</span>
              </button>
            )}
            {r.wrong > 0 && <span className="attempts">{r.wrong} incorrect {r.wrong === 1 ? 'attempt' : 'attempts'}</span>}
          </div>
        </>
      )}

      {status === 'done' && (
        <div className="chal__done">
          <div className="resolved"><span className="okmark"><Icon name="check" size={18} stroke={3} /></span>{summary}</div>
          {r.quality < 1 && <p className="explain explain--partial">Accepted with partial credit ({Math.round(r.quality * 100)}%). The ideal answer is below.</p>}
          {explain && <p className="explain">{explain}</p>}
        </div>
      )}
    </section>
  );
}

export function Feedback({ fb }) {
  return (
    <div key={fb.k} className={`fb fb--${fb.kind}`} role={fb.kind === 'error' ? 'alert' : 'status'}>
      {fb.kind === 'ok' && (
        <span className="burst" aria-hidden="true">
          {Array.from({ length: 12 }).map((_, i) => <i key={i} style={{ '--a': `${i * 30}deg` }} />)}
        </span>
      )}
      <span className="fb__icon"><Icon name={fb.kind === 'ok' ? 'check' : fb.kind === 'error' ? 'alert' : 'info'} size={18} stroke={2.4} /></span>
      <p>{fb.msg}</p>
    </div>
  );
}
