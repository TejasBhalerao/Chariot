import { createScene } from './scene.js';
import { LESSONS, LESSON_INDEX } from './content.js';
import { buildDock, setDockActive, setDockProgress, DOCK_KEYS, turnToBrahman } from './dock.js';
import { TOUR } from './tour-script.js';
import { TOUR_MR, TOUR_MR_STARTS } from './tour-script-mr.js';
import { getLang, setLang, t } from './i18n.js';
import { LESSON_MR } from './content-mr.js';
import { initLike } from './like.js';
import { initShare } from './share.js';
import { initTrack, trackLesson, trackSound, trackJourneyStart, trackJourneyPart, trackJourneyStop, trackJourneyDone } from './track.js';
import { initComments, applyCommentLanguage } from './comments.js';

const $ = (id) => document.getElementById(id);

let scene = null;
let openIndex = -1;
let mode = 'controlled';
let paused = false;
let brahmanOn = false;
let tourIndex = -1; // -1 when the guided tour is not running
let tourTimer = null;
let tourAudio = null;
let inTourStep = false; // true while the tour itself opens a lesson
let tourPaused = false;
let tourDone = false; // true once the journey has played through to its end
let tourRemainingMs = null; // time left in the current part's fallback timer, set when paused

// The progress line follows the tour: it moves through the current part and holds while paused.
let tourStepMs = 0;      // length of the current part, in ms
let tourStepElapsed = 0; // ms of the current part that have played
let progressLastFrame = 0;
function tickProgress(now) {
  const dt = progressLastFrame ? now - progressLastFrame : 0;
  progressLastFrame = now;
  if (tourIndex !== -1 && !tourPaused && tourStepMs > 0) {
    tourStepElapsed = Math.min(tourStepMs, tourStepElapsed + dt);
    setDockProgress((tourIndex + tourStepElapsed / tourStepMs) / tourScript().length);
  }
  requestAnimationFrame(tickProgress);
}
let tourStepEnd = 0; // when that timer will fire
let tourAdvance = null; // moves the tour to the next part
// Background music. It is off (crossed-out icon) until the visitor clicks the sound button.
// Only that button starts the music; other clicks, key presses or mode changes do not.
const bgMusic = new Audio('audio/tour/bg.mp3');
bgMusic.loop = true;
// Background music sits lower under the narration during a journey, and returns to full when it ends.
const MUSIC_VOLUME = 0.18;
const MUSIC_VOLUME_IN_JOURNEY = 0.06;
// Level goes through a Web Audio gain node where possible: some browsers (iOS Safari) ignore element.volume.
let musicCtx = null;
let musicGain = null;
// Lower only while the journey plays: a pause or the end brings the music back to normal.
function musicLevel() {
  return tourIndex !== -1 && !tourPaused ? MUSIC_VOLUME_IN_JOURNEY : MUSIC_VOLUME;
}
function ensureMusicGain() {
  if (musicGain) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    musicCtx = new AC();
    const src = musicCtx.createMediaElementSource(bgMusic);
    musicGain = musicCtx.createGain();
    musicGain.gain.value = musicLevel();
    src.connect(musicGain).connect(musicCtx.destination);
    bgMusic.volume = 1; // the gain node sets the level from here
  } catch (e) {
    musicGain = null; // fall back to element volume below
  }
}
// Keeps the music level and the on-screen chrome in step with the journey.
// During a journey the title and floating buttons hide, leaving the bottom bar and tooltips.
function syncJourneyUi() {
  document.body.classList.toggle('journey-active', tourIndex !== -1); // a journey is running, playing or paused
  if (musicGain) {
    musicGain.gain.setTargetAtTime(musicLevel(), musicCtx.currentTime, 0.2);
  } else {
    bgMusic.volume = musicLevel();
  }
}
bgMusic.volume = MUSIC_VOLUME;
let bgMuted = true;
bgMusic.addEventListener('playing', () => {
  bgMuted = false;
  document.body.classList.add('music-started');
  syncMusicIcon();
});

