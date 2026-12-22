import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LESSONS, LESSON_INDEX } from './content.js';

const $ = (id) => document.getElementById(id);
const THEME_KEY = 'ratha-kalpana-theme';
const MODEL_URL = 'images/chariot.glb';

/*
 * Where each part sits on the model, written in the model's own space as
 * [x, y, z]: x across the chariot, y from the horses (-) to the canopy (+),
 * z up from the ground. Tune these here if a point sits in the wrong place.
 */
const ANCHORS = {
  atman: [0.0, 0.30, 0.80],     // the rider in the chariot (Arjuna)
  buddhi: [0.0, -0.05, 0.78],   // the charioteer's seat (Krishna)
  manas: [0.0, -0.35, 0.62],    // the reins
  indriyas: [0.0, -0.75, 0.45], // the horses
  sharira: [0.0, 0.20, 0.45],   // the chariot body
  samsara: [-0.30, 0.10, 0.30], // the wheel
  vishaya: [0.0, -1.60, 0.02],  // the road ahead
  moksha: [0.0, 0.25, 1.20],    // the canopy, the destination
  brahman: [0.0, 0.0, 1.45],    // above it all, pervading
};

// Landing view: from behind the rider's seat, looking over the horses.
const HOME = { pos: [0.0, 1.0, -2.9], target: [0.0, 0.55, 0.0] };

const COLORS = {
  light: { bg: 0xefe2c4, ground: 0xd9bb8c },
  dark: { bg: 0x15100a, ground: 0x3a2c1e },
};

let theme = 'light';
let openKey = null;
let model = null;
const spots = [];

/* ---- Scene ----------------------------------------------------------- */

const stage = $('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
stage.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.05, 100);

scene.add(new THREE.HemisphereLight(0xfff3d8, 0x6b4a2a, 1.7));
const sun = new THREE.DirectionalLight(0xffe2b0, 2.4);
sun.position.set(3, 5, 2);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(14, 64),
  new THREE.MeshStandardMaterial({ roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 1.2;
controls.maxDistance = 7;
controls.maxPolarAngle = Math.PI * 0.49; // stay above the ground
controls.enablePan = false;

function resetView() {
  camera.position.set(...HOME.pos);
  controls.target.set(...HOME.target);
  controls.update();
}

/* ---- Theme ----------------------------------------------------------- */

function setTheme(next) {
  theme = next;
  document.documentElement.dataset.theme = next;
  localStorage.setItem(THEME_KEY, next);
  scene.background = new THREE.Color(COLORS[next].bg);
  ground.material.color.setHex(COLORS[next].ground);
  $('btn-theme').setAttribute('aria-label', next === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
}

/* ---- Numbered points ------------------------------------------------- */

// Model space (x, y forward-back, z up) -> three.js space (y up).
function toScene([x, y, z]) {
  return new THREE.Vector3(x, z, -y);
}

function buildSpots() {
  LESSONS.forEach((L, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'spot';
    b.textContent = String(i + 1);
    b.setAttribute('aria-label', `${L.name}: ${L.english}`);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleTip(L.key, b);
    });
    $('points').appendChild(b);
    spots.push({ key: L.key, el: b, pos: toScene(ANCHORS[L.key]) });
  });
}

const _v = new THREE.Vector3();
function placeSpots() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  for (const s of spots) {
    _v.copy(s.pos).project(camera);
    const visible = _v.z < 1 && _v.x > -1.05 && _v.x < 1.05 && _v.y > -1.05 && _v.y < 1.05;
    s.el.style.display = visible ? '' : 'none';
    if (!visible) continue;
    s.x = (_v.x + 1) / 2 * w;
    s.y = (1 - _v.y) / 2 * h;
    s.el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`;
  }
  if (openKey) positionTip();
}

/* ---- Tooltip: opens only when a numbered point is clicked ------------ */

function fillTip(L) {
  $('tip-tag').textContent = `Part ${LESSON_INDEX[L.key] + 1} of ${LESSONS.length}`;
  $('tip-title').textContent = L.name;
  $('tip-sub').textContent = L.english;
  $('tip-role').textContent = L.role;
  $('tip-body').textContent = L.teaching;
  $('tip-self').textContent = L.self;
  $('tip-world').textContent = L.world;
  $('tip-quote').textContent = `“${L.quote.text}” — ${L.quote.source}`;
}

function openTip(key) {
  fillTip(LESSONS[LESSON_INDEX[key]]);
  openKey = key;
  $('tooltip').hidden = false;
  spots.forEach((s) => s.el.classList.toggle('open', s.key === key));
  positionTip();
}

function positionTip() {
  const spot = spots.find((s) => s.key === openKey);
  const tip = $('tooltip');
  if (!spot || spot.x === undefined) return;
  const w = tip.offsetWidth;
  const h = tip.offsetHeight;
  let left = spot.x + 22;
  if (left + w > window.innerWidth - 12) left = spot.x - w - 22;
  left = Math.max(12, Math.min(left, window.innerWidth - w - 12));
  const top = Math.max(12, Math.min(spot.y - h / 2, window.innerHeight - h - 12));
  tip.style.left = `${left}px`;
  tip.style.top = `${top}px`;
}

function closeTip() {
  openKey = null;
  $('tooltip').hidden = true;
  spots.forEach((s) => s.el.classList.remove('open'));
}

function toggleTip(key) {
  if (openKey === key) return closeTip();
  openTip(key);
}

/* ---- Input ----------------------------------------------------------- */

function bindControls() {
  $('btn-theme').addEventListener('click', () => setTheme(theme === 'dark' ? 'light' : 'dark'));
  $('btn-reset').addEventListener('click', () => { closeTip(); resetView(); });
  $('tip-close').addEventListener('click', closeTip);

  // A press-and-release on the empty scene (no drag) closes the card.
  let press = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { press = { x: e.clientX, y: e.clientY }; });
  window.addEventListener('pointerup', (e) => {
    if (!press) return;
    const moved = Math.hypot(e.clientX - press.x, e.clientY - press.y);
    press = null;
    if (moved <= 6 && e.target === renderer.domElement) closeTip();
  });

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 'r') { closeTip(); resetView(); }
    else if (k === 't') setTheme(theme === 'dark' ? 'light' : 'dark');
    else if (k === 'Escape') closeTip();
    else return;
    e.preventDefault();
  });

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    closeTip();
  });
}

/* ---- Start ----------------------------------------------------------- */

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
  placeSpots();
}

function init() {
  const saved = localStorage.getItem(THEME_KEY);
  setTheme(saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

  renderer.setSize(window.innerWidth, window.innerHeight);
  buildSpots();
  bindControls();
  resetView();
  animate();

  const hideLoader = () => $('loader').classList.add('done');
  new GLTFLoader().load(
    MODEL_URL,
    (gltf) => {
      model = gltf.scene;
      scene.add(model);
      hideLoader();
    },
    undefined,
    (err) => {
      console.error(err);
      $('loader').querySelector('p').textContent = 'The chariot could not be loaded.';
    }
  );
}

init();
