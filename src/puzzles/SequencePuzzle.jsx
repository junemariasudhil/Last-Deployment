import { useMemo, useState } from 'react';
import Icon from '../components/Icons.jsx';
import { useDrag } from '../lib/drag.jsx';
import { audio } from '../lib/audio.js';
import { shuffled } from '../lib/validate.js';

// Ordering puzzle: put action cards into numbered steps.
// Drag a card by its grip onto a step (or back to the pool), or tap a card to
// add it to the next empty step and use the arrow buttons to reorder.
// Decoy cards are rejected the moment they are placed, with an explanation.
export default function SequencePuzzle({ scope, items, correct, decoys = {}, api, checkLabel = 'Run sequence', diagnose, seed = 11 }) {
  const drag = useDrag();
  const byId = useMemo(() => Object.fromEntries(items.map((i) => [i.id, i])), [items]);
  const order = useMemo(() => shuffled(items.map((i) => i.id), seed), [items, seed]);
  const n = correct.length;
  const [slots, setSlots] = useState(() => Array(n).fill(null));
  const [reject, setReject] = useState(null);
  const pool = order.filter((id) => !slots.includes(id));
  const hov = (z) => drag.hover === `${scope}:${z}`;

  const placeAt = (id, idx) => {
    if (decoys[id]) {
      setReject(id);
      setTimeout(() => setReject(null), 800);
      api.wrong(decoys[id]);
      return;
    }
    setSlots((prev) => {
      const s = prev.slice();
      const from = s.indexOf(id);
      const occupant = s[idx];
      if (from >= 0) s[from] = occupant;
      s[idx] = id;
      return s;
    });
  };
  const removeAt = (idx) => setSlots((s) => { const c = s.slice(); c[idx] = null; return c; });
  const move = (idx, d) => setSlots((s) => {
    const j = idx + d;
    if (j < 0 || j >= s.length) return s;
    const c = s.slice();
    [c[idx], c[j]] = [c[j], c[idx]];
    return c;
  });

  const onDrop = (id) => (zone) => {
    if (zone === 'pool') {
      const i = slots.indexOf(id);
      if (i >= 0) removeAt(i);
    } else placeAt(id, Number(zone.slice(1)));
  };
  const tapPool = (id) => {
    if (drag.justDragged()) return;
    const idx = slots.indexOf(null);
    if (idx < 0) { api.note('Every step is filled. Remove one with × first, or drag a card onto a step to swap.'); return; }
    audio.play('drop');
    placeAt(id, idx);
  };

  const check = () => {
    if (slots.includes(null)) { api.note(`Fill all ${n} steps before running the sequence.`); return; }
    if (slots.every((id, i) => id === correct[i])) { api.solve(); return; }
    const custom = diagnose && diagnose(slots);
    const right = slots.filter((id, i) => id === correct[i]).length;
    api.wrong(custom || `Sequence rejected: ${right} of ${n} steps are in the right position.`);
  };

  const grip = (id) => ({
    className: 'grip',
    'aria-hidden': true,
    onPointerDown: (e) => drag.begin(e, { scope, label: byId[id].text, kind: 'card', onDrop: onDrop(id) }),
  });

  return (
    <div className="seq">
      <ol className="seq__slots">
        {slots.map((id, i) => (
          <li key={i} data-drop={`s${i}`} data-scope={scope} className={`slot${id ? ' is-filled' : ''}${hov(`s${i}`) ? ' is-hover' : ''}`}>
            <span className="slot__no">{i + 1}</span>
            {id ? (
              <div className="card card--placed">
                <span {...grip(id)}><Icon name="grip" size={18} /></span>
                <span className="card__txt">{byId[id].text}</span>
                <span className="card__ctl">
                  <button className="mini" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move "${byId[id].text}" up`}><Icon name="up" size={16} /></button>
                  <button className="mini" onClick={() => move(i, 1)} disabled={i === n - 1} aria-label={`Move "${byId[id].text}" down`}><Icon name="down" size={16} /></button>
                  <button className="mini" onClick={() => removeAt(i)} aria-label={`Remove "${byId[id].text}"`}><Icon name="x" size={16} /></button>
                </span>
              </div>
            ) : (
              <span className="slot__empty">Step {i + 1}: drop or tap a card</span>
            )}
          </li>
        ))}
      </ol>
      <div className={`pool${hov('pool') ? ' is-hover' : ''}`} data-drop="pool" data-scope={scope}>
        <p className="pool__lbl">Available actions · tap to add, or drag by the grip</p>
        {pool.length === 0 && <p className="pool__empty">All cards placed.</p>}
        {pool.map((id) => (
          <div key={id} className={`card${reject === id ? ' card--reject' : ''}`}>
            <span {...grip(id)}><Icon name="grip" size={18} /></span>
            <button className="card__txt card__btn" onClick={() => tapPool(id)}>{byId[id].text}</button>
          </div>
        ))}
      </div>
      <button className="btn btn--primary" onClick={check}>{checkLabel}</button>
    </div>
  );
}