// The sound button mutes the background music and the journey narration together.
function setBgMuted(muted) {
  bgMuted = muted;
  if (muted) bgMusic.pause();
  else {
    ensureMusicGain();
    if (musicCtx && musicCtx.state === 'suspended') musicCtx.resume().catch(() => {});
    bgMusic.play().catch(() => {});
  }
  if (tourAudio) tourAudio.muted = bgMuted;
  syncMusicIcon();
}

function syncMusicIcon() {
  $('btn-audio').setAttribute('aria-pressed', String(!bgMuted));
  syncMusicLabel();
  // Muted during a journey: bring the "Tap for music" hint back (it hides once music has played).
  if (tourIndex !== -1 && bgMuted) {
    document.body.classList.remove('music-started');
    document.body.classList.add('music-tip-on');
  }
}

function syncMusicLabel() {
  $('btn-audio').setAttribute('aria-label', bgMuted ? t('musicOn') : t('musicOff'));
}

function setMode(next) {
  mode = next;
  const btn = $('btn-mode');
  if (btn) btn.textContent = mode === 'controlled' ? 'Mode: Controlled Mind' : 'Mode: Uncontrolled Senses';
  btn?.classList.toggle('active', mode === 'uncontrolled');
  scene?.setMode(mode);
}

function setPaused(next) {
  paused = next;
  scene?.setPaused(paused);
}

function setBrahman(next) {
  brahmanOn = next;
  scene?.setBrahman(brahmanOn);
}

// Display order in the side list. '---' marks a divider between groups.
const JOURNEY_ORDER = [
  'atman',
  '---',
  'buddhi', 'manas', 'indriyas', 'sharira',
  '---',
  'vishaya', 'samsara', 'moksha',
  '---',
  'brahman',
];

// Previous/Next follow the same order as the side list (dividers skipped).
const NAV_ORDER = JOURNEY_ORDER.filter((key) => key !== '---').map((key) => LESSON_INDEX[key]);

// Highlights the bar card for the open lesson (none when no lesson is open).
function markJourney(index) {
  setDockActive(index >= 0 ? LESSONS[index].key : null);
  // During the journey, Vishaya turns the bar toward Brahman on phones, as tapping Vishaya does.
  if (tourIndex !== -1 && index >= 0 && LESSONS[index].key === 'vishaya') turnToBrahman();
}

// Previous/Next on the bar: move one lesson along, wrapping at the ends.
function dockStep(delta) {
  const cur = openIndex >= 0 ? DOCK_KEYS.indexOf(LESSONS[openIndex].key) : -1;
  const n = DOCK_KEYS.length;
  const next = cur < 0 ? (delta > 0 ? 0 : n - 1) : (cur + delta + n) % n;
  trackLesson(DOCK_KEYS[next]);
  openLesson(LESSON_INDEX[DOCK_KEYS[next]]);
}

// Writes the card text for a lesson in the current language. English is the fallback for any missing Marathi field.
function fillLesson(index) {
  const L = LESSONS[index];
  const m = getLang() === 'mr' ? LESSON_MR[L.key] ?? {} : {};
  $('lesson-title').textContent = m.title ?? L.title ?? `${L.name} — ${L.english}`;
  $('lesson-role').textContent = m.subtitle ?? L.subtitle;
  $('lesson-about').textContent = m.about ?? L.about;
  $('lesson-quote').textContent = m.quote ?? L.quote.text;
  $('lesson-source').textContent = `— ${m.source ?? L.quote.source}`;
}

