import { useState, useEffect, useRef } from 'react';
import { logFriction } from './frictionLog';
import { THRESHOLDS } from './config';

// The "brain": reads the sensors (errors + hesitation) and decides how the UI adapts.
export function useAdaptiveUI({ totalErrors, hesitationCount, screen = 'unknown' }) {
  const [manualContrast, setManualContrast] = useState(null); // null = automatic
  const [showOptional, setShowOptional] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const prev = useRef({ help: false, simplified: false, contrast: false });

  // Dynamic Error Adaptation: show helpful hints
  const helpMode = totalErrors >= THRESHOLDS.helpErrors || hesitationCount >= 1;

  // Feature 4 - Cognitive Load Reduction: simplify/hide optional items after repeated hesitation
  const simplified = hesitationCount >= THRESHOLDS.simplifyHesitations && !showOptional;

  // Feature 5 - Auto High-Contrast: many errors, or combo of errors + hesitation
  const autoContrast =
    totalErrors >= THRESHOLDS.contrastErrors ||
    (totalErrors >= THRESHOLDS.contrastComboErrors &&
      hesitationCount >= THRESHOLDS.contrastComboHesitations);

  const highContrast = manualContrast === null ? autoContrast : manualContrast;

  useEffect(() => {
    document.documentElement.classList.toggle('high-contrast', highContrast);
  }, [highContrast]);

  useEffect(() => () => document.documentElement.classList.remove('high-contrast'), []);

  // Log and announce transitions cleanly
  useEffect(() => {
    const p = prev.current;
    if (helpMode && !p.help) {
      logFriction('adaptation', { screen, change: 'help_shown', totalErrors, hesitationCount });
      setAnnouncement('We added hints to help you.');
    }
    if (simplified && !p.simplified) {
      logFriction('adaptation', { screen, change: 'optional_hidden', totalErrors, hesitationCount });
      setAnnouncement('We hid optional items to keep things simple. You can show them again.');
    }
    if (highContrast && !p.contrast) {
      const source = manualContrast === true ? 'manual_high_contrast_on' : 'high_contrast_on';
      logFriction('adaptation', { screen, change: source, totalErrors, hesitationCount });
      setAnnouncement('High contrast mode turned on to make the page easier to read.');
    } else if (!highContrast && p.contrast) {
      setAnnouncement('Standard contrast restored.');
    }
    prev.current = { help: helpMode, simplified, contrast: highContrast };
  }, [helpMode, simplified, highContrast, manualContrast, screen, totalErrors, hesitationCount]);

  const toggleContrast = () => {
    setManualContrast((prevManual) => {
      const nextState = !(prevManual === null ? autoContrast : prevManual);
      return nextState;
    });
  };

  return {
    helpMode,
    simplified,
    highContrast,
    announcement,
    toggleContrast,
    showOptionalFields: () => setShowOptional(true),
  };
}