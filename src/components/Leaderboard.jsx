import { useEffect, useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';
import Icon from './Icons.jsx';
import Modal from './Modal.jsx';
import { MISSIONS } from '../lib/missions.js';
import { fmtTime } from '../lib/store.js';
import {
  boardEnabled, getRound, getPlayers, rankPlayers, startRound, setLimit, closeRound, closeIfDone, TOTAL_CHALLENGES,
} from '../lib/leaderboard.js';

// Polls the current round and its players.
export function useBoard(roundId, every = 3000) {
  const [round, setRound] = useState(null);
  const [players, setPlayers] = useState([]);
  const [error, setError] = useState(null);
  useEffect(() => {
    if (!boardEnabled()) return undefined;
    let alive = true;
    const load = async () => {
      try {
        const cur = await getRound();
        const id = roundId || (cur && cur.id);
        const list = id ? await getPlayers(id) : [];
        if (!alive) return;
        setRound(cur);
        setPlayers(rankPlayers(list));
        setError(null);
      } catch (e) {
        if (alive) setError('Leaderboard offline. Retrying…');
      }
    };
    load();
    const t = setInterval(load, every);
    return () => { alive = false; clearInterval(t); };
  }, [roundId, every]);
  return { round, players, error };
}

const statusText = (p) => {
  if (p.finished) return `Finished · ${fmtTime(p.elapsed || 0)}`;
  const m = MISSIONS[Math.min(p.mission || 0, 4)];
  return `Mission ${m.no} · ${m.title}`;
};

export function BoardList({ players, meId, max = 50, big = false }) {
  if (!players.length) return <p className="board__empty">No engineers in this round yet.</p>;
  let finishedCount = 0;
  return (
    <ol className={`board${big ? ' board--big' : ''}`}>
      {players.slice(0, max).map((p, i) => {
        if (p.finished) finishedCount++;
        const pct = Math.round(((p.done || 0) / TOTAL_CHALLENGES) * 100);
        return (
          <li key={p.id} className={`board__row${p.id === meId ? ' is-me' : ''}${p.finished ? ' is-fin' : ''}${i < 3 ? ` is-top is-top${i + 1}` : ''}`}>
            <span className="board__rank">{i + 1}</span>
            <span className="board__who">
              <b>{p.name || 'Engineer'}{p.id === meId ? ' (you)' : ''}</b>
              <small>{statusText(p)}</small>
              <span className="board__bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></span>
            </span>
            <span className="board__pts">{p.score || 0}<small>{p.done || 0}/{TOTAL_CHALLENGES}</small></span>
          </li>
        );
      })}
    </ol>
  );
}

// Shown inside the game: live standings for this player's round.
export function StallBoard({ state }) {
  const { round, players, error } = useBoard(state.round && state.round.id);
  if (!state.round) return null;
  const closed = !round || round.id !== state.round.id || round.status === 'closed';
  const myRank = players.findIndex((p) => p.id === state.playerId) + 1;
  return (
    <section className="stallboard" aria-label="Stall leaderboard">
      <header className="stallboard__head">
        <span>Round {state.round.no} · {closed ? 'Final standings' : 'Live leaderboard'}</span>
        {myRank > 0 && <b>You: #{myRank}</b>}
      </header>
      {error && <p className="muted small">{error}</p>}
      <BoardList players={players} meId={state.playerId} max={10} />
    </section>
  );
}

// Full-screen lock when the round closes before this player finishes.
export function RoundOver({ state, onRestart }) {
  const { players } = useBoard(state.round && state.round.id);
  const me = players.findIndex((p) => p.id === state.playerId) + 1;
  return (
    <Modal title="Round over" closable={false} wide tone="err">
      <p className="glitch-lite">The first engineers have restored CampusAI.</p>
      <p>This round is closed. Here are the final standings{me ? <>. You placed <b>#{me}</b></> : ''}.</p>
      <BoardList players={players} meId={state.playerId} max={10} />
      <button className="btn btn--primary btn--block btn--lg" onClick={onRestart}><Icon name="restart" size={18} /> New game</button>
    </Modal>
  );
}

function QR({ text }) {
  const path = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return { d, n };
  }, [text]);
  return (
    <svg className="qr" viewBox={`-2 -2 ${path.n + 4} ${path.n + 4}`} role="img" aria-label={`QR code for ${text}`}>
      <rect x="-2" y="-2" width={path.n + 4} height={path.n + 4} fill="#fff" />
      <path d={path.d} fill="#080d16" />
    </svg>
  );
}

// Host screen (open the game link with #host on the stall laptop).
export function HostScreen() {
  const { round, players, error } = useBoard(null, 2000);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const gameUrl = `${window.location.origin}${window.location.pathname}`;
  const open = round && round.status === 'open';
  const finished = players.filter((p) => p.finished).length;
  const limit = (round && round.limit) || 3;

  // The host screen also enforces the close rule, in case a phone went offline.
  useEffect(() => {
    if (open && finished >= limit) closeIfDone(round.id).catch(() => {});
  }, [open, finished, limit, round]);

  const act = async (fn) => {
    setBusy(true);
    try { await fn(); } catch (e) { /* the next poll shows the real state */ }
    setBusy(false);
    setConfirm(null);
  };

  if (!boardEnabled()) {
    return (
      <main className="host">
        <h1>Leaderboard not set up</h1>
        <p>Add your Supabase project URL and publishable key to <code>src/lib/config.js</code> and publish again.</p>
      </main>
    );
  }

  return (
    <main className="host">
      <header className="host__head">
        <div>
          <p className="host__k">The Last Deployment · stall control</p>
          <h1>{round ? `Round ${round.no}` : 'No round yet'}</h1>
          <p className={`host__status ${open ? 't-ok' : 't-err'}`}>
            <span className={`dot ${open ? 'dot--live' : 'dot--red'}`} /> {open ? 'Open · players can join' : 'Closed'} · {finished}/{limit} finished · {players.length} playing
          </p>
          {error && <p className="t-warn">{error}</p>}
        </div>
        <div className="host__ctl">
          <div className="host__limit">
            <span>Round ends after</span>
            <button className="mini mini--lg" disabled={busy || !round || limit <= 1} onClick={() => act(() => setLimit(limit - 1))} aria-label="Fewer finishers">−</button>
            <b>{limit}</b>
            <button className="mini mini--lg" disabled={busy || !round || limit >= 10} onClick={() => act(() => setLimit(limit + 1))} aria-label="More finishers">+</button>
            <span>finishers</span>
          </div>
          <button className="btn btn--deploy" disabled={busy} onClick={() => setConfirm('new')}><Icon name="play" size={18} /> Start new round</button>
          {open && <button className="btn btn--ghost" disabled={busy} onClick={() => setConfirm('close')}>Close round now</button>}
        </div>
      </header>
      <div className="host__grid">
        <section className="host__board">
          <BoardList players={players} big />
        </section>
        <aside className="host__qr">
          <QR text={gameUrl} />
          <p>Scan to play</p>
          <small>{gameUrl.replace(/^https?:\/\//, '')}</small>
        </aside>
      </div>
      {confirm === 'new' && (
        <Modal title="Start a new round?" onClose={() => setConfirm(null)}>
          <p>The current standings are kept in the database but leave this screen. Players still in the old round see “Round over”. New players join the new round.</p>
          <div className="modal__actions">
            <button className="btn btn--ghost" onClick={() => setConfirm(null)}>Cancel</button>
            <button className="btn btn--deploy" onClick={() => act(() => startRound(limit))}>Start round</button>
          </div>
        </Modal>
      )}
      {confirm === 'close' && (
        <Modal title="Close this round?" onClose={() => setConfirm(null)} tone="err">
          <p>Everyone still playing sees the final standings and their game stops.</p>
          <div className="modal__actions">
            <button className="btn btn--ghost" onClick={() => setConfirm(null)}>Cancel</button>
            <button className="btn btn--danger" onClick={() => act(() => closeRound())}>Close round</button>
          </div>
        </Modal>
      )}
    </main>
  );
}