// Sets every piece of interface text to the current language.
function applyLanguage() {
  // The popup picture is labelled in the language on screen: Marathi gets its own picture.
  const art = document.querySelector('.info-art img');
  if (art) art.setAttribute('src', getLang() === 'mr' ? 'assets/allegory-mr.jpg' : 'assets/allegory.png');
  const lang = getLang();
  document.documentElement.lang = lang;
  document.title = t('docTitle');
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-attrs]').forEach((el) => {
    for (const pair of el.dataset.i18nAttrs.split(';')) {
      const [attr, key] = pair.split('=');
      el.setAttribute(attr.trim(), t(key.trim()));
    }
  });
  syncMusicLabel();
  document.querySelectorAll('.item-card').forEach((card, i) => {
    const { key, label } = card.dataset;
    const name = lang === 'mr' ? LESSON_MR[key]?.label ?? label : label;
    card.querySelector('.card-label').textContent = name;
    card.setAttribute('aria-label', `${name}, ${t('lesson')} ${i + 1}`);
  });
  setTourUi(tourState());
  if (openIndex >= 0) fillLesson(openIndex);
  // The button shows the language you are in. Its pill holds Marathi and English; the current one is highlighted.
  $('lang-label').textContent = lang === 'en' ? 'EN' : 'म';
  $('btn-lang').setAttribute('aria-label', t('langTitle'));
  document.querySelectorAll('.lang-opt').forEach((o) => {
    const on = o.dataset.lang === lang;
    o.classList.toggle('is-current', on);
    o.setAttribute('aria-pressed', String(on));
  });
  $('btn-like').setAttribute('aria-label', t('likeLabel'));
  $('btn-share').setAttribute('aria-label', t('shareLabel'));
  applyCommentLanguage();
}

function setLanguage(code) {
  // A journey in progress carries on in the new language from the same spot.
  const resume = tourPosition();
  if (resume) stopTour(true); // a language switch is not a drop-off
  setLang(code);
  applyLanguage();
  if (resume) tourStartAt(resume);
}

function tourState() {
  if (tourIndex === -1) return tourDone ? 'done' : 'off';
  return tourPaused ? 'paused' : 'playing';
}

function openLesson(index) {
  if (index < 0 || index >= LESSONS.length) return;
  if (!inTourStep && tourIndex !== -1) {
    // A journey is on: picking another part jumps the journey to it and plays that part's audio.
    const j = tourScript().findIndex((step) => step.key === LESSONS[index].key);
    if (j !== -1) {
      const wasPaused = tourPaused;
      tourPlay(j);
      // A paused journey moves to the picked part and stays paused until Resume.
      if (wasPaused) toggleTourPause();
      return;
    }
  }
  if (!inTourStep) stopTour(); // a pick outside the journey ends it
  openIndex = index;
  const L = LESSONS[index];

  fillLesson(index);

  $('lesson').classList.remove('is-hidden');
  markJourney(index);
  scene?.focus(L.key);
  if (L.key === 'brahman' && !brahmanOn) setBrahman(true);
}

function closeLesson() {
  if (!inTourStep) stopTour();
  openIndex = -1;
  $('lesson').classList.add('is-hidden');
  markJourney(-1);
}

let stepping = false;
function step(delta) {
  if (openIndex === -1 || stepping) return;
  const pos = NAV_ORDER.indexOf(openIndex);
  const next = NAV_ORDER[pos + delta];
  if (pos === -1 || next === undefined) return;
  // Fade the card out, swap the text while it is hidden, then fade it back in.
  const card = $('lesson');
  stepping = true;
  card.classList.add('is-fading');
  setTimeout(() => {
    openLesson(next);
    requestAnimationFrame(() => card.classList.remove('is-fading'));
    setTimeout(() => { stepping = false; }, 300);
  }, 300);
}

// ---- Guided tour ------------------------------------------------------
// Walks the nine parts in side-list order. Each step opens its lesson and shows
// the script line as a caption. If audio/tour/<key>.mp3 exists, it plays and the
// tour moves on when it ends; otherwise the step waits for a time based on length.

