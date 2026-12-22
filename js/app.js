import { createScene } from './scene.js';
import { LESSONS, LESSON_INDEX } from './content.js';

const $ = (id) => document.getElementById(id);
const THEME_KEY = 'ratha-kalpana-theme';

let scene = null;
let openIndex = -1;
let theme = 'light';
let mode = 'controlled';
let paused = false;
let brahmanOn = false;

function setTheme(next) {
  theme = next;
  document.documentElement.dataset.theme = next;
  localStorage.setItem(THEME_KEY, next);
  $('btn-theme').setAttribute('aria-label', next === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  scene?.setTheme(next);
}

function setMode(next) {
  mode = next;
  const btn = $('btn-mode');
  btn.textContent = mode === 'controlled' ? 'Mode: Controlled Mind' : 'Mode: Uncontrolled Senses';
  btn.classList.toggle('active', mode === 'uncontrolled');
  scene?.setMode(mode);
}

function setPaused(next) {
  paused = next;
  const btn = $('btn-pause');
  btn.textContent = paused ? 'Resume journey' : 'Pause journey';
  btn.setAttribute('aria-pressed', String(paused));
  scene?.setPaused(paused);
}

function setBrahman(next) {
  brahmanOn = next;
  const btn = $('btn-brahman');
  btn.textContent = brahmanOn ? 'Hide Brahman' : 'Reveal Brahman';
  btn.setAttribute('aria-pressed', String(brahmanOn));
  scene?.setBrahman(brahmanOn);
}

function buildJourney() {
  const list = $('journey');
  LESSONS.forEach((lesson, i) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'journey-btn';
    btn.dataset.index = i;
    btn.setAttribute('aria-current', 'false');

    const num = document.createElement('span');
    num.className = 'journey-num';
    num.textContent = String(i + 1);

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
  openIndex = index;
  const L = LESSONS[index];

  $('lesson-count').textContent = `Lesson ${index + 1} of ${LESSONS.length}`;
  $('lesson-title').textContent = `${L.name} — ${L.english}`;
  $('lesson-sanskrit').textContent = L.sanskrit;
  $('lesson-role').textContent = L.role;
  $('lesson-teaching').textContent = L.teaching;
  $('lesson-self').textContent = L.self;
  $('lesson-world').textContent = L.world;
  $('lesson-quote').textContent = L.quote.text;
  $('lesson-source').textContent = `— ${L.quote.source}`;
  $('lesson-reflect').textContent = L.reflect;

  $('btn-prev').disabled = index === 0;
  $('btn-next').disabled = index === LESSONS.length - 1;

  $('lesson').classList.remove('is-hidden');
  markJourney(index);
  scene?.focus(L.key);
  if (L.key === 'brahman' && !brahmanOn) setBrahman(true);
}

function closeLesson() {
  openIndex = -1;
  $('lesson').classList.add('is-hidden');
  markJourney(-1);
}

function step(delta) {
  if (openIndex === -1) return;
  openLesson(openIndex + delta);
}

function onScenePick(key) {
  if (!key) {
    closeLesson();
    return;
  }
  const index = LESSON_INDEX[key];
  if (index !== undefined) openLesson(index);
}

function resetPov() {
  closeLesson();
  scene?.reset();
}

function bindControls() {
  $('btn-theme').addEventListener('click', () => setTheme(theme === 'dark' ? 'light' : 'dark'));
  $('btn-mode').addEventListener('click', () => setMode(mode === 'controlled' ? 'uncontrolled' : 'controlled'));
  $('btn-pause').addEventListener('click', () => setPaused(!paused));
  $('btn-brahman').addEventListener('click', () => setBrahman(!brahmanOn));
  $('btn-reset').addEventListener('click', resetPov);
  $('lesson-close').addEventListener('click', closeLesson);
  $('btn-prev').addEventListener('click', () => step(-1));
  $('btn-next').addEventListener('click', () => step(1));

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    switch (k) {
      case 'r': resetPov(); break;
      case 'p': setPaused(!paused); break;
      case 'b': setBrahman(!brahmanOn); break;
      case 'm': setMode(mode === 'controlled' ? 'uncontrolled' : 'controlled'); break;
      case 't': setTheme(theme === 'dark' ? 'light' : 'dark'); break;
      case 'Escape': closeLesson(); break;
      case 'ArrowLeft': step(-1); break;
      case 'ArrowRight': step(1); break;
      default: return;
    }
    e.preventDefault();
  });
}

function init() {
  const saved = localStorage.getItem(THEME_KEY);
  theme = saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = theme;
  $('btn-theme').setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');

  try {
    scene = createScene($('scene'), {
      onPick: onScenePick,
      onCycle: (n) => { $('cycle').textContent = `Samsara · cycle ${n}`; },
    });
  } catch (err) {
    $('loader').querySelector('p').textContent = 'This lesson needs WebGL, which this browser could not start.';
    $('loader').querySelector('.loader-note').textContent = String(err.message || err);
    console.error(err);
    return;
  }

  scene.setTheme(theme);
  scene.setMode(mode);
  scene.setPaused(paused);
  scene.setBrahman(brahmanOn);

  buildJourney();
  bindControls();
  setMode(mode);
  setPaused(paused);
  setBrahman(brahmanOn);

  requestAnimationFrame(() => $('loader').classList.add('done'));
}

init();
