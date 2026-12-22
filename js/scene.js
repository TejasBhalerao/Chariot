import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** Camera eye and look-at point for each lesson (scene units). */
export const VIEWS = {
  atman: { eye: [0.0, 3.0, 2.6], look: [0.0, 2.4, 0.4] },
  sharira: { eye: [4.2, 3.6, 4.6], look: [0.0, 1.5, 0.0] },
  buddhi: { eye: [1.5, 3.1, 0.6], look: [0.0, 2.4, -1.05] },
  manas: { eye: [3.1, 3.6, 1.6], look: [0.0, 2.0, -4.2] },
  indriyas: { eye: [4.6, 2.4, 1.0], look: [0.0, 1.6, -5.85] },
  vishaya: { eye: [6.5, 4.5, -2.0], look: [0.0, 0.2, -14.0] },
  samsara: { eye: [-4.2, 2.6, 2.4], look: [-1.98, 1.04, 0.0] },
  moksha: { eye: [0.0, 6.0, -58.0], look: [0.0, 10.0, -145.0] },
  brahman: { eye: [0.0, 10.0, 18.0], look: [0.0, 1.5, -6.0] },
};

/** Landing view: the rider's own seat, looking down the road toward the horses. */
export const POV = { eye: [0.0, 2.7, 1.45], look: [0.0, 2.05, -9.0] };

/** Roadside milestones repeat every LOOP_LENGTH units: one samsara cycle. */
const LOOP_LENGTH = 168;

const DAY = {
  bg: 0xdcb07a, fog: 0xdcb07a, fogDensity: 0.011,
  hemiSky: 0xfff1d4, hemiGround: 0x7a5430, hemi: 0.95,
  sunColor: 0xffd28a, sun: 1.85, rim: 0.65, exposure: 1.0, env: 1.0,
};
const NIGHT = {
  bg: 0x080d1c, fog: 0x12193a, fogDensity: 0.014,
  hemiSky: 0x7b8fcc, hemiGround: 0x1d2236, hemi: 0.42,
  sunColor: 0xa8bcf2, sun: 0.4, rim: 0.18, exposure: 0.85, env: 0.5,
};

const BRAHMAN_GLOW = new THREE.Color(0xfff1c0);

const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

function makeCanvasTexture(draw, repeatX, repeatY) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Builds the chariot scene inside `container`.
 * onPick(key | null) fires when the user clicks a 3D part (or empty space).
 * onCycle(n) fires when the journey completes another samsara cycle.
 */
