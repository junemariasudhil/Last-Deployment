import { useMemo, useState } from 'react';
import Challenge from '../components/Challenge.jsx';
import Terminal from '../components/Terminal.jsx';
import SequencePuzzle from '../puzzles/SequencePuzzle.jsx';
import MatchPuzzle from '../puzzles/MatchPuzzle.jsx';
import { Field, lockedFor, isDone } from './common.jsx';
import { MISSIONS } from '../lib/missions.js';
import { checkContainerCause, norm } from '../lib/validate.js';

const M = MISSIONS[1];

const BASE = [
  { t: 'cmd', s: 'kubectl get pods' },
  { t: 'head', s: 'NAME          READY   STATUS             RESTARTS' },
  { t: 'out', s: 'chatbot-01    1/1     Running            0' },
  { t: 'out', s: 'chatbot-02    1/1     Running            0' },
  { t: 'err', s: 'chatbot-03    0/1     CrashLoopBackOff   14' },
  { t: 'out', s: 'chatbot-04    1/1     Running            0' },
  { t: 'cmd', s: 'kubectl logs chatbot-03' },
  { t: 'dim', s: '[boot] campusai-chatbot v2.3 starting…' },
  { t: 'dim', s: '[boot] loading retrieval index… ok' },
  { t: 'err', s: 'ERROR: Required environment variable MODEL_API_KEY is missing.' },
  { t: 'err', s: 'Application startup failed.' },
];
const FIXED = [
  { t: 'cmd', s: 'kubectl set env deployment/chatbot --from=secret/model-credentials' },
  { t: 'ok', s: 'deployment.apps/chatbot env updated (MODEL_API_KEY from secret)' },
  { t: 'cmd', s: 'kubectl rollout restart deployment/chatbot' },
  { t: 'ok', s: 'deployment.apps/chatbot restarted' },
  { t: 'cmd', s: 'kubectl get pods' },
  { t: 'head', s: 'NAME          READY   STATUS             RESTARTS' },
  { t: 'ok', s: 'chatbot-01    1/1     Running            0' },
  { t: 'ok', s: 'chatbot-02    1/1     Running            0' },
  { t: 'ok', s: 'chatbot-03    1/1     Running            0' },
  { t: 'ok', s: 'chatbot-04    1/1     Running            0' },
];

const STEPS = [
  { id: 'logs', text: 'Inspect application logs.' },
  { id: 'config', text: 'Correct the missing environment configuration securely.' },
  { id: 'redeploy', text: 'Redeploy or restart the affected workload.' },
  { id: 'verify', text: 'Verify that the application is running.' },
  { id: 'decoy', text: 'Restart the container repeatedly without fixing the configuration.' },
];

const TOOLS = [
  { id: 'docker', tool: 'Docker', desc: 'Packages applications and dependencies into containers.' },
  { id: 'k8s', tool: 'Kubernetes', desc: 'Manages containers and helps automate scaling and recovery.' },
  { id: 'python', tool: 'Python', desc: 'Used to build application logic.' },
  { id: 'github', tool: 'GitHub', desc: 'Stores code and tracks changes.' },
];

function Diagnose({ api }) {
  const [v, setV] = useState('');
  const submit = () => {
    if (norm(v).length < 3) { api.note('Describe the cause in a few words.'); return; }
    if (checkContainerCause(v)) { api.solve(); return; }
    const t = norm(v);
    if (/restart|crash ?loop|backoff|reboot/.test(t)) api.wrong('CrashLoopBackOff is the symptom, not the cause. What does the log say happened at startup?');
    else if (/memory|oom|cpu|disk|network|traffic|load/.test(t)) api.wrong('Resources look fine on the other pods. Read the ERROR line in the log again.');
    else api.wrong('Not quite. The log names a specific thing the app needs at startup and could not find.');
  };
  return (
    <>
      <p className="q">What is the most likely cause of the container failure?</p>
      <div className="fields">
        <Field id="m2-cause" label="Root cause" value={v} onChange={setV} multiline placeholder="Describe what the evidence shows…" />
      </div>
      <button className="btn btn--primary" onClick={submit} disabled={api.solving}>Submit diagnosis</button>
    </>
  );
}

export default function Mission2({ state, dispatch }) {
  const c = M.challenges;
  const props = (i) => ({ c: c[i], state, dispatch, locked: lockedFor(state, M, i) });
  const fixed = isDone(state, '2b');
  const lines = useMemo(() => (fixed ? [...BASE, ...FIXED] : BASE), [fixed]);
  return (
    <>
      <Terminal title="ops@campusai: ~/k8s" lines={lines} animate={!isDone(state, '2a')} />
      <Challenge {...props(0)} summary={<span>Missing MODEL_API_KEY environment variable</span>}
        explain="The container starts, looks for MODEL_API_KEY, cannot find it and exits. Kubernetes restarts it, it fails again, and the back-off grows: CrashLoopBackOff.">
        {(api) => <Diagnose api={api} />}
      </Challenge>
      <Challenge {...props(1)} summary={<span>Logs → configure secret → redeploy → verify</span>}
        explain="Keys belong in a secret store or Kubernetes Secret, never in code. After the fix, a fresh rollout picks up the configuration and you confirm every pod is Running.">
        {(api) => (
          <>
            <p className="q">Arrange the recovery procedure in the correct order. One card is a trap.</p>
            <SequencePuzzle scope="m2seq" items={STEPS} correct={['logs', 'config', 'redeploy', 'verify']} api={api}
              decoys={{ decoy: 'Rejected: restarting alone cannot fix a missing configuration variable. The container will crash the same way every time until MODEL_API_KEY is supplied.' }}
              checkLabel="Execute procedure" seed={3} />
          </>
        )}
      </Challenge>
      <Challenge {...props(2)} summary={<span>Docker · Kubernetes · Python · GitHub matched</span>}
        explain="Python builds the app, GitHub stores its code, Docker packages it into a container and Kubernetes runs those containers, restarting and scaling them automatically.">
        {(api) => (
          <>
            <p className="q">Match each tool to the job it does in CampusAI’s stack.</p>
            <MatchPuzzle scope="m2match" pairs={TOOLS} api={api} seed={9} />
          </>
        )}
      </Challenge>
      {isDone(state, '2c') && <p className="status-ok">{M.resolved}</p>}
    </>
  );
}
