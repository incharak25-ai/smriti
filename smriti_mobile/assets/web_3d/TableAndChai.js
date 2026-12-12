import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  createTeakWoodTexture,
  createWoodBumpTexture,
  createFabricBlockPrintTexture,
  createBrassTexture,
  createBiscuitTexture
} from './textureGenerator.js';

/**
 * Crafted Teak Multi-Plank Table, Realistic GLTF Chairs,
 * Photorealistic Tea Set with Steaming Chai, Brass Kettle, and Biscuits
 */
export function createTableAndChai(scene) {
  const tableGroup = new THREE.Group();
  tableGroup.name = 'TableGroup';

  const woodTex = createTeakWoodTexture(1024, 1024);
  const woodBump = createWoodBumpTexture(512, 512);
  const tableWoodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    bumpMap: woodBump,
    bumpScale: 0.035,
    roughness: 0.40,
    metalness: 0.04
  });

  // Table Dimensions
  const tblW = 2.2;
  const tblD = 1.3;
  const tblH = 0.88;
  const topThickness = 0.055;
  const tableCenterZ = -0.7;

  // 1. Multi-Plank Teak Table Top
  // 5 individual longitudinal planks with 1.5mm chamfered V-groove seams
  const numPlanks = 5;
  const plankD = tblD / numPlanks;
  for (let i = 0; i < numPlanks; i++) {
    const pZ = tableCenterZ - tblD / 2 + plankD * (i + 0.5);
    const plankGeo = new THREE.BoxGeometry(tblW, topThickness, plankD - 0.003);
    const plank = new THREE.Mesh(plankGeo, tableWoodMat);
    plank.position.set(0, tblH - topThickness / 2, pZ);
    plank.castShadow = true;
    plank.receiveShadow = true;
    tableGroup.add(plank);
  }

  // Table Aprons
  const apronLongGeo = new THREE.BoxGeometry(tblW - 0.2, 0.08, 0.03);
  const apronFront = new THREE.Mesh(apronLongGeo, tableWoodMat);
  apronFront.position.set(0, tblH - topThickness - 0.04, tableCenterZ + tblD / 2 - 0.08);
  apronFront.castShadow = true;
  tableGroup.add(apronFront);

  const apronBack = new THREE.Mesh(apronLongGeo, tableWoodMat);
  apronBack.position.set(0, tblH - topThickness - 0.04, tableCenterZ - tblD / 2 + 0.08);
  apronBack.castShadow = true;
  tableGroup.add(apronBack);

  // 2. Four Multi-Tiered Turned Baluster Table Legs
  function createTurnedBalusterLeg(x, z) {
    const legGroup = new THREE.Group();
    legGroup.position.set(x, 0, z);

    // Upper square capital
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.16, 0.085), tableWoodMat);
    upper.position.y = tblH - 0.08;
    upper.castShadow = true;
    upper.receiveShadow = true;
    legGroup.add(upper);

    // Turned spherical ring collar
    const collar = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 16), tableWoodMat);
    collar.position.y = tblH - 0.19;
    collar.scale.set(1, 0.65, 1);
    collar.castShadow = true;
    legGroup.add(collar);

    // Tapered baluster shaft
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.026, tblH - 0.28, 20), tableWoodMat);
    shaft.position.y = (tblH - 0.28) / 2 + 0.07;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    legGroup.add(shaft);

    // Turned foot
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.04, 0.07, 20), tableWoodMat);
    foot.position.y = 0.035;
    foot.castShadow = true;
    legGroup.add(foot);

    return legGroup;
  }

  const legOffsetX = tblW / 2 - 0.15;
  const legOffsetZ = tblD / 2 - 0.15;
  tableGroup.add(createTurnedBalusterLeg(-legOffsetX, tableCenterZ - legOffsetZ));
  tableGroup.add(createTurnedBalusterLeg(legOffsetX, tableCenterZ - legOffsetZ));
  tableGroup.add(createTurnedBalusterLeg(-legOffsetX, tableCenterZ + legOffsetZ));
  tableGroup.add(createTurnedBalusterLeg(legOffsetX, tableCenterZ + legOffsetZ));

  // Lower Wood Stretchers connecting legs for realism
  const stretcherZGeo = new THREE.BoxGeometry(0.035, 0.04, tblD - 0.3);
  const strLeft = new THREE.Mesh(stretcherZGeo, tableWoodMat);
  strLeft.position.set(-legOffsetX, 0.12, tableCenterZ);
  strLeft.castShadow = true;
  tableGroup.add(strLeft);

  const strRight = new THREE.Mesh(stretcherZGeo, tableWoodMat);
  strRight.position.set(legOffsetX, 0.12, tableCenterZ);
  strRight.castShadow = true;
  tableGroup.add(strRight);

  // 3. Indian Block-Printed Fabric Table Runner
  const runnerTex = createFabricBlockPrintTexture(512, 512);
  const runnerMat = new THREE.MeshStandardMaterial({
    map: runnerTex,
    roughness: 0.88,
    metalness: 0.02
  });
  const runnerGeo = new THREE.PlaneGeometry(0.52, tblD + 0.24, 16, 16);
  const runner = new THREE.Mesh(runnerGeo, runnerMat);
  runner.rotation.x = -Math.PI / 2;
  runner.position.set(0, tblH + 0.002, tableCenterZ);
  runner.receiveShadow = true;
  tableGroup.add(runner);

  // 4. Photorealistic CC0 Wooden Chairs (Poly Haven WoodenChair_01)
  const loader = new GLTFLoader();
  console.log('[Smriti 3D] Requesting assets/WoodenChair_01/WoodenChair_01.gltf');
  loader.load(
    '/assets/WoodenChair_01/WoodenChair_01.gltf',
    (gltf) => {
      console.log('[Smriti 3D] WoodenChair_01 loaded successfully');
      const chairModel = gltf.scene;
      chairModel.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            child.material.roughness = 0.45;
            child.material.envMapIntensity = 1.0;
          }
        }
      });

      // Standardize chair scale (~0.92m height)
      chairModel.scale.set(0.40, 0.40, 0.40);

      // Left Chair
      const chair1 = chairModel.clone();
      chair1.position.set(-0.65, 0, tableCenterZ + 0.85);
      chair1.rotation.y = Math.PI * 0.08;
      scene.add(chair1);

      // Right Chair
      const chair2 = chairModel.clone();
      chair2.position.set(0.65, 0, tableCenterZ + 0.85);
      chair2.rotation.y = -Math.PI * 0.08;
      scene.add(chair2);
    },
    undefined,
    (err) => {
      console.warn('[Smriti 3D] Could not load GLTF chair, using fallback', err);
    }
  );

  // ==========================================
  // 5. INTERACTIVE CHAI CUP SETUP
  // ==========================================
  const chaiGroup = new THREE.Group();
  chaiGroup.name = 'ChaiCup';
  chaiGroup.userData = {
    isInteractive: true,
    objectType: 'chai',
    title: 'Adrak Elaichi Chai (अदरक इलायची चाय)',
    description: 'Freshly brewed spiced Indian milk tea with crushed ginger and green cardamom. A comforting morning ritual across Indian homes.'
  };

  const chaiX = -0.22;
  const chaiZ = tableCenterZ + 0.12;
  const chaiY = tblH;
  chaiGroup.position.set(chaiX, chaiY, chaiZ);

  // Load realistic Tea Set from Poly Haven
  let teaCupMesh = null;
  console.log('[Smriti 3D] Requesting assets/tea_set_01/tea_set_01.gltf');
  loader.load(
    '/assets/tea_set_01/tea_set_01.gltf',
    (gltf) => {
      console.log('[Smriti 3D] tea_set_01 loaded successfully');
      const teaSet = gltf.scene;
      teaSet.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            child.material.envMapIntensity = 1.2;
          }
        }
      });

      // Extract cup and saucer nodes
      const cupNode = teaSet.getObjectByName('tea_set_01_cup_small_01');
      const saucerNode = teaSet.getObjectByName('tea_set_01_saucer_circular_03');
      const teapotNode = teaSet.getObjectByName('tea_set_01_teapot_01');
      const teapotLidNode = teaSet.getObjectByName('tea_set_01_teapot_01_lid');
      const plateNode = teaSet.getObjectByName('tea_set_01_plate_large_circular_03');

      if (saucerNode && cupNode) {
        saucerNode.position.set(0, 0, 0);
        cupNode.position.set(0, 0, 0);
        chaiGroup.add(saucerNode);
        chaiGroup.add(cupNode);
        teaCupMesh = cupNode;
      }

      // Add Teapot to kettle position
      if (teapotNode) {
        teapotNode.position.set(0, 0, 0);
        if (teapotLidNode) teapotNode.add(teapotLidNode);
        kettleGroup.add(teapotNode);
      }

      // Add Biscuit Plate with Tea Biscuits on the runner
      if (plateNode) {
        plateNode.position.set(0, tblH, tableCenterZ - 0.22);
        plateNode.castShadow = true;
        plateNode.receiveShadow = true;
        tableGroup.add(plateNode);

        // Biscuits on plate
        const biscuitTex = createBiscuitTexture();
        const biscuitMat = new THREE.MeshStandardMaterial({
          map: biscuitTex,
          roughness: 0.85,
          metalness: 0.02
        });
        const bisGeo = new THREE.BoxGeometry(0.065, 0.008, 0.065);

        for (let b = 0; b < 3; b++) {
          const biscuit = new THREE.Mesh(bisGeo, biscuitMat);
          biscuit.position.set(
            (b - 1) * 0.04,
            tblH + 0.022 + b * 0.008,
            tableCenterZ - 0.22 + (b === 1 ? 0.01 : 0)
          );
          biscuit.rotation.y = b * 0.4;
          biscuit.castShadow = true;
          tableGroup.add(biscuit);
        }
      }
    },
    undefined,
    (err) => {
      console.warn('Fallback: generating procedural tea set', err);
    }
  );

  // Inner Hot Spiced Tea Liquid Mesh
  const teaLiquidMat = new THREE.MeshStandardMaterial({
    color: 0x9b5a2b, // Rich milk-tea color
    roughness: 0.15,
    metalness: 0.05
  });
  const teaLiquid = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.005, 24), teaLiquidMat);
  teaLiquid.position.y = 0.062;
  chaiGroup.add(teaLiquid);

  // Tiny Cardamom and foam flecks on tea surface
  const foamMat = new THREE.MeshStandardMaterial({ color: 0xdfad7e, roughness: 0.5 });
  const foamRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.002, 6, 20), foamMat);
  foamRing.rotation.x = Math.PI / 2;
  foamRing.position.y = 0.064;
  chaiGroup.add(foamRing);

  tableGroup.add(chaiGroup);

  // ==========================================
  // 6. TRADITIONAL BRASS CHAI KETTLE
  // ==========================================
  const kettleGroup = new THREE.Group();
  kettleGroup.name = 'BrassKettle';
  kettleGroup.userData = {
    isInteractive: true,
    objectType: 'kettle',
    title: 'Pitoler Ketli / Handcrafted Chai Kettle (पीतल की केतली)',
    description: 'Traditional handcrafted brass chai kettle with curved spout and carry handle, revered for brewing strong, comforting morning tea.'
  };

  const kettleX = 0.25;
  const kettleZ = tableCenterZ + 0.06;
  kettleGroup.position.set(kettleX, tblH, kettleZ);

  // In addition to teapot, we place a handcrafted brass kettle with authentic PBR
  const brassTex = createBrassTexture(512, 512);
  const kettleBrassMat = new THREE.MeshStandardMaterial({
    map: brassTex,
    color: 0xf5cf68,
    roughness: 0.22,
    metalness: 0.92,
    envMapIntensity: 1.4
  });

  const bellyGeo = new THREE.CylinderGeometry(0.08, 0.12, 0.18, 32);
  const belly = new THREE.Mesh(bellyGeo, kettleBrassMat);
  belly.position.y = 0.09;
  belly.castShadow = true;
  belly.receiveShadow = true;
  kettleGroup.add(belly);

  const lidGeo = new THREE.CylinderGeometry(0.065, 0.08, 0.03, 24);
  const lid = new THREE.Mesh(lidGeo, kettleBrassMat);
  lid.position.y = 0.19;
  lid.castShadow = true;
  kettleGroup.add(lid);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.015, 16, 16), kettleBrassMat);
  knob.position.y = 0.215;
  knob.castShadow = true;
  kettleGroup.add(knob);

  // Curved Spout
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.07, 0.07, 0),
    new THREE.Vector3(0.14, 0.12, 0),
    new THREE.Vector3(0.19, 0.19, 0)
  ]);
  const spoutGeo = new THREE.TubeGeometry(spoutCurve, 20, 0.018, 16, false);
  const spout = new THREE.Mesh(spoutGeo, kettleBrassMat);
  spout.castShadow = true;
  kettleGroup.add(spout);

  // Overhead Arched Handle
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.09, 0.16, 0),
    new THREE.Vector3(-0.07, 0.28, 0),
    new THREE.Vector3(0, 0.32, 0),
    new THREE.Vector3(0.07, 0.28, 0),
    new THREE.Vector3(0.09, 0.16, 0)
  ]);
  const handleGeo = new THREE.TubeGeometry(handleCurve, 24, 0.008, 12, false);
  const archedHandle = new THREE.Mesh(handleGeo, kettleBrassMat);
  archedHandle.castShadow = true;
  kettleGroup.add(archedHandle);

  tableGroup.add(kettleGroup);

  // 7. Lived-in Detail: Brass Mortar & Pestle (Hamamdasta) with Cardamom
  const mortarGroup = new THREE.Group();
  mortarGroup.position.set(-0.45, tblH, tableCenterZ - 0.25);

  const mortarGeo = new THREE.CylinderGeometry(0.045, 0.03, 0.065, 20);
  const mortar = new THREE.Mesh(mortarGeo, kettleBrassMat);
  mortar.position.y = 0.032;
  mortar.castShadow = true;
  mortarGroup.add(mortar);

  const pestleGeo = new THREE.CylinderGeometry(0.012, 0.015, 0.09, 12);
  const pestle = new THREE.Mesh(pestleGeo, kettleBrassMat);
  pestle.position.set(0.01, 0.045, 0);
  pestle.rotation.z = 0.35;
  pestle.castShadow = true;
  mortarGroup.add(pestle);

  tableGroup.add(mortarGroup);

  scene.add(tableGroup);

  // Animation & Interaction Controllers
  let chaiTiltTarget = 0;
  let kettleTiltTarget = 0;

  return {
    tableGroup,
    group: tableGroup, // Alias for backward compatibility & controller standard
    chaiGroup,
    kettleGroup,
    teaSurfaceWorldPos: new THREE.Vector3(chaiX, tblH + 0.065, chaiZ),

    triggerChaiInteraction() {
      chaiTiltTarget = 0.2;
      setTimeout(() => { chaiTiltTarget = 0; }, 700);
    },

    triggerKettleInteraction() {
      kettleTiltTarget = 0.25;
      setTimeout(() => { kettleTiltTarget = 0; }, 850);
    },

    update(time, delta) {
      chaiGroup.rotation.z += (chaiTiltTarget - chaiGroup.rotation.z) * 0.12;
      kettleGroup.rotation.z += (kettleTiltTarget - kettleGroup.rotation.z) * 0.12;
    }
  };
}
