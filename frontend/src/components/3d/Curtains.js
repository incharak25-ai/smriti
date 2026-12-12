import * as THREE from 'three';
import {
  createCurtainWeaveTexture,
  createBrassTexture
} from './textureGenerator.js';

/**
 * Animated Sheer Indian Cotton Curtains
 * Realistic vertex wave deformation simulating a gentle morning breeze through the window
 */
export function createCurtains(scene) {
  const curtainGroup = new THREE.Group();
  curtainGroup.name = 'CurtainsGroup';

  const brassTex = createBrassTexture(256, 256);
  const rodMat = new THREE.MeshStandardMaterial({
    map: brassTex,
    roughness: 0.3,
    metalness: 0.88
  });

  const winW = 2.4;
  const winY = 1.9;
  const winH = 1.8;
  const zPos = -3.8 + 0.22; // In front of the window frame

  // 1. Brass Curtain Rod & Finials
  const rodGeo = new THREE.CylinderGeometry(0.018, 0.018, winW + 0.6, 24);
  const rod = new THREE.Mesh(rodGeo, rodMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, winY + winH / 2 + 0.08, zPos);
  rod.castShadow = true;
  curtainGroup.add(rod);

  // Decorative Brass Finials on Rod Ends
  const finialGeo = new THREE.SphereGeometry(0.038, 16, 16);
  const leftFinial = new THREE.Mesh(finialGeo, rodMat);
  leftFinial.position.set(-winW / 2 - 0.3, winY + winH / 2 + 0.08, zPos);
  curtainGroup.add(leftFinial);

  const rightFinial = new THREE.Mesh(finialGeo, rodMat);
  rightFinial.position.set(winW / 2 + 0.3, winY + winH / 2 + 0.08, zPos);
  curtainGroup.add(rightFinial);

  // 2. Brass Curtain Rings
  const ringGeo = new THREE.TorusGeometry(0.026, 0.005, 8, 18);
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 7; i++) {
      const ring = new THREE.Mesh(ringGeo, rodMat);
      const ringX = side * (0.65 + i * 0.08);
      ring.position.set(ringX, winY + winH / 2 + 0.08, zPos);
      ring.rotation.y = Math.PI / 2;
      curtainGroup.add(ring);
    }
  }

  // 3. Sheer Fabric Panels with High Grid Density for Wave Deformation
  const curtainTex = createCurtainWeaveTexture();
  const fabricMat = new THREE.MeshStandardMaterial({
    map: curtainTex,
    roughness: 0.88,
    metalness: 0.02,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide
  });

  const panelW = 0.95;
  const panelH = winH + 0.15;
  const segX = 24;
  const segY = 32;

  // Left Curtain Panel
  const leftGeo = new THREE.PlaneGeometry(panelW, panelH, segX, segY);
  // Store base original vertex positions for deformation
  const leftOrigPos = leftGeo.attributes.position.clone();
  const leftCurtain = new THREE.Mesh(leftGeo, fabricMat);
  leftCurtain.position.set(-0.85, winY - 0.02, zPos + 0.02);
  leftCurtain.castShadow = true;
  leftCurtain.receiveShadow = true;
  curtainGroup.add(leftCurtain);

  // Right Curtain Panel
  const rightGeo = new THREE.PlaneGeometry(panelW, panelH, segX, segY);
  const rightOrigPos = rightGeo.attributes.position.clone();
  const rightCurtain = new THREE.Mesh(rightGeo, fabricMat);
  rightCurtain.position.set(0.85, winY - 0.02, zPos + 0.02);
  rightCurtain.castShadow = true;
  rightCurtain.receiveShadow = true;
  curtainGroup.add(rightCurtain);

  scene.add(curtainGroup);

  // Wave Animation State
  let breezeSpeed = 1.0;
  let breezeStrength = 1.0;

  return {
    curtainGroup,
    group: curtainGroup, // Alias for backward compatibility & controller standard
    setBreeze(speed, strength) {
      breezeSpeed = speed;
      breezeStrength = strength;
    },
    setBreezeIntensity(val) {
      breezeStrength = val;
    },
    update(time) {
      // Modulate waves so curtain billows with natural puffing intervals
      const gust = (Math.sin(time * 0.8 * breezeSpeed) * 0.5 + 0.5) * breezeStrength;

      // Deform left panel
      const lPos = leftGeo.attributes.position;
      const lOrig = leftOrigPos;
      for (let i = 0; i < lPos.count; i++) {
        const ox = lOrig.getX(i);
        const oy = lOrig.getY(i);
        const oz = lOrig.getZ(i);

        // Amplitude increases toward bottom of curtain
        const bottomFactor = Math.pow(Math.max(0, (panelH / 2 - oy) / panelH), 1.4);

        // Sinusoidal wind ripples traveling down and inward
        const wave1 = Math.sin(time * 2.2 * breezeSpeed + oy * 3.5 + ox * 2.0) * 0.045;
        const wave2 = Math.cos(time * 1.4 * breezeSpeed + oy * 2.0) * 0.025;
        const billow = Math.sin(time * 0.9 * breezeSpeed) * 0.04;

        const dz = (wave1 + wave2 + billow) * bottomFactor * gust;
        const dx = Math.sin(time * 1.8 * breezeSpeed + oy * 2.5) * 0.015 * bottomFactor * gust;

        lPos.setZ(i, oz + dz);
        lPos.setX(i, ox + dx);
      }
      leftGeo.computeVertexNormals();
      leftGeo.attributes.position.needsUpdate = true;

      // Deform right panel
      const rPos = rightGeo.attributes.position;
      const rOrig = rightOrigPos;
      for (let i = 0; i < rPos.count; i++) {
        const ox = rOrig.getX(i);
        const oy = rOrig.getY(i);
        const oz = rOrig.getZ(i);

        const bottomFactor = Math.pow(Math.max(0, (panelH / 2 - oy) / panelH), 1.4);

        const wave1 = Math.sin(time * 2.0 * breezeSpeed + oy * 3.2 - ox * 2.0 + 1.2) * 0.045;
        const wave2 = Math.cos(time * 1.5 * breezeSpeed + oy * 2.2) * 0.025;
        const billow = Math.sin(time * 0.85 * breezeSpeed + 0.5) * 0.04;

        const dz = (wave1 + wave2 + billow) * bottomFactor * gust;
        const dx = -Math.sin(time * 1.7 * breezeSpeed + oy * 2.5) * 0.015 * bottomFactor * gust;

        rPos.setZ(i, oz + dz);
        rPos.setX(i, ox + dx);
      }
      rightGeo.computeVertexNormals();
      rightGeo.attributes.position.needsUpdate = true;
    }
  };
}
