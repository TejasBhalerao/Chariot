// The bottom bar: the nine parts as cards on a curve, with arrows, a progress
// line and the Begin Journey button. Markup and icons come from the supplied
// design; the wiring to the lessons and the tour lives in app.js.

export const DOCK_KEYS = ['atman', 'buddhi', 'manas', 'indriyas', 'sharira', 'vishaya', 'samsara', 'moksha', 'brahman'];
// Phones: the two sides of the bar. Tapping one side turns the bar to show its end.
const ATMAN_SIDE = new Set(['atman', 'buddhi', 'manas', 'indriyas']);
const BRAHMAN_SIDE = new Set(['vishaya', 'samsara', 'moksha', 'brahman']);

const ITEMS = [
  {
    key: 'atman', label: 'ATMAN',
    svg: `<svg viewBox="0 0 80 56" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="atmanBg3d" cx="50%" cy="35%" r="70%"><stop offset="0%" stop-color="#7c4e2e"/><stop offset="100%" stop-color="#241308"/></radialGradient>
          <radialGradient id="atmanGlow3d" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fffaf0" stop-opacity="1"/><stop offset="45%" stop-color="#fff1cf" stop-opacity="0.92"/><stop offset="78%" stop-color="#ffe2a0" stop-opacity="0.45"/><stop offset="100%" stop-color="#ffe2a0" stop-opacity="0"/></radialGradient>
        </defs>
        <rect width="80" height="56" fill="url(#atmanBg3d)"/>
        <circle cx="40" cy="28" r="22" fill="url(#atmanGlow3d)"/>
        <circle cx="40" cy="28" r="11" fill="#fffaf0"/>
      </svg>`,
  },
  {
    key: 'buddhi', label: 'BUDDHI',
    svg: `<svg viewBox="0 0 80 56" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="buddhiBg3d" cx="50%" cy="35%" r="70%"><stop offset="0%" stop-color="#624429"/><stop offset="100%" stop-color="#1d1108"/></radialGradient>
          <linearGradient id="buddhiBlue3d" x1="20%" y1="0%" x2="80%" y2="100%"><stop offset="0%" stop-color="#ffffff"/><stop offset="60%" stop-color="#eee8d8"/><stop offset="100%" stop-color="#b9b09a"/></linearGradient>
          <radialGradient id="buddhiSkin3d" cx="38%" cy="32%" r="65%"><stop offset="0%" stop-color="#ffe0c2"/><stop offset="100%" stop-color="#b5835e"/></radialGradient>
        </defs>
        <rect width="80" height="56" fill="url(#buddhiBg3d)"/>
        <ellipse cx="40" cy="52" rx="20" ry="6" fill="rgba(0,0,0,0.45)"/>
        <path d="M24 56 L27 31 Q40 25 53 31 L56 56 Z" fill="url(#buddhiBlue3d)"/>
        <path d="M27 33 L11 21" stroke="url(#buddhiBlue3d)" stroke-width="7.5" stroke-linecap="round"/>
        <path d="M53 33 L69 21" stroke="url(#buddhiBlue3d)" stroke-width="7.5" stroke-linecap="round"/>
        <circle cx="40" cy="20" r="9.8" fill="url(#buddhiSkin3d)"/>
        <path d="M29.5 18 Q40 6 50.5 18 Q46 14 40 14 Q34 14 29.5 18 Z" fill="#231710"/>
      </svg>`,
  },
  {
    key: 'manas', label: 'MANAS',
    svg: `<svg viewBox="0 0 80 56" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="manasBg3d" cx="50%" cy="35%" r="72%"><stop offset="0%" stop-color="#754c28"/><stop offset="100%" stop-color="#211207"/></radialGradient>
          <linearGradient id="rein3d" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#8c6432"/><stop offset="50%" stop-color="#f5dc9f"/><stop offset="100%" stop-color="#6e4b20"/></linearGradient>
        </defs>
        <rect width="80" height="56" fill="url(#manasBg3d)"/>
        <path d="M19 48 Q28 22 40 8" stroke="url(#rein3d)" stroke-width="3.6" fill="none" stroke-linecap="round"/>
        <path d="M31 48 Q35 22 40 8" stroke="url(#rein3d)" stroke-width="3.6" fill="none" stroke-linecap="round"/>
        <path d="M49 48 Q45 22 40 8" stroke="url(#rein3d)" stroke-width="3.6" fill="none" stroke-linecap="round"/>
        <path d="M61 48 Q52 22 40 8" stroke="url(#rein3d)" stroke-width="3.6" fill="none" stroke-linecap="round"/>
        <circle cx="22" cy="46" r="5.5" fill="#e6b48e"/>
        <circle cx="58" cy="46" r="5.5" fill="#e6b48e"/>
      </svg>`,
  },
  {
    key: 'indriyas', label: 'INDRIYAS',
    svg: `<svg viewBox="0 0 80 56" preserveAspectRatio="xMidYMid slice">
        <defs></defs>
        <rect width="80" height="56" fill="#462d18"/>
        <ellipse cx="40" cy="50" rx="34" ry="5" fill="rgba(0,0,0,0.4)"/>
        ${[[13, '#b9b9bd', '#8d8d93'], [26.5, '#8a5a3a', '#5a3a24'], [40, '#f4f0e8', '#d8cfbc'], [53.5, '#d9c3a0', '#b29b74'], [67, '#4a4d52', '#2c2e33']].map(([x, coat, mane]) => `
          <g transform="translate(${x}, 0)">
            <ellipse cx="0" cy="37" rx="5.8" ry="7.2" fill="${coat}"/>
            <path d="M-4 33 L-3 17 L3 17 L4 33 Z" fill="${coat}"/>
            <rect x="-5.8" y="33" width="11.6" height="5.2" rx="1.2" fill="${mane}"/>
            <path d="M-3 17 L0 11 L3 17 Z" fill="${mane}"/>
            <rect x="-3.2" y="42" width="2" height="7" fill="${coat}"/>
            <rect x="1.2" y="42" width="2" height="7" fill="${coat}"/>
          </g>`).join('')}
      </svg>`,
  },
  {
    key: 'sharira', label: 'SHARIRA',
    svg: `<svg viewBox="0 0 80 56" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="chariotWood3d" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#9c6632"/><stop offset="100%" stop-color="#45270e"/></linearGradient>
          <linearGradient id="chariotGold3d" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fff0b8"/><stop offset="100%" stop-color="#b87e28"/></linearGradient>
        </defs>
        <rect width="80" height="56" fill="#3b2311"/>
        <ellipse cx="40" cy="52" rx="30" ry="3.5" fill="rgba(0,0,0,0.45)"/>
        <line x1="54" y1="33" x2="77" y2="30" stroke="#6e4620" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M14 18 Q14 8 24 8 L32 8 Q38 8 38 16 L38 36 L14 36 Z" fill="url(#chariotWood3d)" stroke="url(#chariotGold3d)" stroke-width="2"/>
        <rect x="18" y="20" width="6" height="12" rx="1" fill="#a64428"/>
        <path d="M18 14 Q24 11 32 14" stroke="#ffe7a3" stroke-width="1.2" fill="none" opacity="0.7"/>
        <path d="M24 28 Q38 20 54 26 L50 40 L28 40 Z" fill="url(#chariotWood3d)" stroke="url(#chariotGold3d)" stroke-width="2.2"/>
        <path d="M30 30 Q40 26 48 30" stroke="#ffe7a3" stroke-width="1.2" fill="none" opacity="0.7"/>
        <circle cx="26" cy="44" r="8" fill="#261508" stroke="url(#chariotGold3d)" stroke-width="2.4"/>
        <circle cx="56" cy="44" r="8" fill="#261508" stroke="url(#chariotGold3d)" stroke-width="2.4"/>
        <g stroke="url(#chariotGold3d)" stroke-width="1.1">
          <line x1="26" y1="37" x2="26" y2="51"/><line x1="19" y1="44" x2="33" y2="44"/>
          <line x1="21" y1="39" x2="31" y2="49"/><line x1="31" y1="39" x2="21" y2="49"/>
          <line x1="56" y1="37" x2="56" y2="51"/><line x1="49" y1="44" x2="63" y2="44"/>
          <line x1="51" y1="39" x2="61" y2="49"/><line x1="61" y1="39" x2="51" y2="49"/>
        </g>
        <circle cx="26" cy="44" r="2" fill="#ffe7a3"/>
        <circle cx="56" cy="44" r="2" fill="#ffe7a3"/>
      </svg>`,
  },
  {
    key: 'vishaya', label: 'VISHAYA',
    svg: `<svg viewBox="0 0 80 56" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="skyV3d" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#6a92b8"/><stop offset="100%" stop-color="#d5e3f0"/></linearGradient>
          <linearGradient id="groundV3d" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#b8915c"/><stop offset="100%" stop-color="#6e502a"/></linearGradient>
        </defs>
        <rect width="80" height="27" fill="url(#skyV3d)"/>
        <rect y="27" width="80" height="29" fill="url(#groundV3d)"/>
        <polygon points="40,27 16,56 64,56" fill="#5e4322"/>
        <polygon points="16,13 5,36 27,36" fill="#1b632d"/>
        <polygon points="64,11 52,36 76,36" fill="#154d23"/>
        <rect x="14.5" y="36" width="3.5" height="6" fill="#42240d"/>
        <rect x="62.5" y="36" width="3.5" height="6" fill="#42240d"/>
      </svg>`,
  },
  {
    key: 'samsara', label: 'SAMSARA',
    svg: `<svg viewBox="0 0 80 56" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="skyS3d" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#84a0bd"/><stop offset="100%" stop-color="#dde5ed"/></linearGradient>
        </defs>
        <rect width="80" height="25" fill="url(#skyS3d)"/>
        <rect y="25" width="80" height="31" fill="#b38c59"/>
        <polygon points="16,25 42,7 68,25" fill="#7d5c33"/>
        <polygon points="42,7 68,25 42,25" fill="#a67f4c"/>
        <path d="M40 25 C 24 31, 58 38, 30 56" stroke="#4a3317" stroke-width="10.5" fill="none"/>
        <path d="M40 25 C 24 31, 58 38, 30 56" stroke="#ebd09e" stroke-width="1.8" stroke-dasharray="4,3" fill="none"/>
      </svg>`,
  },
  {
    key: 'moksha', label: 'MOKSHA',
    svg: `<svg viewBox="0 0 80 56" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="moksha3d" cx="50%" cy="62%" r="60%"><stop offset="0%" stop-color="#ffffff"/><stop offset="32%" stop-color="#fff0a6"/><stop offset="100%" stop-color="#a86d20"/></radialGradient>
        </defs>
        <rect width="80" height="56" fill="url(#moksha3d)"/>
        <polygon points="0,56 26,22 52,56" fill="#3d2c19"/>
        <polygon points="34,56 60,26 80,56" fill="#2c1f11"/>
        <circle cx="40" cy="36" r="10.5" fill="#fff"/>
      </svg>`,
  },
  {
    key: 'brahman', label: 'BRAHM',
    svg: `<svg viewBox="0 0 80 56" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="moon3d" cx="42%" cy="38%" r="55%"><stop offset="0%" stop-color="#ffffff"/><stop offset="55%" stop-color="#fff3c4"/><stop offset="100%" stop-color="#c9b47b"/></radialGradient>
          <radialGradient id="halo3d" cx="50%" cy="50%" r="52%"><stop offset="0%" stop-color="#fff4c4" stop-opacity="0.4"/><stop offset="100%" stop-color="#0b1021" stop-opacity="0"/></radialGradient>
        </defs>
        <rect width="80" height="56" fill="#0b1021"/>
        <circle cx="40" cy="28" r="16" fill="url(#halo3d)"/>
        <circle cx="40" cy="28" r="2.5" fill="url(#moon3d)"/>
        <circle cx="14" cy="14" r="1.2" fill="#fff"/>
        <circle cx="66" cy="16" r="1.2" fill="#fff"/>
        <circle cx="20" cy="42" r="1" fill="#fff"/>
        <circle cx="62" cy="44" r="1.1" fill="#fff"/>
      </svg>`,
  },
];