function tourDuration(line) {
  const words = line.split(/\s+/).length;
  return Math.max(4000, (words / 2.4) * 1000 + 1500);
}

// state: 'off' | 'playing' | 'paused' | 'done'
function setTourUi(state) {
  const btn = $('btn-tour');
  const parts = {
    off: ['▶', t('begin')],
    playing: ['❚❚', t('pause')],
    paused: ['▶', t('resume')],
    done: ['↻', t('restart')],
  };
  const [icon, word] = parts[state];
  // The play/pause icon is drawn smaller than the words, inside the button's SVG label.
  const label = $('tour-label');
  label.textContent = '';
  const iconSpan = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
  iconSpan.setAttribute('font-size', '12');
  iconSpan.textContent = icon;
  label.append(iconSpan, document.createTextNode(`\u00A0${word}`));
  btn.setAttribute('aria-label', word);
  btn.setAttribute('aria-pressed', String(state === 'playing'));
  // The title and floating buttons hide only while the journey plays; pausing brings them back.
  document.body.classList.toggle('journey-on', state === 'playing');
  syncJourneyUi(); // music level follows play and pause too
  btn.title = state === 'done' ? t('restartTitle') : t('beginTitle');
  // The tooltip card carries the text, so the separate caption strip stays hidden.
  $('tour-caption').classList.remove('is-on');
}

// Records where a journey was left (the part it was on). Quiet stops, such as a finish or a language switch, are not drop-offs.
function trackCurrentStop() {
  const step = tourScript()[tourIndex];
  if (step) trackJourneyStop(step.key);
}

function stopTour(quiet = false) {
  // (volume is restored below, once the journey index is cleared)
  if (!quiet && tourIndex !== -1) trackCurrentStop();
  clearTimeout(tourTimer);
  tourTimer = null;
  if (tourAudio) {
    tourAudio.pause();
    tourAudio = null;
  }
  tourPaused = false;
  tourDone = false;
  tourRemainingMs = null;
  if (tourIndex !== -1) {
    tourIndex = -1;
    setTourUi('off');
  }
  syncJourneyUi();
}

// Set when the info popup opens by itself at the end of the journey; closing it then highlights the info icon.
let infoAutoOpened = false;
function showInfoAfterJourney() {
  infoAutoOpened = true;
  $('info').classList.remove('is-hidden');
  $('btn-info').setAttribute('aria-expanded', 'true');
}

// The journey reached its end on its own. The button then offers Restart, and the info popup opens.
function finishTour() {
  stopTour(true);
  trackJourneyDone();
  tourDone = true;
  setTourUi('done');
  showInfoAfterJourney();
}

// Closing line after Brahman: audio/<folder>/closing.mp3 plays, then the journey finishes.
// If the file is missing, the journey finishes straight away.
// Pause between the last part and the closing line, in both languages.
const CLOSING_PAUSE_MS = 1000;
// Bump this when the closing clips change, so browsers fetch the new files instead of cached ones.
const CLOSING_VERSION = '2';

// The closing clip is loaded when the journey begins, so it starts as soon as the pause ends.
const closingClips = {};
let closingDone = null;
function closingClip(folder) {
  if (!closingClips[folder]) {
    const clip = new Audio(`audio/${folder}/closing.mp3?v=${CLOSING_VERSION}`);
    clip.preload = 'auto';
    const finish = () => {
      const next = closingDone;
      closingDone = null;
      if (next && tourAudio === clip) next();
    };
    clip.addEventListener('ended', finish);
    clip.addEventListener('error', finish);
    closingClips[folder] = clip;
    clip.load();
  }
  return closingClips[folder];
}

function playClosing(folder, onDone) {
  const clip = closingClip(folder);
  // A missing file has an error and no sound: the journey finishes straight away.
  if (clip.error) {
    onDone();
    return;
  }
  clip.muted = bgMuted;
  clip.currentTime = 0;
  closingDone = onDone;
  tourAudio = clip;
  clip.play().catch(() => {});
}

