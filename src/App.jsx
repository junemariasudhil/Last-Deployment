import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import Intro from './components/Intro.jsx';
import HUD from './components/HUD.jsx';
import Modal from './components/Modal.jsx';
import Icon from './components/Icons.jsx';
import NetworkMap, { NODES } from './components/NetworkMap.jsx';
import { MissionBriefing, MissionCleared, IncidentLog } from './components/MissionFrames.jsx';
import { FinalDeploy, SuccessBoard, Certificate, ConfirmRestart } from './components/Finale.jsx';
import { HowToModal } from './components/InfoModals.jsx';
import { StallBoard, RoundOver } from './components/Leaderboard.jsx';
import { putPlayer, getRound, closeIfDone, newPlayerId } from './lib/leaderboard.js';
import Mission1 from './missions/Mission1.jsx';
import Mission2 from './missions/Mission2.jsx';
import Mission3 from './missions/Mission3.jsx';
import Mission4 from './missions/Mission4.jsx';
import Mission5 from './missions/Mission5.jsx';
import { reducer, loadState, saveState, health, getRec, totalScore, stats } from './lib/store.js';
import { MISSIONS, OVERTIME_PENALTY } from './lib/missions.js';
import { audio } from './lib/audio.js';
import { useReducedMotion } from './lib/hooks.js';

const MISSION_VIEWS = [Mission1, Mission2, Mission3, Mission4, Mission5];

