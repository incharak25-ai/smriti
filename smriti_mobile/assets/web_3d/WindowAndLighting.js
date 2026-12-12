import * as THREE from 'three';
import {
  createTeakWoodTexture,
  createWoodBumpTexture,
  createMorningSkyTexture
} from './textureGenerator.js';

/**
 * Window Architecture, Scenic Indian Morning Vista & Soft Natural Lighting
 */
export function createWindowAndLighting(scene) {
  const windowGroup = new THREE.Group();
  windowGroup.name = 'WindowGroup';

  const woodTex = createTeakWoodTexture(512, 512);
  const woodBump = createWoodBumpTexture(256, 256);
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    bumpMap: woodBump,
    bumpScale: 0.03,
    roughness: 0.42,
    metalness: 0.05
  });

  const winW = 2.4;
  const winH = 1.8;
  const winY = 1.9;
  const zPos = -3.8;

  // 1. Deep Window Sill (traditional Indian wide ledge)
  const sillGeo = new THREE.BoxGeometry(winW + 0.3, 0.08, 0.45);
  const sill = new THREE.Mesh(sillGeo, woodMat);
  sill.position.set(0, winY - winH / 2 - 0.04, zPos + 0.12);
  sill.castShadow = true;
  sill.receiveShadow = true;
  sill.name = 'WindowSill';
  windowGroup.add(sill);

  // 2. Window Frame
  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.2, 0.1, 0.25), woodMat);
  topFrame.position.set(0, winY + winH / 2 + 0.05, zPos);
  topFrame.castShadow = true;
  windowGroup.add(topFrame);

  const leftFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, winH, 0.25), woodMat);
  leftFrame.position.set(-winW / 2 + 0.05, winY, zPos);
  leftFrame.castShadow = true;
  windowGroup.add(leftFrame);

  const rightFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, winH, 0.25), woodMat);
  rightFrame.position.set(winW / 2 - 0.05, winY, zPos);
  rightFrame.castShadow = true;
  windowGroup.add(rightFrame);

  // 3. Central Muntins
  const centerV = new THREE.Mesh(new THREE.BoxGeometry(0.06, winH, 0.12), woodMat);
  centerV.position.set(0, winY, zPos);
  centerV.castShadow = true;
  windowGroup.add(centerV);

  const centerH = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.06, 0.12), woodMat);
  centerH.position.set(0, winY, zPos);
  centerH.castShadow = true;
  windowGroup.add(centerH);

  // 4. Traditional Wrought Iron Window Grill (Jali Lattice)
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1f1b19,
    roughness: 0.82,
    metalness: 0.78
  });

  const grillGroup = new THREE.Group();
  grillGroup.name = 'WindowGrill';

  const numBars = 12;
  const barSpacing = (winW - 0.2) / (numBars + 1);
  for (let i = 1; i <= numBars; i++) {
    const barX = -winW / 2 + 0.1 + i * barSpacing;
    const barGeo = new THREE.CylinderGeometry(0.012, 0.012, winH - 0.08, 12);
    const bar = new THREE.Mesh(barGeo, ironMat);
    bar.position.set(barX, winY, zPos - 0.02);
    bar.castShadow = true;
    grillGroup.add(bar);
  }

  // Ornamental floral diamond rings
  for (let pane = -1; pane <= 1; pane += 2) {
    const ringGeo = new THREE.TorusGeometry(0.12, 0.01, 8, 24);
    const ring1 = new THREE.Mesh(ringGeo, ironMat);
    ring1.position.set(pane * 0.6, winY + 0.45, zPos - 0.02);
    ring1.castShadow = true;
    grillGroup.add(ring1);

    const ring2 = new THREE.Mesh(ringGeo, ironMat);
    ring2.position.set(pane * 0.6, winY - 0.45, zPos - 0.02);
    ring2.castShadow = true;
    grillGroup.add(ring2);
  }
  windowGroup.add(grillGroup);

  // 5. Glass Panes
  const glassGeo = new THREE.PlaneGeometry(winW - 0.2, winH - 0.1);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.12,
    roughness: 0.05,
    transmission: 0.92,
    ior: 1.5,
    reflectivity: 0.45
  });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.position.set(0, winY, zPos);
  windowGroup.add(glass);

  // 6. Outdoor Morning Backdrop Vista
  const skyTex = createMorningSkyTexture();
  const skyGeo = new THREE.CylinderGeometry(9, 9, 7, 32, 1, true, -Math.PI * 0.75, Math.PI * 0.5);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide
  });
  const skyCylinder = new THREE.Mesh(skyGeo, skyMat);
  skyCylinder.position.set(0, 2.5, -6.5);
  skyCylinder.rotation.y = Math.PI;
  windowGroup.add(skyCylinder);

  scene.add(windowGroup);

  // ==========================================
  // SOFT NATURAL MORNING LIGHTING SETUP
  // ==========================================

  // A. Directional Morning Sun Light (Warm, Golden, Softened Penumbra)
  const sunLight = new THREE.DirectionalLight(0xfff2dc, 2.4);
  sunLight.position.set(2.4, 4.4, -6.2);
  sunLight.target.position.set(-0.2, 0.9, -0.6);
  scene.add(sunLight.target);

  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 0.5;
  sunLight.shadow.camera.far = 14;
  sunLight.shadow.camera.left = -3.5;
  sunLight.shadow.camera.right = 3.5;
  sunLight.shadow.camera.top = 3.5;
  sunLight.shadow.camera.bottom = -3.5;
  sunLight.shadow.bias = -0.0003;
  sunLight.shadow.normalBias = 0.02;
  sunLight.shadow.radius = 2.0; // Softens shadow edges naturally
  scene.add(sunLight);

  // B. Soft Skylight (Cool sky fill vs warm ground bounce)
  const hemiLight = new THREE.HemisphereLight(0xcde0f4, 0xdfceb5, 0.85);
  hemiLight.position.set(0, 5, 0);
  scene.add(hemiLight);

  // C. Warm Indirect Terracotta Floor Bounce Light
  // Light hitting the terracotta floor bounces upward, illuminating ceilings & furniture undersides
  const floorBounceLight = new THREE.DirectionalLight(0xe89552, 0.55);
  floorBounceLight.position.set(0, -2, -1);
  floorBounceLight.target.position.set(0, 2, -1);
  scene.add(floorBounceLight.target);
  scene.add(floorBounceLight);

  // D. Window Scatter Bounce Light
  const windowBounceLight = new THREE.PointLight(0xffdfb8, 1.1, 6.0, 1.2);
  windowBounceLight.position.set(0, winY, zPos + 0.4);
  scene.add(windowBounceLight);

  // E. Domestic Ambient Light
  const ambientLight = new THREE.AmbientLight(0xfff0de, 0.45);
  scene.add(ambientLight);

  const controller = {
    sunLight,
    windowBounceLight,
    floorBounceLight,
    hemiLight,
    windowGroup,
    baseIntensity: 2.4,

    update(time) {
      const subtleFlicker = Math.sin(time * 0.4) * 0.04;
      sunLight.intensity = this.baseIntensity + subtleFlicker;
    },

    setTime(hour) {
      this.setTimeOfDay(hour);
    },

    setAtmosphere(preset) {
      switch (preset) {
        case 'dawn':
          this.setTimeOfDay(6.0);
          sunLight.color.setRGB(1.0, 0.65, 0.45);
          hemiLight.color.setRGB(0.75, 0.70, 0.90);
          ambientLight.color.setRGB(1.0, 0.85, 0.75);
          ambientLight.intensity = 0.35;
          break;
        case 'morning':
          this.setTimeOfDay(7.2);
          sunLight.color.setRGB(1.0, 0.92, 0.78);
          hemiLight.color.setRGB(0.80, 0.88, 0.96);
          ambientLight.color.setRGB(1.0, 0.94, 0.87);
          ambientLight.intensity = 0.45;
          break;
        case 'afternoon':
          this.setTimeOfDay(8.8);
          sunLight.color.setRGB(1.0, 0.98, 0.92);
          hemiLight.color.setRGB(0.85, 0.92, 1.0);
          ambientLight.intensity = 0.55;
          break;
        case 'sunset':
          sunLight.position.set(4.2, 2.2, -6.5);
          sunLight.color.setRGB(1.0, 0.48, 0.22);
          sunLight.intensity = 2.2;
          hemiLight.color.setRGB(0.9, 0.55, 0.4);
          ambientLight.color.setRGB(1.0, 0.65, 0.45);
          ambientLight.intensity = 0.35;
          windowBounceLight.color.setRGB(1.0, 0.55, 0.25);
          break;
        case 'night':
          sunLight.position.set(2.0, 4.0, -6.0);
          sunLight.color.setRGB(0.4, 0.5, 0.8);
          sunLight.intensity = 0.35;
          hemiLight.color.setRGB(0.15, 0.2, 0.35);
          ambientLight.color.setRGB(1.0, 0.85, 0.65);
          ambientLight.intensity = 0.6; // warm domestic lamplight inside
          windowBounceLight.intensity = 0.2;
          break;
        default:
          this.setTimeOfDay(7.0);
      }
    },

    setTimeOfDay(hour) {
      const clampedHour = Math.max(5.8, Math.min(9.5, hour));
      const t = (clampedHour - 5.8) / (9.5 - 5.8);

      const sunX = 3.8 - t * 2.8;
      const sunY = 2.6 + t * 3.8;
      const sunZ = -7.0 + t * 1.5;
      sunLight.position.set(sunX, sunY, sunZ);

      const r = 1.0;
      const g = 0.74 + t * 0.23;
      const b = 0.50 + t * 0.45;
      sunLight.color.setRGB(r, g, b);

      this.baseIntensity = 1.8 + t * 1.2;
      sunLight.intensity = this.baseIntensity;
      windowBounceLight.intensity = 0.8 + t * 0.6;
      floorBounceLight.intensity = 0.4 + t * 0.35;
    }
  };

  return controller;
}
