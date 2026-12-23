// Like button: a count kept in this browser only (localStorage).
// Each browser can like once. Other visitors' likes are not counted.

const COUNT_KEY = 'chariot-like-count';
const LIKED_KEY = 'chariot-liked';

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked; the like still shows for this visit.
  }
}

export function initLike(button, countEl) {
  let count = Number(read(COUNT_KEY)) || 0;
  let liked = read(LIKED_KEY) === '1';

  const show = () => {
    countEl.textContent = count.toLocaleString();
    button.setAttribute('aria-pressed', String(liked));
  };
  show();

  button.addEventListener('click', () => {
    if (liked) return;
    liked = true;
    count += 1;
    write(LIKED_KEY, '1');
    write(COUNT_KEY, String(count));
    show();
  });
}
