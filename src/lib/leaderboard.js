// Live stall leaderboard backed by a Firebase Realtime Database, used through its
// plain REST API (no SDK). Data layout:
//   tld/current                      { id, no, status: 'open'|'closed', limit, startedAt, closedAt? }
//   tld/rounds/<roundId>/players/<playerId>
//       { name, score, done, missions, mission, finished, finishedAt, elapsed, updatedAt }
// A round closes automatically once `limit` players have finished.
import { LEADERBOARD_DB } from './config.js';
import { ALL_CHALLENGES } from './missions.js';

function dbUrl() {
  let override = '';
  try { override = window.localStorage.getItem('tld-db') || ''; } catch (e) { /* ignore */ }
  return (override || LEADERBOARD_DB || '').trim().replace(/\/+$/, '');
}

export const boardEnabled = () => !!dbUrl();

async function req(path, method = 'GET', body) {
  const res = await fetch(`${dbUrl()}/tld/${path}.json`, {
    method,
    cache: 'no-store',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`Leaderboard HTTP ${res.status}`);
  return res.json();
}

export const getRound = () => req('current');

export async function getPlayers(roundId) {
  const o = await req(`rounds/${roundId}/players`);
  return Object.entries(o || {}).map(([id, p]) => ({ id, ...p }));
}

export const putPlayer = (roundId, playerId, data) =>
  req(`rounds/${roundId}/players/${playerId}`, 'PUT', { ...data, updatedAt: Date.now() });

export async function startRound(limit) {
  const prev = await getRound().catch(() => null);
  const round = { id: Date.now().toString(36), no: ((prev && prev.no) || 0) + 1, status: 'open', limit, startedAt: Date.now() };
  await req('current', 'PUT', round);
  return round;
}

export const setLimit = (limit) => req('current', 'PATCH', { limit });
export const closeRound = () => req('current', 'PATCH', { status: 'closed', closedAt: Date.now() });

// Close the round when enough players have finished. Safe to call from any client.
export async function closeIfDone(roundId) {
  const [cur, players] = await Promise.all([getRound(), getPlayers(roundId)]);
  if (!cur || cur.id !== roundId || cur.status !== 'open') return cur;
  if (players.filter((p) => p.finished).length >= (cur.limit || 3)) {
    await closeRound();
    return { ...cur, status: 'closed' };
  }
  return cur;
}

// Ranking: most challenges completed first, then highest score, then whoever got
// there first (finish time for finishers, last progress time for the rest).
export function rankPlayers(list) {
  const t = (p) => (p.finished ? p.finishedAt : p.updatedAt) || Infinity;
  return list.slice().sort((a, b) => (b.done || 0) - (a.done || 0) || (b.score || 0) - (a.score || 0) || t(a) - t(b));
}

export const TOTAL_CHALLENGES = ALL_CHALLENGES.length;

export function newPlayerId() {
  const a = 'abcdefghijkmnpqrstuvwxyz23456789';
  let id = '';
  for (let i = 0; i < 10; i++) id += a[Math.floor(Math.random() * a.length)];
  return id;
}
