import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';

import { createRoom } from './Room.js';
import { createWindowAndLighting } from './WindowAndLighting.js';
import { createCurtains } from './Curtains.js';
import { createTableAndChai } from './TableAndChai.js';
import { createPlantsAndUrli } from './PlantsAndUrli.js';
import { createSteamSystem } from './SteamSystem.js';
import { createDustMotes } from './DustMotes.js';
import { createInteractionManager } from './InteractionManager.js';

import { ENVIRONMENTS, getEnvironmentById } from './environments/environmentRegistry.js';
import { createMultiAmbienceSynthesizer } from './environments/MultiAmbienceSynthesizer.js';
import { createAssameseVillageScene } from './environments/AssameseVillageScene.js';
import { createLocalMarketScene } from './environments/LocalMarketScene.js';
import { createRiversideScene } from './environments/RiversideScene.js';
import { createCelebrationScene } from './environments/CelebrationScene.js';
import { createGardenScene } from './environments/GardenScene.js';

// Global state
let scene, camera, renderer, controls;
let room, lightingController, curtainController, tableController, plantsController, steamController, dustMotes;
let interactionManager, audioSynthesizer;
let activeExternalEnv = null;
let activeEnvId = 'home';
let isRenderingPaused = false;
let animId = null;
const clock = new THREE.Clock();

// Helper to notify Flutter
function notifyFlutter(type, data) {
  try {
    const payload = JSON.stringify({ type, data });
    if (window.SmritiFlutterChannel && typeof window.SmritiFlutterChannel.postMessage === 'function') {
      window.SmritiFlutterChannel.postMessage(payload);
    } else if (window.flutter_inappwebview) {
      window.flutter_inappwebview.callHandler('SmritiFlutterChannel', payload);
    }
  } catch (err) {
    console.warn('[Bridge] notifyFlutter error:', err);
  }
}

// Defensive visibility toggle for home components
function setHomeObjectsVisible(visible) {
  try {
    if (room && 'visible' in room) room.visible = visible;
    const curtainObj = curtainController?.curtainGroup || curtainController?.group;
    if (curtainObj && 'visible' in curtainObj) curtainObj.visible = visible;
    const tableObj = tableController?.tableGroup || tableController?.group;
    if (tableObj && 'visible' in tableObj) tableObj.visible = visible;
    const plantsObj = plantsController?.floraGroup || plantsController?.group;
    if (plantsObj && 'visible' in plantsObj) plantsObj.visible = visible;
    if (steamController) {
      if (typeof steamController.setActive === 'function') steamController.setActive(visible);
      if (steamController.particleSystem && 'visible' in steamController.particleSystem) {
        steamController.particleSystem.visible = visible;
      }
    }
    const motesObj = dustMotes?.motes || dustMotes?.points || dustMotes?.group;
    if (motesObj && 'visible' in motesObj) motesObj.visible = visible;
    if (lightingController?.windowGroup && 'visible' in lightingController.windowGroup) {
      lightingController.windowGroup.visible = visible;
    }
  } catch (e) {
    console.warn('[Bridge] setHomeObjectsVisible error:', e);
  }
}

// Environment Switcher
function switchEnvironment(envId) {
  const targetEnv = getEnvironmentById(envId);
  if (!targetEnv || !scene || !interactionManager) return;

  activeEnvId = envId;

  // 1. Clean up external environment if any
  if (activeExternalEnv) {
    if (activeExternalEnv.mesh && scene) {
      try { scene.remove(activeExternalEnv.mesh); } catch (e) {}
    }
    activeExternalEnv = null;
  }

  // 2. Setup target environment
  if (envId === 'home') {
    setHomeObjectsVisible(true);
    interactionManager.clear();
    interactionManager.register(tableController?.tableGroup);
    interactionManager.register(plantsController?.floraGroup);
    interactionManager.register(curtainController?.curtainGroup);
    interactionManager.register(lightingController?.windowGroup);
    interactionManager.setPresets(targetEnv.cameraPresets);
    interactionManager.transitionTo('overview', controls);
  } else {
    setHomeObjectsVisible(false);
    interactionManager.clear();

    const onHotspotClick = (hotspotId) => {
      const item = targetEnv.hotspots?.find(h => h.id === hotspotId) || { id: hotspotId, name: hotspotId };
      notifyFlutter('hotspot_clicked', {
        id: hotspotId,
        name: item.name,
        hint: item.hint || '',
        action: item.action || '',
        environment: envId
      });
    };

    let ext = null;
    switch (envId) {
      case 'assamese_village':
        ext = createAssameseVillageScene(interactionManager, onHotspotClick);
        break;
      case 'local_market':
        ext = createLocalMarketScene(interactionManager, onHotspotClick);
        break;
      case 'riverside':
        ext = createRiversideScene(interactionManager, onHotspotClick);
        break;
      case 'celebration':
        ext = createCelebrationScene(interactionManager, onHotspotClick);
        break;
      case 'garden':
        ext = createGardenScene(interactionManager, onHotspotClick);
        break;
    }

    if (ext && ext.mesh) {
      scene.add(ext.mesh);
      activeExternalEnv = ext;
    }

    if (targetEnv.cameraPresets) {
      interactionManager.setPresets(targetEnv.cameraPresets);
      interactionManager.transitionTo('overview', controls);
    }
  }

  // 3. Audio Ambience
  if (audioSynthesizer && typeof audioSynthesizer.setEnvironmentSound === 'function') {
    audioSynthesizer.setEnvironmentSound(targetEnv.ambientSoundType);
  }

  notifyFlutter('environment_changed', { environmentId: envId, name: targetEnv.name });
}

