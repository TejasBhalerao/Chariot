// reins.js — Three.js r128 compatible
import * as THREE from 'three';

export function createReinsModel(handPositions, bitWorldAnchors) {
  const reinsGroup = new THREE.Group();
  reinsGroup.name = 'reinsGroup';

  const reinMat = new THREE.MeshStandardMaterial({
    color: 0xf0be4a,
    roughness: 0.24,
    metalness: 0.85,
  });

  bitWorldAnchors.forEach((bitPos, idx) => {
    // handPositions is [left, right]: each horse takes the hand on its own side (bit x < 0 is left).
    const start = handPositions[bitPos.x < 0 ? 0 : 1];
    // Rest point sits between this horse's hand and bit, so each rein has its own path and none meet at one point.
    const restPoint = new THREE.Vector3(
      start.x * 0.85 + bitPos.x * 0.15,
      2.37,
      start.z * 0.85 + bitPos.z * 0.15
    );
    const mid = restPoint.clone().lerp(bitPos, 0.5);
    mid.y -= 0.12 + idx * 0.015;

    const curve = new THREE.CatmullRomCurve3([start.clone(), restPoint, mid, bitPos.clone()]);
    const geom = new THREE.TubeGeometry(curve, 24, 0.022, 8, false);
    const mesh = new THREE.Mesh(geom, reinMat);
    mesh.castShadow = true;
    reinsGroup.add(mesh);
  });

  return {
    group: reinsGroup,
  };
}
