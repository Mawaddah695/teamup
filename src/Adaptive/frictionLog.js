import { supabase } from '../lib/supabase'

// Real-time Friction Log: every struggle event is written here automatically.
const KEY = 'teamup_friction_log';
const listeners = new Set();
let entries = [];
let authenticatedUserId = null;
let authStateRevision = 0;

supabase.auth.getSession().then(({ data }) => {
  // Do not let a slow initial session read overwrite a newer sign-in/sign-out event.
  if (authStateRevision === 0) authenticatedUserId = data?.session?.user?.id ?? null
}).catch(() => {
  if (authStateRevision === 0) authenticatedUserId = null
})
supabase.auth.onAuthStateChange((_event, session) => {
  authStateRevision += 1
  authenticatedUserId = session?.user?.id ?? null
})

try {
  const storedEntries = JSON.parse(localStorage.getItem(KEY))
  entries = Array.isArray(storedEntries) ? storedEntries : []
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
  if (authenticatedUserId) {
    // friction_logs is expected to allow authenticated inserts for auth.uid() = user_id.
    // Keep the existing local log even when the network or RLS policy rejects this write.
    const row = {
      user_id: authenticatedUserId,
      task_name: typeof details.screen === 'string' ? details.screen : 'unknown',
      event_type: type,
    }
    if (Number.isFinite(details.dwellMs)) row.hesitation_ms = Math.round(details.dwellMs)
    if (Number.isFinite(details.count)) row.error_count = details.count
    else if (Number.isFinite(details.totalErrors)) row.error_count = details.totalErrors

    void supabase.from('friction_logs').insert(row).then(({ error }) => {
      if (error) console.warn('Friction event was kept locally but not saved remotely.')
    }).catch(() => {})
  }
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
