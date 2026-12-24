import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** Camera eye and look-at point for each lesson (scene units). */
export const VIEWS = {
  atman: { eye: [0.0, 4.2, 4.0], look: [0.0, 2.97, 0.2] },
  sharira: { eye: [4.2, 3.6, 4.6], look: [0.0, 1.5, 0.0] },
  buddhi: { eye: [1.5, 3.1, 0.6], look: [0.0, 2.4, -1.05] },
  manas: { eye: [3.1, 3.6, 1.6], look: [0.0, 2.0, -4.2] },
  indriyas: { eye: [4.6, 2.4, 1.0], look: [0.0, 1.6, -5.85] },
  vishaya: { eye: [6.5, 4.5, -2.0], look: [0.0, 0.2, -14.0] },
  samsara: { eye: [11.8, 8.1, 15.8], look: [0.0, 0.3, -6.0] },
  moksha: { eye: [0.0, 6.0, -58.0], look: [0.0, 10.0, -145.0] },
  brahman: { eye: [-150.0, 900.0, 3000.0], look: [-150.0, 60.0, -300.0] },
};

/** Landing view: close in from the rider's seat, looking down at the grab bar and the rider's hands toward the driver. */
export const POV = { eye: [0.0, 3.75, 3.82], look: [0.0, 1.21, -1.63] };

/** Roadside milestones repeat every LOOP_LENGTH units: one samsara cycle. */
const LOOP_LENGTH = 168;

const NIGHT = {
  bg: 0x080d1c, fog: 0x080d1c, fogDensity: 0.014,
  hemiSky: 0x7b8fcc, hemiGround: 0x1d2236, hemi: 0.42,
  sunColor: 0xa8bcf2, sun: 0.4, rim: 0.18, exposure: 0.85, env: 0.5,
};

const BRAHMAN_GLOW = new THREE.Color(0xfff1c0);

const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

