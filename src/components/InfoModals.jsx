import Modal from './Modal.jsx';
import { MISSIONS, HINT_PENALTY, WRONG_PENALTY, WRONG_PENALTY_CAP, OVERTIME_PENALTY } from '../lib/missions.js';

export function BriefingModal({ onClose }) {
  return (
    <Modal title="Mission briefing" onClose={onClose} wide>
      <dl className="dossier">
        <div><dt>Role</dt><dd>Emergency LLMOps engineer, temporary root access</dd></div>
        <div><dt>System</dt><dd>CampusAI, the college assistant for exam timetables, attendance, announcements, academic queries and deadlines</dd></div>
        <div><dt>Status</dt><dd className="t-err">Critical. Traffic overload, crashing containers, wrong answers, failed release</dd></div>
        <div><dt>Window</dt><dd>20 minutes before the morning exam rush</dd></div>
      </dl>
      <p>CampusAI supports thousands of students. A chain of technical failures has brought the application to the brink of complete shutdown. The engineering team is unavailable. Restore it, one incident at a time.</p>
      <ol className="mlist">
        {MISSIONS.map((m) => (
          <li key={m.no}><span className="mlist__no">{m.no}</span><span><b>{m.title}</b><small>{m.alert}</small></span></li>
        ))}
      </ol>
      <p className="muted">Each of the first four incidents ends with a completion code. Remember them: the final launch needs all four.</p>
      <button className="btn btn--primary btn--block" onClick={onClose}>Understood</button>
    </Modal>
  );
}

export function HowToModal({ onClose }) {
  return (
    <Modal title="How to play" onClose={onClose} wide>
      <ul className="howto">
        <li><b>Solve the challenges in order.</b> Each mission has 3–4 challenges; the next unlocks when the current one is resolved, and the next mission unlocks when all are done.</li>
        <li><b>Type, calculate, drag and decide.</b> Text answers ignore capitals and extra spaces, and accept sensible wording. Numbers work with or without commas.</li>
        <li><b>Drag or tap.</b> Drag cards by their grip on any device, or tap a card and then tap where it should go. Arrow buttons reorder placed cards.</li>
        <li><b>Score out of 1,000.</b> Each mission is worth 200. A wrong attempt costs {WRONG_PENALTY} points (only the first {WRONG_PENALTY_CAP} count), a hint costs {HINT_PENALTY}.</li>
        <li><b>20-minute countdown.</b> If it hits zero you keep going in emergency overtime with a one-off {OVERTIME_PENALTY}-point penalty. Nothing is lost.</li>
        <li><b>Pause any time</b> from the control bar. Progress saves automatically on this device, so a refresh will not lose it.</li>
        <li><b>Sound.</b> Effects and ambient music are optional; use the speaker and note buttons.</li>
      </ul>
      <button className="btn btn--primary btn--block" onClick={onClose}>Got it</button>
    </Modal>
  );
}
