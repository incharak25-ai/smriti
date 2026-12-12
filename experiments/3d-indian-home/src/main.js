import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

console.log('[Smriti 3D] Modules loaded successfully');

import { createRoom } from './components/Room.js';
import { createWindowAndLighting } from './components/WindowAndLighting.js';
import { createCurtains } from './components/Curtains.js';
import { createTableAndChai } from './components/TableAndChai.js';
import { createPlantsAndUrli } from './components/PlantsAndUrli.js';
import { createSteamSystem } from './components/SteamSystem.js';
import { createDustMotes } from './components/DustMotes.js';
import { createAudioAmbience } from './components/AudioAmbience.js';
import { createInteractionManager } from './components/InteractionManager.js';
import { setupUIOverlay } from './ui/Overlay.js';

/**
 * Smriti 3D Indian Home Prototype - Main Application Entrypoint
 */
async function init() {
  console.log('[Smriti 3D] init() started');
  const container = document.getElementById('canvas-container');

  // 1. Scene & Renderer Setup
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf6ede2);
  scene.fog = new THREE.FogExp2(0xf6ede2, 0.035);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  // Soft Shadows & Filmic Tone Mapping
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  container.appendChild(renderer.domElement);

  // 2. High Dynamic Range Environment Map (IBL)
  // Provides realistic reflections for brass, ceramics, glass, and polished wood
  const rgbeLoader = new RGBELoader();
  rgbeLoader.load(
    'assets/anniversary_lounge_1k.hdr',
    (texture) => {
      texture.mapping = THREE.EquirectangularReflectionMapping;
      scene.environment = texture;
      scene.environmentIntensity = 0.85;
    },
    undefined,
    (err) => {
      console.warn('Could not load HDR environment map', err);
    }
  );

  // 3. Camera & Orbit Controls Setup
  const camera = new THREE.PerspectiveCamera(
    44,
    window.innerWidth / window.innerHeight,
    0.1,
    40
  );
  camera.position.set(0.1, 1.75, 2.7);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.minDistance = 0.8;
  controls.maxDistance = 5.5;
  controls.target.set(0, 1.05, -0.95);
  // Clamped polar angles so camera cannot dip below floor or flip upside down
  controls.maxPolarAngle = Math.PI / 2 - 0.03;
  controls.minPolarAngle = 0.15;
  controls.update();

  // 4. Audio & Atmosphere Synthesizer
  const audioController = createAudioAmbience();

  // 5. Instantiate Architectural & Domestic Components
  const room = createRoom();
  scene.add(room);

  const lightingController = createWindowAndLighting(scene);
  const curtainController = createCurtains(scene);
  const tableController = createTableAndChai(scene);
  const plantsController = createPlantsAndUrli(scene);
  const steamController = createSteamSystem(scene, tableController.teaSurfaceWorldPos);
  const dustMotes = createDustMotes(scene);

  // 6. Interaction Setup
  let uiOverlay;
  const interactionManager = createInteractionManager(
    camera,
    scene,
    renderer.domElement,
    (userData, objectGroup) => {
      if (userData.objectType === 'chai') {
        tableController.triggerChaiInteraction();
      } else if (userData.objectType === 'kettle') {
        tableController.triggerKettleInteraction();
      } else if (userData.objectType === 'urli') {
        plantsController.triggerUrliInteraction();
      }

      if (uiOverlay) {
        uiOverlay.showObjectDetails(userData);
      }
    },
    audioController
  );

  // Register interactive elements
  interactionManager.register(tableController.chaiGroup);
  interactionManager.register(tableController.kettleGroup);
  interactionManager.register(plantsController.urliGroup);
  interactionManager.register(plantsController.tulsiGroup);

  // 7. UI Overlay Setup
  uiOverlay = setupUIOverlay({
    lightingController,
    curtainController,
    steamController,
    interactionManager,
    audioController,
    controls
  });

  // 8. Responsive Window Resize Handler
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  });

  // 9. Dismiss Loading Overlay smoothly
  console.log('[Smriti 3D] init() finished, calling dismissLoadingOverlay');
  dismissLoadingOverlay();

  // 10. Main Animation Loop
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    const elapsedTime = clock.getElapsedTime();

    curtainController.update(elapsedTime);
    plantsController.update(elapsedTime);
    lightingController.update(elapsedTime);
    tableController.update(elapsedTime, delta);
    steamController.update(delta, elapsedTime);
    dustMotes.update(elapsedTime);

    interactionManager.update(controls);
    controls.update();

    renderer.render(scene, camera);
  }

  animate();
}

function dismissLoadingOverlay() {
  const loadingOverlay = document.getElementById('loading-overlay');
  if (!loadingOverlay) return;
  loadingOverlay.classList.add('fade-out');
  loadingOverlay.style.opacity = '0';
  loadingOverlay.style.visibility = 'hidden';
  loadingOverlay.style.pointerEvents = 'none';
  setTimeout(() => {
    try {
      loadingOverlay.style.display = 'none';
      if (loadingOverlay.parentNode) {
        loadingOverlay.parentNode.removeChild(loadingOverlay);
      }
    } catch (e) {}
  }, 500);
}

function handleInitError(err) {
  console.error('Failed to initialize 3D scene:', err);
  dismissLoadingOverlay();
}

// Safety fallback: Ensure loading screen NEVER remains indefinitely
setTimeout(dismissLoadingOverlay, 2500);

// Bootstrap reliably regardless of when script module finishes resolving
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => init().catch(handleInitError));
} else {
  init().catch(handleInitError);
}
