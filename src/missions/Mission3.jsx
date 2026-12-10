import { useState } from 'react';
import Challenge from '../components/Challenge.jsx';
import SequencePuzzle from '../puzzles/SequencePuzzle.jsx';
import Icon from '../components/Icons.jsx';
import { Field, Alert, Bubble, lockedFor, isDone } from './common.jsx';
import { MISSIONS } from '../lib/missions.js';
import { checkExamDate, checkSourceName, checkNoHallucination, norm } from '../lib/validate.js';
import { audio } from '../lib/audio.js';

const M = MISSIONS[2];

const DOCS = [
  { id: 'd1', no: '01', name: 'Official Exam Timetable', date: '10 December', kind: 'Examination cell · official', info: 'BTech Semester Examination: 19 December.' },
  { id: 'd2', no: '02', name: 'Old FAQ', date: '2 November', kind: 'Help centre · archived', info: 'BTech Semester Examination: 17 December.' },
  { id: 'd3', no: '03', name: 'Student Discussion', date: '9 December', kind: 'Forum thread · unverified', info: 'A student claims the examination might be on 21 December.' },
];
const WRONG_DOC = {
  d2: 'The FAQ is outdated: it was published on 2 November and has been superseded by a newer official document. This is exactly the source the chatbot copied its wrong answer from.',
  d3: 'A student’s guess in a discussion thread is unverified. It is recent, but recency does not make a rumour authoritative.',
};

const RAG = [
  { id: 'q', text: 'Receive user question.' },
  { id: 'r', text: 'Retrieve relevant documents.' },
  { id: 's', text: 'Supply retrieved information to the LLM.' },
  { id: 'g', text: 'Generate a grounded response.' },
  { id: 'e', text: 'Evaluate the answer.' },
];

function Evidence({ api, solved }) {
  const [open, setOpen] = useState(null);
  const pick = (d) => {
    if (d.id === 'd1') api.solve();
    else api.wrong(WRONG_DOC[d.id]);
  };
  return (
    <>
      <p className="q">Three documents mention the exam date. Inspect them. Which source should the AI application prioritise?</p>
      <div className="docs">
        {DOCS.map((d) => (
          <article key={d.id} className={`doc${open === d.id ? ' is-open' : ''}${solved === d.id ? ' is-picked' : ''}`}>
            <button className="doc__head" onClick={() => { audio.play('click'); setOpen(open === d.id ? null : d.id); }} aria-expanded={open === d.id}>
              <span className="doc__no">Document {d.no}</span>
              <span className="doc__name">{d.name}</span>
              <span className="doc__meta">Published {d.date}</span>
            </button>
            {open === d.id && (
              <div className="doc__body">
                <p className="doc__kind">{d.kind}</p>
                <p className="doc__info">{d.info}</p>
                <button className="btn btn--sm btn--primary" onClick={() => pick(d)} disabled={api.solving}>Prioritise this source</button>
              </div>
            )}
          </article>
        ))}
      </div>
      {!open && <p className="muted small">Tap a document to open it.</p>}
    </>
  );
}

function Construct({ api }) {
  const [date, setDate] = useState('');
  const [src, setSrc] = useState('');
  const submit = () => {
    if (!date.trim() || !src.trim()) { api.note('Fill both blanks.'); return; }
    const a = checkExamDate(date);
    const b = checkSourceName(src);
    if (a && b) { api.solve(); return; }
    if (!a && /17/.test(date)) api.wrong('17 December is the hallucinated date from the outdated FAQ.');
    else if (!a && /21/.test(date)) api.wrong('21 December is an unverified rumour from the discussion thread.');
    else if (!a) api.wrong('The date does not match the authoritative source.');
    else api.wrong('Date correct. Now cite the authoritative document by name.');
  };
  return (
    <>
      <p className="q">Write CampusAI’s corrected, grounded reply.</p>
      <div className="sentence">
        <span>“The semester examination is scheduled for</span>
        <input id="m3-date" className="inp inp--inline" value={date} onChange={(e) => setDate(e.target.value)} placeholder="date" aria-label="Exam date" autoComplete="off" />
        <span>according to the</span>
        <input id="m3-src" className="inp inp--inline inp--wide" value={src} onChange={(e) => setSrc(e.target.value)} placeholder="source" aria-label="Source document" autoComplete="off"
          onKeyDown={(e) => e.key === 'Enter' && submit()} />
        <span>.”</span>
      </div>
      <button className="btn btn--primary" onClick={submit} disabled={api.solving}>Publish response</button>
    </>
  );
}

