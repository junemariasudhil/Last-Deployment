import { useMemo, useState } from 'react';
import Icon from '../components/Icons.jsx';
import { useDrag } from '../lib/drag.jsx';
import { audio } from '../lib/audio.js';
import { shuffled } from '../lib/validate.js';

// Matching puzzle: drag tool chips onto the job each one does, or tap a chip
// then tap its job. Tap a placed chip to send it back to the tray.
export default function MatchPuzzle({ scope, pairs, api, checkLabel = 'Verify matches', seed = 5, targetLabel = 'Drop a tool here' }) {
  const drag = useDrag();
  const tools = useMemo(() => shuffled(pairs.map((p) => p.id), seed), [pairs, seed]);
  const byId = useMemo(() => Object.fromEntries(pairs.map((p) => [p.id, p])), [pairs]);
  const [assign, setAssign] = useState({});
  const [sel, setSel] = useState(null);
  const [bad, setBad] = useState([]);
  const placed = new Set(Object.values(assign));
  const tray = tools.filter((t) => !placed.has(t));
  const hov = (z) => drag.hover === `${scope}:${z}`;

  const put = (tool, target) => {
    setAssign((a) => {
      const next = {};
      for (const [k, v] of Object.entries(a)) if (v !== tool && k !== target) next[k] = v;
      next[target] = tool;
      return next;
    });
    setBad((b) => b.filter((x) => x !== target));
    setSel(null);
  };
  const unassign = (target) => setAssign((a) => { const c = { ...a }; delete c[target]; return c; });

  const onDrop = (tool) => (zone) => {
    if (zone === 'tray') {
      const k = Object.keys(assign).find((x) => assign[x] === tool);
      if (k) unassign(k);
    } else put(tool, zone);
  };

  const chip = (tool, where) => (
    <button
      key={tool}
      className={`tchip${sel === tool ? ' is-sel' : ''}`}
      onPointerDown={(e) => drag.begin(e, { scope, label: byId[tool].tool, onDrop: onDrop(tool) })}
      onClick={(e) => {
        e.stopPropagation();
        if (drag.justDragged()) return;
        audio.play('click');
        if (where) { unassign(where); return; }
        setSel((s) => (s === tool ? null : tool));
      }}
      aria-pressed={sel === tool}
      aria-label={where ? `${byId[tool].tool}, placed. Tap to return to tray` : `${byId[tool].tool}. Tap to select`}
    >
      {byId[tool].tool}
      {where && <Icon name="x" size={14} />}
    </button>
  );

  const check = () => {
    const missing = pairs.length - Object.keys(assign).length;
    if (missing > 0) { api.note(`Match every job first: ${missing} still empty.`); return; }
    const wrong = pairs.filter((p) => assign[p.id] !== p.id).map((p) => p.id);
    if (!wrong.length) { api.solve(); return; }
    setBad(wrong);
    setTimeout(() => {
      setAssign((a) => { const c = { ...a }; wrong.forEach((w) => delete c[w]); return c; });
      setBad([]);
    }, 900);
    api.wrong(`${pairs.length - wrong.length} of ${pairs.length} matched correctly. The mismatches have been returned to the tray.`);
  };

  return (
    <div className="match">
      <div className={`tray${hov('tray') ? ' is-hover' : ''}`} data-drop="tray" data-scope={scope}>
        <p className="pool__lbl">{sel ? <>Now tap the job for <b>{byId[sel].tool}</b></> : 'Tools · drag onto a job, or tap one then tap its job'}</p>
        <div className="tray__chips">
          {tray.length ? tray.map((t) => chip(t)) : <p className="pool__empty">All tools placed.</p>}
        </div>
      </div>
      <ul className="targets">
        {pairs.map((p) => (
          <li key={p.id}
            data-drop={p.id} data-scope={scope}
            className={`target${hov(p.id) ? ' is-hover' : ''}${sel && !assign[p.id] ? ' is-armed' : ''}${bad.includes(p.id) ? ' is-bad' : ''}${assign[p.id] ? ' is-filled' : ''}`}
            onClick={() => { if (sel) { audio.play('drop'); put(sel, p.id); } }}
          >
            <span className="target__desc">{p.desc}</span>
            <span className="target__slot">{assign[p.id] ? chip(assign[p.id], p.id) : <em>{sel ? 'Tap to place here' : targetLabel}</em>}</span>
          </li>
        ))}
      </ul>
      <button className="btn btn--primary" onClick={check}>{checkLabel}</button>
    </div>
  );
}
