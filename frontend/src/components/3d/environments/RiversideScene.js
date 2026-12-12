import * as THREE from 'three';

/**
 * Brahmaputra Riverside 3D Environment Scene
 * 
 * Features:
 * - Serene flowing river plane with animated water ripple displacement
 * - Sandstone ghat steps leading down towards the river
 * - Traditional handcrafted wooden country boat (nao) moored with rope
 * - Riverbank weeping tree arching over the water
 * - Distant sunset mountain hills & golden sky gradient
 * - Glowing brass riverbank lantern on a stone pillar
 * - Gentle drifting river lilies
 */
export function createRiversideScene(interactiveManager, onHotspotClick) {
  const group = new THREE.Group();
  group.name = 'RiversideScene';

  const animators = [];

  // 1. Sandstone Ghat Terrace & Steps (Upper ground)
  const ghatCanvas = document.createElement('canvas');
  ghatCanvas.width = 512;
  ghatCanvas.height = 512;
  const gctx = ghatCanvas.getContext('2d');
  gctx.fillStyle = '#bda082'; // Warm sandstone
  gctx.fillRect(0, 0, 512, 512);
  // Sandstone block lines
  gctx.strokeStyle = '#8c7054';
  gctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 64) {
    gctx.beginPath();
    gctx.moveTo(0, y);
    gctx.lineTo(512, y);
    gctx.stroke();
  }
  const ghatTex = new THREE.CanvasTexture(ghatCanvas);
  ghatTex.wrapS = THREE.RepeatWrapping;
  ghatTex.wrapT = THREE.RepeatWrapping;
  ghatTex.repeat.set(8, 4);

  const ghatMat = new THREE.MeshStandardMaterial({
    map: ghatTex,
    roughness: 0.88,
    metalness: 0.04
  });

  // Upper terrace floor
  const terraceGeo = new THREE.BoxGeometry(24, 0.4, 6);
  const terrace = new THREE.Mesh(terraceGeo, ghatMat);
  terrace.position.set(0, 0.2, 2.5);
  terrace.receiveShadow = true;
  group.add(terrace);

  // Ghat descending steps
  for (let s = 1; s <= 4; s++) {
    const stepGeo = new THREE.BoxGeometry(24, 0.2, 0.7);
    const step = new THREE.Mesh(stepGeo, ghatMat);
    step.position.set(0, 0.2 - s * 0.16, -0.5 - s * 0.55);
    step.receiveShadow = true;
    group.add(step);
  }

  // 2. Flowing Brahmaputra River Water Plane with Animated Ripples
  const waterGeo = new THREE.PlaneGeometry(28, 20, 64, 48);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a5f, // Deep sacred river blue-gray
    roughness: 0.18,
    metalness: 0.65,
    transparent: true,
    opacity: 0.88
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.48, -7.5);
  water.receiveShadow = true;
  group.add(water);

  // Animate gentle undulating water waves
  const origPos = waterGeo.attributes.position.clone();
  animators.push((time) => {
    const pos = waterGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = origPos.getX(i);
      const v = origPos.getY(i);
      // Dual sinusoidal wave equation
      const wave = Math.sin(u * 0.6 + time * 1.8) * 0.045 + Math.cos(v * 0.8 + time * 1.4) * 0.035;
      pos.setZ(i, wave);
    }
    pos.needsUpdate = true;
    waterGeo.computeVertexNormals();
  });

  // 3. Traditional Handcrafted Wooden Country Boat (Nao)
  const boatGroup = new THREE.Group();
  boatGroup.name = 'WoodenCountryBoat';
  boatGroup.position.set(-2.0, -0.42, -3.8);
  boatGroup.rotation.y = 0.35;

  const boatWoodMat = new THREE.MeshStandardMaterial({
    color: 0x45220d, // Dark weathered teak/sal
    roughness: 0.75
  });

  // Boat hull (Curved elongated shape)
  const hullGeo = new THREE.CylinderGeometry(0.55, 0.2, 3.6, 12, 1, false, 0, Math.PI);
  hullGeo.rotateZ(Math.PI / 2);
  hullGeo.rotateY(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, boatWoodMat);
  hull.scale.set(0.65, 0.45, 1.0);
  boatGroup.add(hull);

  // Pointed prow and stern caps
  const prowGeo = new THREE.ConeGeometry(0.28, 0.6, 8);
  prowGeo.rotateX(-Math.PI / 2);
  const prow = new THREE.Mesh(prowGeo, boatWoodMat);
  prow.position.set(0, 0.08, -1.9);
  boatGroup.add(prow);

  const stern = new THREE.Mesh(prowGeo, boatWoodMat);
  stern.rotation.y = Math.PI;
  stern.position.set(0, 0.08, 1.9);
  boatGroup.add(stern);

  // Interior wooden bench slats
  const slatMat = new THREE.MeshStandardMaterial({ color: 0x6e3814, roughness: 0.8 });
  for (let z of [-0.6, 0.1, 0.8]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.18), slatMat);
    slat.position.set(0, 0.04, z);
    boatGroup.add(slat);
  }

  // Mooring Bamboo Post & Rope
  const postMat = new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.9 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.2, 10), postMat);
  post.position.set(-0.7, 0.2, 0.4);
  boatGroup.add(post);

  // Rope line connecting boat to post
  const ropeMat = new THREE.MeshBasicMaterial({ color: 0x8a6e4e });
  const ropeGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0.1, -0.8),
    new THREE.Vector3(-0.35, 0.25, -0.2),
    new THREE.Vector3(-0.7, 0.5, 0.4)
  ]);
  const rope = new THREE.Line(ropeGeo, ropeMat);
  boatGroup.add(rope);

  // Boat bobbing on the water waves
  animators.push((time) => {
    boatGroup.position.y = -0.42 + Math.sin(time * 1.6) * 0.035;
    boatGroup.rotation.z = Math.sin(time * 1.3) * 0.025;
    boatGroup.rotation.x = Math.cos(time * 1.1) * 0.015;
  });

  boatGroup.userData = {
    isInteractive: true,
    name: 'Moored Country Boat (Nao)',
    type: 'wooden_boat',
    hint: 'Handcrafted riverboat resting peacefully by the ghat',
    onClick: () => onHotspotClick && onHotspotClick('wooden_boat')
  };
  if (interactiveManager) interactiveManager.register(boatGroup);
  group.add(boatGroup);

  // 4. Glowing Brass Riverbank Lantern on Stone Post
  const lanternPost = new THREE.Group();
  lanternPost.name = 'GhatLantern';
  lanternPost.position.set(2.4, 0.4, 0.5);

  const stonePillarMat = new THREE.MeshStandardMaterial({ color: 0x94806a, roughness: 0.9 });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.4, 12), stonePillarMat);
  pillar.position.y = 0.7;
  pillar.castShadow = true;
  lanternPost.add(pillar);

  // Brass lantern housing
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35, metalness: 0.85 });
  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.05, 12), brassMat);
  lanternBase.position.y = 1.42;
  lanternPost.add(lanternBase);

  // Glass globe with glowing warm flame
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    transparent: true,
    opacity: 0.75
  });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), glassMat);
  globe.position.y = 1.55;
  lanternPost.add(globe);

  // Lantern cap
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.1, 12), brassMat);
  cap.position.y = 1.7;
  lanternPost.add(cap);

  // Warm point light casting glow on ghat steps
  const lanternLight = new THREE.PointLight(0xf59e0b, 1.2, 5.0, 1.8);
  lanternLight.position.set(0, 1.55, 0);
  lanternPost.add(lanternLight);

  // Flickering lantern flame
  animators.push((time) => {
    lanternLight.intensity = 1.1 + Math.sin(time * 8.0) * 0.15 + (Math.random() - 0.5) * 0.08;
  });

  lanternPost.userData = {
    isInteractive: true,
    name: 'Ghat Brass Lantern',
    type: 'lantern',
    hint: 'Warm beacon glowing gently in the sunset breeze',
    onClick: () => onHotspotClick && onHotspotClick('sunset_lantern')
  };
  if (interactiveManager) interactiveManager.register(lanternPost);
  group.add(lanternPost);

  // 5. Riverbank Weeping Tree (Right side arching over water)
  const treeGroup = new THREE.Group();
  treeGroup.position.set(3.8, 0.4, -2.5);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x422a18, roughness: 0.88 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 4.2, 10), trunkMat);
  trunk.position.y = 2.1;
  trunk.rotation.z = -0.18; // Leans over the water
  trunk.castShadow = true;
  treeGroup.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0x2d4a22,
    roughness: 0.85
  });
  for (let f = 0; f < 5; f++) {
    const fMesh = new THREE.Mesh(new THREE.SphereGeometry(0.8 + (f % 2) * 0.3, 10, 8), foliageMat);
    fMesh.scale.set(1.4, 0.8, 1.2);
    fMesh.position.set(-0.6 - f * 0.3, 3.8 + (f % 3) * 0.4, (f - 2) * 0.5);
    treeGroup.add(fMesh);
  }
  group.add(treeGroup);

  // 6. Sunset Horizon Mountain Silhouette & Sky Backdrop Plane
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 1024;
  skyCanvas.height = 512;
  const sctx = skyCanvas.getContext('2d');

  // Sunset sky gradient
  const sGrad = sctx.createLinearGradient(0, 0, 0, 512);
  sGrad.addColorStop(0, '#f97316'); // Golden orange
  sGrad.addColorStop(0.35, '#fb923c');
  sGrad.addColorStop(0.65, '#fde047'); // Brilliant gold horizon
  sGrad.addColorStop(1.0, '#38bdf8');
  sctx.fillStyle = sGrad;
  sctx.fillRect(0, 0, 1024, 512);

  // Distant mountain ridge silhouette
  sctx.fillStyle = '#312e81'; // Twilight indigo
  sctx.beginPath();
  sctx.moveTo(0, 360);
  sctx.bezierCurveTo(220, 270, 440, 390, 680, 310);
  sctx.bezierCurveTo(840, 260, 960, 330, 1024, 340);
  sctx.lineTo(1024, 512);
  sctx.lineTo(0, 512);
  sctx.fill();

  const skyTex = new THREE.CanvasTexture(skyCanvas);
  const skyGeo = new THREE.PlaneGeometry(32, 16);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.position.set(0, 7, -14.0);
  group.add(skyMesh);

  return {
    mesh: group,
    update: (time) => {
      animators.forEach(fn => fn(time));
    },
    dispose: () => {
      terraceGeo.dispose();
      ghatMat.dispose();
      ghatTex.dispose();
      waterGeo.dispose();
      waterMat.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      skyTex.dispose();
    }
  };
}