function NoGuess({ api }) {
  const [v, setV] = useState('');
  const submit = () => {
    if (norm(v).length < 4) { api.note('Describe what CampusAI should do.'); return; }
    if (checkNoHallucination(v)) { api.solve(); return; }
    const t = norm(v);
    if (/guess|estimate|assume|make up|invent|generate|probably|alphabet|roll ?number|random/.test(t)) api.wrong('That is a hallucination waiting to happen. Students would act on an invented seating plan.');
    else api.wrong('Check the three documents again: do any of them contain Room 204’s seating plan? What should an honest assistant say then?');
  };
  return (
    <>
      <Bubble who="user">What is the exact seating arrangement for Room 204?</Bubble>
      <p className="q">None of the supplied documents contains this information. What should CampusAI do?</p>
      <div className="fields">
        <Field id="m3-noguess" label="CampusAI’s behaviour" value={v} onChange={setV} multiline placeholder="CampusAI should…" />
      </div>
      <button className="btn btn--primary" onClick={submit} disabled={api.solving}>Update guardrail</button>
    </>
  );
}

export default function Mission3({ state, dispatch }) {
  const c = M.challenges;
  const props = (i) => ({ c: c[i], state, dispatch, locked: lockedFor(state, M, i) });
  const fixed = isDone(state, '3b');
  return (
    <>
      <div className="panel">
        <div className="panel__head"><span>Live chat sample · flagged by 212 students</span></div>
        <div className="chat">
          <Bubble who="user">When is my BTech semester exam?</Bubble>
          {fixed ? (
            <Bubble tone="ok">The semester examination is scheduled for 19 December according to the Official Exam Timetable.</Bubble>
          ) : (
            <Bubble tone="err">Your examination is scheduled for 17 December.</Bubble>
          )}
          {isDone(state, '3c') && (
            <>
              <Bubble who="user">What is the exact seating arrangement for Room 204?</Bubble>
              <Bubble tone="ok">I couldn’t find the seating arrangement for Room 204 in the official documents, so I can’t verify it. Please check the examination cell notice board.</Bubble>
            </>
          )}
        </div>
      </div>
      <div className="concept">
        <Icon name="info" size={18} />
        <p><b>AI hallucination:</b> when an AI model generates information that sounds convincing but is incorrect or unsupported.</p>
      </div>
      <Challenge {...props(0)} summary={<span>Prioritised Document 01: Official Exam Timetable</span>}
        explain="Use the latest authoritative information, not outdated or unverified sources. The official timetable is both the newest official document and the one with authority.">
        {(api) => <Evidence api={api} />}
      </Challenge>
      <Challenge {...props(1)} summary={<span>“19 December, according to the Official Exam Timetable.”</span>}
        explain="A grounded answer states the fact and cites where it came from, so a student can verify it.">
        {(api) => <Construct api={api} />}
      </Challenge>
      <Challenge {...props(2)} summary={<span>Unknown → say it cannot be verified, never invent</span>}
        explain="When retrieval finds nothing, the right answer is to say so and point to an official channel. Making up a plausible answer is how hallucinations reach students.">
        {(api) => <NoGuess api={api} />}
      </Challenge>
      <Challenge {...props(3)} summary={<span>Question → retrieve → supply → generate → evaluate</span>}
        explain="This is a simplified Retrieval-Augmented Generation workflow. RAG allows an AI application to retrieve relevant external information before generating its response, and evaluation catches answers that are still wrong.">
        {(api) => (
          <>
            <p className="q">Rebuild the retrieval pipeline. Put the stages in the order a request flows through them.</p>
            <SequencePuzzle scope="m3rag" items={RAG} correct={['q', 'r', 's', 'g', 'e']} api={api} checkLabel="Deploy pipeline" seed={21}
              diagnose={(s) => (s.indexOf('g') < s.indexOf('r') ? 'The model generated an answer before any documents were retrieved. That is exactly how the 17 December hallucination happened.' : null)} />
          </>
        )}
      </Challenge>
      {isDone(state, '3d') && <p className="status-ok">{M.resolved}</p>}
    </>
  );
}
