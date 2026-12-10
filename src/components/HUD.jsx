import Icon from './Icons.jsx';
import { MISSIONS, TIME_LIMIT } from '../lib/missions.js';
import { fmtTime, health, totalScore } from '../lib/store.js';
import { audio } from '../lib/audio.js';

export default function HUD({ state, dispatch, onHint, onLog, hintAvailable }) {
  const remaining = TIME_LIMIT - state.elapsed;
  const over = remaining <= 0;
  const tone = over ? 'over' : remaining < 60000 ? 'crit' : remaining < 5 * 60000 ? 'warn' : 'ok';
  const hp = health(state);
  const hpTone = hp < 40 ? 'err' : hp < 75 ? 'warn' : 'ok';
  const done = state.cleared.filter(Boolean).length;
  const m = MISSIONS[state.mission];

  const toggle = (key) => {
    audio.unlock();
    dispatch({ type: 'TOGGLE', key });
  };

  return (
    <header className="hud">
      <div className="hud__row hud__row--top">
        <div className="hud__id">
          <span className="dot dot--live" />
          <span className="hud__app">CampusAI</span>
          <span className="hud__role">Emergency LLMOps Engineer</span>
        </div>
        <div className={`timer timer--${tone}`} role="timer" aria-label={over ? 'Overtime' : 'Time remaining'}>
          <span className="timer__lbl">{over ? 'Overtime' : state.paused ? 'Paused' : 'T-minus'}</span>
          <span className="timer__val">{over ? `+${fmtTime(-remaining)}` : fmtTime(remaining)}</span>
        </div>
        <div className="hud__btns">
          <button className="iconbtn" onClick={onHint} disabled={!hintAvailable} aria-label="Hint for the current challenge" title="Hint (−10)">
            <Icon name="hint" />
          </button>
          <button className="iconbtn" onClick={onLog} aria-label="Incident log" title="Incident log"><Icon name="log" /></button>
          <button className={`iconbtn ${state.sound ? '' : 'is-off'}`} onClick={() => toggle('sound')} aria-pressed={state.sound} aria-label="Sound effects" title="Sound">
            <Icon name={state.sound ? 'sound' : 'soundOff'} />
          </button>
          <button className={`iconbtn ${state.music ? '' : 'is-off'}`} onClick={() => toggle('music')} aria-pressed={state.music} aria-label="Music" title="Music">
            <Icon name={state.music ? 'music' : 'musicOff'} />
          </button>
          <button className="iconbtn" onClick={() => { audio.play('click'); dispatch({ type: 'PAUSE', value: true }); }} aria-label="Pause game" title="Pause">
            <Icon name="pause" />
          </button>
        </div>
      </div>
      <div className="hud__row hud__row--bot">
        <div className="hud__mission">
          <span className="hud__k">Mission {m.no}</span>
          <span className="hud__v">{m.title}</span>
        </div>
        <div className="hud__prog" aria-label={`Mission progress ${done} of 5`}>
          <span className="hud__k">Progress <b>{done}/5</b></span>
          <span className="segs">
            {MISSIONS.map((x, i) => (
              <i key={x.no} className={state.cleared[i] ? 'is-done' : i === state.mission ? 'is-cur' : ''} />
            ))}
          </span>
        </div>
        <div className="hud__hp" aria-label={`System health ${hp} percent`}>
          <span className="hud__k">Health <b className={`t-${hpTone}`}>{hp}%</b></span>
          <span className="hpbar"><i className={`hpbar__fill hpbar__fill--${hpTone}`} style={{ width: `${hp}%` }} /></span>
        </div>
        <div className="hud__score">
          <span className="hud__k">Score</span>
          <span className="hud__v hud__v--num">{totalScore(state)}</span>
        </div>
      </div>
    </header>
  );
}
