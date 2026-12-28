// chariot.js: the chariot body and wheels. Three.js r128 compatible (also runs on 0.170).
import * as THREE from 'three';

export function createChariotModel() {
  const chariotGroup = new THREE.Group();
  chariotGroup.name = 'chariotGroup';

  // Saturated Rajasthani / Mughal palette
  const sandstoneMat = new THREE.MeshStandardMaterial({ color: 0xc99658, roughness: 0.52, metalness: 0.08 });
  const darkWoodMat  = new THREE.MeshStandardMaterial({ color: 0x8a5b32, roughness: 0.62, metalness: 0.06 });
  const goldMat      = new THREE.MeshStandardMaterial({ color: 0xe3b14d, roughness: 0.28, metalness: 0.78 });
  const bronzeMat    = new THREE.MeshStandardMaterial({ color: 0xa67332, roughness: 0.40, metalness: 0.55 });
  const cushionMat   = new THREE.MeshStandardMaterial({ color: 0xb85c42, roughness: 0.65, metalness: 0.05 });

  // Helper: 12-spoke wheel with smooth rounded spokes (NO arrow tips)
  function createLotusWheel(radius, width) {
    const wheel = new THREE.Group();

    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(radius, width * 0.42, 16, 48), darkWoodMat);
    outerRim.castShadow = true;
    wheel.add(outerRim);

    const innerRim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.88, width * 0.22, 12, 48), goldMat);
    wheel.add(innerRim);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.16, radius * 0.19, width * 1.45, 24), bronzeMat);
    hub.rotation.x = Math.PI / 2;
    hub.castShadow = true;
    wheel.add(hub);

    const hubCap = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.12, 16, 12), goldMat);
    hubCap.scale.set(1, 1, 0.55);
    hubCap.position.z = width * 0.72;
    wheel.add(hubCap);

    const hubCapBack = hubCap.clone();
    hubCapBack.position.z = -width * 0.72;
    wheel.add(hubCapBack);

    const spokeCount = 12;
    for (let i = 0; i < spokeCount; i++) {
      const angle = (i / spokeCount) * Math.PI * 2;
      const spokePivot = new THREE.Group();
      spokePivot.rotation.z = angle;

      // Smooth rounded wooden shaft (no arrow ends)
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.048, radius * 1.68, 12),
        sandstoneMat
      );
      shaft.castShadow = true;
      spokePivot.add(shaft);

      // Subtle decorative ferrule near rim
      const ferrule = new THREE.Mesh(
        new THREE.CylinderGeometry(0.046, 0.046, 0.06, 12),
        goldMat
      );
      ferrule.position.y = radius * 0.72;
      spokePivot.add(ferrule);

      const ferruleLow = ferrule.clone();
      ferruleLow.position.y = -radius * 0.72;
      spokePivot.add(ferruleLow);

      wheel.add(spokePivot);
    }

    return wheel;
  }

  // Helper: Small floral rosette relief carving
  function createCarvedRosette(r, mat) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    core.scale.set(1, 1, 0.45);
    g.add(core);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(r * 0.48, 8, 8), mat);
      petal.scale.set(1, 1, 0.4);
      petal.position.set(Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1, 0);
      g.add(petal);
    }
    return g;
  }

  // Chassis base floor
  const chassisBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 2.0), darkWoodMat);
  chassisBase.position.set(-1.1, 1.32, 0);
  chassisBase.castShadow = true;
  chassisBase.receiveShadow = true;
  chariotGroup.add(chassisBase);

  // Sweeping side chassis panels (left & right) with rear volute curl & prow scroll
  const sideShape = new THREE.Shape();
  sideShape.moveTo(-2.85, 1.32);
  sideShape.quadraticCurveTo(-3.15, 1.55, -2.95, 1.82); // rear volute curl
  sideShape.lineTo(-2.6, 1.88);
  sideShape.lineTo(-1.1, 1.88);
  sideShape.quadraticCurveTo(-0.55, 1.28, -0.05, 1.88); // center U-well
  sideShape.lineTo(0.42, 1.88);
  sideShape.quadraticCurveTo(0.85, 1.9, 0.92, 2.48); // front prow scroll
  sideShape.quadraticCurveTo(0.75, 2.6, 0.65, 2.38);
  sideShape.lineTo(0.42, 1.32);
  sideShape.closePath();

  const sideGeom = new THREE.ExtrudeGeometry(sideShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  });

  [-1, 1].forEach((side) => {
    const wall = new THREE.Mesh(sideGeom, sandstoneMat);
    wall.position.z = side > 0 ? 0.94 : -1.08;
    wall.castShadow = true;
    chariotGroup.add(wall);

    // Carved floral medallions along side arch
    [-2.05, -1.65, 0.05, 0.42].forEach((xPos) => {
      const rosette = createCarvedRosette(0.085, goldMat);
      rosette.position.set(xPos, 1.66, side * 1.11);
      chariotGroup.add(rosette);
    });

    // Balustrade armrests / rails on rear canopy & driver seat
    const railRear = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.12), goldMat);
    railRear.position.set(-1.9, 2.35, side * 0.98);
    chariotGroup.add(railRear);

    for (let i = 0; i < 6; i++) {
      const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.46, 10), sandstoneMat);
      baluster.position.set(-2.45 + i * 0.22, 2.12, side * 0.98);
      chariotGroup.add(baluster);
    }

    const railDriver = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.075, 0.11), goldMat);
    railDriver.position.set(-0.08, 2.28, side * 0.95);
    chariotGroup.add(railDriver);

    for (let i = 0; i < 4; i++) {
      const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.034, 0.40, 10), sandstoneMat);
      baluster.position.set(-0.36 + i * 0.19, 2.08, side * 0.95);
      chariotGroup.add(baluster);
    }
  });

  // Small carved golden Rein-Rest Bar in front of driver
  const reinBarGroup = new THREE.Group();
  const reinBar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.72, 14), goldMat);
  reinBar.rotation.x = Math.PI / 2;
  reinBar.position.set(0.74, 2.34, 0);
  reinBar.castShadow = true;
  reinBarGroup.add(reinBar);

  [-0.78, 0.78].forEach((zOff) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.56, 12), bronzeMat);
    post.position.set(0.74, 2.06, zOff);
    reinBarGroup.add(post);

    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), goldMat);
    knob.position.set(0.74, 2.36, zOff * 1.12);
    reinBarGroup.add(knob);
  });
  chariotGroup.add(reinBarGroup);

  // Hanging footstep stirrup under center well
  [-1, 1].forEach((side) => {
    const stepBar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.22), darkWoodMat);
    stepBar.position.set(-0.85, 0.88, side * 0.98);
    chariotGroup.add(stepBar);

    const hangerL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 0.05), bronzeMat);
    hangerL.position.set(-1.02, 1.12, side * 0.98);
    const hangerR = hangerL.clone();
    hangerR.position.x = -0.68;
    chariotGroup.add(hangerL, hangerR);
  });

  // Guard bar across the foot step: keeps the legs on the step while getting up and down
  const stepGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.0, 12), goldMat);
  stepGuard.rotation.x = Math.PI / 2;
  stepGuard.position.set(-0.85, 1.02, 0);
  chariotGroup.add(stepGuard);

  // Rear & front axles
  const rearAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.0, 16), bronzeMat);
  rearAxle.rotation.x = Math.PI / 2;
  rearAxle.position.set(-2.05, 1.05, 0);
  chariotGroup.add(rearAxle);

  const frontAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.9, 16), bronzeMat);
  frontAxle.rotation.x = Math.PI / 2;
  frontAxle.position.set(-0.1, 0.88, 0);
  chariotGroup.add(frontAxle);

  // 4 Lotus Wheels (12 smooth spokes each)
  const rearWheelL = createLotusWheel(1.05, 0.16);
  rearWheelL.position.set(-2.05, 1.05, 1.5);
  const rearWheelR = rearWheelL.clone();
  rearWheelR.position.z = -1.5;

  const frontWheelL = createLotusWheel(0.88, 0.14);
  frontWheelL.position.set(-0.1, 0.88, 1.45);
  const frontWheelR = frontWheelL.clone();
  frontWheelR.position.z = -1.45;

  chariotGroup.add(rearWheelL, rearWheelR, frontWheelL, frontWheelR);

  // Carved Back Board (with small relief carvings)
  const backBoard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.88, 1.85), sandstoneMat);
  backBoard.position.set(-2.58, 2.32, 0);
  backBoard.castShadow = true;
  chariotGroup.add(backBoard);

  for (let i = -3; i <= 3; i++) {
    const carve = createCarvedRosette(0.07, goldMat);
    carve.rotation.y = Math.PI / 2;
    carve.position.set(-2.5, 2.32, i * 0.24);
    chariotGroup.add(carve);
  }

  // Carved Front Footboard for driver to rest legs
  const footboard = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 1.68), darkWoodMat);
  footboard.position.set(0.32, 1.54, 0);
  footboard.rotation.z = -0.28;
  footboard.castShadow = true;
  chariotGroup.add(footboard);

  const footboardTrim = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.04, 1.72), goldMat);
  footboardTrim.position.set(0.32, 1.58, 0);
  footboardTrim.rotation.z = -0.28;
  chariotGroup.add(footboardTrim);

  for (let i = -2; i <= 2; i++) {
    const fbCarve = createCarvedRosette(0.055, goldMat);
    fbCarve.rotation.x = -Math.PI / 2;
    fbCarve.position.set(0.35, 1.61, i * 0.3);
    chariotGroup.add(fbCarve);
  }

  // Seat cushions (terracotta)
  const rearSeat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 1.65), cushionMat);
  rearSeat.position.set(-1.92, 1.52, 0);
  chariotGroup.add(rearSeat);

  const driverSeat = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 1.48), cushionMat);
  driverSeat.position.set(-0.22, 1.66, 0);
  chariotGroup.add(driverSeat);

  // Rear Canopy Pavilion Pillars
  const pillarCoords = [
    [-2.52, 2.86, -0.94],
    [-2.52, 2.86,  0.94],
    [-1.22, 2.86, -0.94],
    [-1.22, 2.86,  0.94],
  ];
  pillarCoords.forEach(([x, y, z]) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.082, 2.02, 16), goldMat);
    pillar.position.set(x, y, z);
    pillar.castShadow = true;
    chariotGroup.add(pillar);
  });

  // Solid Canopy Roof (non-hollow ceiling slab + stepped plinth)
  const roofCeiling = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.22, 2.22), darkWoodMat);
  roofCeiling.position.set(-1.87, 3.86, 0);
  roofCeiling.castShadow = true;
  chariotGroup.add(roofCeiling);

  const roofPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.16, 2.02), sandstoneMat);
  roofPlinth.position.set(-1.87, 4.04, 0);
  chariotGroup.add(roofPlinth);

  // Solid Closed Onion Dome (NO oval/circular blobs on top)
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.86, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.56),
    goldMat
  );
  dome.scale.set(1.0, 0.78, 1.15);
  dome.position.set(-1.87, 4.08, 0);
  dome.castShadow = true;
  chariotGroup.add(dome);

  // Solid circular seal disk at dome base
  const domeSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.88, 0.08, 32), bronzeMat);
  domeSeal.scale.set(1.0, 1.0, 1.15);
  domeSeal.position.set(-1.87, 4.10, 0);
  chariotGroup.add(domeSeal);

  // Clean Kalasha finial
  const finialBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), goldMat);
  finialBulb.position.set(-1.87, 4.82, 0);
  chariotGroup.add(finialBulb);

  const finialTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 12), goldMat);
  finialTip.position.set(-1.87, 5.05, 0);
  chariotGroup.add(finialTip);

  // Draft Pole & Yoke Bar
  const draftPole = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.14), darkWoodMat);
  draftPole.position.set(1.65, 1.08, 0);
  draftPole.castShadow = true;
  chariotGroup.add(draftPole);

  const yokeBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.8), bronzeMat);
  yokeBar.position.set(3.15, 1.08, 0);
  chariotGroup.add(yokeBar);

  return {
    group: chariotGroup,
    wheels: [rearWheelL, rearWheelR, frontWheelL, frontWheelR],
  };
}