const ARCH_RADIUS = 920;
const STEP_DEG = 6.4;
// Phones: a slightly tighter step, so the cards can be drawn larger and still fit the screen.
const PHONE_STEP_DEG = 6.6;
const PHONE = window.matchMedia('(max-width: 759px)');
// Short landscape screens (phones turned sideways): the bar is a little smaller, so it clears the
// floating buttons stacked above it. Portrait and tall screens are not affected.
const SHORT_LANDSCAPE = window.matchMedia('(orientation: landscape) and (max-height: 500px)');
const LANDSCAPE_SCALE = 0.51; // short landscape phones: 0.6 of the previous 0.85
const CARD_W = 84; // card size in the bar's own units (see .item-card in dock.css)
const CARD_H = 82;
const PHONE_SIZE_FACTOR = 1.44; // phones: 1.2 times the previous 1.2 (the bar is 1.44 times the size that just fits the cards)
const CENTRE_INDEX = 4; // the arc is centred on Sharira
const DIVIDER_AFTER = new Set(['sharira']);

const PROGRESS_D = 'M 20 35 A 840 840 0 0 1 640 35';

// Builds the bar into #dock. Callbacks: onPick(key), onPrev(), onNext().
// Returns nothing; use setDockActive(key) to move the highlight and progress.
export function buildDock({ onPick, onPrev, onNext }) {
  const host = document.getElementById('dock');
  host.innerHTML = `
    <div class="ui-arc-container">
      <div class="ui-arc-bg"></div>
      <div class="carousel-track" id="dock-track"></div>
      <svg class="curved-progress-svg" viewBox="0 0 660 40" aria-hidden="true">
        <defs>
          <linearGradient id="goldGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#8c5f18" />
            <stop offset="55%" stop-color="#ffe08a" />
            <stop offset="100%" stop-color="#fff8d6" />
          </linearGradient>
        </defs>
        <path class="progress-track-border" d="${PROGRESS_D}" />
        <path class="progress-track" d="${PROGRESS_D}" />
        <path class="progress-fill" id="dock-progress" d="${PROGRESS_D}" />
        <circle cx="20" cy="35" r="2.8" fill="#c9973e" opacity="0.7" />
        <circle cx="640" cy="35" r="2.8" fill="#c9973e" opacity="0.7" />
        <circle class="progress-orb" id="dock-orb" cx="20" cy="35" r="4.2" />
      </svg>
      <div class="bottom-controls">
        <button class="journey-arc-btn" id="btn-tour" type="button" aria-pressed="false" aria-label="Begin journey" data-i18n-attrs="title=beginTitle" title="Begin the guided journey through all nine parts">
          <svg viewBox="0 0 320 60" aria-hidden="true" focusable="false">
            <defs>
              <linearGradient id="journeyRailGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#fffaf0" />
                <stop offset="100%" stop-color="#f0dcaa" />
              </linearGradient>
              <linearGradient id="journeyRailDark" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#694325" />
                <stop offset="55%" stop-color="#301a0a" />
                <stop offset="100%" stop-color="#211306" />
              </linearGradient>
            </defs>
            <path d="M 14 52 L 306 52 Q 316 52 311.3 43.2 C 300 22 230 6 160 6 C 90 6 20 22 8.7 43.2 Q 4 52 14 52 Z" transform="translate(0, 3)" fill="rgba(79, 47, 13, 0.16)" />
            <path class="rail" d="M 14 52 L 306 52 Q 316 52 311.3 43.2 C 300 22 230 6 160 6 C 90 6 20 22 8.7 43.2 Q 4 52 14 52 Z" fill="url(#journeyRailGrad)" stroke="#b8862c" stroke-width="1.8" stroke-linejoin="round" />
            <text id="tour-label" x="160" y="37" text-anchor="middle" font-size="18" font-weight="700" letter-spacing="0.6" fill="#5a3a12">&#9654;&nbsp;Begin journey</text>
          </svg>
        </button>
      </div>
    </div>`;

  const track = host.querySelector('#dock-track');
  ITEMS.forEach((item, idx) => {
    const offset = idx - CENTRE_INDEX;

    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'item-card';
    card.dataset.key = item.key;
    card.dataset.label = item.label;
    card.setAttribute('aria-label', `${item.label}, lesson ${idx + 1}`);
    card.innerHTML = `<div class="card-icon">${item.svg}</div><div class="card-label">${item.label}</div>`;
    place(card, offset, 'card', 0, idx);
    card.addEventListener('pointerdown', startDrag);
    card.addEventListener('click', () => {
      if (suppressClick) return;
      // Phones: a Brahman-side icon (Vishaya, Samsara, Moksha, Brahman) turns the bar so Brahman shows.
      if (PHONE.matches && BRAHMAN_SIDE.has(item.key)) {
        if (Math.abs(scrollPos - phoneMaxScroll) > 0.01) snapTo(phoneMaxScroll);
        onPick(item.key);
        return;
      }
      // Phones: an Atman-side icon (Atman, Buddhi, Manas, Indriyas) turns the bar back to Atman while Brahman shows.
      if (PHONE.matches && ATMAN_SIDE.has(item.key)) {
        if (brahmanVisible()) backToAtman();
        onPick(item.key);
        return;
      }
      // On phones, an icon in the right-hand edge zone brings itself into view instead of opening.
      // If the bar can't turn any further, the icon opens as usual.
      if (PHONE.matches && card.getBoundingClientRect().right > window.innerWidth - 48) {
        const target = Math.max(phoneMinScroll, Math.min(phoneMaxScroll, offset));
        if (Math.abs(target - scrollPos) > 0.01) {
          snapTo(target);
          return;
        }
      }
      // Sharira is a tap on the bar: on phones, a bar turned toward Brahman slides back to Atman.
      if (item.key === 'sharira') backToAtman();
      onPick(item.key);
    });
    track.appendChild(card);

    // Arrows sit just outside the first and last cards, tilted with the arc.
    if (idx === 0 || idx === ITEMS.length - 1) {
      const dir = idx === 0 ? -1 : 1;
      const wrap = document.createElement('div');
      wrap.className = 'nav-slot';
      place(wrap, offset, 'arrow', dir);
      const arrow = document.createElement('button');
      arrow.type = 'button';
      arrow.className = `nav-arrow ${dir < 0 ? 'left' : 'right'}`;
      arrow.id = dir < 0 ? 'dock-prev' : 'dock-next';
      arrow.setAttribute('aria-label', dir < 0 ? 'Previous lesson' : 'Next lesson');
      arrow.dataset.i18nAttrs = dir < 0 ? 'aria-label=prev' : 'aria-label=next';
      arrow.innerHTML = dir < 0 ? '&#10094;' : '&#10095;';
      arrow.addEventListener('click', dir < 0
        ? () => { backToAtman(); onPrev(); }
        : onNext);
      wrap.appendChild(arrow);
      track.appendChild(wrap);
    }

    if (DIVIDER_AFTER.has(item.key)) {
      const divider = document.createElement('div');
      divider.className = 'arc-divider';
      place(divider, offset + 0.5, 'divider');
      track.appendChild(divider);
    }
  });

  setDockActive(null);
  fitDock();
  window.addEventListener('resize', fitDock);
}

