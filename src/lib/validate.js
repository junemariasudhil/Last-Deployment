// Local, deterministic answer checking. No external AI is used to grade.
// Text answers: case-insensitive, whitespace-trimmed, tolerant of equivalent phrasing.
// Numbers: accept "1400", "1,400", "1 400", "1.4k", "1400 requests per minute".

export const norm = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();

const WORDS = {
  zero: 0, none: 0, one: 1, a: 1, an: 1, single: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
};

export function parseNumber(input) {
  let t = norm(input);
  if (!t) return NaN;
  // thousands separators: commas, spaces or apostrophes between digit groups
  t = t.replace(/(\d)[,' ](?=\d{3}(\D|$))/g, '$1');
  const k = t.match(/(-?\d+(?:\.\d+)?)\s*k\b/);
  if (k) return Math.round(parseFloat(k[1]) * 1000);
  const m = t.match(/-?\d+(?:\.\d+)?/);
  if (m) return parseFloat(m[0]);
  const w = t.split(/[^a-z]+/).find((x) => x in WORDS && x !== 'a' && x !== 'an');
  if (w) return WORDS[w];
  if (/^(a|an|one) (more|additional|extra|new)?\s*server/.test(t)) return 1;
  return NaN;
}

export const isNumber = (input, expected) => parseNumber(input) === expected;

// ── Mission 1 ───────────────────────────────────────────────
export const checkOverloadedServer = (s) =>
  /^(the )?(server|srv|node|host)?[ \-_]*a\.?( server)?$/.test(norm(s));

// ── Mission 2 ───────────────────────────────────────────────
export function checkContainerCause(s) {
  const t = norm(s);
  if (t.length < 3) return false;
  const key = /model[ _-]?api[ _-]?key|api[ _-]?key|\bapi key\b|\bkey\b|secret|credential/.test(t);
  const env = /env(ironment)?[ _-]?(var|variable)|\benv\b|config(uration)?|setting/.test(t);
  // "restart it" / "out of memory" alone is not a diagnosis
  return key || env;
}

// ── Mission 3 ───────────────────────────────────────────────
export function checkExamDate(s) {
  const t = norm(s).replace(/(\d+)(st|nd|rd|th)\b/g, '$1');
  if (/\b(17|21)\b/.test(t)) return false;
  return /\b19\b/.test(t) && /(dec|december|\/12\b|-12\b|\.12\b|\b12\/)/.test(t);
}

export function checkSourceName(s) {
  const t = norm(s);
  if (/faq|discussion|student|forum|rumou?r/.test(t)) return false;
  return /official|timetable|time table|exam schedule|document 0?1|doc(ument)? ?#?0?1\b/.test(t);
}

export function checkNoHallucination(s) {
  const t = norm(s);
  if (t.length < 4) return false;
  const honest =
    /unavailable|not available|isn'?t available|unverif|can'?t (be )?verif|cannot (be )?verif|not (be )?verif|(don'?t|doesn'?t|do not|does not) (know|have)|not (in|found|provided|present|contained|included|listed|part)|no (information|info|data|record|source|document|answer)|(isn'?t|is not|not) (in|known|sure)|insufficient|lack|admit|decline|refuse|redirect|refer|contact|check with|ask (the )?(exam|admin|office|faculty|staff|college|department)|not invent|not make|without (guess|invent)|no guess|not guess|never guess|honest|i don'?t know|cannot answer|can'?t answer|unable/.test(
      t,
    );
  return honest;
}

// ── Mission 4 ───────────────────────────────────────────────
export function checkVersion(s) {
  const t = norm(s).replace(/^(version|ver|v)\s*\.?\s*/, '');
  return /^2[.,]3(\.0)?$/.test(t);
}

export function checkRollbackReason(s) {
  const t = norm(s);
  if (t.length < 4) return false;
  return /stable|stability|working|worked|reliab|last (known )?good|known.good|success|lowest error|low(er)? error|0\.8|fewest error|healthy|previous good|no (major )?errors|tested|proven/.test(t);
}

export function checkDecisionReason(s) {
  const t = norm(s);
  if (t.length < 8) return false;
  return /stable|error|38|student|user|test|investigat|safe|working|risk|impact|downtime|outage|damage|quick|fast|restore|known.good|fix/.test(t);
}

// ── Mission 5 ───────────────────────────────────────────────
export const checkYes = (s) => /^(yes|y|yeah|yep|ready|go|true|deploy|approved?|affirmative)\b/.test(norm(s));

export const checkCode = (s, code) => norm(s).replace(/[^a-z]/g, '') === code.toLowerCase();

// Deterministic shuffle that never returns the solved order.
export function shuffled(arr, seed = 7) {
  const a = arr.slice();
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let tries = 0; tries < 10; tries++) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    if (a.some((x, i) => x !== arr[i])) return a;
  }
  return a.reverse();
}
