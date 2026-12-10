import { useState } from 'react';
import Challenge from '../components/Challenge.jsx';
import TrafficBalancer, { FlowDiagram } from '../puzzles/TrafficBalancer.jsx';
import { Field, Alert, lockedFor, isDone } from './common.jsx';
import { MISSIONS } from '../lib/missions.js';
import { checkOverloadedServer, parseNumber } from '../lib/validate.js';

const M = MISSIONS[0];
const fmt = (n) => n.toLocaleString('en-US');

const routed = (state, id, fallback) => state.data[id] || fallback;
const keep = (api, dispatch, id) => ({ ...api, solve: (o = {}) => { if (o.vals) dispatch({ type: 'DATA', id, value: o.vals }); api.solve(o); } });

function Monitor({ state }) {
  const scaled = isDone(state, '1d');
  const balanced = isDone(state, '1b');
  const label = ['A', 'B', 'C', 'D'];
  const rows = scaled
    ? routed(state, '1d', [900, 900, 900, 900]).map((v, i) => [label[i], v])
    : balanced
      ? routed(state, '1b', [800, 800, 800]).map((v, i) => [label[i], v])
      : [['A', 1800], ['B', 400], ['C', 200]];
  const total = rows.reduce((t, r) => t + r[1], 0);
  return (
    <div className="panel monitor">
      <div className="panel__head">
        <span>Monitoring · requests per minute</span>
        <span className={balanced ? 't-ok' : 't-err'}>{fmt(total)} incoming</span>
      </div>
      <div className={`monitor__grid monitor__grid--${rows.length}`}>
        {rows.map(([s, v]) => {
          const st = v > 1000 ? 'CRITICAL' : v < 500 ? 'UNDERUTILISED' : 'HEALTHY';
          const tone = v > 1000 ? 'err' : v < 500 ? 'warn' : 'ok';
          return (
            <div key={s} className={`mtile mtile--${tone}`}>
              <span className="mtile__name">Server {s}</span>
              <dl>
                <div><dt>Requests</dt><dd>{fmt(v)}<small>/min</small></dd></div>
                <div><dt>Capacity</dt><dd>1,000<small>/min</small></dd></div>
              </dl>
              <span className="mtile__bar"><i style={{ width: `${Math.min(100, v / 18)}%` }} /><b style={{ left: `${1000 / 18}%` }} /></span>
              <span className={`mtile__st t-${tone}`}>{st}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Investigate({ api }) {
  const [srv, setSrv] = useState('');
  const [cap, setCap] = useState('');
  const submit = () => {
    if (!srv.trim() || !cap.trim()) { api.note('Fill in both fields: the overloaded server and the unused capacity.'); return; }
    const okS = checkOverloadedServer(srv);
    const n = parseNumber(cap);
    if (okS && n === 1400) { api.solve(); return; }
    if (!okS) { api.wrong('That server is not the one over capacity. Compare requests against capacity for each server.'); return; }
    if (n === 2000) api.wrong('2,000 is the total capacity of B and C. How much of it is not being used yet?');
    else if (n === 600 || n === 800) api.wrong('That is the spare capacity of only one server. Add up the remaining servers.');
    else if (n === 1600) api.wrong('Close, but check each spare figure again: capacity minus current requests, for B and C only.');
    else api.wrong('Server identified correctly, but the unused capacity is off. Capacity minus requests, summed over the remaining servers.');
  };
  return (
    <>
      <p className="q">Identify the overloaded server and calculate the total unused capacity across the remaining servers.</p>
      <div className="fields fields--2">
        <Field id="m1-server" label="Overloaded server" value={srv} onChange={setSrv} placeholder="e.g. Server X" onEnter={submit} />
        <Field id="m1-cap" label="Total unused capacity" value={cap} onChange={setCap} placeholder="number" inputMode="numeric" suffix="req/min" onEnter={submit} mono />
      </div>
      <button className="btn btn--primary" onClick={submit} disabled={api.solving}>Submit diagnosis</button>
    </>
  );
}

function ServersNeeded({ api }) {
  const [v, setV] = useState('');
  const submit = () => {
    const n = parseNumber(v);
    if (Number.isNaN(n)) { api.note('Enter a number of servers.'); return; }
    if (n === 1) { api.solve(); return; }
    if (n === 4) { api.wrong('4 is the size of the whole fleet. The question asks how many additional servers.'); return; }
    if (n === 2 || n === 3) {
      const quality = n === 2 ? 0.6 : 0.4;
      api.solve({ quality, msg: `${n} servers would handle the traffic, but that over-provisions: you pay for ${(n - 1) * 1000 === 1000 ? '1,000' : '2,000'} req/min you don't need. Accepted for ${Math.round(quality * 100)}% of the points. The auto-scaler launches just one.` });
      return;
    }
    else if (n === 3600 || n === 600) api.wrong('That is a request count. Convert the shortfall into whole servers of 1,000 req/min.');
    else if (n > 0 && n < 1) api.wrong('Servers come whole. You cannot launch part of one.');
    else if (n > 3) api.wrong('That massively over-provisions the fleet. Auto-scaling adds just enough capacity to cover demand.');
    else api.wrong('Demand is above capacity, so you need at least some new capacity.');
  };
  return (
    <>
      <Alert tone="warn">Incoming traffic increased to 3,600 requests per minute.</Alert>
      <p className="q">The current three servers have a combined capacity of 3,000 requests per minute. How many additional servers, each with a capacity of 1,000 requests per minute, are required to handle the new traffic?</p>
      <div className="fields">
        <Field id="m1-servers" label="Additional servers needed" value={v} onChange={setV} placeholder="number" inputMode="numeric" onEnter={submit} mono />
      </div>
      <button className="btn btn--primary" onClick={submit} disabled={api.solving}>Request capacity</button>
    </>
  );
}

export default function Mission1({ state, dispatch }) {
  const c = M.challenges;
  const props = (i) => ({ c: c[i], state, dispatch, locked: lockedFor(state, M, i) });
  return (
    <>
      <Monitor state={state} />
      <Challenge {...props(0)} summary={<span>Server A overloaded · 1,400 req/min spare on B and C</span>}
        explain="Server A receives 1,800 requests against a capacity of 1,000. B has 600 spare and C has 800, so 1,400 requests per minute of capacity are sitting idle.">
        {(api) => <Investigate api={api} />}
      </Challenge>
      <Challenge {...props(1)} summary={<span>Routed {routed(state, '1b', [800, 800, 800]).map(fmt).join(' · ')} req/min</span>}
        explain="2,400 ÷ 3 = 800 each. Every server now runs at 80% with headroom for bursts. That is load balancing.">
        {(api) => (
          <>
            <p className="q">Each server handles up to 1,000 requests per minute. Route all 2,400 incoming requests so that no server exceeds capacity and the load is equal.</p>
            <TrafficBalancer servers={['A', 'B', 'C']} initial={[1800, 400, 200]} total={2400} cap={1000} max={2400} api={keep(api, dispatch, '1b')} />
          </>
        )}
      </Challenge>
      <Challenge {...props(2)} summary={<span>Scaled out: auto-scaler launched server D</span>}
        explain="3,600 − 3,000 = 600 requests per minute short. One more 1,000-capacity server covers it. Auto-scaling would launch it automatically when the threshold is crossed.">
        {(api) => <ServersNeeded api={api} />}
      </Challenge>
      <Challenge {...props(3)} summary={<span>Routed {routed(state, '1d', [900, 900, 900, 900]).map(fmt).join(' · ')} req/min</span>}
        explain="3,600 ÷ 4 = 900 each. When demand drops after the rush, auto-scaling can remove the extra server again.">
        {(api) => (
          <>
            <p className="q">Server D is online but empty, and A, B and C are overloaded at 1,200 each. Distribute the 3,600 requests per minute equally across all four servers.</p>
            <TrafficBalancer servers={['A', 'B', 'C', 'D']} initial={[1200, 1200, 1200, 0]} total={3600} cap={1000} max={1500} api={keep(api, dispatch, '1d')} checkLabel="Rebalance fleet" />
          </>
        )}
      </Challenge>
      {isDone(state, '1d') && (
        <div className="panel">
          <FlowDiagram servers={['A', 'B', 'C', 'D']} vals={routed(state, '1d', [900, 900, 900, 900])} cap={1000} stable />
          <p className="status-ok">{M.resolved}</p>
        </div>
      )}
    </>
  );
}
