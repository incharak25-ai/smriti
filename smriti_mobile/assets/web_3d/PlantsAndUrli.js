import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  createMarigoldTexture,
  createBrassTexture
} from './textureGenerator.js';

/**
 * Photorealistic Potted Botanical Plants (Poly Haven),
 * Real Brass Pot / Urli with Floating Marigolds, and Sacred Tulsi
 */
export function createPlantsAndUrli(scene) {
  const floraGroup = new THREE.Group();
  floraGroup.name = 'FloraGroup';

  const marigoldTex = createMarigoldTexture(256, 256);
  const marigoldMat = new THREE.MeshStandardMaterial({
    map: marigoldTex,
    roughness: 0.55,
    metalness: 0.02
  });

  const loader = new GLTFLoader();

  // ==========================================
  // 1. TRADITIONAL BRASS URLI (Poly Haven brass_pot_01)
  // ==========================================
  const urliGroup = new THREE.Group();
  urliGroup.name = 'BrassUrli';
  urliGroup.userData = {
    isInteractive: true,
    objectType: 'urli',
    title: 'Genda Phool Urli / Traditional Floating Flowers (गेंदा फूल उरली)',
    description: 'A traditional hand-hammered brass vessel filled with fresh water and vibrant marigold blossoms, welcoming peace and auspicious morning energy.'
  };

  const urliX = -0.72;
  const urliZ = -0.65;
  const urliY = 0.88; // On table
  urliGroup.position.set(urliX, urliY, urliZ);

  // Load authentic hand-hammered brass pot
  console.log('[Smriti 3D] Requesting assets/brass_pot_01/brass_pot_01.gltf');
  loader.load(
    '/assets/brass_pot_01/brass_pot_01.gltf',
    (gltf) => {
      console.log('[Smriti 3D] brass_pot_01 loaded successfully');
      const pot = gltf.scene;
      pot.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            child.material.envMapIntensity = 1.4;
          }
        }
      });
      // Scale to appropriate table-top urli size
      pot.scale.set(0.65, 0.45, 0.65);
      pot.position.y = 0;
      urliGroup.add(pot);
    },
    undefined,
    (err) => {
      console.warn('Fallback: procedural brass bowl', err);
      const brassTex = createBrassTexture(256, 256);
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.12, 0.08, 32),
        new THREE.MeshStandardMaterial({ map: brassTex, metalness: 0.9, roughness: 0.25 })
      );
      bowl.position.y = 0.04;
      bowl.castShadow = true;
      urliGroup.add(bowl);
    }
  );

  // Water Surface inside Urli
  const waterGeo = new THREE.CircleGeometry(0.18, 32);
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x8ec2ce,
    transparent: true,
    opacity: 0.72,
    roughness: 0.04,
    transmission: 0.75,
    ior: 1.333,
    reflectivity: 0.6
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.095;
  water.receiveShadow = true;
  urliGroup.add(water);

  // Floating Fresh Marigolds (Genda Phool)
  const flowers = [];
  const flowerOffsets = [
    { x: 0, z: 0, scale: 0.048, rot: 0 },
    { x: 0.07, z: 0.04, scale: 0.038, rot: 1.1 },
    { x: -0.06, z: 0.05, scale: 0.042, rot: 2.3 },
    { x: 0.05, z: -0.07, scale: 0.036, rot: 3.8 },
    { x: -0.06, z: -0.05, scale: 0.034, rot: 4.9 }
  ];

  flowerOffsets.forEach((fo, idx) => {
    const flower = new THREE.Group();
    flower.position.set(fo.x, 0.098, fo.z);

    const dome1 = new THREE.Mesh(new THREE.SphereGeometry(fo.scale, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), marigoldMat);
    dome1.scale.set(1, 0.6, 1);
    dome1.castShadow = true;
    flower.add(dome1);

    const dome2 = new THREE.Mesh(new THREE.SphereGeometry(fo.scale * 0.75, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), marigoldMat);
    dome2.scale.set(1, 0.7, 1);
    dome2.position.y = fo.scale * 0.18;
    flower.add(dome2);

    urliGroup.add(flower);
    flowers.push({
      mesh: flower,
      phase: idx * 1.1
    });
  });

  floraGroup.add(urliGroup);

  // ==========================================
  // 2. REALISTIC POTTED HOUSEPLANT (Poly Haven potted_plant_01)
  // ==========================================
  // Positioned on the floor near the right window corner
  console.log('[Smriti 3D] Requesting assets/potted_plant_01/potted_plant_01.gltf');
  loader.load(
    '/assets/potted_plant_01/potted_plant_01.gltf',
    (gltf) => {
      console.log('[Smriti 3D] potted_plant_01 loaded successfully');
      const plant = gltf.scene;
      plant.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            child.material.envMapIntensity = 0.9;
          }
        }
      });
      // Standardize scale to ~0.75m high
      plant.scale.set(1.4, 1.4, 1.4);
      plant.position.set(2.4, 0, -2.6);
      floraGroup.add(plant);
    },
    undefined,
    (err) => {
      console.warn('Could not load potted plant', err);
    }
  );

  // ==========================================
  // 3. TULSI PLANT (Holy Basil) ON WINDOW SILL
  // ==========================================
  const tulsiGroup = new THREE.Group();
  tulsiGroup.name = 'TulsiPlant';
  tulsiGroup.userData = {
    isInteractive: true,
    objectType: 'tulsi',
    title: 'Tulsi Chauraha / Holy Basil (तुलसी का पौधा)',
    description: 'The sacred Tulsi plant basking on the morning window sill, revered across Indian homes for peace, health, and pure morning air.'
  };

  const winSillY = 1.9 - 1.8 / 2; // ~1.0m
  tulsiGroup.position.set(0.75, winSillY, -3.8 + 0.14);

  // Terracotta Pot
  const potMat = new THREE.MeshStandardMaterial({
    color: 0xba532b,
    roughness: 0.88,
    metalness: 0.02
  });

  const potBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.22, 24), potMat);
  potBody.position.y = 0.11;
  potBody.castShadow = true;
  potBody.receiveShadow = true;
  tulsiGroup.add(potBody);

  const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.015, 12, 24), potMat);
  potRim.rotation.x = Math.PI / 2;
  potRim.position.y = 0.22;
  potRim.castShadow = true;
  tulsiGroup.add(potRim);

  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3d2716, roughness: 0.95 });
  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.13, 20), soilMat);
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.21;
  tulsiGroup.add(soil);

  // Tulsi Stems & Foliage
  const tulsiLeaves = [];
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x54402a, roughness: 0.8 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x2e5927,
    roughness: 0.4,
    side: THREE.DoubleSide
  });

  const mainStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.25, 8), stemMat);
  mainStem.position.y = 0.22 + 0.125;
  mainStem.castShadow = true;
  tulsiGroup.add(mainStem);

  const leafGeo = new THREE.PlaneGeometry(0.05, 0.08);
  const numBranches = 16;
  for (let b = 0; b < numBranches; b++) {
    const branch = new THREE.Group();
    const branchHeight = 0.26 + (b / numBranches) * 0.24;
    const branchAngle = b * 2.4;
    const branchTilt = 0.4 + (b % 3) * 0.1;

    branch.position.set(0, branchHeight, 0);
    branch.rotation.y = branchAngle;
    branch.rotation.z = branchTilt;

    const subStem = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.1, 6), stemMat);
    subStem.position.y = 0.05;
    branch.add(subStem);

    const leaf1 = new THREE.Mesh(leafGeo, leafMat);
    leaf1.position.set(0.02, 0.09, 0);
    leaf1.rotation.y = 0.4;
    leaf1.castShadow = true;
    branch.add(leaf1);

    const leaf2 = new THREE.Mesh(leafGeo, leafMat);
    leaf2.position.set(-0.02, 0.09, 0);
    leaf2.rotation.y = -0.4;
    leaf2.castShadow = true;
    branch.add(leaf2);

    tulsiGroup.add(branch);
    tulsiLeaves.push({
      group: branch,
      baseRotZ: branchTilt,
      phase: b * 0.5
    });
  }

  floraGroup.add(tulsiGroup);

  scene.add(floraGroup);

  let rippleTimer = 0;

  return {
    floraGroup,
    group: floraGroup, // Alias for backward compatibility & controller standard
    urliGroup,
    tulsiGroup,

    triggerUrliInteraction() {
      rippleTimer = 2.5;
    },

    update(time) {
      const rippleSpeed = rippleTimer > 0 ? 4.5 : 1.2;
      const rippleAmp = rippleTimer > 0 ? 0.008 : 0.002;
      if (rippleTimer > 0) rippleTimer -= 0.02;

      flowers.forEach((f) => {
        const wave = Math.sin(time * rippleSpeed + f.phase) * rippleAmp;
        f.mesh.position.y = 0.098 + wave;
        f.mesh.rotation.y += 0.0025;
      });

      tulsiLeaves.forEach((tl) => {
        const flutter = Math.sin(time * 2.4 + tl.phase) * 0.035;
        tl.group.rotation.z = tl.baseRotZ + flutter;
      });
    }
  };
}
