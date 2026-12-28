import * as THREE from 'three';

// chariot.js: the chariot body and wheels, from the studio page. Three.js r128 code, runs on r170.

// Materials and canvas textures are made inside createChariotModel, so each call builds its own.

let matWoodPrimary, matWoodDeep, matCarvingLight, matAntiqueGold, matBronzeBand, matVelvetRust, matReinGold;


    function createWoodTexture(baseHex, grainHex, speckleHex) {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 512, 512);

      // Subtle warm wood grain
      ctx.strokeStyle = grainHex;
      ctx.globalAlpha = 0.2;
      for (let i = 0; i < 140; i++) {
        ctx.lineWidth = 0.8 + Math.random() * 2.2;
        ctx.beginPath();
        const y = Math.random() * 512;
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(
          160, y + (Math.random() - 0.5) * 16,
          340, y + (Math.random() - 0.5) * 16,
          512, y
        );
        ctx.stroke();
      }

      // Fine sandstone texture grain
      ctx.fillStyle = speckleHex;
      ctx.globalAlpha = 0.08;
      for (let i = 0; i < 2000; i++) {
        const s = 1 + Math.random() * 2;
        ctx.fillRect(Math.random() * 512, Math.random() * 512, s, s);
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      return tex;
    }

    function initMaterials() {
      const primaryTex = createWoodTexture('#d89e5c', '#9c612a', '#f5d5a3');
      const deepTex = createWoodTexture('#bd7e3e', '#7d491c', '#e0a96b');

      // 1. Rich warm honey-sandstone / golden-ochre wood (#d89e5c)
      matWoodPrimary = new THREE.MeshStandardMaterial({
        map: primaryTex,
        color: 0xd89e5c,
        roughness: 0.54,
        metalness: 0.08
      });

      // 2. Deeper warm amber-wood for recessed areas (#bd7e3e)
      matWoodDeep = new THREE.MeshStandardMaterial({
        map: deepTex,
        color: 0xbd7e3e,
        roughness: 0.6,
        metalness: 0.06
      });

      // 3. Warm light-ochre carved relief highlights (#ebb972)
      matCarvingLight = new THREE.MeshStandardMaterial({
        color: 0xebb972,
        roughness: 0.42,
        metalness: 0.1
      });

      // 4. Saturated antique amber-gold trim (#ebbf59)
      matAntiqueGold = new THREE.MeshStandardMaterial({
        color: 0xebbf59,
        roughness: 0.28,
        metalness: 0.72
      });

      // Warm rich bronze outer tire band (#9f7031)
      matBronzeBand = new THREE.MeshStandardMaterial({
        color: 0x9f7031,
        roughness: 0.36,
        metalness: 0.64
      });

      // 5. Richer warm terracotta velvet seat cushions (#a64428)
      matVelvetRust = new THREE.MeshStandardMaterial({
        color: 0xa64428,
        roughness: 0.82,
        metalness: 0.02
      });

      matReinGold = new THREE.MeshStandardMaterial({
        color: 0xebb944,
        roughness: 0.26,
        metalness: 0.84
      });
    }

    // -------------------------------------------------------------------------
    // Helper: Turned Baluster Spindle (LatheGeometry)
    // -------------------------------------------------------------------------
    function createTurnedBaluster(height, radiusScale) {
      const s = radiusScale || 1;
      const pts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.048 * s, 0.0),
        new THREE.Vector2(0.048 * s, height * 0.12),
        new THREE.Vector2(0.028 * s, height * 0.24),
        new THREE.Vector2(0.045 * s, height * 0.42),
        new THREE.Vector2(0.024 * s, height * 0.62),
        new THREE.Vector2(0.042 * s, height * 0.78),
        new THREE.Vector2(0.028 * s, height * 0.88),
        new THREE.Vector2(0.046 * s, height),
        new THREE.Vector2(0.0, height)
      ];
      const geo = new THREE.LatheGeometry(pts, 12);
      const mesh = new THREE.Mesh(geo, matCarvingLight);
      mesh.castShadow = true;
      return mesh;
    }

    // -------------------------------------------------------------------------
    // Helper: Raised 3D Floral Vine / Scrollwork Molding
    // -------------------------------------------------------------------------
    function createScrollVine(points, radius, mat) {
      const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
      const geo = new THREE.TubeGeometry(curve, 22, radius, 8, false);
      const mesh = new THREE.Mesh(geo, mat || matCarvingLight);
      mesh.castShadow = true;
      return mesh;
    }

    // -------------------------------------------------------------------------
    // 1. DETAILED CARVED WHEEL (12 spokes with lotus-leaf collars)
    // -------------------------------------------------------------------------
    function createDetailedWheel(radius) {
      const wheel = new THREE.Group();
      const rimThickness = radius * 0.16;

      // Outer bronze/gold tire band
      const outerTire = new THREE.Mesh(
        new THREE.TorusGeometry(radius, rimThickness * 0.28, 12, 48),
        matBronzeBand
      );
      outerTire.castShadow = true;
      wheel.add(outerTire);

      // Thick outer wooden rim
      const mainRim = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.93, rimThickness * 0.52, 16, 48),
        matWoodPrimary
      );
      mainRim.castShadow = true;
      wheel.add(mainRim);

      // Stepped inner carved molding ring
      const innerRim = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.84, rimThickness * 0.26, 12, 48),
        matCarvingLight
      );
      wheel.add(innerRim);

      // Multi-tiered turned central hub (nave)
      const hubPts = [
        new THREE.Vector2(0.0, -0.22),
        new THREE.Vector2(radius * 0.13, -0.21),
        new THREE.Vector2(radius * 0.17, -0.15),
        new THREE.Vector2(radius * 0.24, -0.1),
        new THREE.Vector2(radius * 0.24, 0.1),
        new THREE.Vector2(radius * 0.19, 0.15),
        new THREE.Vector2(radius * 0.15, 0.21),
        new THREE.Vector2(radius * 0.08, 0.24),
        new THREE.Vector2(0.0, 0.25)
      ];
      const hubGeo = new THREE.LatheGeometry(hubPts, 24);
      hubGeo.rotateX(Math.PI / 2);
      const hubMesh = new THREE.Mesh(hubGeo, matWoodDeep);
      hubMesh.castShadow = true;
      wheel.add(hubMesh);

      // Decorative gold rings on hub
      [-0.12, 0.12].forEach((z) => {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(radius * 0.23, radius * 0.022, 10, 28),
          matAntiqueGold
        );
        ring.position.z = z;
        wheel.add(ring);
      });

      // 12 sculpted tapered spokes with lotus-leaf collars at hub & rim
      const numSpokes = 12;
      for (let i = 0; i < numSpokes; i++) {
        const angle = (i / numSpokes) * Math.PI * 2;
        const spokeGroup = new THREE.Group();
        spokeGroup.rotation.z = angle;

        // Tapered wooden spoke shaft
        const spoke = new THREE.Mesh(
          new THREE.CylinderGeometry(radius * 0.026, radius * 0.044, radius * 0.62, 10),
          matWoodPrimary
        );
        spoke.position.y = radius * 0.52;
        spoke.castShadow = true;
        spokeGroup.add(spoke);

        // Hub-end flared lotus collar
        const hubCollar = new THREE.Mesh(
          new THREE.ConeGeometry(radius * 0.068, radius * 0.14, 8),
          matCarvingLight
        );
        hubCollar.position.y = radius * 0.28;
        hubCollar.rotation.z = Math.PI;
        spokeGroup.add(hubCollar);

        // Rim-end teardrop lotus-leaf collar
        const rimCollar = new THREE.Mesh(
          new THREE.ConeGeometry(radius * 0.072, radius * 0.14, 8),
          matCarvingLight
        );
        rimCollar.position.y = radius * 0.77;
        spokeGroup.add(rimCollar);

        // Carved boss on rim at spoke base
        const rimBoss = new THREE.Mesh(
          new THREE.SphereGeometry(radius * 0.036, 10, 8),
          matAntiqueGold
        );
        rimBoss.scale.set(1.2, 0.75, 0.9);
        rimBoss.position.set(0, radius * 0.92, rimThickness * 0.42);
        spokeGroup.add(rimBoss);

        // Secondary rim boss between spokes
        const midBoss = new THREE.Mesh(
          new THREE.SphereGeometry(radius * 0.028, 8, 8),
          matCarvingLight
        );
        midBoss.position.set(
          Math.sin(Math.PI / numSpokes) * radius * 0.93,
          Math.cos(Math.PI / numSpokes) * radius * 0.93,
          rimThickness * 0.44
        );
        spokeGroup.add(midBoss);

        wheel.add(spokeGroup);
      }

      return wheel;
    }

    // -------------------------------------------------------------------------
    // 2. ORNATE CHARIOT MODEL (Matches reference 3DC62864-7DD8-44C4-83A4-71AF7555E63E.png)
    // -------------------------------------------------------------------------
