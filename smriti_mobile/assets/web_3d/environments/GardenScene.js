import * as THREE from 'three';

/**
 * Nature Garden 3D Environment Scene
 * 
 * Features:
 * - Lush green lawn with curved flagstone walking path
 * - Carved stone garden bench under a flowering tree
 * - Traditional stone lotus birdbath / basin with pink lotus blossoms
 * - Blooming regional flowerbeds (Foxtail Orchid / Kopou Phool, Hibiscus)
 * - Drifting pollen / butterfly particles in the morning breeze
 * - Dappled morning sunlight
 */
export function createGardenScene(interactiveManager, onHotspotClick) {
  const group = new THREE.Group();
  group.name = 'NatureGardenScene';

  const animators = [];

  // 1. Lush Green Lawn Ground (24x24m)
  const lawnCanvas = document.createElement('canvas');
  lawnCanvas.width = 512;
  lawnCanvas.height = 512;
  const lctx = lawnCanvas.getContext('2d');
  lctx.fillStyle = '#2d5a27'; // Lush deep grass
  lctx.fillRect(0, 0, 512, 512);

  // Add grass blade texture
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    lctx.fillStyle = Math.random() > 0.5 ? 'rgba(74, 138, 48, 0.4)' : 'rgba(34, 74, 28, 0.45)';
    lctx.fillRect(x, y, 2, 4);
  }

  const lawnTex = new THREE.CanvasTexture(lawnCanvas);
  lawnTex.wrapS = THREE.RepeatWrapping;
  lawnTex.wrapT = THREE.RepeatWrapping;
  lawnTex.repeat.set(12, 12);

  const lawnGeo = new THREE.PlaneGeometry(24, 24);
  const lawnMat = new THREE.MeshStandardMaterial({
    map: lawnTex,
    roughness: 0.88,
    metalness: 0.02
  });
  const lawn = new THREE.Mesh(lawnGeo, lawnMat);
  lawn.rotation.x = -Math.PI / 2;
  lawn.receiveShadow = true;
  group.add(lawn);

  // 2. Meandering Flagstone Path
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x9e9488,
    roughness: 0.82
  });
  const pathCoordinates = [
    [0.1, 0.01, 2.5],
    [0.3, 0.01, 1.8],
    [0.0, 0.01, 1.1],
    [-0.4, 0.01, 0.4],
    [-0.3, 0.01, -0.4],
    [-0.1, 0.01, -1.2],
    [0.2, 0.01, -2.0]
  ];

  pathCoordinates.forEach(([px, py, pz], idx) => {
    const sGeo = new THREE.CylinderGeometry(0.36 + (idx % 2) * 0.08, 0.38 + (idx % 2) * 0.08, 0.02, 12);
    const stone = new THREE.Mesh(sGeo, stoneMat);
    stone.position.set(px, py, pz);
    stone.scale.set(1.2, 1.0, 0.9);
    stone.receiveShadow = true;
    group.add(stone);
  });

  // 3. Carved Stone Lotus Basin / Birdbath (Left side)
  const basinGroup = new THREE.Group();
  basinGroup.name = 'LotusBasin';
  basinGroup.position.set(-1.4, 0, -0.6);

  const carvedStoneMat = new THREE.MeshStandardMaterial({
    color: 0x82786b,
    roughness: 0.75
  });

  // Pedestal base
  const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 0.35, 18), carvedStoneMat);
  bBase.position.y = 0.175;
  bBase.castShadow = true;
  basinGroup.add(bBase);

  // Flared basin bowl
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.35, 0.28, 24), carvedStoneMat);
  bowl.position.y = 0.49;
  bowl.castShadow = true;
  basinGroup.add(bowl);

  // Water surface in bowl
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x1e4e5f,
    roughness: 0.1,
    metalness: 0.6,
    transparent: true,
    opacity: 0.85
  });
  const waterDisk = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), waterMat);
  waterDisk.rotation.x = -Math.PI / 2;
  waterDisk.position.y = 0.58;
  basinGroup.add(waterDisk);

  // Floating Pink Lotus Blossoms & Green Lily Pads
  const padMat = new THREE.MeshStandardMaterial({ color: 0x2e6930, roughness: 0.5 });
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.4 });

  for (let l = 0; l < 4; l++) {
    const angle = (l / 4) * Math.PI * 2 + 0.3;
    const dist = 0.28 + (l % 2) * 0.14;
    const lx = Math.cos(angle) * dist;
    const lz = Math.sin(angle) * dist;

    // Lily pad
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(lx, 0.585, lz);
    basinGroup.add(pad);

    // Lotus flower on pad
    const lotus = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.08, 8), petalMat);
    lotus.position.set(lx, 0.62, lz);
    basinGroup.add(lotus);
  }

  basinGroup.userData = {
    isInteractive: true,
    name: 'Carved Stone Lotus Basin',
    type: 'lotus_basin',
    hint: 'Tranquil water bowl with floating pink lotus blossoms',
    onClick: () => onHotspotClick && onHotspotClick('lotus_basin')
  };
  if (interactiveManager) interactiveManager.register(basinGroup);
  group.add(basinGroup);

  // 4. Carved Stone Garden Bench (Right side)
  const benchGroup = new THREE.Group();
  benchGroup.name = 'GardenBench';
  benchGroup.position.set(1.5, 0, -0.4);
  benchGroup.rotation.y = -0.35;

  // Seat slab
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x9c9386, roughness: 0.7 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.55), seatMat);
  seat.position.set(0, 0.48, 0);
  seat.castShadow = true;
  benchGroup.add(seat);

  // Bench legs
  for (let lx of [-0.6, 0.6]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.43, 0.45), seatMat);
    leg.position.set(lx, 0.215, 0);
    leg.castShadow = true;
    benchGroup.add(leg);
  }

  benchGroup.userData = {
    isInteractive: true,
    name: 'Carved Stone Garden Bench',
    type: 'garden_bench',
    hint: 'Rest in the gentle morning breeze under the flowering tree',
    onClick: () => onHotspotClick && onHotspotClick('garden_bench')
  };
  if (interactiveManager) interactiveManager.register(benchGroup);
  group.add(benchGroup);

  // 5. Blooming Foxtail Orchid (Kopou Phool) Cluster & Hibiscus Shrub
  const flowerBed = new THREE.Group();
  flowerBed.name = 'OrchidFlowerBed';
  flowerBed.position.set(0.2, 0, -1.8);

  const orchidPurpleMat = new THREE.MeshStandardMaterial({ color: 0x9333ea, roughness: 0.4 });
  const hibiscusRedMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 });
  const shrubGreenMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.7 });

  // Foliage mound
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 10), shrubGreenMat);
  mound.scale.set(1.6, 0.65, 1.1);
  mound.position.y = 0.35;
  mound.castShadow = true;
  flowerBed.add(mound);

  // Pendulous Foxtail Orchid spikes (Kopou Phool)
  for (let s = 0; s < 5; s++) {
    const spike = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.38, 8), orchidPurpleMat);
    spike.position.set(-0.5 + s * 0.25, 0.65, 0.18);
    spike.rotation.x = 0.35;
    flowerBed.add(spike);
  }

  // Red Hibiscus blossoms
  for (let h = 0; h < 6; h++) {
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), hibiscusRedMat);
    flower.position.set(-0.6 + h * 0.24, 0.75 + (h % 2) * 0.1, -0.15 + (h % 3) * 0.15);
    flowerBed.add(flower);
  }

  flowerBed.userData = {
    isInteractive: true,
    name: 'Kopou Phool (Foxtail Orchid) Flowerbed',
    type: 'orchid_bed',
    hint: 'Beloved regional orchid and crimson hibiscus in full bloom',
    onClick: () => onHotspotClick && onHotspotClick('foxtail_orchid')
  };
  if (interactiveManager) interactiveManager.register(flowerBed);
  group.add(flowerBed);

  // 6. Floating Pollen & Butterfly Particle System
  const particleCount = 45;
  const particleGeo = new THREE.BufferGeometry();
  const particlePositions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    particlePositions[i * 3] = (Math.random() - 0.5) * 8.0;
    particlePositions[i * 3 + 1] = 0.5 + Math.random() * 2.8;
    particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 6.0;
  }
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

  const particleMat = new THREE.PointsMaterial({
    color: 0xfef08a,
    size: 0.045,
    transparent: true,
    opacity: 0.75
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  group.add(particles);

  animators.push((time) => {
    const pos = particleGeo.attributes.position;
    for (let i = 0; i < particleCount; i++) {
      let y = pos.getY(i) + Math.sin(time + i) * 0.003;
      let x = pos.getX(i) + Math.cos(time * 0.6 + i) * 0.003;
      pos.setY(i, y);
      pos.setX(i, x);
    }
    pos.needsUpdate = true;
  });

  return {
    mesh: group,
    update: (time) => {
      animators.forEach(fn => fn(time));
    },
    dispose: () => {
      lawnGeo.dispose();
      lawnMat.dispose();
      lawnTex.dispose();
      particleGeo.dispose();
      particleMat.dispose();
    }
  };
}
