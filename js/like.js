// Like button: one shared count, stored by /api/like (a Vercel function backed by Upstash Redis).
// Click once to like, click again to unlike. The server remembers each browser's state.
// Each browser has a random id, kept in localStorage and sent with each request.
// GitHub Pages cannot run /api, so the button calls the production Vercel function by its full address.

const API_URL = 'https://chariot-ten.vercel.app/api/like';
const ID_KEY = 'chariot-visitor';

function visitorId() {
  try {
    let id = localStorage.getItem(ID_KEY);
    if (!id || !/^[A-Za-z0-9-]{8,64}$/.test(id)) {
      id = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
      localStorage.setItem(ID_KEY, id);
    }
    return id;
  } catch {
    // Storage is blocked: use an id for this page visit only.
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

// Small heart pop on each click, like a tweet's like animation.
function pop(icon) {
  if (!icon) return;
  icon.classList.remove('pop');
  void icon.getBoundingClientRect();
  icon.classList.add('pop');
  icon.addEventListener('animationend', () => icon.classList.remove('pop'), { once: true });
}

export function initLike(button, countEl) {
  const id = visitorId();
  const url = `${API_URL}?visitor=${encodeURIComponent(id)}`;
  const show = (n) => {
    countEl.textContent = Number.isFinite(n) ? n.toLocaleString() : '';
  };
  const setLiked = (liked) => button.setAttribute('aria-pressed', String(liked));

  fetch(url)
    .then((r) => {
      if (!r.ok) throw new Error(`count ${r.status}`);
      return r.json();
    })
    .then((d) => {
      show(Number(d.count));
      setLiked(Boolean(d.liked));
    })
    .catch(() => show(NaN));

  button.addEventListener('click', async () => {
    button.disabled = true;
    pop(button.querySelector('svg'));
    try {
      const r = await fetch(url, { method: 'POST' });
      if (!r.ok) throw new Error(`like ${r.status}`);
      const d = await r.json();
      show(Number(d.count));
      setLiked(Boolean(d.liked));
    } catch {
      // Not changed: the count and the button state stay as they were.
    } finally {
      button.disabled = false;
    }
  });
}
