// Interface language: English (default) or Marathi.
// Interface strings live here. Lesson text lives in content-mr.js (Marathi) and content.js (English).
// The choice is saved in localStorage so it survives a reload.

const STORAGE_KEY = 'chariot-lang';

const STRINGS = {
  en: {
    docTitle: 'Chariot of the Self',
    loading: 'Loading the chariot…',
    loaderNote: 'If this stays here, check your connection, or serve the folder locally (see README).',
    sceneLabel: "3D view of the chariot, from the rider's seat",
    language: 'Language',
    themeToDark: 'Switch to dark mode',
    themeToLight: 'Switch to light mode',
    themeTitle: 'Light / dark (T)',
    musicOn: 'Turn background music on',
    musicOff: 'Turn background music off',
    musicTitle: 'Background music on / off',
    close: 'Close lesson',
    reset: 'Reset view to my POV',
    resetTitle: 'Back to my POV (R)',
    prev: 'Previous lesson',
    next: 'Next lesson',
    lesson: 'lesson',
    begin: 'Begin journey',
    pause: 'Pause journey',
    resume: 'Resume journey',
    beginTitle: 'Begin the guided journey through all nine parts',
    toMarathi: 'Switch to Marathi',
    toEnglish: 'Switch to English',
    langTitle: 'Language: English / Marathi',
    likeLabel: 'Like this page',
    shareLabel: 'Share this page',
    shareCopied: 'Link copied',
  },
  mr: {
    docTitle: 'आत्म्याचा रथ',
    loading: 'रथ लोड होत आहे…',
    loaderNote: 'हे इथेच राहिले, तर तुमचे इंटरनेट तपासा, किंवा हा फोल्डर स्थानिक सर्व्हरवर चालवा (README पहा).',
    sceneLabel: 'रथाचे 3D दृश्य, स्वाराच्या आसनावरून',
    language: 'भाषा',
    themeToDark: 'गडद मोडवर जा',
    themeToLight: 'फिकट मोडवर जा',
    themeTitle: 'फिकट / गडद',
    musicOn: 'पार्श्वसंगीत सुरू करा',
    musicOff: 'पार्श्वसंगीत बंद करा',
    musicTitle: 'पार्श्वसंगीत चालू / बंद',
    close: 'धडा बंद करा',
    reset: 'माझ्या दृष्टिकोनाकडे परत जा',
    resetTitle: 'माझ्या दृष्टिकोनाकडे परत',
    prev: 'मागील धडा',
    next: 'पुढील धडा',
    lesson: 'धडा',
    begin: 'प्रवास सुरू करा',
    pause: 'प्रवास थांबवा',
    resume: 'प्रवास पुन्हा सुरू करा',
    beginTitle: 'नऊ भागांतून मार्गदर्शित प्रवास सुरू करा',
    toMarathi: 'मराठीवर जा',
    toEnglish: 'इंग्रजीवर जा',
    langTitle: 'भाषा: English / मराठी',
    likeLabel: 'हे पान आवडले',
    shareLabel: 'हे पान शेअर करा',
    shareCopied: 'दुवा कॉपी झाला',
  },
};

let current = 'en';
try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved && STRINGS[saved]) current = saved;
} catch {
  // Storage can be blocked (private mode); English is the fallback.
}

export function getLang() {
  return current;
}

export function setLang(code) {
  if (!STRINGS[code]) return;
  current = code;
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // Not saved, but the choice still applies for this visit.
  }
}

// Returns the string for the current language, falling back to English.
export function t(key) {
  return STRINGS[current][key] ?? STRINGS.en[key] ?? key;
}
