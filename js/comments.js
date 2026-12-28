// Reflection: a button between like and share opens a panel with every earlier reflection,
// newest first, and a form with a text box and a required name box. Stored by /api/comments
// (a Vercel function backed by Upstash Redis). GitHub Pages cannot run /api, so the panel
// calls the production Vercel function by its full address.

import { t } from './i18n.js';

const API_URL = 'https://chariot-ten.vercel.app/api/comments';
const NAME_KEY = 'chariot-comment-name';

let panel = null;
let dock = null;
let listEl = null;
let formEl = null;
let textEl = null;
let nameEl = null;
let statusEl = null;
let postBtn = null;
let titleEl = null;
let barEl = null;
let countEl = null;
let openBtn = null;
let total = NaN;

function setStatus(msg) {
  statusEl.textContent = msg || '';
}

// The thanks message stays until the reflection box is clicked into again.
function clearThanks() {
  if (statusEl.textContent === t('commentSaved')) setStatus('');
}

function formatDate(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString();
}

// Short relative time for the row, such as "2h ago". Falls back to empty text for a bad date.
function timeAgo(iso) {
  const ms = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(ms)) return '';
  const s = Math.max(0, ms / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

// Builds one reflection row. Text goes in with textContent, so nothing typed is run as HTML.
function renderComment(c) {
  const li = document.createElement('li');
  li.className = 'comment-item';
  const avatar = document.createElement('span');
  avatar.className = 'comment-avatar';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = String(c.name || '?').trim().charAt(0).toUpperCase();
  const main = document.createElement('div');
  main.className = 'comment-main';
  const head = document.createElement('p');
  head.className = 'comment-head';
  const who = document.createElement('strong');
  who.textContent = c.name;
  const when = document.createElement('time');
  when.textContent = timeAgo(c.at);
  when.dateTime = c.at;
  when.title = formatDate(c.at);
  head.append(who, ' · ', when);
  const body = document.createElement('p');
  body.className = 'comment-text';
  body.textContent = c.text;
  main.append(head, body);
  li.append(avatar, main);
  return li;
}

// With no reflections, the list area says so.
function showComments(comments) {
  if (comments.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'comment-empty';
    empty.textContent = t('commentEmpty');
    listEl.replaceChildren(empty);
  } else {
    listEl.replaceChildren(...comments.map(renderComment));
  }
  listEl.hidden = false;
}

// The reflection box grows with the text, from two lines up to three, then scrolls.
const TEXT_MIN_PX = 41;
const TEXT_MAX_PX = 61;
function fitText() {
  textEl.style.height = 'auto';
  textEl.style.height = `${Math.min(Math.max(textEl.scrollHeight, TEXT_MIN_PX), TEXT_MAX_PX)}px`;
}

// The name box stays hidden until the reflection has some text.
function syncNameBar() {
  barEl.hidden = textEl.value.length === 0;
}

function renderTitle() {
  const base = t('commentTitle');
  titleEl.textContent = Number.isFinite(total) ? `${base} (${total.toLocaleString()})` : base;
}

function setCount(n) {
  total = n;
  countEl.textContent = Number.isFinite(n) ? n.toLocaleString() : '';
  renderTitle();
}

function load() {
  setStatus(t('commentsLoading'));
  fetch(API_URL)
    .then((r) => {
      if (!r.ok) throw new Error(`comments ${r.status}`);
      return r.json();
    })
    .then((d) => {
      setCount(Number(d.count));
      showComments(d.comments || []);
      if ((d.comments || []).length) setStatus('');
    })
    .catch(() => {
      setCount(NaN);
      setStatus(t('commentLoadError'));
    });
}

// The visible height, which shrinks when the keyboard opens on a phone.
// On phones, the drawer lifts above the keyboard by the space the keyboard takes.
function syncViewport() {
  const vv = window.visualViewport;
  const h = vv ? vv.height : window.innerHeight;
  const kb = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
  document.documentElement.style.setProperty('--comments-vh', `${h}px`);
  document.documentElement.style.setProperty('--comments-kb', `${kb}px`);
}

// Opening does not focus the text box, so the keyboard stays closed until the user taps it.
function open() {
  syncViewport();
  dock.style.transform = '';
  dock.classList.remove('is-full');
  dock.classList.remove('is-hidden');
  openBtn.setAttribute('aria-expanded', 'true');
  load();
}

// Phones: drag the grip or header down to dismiss the sheet. Releasing short of the
// threshold springs it back open. Desktop has no drag.
const PHONE = window.matchMedia('(max-width: 760px)');
const DISMISS_PX = 90;
let drag = null;

function initSheetDrag() {
  const grip = dock.querySelector('.comments-grip');
  const head = dock.querySelector('.comments-head');
  [grip, head].forEach((el) => el.addEventListener('pointerdown', dragStart));
  document.addEventListener('pointermove', dragMove);
  document.addEventListener('pointerup', dragEnd);
  document.addEventListener('pointercancel', dragEnd);
}

// The tallest the sheet can be: the visible height less a small gap at the top.
function fullHeight() {
  const vv = window.visualViewport;
  return (vv ? vv.height : window.innerHeight) - 12;
}

function dragStart(e) {
  if (!PHONE.matches || dock.classList.contains('is-hidden')) return;
  if (e.target.closest('button')) return; // the close button keeps its click
  drag = { y: e.clientY, dy: 0, lift: 0, baseH: panel.getBoundingClientRect().height, wasFull: dock.classList.contains('is-full') };
  dock.style.transition = 'none';
  panel.style.transition = 'none';
}

function dragMove(e) {
  if (!drag) return;
  const move = e.clientY - drag.y;
  if (move < 0) {
    // Dragging up grows the sheet toward the top of the screen.
    drag.lift = -move;
    drag.dy = 0;
    dock.style.transform = '';
    panel.style.height = `${Math.min(fullHeight(), drag.baseH + drag.lift)}px`;
  } else {
    // Dragging down moves the sheet; it dismisses or collapses on release.
    drag.lift = 0;
    drag.dy = move;
    panel.style.height = '';
    dock.style.transform = `translateY(${drag.dy}px)`;
  }
}

function dragEnd() {
  if (!drag) return;
  const { dy, lift, wasFull } = drag;
  drag = null;
  dock.style.transition = '';
  panel.style.transition = '';
  panel.style.height = '';
  // From the full height, a pull down first returns the sheet to its normal height.
  if (dy > DISMISS_PX && !wasFull) {
    dock.style.transform = 'translateY(105%)';
    close(false);
    return;
  }
  dock.style.transform = '';
  if (lift > 60) dock.classList.add('is-full');
  else if (dy > 30) dock.classList.remove('is-full');

}

// Closes the panel. A click outside it closes without moving focus to the button.
function close(moveFocus = true) {
  dock.classList.add('is-hidden');
  openBtn.setAttribute('aria-expanded', 'false');
  if (moveFocus) openBtn.focus();
}

async function submit(e) {
  e.preventDefault();
  const text = textEl.value.trim();
  const name = nameEl.value.trim();
  if (!text || !name) {
    setStatus(t('commentNeedText'));
    (!name ? nameEl : textEl).focus();
    return;
  }
  postBtn.disabled = true;
  setStatus(t('commentSending'));
  try {
    const r = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, text }),
    });
    const d = await r.json().catch(() => ({}));
    if (r.status === 429) throw new Error('rate');
    if (!r.ok || !d.comment) throw new Error(`post ${r.status}`);
    listEl.querySelector('.comment-empty')?.remove();
    listEl.prepend(renderComment(d.comment));
    listEl.hidden = false;
    setCount(Number(d.count));
    textEl.value = '';
    textEl.style.height = '';
    syncNameBar();
    localStorage.setItem(NAME_KEY, name);
    setStatus(t('commentSaved'));
  } catch (err) {
    setStatus(err.message === 'rate' ? t('commentRateLimit') : t('commentPostError'));
  } finally {
    postBtn.disabled = false;
  }
}

