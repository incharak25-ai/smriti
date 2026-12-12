import * as THREE from 'three';
import {
  createTeakWoodTexture,
  createBrassTexture
} from '../textureGenerator.js';

/**
 * Assamese Village 3D Environment Scene
 * 
 * Features:
 * - Rural earthen courtyard with clay textures
 * - Traditional bamboo & mud cottage with thatched roof overhang
 * - Raised bamboo chang (veranda platform)
 * - Dense bamboo grove cluster with swaying culms
 * - Traditional Assamese Japi (conical woven sun hat)
 * - Bell metal Xorai offering vessel
 * - Bihu Dhol drum
 * - Distant tea garden hills vista backdrop
 */
export function createAssameseVillageScene(interactiveManager, onHotspotClick) {
  const group = new THREE.Group();
  group.name = 'AssameseVillageScene';

  const animators = [];

  // 1. Earthen Courtyard Ground (24x24m)
  const groundCanvas = document.createElement('canvas');
  groundCanvas.width = 512;
  groundCanvas.height = 512;
  const gctx = groundCanvas.getContext('2d');
  gctx.fillStyle = '#6e5138'; // Rich alluvial soil
  gctx.fillRect(0, 0, 512, 512);
  // Add subtle earthy speckles
  for (let i = 0; i < 3000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const s = Math.random() * 2 + 1;
    gctx.fillStyle = Math.random() > 0.5 ? 'rgba(84, 58, 36, 0.4)' : 'rgba(145, 114, 84, 0.35)';
    gctx.fillRect(x, y, s, s);
  }
  const groundTex = new THREE.CanvasTexture(groundCanvas);
  groundTex.wrapS = THREE.RepeatWrapping;
  groundTex.wrapT = THREE.RepeatWrapping;
  groundTex.repeat.set(16, 16);

  const groundGeo = new THREE.PlaneGeometry(24, 24);
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.95,
    metalness: 0.02
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // 2. Traditional Cottage Facade (Mud plaster + bamboo posts + thatch roof)
  const cottageGroup = new THREE.Group();
  cottageGroup.position.set(1.5, 0, -2.4);

  // Mud plastered wall
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xd9c2a3, // Warm sandy clay
    roughness: 0.96
  });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.8, 0.15), wallMat);
  wall.position.set(0, 1.4, 0);
  wall.receiveShadow = true;
  cottageGroup.add(wall);

  // Bamboo / Timber Veranda Pillars
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x5c381e,
    roughness: 0.8
  });
  for (let px of [-1.9, 0, 1.9]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.8, 12), pillarMat);
    pillar.position.set(px, 1.4, 0.9);
    pillar.castShadow = true;
    cottageGroup.add(pillar);
  }

  // Raised Bamboo Chang Platform (Veranda floor)
  const changMat = new THREE.MeshStandardMaterial({
    color: 0x8a623a,
    roughness: 0.85
  });
  const chang = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 1.2), changMat);
  chang.position.set(0, 0.11, 0.45);
  chang.receiveShadow = true;
  cottageGroup.add(chang);

  // Thatched Roof Overhang (Golden-brown straw)
  const thatchMat = new THREE.MeshStandardMaterial({
    color: 0x997a45,
    roughness: 0.98
  });
  const thatchGeo = new THREE.ConeGeometry(3.6, 1.2, 4);
  const thatch = new THREE.Mesh(thatchGeo, thatchMat);
  thatch.rotation.y = Math.PI / 4;
  thatch.scale.set(1.3, 1.0, 0.65);
  thatch.position.set(0, 3.1, 0.3);
  thatch.castShadow = true;
  cottageGroup.add(thatch);

  group.add(cottageGroup);

  // 3. Traditional Assamese Japi (Mounted on cottage veranda wall/pillar)
  const japiGroup = new THREE.Group();
  japiGroup.name = 'JapiHat';
  japiGroup.position.set(1.5, 1.9, -1.45);
  japiGroup.rotation.x = 0.15;

  // Conical cane base
  const japiBaseGeo = new THREE.ConeGeometry(0.42, 0.18, 24);
  const japiBaseMat = new THREE.MeshStandardMaterial({
    color: 0xd4b279,
    roughness: 0.88
  });
  const japiBase = new THREE.Mesh(japiBaseGeo, japiBaseMat);
  japiGroup.add(japiBase);

  // Red & Black Velvet decorative trim
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.02, 8, 24), rimMat);
  rim.rotation.x = Math.PI / 2;
  japiGroup.add(rim);

  // Center crest knob
  const knobMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.5 });
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 12), knobMat);
  knob.position.y = 0.1;
  japiGroup.add(knob);

  japiGroup.userData = {
    isInteractive: true,
    name: 'Traditional Assamese Japi',
    type: 'japi',
    hint: 'Woven cane sun hat with colorful motifs',
    onClick: () => onHotspotClick && onHotspotClick('japi_hat')
  };
  if (interactiveManager) interactiveManager.register(japiGroup);
  group.add(japiGroup);

  // 4. Traditional Brass Xorai on low carved stool
  const xoraiGroup = new THREE.Group();
  xoraiGroup.name = 'XoraiOffering';
  xoraiGroup.position.set(0.4, 0.22, -1.8);

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.32,
    metalness: 0.82
  });

  // Footed pedestal
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.18, 16), brassMat);
  foot.position.y = 0.09;
  xoraiGroup.add(foot);

  // Flared plate
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.08, 0.08, 24), brassMat);
  plate.position.y = 0.22;
  xoraiGroup.add(plate);

  // Conical dome lid
  const lid = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 20), brassMat);
  lid.position.y = 0.37;
  xoraiGroup.add(lid);

  // Small finial
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), brassMat);
  finial.position.y = 0.5;
  xoraiGroup.add(finial);

  xoraiGroup.userData = {
    isInteractive: true,
    name: 'Bell Metal Xorai',
    type: 'xorai',
    hint: 'Traditional bell-metal tray of welcome and reverence',
    onClick: () => onHotspotClick && onHotspotClick('bell_metal_xorai')
  };
  if (interactiveManager) interactiveManager.register(xoraiGroup);
  group.add(xoraiGroup);

  // 5. Traditional Bihu Dhol (Drum)
  const dholGroup = new THREE.Group();
  dholGroup.name = 'BihuDhol';
  dholGroup.position.set(2.4, 0.35, -1.4);
  dholGroup.rotation.z = Math.PI / 4;
  dholGroup.rotation.y = 0.2;

  // Wood barrel
  const dholWoodMat = new THREE.MeshStandardMaterial({ color: 0x4a2411, roughness: 0.7 });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.62, 18), dholWoodMat);
  dholGroup.add(barrel);

  // Leather heads on ends
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd6c4a8, roughness: 0.9 });
  const head1 = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.04, 18), skinMat);
  head1.position.y = 0.31;
  dholGroup.add(head1);
  const head2 = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.04, 18), skinMat);
  head2.position.y = -0.31;
  dholGroup.add(head2);

  // Red fabric strap
  const strapMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.8 });
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.02, 8, 20), strapMat);
  strap.rotation.x = Math.PI / 2;
  dholGroup.add(strap);

  dholGroup.userData = {
    isInteractive: true,
    name: 'Bihu Dhol Drum',
    type: 'dhol',
    hint: 'Celebratory drum of spring and rhythm',
    onClick: () => onHotspotClick && onHotspotClick('dhol_drum')
  };
  if (interactiveManager) interactiveManager.register(dholGroup);
  group.add(dholGroup);

  // 6. Lush Bamboo Grove Cluster (Left side)
  const bambooCluster = new THREE.Group();
  bambooCluster.position.set(-2.8, 0, -1.5);

  const stalkMat = new THREE.MeshStandardMaterial({
    color: 0x4d7c0f, // Fresh bamboo green
    roughness: 0.65,
    metalness: 0.08
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x65a30d,
    roughness: 0.6,
    side: THREE.DoubleSide
  });

  const culms = [];
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    const rad = 0.3 + (i % 3) * 0.25;
    const bx = Math.cos(angle) * rad;
    const bz = Math.sin(angle) * rad;
    const h = 4.2 + (i % 4) * 0.6;

    const stalkGroup = new THREE.Group();
    stalkGroup.position.set(bx, 0, bz);

    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, h, 10), stalkMat);
    stalk.position.y = h / 2;
    stalk.castShadow = true;
    stalkGroup.add(stalk);

    // Bamboo nodes
    for (let ny = 0.6; ny < h; ny += 0.5) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.012, 6, 12), stalkMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ny;
      stalkGroup.add(ring);
    }

    // Leaf tufts near top
    for (let ly = h * 0.6; ly < h; ly += 0.7) {
      const leafGeo = new THREE.PlaneGeometry(0.35, 0.12);
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set((Math.random() - 0.5) * 0.15, ly, (Math.random() - 0.5) * 0.15);
      leaf.rotation.set(Math.random() * 0.4, Math.random() * Math.PI, Math.random() * 0.4);
      stalkGroup.add(leaf);
    }

    bambooCluster.add(stalkGroup);
    culms.push({ group: stalkGroup, offset: i * 0.7, maxAngle: 0.04 + (i % 3) * 0.015 });
  }
  group.add(bambooCluster);

  // Animate gentle bamboo sway
  animators.push((time) => {
    culms.forEach(c => {
      c.group.rotation.z = Math.sin(time * 1.2 + c.offset) * c.maxAngle;
      c.group.rotation.x = Math.cos(time * 0.9 + c.offset) * (c.maxAngle * 0.5);
    });
  });

  // 7. Tea Garden Vista Backdrop Plane (Distant undulating hills)
  const vistaCanvas = document.createElement('canvas');
  vistaCanvas.width = 1024;
  vistaCanvas.height = 512;
  const vctx = vistaCanvas.getContext('2d');

  // Morning sky gradient
  const skyGrad = vctx.createLinearGradient(0, 0, 0, 512);
  skyGrad.addColorStop(0, '#fef3c7'); // Soft morning gold
  skyGrad.addColorStop(0.4, '#fed7aa');
  skyGrad.addColorStop(1.0, '#bbf7d0');
  vctx.fillStyle = skyGrad;
  vctx.fillRect(0, 0, 1024, 512);

  // Distant misty green hills
  vctx.fillStyle = '#65a30d';
  vctx.beginPath();
  vctx.moveTo(0, 340);
  vctx.bezierCurveTo(240, 260, 480, 380, 720, 290);
  vctx.bezierCurveTo(860, 240, 960, 310, 1024, 330);
  vctx.lineTo(1024, 512);
  vctx.lineTo(0, 512);
  vctx.fill();

  // Closer tea garden contours
  vctx.fillStyle = '#365314';
  vctx.beginPath();
  vctx.moveTo(0, 410);
  vctx.bezierCurveTo(280, 370, 560, 430, 800, 380);
  vctx.bezierCurveTo(920, 360, 980, 400, 1024, 420);
  vctx.lineTo(1024, 512);
  vctx.lineTo(0, 512);
  vctx.fill();

  const vistaTex = new THREE.CanvasTexture(vistaCanvas);
  const vistaGeo = new THREE.PlaneGeometry(28, 14);
  const vistaMat = new THREE.MeshBasicMaterial({ map: vistaTex, fog: true });
  const vista = new THREE.Mesh(vistaGeo, vistaMat);
  vista.position.set(0, 6, -8.5);
  group.add(vista);

  return {
    mesh: group,
    update: (time) => {
      animators.forEach(fn => fn(time));
    },
    dispose: () => {
      groundGeo.dispose();
      groundMat.dispose();
      groundTex.dispose();
      vistaGeo.dispose();
      vistaMat.dispose();
      vistaTex.dispose();
    }
  };
}