// Pause keeps the current part where it is. Resume carries on from that point.
function toggleTourPause() {
  if (tourIndex === -1) {
    startTour();
    return;
  }
  if (tourPaused) {
    resumeTour();
    return;
  }
  tourPaused = true;
  if (tourTimer) {
    tourRemainingMs = Math.max(0, tourStepEnd - Date.now());
    clearTimeout(tourTimer);
    tourTimer = null;
  }
  if (tourAudio) tourAudio.pause();
  setTourUi('paused');
}

function resumeTour() {
  tourPaused = false;
  setTourUi('playing');
  if (tourAudio) tourAudio.play().catch(() => {});
  // Audio clears this timer as soon as it plays. Without audio, the timer finishes the part.
  if (tourRemainingMs !== null) startStepTimer(tourRemainingMs);
}

function startStepTimer(ms) {
  clearTimeout(tourTimer);
  tourStepEnd = Date.now() + ms;
  tourTimer = setTimeout(tourAdvance, ms);
}

// The Marathi tour uses its own script and its own narration files; English is the default.
function tourScript() {
  return getLang() === 'mr' ? TOUR_MR : TOUR;
}

function tourPlay(i, offsetMs = 0, record = true) {
  clearTimeout(tourTimer);
  if (tourAudio) {
    tourAudio.pause();
    tourAudio = null;
  }
  const script = tourScript();
  if (i >= script.length) {
    playClosing(getLang() === 'mr' ? 'tour-mr' : 'tour', finishTour);
    return;
  }
  tourIndex = i;
  tourPaused = false;
  tourRemainingMs = null;
  const step = script[i];
  if (record) trackJourneyPart(step.key);
  tourStepMs = tourDuration(step.line);
  offsetMs = Math.min(Math.max(0, offsetMs), tourStepMs - 500); // never start past the end of the part
  tourStepElapsed = offsetMs;
  setTourUi('playing');
  syncJourneyUi();
  // Each part opens its normal tooltip card, the same as a manual pick.
  inTourStep = true;
  openLesson(LESSON_INDEX[step.key]);
  inTourStep = false;

  let advanced = false;
  tourAdvance = () => {
    if (advanced || tourIndex !== i) return;
    advanced = true;
    clearTimeout(tourTimer);
    // After the last part, the closing line waits a moment before it begins.
    const isClosing = i + 1 >= tourScript().length;
    tourTimer = setTimeout(() => tourPlay(i + 1), isClosing ? CLOSING_PAUSE_MS : 900);
  };

  // Use the narrated file when it exists. Playing cancels the fallback timer.
  const folder = getLang() === 'mr' ? 'tour-mr' : 'tour';
  const audio = new Audio(`audio/${folder}/${step.key}.mp3`);
  audio.muted = bgMuted;
  audio.addEventListener('playing', () => clearTimeout(tourTimer));
  audio.addEventListener('loadedmetadata', () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) tourStepMs = audio.duration * 1000;
  });
  audio.addEventListener('ended', () => tourAdvance());
  tourAudio = audio;
  // Resuming mid-part seeks once the file can play; the timer covers the rest.
  if (offsetMs > 0) {
    seekWhenReady(audio, offsetMs / 1000);
  } else if (!tourPaused) {
    audio.play().catch(() => {}); // no file yet, or blocked: the timer carries the step
  }
  startStepTimer(tourStepMs - offsetMs);
}

function startTour() {
  stopTour();
  trackJourneyStart();
  if (bgMuted) setBgMuted(false); // Begin turns the sound on, so the narration is heard
  closingClip(getLang() === 'mr' ? 'tour-mr' : 'tour'); // preload the closing line
  if (getLang() === 'mr') {
    startMarathiTour(0, 0, true);
    return;
  }
  tourPlay(0);
}

