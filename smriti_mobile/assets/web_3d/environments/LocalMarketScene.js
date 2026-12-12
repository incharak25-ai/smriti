import * as THREE from 'three';

/**
 * Local Market 3D Environment Scene
 * 
 * Features:
 * - Colorful cloth awnings (striped terracotta, ochre, forest green)
 * - Wooden market stall with tiered produce steps
 * - Woven wicker produce baskets overflowing with vegetables & fruits
 * - Hanging brass balance weighing scale (Taraju) with chains & pans
 * - Jute sacks of aromatic grains and spices
 * - Cobblestone market alleyway floor
 * - Warm morning market sunlight & realistic shadows
 */
export function createLocalMarketScene(interactiveManager, onHotspotClick) {
  const group = new THREE.Group();
  group.name = 'LocalMarketScene';

  const animators = [];

  // 1. Cobblestone / Brick Market Floor (24x24m)
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const fctx = floorCanvas.getContext('2d');
  fctx.fillStyle = '#785c4a';
  fctx.fillRect(0, 0, 512, 512);

  // Cobblestone paving patterns
  fctx.strokeStyle = '#4e3b2e';
  fctx.lineWidth = 3;
  const tileSize = 64;
  for (let y = 0; y < 512; y += tileSize) {
    const shift = (y / tileSize) % 2 === 0 ? 0 : tileSize / 2;
    for (let x = -shift; x < 512; x += tileSize) {
      fctx.strokeRect(x, y, tileSize, tileSize);
      if (Math.random() > 0.4) {
        fctx.fillStyle = Math.random() > 0.5 ? 'rgba(168, 134, 107, 0.25)' : 'rgba(94, 70, 52, 0.3)';
        fctx.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
      }
    }
  }

  const floorTex = new THREE.CanvasTexture(floorCanvas);
  floorTex.wrapS = THREE.RepeatWrapping;
  floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(12, 12);

  const floorGeo = new THREE.PlaneGeometry(24, 24);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.85,
    metalness: 0.05
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // 2. Timber Vendor Stall (Counter & Posts)
  const stallGroup = new THREE.Group();
  stallGroup.position.set(0, 0, -1.2);

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c381e,
    roughness: 0.78
  });

  // Main vendor counter table
  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.85, 1.4), woodMat);
  counter.position.set(0, 0.425, 0);
  counter.receiveShadow = true;
  counter.castShadow = true;
  stallGroup.add(counter);

  // Tiered step display on counter top
  const stepMat = new THREE.MeshStandardMaterial({ color: 0x472912, roughness: 0.8 });
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 0.45), stepMat);
  step1.position.set(0, 0.93, -0.3);
  stallGroup.add(step1);

  // 4 Canopy Corner Posts
  const postGeo = new THREE.CylinderGeometry(0.06, 0.07, 3.2, 12);
  for (let px of [-1.9, 1.9]) {
    for (let pz of [-0.65, 0.65]) {
      const post = new THREE.Mesh(postGeo, woodMat);
      post.position.set(px, 1.6, pz);
      post.castShadow = true;
      stallGroup.add(post);
    }
  }

  // Crossbeams
  const beamFront = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.1, 0.1), woodMat);
  beamFront.position.set(0, 3.1, 0.65);
  stallGroup.add(beamFront);

  const beamBack = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.1, 0.1), woodMat);
  beamBack.position.set(0, 3.3, -0.65);
  stallGroup.add(beamBack);

  // 3. Striped Canvas Awning Overhead (Terracotta & Saffron Stripes)
  const awningCanvas = document.createElement('canvas');
  awningCanvas.width = 512;
  awningCanvas.height = 512;
  const actx = awningCanvas.getContext('2d');
  const stripeWidth = 512 / 8;
  for (let i = 0; i < 8; i++) {
    actx.fillStyle = i % 2 === 0 ? '#b91c1c' : '#f59e0b'; // Terracotta red & Saffron
    actx.fillRect(i * stripeWidth, 0, stripeWidth, 512);
  }
  const awningTex = new THREE.CanvasTexture(awningCanvas);
  awningTex.wrapS = THREE.RepeatWrapping;
  awningTex.wrapT = THREE.RepeatWrapping;

  const awningMat = new THREE.MeshStandardMaterial({
    map: awningTex,
    roughness: 0.85,
    side: THREE.DoubleSide
  });
  const awningGeo = new THREE.PlaneGeometry(4.3, 1.8, 16, 8);
  const awning = new THREE.Mesh(awningGeo, awningMat);
  awning.position.set(0, 3.25, 0.1);
  awning.rotation.x = Math.PI / 2.6; // Angled forward
  awning.castShadow = true;
  stallGroup.add(awning);

  // Gentle awning breeze flutter
  animators.push((time) => {
    const pos = awningGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y < 0) {
        // Bottom edge flutter
        pos.setZ(i, Math.sin(time * 2.5 + pos.getX(i) * 2) * 0.04);
      }
    }
    pos.needsUpdate = true;
  });

  group.add(stallGroup);

  // 4. Brass Balance Weighing Scale (Taraju) Suspended from front crossbeam
  const scaleGroup = new THREE.Group();
  scaleGroup.name = 'BrassWeighingScale';
  scaleGroup.position.set(0.0, 2.7, -0.55);

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.28,
    metalness: 0.88
  });

  // Center pivot hook & fulcrum beam
  const fulcrumBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 12), brassMat);
  fulcrumBeam.rotation.z = Math.PI / 2;
  scaleGroup.add(fulcrumBeam);

  const centerRing = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 16), brassMat);
  centerRing.position.y = 0.06;
  scaleGroup.add(centerRing);

  // Left & Right scale pans with chains
  const panGeo = new THREE.CylinderGeometry(0.18, 0.12, 0.04, 18);
  const chainMat = new THREE.MeshBasicMaterial({ color: 0x927027 });

  for (let side of [-0.4, 0.4]) {
    const panAssembly = new THREE.Group();
    panAssembly.position.set(side, -0.45, 0);

    const pan = new THREE.Mesh(panGeo, brassMat);
    panAssembly.add(pan);

    // 3 suspended chain links
    for (let ca = 0; ca < 3; ca++) {
      const angle = (ca / 3) * Math.PI * 2;
      const chainLine = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(Math.cos(angle) * 0.16, 0, Math.sin(angle) * 0.16),
        new THREE.Vector3(0, 0.45, 0)
      ]);
      const chain = new THREE.Line(chainLine, chainMat);
      panAssembly.add(chain);
    }
    scaleGroup.add(panAssembly);
  }

  // Interactive Balance Scale
  scaleGroup.userData = {
    isInteractive: true,
    name: 'Traditional Brass Balance Scale',
    type: 'brass_scale',
    hint: 'Brass weights on a hand-calibrated market scale',
    onClick: () => onHotspotClick && onHotspotClick('brass_scale')
  };
  if (interactiveManager) interactiveManager.register(scaleGroup);
  group.add(scaleGroup);

  // Gentle balance sway animation
  animators.push((time) => {
    scaleGroup.rotation.z = Math.sin(time * 1.5) * 0.04;
  });

  // 5. Woven Cane Produce Baskets & Heaps of Vegetables
  const produceGroup = new THREE.Group();
  produceGroup.name = 'MarketVegetables';
  produceGroup.position.set(-0.9, 0.88, -1.0);

  const wickerMat = new THREE.MeshStandardMaterial({ color: 0xc4975e, roughness: 0.9 });

  // Basket 1: Fiery Red King Chillies (Bhut Jolokia)
  const basket1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.18, 16), wickerMat);
  produceGroup.add(basket1);

  const chilliMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
  for (let c = 0; c < 14; c++) {
    const chilli = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 8), chilliMat);
    chilli.position.set((Math.random() - 0.5) * 0.32, 0.12 + Math.random() * 0.04, (Math.random() - 0.5) * 0.32);
    chilli.rotation.set(Math.random() * 0.8, Math.random() * Math.PI, Math.random() * 0.8);
    produceGroup.add(chilli);
  }

  // Basket 2: Fresh Pale Green Gourds & Pumpkins
  const basket2Group = new THREE.Group();
  basket2Group.position.set(0.65, 0, 0.05);

  const basket2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.2, 16), wickerMat);
  basket2Group.add(basket2);

  const gourdMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.6 });
  const gourd1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.35, 12), gourdMat);
  gourd1.rotation.z = Math.PI / 3;
  gourd1.position.set(0, 0.14, 0);
  basket2Group.add(gourd1);

  // Golden Pumpkin
  const pumpkinMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.7 });
  const pumpkin = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), pumpkinMat);
  pumpkin.scale.set(1.2, 0.85, 1.2);
  pumpkin.position.set(0.12, 0.12, 0.08);
  basket2Group.add(pumpkin);

  produceGroup.add(basket2Group);

  produceGroup.userData = {
    isInteractive: true,
    name: 'Fresh Market Baskets',
    type: 'vegetables',
    hint: 'Bhut jolokia chillies, sweet gourds & winter pumpkins',
    onClick: () => onHotspotClick && onHotspotClick('vegetable_basket')
  };
  if (interactiveManager) interactiveManager.register(produceGroup);
  group.add(produceGroup);

  // 6. Jute Sacks of Rice & Spices (Right side)
  const sackGroup = new THREE.Group();
  sackGroup.name = 'SpiceSacks';
  sackGroup.position.set(1.6, 0, -1.1);

  const juteMat = new THREE.MeshStandardMaterial({ color: 0xa88456, roughness: 0.94 });
  const turmericMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.95 });

  // Sack 1: Turmeric
  const sack1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.5, 14), juteMat);
  sack1.position.y = 0.25;
  sack1.castShadow = true;
  sackGroup.add(sack1);

  const turmericTop = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 14), turmericMat);
  turmericTop.position.y = 0.51;
  sackGroup.add(turmericTop);

  // Sack 2: Aromatic Joha Rice
  const riceMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.9 });
  const sack2 = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.62, 14), juteMat);
  sack2.position.set(0.42, 0.31, 0.15);
  sack2.castShadow = true;
  sackGroup.add(sack2);

  const riceTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 14), riceMat);
  riceTop.position.set(0.42, 0.63, 0.15);
  sackGroup.add(riceTop);

  sackGroup.userData = {
    isInteractive: true,
    name: 'Jute Sacks of Spices & Joha Rice',
    type: 'spices',
    hint: 'Golden Assam turmeric powder and fragrant rice grains',
    onClick: () => onHotspotClick && onHotspotClick('jute_sacks')
  };
  if (interactiveManager) interactiveManager.register(sackGroup);
  group.add(sackGroup);

  return {
    mesh: group,
    update: (time) => {
      animators.forEach(fn => fn(time));
    },
    dispose: () => {
      floorGeo.dispose();
      floorMat.dispose();
      floorTex.dispose();
      awningGeo.dispose();
      awningMat.dispose();
      awningTex.dispose();
    }
  };
}
