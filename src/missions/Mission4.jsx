import { useMemo, useState } from 'react';
import Challenge from '../components/Challenge.jsx';
import Terminal from '../components/Terminal.jsx';
import SequencePuzzle from '../puzzles/SequencePuzzle.jsx';
import MatchPuzzle from '../puzzles/MatchPuzzle.jsx';
import { Field, lockedFor, isDone } from './common.jsx';
import { MISSIONS } from '../lib/missions.js';
import { checkVersion, checkRollbackReason, checkDecisionReason, norm } from '../lib/validate.js';
import { audio } from '../lib/audio.js';

const M = MISSIONS[3];

const HISTORY = [
  { t: 'cmd', s: 'deployctl history campusai' },
  { t: 'head', s: 'DEPLOYMENT HISTORY' },
  { t: 'out', s: 'Version 2.2   Status: SUCCESS   Errors: 1.2%' },
  { t: 'out', s: 'Version 2.3   Status: SUCCESS   Errors: 0.8%' },
  { t: 'err', s: 'Version 2.4   Status: FAILED    Errors: 38%' },
  { t: 'warn', s: 'Current Version: 2.4' },
];
const ROLLBACK = [
  { t: 'cmd', s: 'deployctl rollback campusai --to 2.3' },
  { t: 'dim', s: 'draining v2.4 pods… switching traffic… health checks passing' },
  { t: 'ok', s: 'Rollback complete. Current Version: 2.3   Errors: 0.8%' },
  { t: 'cmd', s: 'git checkout -b fix/v2.4-regression' },
  { t: 'ok', s: "Switched to a new branch 'fix/v2.4-regression'" },
];

const PIPE = [
  { id: 'commit', text: 'Commit code.' },
  { id: 'build', text: 'Build application.' },
  { id: 'test', text: 'Run automated tests.' },
  { id: 'deploy', text: 'Deploy application.' },
  { id: 'monitor', text: 'Monitor deployment.' },
];

const TOOLS = [
  { id: 'git', tool: 'Git/GitHub', desc: 'Code management and version tracking.' },
  { id: 'cicd', tool: 'CI/CD', desc: 'Automated integration, testing and deployment pipeline.' },
  { id: 'rollback', tool: 'Rollback', desc: 'Returning to a previous stable release.' },
];

const ACTIONS = [
  { id: 'hotfix', t: 'Patch v2.4 directly on the production servers while students use it.',
    why: 'Editing live servers by hand is untested and untracked. It can make the outage worse and leaves no clean record of what changed.' },
  { id: 'scale', t: 'Keep v2.4 live and add more servers to absorb the errors.',
    why: 'More servers running broken code means more broken answers. Scaling fixes capacity, not bugs.' },
  { id: 'rollback', t: 'Roll back to v2.3 now; investigate v2.4 separately; redeploy a fix only after it passes testing.' },
  { id: 'ship', t: 'Ship v2.5 immediately with a quick untested fix.',
    why: 'An untested release is how v2.4 broke in the first place. Rushing another one repeats the incident.' },
];

function Analyse({ api }) {
  const [ver, setVer] = useState('');
  const [why, setWhy] = useState('');
  const submit = () => {
    if (!ver.trim() || !why.trim()) { api.note('Fill in both the version and the reason.'); return; }
    const okV = checkVersion(ver);
    if (!okV) {
      const t = norm(ver);
      if (/2[.,]2/.test(t)) api.wrong('2.2 worked, but it is not the most recent good release, and it has a higher error rate than another option.');
      else if (/2[.,]4/.test(t)) api.wrong('2.4 is the broken release that is live right now.');
      else api.wrong('That version does not appear in the deployment history.');
      return;
    }
    if (!checkRollbackReason(why)) { api.wrong('Right version. Now justify it: what does the history tell you about that release?'); return; }
    api.solve();
  };
  return (
    <>
      <p className="q">Which version should be restored, and why?</p>
      <div className="fields fields--2">
        <Field id="m4-ver" label="Version to restore" value={ver} onChange={setVer} placeholder="e.g. 1.0" mono />
        <Field id="m4-why" label="Reason" value={why} onChange={setWhy} placeholder="Because it…" onEnter={submit} />
      </div>
      <button className="btn btn--primary" onClick={submit} disabled={api.solving}>Submit analysis</button>
    </>
  );
}

