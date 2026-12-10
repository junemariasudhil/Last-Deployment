import { useEffect, useRef, useState } from 'react';
import NetworkMap from './NetworkMap.jsx';
import Modal from './Modal.jsx';
import Icon from './Icons.jsx';
import { BriefingModal, HowToModal } from './InfoModals.jsx';
import { audio } from '../lib/audio.js';
import { useReducedMotion } from '../lib/hooks.js';
import { boardEnabled, getRound } from '../lib/leaderboard.js';

const BOOT = [
  { s: 'INITIALISING SYSTEM...', t: 'head' },
  { s: 'Establishing secure connection...', tag: 'OK' },
  { s: 'Connecting to CampusAI infrastructure...', tag: 'OK' },
  { s: 'Scanning application health...', tag: 'FAIL' },
  { s: 'CRITICAL FAILURE DETECTED.', t: 'err' },
  { s: 'ENGINEERING TEAM UNAVAILABLE.', t: 'err' },
];

// Cinematic opening: black hold → typed boot log → red failure alert with glitch →
// 500 ms pause → title, story briefing and the three entry buttons.
export default function Intro({ onStart, defaultName }) {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState('black');
  const [line, setLine] = useState(0);
  const [chars, setChars] = useState(0);
  const [modal, setModal] = useState(null);
  const [name, setName] = useState(defaultName || '');
  const timers = useRef([]);
  const [round, setRound] = useState(undefined); // undefined = checking, null = none open

  useEffect(() => {
    if (modal !== 'start') return undefined;
    if (!boardEnabled()) { setRound(null); return undefined; }
    let alive = true;
    setRound(undefined);
    getRound().then((r) => alive && setRound(r && r.status === 'open' ? r : null)).catch(() => alive && setRound(null));
    return () => { alive = false; };
  }, [modal]);

  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (phase === 'black') later(() => setPhase('boot'), reduced ? 200 : 1000);
    if (phase === 'alert') {
      audio.play('alert');
      audio.play('glitch');
      later(() => setPhase('gap'), reduced ? 1200 : 2600);
    }
    if (phase === 'gap') later(() => setPhase('title'), 500);
    if (phase === 'title') audio.play('notify');
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // Type the boot log one character at a time.
  useEffect(() => {
    if (phase !== 'boot') return undefined;
    if (line >= BOOT.length) {
      const id = setTimeout(() => setPhase('alert'), 650);
      return () => clearTimeout(id);
    }
    const cur = BOOT[line].s;
    if (reduced) {
      const id = setTimeout(() => { setLine((l) => l + 1); setChars(0); }, 160);
      return () => clearTimeout(id);
    }
    if (chars < cur.length) {
      const id = setTimeout(() => { setChars((c) => c + 1); audio.play('type'); }, BOOT[line].t === 'err' ? 30 : 20);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => {
      if (BOOT[line].t === 'err') audio.play('wrong');
      setLine((l) => l + 1);
      setChars(0);
    }, BOOT[line].t === 'head' ? 380 : 300);
    return () => clearTimeout(id);
  }, [phase, line, chars, reduced]);

  const skip = () => {
    timers.current.forEach(clearTimeout);
    setPhase('title');
  };

  if (phase !== 'title') {
    return (
      <div className={`intro intro--${phase}`} onClick={() => audio.unlock()}>
        {(phase === 'boot' || phase === 'alert') && (
          <div className="boot" aria-live="polite">
            {BOOT.slice(0, Math.min(line + 1, BOOT.length)).map((b, i) => {
              const done = i < line;
              const text = done ? b.s : b.s.slice(0, chars);
              return (
                <div key={i} className={`boot__l boot__l--${b.t || 'n'}`}>
                  {b.t !== 'head' && <span className="boot__ps">{b.t === 'err' ? '!!' : '>'}</span>}
                  <span>{text}{!done && <span className="caret" />}</span>
                  {done && b.tag && <span className={`boot__tag boot__tag--${b.tag}`}>[{b.tag}]</span>}
                </div>
              );
            })}
          </div>
        )}
        {phase === 'alert' && (
          <div className="failover" role="alert">
            <div className="failover__box">
              <Icon name="alert" size={44} stroke={2} />
              <p className="glitch" data-text="CAMPUSAI SYSTEM FAILURE">CAMPUSAI SYSTEM FAILURE</p>
              <small>health 12% · 3 services down · error rate 38%</small>
            </div>
          </div>
        )}
        {phase !== 'black' && phase !== 'gap' && (
          <button className="skip" onClick={(e) => { e.stopPropagation(); skip(); }}>Skip intro <Icon name="arrow" size={16} /></button>
        )}
      </div>
    );
  }

  return (
    <main className="title">
      <div className="title__grid">
        <header className="title__head">
          <p className="title__kicker"><span className="dot dot--red" /> Incident command · CampusAI</p>
          <h1 className="title__h1">The Last Deployment</h1>
          <p className="title__tag">Build it. Deploy it. Save it.</p>
        </header>
        <div className="title__map">
          <NetworkMap lit={0} />
          <div className="title__stats">
            <span><b className="t-err">12%</b> health</span>
            <span><b className="t-err">38%</b> errors</span>
            <span><b className="t-warn">2,400</b> req/min</span>
          </div>
        </div>
        <div className="title__copy">
          <p className="title__sub">The system is failing. You have been called to restore it.</p>
          <p className="title__brief">
            CampusAI supports thousands of students. A chain of technical failures has brought the application to the brink of complete shutdown. The engineering team is unavailable. You have been assigned emergency access to the control room. Investigate the incidents, repair the infrastructure and restore CampusAI.
          </p>
          <div className="title__actions">
            <button className="btn btn--primary btn--lg" onClick={() => { audio.unlock(); audio.play('click'); setModal('start'); }}>
              <Icon name="play" size={18} /> Start mission
            </button>
            <div className="title__row">
              <button className="btn btn--ghost" onClick={() => { audio.unlock(); audio.play('click'); setModal('brief'); }}>Mission briefing</button>
              <button className="btn btn--ghost" onClick={() => { audio.unlock(); audio.play('click'); setModal('how'); }}>How to play</button>
            </div>
          </div>
        </div>
      </div>

      {modal === 'brief' && <BriefingModal onClose={() => setModal(null)} />}
      {modal === 'how' && <HowToModal onClose={() => setModal(null)} />}
      {modal === 'start' && (
        <Modal title="Emergency access request" onClose={() => setModal(null)}>
          <form onSubmit={(e) => { e.preventDefault(); onStart(name, round || null); }}>
            <p>Your access badge is being issued. The name appears on your engineer certificate.</p>
            <label className="field">
              <span>Engineer name <span className="muted">(optional)</span></span>
              <input id="engineer-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40}
                autoComplete="nickname" placeholder="e.g. Priya S." />
            </label>
            <div className="badge">
              <span>Role</span><b>Emergency LLMOps Engineer</b>
              <span>Clearance</span><b>root · 20 min</b>
            </div>
            {boardEnabled() && (
              <p className={`roundnote ${round ? 'roundnote--open' : ''}`}>
                {round === undefined ? 'Checking the stall leaderboard…'
                  : round ? <>Round {round.no} is open. Your score will appear on the stall leaderboard.</>
                    : 'No leaderboard round is open right now, so this game is solo practice.'}
              </p>
            )}
            <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={round === undefined && boardEnabled()}><Icon name="arrow" size={18} /> Accept access and begin</button>
          </form>
        </Modal>
      )}
    </main>
  );
}