// Scale the bar so it spans the window width, capped at its desktop size.
// On phones the arc is tighter and the bar is scaled so the outer cards end
// just inside the screen edges, which makes it as large as that allows.
function fitDock() {
  const phone = PHONE.matches;
  const step = phone ? PHONE_STEP_DEG : STEP_DEG;
  if (step !== dockStep) relayout(step);
  let fit;
  let shift = 0;
  phoneMinScroll = 0;
  phoneMaxScroll = 0;
  if (phone) {
    // Far edges of the outer cards, including the divider gaps. Then 1.2 times the size
    // that fits, so the outer cards may run past the screen edges.
    const sideEdge = (deg) => {
      const r = deg * (Math.PI / 180);
      return Math.abs(ARCH_RADIUS * Math.sin(r)) + (CARD_W / 2) * Math.abs(Math.cos(r)) + (CARD_H / 2) * Math.abs(Math.sin(r));
    };
    const edgeL = sideEdge(unitDeg(-4, step, DIVIDER_GAP_DEG));
    const edgeR = sideEdge(unitDeg(4, step, DIVIDER_GAP_DEG));
    fit = PHONE_SIZE_FACTOR * (window.innerWidth / 2 - 8) / Math.max(edgeL, edgeR);
    // The bar starts centred. Any part that runs past a screen edge can be dragged into view:
    // Atman's side needs dragging right, Brahman's side needs dragging left.
    const spacing = ARCH_RADIUS * Math.sin(step * (Math.PI / 180)) * fit;
    const room = window.innerWidth / 2 - 8;
    phoneMinScroll = -Math.max(0, edgeL * fit - room) / spacing;
    if (!phoneStarted) {
      scrollPos = phoneMinScroll; // start with Atman fully visible
      phoneStarted = true;
    }
    phoneMaxScroll = Math.max(0, edgeR * fit - room) / spacing;
  } else {
    fit = Math.min(0.66, window.innerWidth / 1280) * (SHORT_LANDSCAPE.matches ? LANDSCAPE_SCALE : 1);
    phoneStarted = false;
  }
  dockScale = fit;
  const clamped = Math.min(phoneMaxScroll, Math.max(phoneMinScroll, scrollPos));
  if (clamped !== scrollPos) {
    scrollPos = clamped;
    render();
  }
  render(); // positions follow the scroll position and the step
  document.documentElement.style.setProperty('--dock-scale', fit.toFixed(3));
  document.documentElement.style.setProperty('--dock-shift', `${shift.toFixed(1)}px`);
}

