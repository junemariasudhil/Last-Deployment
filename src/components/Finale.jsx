import { useEffect, useRef, useState } from 'react';
import NetworkMap, { NODES } from './NetworkMap.jsx';
import Icon from './Icons.jsx';
import Modal from './Modal.jsx';
import { MISSIONS, OVERTIME_PENALTY, TIME_LIMIT, rankFor, RANKS } from '../lib/missions.js';
import { fmtTime, missionScore, stats, totalScore } from '../lib/store.js';
import { audio } from '../lib/audio.js';
import { useReducedMotion } from '../lib/hooks.js';

const CHECKS = [
  'Validating deployment configuration...',
  'Checking container health...',
  'Verifying AI response quality...',
  'Checking infrastructure capacity...',
  'Establishing monitoring...',
  'All systems operational.',
];

// Darken → system checks every 600–900 ms → servers light up one by one →
// green sweep and success mark → results board.
export function FinalDeploy({ onDone }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(0);
  const [lit, setLit] = useState(0);
  const [stage, setStage] = useState('dark');
  const t = useRef([]);
  const at = (fn, ms) => t.current.push(setTimeout(fn, ms));

  useEffect(() => {
    let time = reduced ? 300 : 900;
    CHECKS.forEach((_, i) => {
      time += reduced ? 250 : 600 + Math.round(Math.random() * 300);
      at(() => { setShown(i + 1); audio.play(i === CHECKS.length - 1 ? 'notify' : 'check'); }, time);
    });
    time += 500;
    at(() => setStage('nodes'), time);
    NODES.forEach((_, i) => at(() => { setLit(i + 1); audio.play('check'); }, time + (reduced ? 0 : i * 130)));
    time += (reduced ? 0 : NODES.length * 130) + 400;
    at(() => { setStage('success'); audio.play('success'); }, time);
    at(() => onDone(), time + (reduced ? 1200 : 3000));
    return () => t.current.forEach(clearTimeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main className={`deploy deploy--${stage}`}>
      <div className="deploy__log" aria-live="polite">
        <p className="deploy__cmd">$ deployctl release campusai --env production --final</p>
        {CHECKS.slice(0, shown).map((c, i) => (
          <p key={c} className={`deploy__l${i === CHECKS.length - 1 ? ' deploy__l--final' : ''}`}>
            <span>{c}</span>
            {(i < shown - 1 || i === CHECKS.length - 1) && <b>[OK]</b>}
            {i === shown - 1 && i < CHECKS.length - 1 && <i className="spin" aria-hidden="true" />}
          </p>
        ))}
      </div>
      <div className="deploy__map"><NetworkMap lit={lit} labels /></div>
      {stage === 'success' && (
        <div className="deploy__win" role="status">
          <svg className="bigcheck" viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="52" />
            <path d="M36 62l16 16 34-36" />
          </svg>
          <p>CampusAI is online</p>
        </div>
      )}
      <div className="sweep" aria-hidden="true" />
    </main>
  );
}

export function SuccessBoard({ state, dispatch, onCertificate, onRestart, children }) {
  const s = stats(state);
  const score = totalScore(state);
  const rank = rankFor(score);
  const rankIdx = RANKS.indexOf(rank);
  const time = state.finishedAt ?? state.elapsed;
  return (
    <main className="success">
      <div className="success__inner">
        <div className="success__hero">
          <div className="success__map"><NetworkMap lit={NODES.length} labels={false} /></div>
          <div className="success__head">
            <p className="success__k">CampusAI has been restored.</p>
            <h1>Mission accomplished.</h1>
            <p className="success__sub">You saved the system.</p>
          </div>
        </div>

        <div className="rank">
          <span className="rank__badge" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => <i key={i} className={i >= rankIdx ? 'on' : ''} />)}
          </span>
          <div>
            <span className="rank__k">Rank</span>
            <b className="rank__t">{rank.title}</b>
            <p>{rank.msg}</p>
          </div>
        </div>

        {children}

        <dl className="stats">
          <div><dt>Final score</dt><dd className="t-ok">{score}<small>/1000</small></dd></div>
          <div><dt>Total time</dt><dd>{fmtTime(time)}{time > TIME_LIMIT && <small className="t-warn"> overtime</small>}</dd></div>
          <div><dt>Missions</dt><dd>{s.missions}/5</dd></div>
          <div><dt>Challenges</dt><dd>{s.done}/{s.total}</dd></div>
          <div><dt>Hints used</dt><dd>{s.hints}</dd></div>
          <div><dt>Wrong attempts</dt><dd>{s.wrong}</dd></div>
        </dl>

        <div className="breakdown">
          {MISSIONS.map((m, i) => (
            <div key={m.no} className="breakdown__r">
              <span>{m.no} {m.title}</span>
              <span className="breakdown__bar"><i style={{ width: `${missionScore(state, i) / 2}%` }} /></span>
              <b>{missionScore(state, i)}</b>
            </div>
          ))}
          {state.expired && <div className="breakdown__r t-warn"><span>Overtime penalty</span><span /><b>−{OVERTIME_PENALTY}</b></div>}
        </div>

        <label className="field">
          <span>Name on certificate</span>
          <input id="cert-name" className="inp" value={state.name} maxLength={40} placeholder="Your name"
            onChange={(e) => dispatch({ type: 'NAME', name: e.target.value })} autoComplete="nickname" />
        </label>

        <div className="success__actions">
          <button className="btn btn--deploy btn--lg" onClick={() => { audio.play('unlock'); onCertificate(); }}>
            View my engineer certificate
          </button>
          <button className="btn btn--ghost" onClick={onRestart}><Icon name="restart" size={18} /> Play again</button>
        </div>
      </div>
    </main>
  );
}

