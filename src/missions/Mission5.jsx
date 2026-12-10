import { useState } from 'react';
import Challenge from '../components/Challenge.jsx';
import ArchitectureBuilder from '../puzzles/ArchitectureBuilder.jsx';
import MatchPuzzle from '../puzzles/MatchPuzzle.jsx';
import Icon from '../components/Icons.jsx';
import { Field, lockedFor, isDone } from './common.jsx';
import { MISSIONS, CODES } from '../lib/missions.js';
import { checkYes, checkCode, norm } from '../lib/validate.js';
import { audio } from '../lib/audio.js';

const M = MISSIONS[4];

const TOOLS = [
  { id: 'python', tool: 'Python', desc: 'Application development' },
  { id: 'github', tool: 'GitHub', desc: 'Code management' },
  { id: 'docker', tool: 'Docker', desc: 'Containerisation' },
  { id: 'k8s', tool: 'Kubernetes', desc: 'Container orchestration' },
  { id: 'aws', tool: 'AWS', desc: 'Cloud infrastructure' },
  { id: 'grafana', tool: 'Grafana', desc: 'Performance monitoring' },
  { id: 'mlflow', tool: 'MLflow', desc: 'Model experiment tracking and evaluation' },
];

const CHECKS = [
  { id: 'err', k: 'Error rate', v: '1%', req: 'Below 2%' },
  { id: 'rt', k: 'Response time', v: '1.8 seconds', req: 'Below 3 seconds' },
  { id: 'cpu', k: 'CPU usage', v: '65%', req: 'Below 80%' },
  { id: 'eval', k: 'Model evaluation', v: 'PASSED', req: 'PASSED' },
];

function Audit({ api }) {
  const [marks, setMarks] = useState({});
  const [verdict, setVerdict] = useState('');
  const submit = () => {
    if (CHECKS.some((c) => !marks[c.id])) { api.note('Mark every check as PASS or FAIL first.'); return; }
    const failed = CHECKS.filter((c) => marks[c.id] !== 'pass');
    if (failed.length) { api.wrong(`Re-check ${failed.map((f) => f.k.toLowerCase()).join(', ')}: compare the live value with its requirement.`); return; }
    if (!verdict.trim()) { api.note('Every check is marked. Now give your verdict.'); return; }
    if (checkYes(verdict)) { api.solve(); return; }
    if (/^no\b|not ready|^n$/.test(norm(verdict))) api.wrong('All four checks pass their thresholds. Holding the release now would keep students waiting for no reason.');
    else api.wrong('Answer yes or no: is CampusAI ready for deployment?');
  };
  return (
    <>
      <p className="q">Final system audit. Mark each check, then decide.</p>
      <div className="audit">
        {CHECKS.map((c) => (
          <div key={c.id} className={`arow${marks[c.id] ? ` arow--${marks[c.id]}` : ''}`}>
            <span className="arow__k">{c.k}</span>
            <span className="arow__v">{c.v}</span>
            <span className="arow__req">Required: {c.req}</span>
            <span className="arow__btns" role="group" aria-label={`${c.k} result`}>
              {['pass', 'fail'].map((x) => (
                <button key={x} className={`pf pf--${x}${marks[c.id] === x ? ' is-on' : ''}`} aria-pressed={marks[c.id] === x}
                  onClick={() => { audio.play('check'); setMarks((m) => ({ ...m, [c.id]: x })); }}>{x.toUpperCase()}</button>
              ))}
            </span>
          </div>
        ))}
      </div>
      <div className="fields">
        <Field id="m5-ready" label="Based on the supplied checks, is CampusAI ready for deployment?" value={verdict} onChange={setVerdict} placeholder="yes / no" onEnter={submit} mono />
      </div>
      <button className="btn btn--primary" onClick={submit} disabled={api.solving}>Sign off audit</button>
    </>
  );
}

