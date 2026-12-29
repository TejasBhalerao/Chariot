// Interface language: English (default) or Marathi.
// Interface strings live here. Lesson text lives in content-mr.js (Marathi) and content.js (English).
// The choice is saved in localStorage so it survives a reload.

const STORAGE_KEY = 'chariot-lang';

const STRINGS = {
  en: {
    docTitle: 'True Self',
    loading: 'Loading your True Self…',
    infoLabel: 'About this site',
    infoSubtitle: 'The Chariot Allegory • Ratha Kalpana',
    infoWikiName: 'Rath Katha (Wikipedia)',
    infoBody: 'True Self is an interactive 3D experiment that explains the structure of the self, based on the Ratha Kalpana from the Katha Upanishad. Each part of the chariot maps to a part of you and your world to help you better guide your senses, control the mind, and awaken to liberation.',
    infoVerses: 'Katha Upanishad 1.3.3–1.3.9',
    infoSourceLead: 'Sources',
    infoSourceName: 'Sanskrit (GRETIL)',
    infoTitle: 'True Self',
    infoClose: 'Close',
    sceneLabel: "3D view of the chariot, from the rider's seat",
    language: 'Language',
    musicOn: 'Turn background music on',
    musicOff: 'Turn background music off',
    tapForMusic: 'Tap for music',
    clickForMusic: 'Click for music',
    musicTitle: 'Background music on / off',
    close: 'Close lesson',
    reset: 'Reset view to my POV',
    resetTitle: 'Back to my POV (R)',
    prev: 'Previous lesson',
    next: 'Next lesson',
    lesson: 'lesson',
    begin: 'Begin journey',
    tapToBegin: 'Tap to begin journey',
    clickToBegin: 'Click to begin journey',
    selectLanguage: 'Select language',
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
    commentLabel: 'Reflect on this page',
    commentTitle: 'Reflections',
    commentClose: 'Close reflection',
    commentPlaceholder: 'Share your reflection...',
    commentName: 'Your name…',
    commentPost: 'Post',
    commentsLoading: 'Loading reflections…',
    commentEmpty: 'No reflections yet. Be the first.',
    commentNeedText: 'Write your reflection and name before posting.',
    commentSending: 'Posting…',
    commentSaved: 'Thanks for reflecting!',
    commentPostError: 'Could not post. Try again shortly.',
    commentRateLimit: 'Too many reflections from here. Try again in a few minutes.',
    commentLoadError: 'Could not load reflections.',
  },
  mr: {
    docTitle: 'आत्म्याचा रथ',
    loading: 'तुमचा खरा स्व लोड होत आहे…',
    infoLabel: 'या साइटबद्दल',
    infoSubtitle: 'रथ-रूपक • रथकल्पना',
    infoWikiName: 'रथ कथा (विकिपीडिया)',
    infoBody: 'आत्म्याचा रथ हा कठोपनिषदातील रथकल्पनेवर आधारित परस्परसंवादी 3D प्रयोग असून तो स्वरूपाची रचना समजावून सांगतो. रथाचा प्रत्येक भाग तुमच्या आणि तुमच्या जगाच्या एका भागाशी जोडलेला आहे, जेणेकरून तुम्ही तुमच्या इंद्रियांना अधिक चांगले मार्गदर्शन करू शकाल, मनावर नियंत्रण ठेवू शकाल आणि मुक्तीसाठी जागृत होऊ शकाल.',
    infoVerses: 'कठोपनिषद 1.3.3–1.3.9',
    infoSourceLead: 'स्रोत',
    infoSourceName: 'मूळ संस्कृत (GRETIL)',
    infoTitle: 'आत्म्याचा रथ',
    infoClose: 'बंद करा',
    sceneLabel: 'रथाचे 3D दृश्य, स्वाराच्या आसनावरून',
    language: 'भाषा',
    musicOn: 'पार्श्वसंगीत सुरू करा',
    musicOff: 'पार्श्वसंगीत बंद करा',
    tapForMusic: 'संगीतासाठी स्पर्श करा',
    clickForMusic: 'संगीतासाठी क्लिक करा',
    musicTitle: 'पार्श्वसंगीत चालू / बंद',
    close: 'धडा बंद करा',
    reset: 'माझ्या दृष्टिकोनाकडे परत जा',
    resetTitle: 'माझ्या दृष्टिकोनाकडे परत',
    prev: 'मागील धडा',
    next: 'पुढील धडा',
    lesson: 'धडा',
    begin: 'प्रवास सुरू करा',
    tapToBegin: 'प्रवास सुरू करण्यासाठी टॅप करा',
    clickToBegin: 'प्रवास सुरू करण्यासाठी क्लिक करा',
    selectLanguage: 'भाषा निवडा',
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
    commentLabel: 'या पानावर चिंतन लिहा',
    commentTitle: 'चिंतन',
    commentClose: 'चिंतन बंद करा',
    commentPlaceholder: 'तुमचे चिंतन लिहा',
    commentName: 'तुमचे नाव',
    commentPost: 'पाठवा',
    commentsLoading: 'चिंतन लोड होत आहे…',
    commentEmpty: 'अजून चिंतन नाही. पहिले तुम्ही लिहा.',
    commentNeedText: 'पाठवण्यापूर्वी तुमचे चिंतन आणि नाव लिहा.',
    commentSending: 'पाठवत आहे…',
    commentSaved: 'चिंतनासाठी धन्यवाद!',
    commentPostError: 'पाठवता आले नाही. थोड्या वेळाने पुन्हा प्रयत्न करा.',
    commentRateLimit: 'इथून खूप चिंतन आले आहे. काही मिनिटांनी पुन्हा प्रयत्न करा.',
    commentLoadError: 'चिंतन लोड करता आले नाही.',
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