function makeCanvasTexture(draw, repeatX, repeatY) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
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
  scene.background = new THREE.Color(NIGHT.bg);
  scene.fog = new THREE.FogExp2(NIGHT.fog, NIGHT.fogDensity);

  // Image-based lighting so gold and wood read as physical materials.
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 5000);
  camera.position.set(...POV.eye);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI / 2 - 0.03;
  controls.minDistance = 1.2;
  controls.maxDistance = 220;
  controls.target.set(...POV.look);
  controls.update();

  // First-person rig: the rider's own hands gripping the brass bar. Only shown near the rider's seat.
  scene.add(camera);
  const povRig = new THREE.Group();
  camera.add(povRig);
  const povEye = new THREE.Vector3(...POV.eye);
  const rigSkin = new THREE.MeshStandardMaterial({ color: 0xd9a57a, roughness: 0.6 });
  const rigSleeve = new THREE.MeshStandardMaterial({ color: 0x8c5a2b, roughness: 0.7 });
  const rigBrass = new THREE.MeshStandardMaterial({ color: 0xe0b54a, metalness: 1.0, roughness: 0.28 });
  const rigLimb = (a, b, r, mat) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), 12), mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return m;
  };
  const barY = -0.3;
  const barZ = -0.72;
  povRig.add(rigLimb(new THREE.Vector3(-0.8, barY, barZ), new THREE.Vector3(0.8, barY, barZ), 0.03, rigBrass));
  const rigArmour = new THREE.MeshStandardMaterial({ color: 0x8a6a2a, metalness: 0.5, roughness: 0.45 });
  [-1, 1].forEach((side) => {
    // Shoulder and arm entering from the bottom corner of the view.
    const shoulder = new THREE.Vector3(side * 0.5, -0.3, -0.6);
    const wrist = new THREE.Vector3(side * 0.36, barY - 0.02, barZ + 0.1);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), rigArmour);
    pad.position.copy(shoulder);
    povRig.add(pad);
    povRig.add(rigLimb(shoulder, wrist, 0.1, rigSleeve));
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 8, 18), rigBrass);
    cuff.position.copy(wrist);
    cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3().subVectors(wrist, shoulder).normalize());
    povRig.add(cuff);
    // Hand gripping the bar.
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), rigSkin);
    hand.scale.set(1.1, 0.8, 1.25);
    hand.position.copy(wrist).add(new THREE.Vector3(side * -0.03, 0.03, 0.03));
    povRig.add(hand);
    [0, 1, 2, 3].forEach((i) => {
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.06, 4, 8), rigSkin);
      finger.position.set(hand.position.x - side * 0.08, barY + 0.03 - i * 0.02, barZ + 0.03 + i * 0.015);
      finger.rotation.z = side * 0.3;
      povRig.add(finger);
    });
  });

  // ---- Lights -----------------------------------------------------------
  const hemi = new THREE.HemisphereLight(NIGHT.hemiSky, NIGHT.hemiGround, NIGHT.hemi);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(NIGHT.sunColor, NIGHT.sun);
  sun.position.set(16, 24, -60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 200 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0xf6c289, NIGHT.rim);
  rim.position.set(10, 10, 16);
  scene.add(rim);

  const cNight = { bg: new THREE.Color(NIGHT.bg), fog: new THREE.Color(NIGHT.fog), hemiSky: new THREE.Color(NIGHT.hemiSky), hemiGround: new THREE.Color(NIGHT.hemiGround), sun: new THREE.Color(NIGHT.sunColor) };

  // ---- Materials --------------------------------------------------------
  const woodTex = makeCanvasTexture((ctx, s) => {
    // Natural wood: a warm base with soft, uneven grain, not many hard lines.
    ctx.fillStyle = '#7a4e2a';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 28; i++) {
      const y = Math.random() * s;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(60,32,14,0.14)' : 'rgba(150,100,60,0.10)';
      ctx.lineWidth = 3 + Math.random() * 6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(s * 0.33, y + (Math.random() - 0.5) * 18, s * 0.66, y + (Math.random() - 0.5) * 18, s, y + (Math.random() - 0.5) * 10);
      ctx.stroke();
    }
  }, 2, 2);
  const wood = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72, metalness: 0.08 });

  const gold = new THREE.MeshStandardMaterial({ color: 0xe0b54a, metalness: 1.0, roughness: 0.28 });

  const groundTex = makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#b99061';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(92,66,38,0.18)' : 'rgba(228,194,142,0.2)';
      ctx.beginPath();
      ctx.arc(Math.random() * s, Math.random() * s, 1.5 + Math.random() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 26, 26);
  const ground = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95, metalness: 0 });

  const roadTex = makeCanvasTexture((ctx, s) => {
    // Packed earth base, with a fine grain of slight tone variation for a rough surface (no spots or lines).
    ctx.fillStyle = '#9e7448';
    ctx.fillRect(0, 0, s, s);
    const img = ctx.getImageData(0, 0, s, s);
    const px = img.data;
    for (let i = 0; i < px.length; i += 4) {
      const n = (Math.random() - 0.5) * 22;
      px[i] += n; px[i + 1] += n * 0.9; px[i + 2] += n * 0.7;
    }
    ctx.putImageData(img, 0, 0);
    // The two thin lines, moved in toward the middle of the road.
    ctx.fillStyle = 'rgba(65,45,24,0.4)';
    ctx.fillRect(s * 0.36 - 3.5, 0, 7, s);
    ctx.fillRect(s * 0.64 - 3.5, 0, 7, s);
  }, 1, 24);
  // Road edges fade into the surrounding ground: the alpha map is opaque in the middle and clear at both sides.
  const roadAlpha = makeCanvasTexture((ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, s, 0);
    g.addColorStop(0, '#000');
    g.addColorStop(0.07, '#fff');
    g.addColorStop(0.93, '#fff');
    g.addColorStop(1, '#000');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }, 1, 1);
  const road = new THREE.MeshStandardMaterial({ map: roadTex, bumpMap: roadTex, bumpScale: 0.25, alphaMap: roadAlpha, transparent: true, roughness: 0.96, metalness: 0 });

  const silk = new THREE.MeshStandardMaterial({ color: 0xeeb319, roughness: 0.45, metalness: 0.15, side: THREE.DoubleSide });
  const horseMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.46, metalness: 0.04 });
  const maneMat = new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 0.8 });
  const saddleMat = new THREE.MeshStandardMaterial({ color: 0x9c281f, roughness: 0.7 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x2c241e });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x35688c, roughness: 0.48, metalness: 0.05 });
  const seatMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.7, metalness: 0.04 });
  const reinMat = new THREE.MeshStandardMaterial({ color: 0xc9a46a, roughness: 0.75, metalness: 0 }); // ochre-beige rope
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x6a5c48, roughness: 1, fog: false }); // natural rock colour, not washed out by haze
  // Conifer foliage: dark green with speckled needle texture, in three slight tints.
  const needleTex = makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#2b5530';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(90,150,80,0.4)' : 'rgba(15,40,20,0.35)';
      ctx.beginPath();
      ctx.ellipse(Math.random() * s, Math.random() * s, 1 + Math.random() * 1.5, 2 + Math.random() * 3, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 1, 2);
  const treeMat = [0xffffff, 0xc9e3bd, 0xb4d6a4].map((tint) => new THREE.MeshStandardMaterial({ map: needleTex, color: tint, roughness: 0.95 }));

  const clickables = [];

  // ---- Environment ------------------------------------------------------
  const ground3d = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), ground);
  ground3d.rotation.x = -Math.PI / 2;
  ground3d.receiveShadow = true;
  scene.add(ground3d);
  tag(ground3d, 'vishaya');

  // Clickable parts: every mesh with a partKey can be picked.
  function tag(obj, partKey) {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.userData.partKey = partKey;
        clickables.push(child);
      }
    });
  }

  const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(11, 360), road);
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.y = 0.02;
  roadMesh.receiveShadow = true;
  scene.add(roadMesh);
  tag(roadMesh, 'vishaya');
  roadMesh.userData.isRoad = true;

  // Pasture: green grass on both sides of the road, fading out into the sand.
  // Vishaya: the objects of the senses are the horses' pastures (Katha 1.3.4).
  // Alpha: opaque next to the road, clear at the outer edge. fadeTowardRight is true on the right-hand side.
  const pastureAlpha = (fadeTowardRight) => makeCanvasTexture((ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, s, 0);
    if (fadeTowardRight) {
      g.addColorStop(0, '#fff');
      g.addColorStop(0.5, '#fff');
      g.addColorStop(1, '#000');
    } else {
      g.addColorStop(0, '#000');
      g.addColorStop(0.5, '#fff');
      g.addColorStop(1, '#fff');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }, 1, 1);
  const pastureTex = makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#4c9a0e';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(96,210,22,0.55)' : 'rgba(20,70,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 2 + Math.random() * 4, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 2, 16);
  const PASTURE_W = 46;
  [1, -1].forEach((side) => {
    const pasture = new THREE.MeshStandardMaterial({
      map: pastureTex, alphaMap: pastureAlpha(side > 0), transparent: true, depthWrite: false, roughness: 0.98, metalness: 0,
    });
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(PASTURE_W, 360), pasture);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(side * (4.5 + PASTURE_W / 2), 0.01, 0);
    strip.receiveShadow = true;
    scene.add(strip);
    tag(strip, 'vishaya');
  });

  // Grass tufts scattered over the pasture on both sides (not clickable; the strip beneath is).
  // Three fields laid end to end, so the grass can scroll with the road and wrap without a gap.
  const TUFTS = 1400;
  const TUFT_FIELD_LEN = 340;
  const tuftFields = [0, 1, 2].map((k) => {
    const mesh = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.07, 0.42, 4),
      new THREE.MeshStandardMaterial({ color: 0x6cd424, roughness: 0.9 }),
      TUFTS
    );
    const tuftDummy = new THREE.Object3D();
    for (let i = 0; i < TUFTS; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      tuftDummy.position.set(side * (6 + Math.random() * 22), 0.2, (Math.random() - 0.5) * TUFT_FIELD_LEN);
      tuftDummy.rotation.set(0, Math.random() * Math.PI, (Math.random() - 0.5) * 0.3);
      const s = 0.7 + Math.random() * 0.8;
      tuftDummy.scale.set(s, s * (0.8 + Math.random() * 0.6), s);
      tuftDummy.updateMatrix();
      mesh.setMatrixAt(i, tuftDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.position.z = -k * TUFT_FIELD_LEN;
    scene.add(mesh);
    return mesh;
  });

  // Moksha: the golden sun on the horizon. Kept free of fog so it always shines.
  // The sun: a soft-edged white disc (radial gradient), so its edge is blurred.
  const sunTex = makeCanvasTexture((ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0.0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.45)');
    g.addColorStop(0.8, 'rgba(255,255,255,0.15)');
    g.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }, 1, 1);
  const sunSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: sunTex, transparent: true, depthWrite: false, fog: false, toneMapped: false })
  );
  sunSprite.scale.set(34, 34, 1);
  sunSprite.position.set(0, 10, -145);
  scene.add(sunSprite);

  // Invisible sphere at the same spot, so the sun is still clickable.
  const sunOrb = new THREE.Mesh(
    new THREE.SphereGeometry(12, 32, 32),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, fog: false })
  );
  sunOrb.position.set(0, 10, -145);
  scene.add(sunOrb);
  tag(sunOrb, 'moksha');

  // Soft glow around the sun: a blurred radial gradient, not a hard-edged disc.
  const haloTex = makeCanvasTexture((ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0.0, 'rgba(255,214,120,0.85)');
    g.addColorStop(0.35, 'rgba(255,202,99,0.45)');
    g.addColorStop(0.7, 'rgba(255,190,80,0.12)');
    g.addColorStop(1.0, 'rgba(255,190,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }, 1, 1);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })
  );
  halo.scale.set(70, 70, 1);
  halo.position.set(0, 10, -145);
  scene.add(halo);

  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2;
    const r = 120 + (i % 3) * 18;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(28 + (i % 4) * 8, 16 + (i % 3) * 7, 40), hillMat);
    hill.position.set(Math.cos(angle) * r, 4, Math.sin(angle) * r - 15);
    scene.add(hill);
    tag(hill, 'vishaya');
  }

  // Roadside milestones: the samsara loop.
  const milestones = [];
  for (let i = 0; i < 28; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const prop = new THREE.Group();
    // A roadside tree: trunk and rounded canopy.
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 2.4, 8), wood);
    trunk.position.y = 1.2;
    trunk.castShadow = true;
    prop.add(trunk);
    // Three stacked cones make a pointed conifer.
    const scale = 1 + (i % 3) * 0.1;
    [[1.25, 2.1], [0.98, 3.0], [0.7, 3.8]].forEach(([radius, y]) => {
      const tier = new THREE.Mesh(new THREE.ConeGeometry(radius * scale, 1.6, 32), treeMat[i % treeMat.length]);
      tier.position.y = y * scale;
      tier.castShadow = true;
      prop.add(tier);
    });
    prop.position.set(side * (9.5 + (i % 5) * 4.2), 0, -i * 6 + 20);
    scene.add(prop);
    tag(prop, 'vishaya');
    milestones.push(prop);
  }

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

  // Brahman view only: a stylised Earth, its cloud layer, and a spiral galaxy far behind the road.
  const cosmos = new THREE.Group();
  cosmos.visible = false;
  scene.add(cosmos);
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(6, 48, 32),
    new THREE.MeshBasicMaterial({ color: 0x3fa6ff, fog: false })
  );
  earth.position.set(-150, 60, -300);
  cosmos.add(earth);
  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(6.8, 48, 32),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false, fog: false })
  );
  clouds.position.copy(earth.position);
  cosmos.add(clouds);
  // Soft blue glow around Earth: a blurred radial gradient, like the sun's halo.
  const earthGlowTex = makeCanvasTexture((ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0.0, 'rgba(120,190,255,0.9)');
    g.addColorStop(0.3, 'rgba(90,170,255,0.5)');
    g.addColorStop(0.6, 'rgba(70,150,255,0.15)');
    g.addColorStop(1.0, 'rgba(70,150,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }, 1, 1);
  const earthHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: earthGlowTex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })
  );
  earthHalo.position.copy(earth.position);
  earthHalo.scale.set(16, 16, 1);
  cosmos.add(earthHalo);
  // Galaxies are hidden for now (set to true to bring them back in the Brahman view).
  const SHOW_GALAXIES = false;
  const galaxyPts = 3200;
  const galaxyPos = new Float32Array(galaxyPts * 3);
  for (let i = 0; i < galaxyPts; i++) {
    const r = Math.pow(Math.random(), 0.7) * 150;
    const arm = (i % 2) * Math.PI;
    const a = arm + r * 0.045 + (Math.random() - 0.5) * 0.5;
    const spread = (Math.random() - 0.5) * (6 + r * 0.05);
    galaxyPos[i * 3] = Math.cos(a) * r;
    galaxyPos[i * 3 + 1] = spread * 0.3;
    galaxyPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const galaxyGeo = new THREE.BufferGeometry();
  galaxyGeo.setAttribute('position', new THREE.BufferAttribute(galaxyPos, 3));
  const galaxy = new THREE.Points(
    galaxyGeo,
    new THREE.PointsMaterial({ color: 0xffe9a8, size: 2.6, sizeAttenuation: true, transparent: true, opacity: 0.95, depthWrite: false, fog: false })
  );
  galaxy.position.set(-150, 60, -300);
  galaxy.rotation.set(0.5, 0, 0.3);
  galaxy.scale.setScalar(2.2);
  galaxy.visible = SHOW_GALAXIES;
  cosmos.add(galaxy);

  // A few more spiral galaxies around the main one, for the Brahman view.
  const extraGalaxies = [];
  const extraSpecs = [
    [-900, 260, -1100, 0.9, 0xffe6b8],
    [820, -180, -1500, 0.7, 0xd6e4ff],
    [-420, 520, -2100, 0.6, 0xffd9c2],
    [1150, 380, -300, 0.8, 0xe2ffe8],
  ];
  for (const [x, y, z, sc, color] of extraSpecs) {
    const n = 2400;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = Math.pow(Math.random(), 0.7) * 150;
      const arm = (i % 2) * Math.PI;
      const a = arm + r * 0.045 + (Math.random() - 0.5) * 0.5;
      const spread = (Math.random() - 0.5) * (6 + r * 0.05);
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = spread * 0.3;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color, size: 1.6, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, fog: false });
    const pts = new THREE.Points(geo, mat);
    pts.position.set(x, y, z);
    pts.rotation.set(0.3 + Math.random() * 0.8, Math.random() * Math.PI, Math.random() * 0.6);
    pts.scale.setScalar(2.2 * sc);
    pts.visible = SHOW_GALAXIES;
    cosmos.add(pts);
    extraGalaxies.push(pts);
  }

  // Stars for the Brahman view: sparse, bright points on a far shell around Earth.
  const cosmosStarCount = 700;
  const cosmosStarPos = new Float32Array(cosmosStarCount * 3);
  for (let i = 0; i < cosmosStarCount; i++) {
    const u = Math.random() * 2 - 1;
    const th = Math.random() * Math.PI * 2;
    const r = 1300 + Math.random() * 900;
    const k = Math.sqrt(1 - u * u);
    cosmosStarPos[i * 3] = r * k * Math.cos(th);
    cosmosStarPos[i * 3 + 1] = r * u;
    cosmosStarPos[i * 3 + 2] = r * k * Math.sin(th);
  }
  const cosmosStarGeo = new THREE.BufferGeometry();
  cosmosStarGeo.setAttribute('position', new THREE.BufferAttribute(cosmosStarPos, 3));
  const cosmosStarMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
  cosmos.add(new THREE.Points(cosmosStarGeo, cosmosStarMat));

  // ---- Chariot ----------------------------------------------------------
  const chariot = new THREE.Group();
  scene.add(chariot);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.28, 3.8), wood);
  floor.position.set(0, 1.05, 0);
  floor.castShadow = true;
  floor.receiveShadow = true;
  chariot.add(floor);
  tag(floor, 'sharira');

  const floorTrim = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.1, 3.92), wood);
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
    tag(knob, 'sharira');
  });

  [-1.7, 1.7].forEach((x) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 3.6, 10), gold);
    pole.position.set(x, 3.8, 1.78);
    chariot.add(pole);
    tag(pole, 'sharira');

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
    tag(g, 'sharira'); // the wheels are part of the chariot
    return g;
  }
  const leftWheel = createWheel(-1.98);
  const rightWheel = createWheel(1.98);
  chariot.add(leftWheel, rightWheel);

  // Atman: Arjuna's Gandiva bow and quiver.
  const bowTop = new THREE.Vector3(0.8, 3.4, 0.7);
  const bowBottom = new THREE.Vector3(0.8, 2.2, 0.7);
  const bowCurve = new THREE.CatmullRomCurve3([
    bowBottom,
    new THREE.Vector3(1.1, 2.6, 0.5),
    new THREE.Vector3(1.16, 2.8, 0.45),
    new THREE.Vector3(1.1, 3.0, 0.5),
    bowTop,
  ]);
  const bow = new THREE.Mesh(new THREE.TubeGeometry(bowCurve, 28, 0.052, 10, false), gold);
  bow.castShadow = true;
  bow.position.set(0.2, -0.4, 0.25); // inside the chariot, beside the quiver
  chariot.add(bow);
  tag(bow, 'sharira');

  const stringGeo = new THREE.BufferGeometry().setFromPoints([
    bowTop,
    bowBottom,
  ]);
  const bowString = new THREE.Line(stringGeo, new THREE.LineBasicMaterial({ color: 0xf7e7be }));
  bowString.position.set(0.2, -0.4, 0.25);
  chariot.add(bowString);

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
  tag(quiver, 'sharira');
  quiver.traverse((c) => { if (c.isMesh) c.userData.alwaysGlow = true; }); // the quiver and arrows glow with Sharira even though they are wood/white

  // Golden canopy resting on top of the two flag poles, over the rider.
  const canopyTex = makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#c99a2e';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(110,70,10,0.55)';
    ctx.lineWidth = 3;
    for (let i = -s; i < s * 2; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + s, s);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,230,150,0.45)';
    for (let y = 16; y < s; y += 64) {
      for (let x = 16; x < s; x += 64) {
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, 2, 1);
  const canopyMat = new THREE.MeshStandardMaterial({ map: canopyTex, color: 0xffffff, metalness: 0.85, roughness: 0.3, side: THREE.DoubleSide });
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.9, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), canopyMat);
  canopy.scale.y = 0.4;
  canopy.position.set(0, 5.25, 1.78);
  canopy.castShadow = true;
  chariot.add(canopy);
  tag(canopy, 'sharira');

  // Buddhi: Krishna, the charioteer.
  const krishna = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.75), seatMat);
  seat.position.set(0, 1.28, -1.05);
  krishna.add(seat);

  // Krishna wears a pitambara (silk garment) in the same blue as his face and hands, and a gold crown band.
  const pitambara = new THREE.MeshStandardMaterial({ color: 0x35688c, roughness: 0.55, metalness: 0.05 }); // same blue as Krishna's face and hands
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 1.05, 16), pitambara);
  torso.position.set(0, 1.82, -1.05);
  torso.castShadow = true;
  krishna.add(torso);
  // Dress trim to match Atman's layering: a yellow band at the top and a gold band at the hem.
  const trimYellow = new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.6, side: THREE.DoubleSide });
  const topBand = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.16, 16, 1, true), trimYellow);
  topBand.position.set(0, 2.265, -1.05);
  krishna.add(topBand);
  const hemBand = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.49, 0.14, 16, 1, true), gold);
  hemBand.position.set(0, 1.365, -1.05);
  krishna.add(hemBand);

  const driverLimb = (a, b, r, mat) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), 10), mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = true;
    return m;
  };
  // Each driver arm hangs from a shoulder pivot, so the hands can make small rein movements.
  const driverArms = [];
  [-1, 1].forEach((side) => {
    const shoulder = new THREE.Vector3(side * 0.36, 2.3, -1.05);
    const wristPos = new THREE.Vector3(side * 0.75, 2.42, -1.6);
    const arm = new THREE.Group();
    arm.position.copy(shoulder);
    // Arm from the shoulder down to the hand that holds the rein (relative to the pivot).
    arm.add(driverLimb(new THREE.Vector3(0, 0, 0), wristPos.clone().sub(shoulder), 0.09, skinMat));

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), skinMat);
    hand.position.copy(wristPos.clone().sub(shoulder));
    arm.add(hand);
    krishna.add(arm);
    driverArms.push({ arm, side, shoulder, wristPos });
  });


  const faceMat = new THREE.MeshStandardMaterial({ color: 0xd9a57a, roughness: 0.6 }); // natural skin tone, as the rider's
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), faceMat);
  head.position.set(0, 2.52, -1.05);
  head.castShadow = true;
  krishna.add(head);
  const driverHair = new THREE.Mesh(
    new THREE.SphereGeometry(0.255, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x3b2414, roughness: 0.9 })
  );
  driverHair.position.set(0, 2.56, -1.05);
  krishna.add(driverHair);

  // Gold crown band.

  // Front bar at hand height: the driver's hands rest on it and the reins run over it.
  const frontBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.9, 12), gold);
  frontBar.rotation.z = Math.PI / 2;
  frontBar.position.set(0, 2.06, -1.6);
  frontBar.castShadow = true;
  krishna.add(frontBar);

  tag(krishna, 'buddhi');
  chariot.add(krishna);

  // Back platform: one slab spanning the full width of the chariot, where the rider stands.
  const backPlatform = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.44, 1.9), wood);
  backPlatform.position.set(0, 1.41, 0.95); // front edge at z = 0, under the grab bar; back edge flush with the floor
  backPlatform.castShadow = true;
  backPlatform.receiveShadow = true;
  chariot.add(backPlatform);

  // Atman: a second rider ("me") seated behind the driver, on the back platform.
  const riderSkin = new THREE.MeshStandardMaterial({ color: 0xd9a57a, roughness: 0.6 });
  const riderTunic = new THREE.MeshStandardMaterial({ color: 0x9c2a22, roughness: 0.7 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0xa8783a, metalness: 0.75, roughness: 0.32 });
  const riderHairMat = bronze;
  // Body sits close behind the grab bar, so the arms reach it at a human length.
  const RIDER_BODY_Z = -0.2;
  const rider = new THREE.Group();
  const riderSeat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.75), seatMat);
  riderSeat.position.set(0.0, 1.73, RIDER_BODY_Z);
  rider.add(riderSeat);
  const riderTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 0.95, 16), riderTunic);
  riderTorso.position.set(0.0, 2.3, RIDER_BODY_Z);
  riderTorso.castShadow = true;
  rider.add(riderTorso);
  const riderHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), riderSkin);
  riderHead.position.set(0.0, 2.95, RIDER_BODY_Z);
  riderHead.castShadow = true;
  rider.add(riderHead);
  const riderHair = new THREE.Mesh(new THREE.SphereGeometry(0.235, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), riderHairMat);
  riderHair.position.set(0.0, 2.98, RIDER_BODY_Z);
  rider.add(riderHair);
  // Bronze chest plate over the tunic.
  const chestPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.45, 0.62, 16, 1, true), bronze);
  chestPlate.position.set(0.0, 2.36, RIDER_BODY_Z);
  chestPlate.castShadow = true;
  rider.add(chestPlate);

  const armLimb = (a, b, r, mat) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), 10), mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = true;
    return m;
  };
  // Both hands on the grab bar in front of the rider (bar is at world z = 0; rider group is offset by z = 1.4).
  const handA = new THREE.Vector3(0.7, 2.04, -1.4);
  const handB = new THREE.Vector3(-0.7, 2.04, -1.4);
  rider.add(armLimb(new THREE.Vector3(0.45, 2.45, RIDER_BODY_Z), handA, 0.08, riderTunic));
  rider.add(armLimb(new THREE.Vector3(-0.45, 2.45, RIDER_BODY_Z), handB, 0.08, riderTunic));
  [handA, handB].forEach((h) => {
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), riderSkin);
    hand.position.copy(h);
    rider.add(hand);
  });
  rider.position.z = 1.4; // seat the rider in the centre, behind the driver and out of the rider's view
  tag(rider, 'atman');
  chariot.add(rider);

  // A grab bar across the front of the chariot, in front of the rider.
  const grabBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 12), gold);
  grabBar.rotation.z = Math.PI / 2;
  grabBar.position.set(0.0, 2.0, 0.0);
  grabBar.castShadow = true;
  chariot.add(grabBar);
  tag(grabBar, 'sharira');

  // Indriyas: five horses, one for each sense. Manas: the reins joining charioteer to horses.
  const horses = [];
  const reinCurves = [];
  const reinMeshes = [];
  const horseBaseX = [-2.6, -1.3, 0, 1.3, 2.6];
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
    neck.rotation.x = -0.52; // neck rises forward, toward the head
    neck.castShadow = true;
    h.add(neck);

    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.22), maneMat);
    mane.position.set(0, 2.18, -0.82);
    mane.rotation.x = -0.52;
    h.add(mane);

    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.74), horseMat);
    headMesh.position.set(0, 2.48, -1.38);
    headMesh.rotation.x = 0.25;
    h.add(headMesh);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.95, 16), maneMat);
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

    const startX = x < 0 ? -0.75 : 0.75;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(startX, 2.42, -1.6),
      new THREE.Vector3((startX + x) * 0.5, 1.75, -4.0),
      new THREE.Vector3(x, 2.38, -6.9)
    );
    const reinMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.05, 8, false), reinMat);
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

  let lastHitIsRoad = false; // whether the last pointer hit was the road itself
  function pickAt(e) {
    const rect = dom.getBoundingClientRect();
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(clickables, false);
    lastHitIsRoad = hits.length ? hits[0].object.userData.isRoad === true : false;
    return hits.length ? hits[0].object.userData.partKey : null;
  }

  dom.addEventListener('pointerdown', (e) => {
    downAt.x = e.clientX;
    downAt.y = e.clientY;
  });
  // Pointer cursor only: pointer over a part, grab elsewhere. No hover animation.
  // Hover cue: the part under the pointer gets a soft white glow that fades in and out (~1.5s).
  // Each hovered mesh gets its own material copy, so shared materials don't light up other parts.
  const HOVER_GLOW = new THREE.Color(0xfff4dc);
  const HOVER_MAX = 0.3;
  let hoverKey = null;
  const hoverItems = new Map(); // mesh -> { orig, copy, level, target }
  function setHover(key) {
    if (key === hoverKey) return;
    hoverKey = key;
    hoverItems.forEach((it) => { it.target = 0; });
    if (!key) return;
    clickables.forEach((mesh) => {
      if (mesh.userData.partKey !== key && mesh.userData.alsoHighlight !== key) return;
      // Vishaya highlights only the road itself, not the terrain, hills or trees.
      if (key === 'vishaya' && !mesh.userData.isRoad) return;
      // Sharira glows only its gold and canopy parts; wooden parts stay as they are.
      // Check the original material: a mesh still fading out already holds its glow copy.
      const base = hoverItems.get(mesh) ? hoverItems.get(mesh).orig : mesh.material;
      if (key === 'sharira' && !mesh.userData.alwaysGlow && base !== gold && base !== canopyMat) return;
      const m = mesh.material;
      if (!m || !m.emissive) return;
      let it = hoverItems.get(mesh);
      if (!it) {
        const copy = m.clone();
        copy.emissive = HOVER_GLOW.clone();
        copy.emissiveIntensity = 0;
        it = { mesh, orig: m, copy, level: 0, target: 1 };
        hoverItems.set(mesh, it);
      }
      it.target = 1;
      mesh.material = it.copy;
    });
  }
  let hoverT = 0;
  function updateHover(now) {
    const dt = hoverT ? Math.min(0.1, (now - hoverT) / 1000) : 0;
    hoverT = now;
    const k = 1 - Math.exp(-dt / 0.7);
    hoverItems.forEach((it, mesh) => {
      it.level += (it.target - it.level) * k;
      it.copy.emissiveIntensity = HOVER_MAX * it.level;
      if (it.target === 0 && it.level < 0.01) {
        mesh.material = it.orig;
        it.copy.dispose();
        hoverItems.delete(mesh);
      }
    });
  }

  // Hover tooltips are removed: only the glow shows on hover.
  let hoverPointer = null;

  dom.addEventListener('pointermove', (e) => {
    const hitKey = pickAt(e);
    // Over Vishaya scenery that is not the road, there is no highlight.
    const key = hitKey === 'vishaya' && !lastHitIsRoad ? null : hitKey;
    setHover(key);
    hoverPointer = { x: e.clientX, y: e.clientY };
    dom.style.cursor = hitKey ? 'pointer' : 'grab';
  });
  dom.addEventListener('pointerleave', () => setHover(null));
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

  // Arrow keys: up and down change the speed, left and right move the chariot sideways.
  const keys = { up: false, down: false, left: false, right: false };
  const ARROW_KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  window.addEventListener('keydown', (e) => {
    const k = ARROW_KEYS[e.key];
    if (!k) return;
    keys[k] = true;
    e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    const k = ARROW_KEYS[e.key];
    if (k) keys[k] = false;
  });
  window.addEventListener('blur', () => Object.keys(keys).forEach((k) => { keys[k] = false; }));

  // ---- State and loop --------------------------------------------------
  const state = {
    paused: false,
    wildTarget: 0,   // 0 = controlled mind, 1 = uncontrolled senses
    wild: 0,
    speed: 11,
    boost: 0,    // arrow-key speed change: up adds, down takes away
    lateral: 0,  // arrow-key sideways position of the chariot
    brahmanTarget: 0,
    brahman: 0,
    zoomedOut: false, // set by the Brahman zoom; lets the camera pull back past the normal limit
    zoomStart: 1,     // camera distance when the Brahman zoom-out began
    cosmosTarget: 0,
    cosmos: 0,
    distance: 0,
    cycle: 1,
    anim: 0,         // animation clock; freezes while paused
  };
  const tmpGlow = new THREE.Color();
  const SPACE_BLACK = new THREE.Color(0x03050b);

  // Brahman: the whole scene (road, hills, chariot, sky) becomes one group that shrinks to a
  // dot at Earth's place inside the galaxy. Lights and the camera stay at scene level.
  const world = new THREE.Group();
  for (const child of [...scene.children]) {
    if (child === camera || child === cosmos || child.isLight) continue;
    world.add(child);
  }
  scene.add(world);
  const earthSpot = new THREE.Vector3(-150, 60, -300);
  // Remember each road-world material's own opacity so it can fade out and back.
  const worldMats = [];
  world.traverse((o) => {
    const list = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of list) if (!worldMats.some((w) => w.m === m)) worldMats.push({ m, o: m.opacity, t: m.transparent });
  });
  const smooth = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const ease = (rate) => Math.min(1, dt * rate);

    // Arrow keys: up speeds the chariot up, down slows it, left and right move it sideways.
    const boostTarget = (keys.up ? 12 : 0) - (keys.down ? 8 : 0);
    state.boost += (boostTarget - state.boost) * ease(4);
    const sideways = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    state.lateral = Math.max(-2.2, Math.min(2.2, state.lateral + sideways * 2.5 * dt));
    const speedTarget = state.paused ? 0 : Math.max(2, lerp(11, 23, state.wildTarget) + state.boost);
    state.speed += (speedTarget - state.speed) * ease(4);
    state.wild += (state.wildTarget - state.wild) * ease(3);
    state.brahman += (state.brahmanTarget - state.brahman) * ease(3);
    // The Brahman zoom follows the open lesson (setCosmos), not the glow latch.
    state.cosmos += (state.cosmosTarget - state.cosmos) * ease(state.cosmosTarget ? 0.8 : 1.0);
    cosmos.visible = state.cosmos > 0.02;
    world.scale.setScalar(1 - state.cosmos * 0.985);
    world.position.copy(earthSpot).multiplyScalar(state.cosmos * 0.985);
    // Google Earth style: the scene fades away as the camera leaves, and Earth fades in and grows.
    // During the Brahman zoom-out the scene also fades away as the camera pulls back.
    // Progress of the Brahman zoom-out, as a multiple of the distance the camera started from.
    const pullRatio = state.zoomedOut ? camera.position.distanceTo(controls.target) / state.zoomStart : 1;
    const pullFade = state.zoomedOut ? 1 - smooth(1.5, 10, pullRatio) : 1;
    // The Moksha sun turns blue as the camera pulls back.
    const sunBlue = state.zoomedOut ? smooth(1.5, 10, pullRatio) : 0;
    sunSprite.material.color.setRGB(1 - 0.7 * sunBlue, 1 - 0.45 * sunBlue, 1);
    const worldFade = (1 - smooth(0.25, 0.9, state.cosmos)) * pullFade;
    world.visible = worldFade > 0.01;
    for (const w of worldMats) {
      w.m.opacity = w.o * worldFade;
      w.m.transparent = w.t || worldFade < 1;
    }
    const earthIn = smooth(0.35, 1, state.cosmos);
    const earthSize = 0.35 * (0.25 + 0.75 * earthIn); // Earth ends as a very small dot
    earth.scale.setScalar(earthSize);
    earth.material.opacity = earthIn;
    earth.material.transparent = true;
    clouds.scale.setScalar(earthSize);
    clouds.material.opacity = 0.1 * earthIn;
    earthHalo.scale.setScalar(16 * (0.25 + 0.75 * earthIn));
    earthHalo.material.opacity = earthIn;
    cosmosStarMat.opacity = 0.9 * earthIn;
    galaxy.material.opacity = 0.95 * earthIn;
    for (const g of extraGalaxies) g.material.opacity = 0.8 * earthIn;
    galaxy.rotation.y = state.anim * 0.03;
    if (!state.paused) state.anim += dt;

    const t = state.anim;
    const step = state.speed * dt * 60; // distance per frame, normalised to 60 fps
    const w = state.wild;

    // Road and ground scroll.
    roadTex.offset.y += step * 0.004; // road flows past the chariot, toward the rear
    groundTex.offset.y += step * 0.0036;
    // The pasture texture scrolls at the road's speed: the road moves 0.06 units a step, and this texture repeats every 22.5 units.
    pastureTex.offset.y += step * 0.00267;

    // Milestones drift, and the samsara cycle counter.
    state.distance += step * 0.035;
    milestones.forEach((p) => {
      p.position.z += step * 0.035;
      if (p.position.z > 24) p.position.z -= LOOP_LENGTH;
    });
    // Grass tufts move with the road, at the same speed; each field wraps behind once it has passed.
    tuftFields.forEach((f) => {
      f.position.z += step * 0.06;
      if (f.position.z > 370) f.position.z -= 1020;
    });
    const cycle = Math.floor(state.distance / LOOP_LENGTH) + 1;
    if (cycle !== state.cycle) {
      state.cycle = cycle;
      onCycle(cycle);
    }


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

      // Each rein starts at the driver's hand on the same side, so it follows the hand's movement.
      const handSide = baseX < 0 ? -1 : 1;
      const d = driverArms.find((a) => a.side === handSide);
      const startX = handSide * 0.75;
      const handPos = d.wristPos.clone().sub(d.shoulder).applyEuler(d.arm.rotation).add(d.shoulder);
      const c = reinCurves[i];
      c.v0.copy(handPos);
      c.v1.set((startX + h.position.x) * 0.5, lerp(1.72, 2.05, w), -4.0);
      c.v2.set(h.position.x, 2.38 + h.position.y, -6.95);
      reinMeshes[i].geometry.dispose();
      reinMeshes[i].geometry = new THREE.TubeGeometry(c, 12, 0.05, 8, false);
    });

    // Driver's hands make small rein movements, out of step with the horses.
    driverArms.forEach((d) => {
      d.arm.rotation.x = Math.sin(t * 2.3 + d.side) * 0.12;
      d.arm.rotation.z = Math.sin(t * 1.7 + d.side * 0.5) * 0.08;
    });

    // Chariot sways only when the senses are unbridled.
    chariot.position.x = Math.sin(t * 2.7) * 1.55 * w + state.lateral;
    chariot.rotation.z = Math.sin(t * 5.2) * 0.065 * w;

    // The site is night only: the night palette is set at load, so only the cosmos blend remains.
    scene.background.copy(cNight.bg).lerp(SPACE_BLACK, state.cosmos);
    scene.fog.density = NIGHT.fogDensity * (1 + w * 0.35);
    hemi.intensity = NIGHT.hemi;
    sun.intensity = NIGHT.sun;
    rim.intensity = NIGHT.rim;
    renderer.toneMappingExposure = NIGHT.exposure;
    scene.environmentIntensity = NIGHT.env;
    starMat.opacity = 0.9;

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
    // Keep the wide zoom cap while the camera is still far out, so it glides in rather than snapping.
    controls.maxDistance = state.zoomedOut ? 20000 : state.cosmosTarget || state.cosmos > 0.02 || tween ? 4000 : 220;
    controls.update();
    povRig.visible = camera.position.distanceTo(povEye) < 1.0;
    updateHover(now);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);

  return {
    focus(key) {
      const v = VIEWS[key];
      const leavingCosmos = state.cosmosTarget === 1 && key !== 'brahman';
      if (key === 'brahman' && v) {
        // Brahman: a slow, slight pull back from the current view. Angle and target stay the same.
        const target = controls.target.clone();
        const offset = camera.position.clone().sub(target);
        const dist = offset.length();
        const eye = target.clone().addScaledVector(offset.normalize(), Math.min(Math.max(dist * 10, dist + 150), 20000));
        state.zoomedOut = true;
        state.zoomStart = Math.max(dist, 0.01);
        startTween(eye.toArray(), target.toArray(), 4);
      } else if (v) {
        state.zoomedOut = false;
        startTween(v.eye, v.look, leavingCosmos ? 3.5 : 1.6);
      }
    },
    // Back to the state the page loads in: the landing camera at once, chariot in the centre of the road, normal speed.
    reset() {
      state.zoomedOut = false;
      state.lateral = 0;
      state.boost = 0;
      state.speed = lerp(11, 23, state.wildTarget);
      tween = null;
      camera.position.set(...POV.eye);
      controls.target.set(...POV.look);
      controls.update();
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
    setCosmos(on) {
      state.cosmosTarget = on ? 1 : 0;
    },
  };
}
