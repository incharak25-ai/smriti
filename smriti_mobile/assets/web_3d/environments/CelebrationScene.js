import * as THREE from 'three';

/**
 * Family Celebration 3D Environment Scene
 * 
 * Features:
 * - Festive courtyard decorated for an Indian wedding / milestone celebration
 * - Ceremonial mandap pillars draped in crimson and gold silk
 * - Scalloped fresh marigold garlands (genda phool torans)
 * - Grand 5-tier brass Samai lamp with glowing flickering flames
 * - Row of glowing brass floor diyas
 * - Wooden easel with framed archival family wedding portrait
 * - Intricate floor Rangoli / Alpana artwork
 * - Warm evening fairy light sparkles
 */
export function createCelebrationScene(interactiveManager, onHotspotClick) {
  const group = new THREE.Group();
  group.name = 'CelebrationScene';

  const animators = [];

  // 1. Festive Courtyard Floor with Center Alpana / Rangoli (24x24m)
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 1024;
  floorCanvas.height = 1024;
  const fctx = floorCanvas.getContext('2d');
  fctx.fillStyle = '#6b2d28'; // Warm terracotta festive floor
  fctx.fillRect(0, 0, 1024, 1024);

  // Large center Rangoli / Alpana motif
  const cx = 512, cy = 512;
  fctx.strokeStyle = '#ffffff'; // White rice flour paste
  fctx.lineWidth = 4;

  // Concentric petal circles
  for (let r = 80; r < 360; r += 70) {
    fctx.beginPath();
    fctx.arc(cx, cy, r, 0, Math.PI * 2);
    fctx.stroke();

    // Floral petals
    const petalCount = 12;
    for (let p = 0; p < petalCount; p++) {
      const angle = (p / petalCount) * Math.PI * 2;
      const px = cx + Math.cos(angle) * r;
      const py = cy + Math.sin(angle) * r;
      fctx.fillStyle = p % 2 === 0 ? '#f59e0b' : '#ef4444'; // Marigold yellow & Kumkum red
      fctx.beginPath();
      fctx.arc(px, py, 18, 0, Math.PI * 2);
      fctx.fill();
    }
  }

  const floorTex = new THREE.CanvasTexture(floorCanvas);
  floorTex.wrapS = THREE.RepeatWrapping;
  floorTex.wrapT = THREE.RepeatWrapping;

  const floorGeo = new THREE.PlaneGeometry(24, 24);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.78,
    metalness: 0.04
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // 2. Ceremonial Mandap Pillars & Silk Drapes
  const mandapGroup = new THREE.Group();
  mandapGroup.position.set(0, 0, -1.8);

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x854d0e, // Polished teak wood
    roughness: 0.55,
    metalness: 0.1
  });
  const silkRedMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b, // Rich crimson Pat silk
    roughness: 0.45,
    side: THREE.DoubleSide
  });

  const pillarPositions = [
    [-2.2, 0, -1.2],
    [2.2, 0, -1.2],
    [-2.2, 0, 1.2],
    [2.2, 0, 1.2]
  ];

  pillarPositions.forEach(([px, _py, pz]) => {
    // Carved column
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 3.4, 16), pillarMat);
    col.position.set(px, 1.7, pz);
    col.castShadow = true;
    mandapGroup.add(col);

    // Pillar base plinth
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.25, 0.42), pillarMat);
    base.position.set(px, 0.125, pz);
    mandapGroup.add(base);

    // Decorative silk wrap on each pillar
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.8, 16, 1, true), silkRedMat);
    drape.position.set(px, 1.6, pz);
    mandapGroup.add(drape);
  });

  // Top header beams connecting columns
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x582e0e, roughness: 0.7 });
  const beamF = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.16, 0.16), beamMat);
  beamF.position.set(0, 3.3, 1.2);
  mandapGroup.add(beamF);

  const beamB = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.16, 0.16), beamMat);
  beamB.position.set(0, 3.3, -1.2);
  mandapGroup.add(beamB);

  // 3. Scalloped Fresh Marigold Garlands (Genda Phool Toran)
  const toranGroup = new THREE.Group();
  toranGroup.name = 'MarigoldToran';
  toranGroup.position.set(0, 3.2, 1.22);

  const marigoldOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.85 });
  const marigoldYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.85 });

  // 3 hanging scallops
  for (let s = -1; s <= 1; s++) {
    const scallopCenter = s * 1.4;
    for (let f = 0; f < 18; f++) {
      const u = (f / 18) * 1.3 - 0.65;
      const drop = Math.cos(u * Math.PI) * 0.28 - 0.28;
      const flowerMat = f % 2 === 0 ? marigoldOrangeMat : marigoldYellowMat;
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), flowerMat);
      flower.position.set(scallopCenter + u, drop, 0);
      toranGroup.add(flower);
    }
  }

  // Gentle garland sway
  animators.push((time) => {
    toranGroup.rotation.x = Math.sin(time * 1.8) * 0.035;
  });

  toranGroup.userData = {
    isInteractive: true,
    name: 'Fresh Marigold Toran',
    type: 'marigold_toran',
    hint: 'Fragrant orange and gold celebratory flower garland',
    onClick: () => onHotspotClick && onHotspotClick('marigold_toran')
  };
  if (interactiveManager) interactiveManager.register(toranGroup);
  mandapGroup.add(toranGroup);

  group.add(mandapGroup);

  // 4. Grand 5-Tier Brass Samai Lamp (Center plinth)
  const samaiGroup = new THREE.Group();
  samaiGroup.name = 'CeremonialSamai';
  samaiGroup.position.set(0, 0, -1.8);

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.25,
    metalness: 0.9
  });

  // Ornate base plinth
  const samaiBase = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.2, 20), brassMat);
  samaiBase.position.y = 0.1;
  samaiBase.castShadow = true;
  samaiGroup.add(samaiBase);

  // Central column stem
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.6, 16), brassMat);
  stem.position.y = 1.0;
  samaiGroup.add(stem);

  // 5 Diya plates going up the stem
  const tiers = [0.45, 0.8, 1.15, 1.5, 1.8];
  tiers.forEach((ty, idx) => {
    const rad = 0.26 - idx * 0.04;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 0.7, 0.04, 16), brassMat);
    plate.position.y = ty;
    samaiGroup.add(plate);

    // Glowing flame on each tier
    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.2,
      roughness: 0.2
    });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 8), flameMat);
    flame.position.set(rad * 0.7, ty + 0.06, 0);
    samaiGroup.add(flame);
  });

  // Samai warm festive point light
  const samaiLight = new THREE.PointLight(0xf59e0b, 1.6, 7.0, 1.8);
  samaiLight.position.set(0, 1.2, 0);
  samaiGroup.add(samaiLight);

  // Flickering candlelight effect
  animators.push((time) => {
    samaiLight.intensity = 1.5 + Math.sin(time * 9.0) * 0.18 + (Math.random() - 0.5) * 0.08;
  });

  samaiGroup.userData = {
    isInteractive: true,
    name: 'Auspicious Brass Samai Lamp',
    type: 'samai_lamp',
    hint: 'Five-tiered ceremonial lamp with sacred glowing wicks',
    onClick: () => onHotspotClick && onHotspotClick('ceremonial_diya')
  };
  if (interactiveManager) interactiveManager.register(samaiGroup);
  group.add(samaiGroup);

  // 5. Wooden Easel with Framed Wedding Portrait
  const easelGroup = new THREE.Group();
  easelGroup.name = 'WeddingPortraitEasel';
  easelGroup.position.set(-1.8, 0, -0.6);
  easelGroup.rotation.y = 0.45;

  const easelMat = new THREE.MeshStandardMaterial({ color: 0x45230d, roughness: 0.8 });

  // Tripod legs
  for (let angle of [-0.2, 0.2]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.8, 8), easelMat);
    leg.position.set(angle, 0.85, 0.05);
    leg.rotation.z = -angle * 0.8;
    easelGroup.add(leg);
  }
  const backLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.7, 8), easelMat);
  backLeg.position.set(0, 0.8, -0.35);
  backLeg.rotation.x = -0.32;
  easelGroup.add(backLeg);

  // Gilded picture frame
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35, metalness: 0.8 });
  const frameBorder = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.04), frameMat);
  frameBorder.position.set(0, 1.15, 0.08);
  easelGroup.add(frameBorder);

  // Archival photo canvas texture (Vintage family wedding photo)
  const photoCanvas = document.createElement('canvas');
  photoCanvas.width = 512;
  photoCanvas.height = 384;
  const pctx = photoCanvas.getContext('2d');
  // Sepia tone background
  pctx.fillStyle = '#f4ebd0';
  pctx.fillRect(0, 0, 512, 384);
  // Elegant gold vignette border
  pctx.strokeStyle = '#927027';
  pctx.lineWidth = 12;
  pctx.strokeRect(16, 16, 480, 352);
  // Couple illustration
  pctx.fillStyle = '#8a5e3d';
  pctx.font = 'bold 24px serif';
  pctx.textAlign = 'center';
  pctx.fillText('Ramesh & Meera', 256, 170);
  pctx.font = 'italic 18px serif';
  pctx.fillText('Winter 1974 • Jorhat', 256, 210);

  const photoTex = new THREE.CanvasTexture(photoCanvas);
  const photoPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 0.55),
    new THREE.MeshBasicMaterial({ map: photoTex })
  );
  photoPlane.position.set(0, 1.15, 0.105);
  easelGroup.add(photoPlane);

  easelGroup.userData = {
    isInteractive: true,
    name: '1974 Wedding Portrait',
    type: 'wedding_photo',
    hint: 'Original family photograph on ceremonial easel',
    onClick: () => onHotspotClick && onHotspotClick('wedding_album')
  };
  if (interactiveManager) interactiveManager.register(easelGroup);
  group.add(easelGroup);

  return {
    mesh: group,
    update: (time) => {
      animators.forEach(fn => fn(time));
    },
    dispose: () => {
      floorGeo.dispose();
      floorMat.dispose();
      floorTex.dispose();
      photoTex.dispose();
    }
  };
}
