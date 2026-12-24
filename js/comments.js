// Comments: a button between like and share opens a panel with a text box, a name box, an
// "anonymous" tick box, and every earlier comment, newest first. Stored by /api/comments
// (a Vercel function backed by Upstash Redis). GitHub Pages cannot run /api, so the panel
// calls the production Vercel function by its full address.

import { t } from './i18n.js';

const API_URL = 'https://chariot-ten.vercel.app/api/comments';
const NAME_KEY = 'chariot-comment-name';

let panel = null;
let listEl = null;
let formEl = null;
let textEl = null;
let nameEl = null;
let anonEl = null;
let statusEl = null;
let postBtn = null;
let countEl = null;
let openBtn = null;

function setStatus(msg) {
  statusEl.textContent = msg || '';
}

function formatDate(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString();
}

// Builds one comment row. Text goes in with textContent, so nothing typed is run as HTML.
function renderComment(c) {
  const li = document.createElement('li');
  li.className = 'comment-item';
  const head = document.createElement('p');
  head.className = 'comment-head';
  const who = document.createElement('strong');
  who.textContent = c.anon ? t('commentAnonName') : c.name;
  const when = document.createElement('time');
  when.textContent = formatDate(c.at);
  when.dateTime = c.at;
  head.append(who, ' ', when);
  const body = document.createElement('p');
  body.className = 'comment-text';
  body.textContent = c.text;
  li.append(head, body);
  return li;
}

function showComments(comments) {
  listEl.replaceChildren(...comments.map(renderComment));
  listEl.hidden = comments.length === 0;
  if (comments.length === 0) setStatus(t('commentEmpty'));
}

function setCount(n) {
  countEl.textContent = Number.isFinite(n) ? n.toLocaleString() : '';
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

function open() {
  panel.classList.remove('is-hidden');
  openBtn.setAttribute('aria-expanded', 'true');
  load();
  textEl.focus();
}

function close() {
  panel.classList.add('is-hidden');
  openBtn.setAttribute('aria-expanded', 'false');
  openBtn.focus();
}

function syncAnon() {
  nameEl.disabled = anonEl.checked;
}

async function submit(e) {
  e.preventDefault();
  const text = textEl.value.trim();
  if (!text) {
    setStatus(t('commentNeedText'));
    textEl.focus();
    return;
  }
  const name = anonEl.checked ? '' : nameEl.value.trim();
  postBtn.disabled = true;
  setStatus(t('commentSending'));
  try {
    const r = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, text, anon: anonEl.checked }),
    });
    const d = await r.json().catch(() => ({}));
    if (r.status === 429) throw new Error('rate');
    if (!r.ok || !d.comment) throw new Error(`post ${r.status}`);
    listEl.prepend(renderComment(d.comment));
    listEl.hidden = false;
    setCount(Number(d.count));
    textEl.value = '';
    if (!anonEl.checked && name) localStorage.setItem(NAME_KEY, name);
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
  listEl = document.getElementById('comment-list');
  formEl = document.getElementById('comment-form');
  textEl = document.getElementById('comment-text');
  nameEl = document.getElementById('comment-name');
  anonEl = document.getElementById('comment-anon');
  statusEl = document.getElementById('comment-status');
  postBtn = document.getElementById('comment-post');

  try {
    nameEl.value = localStorage.getItem(NAME_KEY) || '';
  } catch {
    // Storage is blocked: the name box starts empty.
  }

  button.addEventListener('click', () => {
    if (panel.classList.contains('is-hidden')) open();
    else close();
  });
  document.getElementById('comments-close').addEventListener('click', close);
  anonEl.addEventListener('change', syncAnon);
  formEl.addEventListener('submit', submit);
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
  document.getElementById('comments-title').textContent = t('commentTitle');
  document.getElementById('comments-close').setAttribute('aria-label', t('commentClose'));
  textEl.placeholder = t('commentPlaceholder');
  textEl.setAttribute('aria-label', t('commentPlaceholder'));
  nameEl.placeholder = t('commentName');
  nameEl.setAttribute('aria-label', t('commentName'));
  document.getElementById('comment-anon-label').textContent = t('commentAnon');
  postBtn.textContent = t('commentPost');
}