// Places the cards, arrows and dividers on the arc. Called again when the step changes.
let dockStep = STEP_DEG;
const placed = [];
function arcPoint(deg, radius) {
  const a = deg * (Math.PI / 180);
  return { x: Math.sin(a) * radius, y: (1 - Math.cos(a)) * radius };
}
// Phones: the bar starts with Atman at the left end and can slide a little so
// Brahman reaches the right end. Nothing wraps, so no icon repeats. Desktop never moves.
let phoneStarted = false;
let phoneMinScroll = 0; // in card steps; how far the phone bar can slide to bring Atman into view
let phoneMaxScroll = 0; // in card steps; how far the phone bar can slide to bring Brahman into view
let scrollPos = 0; // in card steps; 0 on desktop
let dockScale = 0.66;
// Phones: extra gap after the divider, in degrees. 0 keeps all icons evenly spaced.
// The one divider sits after Sharira, in card units from the centre card.
const DIVIDER_GAP_DEG = 2.4;
const DIVIDER_UNITS = [0.5];
// u is the screen position in card units; shift is the scroll, so u + shift is the card's fixed slot on the ring.
// The gap follows the slot, not the screen, so divider and icons keep their spacing while scrolling.
function unitDeg(u, step, gap, shift = 0) {
  const slot = u + shift;
  let extra = 0;
  if (gap) {
    for (const x of DIVIDER_UNITS) {
      if (slot > x) extra += gap;
    }
  }
  return u * step + extra;
}
function setTransform({ node, offset, kind, dir }, step, u, gap, shift) {
  if (kind === 'card') {
    const deg = unitDeg(u, step, gap, shift);
    const p = arcPoint(deg, ARCH_RADIUS);
    node.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${deg}deg)`;
  } else if (kind === 'arrow') {
    const deg = offset * step;
    const p = arcPoint(deg, ARCH_RADIUS);
    node.style.transform = `translate(${p.x + dir * 72}px, ${p.y + 26}px) rotate(${deg}deg)`;
  } else {
    // Divider: u is its boundary, halfway between the two cards either side.
    const deg = (unitDeg(u - 0.5, step, gap, shift) + unitDeg(u + 0.5, step, gap, shift)) / 2;
    // On phones the divider sits on the same arc as the icons, so it stays in the gap between them.
    const p = arcPoint(deg, PHONE.matches ? ARCH_RADIUS : ARCH_RADIUS + 6);
    node.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${deg}deg)`;
  }
}
function render(step = dockStep) {
  dockStep = step;
  const gap = PHONE.matches ? DIVIDER_GAP_DEG : 0;
  placed.forEach((part) => {
    if (part.kind === 'arrow') {
      setTransform(part, step, part.offset, 0);
      return;
    }
    // Cards and dividers move together along the arc.
    setTransform(part, step, part.offset - scrollPos, gap, scrollPos);
  });
}
function place(node, offset, kind, dir = 0, idx = -1) {
  placed.push({ node, offset, kind, dir, idx });
  render();
}
function relayout(step) {
  render(step);
}

