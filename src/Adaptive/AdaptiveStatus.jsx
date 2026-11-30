// Shows the hint, announces changes to screen readers, and offers a manual contrast switch.
export default function AdaptiveStatus({ announcement, highContrast, onToggleContrast, hint }) {
  return (
    <div className="adaptive-status">
      {hint && (
        <p className="adaptive-hint" role="note">
          {hint}
        </p>
      )}
      <div role="status" aria-live="polite" className="adaptive-live">
        {announcement}
      </div>
      <button
        type="button"
        className="adaptive-contrast-btn"
        onClick={onToggleContrast}
        aria-pressed={highContrast}
      >
        {highContrast ? 'Standard contrast' : 'High contrast'}
      </button>
    </div>
  );
}

// Inline error text placed right after an input.
export function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <small id={`${id}-error`} className="adaptive-error" role="alert">
      {message}
    </small>
  );
}