export function createScene(container, { onPick = () => {}, onCycle = () => {} } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(DAY.bg);
  scene.fog = new THREE.FogExp2(DAY.fog, DAY.fogDensity);

  // Image-based lighting so gold and wood read as physical materials.
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 400);
  camera.position.set(...POV.eye);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI / 2 - 0.03;
  controls.minDistance = 1.2;
  controls.maxDistance = 220;
  controls.target.set(...POV.look);
  controls.update();

  // ---- Lights -----------------------------------------------------------
  const hemi = new THREE.HemisphereLight(DAY.hemiSky, DAY.hemiGround, DAY.hemi);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(DAY.sunColor, DAY.sun);
  sun.position.set(16, 24, -60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 200 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0xf6c289, DAY.rim);
  rim.position.set(10, 10, 16);
  scene.add(rim);

  const cDay = { bg: new THREE.Color(DAY.bg), fog: new THREE.Color(DAY.fog), hemiSky: new THREE.Color(DAY.hemiSky), hemiGround: new THREE.Color(DAY.hemiGround), sun: new THREE.Color(DAY.sunColor) };
  const cNight = { bg: new THREE.Color(NIGHT.bg), fog: new THREE.Color(NIGHT.fog), hemiSky: new THREE.Color(NIGHT.hemiSky), hemiGround: new THREE.Color(NIGHT.hemiGround), sun: new THREE.Color(NIGHT.sunColor) };

  // ---- Materials --------------------------------------------------------
  const woodTex = makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#5c3419';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 200; i++) {
      const y = Math.random() * s;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(30,15,6,0.35)' : 'rgba(120,70,32,0.3)';
      ctx.lineWidth = 1 + Math.random() * 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y + (Math.random() - 0.5) * 4);
      ctx.stroke();
    }
  }, 2, 2);
  const wood = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72, metalness: 0.08 });

  const gold = new THREE.MeshStandardMaterial({ color: 0xe0b54a, metalness: 1.0, roughness: 0.28 });

  const groundTex = makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#b99061';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(92,66,38,0.2)' : 'rgba(228,194,142,0.22)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 5, 2 + Math.random() * 5);
    }
  }, 26, 26);
  const ground = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95, metalness: 0 });

  const roadTex = makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#9e7448';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(65,45,24,0.4)';
    ctx.fillRect(s * 0.25, 0, 18, s);
    ctx.fillRect(s * 0.69, 0, 18, s);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(72,48,26,0.2)' : 'rgba(232,196,144,0.2)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 3, 4 + Math.random() * 10);
    }
  }, 1, 24);
  const road = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.92, metalness: 0 });

  const silk = new THREE.MeshStandardMaterial({ color: 0xeeb319, roughness: 0.45, metalness: 0.15, side: THREE.DoubleSide });
  const horseMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.46, metalness: 0.04 });
  const maneMat = new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 0.8 });
  const saddleMat = new THREE.MeshStandardMaterial({ color: 0x9c281f, roughness: 0.7 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x2c241e });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x35688c, roughness: 0.48, metalness: 0.05 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x7d231e, roughness: 0.8 });
  const reinMat = new THREE.MeshStandardMaterial({ color: 0xc99c38, roughness: 0.48, metalness: 0.35 });
  const saffronMat = new THREE.MeshStandardMaterial({ color: 0xe6641c, roughness: 0.65, side: THREE.DoubleSide });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b2615 });
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x8b6743, roughness: 1 });
  const flagA = new THREE.MeshStandardMaterial({ color: 0xc24822, roughness: 0.8, side: THREE.DoubleSide });
  const flagB = new THREE.MeshStandardMaterial({ color: 0xd98424, roughness: 0.8, side: THREE.DoubleSide });
  const featherMat = new THREE.MeshStandardMaterial({ color: 0x00bfa5, emissive: 0x004d40, emissiveIntensity: 0.45 });

  // ---- Environment ------------------------------------------------------
  const ground3d = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), ground);
  ground3d.rotation.x = -Math.PI / 2;
  ground3d.receiveShadow = true;
  scene.add(ground3d);

  // Clickable parts: every mesh with a partKey can be picked.
  const clickables = [];
  function tag(obj, partKey) {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.userData.partKey = partKey;
        clickables.push(child);
      }
    });
  }

  const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 360), road);
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.y = 0.02;
  roadMesh.receiveShadow = true;
  scene.add(roadMesh);
  tag(roadMesh, 'vishaya');

  // Moksha: the golden sun on the horizon. Kept free of fog so it always shines.
  const sunOrb = new THREE.Mesh(
    new THREE.SphereGeometry(12, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false })
  );
  sunOrb.position.set(0, 10, -145);
  scene.add(sunOrb);
  tag(sunOrb, 'moksha');

  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(22, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xffca63, transparent: true, opacity: 0.25, fog: false, depthWrite: false })
  );
  halo.position.set(0, 10, -145);
  scene.add(halo);
  tag(halo, 'moksha');

  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2;
    const r = 120 + (i % 3) * 18;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(28 + (i % 4) * 8, 16 + (i % 3) * 7, 10), hillMat);
    hill.position.set(Math.cos(angle) * r, 4, Math.sin(angle) * r - 15);
    scene.add(hill);
  }

  // Roadside milestones: the samsara loop.
  const milestones = [];
  for (let i = 0; i < 28; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const prop = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.6, 6), poleMat);
    pole.position.y = 2.3;
    prop.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.72), i % 3 === 0 ? flagB : flagA);
    flag.position.set(0.7, 4.1, 0);
    prop.add(flag);
    prop.position.set(side * (9.5 + (i % 5) * 4.2), 0, -i * 6 + 20);
    scene.add(prop);
    milestones.push(prop);
  }

  // Dust motes drifting past.
  const dustCount = 400;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 44;
    dustPos[i * 3 + 1] = Math.random() * 7 + 0.2;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 90 - 20;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0xf7dbb0, size: 0.24, transparent: true, opacity: 0.55, depthWrite: false })
  );
  scene.add(dust);

  // Stars for night mode.
  const starPos = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) {
    const u = Math.random() * 2 - 1;
    const phi = Math.random() * Math.PI * 2;
    const r = 250;
    const s = Math.sqrt(1 - u * u);
    starPos[i * 3] = r * s * Math.cos(phi);
    starPos[i * 3 + 1] = Math.abs(r * u) + 8;
    starPos[i * 3 + 2] = r * s * Math.sin(phi);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
  scene.add(new THREE.Points(starGeo, starMat));

  // ---- Chariot ----------------------------------------------------------
  const chariot = new THREE.Group();
  scene.add(chariot);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.28, 3.8), wood);
  floor.position.set(0, 1.05, 0);
  floor.castShadow = true;
  floor.receiveShadow = true;
  chariot.add(floor);
  tag(floor, 'sharira');

  const floorTrim = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.1, 3.92), gold);
  floorTrim.position.set(0, 1.15, 0);
  chariot.add(floorTrim);
  tag(floorTrim, 'sharira');

  const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.95, 0.18), wood);
  frontPanel.position.set(0, 1.65, -1.78);
  frontPanel.castShadow = true;
  chariot.add(frontPanel);
  tag(frontPanel, 'sharira');

  const frontRail = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.14, 0.26), gold);
  frontRail.position.set(0, 2.2, -1.78);
  chariot.add(frontRail);
  tag(frontRail, 'sharira');

  [-1.7, 1.7].forEach((x) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 3.65), wood);
    wall.position.set(x, 1.65, 0);
    wall.castShadow = true;
    chariot.add(wall);
    tag(wall, 'sharira');

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 3.78), gold);
    topRail.position.set(x, 2.2, 0);
    chariot.add(topRail);
    tag(topRail, 'sharira');
  });

  [[-1.7, -1.78], [1.7, -1.78], [-1.7, 1.78], [1.7, 1.78]].forEach(([x, z]) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.4, 12), gold);
    pillar.position.set(x, 1.75, z);
    pillar.castShadow = true;
    chariot.add(pillar);
    tag(pillar, 'sharira');

    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), gold);
    knob.position.set(x, 2.48, z);
    chariot.add(knob);
  });

  const banners = [];
  [-1.7, 1.7].forEach((x) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 3.6, 10), gold);
    pole.position.set(x, 3.8, 1.78);
    chariot.add(pole);

    const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.72, 12, 3), saffronMat);
    banner.position.set(x, 5.15, 2.65);
    banner.rotation.y = Math.PI / 2;
    chariot.add(banner);
    banners.push(banner);
  });

  const yokeMain = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 10), wood);
  yokeMain.rotation.x = Math.PI / 2;
  yokeMain.position.set(0, 1.15, -3.7);
  chariot.add(yokeMain);

  const yokeCross = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5.8, 10), gold);
  yokeCross.rotation.z = Math.PI / 2;
  yokeCross.position.set(0, 1.4, -5.2);
  chariot.add(yokeCross);

  // Spoked wheels: the turning wheel is the samsara cycle.
  const spokeGeo = new THREE.CylinderGeometry(0.032, 0.045, 2.0, 8);
  const rimGeo = new THREE.TorusGeometry(1.02, 0.1, 12, 28);
  const hubGeo = new THREE.CylinderGeometry(0.22, 0.24, 0.36, 14);
  function createWheel(x) {
    const g = new THREE.Group();
    const rimMesh = new THREE.Mesh(rimGeo, gold);
    rimMesh.rotation.y = Math.PI / 2;
    rimMesh.castShadow = true;
    g.add(rimMesh);
    for (let i = 0; i < 6; i++) {
      const spoke = new THREE.Mesh(spokeGeo, wood);
      spoke.rotation.x = (i * Math.PI) / 6;
      g.add(spoke);
    }
    const hub = new THREE.Mesh(hubGeo, gold);
    hub.rotation.z = Math.PI / 2;
    g.add(hub);
    g.position.set(x, 1.04, 0);
    tag(g, 'samsara');
    return g;
  }
  const leftWheel = createWheel(-1.98);
  const rightWheel = createWheel(1.98);
  chariot.add(leftWheel, rightWheel);

  // Atman: Arjuna's Gandiva bow and quiver.
  const bowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.3, 2.25, 0.72),
    new THREE.Vector3(-0.65, 2.58, 0.26),
    new THREE.Vector3(0.0, 2.66, 0.18),
    new THREE.Vector3(0.65, 2.58, 0.26),
    new THREE.Vector3(1.3, 2.25, 0.72),
  ]);
  const bow = new THREE.Mesh(new THREE.TubeGeometry(bowCurve, 28, 0.052, 10, false), gold);
  bow.castShadow = true;
  chariot.add(bow);
  tag(bow, 'atman');

  const stringGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-1.3, 2.25, 0.72),
    new THREE.Vector3(1.3, 2.25, 0.72),
  ]);
  chariot.add(new THREE.Line(stringGeo, new THREE.LineBasicMaterial({ color: 0xf7e7be })));

  const quiver = new THREE.Group();
  quiver.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.85, 12), wood));
  const fletchMat = new THREE.MeshBasicMaterial({ color: 0xf5f0e6 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 6), gold);
    shaft.position.set(Math.cos(a) * 0.07, 0.55, Math.sin(a) * 0.07);
    quiver.add(shaft);
    const fletch = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 4), fletchMat);
    fletch.position.set(Math.cos(a) * 0.07, 0.82, Math.sin(a) * 0.07);
    quiver.add(fletch);
  }
  quiver.position.set(1.42, 1.95, 0.95);
  quiver.rotation.z = -0.22;
  chariot.add(quiver);
  tag(quiver, 'atman');

  // Buddhi: Krishna, the charioteer.
  const krishna = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.75), seatMat);
  seat.position.set(0, 1.28, -1.05);
  krishna.add(seat);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 1.05, 16), silk);
  torso.position.set(0, 1.82, -1.05);
  torso.castShadow = true;
  krishna.add(torso);

  [-0.4, 0.4].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.68, 10), skinMat);
    arm.position.set(side, 2.02, -1.32);
    arm.rotation.x = Math.PI / 2.6;
    arm.rotation.z = side > 0 ? 0.25 : -0.25;
    krishna.add(arm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), skinMat);
    hand.position.set(side * 0.75, 2.06, -1.6);
    krishna.add(hand);
  });

  const shawl = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.08, 10, 22), silk);
  shawl.position.set(0, 2.15, -1.05);
  shawl.rotation.x = Math.PI / 2.2;
  krishna.add(shawl);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), skinMat);
  head.position.set(0, 2.52, -1.05);
  head.castShadow = true;
  krishna.add(head);

  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.14, 14), gold);
  crownBase.position.set(0, 2.74, -1.05);
  krishna.add(crownBase);

  const crownPeak = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.44, 12), gold);
  crownPeak.position.set(0, 3.0, -1.05);
  krishna.add(crownPeak);

  const feather = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), featherMat);
  feather.scale.set(0.75, 1.35, 0.4);
  feather.position.set(0.1, 3.24, -1.0);
  feather.rotation.z = -0.3;
  krishna.add(feather);

  tag(krishna, 'buddhi');
  chariot.add(krishna);

  // Indriyas: four horses. Manas: the reins joining charioteer to horses.
  const horses = [];
  const reinCurves = [];
  const reinMeshes = [];
  const horseBaseX = [-2.55, -0.88, 0.88, 2.55];
  const hoofGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.14, 8);
  const legGeo = new THREE.CylinderGeometry(0.075, 0.055, 1.15, 8);

  horseBaseX.forEach((x, idx) => {
    const h = new THREE.Group();

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 1.65, 12), horseMat);
    body.rotation.x = Math.PI / 2;
    body.position.y = 1.5;
    body.castShadow = true;
    h.add(body);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 12), horseMat);
    chest.position.set(0, 1.52, -0.78);
    h.add(chest);

    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 12), horseMat);
    haunch.position.set(0, 1.52, 0.78);
    h.add(haunch);

    const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.34, 0.85), saddleMat);
    blanket.position.set(0, 1.72, 0.05);
    h.add(blanket);

    const harness = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.035, 8, 14), gold);
    harness.position.set(0, 1.52, -0.75);
    h.add(harness);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.98, 10), horseMat);
    neck.position.set(0, 2.08, -1.02);
    neck.rotation.x = 0.52;
    neck.castShadow = true;
    h.add(neck);

    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.22), maneMat);
    mane.position.set(0, 2.18, -0.82);
    mane.rotation.x = 0.52;
    h.add(mane);

    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.74), horseMat);
    headMesh.position.set(0, 2.48, -1.38);
    headMesh.rotation.x = 0.25;
    h.add(headMesh);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.95, 8), maneMat);
    tail.position.set(0, 1.38, 1.28);
    tail.rotation.x = 0.65;
    h.add(tail);

    const legs = [];
    [[-0.22, -0.68], [0.22, -0.68], [-0.22, 0.68], [0.22, 0.68]].forEach(([lx, lz]) => {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 1.3, lz);
      const leg = new THREE.Mesh(legGeo, horseMat);
      leg.position.y = -0.58;
      leg.castShadow = true;
      pivot.add(leg);
      const hoof = new THREE.Mesh(hoofGeo, hoofMat);
      hoof.position.y = -1.16;
      pivot.add(hoof);
      h.add(pivot);
      legs.push(pivot);
    });

    h.userData = { legs, baseX: x };
    h.position.set(x, 0, -5.85);
    tag(h, 'indriyas');
    chariot.add(h);
    horses.push(h);

    const startX = idx < 2 ? -0.3 : 0.3;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(startX, 2.06, -1.6),
      new THREE.Vector3((startX + x) * 0.5, 1.75, -4.0),
      new THREE.Vector3(x, 2.38, -6.9)
    );
    const reinMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.035, 6, false), reinMat);
    tag(reinMesh, 'manas');
    chariot.add(reinMesh);
    reinCurves.push(curve);
    reinMeshes.push(reinMesh);
  });

  // Materials that Brahman can light up (anything with an emissive channel).
  const brahmanMats = new Set();
  scene.traverse((o) => {
    if (o.isMesh && o.material && o.material.emissive && !brahmanMats.has(o.material)) {
      o.material.userData.baseEmissive = o.material.emissive.clone();
      brahmanMats.add(o.material);
    }
  });

  // ---- Camera flights ---------------------------------------------------
  let tween = null;
  function startTween(eye, look, seconds) {
    tween = {
      fromPos: camera.position.clone(),
      fromTarget: controls.target.clone(),
      toPos: new THREE.Vector3(...eye),
      toTarget: new THREE.Vector3(...look),
      t0: performance.now(),
      dur: seconds * 1000,
    };
  }
  controls.addEventListener('start', () => { tween = null; });

  // ---- Interaction -----------------------------------------------------
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const dom = renderer.domElement;
  const downAt = { x: 0, y: 0 };

  function pickAt(e) {
    const rect = dom.getBoundingClientRect();
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(clickables, false);
    return hits.length ? hits[0].object.userData.partKey : null;
  }

  dom.addEventListener('pointerdown', (e) => {
    downAt.x = e.clientX;
    downAt.y = e.clientY;
  });
  dom.addEventListener('pointermove', (e) => {
    dom.style.cursor = pickAt(e) ? 'pointer' : 'grab';
  });
  dom.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) return; // was a drag
    onPick(pickAt(e));
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // ---- State and loop --------------------------------------------------
  const state = {
    paused: false,
    wildTarget: 0,   // 0 = controlled mind, 1 = uncontrolled senses
    wild: 0,
    speed: 11,
    levelTarget: 0,  // 0 = day, 1 = night
    level: 0,
    brahmanTarget: 0,
    brahman: 0,
    distance: 0,
    cycle: 1,
    anim: 0,         // animation clock; freezes while paused
  };
  const tmpGlow = new THREE.Color();

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const ease = (rate) => Math.min(1, dt * rate);

    const speedTarget = state.paused ? 0 : lerp(11, 23, state.wildTarget);
    state.speed += (speedTarget - state.speed) * ease(4);
    state.wild += (state.wildTarget - state.wild) * ease(3);
    state.level += (state.levelTarget - state.level) * ease(2.5);
    state.brahman += (state.brahmanTarget - state.brahman) * ease(3);
    if (!state.paused) state.anim += dt;

    const t = state.anim;
    const step = state.speed * dt * 60; // distance per frame, normalised to 60 fps
    const w = state.wild;

    // Road and ground scroll.
    roadTex.offset.y -= step * 0.004;
    groundTex.offset.y -= step * 0.0036;

    // Milestones and dust drift, and the samsara cycle counter.
    state.distance += step * 0.035;
    milestones.forEach((p) => {
      p.position.z += step * 0.035;
      if (p.position.z > 24) p.position.z -= LOOP_LENGTH;
    });
    const cycle = Math.floor(state.distance / LOOP_LENGTH) + 1;
    if (cycle !== state.cycle) {
      state.cycle = cycle;
      onCycle(cycle);
    }

    const dp = dust.geometry.attributes.position.array;
    for (let i = 2; i < dp.length; i += 3) {
      dp[i] += step * 0.045;
      if (dp[i] > 20) dp[i] = -70;
    }
    dust.geometry.attributes.position.needsUpdate = true;

    // Banners ripple; faster when the senses are unbridled.
    const waveFreq = lerp(6.5, 13, w);
    banners.forEach((b, bi) => {
      const pos = b.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const u = pos.getX(i);
        pos.setZ(i, Math.sin(t * waveFreq - u * 3.8 + bi) * (0.08 + (u + 0.85) * 0.14));
      }
      pos.needsUpdate = true;
    });

    leftWheel.rotation.x -= step * 0.015;
    rightWheel.rotation.x -= step * 0.015;

    // Horses, legs and reins.
    horses.forEach((h, i) => {
      const phase = t * lerp(8.2, 14.5, w) + i * 0.7;
      const baseX = h.userData.baseX;
      h.position.y = lerp(Math.sin(phase) * 0.11, Math.abs(Math.sin(phase)) * 0.34, w);
      h.position.x = lerp(baseX, baseX + Math.sin(t * 4.5 + i * 2.1) * 0.9, w);
      h.rotation.y = Math.sin(t * 3.6 + i) * 0.35 * w;
      h.rotation.x = lerp(Math.cos(phase) * 0.04, -0.08 + Math.cos(phase) * 0.12, w);

      const legs = h.userData.legs;
      legs[0].rotation.x = Math.sin(phase) * 0.55;
      legs[1].rotation.x = Math.sin(phase + 0.4) * 0.55;
      legs[2].rotation.x = -Math.sin(phase) * 0.55;
      legs[3].rotation.x = -Math.sin(phase + 0.4) * 0.55;

      const startX = i < 2 ? -0.3 : 0.3;
      const c = reinCurves[i];
      c.v0.set(startX, 2.06, -1.6);
      c.v1.set((startX + h.position.x) * 0.5, lerp(1.72, 2.05, w), -4.0);
      c.v2.set(h.position.x, 2.38 + h.position.y, -6.95);
      reinMeshes[i].geometry.dispose();
      reinMeshes[i].geometry = new THREE.TubeGeometry(c, 12, 0.035, 6, false);
    });

    // Chariot sways only when the senses are unbridled.
    chariot.position.x = Math.sin(t * 2.7) * 1.55 * w;
    chariot.rotation.z = Math.sin(t * 5.2) * 0.065 * w;

    // Day and night blend.
    const L = state.level;
    scene.background.copy(cDay.bg).lerp(cNight.bg, L);
    scene.fog.color.copy(cDay.fog).lerp(cNight.fog, L);
    scene.fog.density = lerp(DAY.fogDensity, NIGHT.fogDensity, L) * (1 + w * 0.35);
    hemi.color.copy(cDay.hemiSky).lerp(cNight.hemiSky, L);
    hemi.groundColor.copy(cDay.hemiGround).lerp(cNight.hemiGround, L);
    hemi.intensity = lerp(DAY.hemi, NIGHT.hemi, L);
    sun.color.copy(cDay.sun).lerp(cNight.sun, L);
    sun.intensity = lerp(DAY.sun, NIGHT.sun, L);
    rim.intensity = lerp(DAY.rim, NIGHT.rim, L);
    renderer.toneMappingExposure = lerp(DAY.exposure, NIGHT.exposure, L);
    scene.environmentIntensity = lerp(DAY.env, NIGHT.env, L);
    starMat.opacity = 0.9 * L;

    // Brahman: a shared warm glow across every lit surface, gently pulsing.
    const B = state.brahman;
    const pulse = 0.6 + 0.4 * Math.sin(now / 1000 * 1.3);
    brahmanMats.forEach((m) => {
      tmpGlow.copy(BRAHMAN_GLOW).multiplyScalar(B * 0.13 * pulse);
      m.emissive.copy(m.userData.baseEmissive).add(tmpGlow);
    });

    // Camera flights, then orbit controls.
    if (tween) {
      const p = Math.min(1, (now - tween.t0) / tween.dur);
      const e = easeInOut(p);
      camera.position.lerpVectors(tween.fromPos, tween.toPos, e);
      controls.target.lerpVectors(tween.fromTarget, tween.toTarget, e);
      if (p >= 1) tween = null;
    }
    controls.update();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);

  return {
    focus(key) {
      const v = VIEWS[key];
      if (v) startTween(v.eye, v.look, 1.6);
    },
    reset() {
      startTween(POV.eye, POV.look, 1.2);
    },
    setMode(mode) {
      state.wildTarget = mode === 'uncontrolled' ? 1 : 0;
    },
    setPaused(paused) {
      state.paused = !!paused;
    },
    setBrahman(on) {
      state.brahmanTarget = on ? 1 : 0;
    },
    setTheme(theme) {
      state.levelTarget = theme === 'dark' ? 1 : 0;
    },
  };
}
