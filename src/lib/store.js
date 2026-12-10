import {
  MISSIONS, ALL_CHALLENGES, MISSION_BONUS, WRONG_PENALTY, WRONG_PENALTY_CAP,
  HINT_PENALTY, OVERTIME_PENALTY, TIME_LIMIT,
} from './missions.js';

const KEY = 'the-last-deployment/save-v1';

export function freshState(prefs = {}) {
  return {
    v: 1,
    screen: 'intro', // intro | game | deploy | success | certificate
    name: '',
    mission: 0,
    phase: 'briefing', // briefing | play | cleared
    ch: {}, // challenge id -> { done, wrong, hints, pts }
    data: {}, // small per-challenge UI state worth keeping across refresh
    cleared: [false, false, false, false, false],
    elapsed: 0,
    paused: false,
    expired: false, // time ran out (penalty applied once)
    expiredAck: false,
    finishedAt: null,
    startedAt: null,
    certId: '',
    sound: prefs.sound ?? true,
    music: prefs.music ?? true,
    // Stall leaderboard (only when a round was open at start)
    round: null, // { id, no }
    playerId: '',
    roundOver: false,
    finishedWall: null,
  };
}

export function loadState(hot) {
  if (hot && hot.v === 1 && hot.screen) return { ...freshState(), ...hot };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && s.v === 1) return { ...freshState(), ...s };
    }
  } catch (e) { /* storage unavailable: play without saving */ }
  return freshState();
}

export function saveState(s) {
  try { window.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
}

const rec = (s, id) => s.ch[id] || { done: false, wrong: 0, hints: 0, pts: 0 };

export function challengePoints(base, r) {
  const pen = Math.min(r.wrong, WRONG_PENALTY_CAP) * WRONG_PENALTY + r.hints * HINT_PENALTY;
  return Math.max(base - pen, Math.round(base * 0.4));
}

export function missionScore(s, mi) {
  const m = MISSIONS[mi];
  const chs = m.challenges.reduce((t, c) => t + (rec(s, c.id).done ? rec(s, c.id).pts : 0), 0);
  return chs + (s.cleared[mi] ? MISSION_BONUS : 0);
}

export function totalScore(s) {
  let t = 0;
  for (let i = 0; i < MISSIONS.length; i++) t += missionScore(s, i);
  if (s.expired) t -= OVERTIME_PENALTY;
  return Math.max(0, Math.min(1000, t));
}

export function stats(s) {
  const recs = ALL_CHALLENGES.map((c) => rec(s, c.id));
  return {
    done: recs.filter((r) => r.done).length,
    total: ALL_CHALLENGES.length,
    hints: recs.reduce((t, r) => t + r.hints, 0),
    wrong: recs.reduce((t, r) => t + r.wrong, 0),
    missions: s.cleared.filter(Boolean).length,
  };
}

// System health climbs from 12% as challenges are resolved.
export function health(s) {
  const { done, total } = stats(s);
  return Math.round(12 + (88 * done) / total);
}

function makeCertId() {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id = '';
  for (let i = 0; i < 8; i++) id += a[Math.floor(Math.random() * a.length)];
  return `TLD-${id.slice(0, 4)}-${id.slice(4)}`;
}

export function reducer(s, a) {
  switch (a.type) {
    case 'START':
      return {
        ...freshState({ sound: s.sound, music: s.music }),
        screen: 'game', name: (a.name || '').trim().slice(0, 40),
        startedAt: Date.now(), certId: makeCertId(),
        round: a.round || null, playerId: a.playerId || '',
      };
    case 'RESET':
      return { ...freshState({ sound: s.sound, music: s.music }) };
    case 'SCREEN':
      return { ...s, screen: a.screen };
    case 'PHASE':
      return { ...s, phase: a.phase };
    case 'TICK': {
      if (s.paused || s.roundOver || s.screen !== 'game') return s;
      const elapsed = s.elapsed + a.dt;
      const expired = s.expired || elapsed >= TIME_LIMIT;
      return { ...s, elapsed, expired };
    }
    case 'PAUSE':
      return { ...s, paused: a.value };
    case 'ROUND_OVER':
      return { ...s, roundOver: true };
    case 'ACK_EXPIRED':
      return { ...s, expiredAck: true };
    case 'TOGGLE':
      return { ...s, [a.key]: !s[a.key] };
    case 'NAME':
      return { ...s, name: a.name.slice(0, 40) };
    case 'WRONG': {
      const r = rec(s, a.id);
      if (r.done) return s;
      return { ...s, ch: { ...s.ch, [a.id]: { ...r, wrong: r.wrong + 1 } } };
    }
    case 'HINT': {
      const r = rec(s, a.id);
      if (r.done || r.hints > 0) return s;
      return { ...s, ch: { ...s.ch, [a.id]: { ...r, hints: 1 } } };
    }
    case 'DATA':
      return { ...s, data: { ...s.data, [a.id]: a.value } };
    case 'SOLVE': {
      const r = rec(s, a.id);
      if (r.done) return s;
      const c = ALL_CHALLENGES.find((x) => x.id === a.id);
      // quality < 1 = accepted but not the best answer (partial credit)
      const q = Math.max(0, Math.min(1, a.quality ?? 1));
      const ch = { ...s.ch, [a.id]: { ...r, done: true, quality: q, pts: Math.round(challengePoints(c.pts, r) * q) } };
      const m = MISSIONS[c.mission];
      const allDone = m.challenges.every((x) => ch[x.id]?.done);
      const cleared = s.cleared.slice();
      if (allDone) cleared[c.mission] = true;
      return { ...s, ch, cleared };
    }
    case 'NEXT_MISSION':
      return { ...s, mission: Math.min(s.mission + 1, MISSIONS.length - 1), phase: 'briefing' };
    case 'DEPLOY':
      if (!s.cleared.every(Boolean)) return s;
      return { ...s, screen: 'deploy', finishedAt: s.finishedAt ?? s.elapsed, finishedWall: s.finishedWall ?? Date.now(), paused: false };
    default:
      return s;
  }
}

export const getRec = rec;

export function fmtTime(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(t / 60);
  const sec = t % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}
