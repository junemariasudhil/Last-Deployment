import { useEffect } from 'react';
import Icon from './Icons.jsx';
import Modal from './Modal.jsx';
import { MISSIONS, MISSION_BONUS } from '../lib/missions.js';
import { missionScore, totalScore, getRec } from '../lib/store.js';
import { audio } from '../lib/audio.js';

// Briefing: 500 ms dim → 700 ms title reveal → 1 s briefing fade-in.
export function MissionBriefing({ index, onEngage }) {
  const m = MISSIONS[index];
  const prev = index > 0 ? MISSIONS[index - 1] : null;
  useEffect(() => {
    const id = setTimeout(() => audio.play(index === 4 ? 'notify' : 'alert'), 450);
    return () => clearTimeout(id);
  }, [index]);
  return (
    <section className="brief" aria-labelledby="brief-title">
      <div className="brief__inner">
        {prev && <p className="brief__prev"><Icon name="check" size={16} stroke={3} /> {prev.resolved}</p>}
        <p className="brief__no">Incident {m.no} of 05 · {m.incident}</p>
        <h2 id="brief-title" className="brief__title">{m.title}</h2>
        <div className={`brief__alert ${index === 4 ? 'brief__alert--final' : ''}`}><Icon name="alert" size={18} /> {m.alert}</div>
        <p className="brief__story">{m.story}</p>
        <p className="brief__meta">{m.challenges.length} challenges · 200 points available</p>
        <button className="btn btn--primary btn--lg" onClick={() => { audio.play('click'); onEngage(); }}>
          Engage <Icon name="arrow" size={18} />
        </button>
      </div>
    </section>
  );
}

export function MissionCleared({ state, index, onNext, onDeploy }) {
  const m = MISSIONS[index];
  const last = index === MISSIONS.length - 1;
  useEffect(() => {
    audio.play('stamp');
    const id = setTimeout(() => audio.play('unlock'), 500);
    return () => clearTimeout(id);
  }, []);
  const chPts = m.challenges.reduce((t, c) => t + getRec(state, c.id).pts, 0);
  return (
    <section className="cleared" aria-labelledby="cleared-title">
      <div className="cleared__inner">
        <div className="stamp" aria-hidden="true"><span>Mission cleared</span><small>{m.no} / 05</small></div>
        <p className="cleared__status">{m.resolved}</p>
        <h2 id="cleared-title" className="cleared__title">{m.title}</h2>
        <div className="progress5" aria-label={`${state.cleared.filter(Boolean).length} of 5 missions cleared`}>
          {MISSIONS.map((x, i) => <i key={x.no} className={state.cleared[i] ? 'is-done' : ''} style={{ '--i': i }} />)}
        </div>
        <ul className="lesson">
          {m.lesson.map(([k, v]) => <li key={k}><b>{k}</b> {v}</li>)}
        </ul>
        <div className="cleared__grid">
          <div className="scorebox">
            <span>Mission score</span>
            <b>{missionScore(state, index)}<small>/200</small></b>
            <em>{chPts} challenges + {MISSION_BONUS} completion bonus</em>
          </div>
          <div className="scorebox">
            <span>Total score</span>
            <b>{totalScore(state)}<small>/1000</small></b>
            <em>{state.cleared.filter(Boolean).length} of 5 incidents closed</em>
          </div>
        </div>
        {m.code && (
          <div className="codebox">
            <span>Mission completion code</span>
            <b>{m.code}</b>
            <em>Remember it. The final launch needs all four codes.</em>
          </div>
        )}
        {last ? (
          <button className="btn btn--deploy btn--lg btn--block" onClick={onDeploy}>
            <Icon name="play" size={18} /> Initiate final deployment
          </button>
        ) : (
          <button className="btn btn--primary btn--lg btn--block" onClick={onNext}>
            Proceed to next incident <Icon name="arrow" size={18} />
          </button>
        )}
      </div>
    </section>
  );
}

const redact = (c) => c[0] + '•'.repeat(c.length - 2) + c[c.length - 1];

export function IncidentLog({ state, onClose }) {
  return (
    <Modal title="Incident log" onClose={onClose} wide>
      <ol className="ilog">
        {MISSIONS.map((m, i) => {
          const st = state.cleared[i] ? 'done' : i === state.mission ? 'cur' : i < state.mission ? 'done' : 'locked';
          return (
            <li key={m.no} className={`ilog__i ilog__i--${st}`}>
              <span className="ilog__no">{m.no}</span>
              <div>
                <b>{m.title}</b>
                <small>{state.cleared[i] ? m.resolved : st === 'cur' ? `In progress · ${m.alert}` : 'Locked'}</small>
                {state.cleared[i] && <small>Score {missionScore(state, i)}/200{m.code ? <> · code <code>{redact(m.code)}</code></> : null}</small>}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="muted small">Codes are partly redacted for security. You saw each one in full when its mission was cleared.</p>
    </Modal>
  );
}
