import Icon from '../components/Icons.jsx';
import { getRec } from '../lib/store.js';

export function Field({ id, label, value, onChange, placeholder, multiline, mono, inputMode, onEnter, state, suffix }) {
  const props = {
    id, value, placeholder, inputMode,
    onChange: (e) => onChange(e.target.value),
    autoComplete: 'off', autoCapitalize: 'off', spellCheck: false,
    className: `inp${mono ? ' inp--mono' : ''}${state ? ` inp--${state}` : ''}`,
  };
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <span className="field__wrap">
        {multiline ? (
          <textarea rows={3} {...props} />
        ) : (
          <input {...props} onKeyDown={(e) => { if (e.key === 'Enter' && onEnter) { e.preventDefault(); onEnter(); } }} />
        )}
        {suffix && <span className="field__suffix">{suffix}</span>}
      </span>
    </label>
  );
}

export function Alert({ tone = 'err', children, icon = 'alert' }) {
  return (
    <div className={`alertbar alertbar--${tone}`} role="status">
      <Icon name={icon} size={18} />
      <span>{children}</span>
    </div>
  );
}

export function Bubble({ who = 'bot', tone, children, label }) {
  return (
    <div className={`bubble bubble--${who}${tone ? ` bubble--${tone}` : ''}`}>
      <span className="bubble__who">{label || (who === 'bot' ? 'CampusAI' : 'Student')}</span>
      <p>{children}</p>
    </div>
  );
}

// Each challenge unlocks once the one before it in the mission is resolved.
export const lockedFor = (state, mission, i) => i > 0 && !getRec(state, mission.challenges[i - 1].id).done;
export const isDone = (state, id) => getRec(state, id).done;
