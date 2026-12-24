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

// A burst of small coloured sprinkles flies out of the heart when it is liked.
function sprinkle(button) {
  const burst = document.createElement('span');
  burst.className = 'burst';
  burst.setAttribute('aria-hidden', 'true');
  const colours = ['#e0245e', '#f3c86b', '#ff8fb1', '#ffffff'];
  for (let i = 0; i < 8; i++) {
    const dot = document.createElement('span');
    dot.className = 'spark';
    dot.style.setProperty('--a', `${i * 45 + (Math.random() * 16 - 8)}deg`);
    dot.style.setProperty('--d', `${20 + Math.random() * 8}px`);
    dot.style.background = colours[i % colours.length];
    burst.appendChild(dot);
  }
  button.appendChild(burst);
  setTimeout(() => burst.remove(), 700);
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
    if (button.getAttribute('aria-pressed') !== 'true') sprinkle(button);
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
