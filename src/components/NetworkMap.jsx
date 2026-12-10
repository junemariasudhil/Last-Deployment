import { useId } from 'react';

// CampusAI service topology. Nodes before `lit` glow green; the rest show as
// failing (red) or degraded (amber). Used on the title, the control-room rail
// and the final deployment, where nodes light up one after another.

export const NODES = [
  { id: 'api', x: 200, y: 34, l: 'api-gateway' },
  { id: 'lb', x: 306, y: 62, l: 'load-balancer' },
  { id: 'p1', x: 352, y: 134, l: 'chatbot-01' },
  { id: 'p2', x: 300, y: 208, l: 'chatbot-02' },
  { id: 'p3', x: 200, y: 236, l: 'chatbot-03' },
  { id: 'p4', x: 100, y: 208, l: 'chatbot-04' },
  { id: 'llm', x: 48, y: 134, l: 'llm-inference' },
  { id: 'kb', x: 94, y: 62, l: 'knowledge-db' },
  { id: 'mon', x: 30, y: 26, l: 'grafana' },
  { id: 'ci', x: 370, y: 26, l: 'ci-cd' },
  { id: 'k8s', x: 372, y: 240, l: 'k8s-control' },
  { id: 'aws', x: 28, y: 240, l: 'cloud-region' },
];

const LINKS = [
  ['api', 'lb'], ['lb', 'p1'], ['p1', 'p2'], ['p2', 'p3'], ['p3', 'p4'], ['p4', 'llm'], ['llm', 'kb'], ['kb', 'api'],
  ['mon', 'kb'], ['ci', 'lb'], ['k8s', 'p2'], ['aws', 'p4'],
];

const byId = Object.fromEntries(NODES.map((n, i) => [n.id, { ...n, i }]));

export default function NetworkMap({ lit = 0, labels = true, className = '', pulseCore = true }) {
  const st = (i) => (i < lit ? 'ok' : i % 3 === 1 ? 'warn' : 'bad');
  const allOk = lit >= NODES.length;
  const gid = `nm${useId().replace(/:/g, '')}`;
  return (
    <svg className={`netmap ${className}`} viewBox="-34 -4 468 280" role="img"
      aria-label={allOk ? 'All CampusAI services online' : `${lit} of ${NODES.length} CampusAI services online`}>
      <defs>
        <radialGradient id={gid} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor={allOk ? '#7dffc4' : '#ff8a95'} />
          <stop offset="100%" stopColor={allOk ? '#147a4d' : '#7a1220'} />
        </radialGradient>
      </defs>
      {NODES.slice(0, 8).map((n, i) => (
        <line key={`c${n.id}`} x1="200" y1="135" x2={n.x} y2={n.y} className={`edge edge--${st(i)} edge--core`} />
      ))}
      {LINKS.map(([a, b]) => {
        const A = byId[a];
        const B = byId[b];
        const s = st(Math.max(A.i, B.i));
        return <line key={a + b} x1={A.x} y1={A.y} x2={B.x} y2={B.y} className={`edge edge--${s}`} />;
      })}
      <g className={`core ${allOk ? 'core--ok' : ''} ${pulseCore ? 'core--pulse' : ''}`}>
        <circle cx="200" cy="135" r="34" className="core__halo" />
        <circle cx="200" cy="135" r="24" fill={`url(#${gid})`} />
        <circle cx="200" cy="135" r="24" className="core__ring" />
        <text x="200" y="139" textAnchor="middle" className="core__txt">CampusAI</text>
      </g>
      {NODES.map((n, i) => (
        <g key={n.id} className={`node node--${st(i)}`} style={{ '--d': `${(i % 5) * 0.37}s` }}>
          <circle cx={n.x} cy={n.y} r="13" className="node__halo" />
          <rect x={n.x - 8} y={n.y - 8} width="16" height="16" rx="3" className="node__box" />
          <circle cx={n.x} cy={n.y} r="2.6" className="node__led" />
          {labels && (
            <text x={n.x} y={n.y + (n.y > 200 ? 24 : -15)} textAnchor="middle" className="node__lbl">{n.l}</text>
          )}
        </g>
      ))}
    </svg>
  );
}