export function initComments(button, countElement) {
  openBtn = button;
  countEl = countElement;
  panel = document.getElementById('comments');
  dock = document.getElementById('comments-dock');
  listEl = document.getElementById('comment-list');
  formEl = document.getElementById('comment-form');
  textEl = document.getElementById('comment-text');
  nameEl = document.getElementById('comment-name');
  statusEl = document.getElementById('comment-status');
  postBtn = document.getElementById('comment-post');
  titleEl = document.getElementById('comments-title');
  barEl = document.getElementById('comment-bar');

  try {
    nameEl.value = localStorage.getItem(NAME_KEY) || '';
  } catch {
    // Storage is blocked: the name box starts empty.
  }

  button.addEventListener('click', () => {
    if (dock.classList.contains('is-hidden')) open();
    else close();
  });
  document.getElementById('comments-close').addEventListener('click', () => close());
  initSheetDrag();
  // A press outside the panel, its name box and the button closes the panel.
  document.addEventListener('pointerdown', (e) => {
    if (dock.classList.contains('is-hidden')) return;
    if (dock.contains(e.target) || openBtn.contains(e.target)) return;
    close(false);
  });
  formEl.addEventListener('submit', submit);
  // Clicking in the box clears the thanks message. Focus alone is not enough, because
  // the box can still have focus from before the post.
  syncViewport();
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncViewport);
    window.visualViewport.addEventListener('scroll', syncViewport);
  }
  textEl.addEventListener('pointerdown', clearThanks);
  textEl.addEventListener('focus', clearThanks);
  textEl.addEventListener('input', () => {
    fitText();
    syncNameBar();
  });
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    }
  });
  // The page's own keys (R, M, arrows, etc.) must not fire while typing in the panel.
  panel.addEventListener('keydown', (e) => e.stopPropagation());

  // Show the count without opening the panel.
  fetch(API_URL)
    .then((r) => {
      if (!r.ok) throw new Error(`count ${r.status}`);
      return r.json();
    })
    .then((d) => setCount(Number(d.count)))
    .catch(() => setCount(NaN));
}

export function applyCommentLanguage() {
  if (!openBtn) return;
  openBtn.setAttribute('aria-label', t('commentLabel'));
  renderTitle();
  document.getElementById('comments-close').setAttribute('aria-label', t('commentClose'));
  textEl.placeholder = t('commentPlaceholder');
  textEl.setAttribute('aria-label', t('commentPlaceholder'));
  nameEl.placeholder = t('commentName');
  nameEl.setAttribute('aria-label', t('commentName'));
  postBtn.setAttribute('aria-label', t('commentPost'));
  postBtn.title = t('commentPost');
}
