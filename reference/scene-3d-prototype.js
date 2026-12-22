import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';

/** A real horse rig (three.js example asset). Falls back to no horses if it cannot load. */
const HORSE_URL = 'https://raw.githubusercontent.com/mrdoob/three.js/r170/examples/models/gltf/Horse.glb';

/** Camera eye and look-at point when a lesson is focused (scene units). */
export const VIEWS = {
  atman: { eye: [0.3, 2.9, 1.9], look: [0.0, 2.5, 0.2] },
  sharira: { eye: [4.4, 2.6, 2.6], look: [0.0, 1.7, -1.2] },
  buddhi: { eye: [1.6, 2.9, 0.4], look: [0.0, 2.2, -1.05] },
  manas: { eye: [2.8, 3.0, 0.4], look: [0.0, 2.1, -4.6] },
  indriyas: { eye: [4.8, 2.2, -1.6], look: [0.0, 1.6, -6.5] },
  vishaya: { eye: [6.0, 3.2, 7.0], look: [0.0, 0.4, -20.0] },
  samsara: { eye: [-4.6, 2.4, 1.8], look: [-1.98, 1.04, 0.0] },
  moksha: { eye: [0.0, 6.5, -40.0], look: [0.0, 9.0, -150.0] },
  brahman: { eye: [0.0, 8.0, -12.0], look: [0.0, 24.0, -140.0] },
};

/** Landing view: the rider's own seat, looking down the road over the charioteer. */
export const POV = { eye: [0.0, 2.6, 1.5], look: [0.0, 2.1, -9.0] };

/** Roadside milestones repeat every LOOP_LENGTH units: one samsara cycle. */
const LOOP_LENGTH = 168;
const SPEED = 11; // units per second along the road
const SUN_POS = new THREE.Vector3(0, 30, -140);

const DAY = {
  top: 0x7aa3c8, horizon: 0xf2d6a0, fog: 0xe6c48e, fogDensity: 0.0075,
  hemiSky: 0xfff1d4, hemiGround: 0x8a6238, hemi: 1.0,
  sunColor: 0xffdca0, sunGlow: 0xffd28a, sun: 2.1, rim: 0.5,
  exposure: 1.05, env: 1.0,
};
const NIGHT = {
  top: 0x050914, horizon: 0x16213f, fog: 0x101a36, fogDensity: 0.009,
  hemiSky: 0x7b8fcc, hemiGround: 0x1d2236, hemi: 0.45,
  sunColor: 0xa8bcf2, sunGlow: 0x8fa6e0, sun: 0.35, rim: 0.15,
  exposure: 0.9, env: 0.45,
};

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

/** Put a horse model in its pivot: stand on the ground, head toward -z (the road ahead). */
function fitHorse(model, pivot) {
  pivot.add(model);
  pivot.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  if (size.x > size.z) model.rotation.y = Math.PI / 2; // run the body along z

  model.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(model);
  const cz = (box.min.z + box.max.z) / 2;
  let sumF = 0, nF = 0, sumB = 0, nB = 0;
  const v = new THREE.Vector3();
  model.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 11) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      if (v.z > cz) { sumF += v.y; nF++; } else { sumB += v.y; nB++; }
    }
  });
  // The head end sits higher than the rump: if that is +z, turn the horse around.
  if (nF && nB && sumF / nF > sumB / nB) model.rotation.y += Math.PI;

  model.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(model);
  const length = Math.max(box.getSize(new THREE.Vector3()).x, box.getSize(new THREE.Vector3()).z);
  // Length 2.5 m; the rig is low-slung, so stretch it upward to a horse's height (~1.8 m).
  model.scale.setScalar(2.5 / length);
  model.scale.y *= 1.7;
  model.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(model);
  const c = box.getCenter(new THREE.Vector3());
  model.position.set(-c.x, -box.min.y, -c.z);
  model.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(model);
  return box;
}

