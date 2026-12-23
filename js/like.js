// Like button: one shared count, kept outside the site, so it survives every new version of the site.
// The count is stored by abacus.jasoncameron.dev (no account needed). Do not change NAMESPACE:
// a new namespace starts the count again at zero.
// Each device can like once; that is remembered in localStorage.

const API = 'https://abacus.jasoncameron.dev';
const NAMESPACE = 'chariot-of-the-self';
const KEY = 'likes';
const STORAGE_KEY = 'chariot-liked';

function readLiked() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeLiked() {
  try {
    localStorage.setItem(STORAGE_KEY, '1');
  } catch {
    // Storage can be blocked; the like still counts for this visit.
  }
}

export function initLike(button, countEl) {
  const show = (n) => {
    countEl.textContent = Number.isFinite(n) ? n.toLocaleString() : '';
  };
  const liked = readLiked();
  button.setAttribute('aria-pressed', String(liked));

  fetch(`${API}/get/${NAMESPACE}/${KEY}`)
    .then((r) => {
      if (r.status === 404) return { value: 0 };
      if (!r.ok) throw new Error(`count ${r.status}`);
      return r.json();
    })
    .then((d) => show(Number(d.value)))
    .catch(() => show(NaN));

  button.addEventListener('click', async () => {
    if (readLiked()) return;
    try {
      const r = await fetch(`${API}/hit/${NAMESPACE}/${KEY}`);
      if (!r.ok) throw new Error(`hit ${r.status}`);
      const d = await r.json();
      show(Number(d.value));
      writeLiked();
      button.setAttribute('aria-pressed', 'true');
    } catch {
      // Not counted: the count did not change and the button can be tried again.
    }
  });
}
