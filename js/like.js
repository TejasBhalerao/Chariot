// Like button: one shared count, stored by /api/like (a Vercel function backed by Upstash Redis).
// Each browser can like once; that is remembered in localStorage.
// GitHub Pages cannot run /api, so the button calls the production Vercel function by its full address.

const API_URL = 'https://chariot-ten.vercel.app/api/like';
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
    // Storage can be blocked; the like still shows for this visit.
  }
}

export function initLike(button, countEl) {
  const show = (n) => {
    countEl.textContent = Number.isFinite(n) ? n.toLocaleString() : '';
  };
  let liked = readLiked();
  button.setAttribute('aria-pressed', String(liked));

  fetch(API_URL)
    .then((r) => {
      if (!r.ok) throw new Error(`count ${r.status}`);
      return r.json();
    })
    .then((d) => show(Number(d.count)))
    .catch(() => show(NaN));

  button.addEventListener('click', async () => {
    if (liked) return;
    try {
      const r = await fetch(API_URL, { method: 'POST' });
      if (!r.ok) throw new Error(`like ${r.status}`);
      const d = await r.json();
      show(Number(d.count));
      liked = true;
      writeLiked();
      button.setAttribute('aria-pressed', 'true');
    } catch {
      // Not counted: the count did not change and the button can be tried again.
    }
  });
}
