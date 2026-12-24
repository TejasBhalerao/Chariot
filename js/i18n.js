// Interface language: English (default) or Marathi.
// Interface strings live here. Lesson text lives in content-mr.js (Marathi) and content.js (English).
// The choice is saved in localStorage so it survives a reload.

const STORAGE_KEY = 'chariot-lang';

const STRINGS = {
  en: {
    docTitle: 'True Self',
    loading: 'Loading the chariot…',
    loaderNote: 'If this stays here, check your connection, or serve the folder locally (see README).',
    sceneLabel: "3D view of the chariot, from the rider's seat",
    language: 'Language',
    musicOn: 'Turn background music on',
    musicOff: 'Turn background music off',
    tapForMusic: 'Tap for music',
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
    restart: 'Restart journey',
    restartTitle: 'Start the guided journey through all nine parts again',
    toMarathi: 'Switch to Marathi',
    toEnglish: 'Switch to English',
    langTitle: 'Language: English / Marathi',
    likeLabel: 'Like this page',
    shareLabel: 'Share this page',
    shareCopied: 'Link copied',
    commentLabel: 'Comment on this page',
    commentTitle: 'Comments',
    commentClose: 'Close comments',
    commentPlaceholder: 'Write a comment',
    commentName: 'Name',
    commentAnon: 'Anonymous',
    commentAnonName: 'Anonymous',
    commentPost: 'Post',
    commentsLoading: 'Loading comments…',
    commentEmpty: 'No comments yet. Be the first.',
    commentNeedText: 'Write something before posting.',
    commentSending: 'Posting…',
    commentSaved: 'Comment posted.',
    commentPostError: 'Could not post. Try again shortly.',
    commentRateLimit: 'Too many comments from here. Try again in a few minutes.',
    commentLoadError: 'Could not load comments.',
  },
  mr: {
    docTitle: 'आत्म्याचा रथ',
    loading: 'रथ लोड होत आहे…',
    loaderNote: 'हे इथेच राहिले, तर तुमचे इंटरनेट तपासा, किंवा हा फोल्डर स्थानिक सर्व्हरवर चालवा (README पहा).',
    sceneLabel: 'रथाचे 3D दृश्य, स्वाराच्या आसनावरून',
    language: 'भाषा',
    musicOn: 'पार्श्वसंगीत सुरू करा',
    musicOff: 'पार्श्वसंगीत बंद करा',
    tapForMusic: 'संगीतासाठी स्पर्श करा',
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
    restart: 'पुन्हा प्रवास सुरू करा',
    restartTitle: 'नऊ भागांतून मार्गदर्शित प्रवास पुन्हा एकदा सुरू करा',
    toMarathi: 'मराठीवर जा',
    toEnglish: 'इंग्रजीवर जा',
    langTitle: 'भाषा: English / मराठी',
    likeLabel: 'हे पान आवडले',
    shareLabel: 'हे पान शेअर करा',
    shareCopied: 'दुवा कॉपी झाला',
    commentLabel: 'या पानावर प्रतिक्रिया द्या',
    commentTitle: 'प्रतिक्रिया',
    commentClose: 'प्रतिक्रिया बंद करा',
    commentPlaceholder: 'प्रतिक्रिया लिहा',
    commentName: 'नाव',
    commentAnon: 'निनावी',
    commentAnonName: 'निनावी',
    commentPost: 'पाठवा',
    commentsLoading: 'प्रतिक्रिया लोड होत आहेत…',
    commentEmpty: 'अजून प्रतिक्रिया नाहीत. पहिली तुम्ही द्या.',
    commentNeedText: 'पाठवण्यापूर्वी काहीतरी लिहा.',
    commentSending: 'पाठवत आहे…',
    commentSaved: 'प्रतिक्रिया पाठवली.',
    commentPostError: 'पाठवता आले नाही. थोड्या वेळाने पुन्हा प्रयत्न करा.',
    commentRateLimit: 'इथून खूप प्रतिक्रिया आल्या आहेत. काही मिनिटांनी पुन्हा प्रयत्न करा.',
    commentLoadError: 'प्रतिक्रिया लोड करता आल्या नाहीत.',
  },
};

// Always start in English. A language saved earlier is ignored on load;
// switching language during a visit still works and is saved as before.
let current = 'en';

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