/**
 * Builds the battlefield chariot scene inside `container`.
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
  scene.fog = new THREE.FogExp2(DAY.fog, DAY.fogDensity);

  // Image-based lighting so gold, wood and cloth read as physical materials.
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 1200);
  camera.position.set(...POV.eye);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI / 2 - 0.03;
  controls.minDistance = 1.2;
  controls.maxDistance = 320;
  controls.target.set(...POV.look);
  controls.update();

  // ---- Sky: warm haze at the horizon, blue above, a glow around the sun --
  const sunDir = SUN_POS.clone().normalize();
  const skyUniforms = {
    skyTop: { value: new THREE.Color(DAY.top) },
    skyHorizon: { value: new THREE.Color(DAY.horizon) },
    sunDir: { value: sunDir },
    sunGlow: { value: new THREE.Color(DAY.sunGlow) },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(600, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 skyTop; uniform vec3 skyHorizon; uniform vec3 sunDir; uniform vec3 sunGlow;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 c = mix(skyHorizon, skyTop, pow(h, 0.55));
          float s = max(dot(d, normalize(sunDir)), 0.0);
          c += sunGlow * (pow(s, 10.0) * 0.35 + pow(s, 120.0) * 0.5);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  );
  scene.add(sky);

  // ---- Lights -----------------------------------------------------------
  const hemi = new THREE.HemisphereLight(DAY.hemiSky, DAY.hemiGround, DAY.hemi);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(DAY.sunColor, DAY.sun);
  sun.position.set(8, 22, -40); // low and behind the chariot: long shadows toward the rider
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 120 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0xffe2b8, DAY.rim);
  rim.position.set(-4, 6, 10); // soft fill from the rider's side so faces are readable
  scene.add(rim);

  const cDay = {
    top: new THREE.Color(DAY.top), horizon: new THREE.Color(DAY.horizon), fog: new THREE.Color(DAY.fog),
    hemiSky: new THREE.Color(DAY.hemiSky), hemiGround: new THREE.Color(DAY.hemiGround),
    sun: new THREE.Color(DAY.sunColor), glow: new THREE.Color(DAY.sunGlow),
  };
  const cNight = {
    top: new THREE.Color(NIGHT.top), horizon: new THREE.Color(NIGHT.horizon), fog: new THREE.Color(NIGHT.fog),
    hemiSky: new THREE.Color(NIGHT.hemiSky), hemiGround: new THREE.Color(NIGHT.hemiGround),
    sun: new THREE.Color(NIGHT.sunColor), glow: new THREE.Color(NIGHT.sunGlow),
  };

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
  const wood = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.7, metalness: 0.05 });

  const gold = new THREE.MeshStandardMaterial({ color: 0xd9ad45, metalness: 1.0, roughness: 0.3 });

  const groundTex = makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#b8905f';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(92,66,38,0.22)' : 'rgba(230,196,144,0.22)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 4, 1 + Math.random() * 4);
    }
  }, 90, 90);
  const ground = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.97, metalness: 0 });

  const roadTex = makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#a07849';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(65,45,24,0.35)';
    ctx.fillRect(s * 0.02, 0, 6, s);
    ctx.fillRect(s * 0.97, 0, 6, s);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(72,48,26,0.2)' : 'rgba(232,196,144,0.2)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 3, 3 + Math.random() * 8);
    }
  }, 1, 24);
  const road = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.94, metalness: 0 });

  const silk = new THREE.MeshStandardMaterial({ color: 0xe9b012, roughness: 0.5, metalness: 0.1, side: THREE.DoubleSide });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x2f5f8e, roughness: 0.5, metalness: 0.02 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x7d231e, roughness: 0.8 });
  const reinMat = new THREE.MeshStandardMaterial({ color: 0xb98a32, roughness: 0.45, metalness: 0.35 });
  const saffronMat = new THREE.MeshStandardMaterial({ color: 0xd9531e, roughness: 0.65, side: THREE.DoubleSide });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b2615 });
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x9c7a52, roughness: 1 });
  const flagA = new THREE.MeshStandardMaterial({ color: 0xc24822, roughness: 0.8, side: THREE.DoubleSide });
  const flagB = new THREE.MeshStandardMaterial({ color: 0xd98424, roughness: 0.8, side: THREE.DoubleSide });
  const featherMat = new THREE.MeshStandardMaterial({ color: 0x00a68a, emissive: 0x004d40, emissiveIntensity: 0.4 });
  const stone = new THREE.MeshStandardMaterial({ color: 0xead8b2, roughness: 0.85 });
  const sunOrbMat = new THREE.MeshBasicMaterial({ color: 0xfff1c4, fog: false });

  // ---- Environment ------------------------------------------------------
  const ground3d = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), ground);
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
  roadMesh.position.set(0, 0.02, -150);
  roadMesh.receiveShadow = true;
  scene.add(roadMesh);
  tag(roadMesh, 'vishaya');

  // Brahman: the sun over the battlefield, the light that pervades everything.
  const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(12, 32, 32), sunOrbMat);
  sunOrb.position.copy(SUN_POS);
  scene.add(sunOrb);
  tag(sunOrb, 'brahman');

  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(26, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xffca63, transparent: true, opacity: 0.18, fog: false, depthWrite: false })
  );
  halo.position.copy(SUN_POS);
  scene.add(halo);
  tag(halo, 'brahman');

  // Distant hills.
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const r = 260 + (i % 3) * 25;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(40 + (i % 4) * 10, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), hillMat);
    hill.scale.y = 0.35 + (i % 3) * 0.1;
    hill.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r - 60);
    scene.add(hill);
  }

  // Moksha: the temple at the end of the road, the destination.
  const temple = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(12, 0.8, 8), stone);
  base.position.set(0, 0.4, -150);
  temple.add(base);
  [-4.2, 4.2].forEach((x) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, 9, 16), stone);
    pillar.position.set(x, 5.3, -150);
    pillar.castShadow = true;
    temple.add(pillar);
  });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(10.4, 1.0, 1.6), stone);
  lintel.position.set(0, 10.4, -150);
  lintel.castShadow = true;
  temple.add(lintel);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.4, 6.5, 4), gold);
  spire.position.set(0, 14.6, -150);
  spire.rotation.y = Math.PI / 4;
  temple.add(spire);
  scene.add(temple);
  tag(temple, 'moksha');

  // Battlefield armies: instanced figures in two lines along the road.
  const armyCount = 1300;
  const bodyGeo = new THREE.CapsuleGeometry(0.2, 0.85, 4, 8);
  const headGeo = new THREE.SphereGeometry(0.13, 10, 8);
  const helmGeo = new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const spearGeo = new THREE.CylinderGeometry(0.018, 0.018, 2.6, 5);
  const shieldGeo = new THREE.CircleGeometry(0.3, 14);
  const cloth = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  const skinTone = new THREE.MeshStandardMaterial({ color: 0x8a5a38, roughness: 0.8 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0xb08a3a, metalness: 0.7, roughness: 0.35 });
  const shaft = new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 0.9 });
  const shieldMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide });
  const bodies = new THREE.InstancedMesh(bodyGeo, cloth, armyCount);
  const heads = new THREE.InstancedMesh(headGeo, skinTone, armyCount);
  const helms = new THREE.InstancedMesh(helmGeo, bronze, armyCount);
  const spears = new THREE.InstancedMesh(spearGeo, shaft, armyCount);
  const shields = new THREE.InstancedMesh(shieldGeo, shieldMat, armyCount);
  const tunics = [0x8c2b1c, 0xb05a2a, 0x5d3a22, 0xd19a3e, 0x2c3e50, 0x7a1f14];
  const dummy = new THREE.Object3D();
  let armyIdx = 0;
  for (let z = -22; z > -150 && armyIdx < armyCount; z -= 3.0) {
    for (const side of [-1, 1]) {
      for (let x = 13; x < 42 && armyIdx < armyCount; x += 2.1) {
        if (Math.random() < 0.3) continue;
        const px = side * (x + (Math.random() - 0.5) * 0.7);
        const pz = z + (Math.random() - 0.5) * 0.8;
        const i = armyIdx++;
        const parts = [
          [bodies, 0, 0.92, 0, 1, 1, 1],
          [heads, 0, 1.66, 0, 1, 1, 1],
          [helms, 0, 1.72, 0, 1, 1, 1],
          [spears, 0.24, 1.3, 0, 1, 1, 1],
          [shields, -0.22, 1.0, 0.12, 1, 1, 1],
        ];
        parts.forEach(([mesh, ox, oy, oz]) => {
          dummy.position.set(px + ox, oy, pz + oz);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        });
        bodies.setColorAt(i, new THREE.Color(tunics[Math.floor(Math.random() * tunics.length)]));
        shields.setColorAt(i, new THREE.Color(Math.random() < 0.5 ? 0xb3261e : 0xd98424));
      }
    }
  }
  [bodies, heads, helms, spears, shields].forEach((m) => {
    m.count = armyIdx;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
  });

  // Army standards: tall poles with red and saffron banners.
  const standards = [];
  for (let i = 0; i < 26; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -20 - i * 5;
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 7, 6), poleMat);
    pole.position.y = 3.5;
    g.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.1, 8, 2), i % 3 === 0 ? flagB : flagA);
    flag.position.set(1.0, 6.2, 0);
    g.add(flag);
    g.position.set(side * (17 + (i % 4) * 4), 0, z);
    g.rotation.y = Math.random() * 0.4 - 0.2;
    scene.add(g);
    standards.push({ group: g, flag });
  }

  // Samsara: roadside milestones with flags, the wheel that loops.
  const milestones = [];
  for (let i = 0; i < 20; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const prop = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.6, 6), poleMat);
    pole.position.y = 2.3;
    prop.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.72), i % 3 === 0 ? flagB : flagA);
    flag.position.set(0.7, 4.1, 0);
    prop.add(flag);
    prop.position.set(side * (9.5 + (i % 5) * 4.2), 0, -i * 8 + 20);
    scene.add(prop);
    tag(prop, 'samsara');
    milestones.push(prop);
  }

  // Dust motes drifting past.
  const dustCount = 500;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 60;
    dustPos[i * 3 + 1] = Math.random() * 8 + 0.2;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 120 - 30;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0xf7dbb0, size: 0.22, transparent: true, opacity: 0.5, depthWrite: false })
  );
  scene.add(dust);

  // Stars for night mode.
  const starPos = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) {
    const u = Math.random() * 0.9 + 0.05;
    const phi = Math.random() * Math.PI * 2;
    const r = 500;
    const s = Math.sqrt(1 - u * u);
    starPos[i * 3] = r * s * Math.cos(phi);
    starPos[i * 3 + 1] = r * u;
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
    const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 6), gold);
    arrow.position.set(Math.cos(a) * 0.07, 0.55, Math.sin(a) * 0.07);
    quiver.add(arrow);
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

  // Indriyas: four horses, two abreast, in pivots placed before the chariot.
  const horseX = [-2.55, -0.88, 0.88, 2.55];
  const horsePivots = horseX.map((x) => {
    const pivot = new THREE.Group();
    pivot.userData.x = x;
    return pivot;
  });
  const mixers = [];

  // Manas: reins from the charioteer's hands to each horse's head. Built once the horses are fitted.
  const reinCurves = [];
  function buildReins() {
    const hands = [new THREE.Vector3(-0.75, 2.06, -1.6), new THREE.Vector3(0.75, 2.06, -1.6)];
    horsePivots.forEach((pivot, i) => {
      const hp = pivot.userData.headLocal;
      const end = new THREE.Vector3(pivot.userData.x + hp.x, hp.y, hp.z);
      const start = hands[i < 2 ? 0 : 1].clone();
      const mid = start.clone().lerp(end, 0.5);
      mid.y -= 0.22;
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.03, 6, false), reinMat);
      tag(mesh, 'manas');
      chariot.add(mesh);
      reinCurves.push(curve);
    });
  }

  // Anchors: invisible points that the labels point to.
  const anchor = {};
  function makeAnchor(key, parent, x, y, z) {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    anchor[key] = o;
  }
  makeAnchor('atman', chariot, 0, 2.66, 0.18);
  makeAnchor('sharira', chariot, 0, 1.75, -2.0);
  makeAnchor('buddhi', chariot, 0, 2.0, -1.05);
  makeAnchor('indriyas', chariot, 0, 1.9, -5.9);
  makeAnchor('samsara', leftWheel, 0, 0, 0);
  const vishayaAnchor = new THREE.Object3D();
  vishayaAnchor.position.set(0, 0.3, -16);
  scene.add(vishayaAnchor);
  anchor.vishaya = vishayaAnchor;
  const mokshaAnchor = new THREE.Object3D();
  mokshaAnchor.position.set(0, 12.5, -150);
  scene.add(mokshaAnchor);
  anchor.moksha = mokshaAnchor;
  const brahmanAnchor = new THREE.Object3D();
  brahmanAnchor.position.copy(SUN_POS);
  scene.add(brahmanAnchor);
  anchor.brahman = brahmanAnchor;
  // Manas anchor sits on the first rein; placed after the reins are built.
  const manasAnchor = new THREE.Object3D();
  chariot.add(manasAnchor);
  anchor.manas = manasAnchor;

  chariot.add(...horsePivots);

  // Load the horse rig. Until it arrives, the chariot stands without horses.
  new GLTFLoader().load(
    HORSE_URL,
    (gltf) => {
      horsePivots.forEach((pivot) => {
        const model = cloneRig(gltf.scene);
        const box = fitHorse(model, pivot);
        model.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = true;
          o.receiveShadow = true;
          const m = o.material.clone();
          m.map = null; // white horses, as in the chariot scene
          m.color.set(0xeee8dc);
          m.roughness = 0.55;
          o.material = m;
        });
        tag(model, 'indriyas');
        // Head: front of the horse at the top of its neck, in pivot space.
        pivot.userData.headLocal = new THREE.Vector3(0, box.max.y * 0.82, box.min.z);
        pivot.position.set(pivot.userData.x, 0, -5.85);
        pivot.userData.model = model;
        if (gltf.animations.length) {
          const mixer = new THREE.AnimationMixer(model);
          mixer.clipAction(gltf.animations[0]).play();
          mixers.push(mixer);
        }
      });
      buildReins();
      manasAnchor.position.copy(reinCurves[0].getPoint(0.5));
    },
    undefined,
    (err) => console.warn('The horse model did not load; the chariot stands without horses.', err)
  );

  // Materials that the day and night blend should reach.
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
  const state = { level: 0, levelTarget: 0, distance: 0, cycle: 1, t: 0 };
  const tmpV = new THREE.Vector3();
  const sunOrbColor = new THREE.Color();

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    state.t += dt;
    state.level += (state.levelTarget - state.level) * Math.min(1, dt * 2.5);

    // The road and ground move past the chariot.
    roadTex.offset.y -= (SPEED * dt) / 15;
    groundTex.offset.y -= (SPEED * dt) / 90;

    // Milestones loop: one samsara cycle per LOOP_LENGTH units.
    state.distance += SPEED * dt;
    milestones.forEach((p) => {
      p.position.z += SPEED * dt;
      if (p.position.z > 24) p.position.z -= LOOP_LENGTH;
    });
    standards.forEach((s) => {
      s.group.position.z += SPEED * dt;
      if (s.group.position.z > 8) s.group.position.z -= 26 * 5;
    });
    const cycle = Math.floor(state.distance / LOOP_LENGTH) + 1;
    if (cycle !== state.cycle) {
      state.cycle = cycle;
      onCycle(cycle);
    }

    const dp = dust.geometry.attributes.position.array;
    for (let i = 2; i < dp.length; i += 3) {
      dp[i] += SPEED * dt * 0.8;
      if (dp[i] > 20) dp[i] = -90;
    }
    dust.geometry.attributes.position.needsUpdate = true;

    // Banners ripple in the wind.
    banners.forEach((b, bi) => {
      const pos = b.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const u = pos.getX(i);
        pos.setZ(i, Math.sin(state.t * 8 - u * 3.8 + bi) * (0.08 + (u + 0.85) * 0.14));
      }
      pos.needsUpdate = true;
    });

    leftWheel.rotation.x -= (SPEED * dt) / 1.02;
    rightWheel.rotation.x -= (SPEED * dt) / 1.02;

    // The horses gallop in place; the rig's own clip drives the legs.
    mixers.forEach((m) => m.update(dt * 1.4));

    // Day and night blend.
    const L = state.level;
    skyUniforms.skyTop.value.copy(cDay.top).lerp(cNight.top, L);
    skyUniforms.skyHorizon.value.copy(cDay.horizon).lerp(cNight.horizon, L);
    skyUniforms.sunGlow.value.copy(cDay.glow).lerp(cNight.glow, L);
    scene.fog.color.copy(cDay.fog).lerp(cNight.fog, L);
    scene.fog.density = lerp(DAY.fogDensity, NIGHT.fogDensity, L);
    hemi.color.copy(cDay.hemiSky).lerp(cNight.hemiSky, L);
    hemi.groundColor.copy(cDay.hemiGround).lerp(cNight.hemiGround, L);
    hemi.intensity = lerp(DAY.hemi, NIGHT.hemi, L);
    sun.color.copy(cDay.sun).lerp(cNight.sun, L);
    sun.intensity = lerp(DAY.sun, NIGHT.sun, L);
    rim.intensity = lerp(DAY.rim, NIGHT.rim, L);
    renderer.toneMappingExposure = lerp(DAY.exposure, NIGHT.exposure, L);
    scene.environmentIntensity = lerp(DAY.env, NIGHT.env, L);
    starMat.opacity = 0.9 * L;
    sunOrbColor.set(0xfff1c4).lerp(new THREE.Color(0x9fb4ea), L);
    sunOrbMat.color.copy(sunOrbColor);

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
    setTheme(theme) {
      state.levelTarget = theme === 'dark' ? 1 : 0;
    },
    /** Screen position (CSS px) of a lesson's anchor, and whether it is in front of the camera. */
    project(key) {
      const obj = anchor[key];
      if (!obj) return null;
      obj.getWorldPosition(tmpV).project(camera);
      return {
        x: (tmpV.x * 0.5 + 0.5) * window.innerWidth,
        y: (-tmpV.y * 0.5 + 0.5) * window.innerHeight,
        visible: tmpV.z > -1 && tmpV.z < 1,
      };
    },
  };
}