export default function App({ hot }) {
  const [state, dispatch] = useReducer(reducer, hot, loadState);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const ref = useRef(state);
  ref.current = state;
  const reduced = useReducedMotion();

  // Persist every change (localStorage + live-reload snapshot).
  useEffect(() => saveState(state), [state]);
  useEffect(() => {
    if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ref.current);
    if (ref.current.screen === 'game' && ref.current.elapsed > 0) {
      setToast('Session restored. Your progress is saved on this device.');
    }
  }, []);
  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(id);
  }, [toast]);

  // Audio: nothing plays before the first interaction.
  useEffect(() => { audio.setSound(state.sound); }, [state.sound]);
  useEffect(() => {
    audio.musicOn = state.music;
    if (!state.music) audio.stopMusic();
    else if (state.screen !== 'intro' && audio.ctx) audio.startMusic();
  }, [state.music, state.screen]);
  useEffect(() => {
    const first = () => {
      audio.unlock();
      if (ref.current.music && ref.current.screen !== 'intro') audio.startMusic();
    };
    window.addEventListener('pointerdown', first);
    window.addEventListener('keydown', first);
    return () => { window.removeEventListener('pointerdown', first); window.removeEventListener('keydown', first); };
  }, []);

  // Countdown: counts real elapsed time while the game screen is active and not paused.
  useEffect(() => {
    if (state.screen !== 'game' || state.paused) return undefined;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      dispatch({ type: 'TICK', dt: Math.min(now - last, 5000) });
      last = now;
    }, 1000);
    return () => clearInterval(id);
  }, [state.screen, state.paused]);

  useEffect(() => {
    if (state.expired && !state.expiredAck && state.screen === 'game') audio.play('alert');
  }, [state.expired, state.expiredAck, state.screen]);

  // When every challenge in a mission is resolved, stamp it cleared.
  const missionDone = state.cleared[state.mission];
  useEffect(() => {
    if (state.screen === 'game' && state.phase === 'play' && missionDone) {
      const id = setTimeout(() => dispatch({ type: 'PHASE', phase: 'cleared' }), 1400);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [state.screen, state.phase, missionDone]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [state.mission, state.phase === 'briefing', state.screen]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Stall leaderboard ─────────────────────────────────
  // Push this player's progress whenever it changes (not every timer tick).
  const finished = state.finishedWall != null;
  const st = stats(state);
  const score = totalScore(state);
  const syncKey = state.round && !state.roundOver
    ? [state.name, score, st.done, st.missions, state.mission, finished].join('|') : '';
  useEffect(() => {
    if (!syncKey) return undefined;
    const s = ref.current;
    const id = setTimeout(async () => {
      try {
        await putPlayer(s.round.id, s.playerId, {
          name: s.name.trim() || 'Engineer', score: totalScore(s), done: stats(s).done, missions: stats(s).missions,
          mission: s.mission, finished: s.finishedWall != null, finishedAt: s.finishedWall || null,
          elapsed: Math.round(s.finishedAt ?? s.elapsed),
        });
        if (s.finishedWall != null) await closeIfDone(s.round.id);
      } catch (e) { /* offline: the next change retries */ }
    }, 400);
    return () => clearTimeout(id);
  }, [syncKey]);

  // While still playing, watch for the round closing (top finishers reached).
  const watching = !!state.round && !state.roundOver && !finished && state.screen === 'game';
  useEffect(() => {
    if (!watching) return undefined;
    const check = async () => {
      try {
        const cur = await getRound();
        const mine = ref.current.round;
        if (!cur || cur.id !== mine.id || cur.status === 'closed') {
          audio.play('alert');
          dispatch({ type: 'ROUND_OVER' });
        }
      } catch (e) { /* offline: keep playing */ }
    };
    const t = setInterval(check, 3000);
    return () => clearInterval(t);
  }, [watching]);

  const m = MISSIONS[state.mission];
  const active = state.phase === 'play' ? m.challenges.find((c) => !getRec(state, c.id).done) : null;

  const useHint = useCallback(() => {
    if (!active) return;
    audio.play('click');
    dispatch({ type: 'HINT', id: active.id });
    const el = document.getElementById(`ch-${active.id}`);
    if (el) el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }, [active, reduced]);

  const start = (name, round) => {
    audio.unlock();
    dispatch({ type: 'START', name, round: round ? { id: round.id, no: round.no } : null, playerId: newPlayerId() });
    if (ref.current.music) audio.startMusic();
  };
  const restart = () => {
    setModal(null);
    audio.stopMusic();
    dispatch({ type: 'RESET' });
  };

  if (state.screen === 'intro') {
    return <Intro key={state.certId || 'intro'} onStart={start} defaultName={state.name} />;
  }
  if (state.screen === 'deploy') {
    return <FinalDeploy onDone={() => dispatch({ type: 'SCREEN', screen: 'success' })} />;
  }
  if (state.screen === 'success' || state.screen === 'certificate') {
    return (
      <>
        {state.screen === 'success' ? (
          <SuccessBoard state={state} dispatch={dispatch} onCertificate={() => dispatch({ type: 'SCREEN', screen: 'certificate' })} onRestart={() => setModal('restart')}>
            <StallBoard state={state} />
          </SuccessBoard>
        ) : (
          <Certificate state={state} onBack={() => dispatch({ type: 'SCREEN', screen: 'success' })} onRestart={() => setModal('restart')} />
        )}
        {modal === 'restart' && <ConfirmRestart onConfirm={restart} onClose={() => setModal(null)} />}
      </>
    );
  }

  const View = MISSION_VIEWS[state.mission];
  const hp = health(state);
  const lit = Math.round((NODES.length * (hp - 12)) / 88);

  return (
    <div className={`room${state.paused ? ' is-paused' : ''}`}>
      <HUD state={state} dispatch={dispatch} onHint={useHint} onLog={() => setModal('log')} hintAvailable={!!active && getRec(state, active.id).hints === 0} />
      <div className="room__body">
        <aside className="rail" aria-label="System overview">
          <div className="rail__map"><NetworkMap lit={lit} labels={false} /></div>
          <ol className="rail__list">
            {MISSIONS.map((x, i) => (
              <li key={x.no} className={state.cleared[i] ? 'is-done' : i === state.mission ? 'is-cur' : 'is-locked'}>
                <span className="rail__no">{state.cleared[i] ? <Icon name="check" size={14} stroke={3} /> : x.no}</span>
                <span>{x.title}</span>
              </li>
            ))}
          </ol>
          <p className="rail__note">Score {totalScore(state)} · health {hp}%</p>
        </aside>
        <main className="stage" key={`${state.mission}-${state.phase === 'briefing'}`}>
          {state.phase === 'briefing' ? (
            <MissionBriefing index={state.mission} onEngage={() => dispatch({ type: 'PHASE', phase: 'play' })} />
          ) : (
            <div className="mission">
              <div className="mhead">
                <span className="mhead__no">Mission {m.no}</span>
                <h1 className="mhead__title">{m.title}</h1>
                <span className={`mhead__alert${missionDone ? ' is-ok' : ''}`}>
                  <Icon name={missionDone ? 'check' : 'alert'} size={16} /> {missionDone ? m.resolved : m.alert}
                </span>
                <p className="mhead__story">{m.story}</p>
              </div>
              <View state={state} dispatch={dispatch} />
            </div>
          )}
        </main>
      </div>

      {state.phase === 'cleared' && (
        <div className="overlay">
          <MissionCleared state={state} index={state.mission}
            onNext={() => { audio.play('click'); dispatch({ type: 'NEXT_MISSION' }); }}
            onDeploy={() => { audio.play('alert'); dispatch({ type: 'DEPLOY' }); }} />
        </div>
      )}

      {state.paused && !state.roundOver && (
        <Modal title="Session paused" closable={false}>
          <p>The countdown is frozen. CampusAI will wait for you.</p>
          <div className="modal__stack">
            <button className="btn btn--primary btn--lg btn--block" onClick={() => { audio.play('click'); dispatch({ type: 'PAUSE', value: false }); }}>
              <Icon name="play" size={18} /> Resume mission
            </button>
            <button className="btn btn--ghost btn--block" onClick={() => setModal('how')}>How to play</button>
            <button className="btn btn--ghost btn--block" onClick={() => setModal('restart')}><Icon name="restart" size={18} /> Restart game</button>
          </div>
        </Modal>
      )}

      {state.roundOver && <RoundOver state={state} onRestart={restart} />}

      {state.expired && !state.expiredAck && !state.paused && !state.roundOver && (
        <Modal title="Time expired" tone="err" closable={false}>
          <p className="glitch-lite">The 20-minute window has closed.</p>
          <p>Emergency overtime mode is now active. Your progress is safe and you can keep working, but a one-off <b>−{OVERTIME_PENALTY} point</b> penalty has been applied.</p>
          <button className="btn btn--danger btn--block btn--lg" onClick={() => dispatch({ type: 'ACK_EXPIRED' })}>Continue in overtime</button>
        </Modal>
      )}

      {modal === 'log' && <IncidentLog state={state} onClose={() => setModal(null)} />}
      {modal === 'how' && <HowToModal onClose={() => setModal(null)} />}
      {modal === 'restart' && <ConfirmRestart onConfirm={restart} onClose={() => setModal(null)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
