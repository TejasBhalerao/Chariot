import { createScene } from './scene.js';
import { LESSONS, LESSON_INDEX } from './content.js';
import { buildDock, setDockActive, setDockProgress, DOCK_KEYS } from './dock.js';
import { TOUR } from './tour-script.js';
import { TOUR_MR, TOUR_MR_STARTS } from './tour-script-mr.js';
import { getLang, setLang, t } from './i18n.js';
import { LESSON_MR } from './content-mr.js';

const $ = (id) => document.getElementById(id);
const DARK_FROM_HOUR = 18; // dark from 6 PM ...
const DARK_UNTIL_HOUR = 6; // ... until 6 AM

let scene = null;
let openIndex = -1;
let theme = 'light';
let manualTheme = false; // true once the user flips the switch; then time no longer changes it
let mode = 'controlled';
let paused = false;
let brahmanOn = false;
let tourIndex = -1; // -1 when the guided tour is not running
let tourTimer = null;
let tourAudio = null;
let inTourStep = false; // true while the tour itself opens a lesson
let tourPaused = false;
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
// Quiet background music, always on. It loops from the first click or key press,
// because browsers block audio until the visitor interacts with the page.
const bgMusic = new Audio('audio/tour/bg.mp3');
bgMusic.loop = true;
bgMusic.volume = 0.18;
let bgMuted = false;
// Keep trying on each click, tap or key press until the music is actually playing.
// Chrome blocks sound until the visitor interacts, and a blocked attempt must not stop the retries.
function startBgMusic() {
  if (bgMuted || !bgMusic.paused) return;
  bgMusic.play().catch(() => {});
}
['pointerdown', 'keydown', 'touchend'].forEach((type) => window.addEventListener(type, startBgMusic));
bgMusic.addEventListener('playing', () => {
  ['pointerdown', 'keydown', 'touchend'].forEach((type) => window.removeEventListener(type, startBgMusic));
});

function setBgMuted(muted) {
  bgMuted = muted;
  if (muted) bgMusic.pause();
  else bgMusic.play().catch(() => {});
  $('btn-audio').setAttribute('aria-pressed', String(!muted));
  syncMusicLabel();
}

function syncMusicLabel() {
  $('btn-audio').setAttribute('aria-label', bgMuted ? t('musicOn') : t('musicOff'));
}

function syncThemeLabel() {
  $('btn-theme').setAttribute('aria-label', theme === 'dark' ? t('themeToLight') : t('themeToDark'));
}

function themeForNow() {
  const h = new Date().getHours();
  return h >= DARK_FROM_HOUR || h < DARK_UNTIL_HOUR ? 'dark' : 'light';
}