export function createChariotModel() {
  const chariotGroup = new THREE.Group();
  chariotGroup.name = 'chariotGroup';
  const wheelMeshes = [];
  initMaterials();

      // --- A. Continuous Sweeping Curved Side Chassis (Left & Right) ---
      const chassisShape = new THREE.Shape();
      // Start at bottom rear volute tail curl
      chassisShape.moveTo(-2.55, 1.32);
      chassisShape.bezierCurveTo(-2.78, 1.35, -2.76, 1.62, -2.52, 1.62);
      // Sweep up along rear curved tail to rear canopy deck
      chassisShape.bezierCurveTo(-2.32, 1.62, -2.28, 2.02, -2.18, 2.06);
      chassisShape.lineTo(-0.55, 2.06);
      // Deep U-shaped center well sweeping down between rear canopy and driver seat
      chassisShape.bezierCurveTo(-0.22, 2.06, -0.15, 1.18, 0.35, 1.18);
      chassisShape.bezierCurveTo(0.85, 1.18, 0.92, 1.98, 1.28, 1.98);
      // Front driver deck extending forward
      chassisShape.lineTo(1.78, 1.98);
      // Graceful curved prow rising up into ram-horn scroll finial
      chassisShape.bezierCurveTo(2.05, 1.98, 2.25, 2.32, 2.28, 2.75);
      chassisShape.bezierCurveTo(2.3, 2.95, 2.52, 2.98, 2.56, 2.78);
      chassisShape.bezierCurveTo(2.58, 2.66, 2.46, 2.62, 2.42, 2.7);
      // Outer prow curve descending back to front wheel arch
      chassisShape.bezierCurveTo(2.32, 2.28, 2.22, 1.72, 2.0, 1.44);
      // Front wheel arch cutout
      chassisShape.bezierCurveTo(1.78, 1.12, 1.05, 1.12, 0.88, 1.44);
      // Bottom of center U-well
      chassisShape.bezierCurveTo(0.75, 1.04, -0.05, 1.04, -0.35, 1.38);
      // Rear wheel arch cutout
      chassisShape.bezierCurveTo(-0.7, 1.76, -1.85, 1.76, -2.18, 1.38);
      chassisShape.bezierCurveTo(-2.3, 1.24, -2.42, 1.28, -2.55, 1.32);

      const chassisExtrude = new THREE.ExtrudeGeometry(chassisShape, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.032,
        bevelSize: 0.028,
        bevelSegments: 3
      });

      // Place mirrored left & right side chassis panels
      [-0.86, 0.72].forEach((zPos, sideIdx) => {
        const sideMesh = new THREE.Mesh(chassisExtrude, matWoodPrimary);
        sideMesh.position.z = zPos;
        sideMesh.castShadow = true;
        sideMesh.receiveShadow = true;
        chariotGroup.add(sideMesh);

        // Side face Z offset for raised 3D scrollwork carvings
        const carveZ = sideIdx === 0 ? zPos - 0.036 : zPos + 0.176;

        // Raised floral scrollwork above rear wheel arch
        chariotGroup.add(createScrollVine([
          [-2.05, 1.76, carveZ],
          [-1.78, 1.9, carveZ],
          [-1.42, 1.88, carveZ],
          [-1.12, 1.94, carveZ],
          [-0.78, 1.82, carveZ]
        ], 0.028, matCarvingLight));

        chariotGroup.add(createScrollVine([
          [-1.48, 1.88, carveZ],
          [-1.36, 1.98, carveZ],
          [-1.25, 1.86, carveZ]
        ], 0.022, matAntiqueGold));

        // Raised floral scrollwork above front wheel arch
        chariotGroup.add(createScrollVine([
          [0.95, 1.56, carveZ],
          [1.24, 1.78, carveZ],
          [1.56, 1.7, carveZ],
          [1.82, 1.82, carveZ]
        ], 0.03, matCarvingLight));

        chariotGroup.add(createScrollVine([
          [1.28, 1.76, carveZ],
          [1.42, 1.9, carveZ],
          [1.54, 1.74, carveZ]
        ], 0.022, matAntiqueGold));

        // Scroll vine sweeping up the front prow to the ram-horn finial
        chariotGroup.add(createScrollVine([
          [1.92, 1.62, carveZ],
          [2.16, 1.96, carveZ],
          [2.26, 2.42, carveZ],
          [2.38, 2.74, carveZ]
        ], 0.028, matCarvingLight));

        // Tight decorative volute boss on rear tail curl
        const rearBoss = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.028, 8, 18), matAntiqueGold);
        rearBoss.position.set(-2.55, 1.47, carveZ);
        chariotGroup.add(rearBoss);

        // Ram-horn scroll boss on front prow tip
        const prowBoss = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.024, 8, 18), matAntiqueGold);
        prowBoss.position.set(2.43, 2.75, carveZ);
        chariotGroup.add(prowBoss);
      });

      // Connecting floor decks inside the chassis
      const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.16, 1.62), matWoodDeep);
      rearDeck.position.set(-1.35, 1.98, 0);
      rearDeck.receiveShadow = true;
      const wellFloor = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 1.62), matWoodDeep);
      wellFloor.position.set(0.35, 1.24, 0);
      wellFloor.receiveShadow = true;
      const driverDeck = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 1.62), matWoodDeep);
      driverDeck.position.set(1.52, 1.92, 0);
      driverDeck.receiveShadow = true;
      chariotGroup.add(rearDeck, wellFloor, driverDeck);

      // Soft terracotta-rust velvet seat cushions
      const rearCushion = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 1.38), matVelvetRust);
      rearCushion.position.set(-1.35, 2.11, 0);
      const driverCushion = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 1.26), matVelvetRust);
      driverCushion.position.set(1.48, 2.05, 0);
      chariotGroup.add(rearCushion, driverCushion);

      // --- B. Balustrade Side Railings & Armrests (Bars on Left & Right) ---
      [-0.79, 0.79].forEach((z) => {
        // Rear canopy seating balustrade: curved top handrail descending toward well
        const rearRailCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-2.12, 2.72, z),
          new THREE.Vector3(-1.62, 2.58, z),
          new THREE.Vector3(-1.05, 2.46, z),
          new THREE.Vector3(-0.62, 2.44, z)
        ]);
        const rearRail = new THREE.Mesh(
          new THREE.TubeGeometry(rearRailCurve, 18, 0.045, 10, false),
          matAntiqueGold
        );
        rearRail.castShadow = true;
        chariotGroup.add(rearRail);

        // Turned vertical balusters (spindles) for rear railing
        [-2.02, -1.8, -1.58, -1.36, -1.14, -0.92, -0.72].forEach((x, idx) => {
          const h = 0.56 - idx * 0.032;
          const b = createTurnedBaluster(h, 0.92);
          b.position.set(x, 2.06, z);
          chariotGroup.add(b);
        });

        // Front driver seating armrests (left & right curved bars + turned balusters)
        const armCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.12, 2.48, z),
          new THREE.Vector3(1.42, 2.46, z),
          new THREE.Vector3(1.74, 2.54, z)
        ]);
        const armRail = new THREE.Mesh(
          new THREE.TubeGeometry(armCurve, 14, 0.042, 10, false),
          matAntiqueGold
        );
        armRail.castShadow = true;
        chariotGroup.add(armRail);

        [1.18, 1.38, 1.58, 1.72].forEach((x, idx) => {
          const b = createTurnedBaluster(idx === 3 ? 0.52 : 0.46, 0.88);
          b.position.set(x, 1.98, z);
          chariotGroup.add(b);
        });
      });

      // Curved backrest with recessed terracotta cushion behind the driver
      const driverBackFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 1.48), matWoodPrimary);
      driverBackFrame.position.set(1.1, 2.42, 0);
      driverBackFrame.rotation.z = 0.12;
      driverBackFrame.castShadow = true;
      const driverBackCushion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 1.24), matVelvetRust);
      driverBackCushion.position.set(1.14, 2.42, 0);
      driverBackCushion.rotation.z = 0.12;
      chariotGroup.add(driverBackFrame, driverBackCushion);

      // Rear backrest panel inside canopy
      const rearBackFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.78, 1.52), matWoodPrimary);
      rearBackFrame.position.set(-2.14, 2.48, 0);
      const rearBackCushion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 1.28), matVelvetRust);
      rearBackCushion.position.set(-2.06, 2.48, 0);
      chariotGroup.add(rearBackFrame, rearBackCushion);

      // --- C. Ornate Canopy Pavilion (Rear) ---
      const pillarCorners = [
        [-2.08, -0.78], [-2.08, 0.78],
        [-0.64, -0.78], [-0.64, 0.78]
      ];
      pillarCorners.forEach(([x, z]) => {
        // Turned lotus-base tapered pillar
        const pPts = [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.12, 0.0),
          new THREE.Vector2(0.11, 0.12),
          new THREE.Vector2(0.075, 0.24),
          new THREE.Vector2(0.095, 0.36),
          new THREE.Vector2(0.068, 0.52),
          new THREE.Vector2(0.056, 1.72),
          new THREE.Vector2(0.088, 1.88),
          new THREE.Vector2(0.115, 2.02),
          new THREE.Vector2(0.0, 2.02)
        ];
        const pillarGeo = new THREE.LatheGeometry(pPts, 16);
        const pillar = new THREE.Mesh(pillarGeo, matWoodPrimary);
        pillar.position.set(x, 2.06, z);
        pillar.castShadow = true;
        chariotGroup.add(pillar);
      });

      // Helper for cusped scalloped Rajasthani/Mughal arch
      function createCuspedArch(span, height, thickness) {
        const shape = new THREE.Shape();
        const hw = span / 2;
        shape.moveTo(-hw, 0);
        shape.lineTo(-hw, height);
        shape.lineTo(hw, height);
        shape.lineTo(hw, 0);
        // Inner cusped lobes
        shape.quadraticCurveTo(hw * 0.72, height * 0.18, hw * 0.62, height * 0.42);
        shape.quadraticCurveTo(hw * 0.34, height * 0.52, hw * 0.22, height * 0.72);
        shape.quadraticCurveTo(0, height * 0.92, -hw * 0.22, height * 0.72);
        shape.quadraticCurveTo(-hw * 0.34, height * 0.52, -hw * 0.62, height * 0.42);
        shape.quadraticCurveTo(-hw * 0.72, height * 0.18, -hw, 0);

        const geo = new THREE.ExtrudeGeometry(shape, {
          depth: thickness,
          bevelEnabled: true,
          bevelThickness: 0.015,
          bevelSize: 0.015,
          bevelSegments: 2
        });
        geo.center();
        const mesh = new THREE.Mesh(geo, matCarvingLight);
        mesh.castShadow = true;
        return mesh;
      }

      // Arches on all four sides
      const sideArchL = createCuspedArch(1.4, 0.58, 0.08);
      sideArchL.position.set(-1.36, 3.84, -0.78);
      const sideArchR = sideArchL.clone();
      sideArchR.position.z = 0.78;
      const frontArch = createCuspedArch(1.52, 0.58, 0.08);
      frontArch.rotation.y = Math.PI / 2;
      frontArch.position.set(-0.64, 3.84, 0);
      const backArch = frontArch.clone();
      backArch.position.x = -2.08;
      chariotGroup.add(sideArchL, sideArchR, frontArch, backArch);

      // Wide flat cornice roof
      const corniceLower = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 1.92), matWoodDeep);
      corniceLower.position.set(-1.36, 4.18, 0);
      const corniceUpper = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.12, 2.08), matAntiqueGold);
      corniceUpper.position.set(-1.36, 4.3, 0);
      corniceUpper.castShadow = true;
      chariotGroup.add(corniceLower, corniceUpper);

      // Scalloped valance / fringe underneath cornice
      for (let i = -3; i <= 3; i++) {
        [-0.94, 0.94].forEach((z) => {
          const drop = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), matAntiqueGold);
          drop.scale.set(1, 1.4, 0.6);
          drop.position.set(-1.36 + i * 0.26, 4.08, z);
          chariotGroup.add(drop);
        });
      }
      for (let i = -3; i <= 3; i++) {
        [-2.24, -0.48].forEach((x) => {
          const drop = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), matAntiqueGold);
          drop.scale.set(0.6, 1.4, 1);
          drop.position.set(x, 4.08, i * 0.26);
          chariotGroup.add(drop);
        });
      }

      // Four small corner spire finials
      [
        [-2.26, -0.96], [-2.26, 0.96],
        [-0.46, -0.96], [-0.46, 0.96]
      ].forEach(([x, z]) => {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 8), matAntiqueGold);
        sp.position.set(x, 4.5, z);
        chariotGroup.add(sp);
      });

      // 8-sided ribbed curved onion dome
      const domePts = [
        new THREE.Vector2(0.0, 0.88),
        new THREE.Vector2(0.16, 0.82),
        new THREE.Vector2(0.42, 0.68),
        new THREE.Vector2(0.72, 0.44),
        new THREE.Vector2(0.84, 0.16),
        new THREE.Vector2(0.78, 0.0),
        new THREE.Vector2(0.0, 0.0)
      ];
      const domeGeo = new THREE.LatheGeometry(domePts, 8);
      const domeMesh = new THREE.Mesh(domeGeo, matWoodPrimary);
      domeMesh.scale.set(1.02, 1.0, 1.1);
      domeMesh.position.set(-1.36, 4.35, 0);
      domeMesh.castShadow = true;
      chariotGroup.add(domeMesh);

      // Raised vertical dome ribs
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const ribCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-1.36 + Math.cos(a) * 0.82, 4.36, Math.sin(a) * 0.88),
          new THREE.Vector3(-1.36 + Math.cos(a) * 0.72, 4.78, Math.sin(a) * 0.78),
          new THREE.Vector3(-1.36 + Math.cos(a) * 0.36, 5.08, Math.sin(a) * 0.38),
          new THREE.Vector3(-1.36, 5.22, 0)
        ]);
        const rib = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 12, 0.025, 6, false), matCarvingLight);
        chariotGroup.add(rib);
      }

      // Tiered lotus pedestal & pointed kalasha spire finial
      const kBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.14, 12), matAntiqueGold);
      kBase.position.set(-1.36, 5.28, 0);
      const kBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), matAntiqueGold);
      kBulb.position.set(-1.36, 5.46, 0);
      const kTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 12), matAntiqueGold);
      kTip.position.set(-1.36, 5.74, 0);
      chariotGroup.add(kBase, kBulb, kTip);


      // --- D. Detailed Carved Wheels (4 total — larger rear, slightly smaller front) ---
      [
        { x: -1.36, y: 1.08, z: 1.02, r: 1.08 },
        { x: -1.36, y: 1.08, z: -1.02, r: 1.08 },
        { x: 1.44, y: 0.88, z: 1.02, r: 0.88 },
        { x: 1.44, y: 0.88, z: -1.02, r: 0.88 }
      ].forEach((cfg) => {
        const w = createDetailedWheel(cfg.r);
        w.position.set(cfg.x, cfg.y, cfg.z);
        chariotGroup.add(w);
        wheelMeshes.push({ mesh: w, radius: cfg.r });
      });

      const rearAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.28, 14), matWoodDeep);
      rearAxle.rotation.x = Math.PI / 2;
      rearAxle.position.set(-1.36, 1.08, 0);
      const frontAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.28, 14), matWoodDeep);
      frontAxle.rotation.x = Math.PI / 2;
      frontAxle.position.set(1.44, 0.88, 0);
      chariotGroup.add(rearAxle, frontAxle);

      // --- E. Front Undercarriage: Twin Hanging Footstep Stirrups & Yoke Bar ---
      [-0.58, 0.58].forEach((z) => {
        const strut1 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.52, 8), matBronzeBand);
        strut1.position.set(0.18, 0.92, z);
        const strut2 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.52, 8), matBronzeBand);
        strut2.position.set(0.52, 0.92, z);
        const stepPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.22), matWoodPrimary);
        stepPlate.position.set(0.35, 0.66, z);
        chariotGroup.add(strut1, strut2, stepPlate);
      });

      // Sturdy wooden draft pole extending straight forward from front axle
      const draftPole = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.16, 0.2), matWoodDeep);
      draftPole.position.set(3.2, 1.18, 0);
      draftPole.castShadow = true;
      chariotGroup.add(draftPole);

      // Metal collar brackets along draft pole
      [2.25, 3.85, 4.75].forEach((x) => {
        const collar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.21, 0.25), matBronzeBand);
        collar.position.set(x, 1.18, 0);
        chariotGroup.add(collar);
      });

      // Crossbar yoke with hanging curved hooks at tip
      const yokeBar = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 2.55, 14), matWoodPrimary);
      yokeBar.rotation.x = Math.PI / 2;
      yokeBar.position.set(4.8, 1.24, 0);
      yokeBar.castShadow = true;
      chariotGroup.add(yokeBar);

      [-1.08, -0.54, 0.54, 1.08].forEach((z) => {
        const hookCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(4.8, 1.24, z),
          new THREE.Vector3(4.8, 1.04, z),
          new THREE.Vector3(4.92, 0.94, z),
          new THREE.Vector3(5.02, 1.06, z)
        ]);
        const hook = new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 12, 0.024, 8, false), matBronzeBand);
        chariotGroup.add(hook);
      });


  // Guard bar across the foot step: keeps the legs on the step while getting up and down
  const stepGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 12), matAntiqueGold);
  stepGuard.rotation.x = Math.PI / 2;
  stepGuard.position.set(0.35, 1.02, 0);
  chariotGroup.add(stepGuard);

  return { group: chariotGroup, wheels: wheelMeshes.map((w) => w.mesh) };
}
