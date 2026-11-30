// Central place for every threshold, so they are easy to explain and to tune.
// Open the app with  /?demo=1  to use shorter timings and show the friction log panel.
const demo = (() => {
  try {
    if (typeof window === 'undefined') return false;
    const q = new URLSearchParams(window.location.search).get('demo');
    if (q === '1') sessionStorage.setItem('teamup_demo', '1');
    if (q === '0') sessionStorage.removeItem('teamup_demo');
    return sessionStorage.getItem('teamup_demo') === '1';
  } catch {
    return false;
  }
})();

export const DEMO_MODE = demo;

export const THRESHOLDS = {
  hesitationMs: demo ? 4000 : 10000, // time on one field without typing
  idleMs: demo ? 5000 : 12000,       // time on a screen without any click or key
  helpErrors: 3,                     // errors before extra help is shown
  simplifyHesitations: 2,            // hesitations before optional items are hidden
  contrastErrors: 4,                 // errors before high contrast turns on
  contrastComboErrors: 2,            // OR this many errors ...
  contrastComboHesitations: 2,       // ... together with this many hesitations
};

export const FIELD_HINTS = {
  general: 'Need a hand? Take your time. Fields with a red message need a small fix.',
  fullName: 'Type your first and last name, for example: Sara Al-Harbi.',
  email: 'Use a full email address, for example: name@student.edu.',
  password: 'Choose a password with at least 8 characters.',
  confirm: 'Type the same password again so we can check it matches.',
  university: 'Type the name of your university, for example: Umm Al-Qura University.',
  name: 'Choose a clear, short name for your team or profile.',
  idea: 'Briefly describe the problem you want to solve and who it helps.',
  major: 'Include your degree major and current year, for example: AI Student, 4th year.',
  skills: 'Separate your skills with commas, for example: Python, UI/UX, Data Analysis.',
  bio: 'Write 1–2 sentences about your strengths and what you enjoy building.',
  search: 'Try searching by skill (Python, UI/UX), hackathon name, or city.',
  message: 'Introduce yourself and mention your role or availability for the hackathon.',
  'page-idle': 'Take your time. Fewer options are shown now. Use "Show all options" to see everything.',
};