function setTheme(next, byUser = false) {
  if (byUser) manualTheme = true;
  theme = next;
  document.documentElement.dataset.theme = next;
  syncThemeLabel();
  scene?.setTheme(next);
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

// Brahman lesson only: the scene zooms out to the Earth and galaxy.
function setCosmos(on) {
  scene?.setCosmos(on);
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
}

// Previous/Next on the bar: move one lesson along, wrapping at the ends.
function dockStep(delta) {
  const cur = openIndex >= 0 ? DOCK_KEYS.indexOf(LESSONS[openIndex].key) : -1;
  const n = DOCK_KEYS.length;
  const next = cur < 0 ? (delta > 0 ? 0 : n - 1) : (cur + delta + n) % n;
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
  syncThemeLabel();
  syncMusicLabel();
  document.querySelectorAll('.item-card').forEach((card, i) => {
    const { key, label } = card.dataset;
    const name = lang === 'mr' ? LESSON_MR[key]?.label ?? label : label;
    card.querySelector('.card-label').textContent = name;
    card.setAttribute('aria-label', `${name}, ${t('lesson')} ${i + 1}`);
  });
  setTourUi(tourState());
  if (openIndex >= 0) fillLesson(openIndex);
  // One button: it shows the language you are in, and a click switches to the other.
  $('lang-label').textContent = lang === 'en' ? 'EN' : 'MR';
  $('btn-lang').setAttribute('aria-label', lang === 'en' ? t('toMarathi') : t('toEnglish'));
}

function setLanguage(code) {
  setLang(code);
  applyLanguage();
}

function tourState() {
  if (tourIndex === -1) return 'off';
  return tourPaused ? 'paused' : 'playing';
}

function openLesson(index) {
  if (index < 0 || index >= LESSONS.length) return;
  if (!inTourStep) stopTour(); // a manual choice ends the tour
  openIndex = index;
  const L = LESSONS[index];

  fillLesson(index);

  $('lesson').classList.remove('is-hidden');
  markJourney(index);
  scene?.focus(L.key);
  if (L.key === 'brahman' && !brahmanOn) setBrahman(true);
  setCosmos(L.key === 'brahman');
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

// state: 'off' | 'playing' | 'paused'
function setTourUi(state) {
  const btn = $('btn-tour');
  const parts = { off: ['▶', t('begin')], playing: ['❚❚', t('pause')], paused: ['▶', t('resume')] };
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
  // The tooltip card carries the text, so the separate caption strip stays hidden.
  $('tour-caption').classList.remove('is-on');
}

function stopTour() {
  clearTimeout(tourTimer);
  tourTimer = null;
  if (tourAudio) {
    tourAudio.pause();
    tourAudio = null;
  }
  tourPaused = false;
  tourRemainingMs = null;
  if (tourIndex !== -1) {
    tourIndex = -1;
    setTourUi('off');
  }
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

function tourPlay(i) {
  clearTimeout(tourTimer);
  if (tourAudio) {
    tourAudio.pause();
    tourAudio = null;
  }
  const script = tourScript();
  if (i >= script.length) {
    stopTour();
    return;
  }
  tourIndex = i;
  tourPaused = false;
  tourRemainingMs = null;
  const step = script[i];
  tourStepMs = tourDuration(step.line);
  tourStepElapsed = 0;
  setTourUi('playing');
  // Each part opens its normal tooltip card, the same as a manual pick.
  inTourStep = true;
  openLesson(LESSON_INDEX[step.key]);
  inTourStep = false;

  let advanced = false;
  tourAdvance = () => {
    if (advanced || tourIndex !== i) return;
    advanced = true;
    clearTimeout(tourTimer);
    tourTimer = setTimeout(() => tourPlay(i + 1), 900);
  };

  // Use the narrated file when it exists. Playing cancels the fallback timer.
  const folder = getLang() === 'mr' ? 'tour-mr' : 'tour';
  const audio = new Audio(`audio/${folder}/${step.key}.mp3`);
  audio.addEventListener('playing', () => clearTimeout(tourTimer));
  audio.addEventListener('loadedmetadata', () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) tourStepMs = audio.duration * 1000;
  });
  audio.addEventListener('ended', () => tourAdvance());
  tourAudio = audio;
  audio.play().catch(() => {}); // no file yet, or blocked: the timer carries the step
  startStepTimer(tourDuration(step.line));
}

function startTour() {
  stopTour();
  if (getLang() === 'mr') {
    startMarathiTour();
    return;
  }
  tourPlay(0);
}

// Marathi: one stitched narration file plays from Begin. Its timeline shows each part's card.
function startMarathiTour() {
  const audio = new Audio('audio/tour-mr/tour-mr-full.mp3');
  tourAudio = audio;
  tourIndex = 0;
  tourPaused = false;
  tourRemainingMs = null;
  tourStepMs = 0; // the stitched file drives the progress line, not the English timer
  setTourUi('playing');
  showMrPart(0);
  audio.addEventListener('timeupdate', () => onMrTime(audio));
  audio.addEventListener('ended', () => stopTour());
  audio.play().catch(() => {}); // blocked or missing: the tour simply does not start
}

function showMrPart(i) {
  tourIndex = i;
  inTourStep = true;
  openLesson(LESSON_INDEX[TOUR_MR[i].key]);
  inTourStep = false;
}

function onMrTime(audio) {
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
  if (index !== undefined) openLesson(index);
}

// Recentre goes back to the start view (the Atman camera angle), with no card open.
function resetPov() {
  closeLesson();
  scene?.focus('atman');
}

function bindControls() {
  $('btn-theme').addEventListener('click', () => setTheme(theme === 'dark' ? 'light' : 'dark', true));
  $('btn-reset').addEventListener('click', resetPov);
  $('btn-audio').addEventListener('click', () => setBgMuted(!bgMuted));
  $('btn-tour').addEventListener('click', toggleTourPause);
  $('lesson-close').addEventListener('click', closeLesson);
  $('btn-lang').addEventListener('click', () => setLanguage(getLang() === 'en' ? 'mr' : 'en'));

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    switch (k) {
      case 'r': resetPov(); break;
      case 'm': setMode(mode === 'controlled' ? 'uncontrolled' : 'controlled'); break;
      case 't': setTheme(theme === 'dark' ? 'light' : 'dark', true); break;
      case 'Escape': closeLesson(); break;
      case 'ArrowLeft': step(-1); break;
      case 'ArrowRight': step(1); break;
      default: return;
    }
    e.preventDefault();
  });
}

function init() {
  theme = themeForNow();
  document.documentElement.dataset.theme = theme;

  try {
    scene = createScene($('scene'), {
      onPick: onScenePick,
    });
  } catch (err) {
    $('loader').querySelector('p').textContent = 'This lesson needs WebGL, which this browser could not start.';
    $('loader').querySelector('.loader-note').textContent = String(err.message || err);
    console.error(err);
    return;
  }

  scene.setTheme(theme);
  // Follow the time of day, checked each minute, until the user picks a theme.
  setInterval(() => {
    if (!manualTheme && themeForNow() !== theme) setTheme(themeForNow());
  }, 60000);
  scene.setMode(mode);
  scene.setPaused(paused);
  scene.setBrahman(brahmanOn);

  requestAnimationFrame(tickProgress);
  buildDock({ onPick: (key) => openLesson(LESSON_INDEX[key]), onPrev: () => dockStep(-1), onNext: () => dockStep(1) });
  bindControls();
  applyLanguage();
  setMode(mode);
  setPaused(paused);
  setBrahman(brahmanOn);

  // Landing camera sits at the Atman view, but no lesson card is opened or selected.
  scene?.focus('atman');
  // Background music starts by default. Browsers may block this until the first interaction.
  if (!bgMuted) bgMusic.play().catch(() => {});
  requestAnimationFrame(() => $('loader').classList.add('done'));
}

init();