// Initialize Three.js
function initScene() {
  const container = document.getElementById('canvas-container');
  if (!container) return;

  const width = window.innerWidth;
  const height = window.innerHeight;

  // Scene & Fog
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf6ede2);
  scene.fog = new THREE.FogExp2(0xf6ede2, 0.035);

  // Renderer
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    alpha: true
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  container.appendChild(renderer.domElement);

  // Camera
  const aspect = width / height;
  const initialFov = aspect < 1.0 ? 54 : aspect < 1.4 ? 48 : 42;
  camera = new THREE.PerspectiveCamera(initialFov, aspect, 0.1, 45);
  // Pull back ~15-20% for natural eye-level living room perspective
  camera.position.set(0.05, 1.62, 2.70);

  // OrbitControls
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.minDistance = 0.8;
  controls.maxDistance = 6.0;
  controls.target.set(0.0, 1.02, -0.85);
  controls.maxPolarAngle = Math.PI / 2 - 0.02;
  controls.minPolarAngle = 0.15;
  controls.update();

  // Load HDR Environment map if available
  const rgbeLoader = new RGBELoader();
  rgbeLoader.load(
    'models/anniversary_lounge_1k.hdr',
    (texture) => {
      texture.mapping = THREE.EquirectangularReflectionMapping;
      scene.environment = texture;
      scene.environmentIntensity = 0.85;
    },
    undefined,
    (err) => console.log('[Smriti 3D] HDR local fallback active:', err)
  );

  // Audio Ambience
  audioSynthesizer = createMultiAmbienceSynthesizer();

  // Home Components
  room = createRoom();
  scene.add(room);

  lightingController = createWindowAndLighting(scene);
  curtainController = createCurtains(scene);
  tableController = createTableAndChai(scene);
  plantsController = createPlantsAndUrli(scene);
  steamController = createSteamSystem(scene, tableController.teaSurfaceWorldPos);
  dustMotes = createDustMotes(scene);

  // Interaction Manager
  interactionManager = createInteractionManager(
    camera,
    scene,
    renderer.domElement,
    (userData) => {
      if (userData.objectType === 'chai') {
        tableController.triggerChaiInteraction();
      } else if (userData.objectType === 'kettle') {
        tableController.triggerKettleInteraction();
      } else if (userData.objectType === 'urli') {
        plantsController.triggerUrliInteraction();
      }

      notifyFlutter('object_tapped', {
        id: userData.objectType || userData.id || 'interactive_object',
        name: userData.title || userData.hindiTitle || userData.name || 'Familiar Object',
        hint: userData.story || userData.hint || 'A warm and comforting memory from home.',
        objectType: userData.objectType
      });
    },
    audioSynthesizer
  );

  interactionManager.register(tableController?.tableGroup);
  interactionManager.register(plantsController?.floraGroup);
  interactionManager.register(curtainController?.curtainGroup);
  interactionManager.register(lightingController?.windowGroup);

  // Window resize handler
  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const asp = w / h;
    camera.aspect = asp;
    camera.fov = asp < 1.0 ? 54 : asp < 1.4 ? 48 : 42;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });

  // Start Animation Loop
  animate();

  // Notify Flutter of completion
  notifyFlutter('scene_ready', { environmentId: 'home' });
}

// Animation loop
function animate() {
  if (isRenderingPaused) return;
  animId = requestAnimationFrame(animate);

  const delta = clock.getDelta();
  const elapsedTime = clock.getElapsedTime();

  if (activeEnvId === 'home') {
    if (curtainController?.update) curtainController.update(elapsedTime);
    if (plantsController?.update) plantsController.update(elapsedTime);
    if (lightingController?.update) lightingController.update(elapsedTime);
    if (tableController?.update) tableController.update(elapsedTime, delta);
    if (steamController?.update) steamController.update(delta, elapsedTime);
    if (dustMotes?.update) dustMotes.update(elapsedTime);
  } else if (activeExternalEnv?.update) {
    activeExternalEnv.update(elapsedTime, delta);
  }

  if (interactionManager?.update) interactionManager.update(controls);
  if (controls?.update) controls.update();

  renderer.render(scene, camera);
}

// Expose public API on window.Smriti3D
window.Smriti3D = {
  switchEnvironment(envId) {
    switchEnvironment(envId);
  },
  setCameraPreset(presetName) {
    if (interactionManager && controls) {
      interactionManager.transitionTo(presetName, controls);
      notifyFlutter('preset_changed', { preset: presetName });
    }
  },
  setAtmosphere(atmosphere) {
    if (lightingController && typeof lightingController.setAtmosphere === 'function') {
      lightingController.setAtmosphere(atmosphere);
      notifyFlutter('atmosphere_changed', { atmosphere });
    }
  },
  setBreeze(speed) {
    if (curtainController && typeof curtainController.setBreezeSpeed === 'function') {
      curtainController.setBreezeSpeed(speed);
    }
  },
  setSteam(intensity) {
    if (steamController && typeof steamController.setIntensity === 'function') {
      steamController.setIntensity(intensity);
    }
  },
  pauseRendering() {
    isRenderingPaused = true;
    if (animId) {
      cancelAnimationFrame(animId);
      animId = null;
    }
    console.log('[Smriti 3D] WebGL rendering paused');
  },
  resumeRendering() {
    if (isRenderingPaused) {
      isRenderingPaused = false;
      clock.getDelta(); // reset delta to prevent huge jump
      animate();
      console.log('[Smriti 3D] WebGL rendering resumed');
    }
  },
  triggerObject(type) {
    if (type === 'chai' && tableController) tableController.triggerChaiInteraction();
    else if (type === 'kettle' && tableController) tableController.triggerKettleInteraction();
    else if (type === 'urli' && plantsController) plantsController.triggerUrliInteraction();
  }
};

// Auto boot on DOM load
window.addEventListener('DOMContentLoaded', () => {
  initScene();
});