// Marathi: one stitched narration file plays from Begin. Its timeline shows each part's card.
// `record` is false when a journey resumes (language switch), so the part is not counted twice.
function startMarathiTour(index = 0, offsetSec = 0, record = false) {
  const audio = new Audio('audio/tour-mr/tour-mr-full.mp3');
  audio.muted = bgMuted;
  tourAudio = audio;
  tourIndex = index;
  tourPaused = false;
  tourRemainingMs = null;
  tourStepMs = 0; // the stitched file drives the progress line, not the English timer
  setTourUi('playing');
  syncJourneyUi();
  showMrPart(index, record);
  audio.addEventListener('timeupdate', () => onMrTime(audio));
  audio.addEventListener('ended', () => {
    if (tourAudio !== audio) return;
    clearTimeout(tourTimer);
    tourTimer = setTimeout(() => {
      if (tourAudio === audio) playClosing('tour-mr', finishTour);
    }, CLOSING_PAUSE_MS);
  });
  if (index > 0 || offsetSec > 0) {
    seekWhenReady(audio, TOUR_MR_STARTS[index] + offsetSec); // resuming: seek into the stitched file, then play
  } else if (!tourPaused) {
    audio.play().catch(() => {}); // blocked or missing: the tour simply does not start
  }
}

// Starts a file at a spot. The browser only accepts a seek once it has data, and that data
// arrives while playing, so the file plays muted until the seek sticks. A paused journey
// then pauses again; nothing is heard in between.
function seekWhenReady(audio, sec) {
  let done = false;
  audio.muted = bgMuted;
  audio.play().catch(() => {});
  const tryset = () => {
    if (done || !audio.seekable || audio.seekable.length === 0) return;
    audio.currentTime = sec;
    if (Math.abs(audio.currentTime - sec) < 0.5) {
      done = true;
      ['loadedmetadata', 'canplay', 'canplaythrough', 'progress', 'timeupdate'].forEach((ev) => audio.removeEventListener(ev, tryset));
      audio.muted = bgMuted;
      if (tourAudio !== audio) audio.pause();
      else if (tourPaused) audio.pause();
    }
  };
  ['loadedmetadata', 'canplay', 'canplaythrough', 'progress', 'timeupdate'].forEach((ev) => audio.addEventListener(ev, tryset));
  tryset();
}

// Where the journey is right now, so a language change can carry on from the same spot.
// Read it before the language changes. Null when no journey is running.
function tourPosition() {
  if (tourIndex === -1) return null;
  const offsetSec = getLang() === 'mr'
    ? (tourAudio ? Math.max(0, tourAudio.currentTime - TOUR_MR_STARTS[tourIndex]) : 0)
    : tourStepElapsed / 1000;
  return { index: tourIndex, offsetSec, paused: tourPaused };
}

// Starts the journey at a saved spot, in the language now set. A paused journey stays paused.
function tourStartAt(pos) {
  if (getLang() === 'mr') startMarathiTour(pos.index, pos.offsetSec);
  else tourPlay(pos.index, pos.offsetSec * 1000, false);
  if (!pos.paused) return;
  // Hold the journey here. A seek still in progress pauses its file once it lands.
  tourPaused = true;
  if (tourTimer) {
    tourRemainingMs = Math.max(0, tourStepEnd - Date.now());
    clearTimeout(tourTimer);
    tourTimer = null;
  }
  if (pos.offsetSec <= 0 && tourAudio) tourAudio.pause();
  setTourUi('paused');
  // A paused journey draws no frames, so set the bar here (the Marathi file does it when it seeks).
  if (getLang() !== 'mr') setDockProgress((tourIndex + tourStepElapsed / tourStepMs) / tourScript().length);
}

function showMrPart(i, record = true) {
  tourIndex = i;
  if (record) trackJourneyPart(TOUR_MR[i].key);
  inTourStep = true;
  openLesson(LESSON_INDEX[TOUR_MR[i].key]);
  inTourStep = false;
}

