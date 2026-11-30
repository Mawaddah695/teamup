// Real-time Friction Log: every struggle event is written here automatically.
const KEY = 'teamup_friction_log';
const listeners = new Set();
let entries = [];

try {
  entries = JSON.parse(localStorage.getItem(KEY)) || [];
} catch {
  entries = [];
}

export function logFriction(type, details = {}) {
  const entry = { time: new Date().toISOString(), type, ...details };
  entries = [...entries, entry];
  try {
    localStorage.setItem(KEY, JSON.stringify(entries));
  } catch {
    /* storage may be unavailable, the log still works in memory */
  }
  console.log('[Friction]', entry);
  listeners.forEach((fn) => fn(entries));
  return entry;
}

export function getFrictionLog() {
  return entries;
}

export function subscribeFriction(fn) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function clearFrictionLog() {
  entries = [];
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  listeners.forEach((fn) => fn(entries));
}