function Decide({ api }) {
  const [pick, setPick] = useState(null);
  const [why, setWhy] = useState('');
  const submit = () => {
    if (!pick) { api.note('Select an action first.'); return; }
    const a = ACTIONS.find((x) => x.id === pick);
    if (a.why) { api.wrong(a.why); return; }
    if (!checkDecisionReason(why)) { api.note('Good call. Now explain why in a sentence: what makes it the safest move?'); return; }
    api.solve();
  };
  return (
    <>
      <div className="callout"><b>Version 2.3 is stable. Version 2.4 is causing a 38% error rate.</b> Select the safest immediate action and explain why.</div>
      <div className="choices" role="radiogroup" aria-label="Immediate action">
        {ACTIONS.map((a, i) => (
          <button key={a.id} role="radio" aria-checked={pick === a.id} className={`choice${pick === a.id ? ' is-on' : ''}`}
            onClick={() => { audio.play('click'); setPick(a.id); }}>
            <span className="choice__k">{String.fromCharCode(65 + i)}</span>
            <span>{a.t}</span>
          </button>
        ))}
      </div>
      <div className="fields">
        <Field id="m4-decide" label="Why is this the safest action?" value={why} onChange={setWhy} multiline placeholder="Explain your reasoning…" />
      </div>
      <button className="btn btn--danger" onClick={submit} disabled={api.solving}>Execute decision</button>
    </>
  );
}

export default function Mission4({ state, dispatch }) {
  const c = M.challenges;
  const props = (i) => ({ c: c[i], state, dispatch, locked: lockedFor(state, M, i) });
  const rolled = isDone(state, '4d');
  const lines = useMemo(() => (rolled ? [...HISTORY, ...ROLLBACK] : HISTORY), [rolled]);
  return (
    <>
      <Terminal title="release@campusai: ~/deploy" lines={lines} animate={!isDone(state, '4a')} />
      <Challenge {...props(0)} summary={<span>Restore v2.3, the latest known stable version</span>}
        explain="v2.3 succeeded with the lowest error rate (0.8%) and is the most recent release that worked. 2.2 also worked, but restoring it would throw away good changes.">
        {(api) => <Analyse api={api} />}
      </Challenge>
      <Challenge {...props(1)} summary={<span>Commit → build → test → deploy → monitor</span>}
        explain="CI/CD automates the stages of software integration, testing and delivery or deployment. Tests act as a gate: if they had run, v2.4 would never have reached students.">
        {(api) => (
          <>
            <p className="q">Repair the CI/CD pipeline. Arrange the stages in the correct sequence.</p>
            <SequencePuzzle scope="m4pipe" items={PIPE} correct={['commit', 'build', 'test', 'deploy', 'monitor']} api={api} checkLabel="Run pipeline" seed={8}
              diagnose={(s) => (s.indexOf('deploy') < s.indexOf('test')
                ? 'You deployed before testing. That is exactly how v2.4 reached students.'
                : s.indexOf('monitor') < s.indexOf('deploy') ? 'You cannot monitor a deployment that has not happened yet.' : null)} />
          </>
        )}
      </Challenge>
      <Challenge {...props(2)} summary={<span>Git/GitHub · CI/CD · Rollback matched</span>}
        explain="Git shows exactly what changed between 2.3 and 2.4, CI/CD stops the next bad build, and rollback is the emergency exit when one slips through.">
        {(api) => (
          <>
            <p className="q">Identify the tools. Match each one to what it does.</p>
            <MatchPuzzle scope="m4match" pairs={TOOLS} api={api} seed={4} targetLabel="Drop here" />
          </>
        )}
      </Challenge>
      <Challenge {...props(3)} summary={<span>Rolled back to v2.3 · fix branch opened</span>}
        explain="Roll back first to stop the damage, investigate 2.4 separately, and release a corrected version only after it passes the pipeline’s tests.">
        {(api) => <Decide api={api} />}
      </Challenge>
      {rolled && <p className="status-ok">{M.resolved}</p>}
    </>
  );
}