function onMrTime(audio) {
  if (audio !== tourAudio) return; // a stitched file that was stopped or replaced must not move the tour
  const t = audio.currentTime;
  let i = 0;
  while (i + 1 < TOUR_MR_STARTS.length && t >= TOUR_MR_STARTS[i + 1]) i++;
  if (i !== tourIndex) showMrPart(i);
  const end = i + 1 < TOUR_MR_STARTS.length ? TOUR_MR_STARTS[i + 1] : audio.duration;
  const share = Math.min(1, Math.max(0, (t - TOUR_MR_STARTS[i]) / (end - TOUR_MR_STARTS[i])));
  setDockProgress((i + share) / TOUR_MR.length);
}

function onScenePick(key) {
  if (!key) {
    closeLesson();
    return;
  }
  const index = LESSON_INDEX[key];
  if (index !== undefined) {
    trackLesson(key);
    openLesson(index);
  }
}

// Recentre goes back to the start view (the Atman camera angle), with the chariot centred and no card open.
function resetPov() {
  closeLesson();
  scene?.reset();
}

let langTipShown = false;
let langTipTimer = null;
let beginTipShown = false;
// Puts a tooltip just above its button. Called when it appears and when the window resizes.
function placeHint(hintId, buttonId) {
  const b = $(buttonId).getBoundingClientRect();
  const h = $(hintId);
  h.style.left = `${b.left + b.width / 2}px`;
  h.style.top = `${b.top - 12}px`;
}
// The language tooltip sits to the left of the language button, vertically centred on it.
function placeLangHint() {
  const b = $('btn-lang').getBoundingClientRect();
  const h = $('lang-hint');
  h.style.left = `${b.left - 10}px`;
  h.style.top = `${b.top + b.height / 2}px`;
}
// The pill lies over the language button: its current language covers the button, the other slides out to the left.
const langPill = document.getElementById('lang-pill');
function placeLangPill() {
  const b = $('btn-lang').getBoundingClientRect();
  langPill.style.top = `${b.top - 3}px`;
  langPill.style.right = `${window.innerWidth - b.right - 3}px`;
  langPill.style.setProperty('--lang-size', `${b.height}px`);
}
function openLangPill(open) {
  if (open) placeLangPill();
  langPill.classList.toggle('is-open', open);
  $('btn-lang').setAttribute('aria-expanded', String(open));
}
function placeTips() {
  if (document.body.classList.contains('lang-tip-on')) placeLangHint();
  if (document.body.classList.contains('begin-tip-on')) placeHint('begin-hint', 'btn-tour');
}
// The first time the sound button is clicked, the language button gets its tooltip.
function showLangTip() {
  if (langTipShown) return;
  langTipShown = true;
  placeLangHint();
  window.addEventListener('resize', placeTips);
  document.body.classList.add('lang-tip-on');
  // If the language button is not pressed, the begin tooltip still appears after a while.
  langTipTimer = setTimeout(finishLangTip, 8000);
}
// Language tooltip done (language button pressed, or it timed out): the begin button gets its tooltip.
function finishLangTip() {
  clearTimeout(langTipTimer);
  if (!document.body.classList.contains('lang-tip-on')) return;
  document.body.classList.remove('lang-tip-on');
  showBeginTip();
}
// Shown once, after the language tooltip.
function showBeginTip() {
  if (beginTipShown) return;
  beginTipShown = true;
  placeHint('begin-hint', 'btn-tour');
  document.body.classList.add('begin-tip-on');
}

