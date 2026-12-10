import { useState } from 'react';
import Icon from '../components/Icons.jsx';
import { audio } from '../lib/audio.js';
import { parseNumber } from '../lib/validate.js';
import { useReducedMotion } from '../lib/hooks.js';

const fmt = (n) => n.toLocaleString('en-US');

// Load-balancer console: route a fixed amount of traffic across servers with
// sliders, ± buttons or typed numbers. Live totals and capacity bars; packets
// flow from the balancer to each server in proportion to its share.
export default function TrafficBalancer({ servers, initial, total, cap, max, step = 50, api, live = true, checkLabel = 'Apply routing' }) {
  const [vals, setVals] = useState(initial);
  const routed = vals.reduce((a, b) => a + b, 0);
  const diff = total - routed;
  const set = (i, v) => setVals((p) => { const c = p.slice(); c[i] = Math.max(0, Math.min(max, Math.round(v))); return c; });

  const check = () => {
    if (diff !== 0) {
      api.note(diff > 0 ? `${fmt(diff)} requests per minute are unrouted. Route exactly ${fmt(total)}.` : `You routed ${fmt(-diff)} more requests than are arriving. Route exactly ${fmt(total)}.`);
      return;
    }
    const over = vals.findIndex((v) => v > cap);
    if (over >= 0) { api.wrong(`Server ${servers[over]} is at ${fmt(vals[over])} with a capacity of ${fmt(cap)}. It will crash; bring it under capacity.`); return; }
    const spread = Math.max(...vals) - Math.min(...vals);
    if (spread === 0) { api.solve({ vals }); return; }
    // Valid routing that is not perfectly even: accepted, scored by how even it is.
    const quality = spread <= 100 ? 0.8 : spread <= 300 ? 0.65 : 0.5;
    api.solve({
      vals, quality,
      msg: `Routing accepted: every server is within capacity. It is uneven by ${fmt(spread)} req/min, though, so you earn ${Math.round(quality * 100)}% of the points. A perfectly equal split earns full marks.`,
    });
  };

  return (
    <div className="lb">
      <FlowDiagram servers={servers} vals={vals} cap={cap} live={live} />
      <div className={`lb__sum ${diff === 0 ? 'is-ok' : 'is-off'}`}>
        <span>Incoming <b>{fmt(total)}</b></span>
        <span>Routed <b>{fmt(routed)}</b></span>
        <span>{diff >= 0 ? 'Unrouted' : 'Over-assigned'} <b>{fmt(Math.abs(diff))}</b></span>
      </div>
      <div className="lb__list">
        {vals.map((v, i) => {
          const tone = v > cap ? 'err' : v >= cap * 0.9 ? 'warn' : 'ok';
          return (
            <div key={servers[i]} className={`srv srv--${tone}`}>
              <div className="srv__head">
                <span className="srv__name">Server {servers[i]}</span>
                <span className={`srv__st t-${tone}`}>{v > cap ? 'Over capacity' : v >= cap * 0.9 ? 'Near limit' : 'Healthy'}</span>
              </div>
              <div className="srv__bar" aria-hidden="true">
                <i className={`srv__fill srv__fill--${tone}`} style={{ width: `${Math.min(100, (v / max) * 100)}%` }} />
                <b className="srv__cap" style={{ left: `${(cap / max) * 100}%` }}><span>cap {fmt(cap)}</span></b>
              </div>
              <div className="srv__ctl">
                <button className="mini mini--lg" onClick={() => { audio.play('click'); set(i, v - step); }} aria-label={`Decrease server ${servers[i]}`}>−</button>
                <input type="range" min="0" max={max} step={step} value={v} onChange={(e) => set(i, Number(e.target.value))}
                  aria-label={`Requests per minute to server ${servers[i]}`} />
                <button className="mini mini--lg" onClick={() => { audio.play('click'); set(i, v + step); }} aria-label={`Increase server ${servers[i]}`}>+</button>
                <NumberBox value={v} onCommit={(n) => set(i, n)} label={`Server ${servers[i]} requests per minute`} />
              </div>
            </div>
          );
        })}
      </div>
      <button className="btn btn--primary" onClick={check}><Icon name="arrow" size={18} /> {checkLabel}</button>
    </div>
  );
}

function NumberBox({ value, onCommit, label }) {
  const [draft, setDraft] = useState(null);
  const commit = () => {
    if (draft === null) return;
    const n = parseNumber(draft);
    if (!Number.isNaN(n)) onCommit(n);
    setDraft(null);
  };
  return (
    <input className="numbox" inputMode="numeric" aria-label={label} value={draft ?? String(value)}
      onChange={(e) => setDraft(e.target.value)} onBlur={commit}
      onKeyDown={(e) => { if (e.key === 'Enter') { commit(); e.currentTarget.blur(); } }} />
  );
}

export function FlowDiagram({ servers, vals, cap, live = true, stable = false }) {
  const reduced = useReducedMotion();
  const W = 320;
  const H = 96;
  const n = servers.length;
  const xs = servers.map((_, i) => ((i + 0.5) * W) / n);
  return (
    <svg className={`flow${stable ? ' flow--stable' : ''}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <rect x={W / 2 - 44} y="4" width="88" height="22" rx="4" className="flow__lb" />
      <text x={W / 2} y="19" textAnchor="middle" className="flow__lbtxt">LOAD BALANCER</text>
      {xs.map((x, i) => {
        const d = `M ${W / 2} 26 C ${W / 2} 52, ${x} 46, ${x} 70`;
        const v = vals[i];
        const tone = stable ? 'ok' : v > cap ? 'err' : v >= cap * 0.9 ? 'warn' : 'ok';
        const dots = live && !reduced ? Math.max(0, Math.min(7, Math.round(v / 260))) : 0;
        return (
          <g key={servers[i]}>
            <path d={d} className={`flow__path flow__path--${tone}`} id={`fp-${n}-${i}`} />
            {Array.from({ length: dots }).map((_, k) => (
              <circle key={k} r="2.4" className={`flow__dot flow__dot--${tone}`}>
                <animateMotion dur="1.4s" begin={`${(k * 1.4) / dots}s`} repeatCount="indefinite" path={d} />
              </circle>
            ))}
            <rect x={x - 22} y="70" width="44" height="20" rx="4" className={`flow__srv flow__srv--${tone}`} />
            <text x={x} y="84" textAnchor="middle" className="flow__srvtxt">{servers[i]}</text>
          </g>
        );
      })}
    </svg>
  );
}