function Codes({ api }) {
  const [vals, setVals] = useState(['', '', '', '']);
  const [tried, setTried] = useState(false);
  const ok = vals.map((v, i) => checkCode(v, CODES[i]));
  const submit = () => {
    if (vals.some((v) => !v.trim())) { api.note('Enter all four completion codes.'); return; }
    if (ok.every(Boolean)) { api.solve(); return; }
    setTried(true);
    const n = ok.filter(Boolean).length;
    api.wrong(`${n} of 4 codes accepted. Invalid codes are marked in red. The incident log shows each code’s first and last letter.`);
  };
  return (
    <>
      <p className="q">Launch authorisation. Enter the completion code from each of the four incidents you resolved.</p>
      <div className="codes">
        {MISSIONS.slice(0, 4).map((m, i) => (
          <label key={m.no} className="code" htmlFor={`m5-code-${i}`}>
            <span>Mission {m.no} · {m.title}</span>
            <span className="field__wrap">
              <input id={`m5-code-${i}`} className={`inp inp--mono inp--code${ok[i] ? ' inp--ok' : tried && vals[i] ? ' inp--bad' : ''}`} value={vals[i]} autoComplete="off" autoCapitalize="characters" spellCheck={false}
                onChange={(e) => { const c = vals.slice(); c[i] = e.target.value.toUpperCase(); setVals(c); }}
                onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="CODE" />
              {ok[i] && <span className="field__suffix t-ok"><Icon name="check" size={18} stroke={3} /></span>}
            </span>
          </label>
        ))}
      </div>
      <button className="btn btn--primary" onClick={submit} disabled={api.solving}><Icon name="lock" size={18} /> Authorise launch</button>
    </>
  );
}

export default function Mission5({ state, dispatch }) {
  const c = M.challenges;
  const props = (i) => ({ c: c[i], state, dispatch, locked: lockedFor(state, M, i) });
  const layout = state.data['5a'];
  return (
    <>
      <Challenge {...props(0)}
        summary={<span>Architecture validated: 9 of 9 components placed</span>}
        explain="Users → API Gateway → Load Balancer → app containers, which call the AI model and the knowledge database. Docker packages the app, Kubernetes orchestrates the containers, the cloud hosts it all, and monitoring watches every layer.">
        {(api) => (
          <>
            <p className="q">Rebuild CampusAI’s deployment architecture. Place every component in the blueprint; arrows show how a request flows.</p>
            <ArchitectureBuilder api={{ ...api, solve: (l) => { dispatch({ type: 'DATA', id: '5a', value: l }); api.solve(); } }} />
          </>
        )}
      </Challenge>
      {isDone(state, '5a') && layout && (
        <div className="panel"><div className="panel__head"><span>Restored architecture · live</span><span className="t-ok">routing</span></div><ArchitectureBuilder solvedLayout={layout} api={{}} /></div>
      )}
      <Challenge {...props(1)} summary={<span>All seven tools assigned</span>}
        explain="Python builds it, GitHub stores it, Docker packages it, Kubernetes orchestrates it, AWS hosts it, Grafana watches it and MLflow tracks how well the model performs.">
        {(api) => (
          <>
            <p className="q">Assign each technology to its role in the stack.</p>
            <MatchPuzzle scope="m5match" pairs={TOOLS} api={api} seed={13} />
          </>
        )}
      </Challenge>
      <Challenge {...props(2)} summary={<span>4 of 4 checks passed · verdict: ready</span>}
        explain="1% < 2%, 1.8 s < 3 s, 65% < 80% and evaluation passed. Every gate is green, so the release is a go.">
        {(api) => <Audit api={api} />}
      </Challenge>
      <Challenge {...props(3)} summary={<span>BALANCE · ORCHESTRATE · ACCURACY · RESTORE</span>}
        explain="Launch codes verified. Final deployment is armed.">
        {(api) => <Codes api={api} />}
      </Challenge>
    </>
  );
}
