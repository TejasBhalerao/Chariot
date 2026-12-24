// Share button: opens the device's share sheet (navigator.share). Where that is not available,
// or it fails, the page link is copied instead. Each completed share or copy adds one to the
// shared count, stored by /api/share on the production Vercel function (like the like button).
// GitHub Pages cannot run /api, so the button calls the production address.

const API_URL = 'https://chariot-ten.vercel.app/api/share';
const NOTE_MS = 1800;

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  // Fallback for contexts without the Clipboard API.
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand('copy');
  area.remove();
  if (!ok) throw new Error('copy failed');
}

export function initShare(button, countEl, noteEl, t) {
  const show = (n) => {
    countEl.textContent = Number.isFinite(n) ? n.toLocaleString() : '';
  };
  let noteTimer = null;
  const note = (msg) => {
    noteEl.textContent = msg;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { noteEl.textContent = ''; }, NOTE_MS);
  };
  const record = () =>
    fetch(API_URL, { method: 'POST' })
      .then((r) => {
        if (!r.ok) throw new Error(`share ${r.status}`);
        return r.json();
      })
      .then((d) => show(Number(d.count)))
      .catch(() => {});

  fetch(API_URL)
    .then((r) => {
      if (!r.ok) throw new Error(`count ${r.status}`);
      return r.json();
    })
    .then((d) => show(Number(d.count)))
    .catch(() => show(NaN));

  button.addEventListener('click', async () => {
    const url = location.href;
    const title = document.title;
    button.disabled = true;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else {
        await copyText(url);
        note(t('shareCopied'));
      }
      record();
    } catch (err) {
      // Closing the share sheet is not a share, so it is not counted.
      if (err && err.name === 'AbortError') return;
      try {
        await copyText(url);
        note(t('shareCopied'));
        record();
      } catch {
        // Neither share nor copy worked: nothing to count.
      }
    } finally {
      button.disabled = false;
    }
  });
}
