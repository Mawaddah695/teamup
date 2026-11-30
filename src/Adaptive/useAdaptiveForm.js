import { useState, useCallback } from 'react';
import { useErrorTracker } from './useErrorTracker';
import { useHesitation, useIdleHesitation } from './useHesitation';
import { useAdaptiveUI } from './useAdaptiveUI';
import { FIELD_HINTS } from './config';

// One hook that connects everything. Each screen calls it once:
//   const ad = useAdaptiveForm('login');
export function useAdaptiveForm(screen, { idle = false } = {}) {
  const { totalErrors, recordError: rawRecordError } = useErrorTracker(screen);
  const { hesitationCount: fieldHesitations, hesitatingField, hesitationProps } = useHesitation(screen);
  const idleHesitations = useIdleHesitation(screen, idle);
  const hesitationCount = fieldHesitations + idleHesitations;

  const ui = useAdaptiveUI({ totalErrors, hesitationCount, screen });

  const [fieldErrors, setFieldErrors] = useState({});
  const [summary, setSummary] = useState('');

  const recordError = useCallback(
    (field, message = '') => {
      rawRecordError(field, message);
      setSummary(message || 'Please fix the highlighted fields.');
    },
    [rawRecordError]
  );

  // Runs the rules, counts every failure as an error, returns true if all passed.
  const validate = (form, rules) => {
    const found = {};
    rules.forEach(({ name, test, message }) => {
      const el = form.elements[name];
      const value = el ? el.value : '';
      if (!test(value)) {
        found[name] = message;
        rawRecordError(name, message);
      }
    });
    setFieldErrors(found);
    const ok = Object.keys(found).length === 0;
    setSummary(ok ? '' : 'Please fix the highlighted fields.');
    return ok;
  };

  const fieldProps = (name) => ({
    'aria-invalid': fieldErrors[name] ? true : undefined,
    'aria-describedby': fieldErrors[name] ? `${name}-error` : undefined,
  });

  let hint = '';
  if (hesitatingFieldHint(hesitatingField)) hint = FIELD_HINTS[hesitatingField];
  else if (ui.helpMode) hint = FIELD_HINTS.general;
  if (idle && ui.simplified) hint = FIELD_HINTS['page-idle'];

  return {
    validate,
    recordError,
    fieldErrors,
    summary,
    fieldProps,
    hesitationProps,
    simplified: ui.simplified,
    showOptionalFields: ui.showOptionalFields,
    totalErrors,
    hesitationCount,
    status: {
      announcement: ui.announcement,
      highContrast: ui.highContrast,
      onToggleContrast: ui.toggleContrast,
      hint,
    },
  };
}

function hesitatingFieldHint(field) {
  return Boolean(field && FIELD_HINTS[field]);
}