// Drag on phones. A tap still picks a card; a drag turns the ring and then snaps to a card.
let drag = null;
let suppressClick = false;
let snapTimer = null;
// Phones: how far the bar turns per pixel of drag. Higher turns it further for the same swipe.
const DRAG_SENSITIVITY = 1.4;
function spacingPx() {
  return ARCH_RADIUS * Math.sin(dockStep * (Math.PI / 180)) * dockScale;
}
function onDragMove(e) {
  if (!drag) return;
  const dx = e.clientX - drag.startX;
  if (!drag.moved && Math.abs(dx) < 6) return;
  if (!drag.moved) {
    drag.moved = true;
    suppressClick = true;
  }
  const now = performance.now();
  const dt = Math.max(1, now - drag.lastT);
  drag.velocity = (e.clientX - drag.lastX) / dt; // px per ms, recent movement
  drag.lastX = e.clientX;
  drag.lastT = now;
  scrollPos = Math.max(phoneMinScroll, Math.min(phoneMaxScroll, drag.startScroll - dx * DRAG_SENSITIVITY / spacingPx()));
  render();
}
function onDragEnd() {
  window.removeEventListener('pointermove', onDragMove);
  window.removeEventListener('pointerup', onDragEnd);
  window.removeEventListener('pointercancel', onDragEnd);
  if (!drag) return;
  const moved = drag.moved;
  drag = null;
  if (moved) {
    // A quick flick carries the bar a little further before it settles on a card.
    const flick = drag.velocity * 180 * DRAG_SENSITIVITY / spacingPx();
    const from = scrollPos - flick;
    const candidates = [phoneMinScroll, phoneMaxScroll, Math.round(from)];
    const inRange = candidates.filter((c) => c >= phoneMinScroll - 1e-6 && c <= phoneMaxScroll + 1e-6);
    snapTo(inRange.reduce((a, b) => (Math.abs(b - from) < Math.abs(a - from) ? b : a)));
  }
}
function snapTo(target) {
  const host = document.getElementById('dock');
  host.classList.add('is-snapping');
  scrollPos = target;
  render();
  clearTimeout(snapTimer);
  snapTimer = setTimeout(() => host.classList.remove('is-snapping'), 460);
}
// Phones: turns the bar toward Brahman, the same as tapping a Brahman-side icon. Used by the journey on Vishaya.
export function turnToBrahman() {
  if (PHONE.matches && Math.abs(scrollPos - phoneMaxScroll) > 0.01) snapTo(phoneMaxScroll);
}
// Phones: when the bar has been turned toward Brahman, bring Atman back into view.
function backToAtman() {
  if (PHONE.matches && scrollPos > phoneMinScroll + 0.01) snapTo(phoneMinScroll);
}
// True when more than half of the Brahman card is on screen.
function brahmanVisible() {
  const el = document.querySelector('#dock-track [data-key="brahman"]');
  if (!el) return false;
  const r = el.getBoundingClientRect();
  const overlap = Math.min(r.right, window.innerWidth) - Math.max(r.left, 0);
  return overlap > r.width / 2;
}
function startDrag(e) {
  if (!PHONE.matches || e.button > 0) return;
  suppressClick = false;
  drag = { startX: e.clientX, startScroll: scrollPos, moved: false, lastX: e.clientX, lastT: performance.now(), velocity: 0 };
  window.addEventListener('pointermove', onDragMove);
  window.addEventListener('pointerup', onDragEnd);
  window.addEventListener('pointercancel', onDragEnd);
}

// Moves the progress line and its orb to `frac` (0 to 1) along the arc.
let progressPath = null;
let progressOrb = null;
let progressLen = 0;
export function setDockProgress(frac) {
  if (!progressPath) {
    const host = document.getElementById('dock');
    if (!host) return;
    progressPath = host.querySelector('#dock-progress');
    progressOrb = host.querySelector('#dock-orb');
    progressLen = progressPath.getTotalLength();
    progressPath.style.strokeDasharray = progressLen;
  }
  const drawn = progressLen * Math.max(0, Math.min(1, frac));
  progressPath.style.strokeDashoffset = progressLen - drawn;
  const pt = progressPath.getPointAtLength(drawn);
  progressOrb.setAttribute('cx', pt.x);
  progressOrb.setAttribute('cy', pt.y);
}

// Highlights the card for `key` (null for none) and moves the progress line to it.
export function setDockActive(key) {
  const host = document.getElementById('dock');
  if (!host) return;
  host.querySelectorAll('.item-card').forEach((card) => {
    card.classList.toggle('active', card.dataset.key === key);
  });
  const idx = DOCK_KEYS.indexOf(key);
  setDockProgress(idx < 0 ? 0 : (idx + 1) / DOCK_KEYS.length);
}