export function Certificate({ state, onBack, onRestart }) {
  const score = totalScore(state);
  const rank = rankFor(score);
  const date = new Date(state.startedAt || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <main className="certwrap">
      <article className="cert" aria-label="Certificate of completion">
        <div className="cert__border" aria-hidden="true" />
        <p className="cert__brand">The Last Deployment</p>
        <h1 className="cert__title">Certificate of Completion</h1>
        <p className="cert__pre">This certifies that</p>
        <p className="cert__name">{state.name.trim() || 'Emergency LLMOps Engineer'}</p>
        <p className="cert__body">was awarded this certificate for successfully restoring CampusAI through five technical incident-response missions.</p>
        <ul className="cert__missions">
          {MISSIONS.map((m) => <li key={m.no}><Icon name="check" size={14} stroke={3} /> {m.title}</li>)}
        </ul>
        <div className="cert__row">
          <div><span>Rank</span><b>{rank.title}</b></div>
          <div><span>Score</span><b>{score} / 1000</b></div>
          <div><span>Time</span><b>{fmtTime(state.finishedAt ?? state.elapsed)}</b></div>
        </div>
        <div className="cert__foot">
          <div className="cert__sig"><i>CampusAI Incident Command</i><span>Issued {date}</span></div>
          <div className="seal" aria-hidden="true">
            <svg viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="46" />
              <circle cx="50" cy="50" r="38" />
              <path d="M32 51l12 12 24-26" />
            </svg>
          </div>
          <div className="cert__sig"><i>{state.certId || 'TLD-0000-0000'}</i><span>Certificate ID</span></div>
        </div>
        <p className="cert__tag">Build it. Deploy it. Save it.</p>
      </article>
      <p className="muted small center">Take a screenshot to keep your certificate.</p>
      <div className="success__actions">
        <button className="btn btn--ghost" onClick={onBack}>Back to results</button>
        <button className="btn btn--primary" onClick={onRestart}><Icon name="restart" size={18} /> Restart game</button>
      </div>
    </main>
  );
}

export function ConfirmRestart({ onConfirm, onClose }) {
  return (
    <Modal title="Restart the game?" onClose={onClose} tone="err">
      <p>This wipes your progress, score and timer on this device and returns to the opening sequence.</p>
      <div className="modal__actions">
        <button className="btn btn--ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn--danger" onClick={onConfirm}><Icon name="restart" size={18} /> Restart</button>
      </div>
    </Modal>
  );
}
