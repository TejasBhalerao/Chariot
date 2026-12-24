// Visit and journey telemetry. Sends counts to /api/track (Vercel function, Upstash Redis).
// No cookies, no third-party script, no IP addresses stored. The visitor id is random per browser,
// kept in localStorage, and hashed on the server. Off on localhost and when Do Not Track is on.

const API_URL = 'https://chariot-ten.vercel.app/api/track';
const ID_KEY = 'chariot-track';
const ENABLED = !['localhost', '127.0.0.1'].includes(location.hostname) && navigator.doNotTrack !== '1';

let visitorId = null;
function getVisitorId() {
  if (visitorId) return visitorId;
  const fresh = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  try {
    let id = localStorage.getItem(ID_KEY);
    if (!id || !/^[A-Za-z0-9-]{8,64}$/.test(id)) {
      id = fresh();
      localStorage.setItem(ID_KEY, id);
    }
    visitorId = id;
  } catch {
    visitorId = fresh(); // storage blocked: this page visit only
  }
  return visitorId;
}

// Fire-and-forget: sendBeacon survives page close, and text/plain avoids a CORS preflight.
function send(name, props = {}) {
  if (!ENABLED) return;
  const body = JSON.stringify({ e: name, ...props });
  try {
    if (navigator.sendBeacon && navigator.sendBeacon(API_URL, new Blob([body], { type: 'text/plain' }))) return;
  } catch {
    // fall through to fetch
  }
  fetch(API_URL, { method: 'POST', body, headers: { 'content-type': 'text/plain' }, keepalive: true }).catch(() => {});
}

// Active time: counts only while the page is visible. Flushed when the page is hidden or closed.
let activeFrom = null; // performance.now() when the current active stretch began
let unsentMs = 0;
function pauseActive() {
  if (activeFrom !== null) {
    unsentMs += performance.now() - activeFrom;
    activeFrom = null;
  }
}
function resumeActive() {
  if (activeFrom === null && document.visibilityState === 'visible') activeFrom = performance.now();
}
function flushTime() {
  pauseActive();
  const whole = Math.floor(unsentMs / 1000);
  if (whole > 0) {
    unsentMs -= whole * 1000;
    send('time', { sec: whole });
  }
}

export function initTrack(lang) {
  if (!ENABLED) return;
  send('visit', { visitor: getVisitorId(), lang });
  resumeActive();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushTime();
    else resumeActive();
  });
  window.addEventListener('pagehide', flushTime);
}

export function trackLesson(key) {
  send('lesson', { key });
}

export function trackSound(on) {
  send('sound', { on });
}

export function trackJourneyStart() {
  send('journey_start');
}

export function trackJourneyPart(key) {
  send('journey_part', { key });
}

export function trackJourneyStop(key) {
  send('journey_stop', { key });
}

export function trackJourneyDone() {
  send('journey_done');
}
