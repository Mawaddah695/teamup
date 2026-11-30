import { useState, useRef, useCallback } from 'react';
import { logFriction } from './frictionLog';

// Task 1: Error Tracking. Counts input errors per field and for the whole screen.
export function useErrorTracker(screen = 'unknown') {
  const countsRef = useRef({});
  const [errorsByField, setErrorsByField] = useState({});

  const totalErrors = Object.values(errorsByField).reduce((a, b) => a + b, 0);

  const recordError = useCallback(
    (field, message = '') => {
      const count = (countsRef.current[field] || 0) + 1;
      countsRef.current = { ...countsRef.current, [field]: count };
      setErrorsByField(countsRef.current);
      logFriction('input_error', { screen, field, message, count });
    },
    [screen]
  );

  const resetErrors = useCallback(() => {
    countsRef.current = {};
    setErrorsByField({});
  }, []);

  return { errorsByField, totalErrors, recordError, resetErrors };
}
