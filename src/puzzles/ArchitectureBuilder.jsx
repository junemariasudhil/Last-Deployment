import { useMemo, useState } from 'react';
import Icon from '../components/Icons.jsx';
import { useDrag } from '../lib/drag.jsx';
import { audio } from '../lib/audio.js';
import { shuffled } from '../lib/validate.js';

export const COMPONENTS = [
  { id: 'users', l: 'Users' },
  { id: 'gateway', l: 'API Gateway' },
  { id: 'lb', l: 'Load Balancer' },
  { id: 'docker', l: 'Docker Containers' },
  { id: 'k8s', l: 'Kubernetes Cluster' },
  { id: 'cloud', l: 'Cloud Infrastructure' },
  { id: 'model', l: 'AI Model' },
  { id: 'kb', l: 'Knowledge Database' },
  { id: 'monitor', l: 'Monitoring Dashboard' },
];
const L = Object.fromEntries(COMPONENTS.map((c) => [c.id, c.l]));

// Blueprint slots. The diagram's arrows and nesting carry the topology; each
// slot shows only a short functional tag.
const SLOTS = {
  origin: 'sends the requests',
  entry: 'single entry point · auth · rate limits',
  dist: 'spreads requests across replicas',
  host: 'compute · network · storage',
  orch: 'schedules · scales · self-heals',
  run: 'packaged app replicas',
  dep1: 'called by the app',
  dep2: 'called by the app',
  observe: 'metrics · logs · alerts',
};

// Accepts reasonable variations: gateway and load balancer may be in either
// order, and the two app dependencies are interchangeable.
export function validateArch(p) {
  const wrong = [];
  const fixed = { origin: 'users', run: 'docker', orch: 'k8s', host: 'cloud', observe: 'monitor' };
  for (const [slot, want] of Object.entries(fixed)) if (p[slot] !== want) wrong.push(slot);
  const edge = ['gateway', 'lb'];
  for (const s of ['entry', 'dist']) if (!edge.includes(p[s]) || p.entry === p.dist) wrong.push(s);
  const deps = ['model', 'kb'];
  for (const s of ['dep1', 'dep2']) if (!deps.includes(p[s])) wrong.push(s);
  return [...new Set(wrong)];
}

export default function ArchitectureBuilder({ scope = 'arch', api, solvedLayout }) {
  const drag = useDrag();
  const order = useMemo(() => shuffled(COMPONENTS.map((c) => c.id), 19), []);
  const [p, setP] = useState(solvedLayout || {});
  const [sel, setSel] = useState(null);
  const [bad, setBad] = useState([]);
  const live = !!solvedLayout;
  const used = new Set(Object.values(p));
  const tray = order.filter((id) => !used.has(id));
  const hov = (z) => drag.hover === `${scope}:${z}`;

  const put = (comp, slot) => {
    setP((cur) => {
      const next = {};
      for (const [k, v] of Object.entries(cur)) if (v !== comp && k !== slot) next[k] = v;
      next[slot] = comp;
      return next;
    });
    setBad((b) => b.filter((x) => x !== slot));
    setSel(null);
  };
  const clear = (slot) => setP((cur) => { const c = { ...cur }; delete c[slot]; return c; });
  const onDrop = (comp) => (zone) => {
    if (zone === 'tray') { const k = Object.keys(p).find((s) => p[s] === comp); if (k) clear(k); } else put(comp, zone);
  };

  const chip = (comp, slot) => (
    <button key={comp} className={`tchip tchip--arch${sel === comp ? ' is-sel' : ''}`}
      disabled={live}
      onPointerDown={(e) => !live && drag.begin(e, { scope, label: L[comp], onDrop: onDrop(comp) })}
      onClick={(e) => {
        e.stopPropagation();
        if (drag.justDragged() || live) return;
        audio.play('click');
        if (slot) clear(slot); else setSel((s) => (s === comp ? null : comp));
      }}
      aria-pressed={sel === comp}>
      {L[comp]}{slot && !live && <Icon name="x" size={14} />}
    </button>
  );

  const slot = (id, cls = '') => (
    <div key={id} data-drop={id} data-scope={scope}
      className={`aslot ${cls}${hov(id) ? ' is-hover' : ''}${p[id] ? ' is-filled' : ''}${sel && !p[id] ? ' is-armed' : ''}${bad.includes(id) ? ' is-bad' : ''}`}
      onClick={() => { if (sel && !live) { audio.play('drop'); put(sel, id); } }}>
      {p[id] ? chip(p[id], id) : <span className="aslot__empty">{sel ? 'Tap to place' : 'Empty'}</span>}
      <span className="aslot__tag">{SLOTS[id]}</span>
    </div>
  );

  const check = () => {
    const missing = Object.keys(SLOTS).filter((s) => !p[s]).length;
    if (missing) { api.note(`${missing} slot${missing > 1 ? 's are' : ' is'} still empty. Place all nine components.`); return; }
    const wrong = validateArch(p);
    if (!wrong.length) { api.solve(p); return; }
    setBad(wrong);
    setTimeout(() => { setP((cur) => { const c = { ...cur }; wrong.forEach((w) => delete c[w]); return c; }); setBad([]); }, 1000);
    api.wrong(`${9 - wrong.length} of 9 components sit in a sensible place. The misplaced ones are back in the tray.`);
  };

  return (
    <div className={`archb${live ? ' archb--live' : ''}`}>
      {!live && (
        <div className={`tray${hov('tray') ? ' is-hover' : ''}`} data-drop="tray" data-scope={scope}>
          <p className="pool__lbl">{sel ? <>Now tap a slot for <b>{L[sel]}</b></> : 'Components · drag into the blueprint, or tap one then tap a slot'}</p>
          <div className="tray__chips">{tray.length ? tray.map((c) => chip(c)) : <p className="pool__empty">All components placed.</p>}</div>
        </div>
      )}
      <div className="arch" aria-label="Architecture blueprint">
        {slot('origin')}
        <div className="wire"><i /></div>
        <div className="zone zone--host">
          <div className="zone__head"><span className="zone__lbl">Hosting platform</span>{slot('host', 'aslot--zone')}</div>
          {slot('entry')}
          <div className="wire"><i /></div>
          {slot('dist')}
          <div className="wire"><i /></div>
          <div className="zone zone--orch">
            <div className="zone__head"><span className="zone__lbl">Orchestration layer</span>{slot('orch', 'aslot--zone')}</div>
            {slot('run', 'aslot--run')}
            <div className="pods" aria-hidden="true"><i /><i /><i /></div>
          </div>
          <div className="wire wire--split"><i /></div>
          <div className="deps">{slot('dep1')}{slot('dep2')}</div>
        </div>
        <div className="observe">
          <span className="observe__line" aria-hidden="true">watches everything above</span>
          {slot('observe')}
        </div>
      </div>
      {!live && <button className="btn btn--primary" onClick={check}><Icon name="arrow" size={18} /> Validate architecture</button>}
    </div>
  );
}
