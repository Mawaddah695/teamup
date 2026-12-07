import { useState, useRef, useCallback, useEffect } from 'react';
import { logFriction } from './frictionLog';
import { THRESHOLDS } from './config';

// Task 2a: hesitation on ONE field. If a field has focus and nothing is typed
// for `thresholdMs`, we count a hesitation ("dwell time" exceeded).
export function useHesitation(screen = 'unknown', thresholdMs = THRESHOLDS.hesitationMs) {
  const [hesitationCount, setHesitationCount] = useState(0);
  const [hesitatingField, setHesitatingField] = useState(null);
  const timerRef = useRef(null);
  const startRef = useRef(0);

  const clear = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  };

  const start = useCallback(
    (field) => {
      clear();
      startRef.current = Date.now();
      timerRef.current = setTimeout(() => {
        setHesitationCount((c) => c + 1);
        setHesitatingField(field);
        logFriction('hesitation', {
          screen,
          field,
          dwellMs: Date.now() - startRef.current,
          thresholdMs,
        });
      }, thresholdMs);
    },
    [screen, thresholdMs]
  );

  useEffect(() => clear, []);

  // Spread on any input:  <input {...hesitationProps('email')} />
  const hesitationProps = useCallback(
    (field) => ({
      onFocus: () => start(field),
      onInput: () => {
        setHesitatingField(null);
        start(field);
      },
      onBlur: () => {
        clear();
        setHesitatingField(null);
      },
    }),
    [start]
  );

  return { hesitationCount, hesitatingField, hesitationProps };
}

// Task 2b: hesitation on a whole SCREEN (for screens with only buttons/chips).
// If the user does not click or press a key for `thresholdMs`, count a hesitation.
export function useIdleHesitation(screen, enabled, thresholdMs = THRESHOLDS.idleMs) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;
    let timer;
    let start = Date.now();
    const arm = () => {
      clearTimeout(timer);
      start = Date.now();
      timer = setTimeout(() => {
        setCount((c) => c + 1);
        logFriction('hesitation', {
          screen,
          field: 'page-idle',
          dwellMs: Date.now() - start,
          thresholdMs,
        });
      }, thresholdMs);
    };
    const events = ['pointerdown', 'keydown'];
    events.forEach((e) => document.addEventListener(e, arm));
    arm();
    return () => {
      clearTimeout(timer);
      events.forEach((e) => document.removeEventListener(e, arm));
    };
  }, [screen, enabled, thresholdMs]);

  return count;
}
