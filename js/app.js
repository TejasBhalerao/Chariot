import { createScene } from './scene.js';
import { LESSONS, LESSON_INDEX } from './content.js';
import { TOUR } from './tour-script.js';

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
  const btn = $('btn-audio');
  btn.setAttribute('aria-pressed', String(!muted));
  btn.setAttribute('aria-label', muted ? 'Turn background music on' : 'Turn background music off');
}

function themeForNow() {
  const h = new Date().getHours();
  return h >= DARK_FROM_HOUR || h < DARK_UNTIL_HOUR ? 'dark' : 'light';
}

function setTheme(next, byUser = false) {
  if (byUser) manualTheme = true;
  theme = next;
  document.documentElement.dataset.theme = next;
  $('btn-theme').setAttribute('aria-label', next === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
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

function buildJourney() {
  const list = $('journey');
  let shown = 0;
  JOURNEY_ORDER.forEach((key) => {
    if (key === '---') {
      const divider = document.createElement('li');
      divider.className = 'journey-divider';
      divider.setAttribute('role', 'separator');
      list.appendChild(divider);
      return;
    }
    const i = LESSON_INDEX[key];
    const lesson = LESSONS[i];
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'journey-btn';
    btn.dataset.index = i;
    btn.setAttribute('aria-current', 'false');

    const num = document.createElement('span');
    num.className = 'journey-num';
    shown += 1;
    num.textContent = String(shown);

    const text = document.createElement('span');
    text.className = 'journey-text';
    const name = document.createElement('span');
    name.className = 'journey-name';
    name.textContent = `${lesson.name}`;
    const sub = document.createElement('span');
    sub.className = 'journey-sub';
    sub.textContent = lesson.english;
    text.append(name, sub);

    btn.append(num, text);
    btn.addEventListener('click', () => openLesson(i));
    li.appendChild(btn);
    list.appendChild(li);
  });
}

function markJourney(index) {
  document.querySelectorAll('.journey-btn').forEach((btn) => {
    btn.setAttribute('aria-current', String(Number(btn.dataset.index) === index));
  });
}

function openLesson(index) {
  if (index < 0 || index >= LESSONS.length) return;
  if (!inTourStep) stopTour(); // a manual choice ends the tour
  openIndex = index;
  const L = LESSONS[index];

  $('lesson-title').textContent = L.title ?? `${L.name} — ${L.english}`;
  $('lesson-role').textContent = L.subtitle;
  $('lesson-about').textContent = L.about;
  $('lesson-quote').textContent = L.quote.text;
  $('lesson-source').textContent = `— ${L.quote.source}`;

  const pos = NAV_ORDER.indexOf(index);
  $('btn-prev').hidden = pos <= 0;
  $('btn-next').hidden = pos === -1 || pos === NAV_ORDER.length - 1;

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

// state: 'off' | 'playing' | 'paused'
function setTourUi(state) {
  const btn = $('btn-tour');
  const labels = { off: '▶ Begin Journey', playing: '❚❚ Pause Journey', paused: '▶ Resume Journey' };
  btn.textContent = labels[state];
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

function tourPlay(i) {
  clearTimeout(tourTimer);
  if (tourAudio) {
    tourAudio.pause();
    tourAudio = null;
  }
  if (i >= TOUR.length) {
    stopTour();
    return;
  }
  tourIndex = i;
  tourPaused = false;
  tourRemainingMs = null;
  const step = TOUR[i];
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
  const audio = new Audio(`audio/tour/${step.key}.mp3`);
  audio.addEventListener('playing', () => clearTimeout(tourTimer));
  audio.addEventListener('ended', () => tourAdvance());
  tourAudio = audio;
  audio.play().catch(() => {}); // no file yet, or blocked: the timer carries the step
  startStepTimer(tourDuration(step.line));
}

function startTour() {
  stopTour();
  tourPlay(0);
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
  $('btn-prev').addEventListener('click', () => step(-1));
  $('btn-next').addEventListener('click', () => step(1));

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
  $('btn-theme').setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');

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

  buildJourney();
  bindControls();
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
