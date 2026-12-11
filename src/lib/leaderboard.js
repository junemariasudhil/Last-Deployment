// Live stall leaderboard stored in one Supabase table used as a key-value store,
// through Supabase's REST API (no SDK). Keys:
//   current                              { id, no, status: 'open'|'closed', limit, startedAt, closedAt? }
//   rounds/<roundId>/players/<playerId>  { name, score, done, missions, mission, finished, finishedAt, elapsed, updatedAt }
// Table (run once in the Supabase SQL editor): tld_kv(key text primary key, value jsonb, updated_at timestamptz)
// with row-level-security policies letting the anon role select, insert and update.
// A round closes automatically once `limit` players have finished.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { ALL_CHALLENGES } from './missions.js';

function conf() {
  let o = null;
  try { o = JSON.parse(window.localStorage.getItem('tld-sb') || 'null'); } catch (e) { /* ignore */ }
  const url = ((o && o.url) || SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = ((o && o.key) || SUPABASE_KEY || '').trim();
  return { url, key };
}

export const boardEnabled = () => { const c = conf(); return !!(c.url && c.key); };

async function rest(query, method = 'GET', body, extra = {}) {
  const { url, key } = conf();
  const headers = { apikey: key, 'Content-Type': 'application/json', ...extra };
  // Legacy anon keys are JWTs and go in Authorization too; new sb_publishable_ keys do not.
  if (!key.startsWith('sb_')) headers.Authorization = `Bearer ${key}`;
  const res = await fetch(`${url}/rest/v1/tld_kv${query}`, {
    method, cache: 'no-store', headers, body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`Leaderboard HTTP ${res.status}`);
  return method === 'GET' ? res.json() : null;
}

const kvGet = async (k) => {
  const rows = await rest(`?select=value&key=eq.${encodeURIComponent(k)}`);
  return rows.length ? rows[0].value : null;
};
const kvSet = (k, value) =>
  rest('?on_conflict=key', 'POST', { key: k, value, updated_at: new Date().toISOString() }, { Prefer: 'resolution=merge-duplicates,return=minimal' });
const kvList = (prefix) => rest(`?select=key,value&key=like.${encodeURIComponent(`${prefix}*`)}`);

export const getRound = () => kvGet('current');

export async function getPlayers(roundId) {
  const prefix = `rounds/${roundId}/players/`;
  const rows = await kvList(prefix);
  return rows.map((r) => ({ id: r.key.slice(prefix.length), ...r.value }));
}

export const putPlayer = (roundId, playerId, data) =>
  kvSet(`rounds/${roundId}/players/${playerId}`, { ...data, updatedAt: Date.now() });

export async function startRound(limit) {
  const prev = await getRound().catch(() => null);
  const round = { id: Date.now().toString(36), no: ((prev && prev.no) || 0) + 1, status: 'open', limit, startedAt: Date.now() };
  await kvSet('current', round);
  return round;
}

async function patchRound(fields) {
  const cur = await getRound();
  if (cur) await kvSet('current', { ...cur, ...fields });
}
export const setLimit = (limit) => patchRound({ limit });
export const closeRound = () => patchRound({ status: 'closed', closedAt: Date.now() });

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
