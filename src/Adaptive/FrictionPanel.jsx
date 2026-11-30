import { useEffect, useState } from 'react';
import { getFrictionLog, subscribeFriction, clearFrictionLog } from './frictionLog';
import { DEMO_MODE } from './config';

// Live view of the Friction Log. Visible only in demo mode: open the app with /?demo=1
export default function FrictionPanel() {
  const [entries, setEntries] = useState(getFrictionLog());
  const [open, setOpen] = useState(true);

  useEffect(() => subscribeFriction(setEntries), []);

  if (!DEMO_MODE) return null;

  const recent = entries.slice(-8).reverse();
  return (
    <aside className="friction-panel" aria-label="Friction log (demo)">
      <div className="friction-head">
        <strong>Friction log ({entries.length})</strong>
        <span>
          <button type="button" onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Show'}</button>
          <button type="button" onClick={clearFrictionLog}>Clear</button>
        </span>
      </div>
      {open && (
        <ul>
          {recent.map((e, i) => (
            <li key={`${e.time}-${i}`}>
              <b>{e.type}</b> {e.screen} {e.field || e.change || ''}
              {e.dwellMs ? ` ${Math.round(e.dwellMs / 1000)}s` : ''}
            </li>
          ))}
          {!recent.length && <li>No events yet.</li>}
        </ul>
      )}
    </aside>
  );
}