function bindControls() {
  $('btn-reset').addEventListener('click', resetPov);
  $('btn-audio').addEventListener('click', () => {
    setBgMuted(!bgMuted);
    trackSound(!bgMuted);
    showLangTip();
  });
  // A journey left open when the page closes counts as a drop-off on the part it was on.
  window.addEventListener('pagehide', () => {
    if (tourIndex !== -1) trackCurrentStop();
  });
  $('btn-tour').addEventListener('click', toggleTourPause);
  $('btn-tour').addEventListener('click', () => document.body.classList.remove('begin-tip-on'));
  $('lesson-close').addEventListener('click', closeLesson);
  // The language button slides its pill open or shut. Picking a language closes it.
  $('btn-lang').addEventListener('click', () => {
    openLangPill(!langPill.classList.contains('is-open'));
    finishLangTip();
  });
  document.querySelectorAll('.lang-opt').forEach((opt) => {
    opt.addEventListener('click', () => {
      const code = opt.dataset.lang;
      if (code !== getLang()) setLanguage(code);
      openLangPill(false);
    });
  });
  document.addEventListener('pointerdown', (e) => {
    if (!langPill.classList.contains('is-open')) return;
    if (langPill.contains(e.target) || $('btn-lang').contains(e.target)) return;
    openLangPill(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') openLangPill(false);
  });
  window.addEventListener('resize', () => {
    if (langPill.classList.contains('is-open')) placeLangPill();
  });

  // About popup: the icon beside the logo opens it; ×, Escape or a tap outside closes it.
  const infoPop = $('info');
  const infoBtn = $('btn-info');
  const setInfo = (open) => {
    infoPop.classList.toggle('is-hidden', !open);
    infoBtn.setAttribute('aria-expanded', String(open));
    if (open) infoBtn.classList.remove('is-highlight');
    else if (infoAutoOpened) {
      // Closed after the journey opened it: highlight the info icon, so the user knows where to find it again.
      infoAutoOpened = false;
      infoBtn.classList.add('is-highlight');
    }
  };
  infoBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setInfo(infoPop.classList.contains('is-hidden'));
  });
  $('info-close').addEventListener('click', () => setInfo(false));
  document.addEventListener('pointerdown', (e) => {
    if (infoPop.classList.contains('is-hidden')) return;
    if (!infoPop.querySelector('.info-card').contains(e.target) && !infoBtn.contains(e.target)) setInfo(false);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setInfo(false); });
  initLike($('btn-like'), $('like-count'));
  initShare($('btn-share'), $('share-count'), $('share-note'), t);
  initComments($('btn-comment'), $('comment-count'));

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    // Typing in a text box (the comment form) must not trigger the page keys.
    if (e.target instanceof HTMLElement && e.target.matches('input, textarea, [contenteditable]')) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    switch (k) {
      case 'r': resetPov(); break;
      case 'Escape': closeLesson(); break;
      default: return;
    }
    e.preventDefault();
  });
}

function init() {
  try {
    scene = createScene($('scene'), {
      onPick: onScenePick,
    });
  } catch (err) {
    $('loader').querySelector('p').textContent = 'This lesson needs WebGL, which this browser could not start.';
    $('loader').querySelector('p').textContent = String(err.message || err);
    console.error(err);
    return;
  }

  scene.setMode(mode);
  scene.setPaused(paused);
  scene.setBrahman(brahmanOn);

  requestAnimationFrame(tickProgress);
  buildDock({
    onPick: (key) => {
      trackLesson(key);
      openLesson(LESSON_INDEX[key]);
    },
    onPrev: () => dockStep(-1),
    onNext: () => dockStep(1),
  });
  bindControls();
  applyLanguage();
  initTrack(getLang());
  setMode(mode);
  setPaused(paused);
  setBrahman(brahmanOn);

  // Landing camera sits at the Atman view, but no lesson card is opened or selected.
  scene?.focus('atman');
  syncMusicIcon();
  // The "Tap for music" hint appears after 2 seconds and fades in, until the music starts.
  setTimeout(() => document.body.classList.add('music-tip-on'), 2000);
  requestAnimationFrame(() => $('loader').classList.add('done'));
}

init();
