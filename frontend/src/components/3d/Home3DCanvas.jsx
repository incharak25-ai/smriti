import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { speakWithRole, stopVoiceSpeech } from '../../utils/voiceEngine';
import { useTranslation } from 'react-i18next';

// Multi-Environment Engine
import { ENVIRONMENTS, getEnvironmentById } from './environments/environmentRegistry.js';
import { createMultiAmbienceSynthesizer } from './environments/MultiAmbienceSynthesizer.js';
import { createAssameseVillageScene } from './environments/AssameseVillageScene.js';
import { createLocalMarketScene } from './environments/LocalMarketScene.js';
import { createRiversideScene } from './environments/RiversideScene.js';
import { createCelebrationScene } from './environments/CelebrationScene.js';
import { createGardenScene } from './environments/GardenScene.js';

import {
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Sun,
  Wind,
  Flame,
  Sparkles,
  X,
  Mic,
  MicOff,
  Check,
  BookOpen,
  SlidersHorizontal,
  Compass,
  ArrowLeft,
  Home,
  Play,
  Trees,
  ShoppingBasket,
  Waves,
  Flower2
} from 'lucide-react';

export default function Home3DCanvas({
  onOpenCinematic,
  className = '',
  fullScreen = true,
  atmosphere = 'morning',
  currentEnvironmentId = 'home',
  onEnvironmentChange,
  onHotspotAction
}) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const containerRef = useRef(null);

  // Controllers & references
  const controllersRef = useRef({
    lighting: null,
    curtain: null,
    steam: null,
    interaction: null,
    audio: null,
    controls: null,
    renderer: null,
    scene: null,
    camera: null,
    animId: null
  });

  const activeEnvIdRef = useRef(currentEnvironmentId || 'home');
  const activeExternalEnvRef = useRef(null);
  const homeComponentsRef = useRef({});

  const [activeEnvId, setActiveEnvId] = useState(currentEnvironmentId || 'home');
  const [activePreset, setActivePreset] = useState('overview');
  const [activeAtmosphere, setActiveAtmosphere] = useState(atmosphere || 'morning');
  const [sunTime, setSunTime] = useState(6.75);
  const [breeze, setBreeze] = useState(1.0);
  const [steam, setSteam] = useState(1.0);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeMemory, setActiveMemory] = useState(null);
  const [activeHotspot, setActiveHotspot] = useState(null);
  const [isListeningSpeech, setIsListeningSpeech] = useState(false);
  const [spokenMemoryText, setSpokenMemoryText] = useState('');
  const [speechSuccess, setSpeechSuccess] = useState(false);
  const [sceneLoading, setSceneLoading] = useState(true);
  const [mobileCameraOpen, setMobileCameraOpen] = useState(false);
  const [mobileEnvOpen, setMobileEnvOpen] = useState(false);
  const [worldsModalOpen, setWorldsModalOpen] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [webglReason, setWebglReason] = useState('');
  const [contextLost, setContextLost] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  const langRef = useRef(i18n.language || 'en');
  useEffect(() => {
    langRef.current = i18n.language || 'en';
  }, [i18n.language]);

  const activeEnvMeta = getEnvironmentById(activeEnvId);

  // Sync external prop if changed
  useEffect(() => {
    if (currentEnvironmentId && currentEnvironmentId !== activeEnvIdRef.current) {
      handleSwitchEnvironment(currentEnvironmentId);
    }
  }, [currentEnvironmentId]);

  // Hotspot interaction dispatcher
  const handleHotspotClick = useCallback((hotspotId) => {
    const curEnv = getEnvironmentById(activeEnvIdRef.current);
    const item = curEnv.hotspots?.find(h => h.id === hotspotId) || {
      id: hotspotId,
      name: 'Interactive Object',
      hint: 'A familiar cultural object in this environment'
    };

    setActiveHotspot({
      ...item,
      environment: curEnv
    });

    const lang = i18n.language || 'en';
    speakWithRole({
      text: `${item.name}. ${item.hint}`,
      langCode: lang,
      role: 'saathi'
    });

    if (onHotspotAction) {
      onHotspotAction(hotspotId, item);
    }
  }, [i18n.language, onHotspotAction]);

  // Defensive helper to show/hide 3D home objects without throwing if uninitialized
  const setHomeObjectsVisible = useCallback((visible) => {
    const home = homeComponentsRef.current;
    if (!home) return;
    try {
      if (home.room && 'visible' in home.room) {
        home.room.visible = visible;
      }
      const curtainObj = home.curtains?.curtainGroup || home.curtains?.group;
      if (curtainObj && 'visible' in curtainObj) {
        curtainObj.visible = visible;
      }
      const tableObj = home.table?.tableGroup || home.table?.group;
      if (tableObj && 'visible' in tableObj) {
        tableObj.visible = visible;
      }
      const plantsObj = home.plants?.floraGroup || home.plants?.group;
      if (plantsObj && 'visible' in plantsObj) {
        plantsObj.visible = visible;
      }
      if (home.steam) {
        if (typeof home.steam.setActive === 'function') {
          home.steam.setActive(visible);
        }
        if (home.steam.particleSystem && 'visible' in home.steam.particleSystem) {
          home.steam.particleSystem.visible = visible;
        }
      }
      const motesObj = home.dustMotes?.motes || home.dustMotes?.points || home.dustMotes?.group;
      if (motesObj && 'visible' in motesObj) {
        motesObj.visible = visible;
      }
      if (controllersRef.current?.lighting?.windowGroup && 'visible' in controllersRef.current.lighting.windowGroup) {
        controllersRef.current.lighting.windowGroup.visible = visible;
      }
    } catch (err) {
      console.warn('[Smriti 3D] Defensive setHomeObjectsVisible caught:', err);
    }
  }, []);

  // Environment Switcher logic
  const handleSwitchEnvironment = useCallback((envId) => {
    const targetEnv = getEnvironmentById(envId);
    if (!targetEnv) return;

    activeEnvIdRef.current = envId;
    setActiveEnvId(envId);
    setActivePreset('overview');

    const scene = controllersRef.current.scene;
    const camera = controllersRef.current.camera;
    const controls = controllersRef.current.controls;
    const interactionManager = controllersRef.current.interaction;
    const audio = controllersRef.current.audio;
    const home = homeComponentsRef.current;

    if (!scene || !interactionManager) {
      if (audio && typeof audio.setEnvironmentSound === 'function') {
        audio.setEnvironmentSound(targetEnv.ambientSoundType);
      }
      if (onEnvironmentChange) {
        onEnvironmentChange(envId);
      }
      return;
    }

    // 1. Clean up any existing external environment
    if (activeExternalEnvRef.current) {
      if (activeExternalEnvRef.current.mesh && scene) {
        try {
          scene.remove(activeExternalEnvRef.current.mesh);
        } catch (e) {}
      }
      if (activeExternalEnvRef.current.dispose && typeof activeExternalEnvRef.current.dispose === 'function') {
        try {
          activeExternalEnvRef.current.dispose();
        } catch (e) {}
      }
      activeExternalEnvRef.current = null;
    }

    interactionManager.clear();

    // 2. Switch between Home and External Scenes
    if (envId === 'home') {
      // Restore Home Room meshes
      setHomeObjectsVisible(true);

      // Re-register home interactive items defensively
      if (home) {
        if (home.table?.chaiGroup) interactionManager.register(home.table.chaiGroup);
        if (home.table?.kettleGroup) interactionManager.register(home.table.kettleGroup);
        if (home.plants?.urliGroup) interactionManager.register(home.plants.urliGroup);
        if (home.plants?.tulsiGroup) interactionManager.register(home.plants.tulsiGroup);
        if (home.room?.artFrameGroup) interactionManager.register(home.room.artFrameGroup);
      }

      if (targetEnv.cameraPresets) {
        interactionManager.setPresets(targetEnv.cameraPresets);
      }
      if (targetEnv.cameraPreset) {
        interactionManager.moveTo(
          new THREE.Vector3(...targetEnv.cameraPreset.pos),
          new THREE.Vector3(...targetEnv.cameraPreset.target)
        );
      }

      if (controllersRef.current.lighting && typeof controllersRef.current.lighting.setAtmosphere === 'function') {
        controllersRef.current.lighting.setAtmosphere('morning');
      }
    } else {
      // Hide Home meshes defensively
      setHomeObjectsVisible(false);

      // Build corresponding external 3D scene
      let newScene = null;
      try {
        if (envId === 'assamese_village') {
          newScene = createAssameseVillageScene(interactionManager, handleHotspotClick);
        } else if (envId === 'local_market') {
          newScene = createLocalMarketScene(interactionManager, handleHotspotClick);
        } else if (envId === 'riverside') {
          newScene = createRiversideScene(interactionManager, handleHotspotClick);
        } else if (envId === 'celebration') {
          newScene = createCelebrationScene(interactionManager, handleHotspotClick);
        } else if (envId === 'garden') {
          newScene = createGardenScene(interactionManager, handleHotspotClick);
        }
      } catch (err) {
        console.warn(`[Smriti 3D] Failed to create external scene for ${envId}:`, err);
      }

      if (newScene && newScene.mesh) {
        scene.add(newScene.mesh);
        activeExternalEnvRef.current = newScene;
      }

      if (targetEnv.cameraPresets) {
        interactionManager.setPresets(targetEnv.cameraPresets);
      }
      if (targetEnv.cameraPreset) {
        interactionManager.moveTo(
          new THREE.Vector3(...targetEnv.cameraPreset.pos),
          new THREE.Vector3(...targetEnv.cameraPreset.target)
        );
      }

      if (controllersRef.current.lighting && targetEnv.defaultAtmosphere && typeof controllersRef.current.lighting.setAtmosphere === 'function') {
        controllersRef.current.lighting.setAtmosphere(targetEnv.defaultAtmosphere);
      }
    }

    // 3. Update Procedural Ambient Sound
    if (audio && typeof audio.setEnvironmentSound === 'function') {
      audio.setEnvironmentSound(targetEnv.ambientSoundType);
    }

    // 4. Notify Parent Component
    if (onEnvironmentChange) {
      onEnvironmentChange(envId);
    }
  }, [handleHotspotClick, onEnvironmentChange, setHomeObjectsVisible]);

  // Helper: Traverse and dispose all Three.js geometries, materials, and textures cleanly
  const disposeSceneResources = useCallback((root) => {
    if (!root) return;
    const textureProps = ['map', 'bumpMap', 'roughnessMap', 'metalnessMap', 'normalMap', 'emissiveMap', 'alphaMap', 'envMap'];
    try {
      if (root.environment && typeof root.environment.dispose === 'function') {
        root.environment.dispose();
        root.environment = null;
      }
      root.traverse((obj) => {
        if (obj.geometry && typeof obj.geometry.dispose === 'function') {
          obj.geometry.dispose();
        }
        const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
        mats.forEach((mat) => {
          if (!mat) return;
          textureProps.forEach((prop) => {
            if (mat[prop] && typeof mat[prop].dispose === 'function') {
              mat[prop].dispose();
            }
          });
          if (typeof mat.dispose === 'function') {
            mat.dispose();
          }
        });
      });
    } catch (e) {
      console.warn('[Smriti 3D] Scene resource disposal warning:', e);
    }
  }, []);

  // Helper: Safely instantiate THREE.WebGLRenderer with pre-flight WebGL probing & progressive GPU tiers
  const createSafeWebGLRenderer = useCallback(() => {
    if (typeof window === 'undefined' || (!window.WebGLRenderingContext && !window.WebGL2RenderingContext)) {
      return { renderer: null, error: 'WebGL is not supported by this browser.' };
    }

    const tiers = [
      { antialias: true, powerPreference: 'high-performance', alpha: true },
      { antialias: true, powerPreference: 'default', alpha: true },
      { antialias: false, powerPreference: 'low-power', alpha: true, failIfMajorPerformanceCaveat: false },
      { antialias: false, alpha: false, failIfMajorPerformanceCaveat: false }
    ];

    // Pre-flight check on fresh canvases so we never emit unhandled WebGLRenderer context errors if WebGL is blocked
    let workingTier = null;
    for (const opts of tiers) {
      let probeCtx = null;
      try {
        for (const ctxType of ['webgl2', 'webgl', 'experimental-webgl']) {
          const probeCanvas = document.createElement('canvas');
          probeCtx = probeCanvas.getContext(ctxType, opts);
          if (probeCtx && !probeCtx.isContextLost()) break;
          probeCtx = null;
        }
      } catch (e) {
        probeCtx = null;
      }
      if (probeCtx) {
        workingTier = opts;
        try {
          const loseExt = probeCtx.getExtension('WEBGL_lose_context');
          if (loseExt) loseExt.loseContext();
        } catch (e) {}
        break;
      }
    }

    if (!workingTier) {
      return { renderer: null, error: 'WebGL context could not be created in this browser environment.' };
    }

    try {
      const candidate = new THREE.WebGLRenderer(workingTier);
      const gl = candidate.getContext();
      if (gl && !gl.isContextLost()) {
        return { renderer: candidate, error: null };
      }
      try {
        candidate.dispose();
      } catch (e) {}
      return { renderer: null, error: 'WebGL context was lost immediately after creation.' };
    } catch (err) {
      return { renderer: null, error: err?.message || 'Unable to create WebGL context.' };
    }
  }, []);

  // Initialize Three.js Scene
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !container.isConnected) return;

    let isDisposed = false;
    let readyRafId = null;
    let resizeObserver = null;
    let animId = null;
    let renderer = null;
    let scene = null;
    let controls = null;
    let interactionManager = null;
    let audio = null;
    let handleContextLost = null;
    let handleContextRestored = null;

    const cleanupResources = () => {
      isDisposed = true;
      if (readyRafId) cancelAnimationFrame(readyRafId);
      if (animId) cancelAnimationFrame(animId);
      if (resizeObserver) resizeObserver.disconnect();
      if (audio && audio.stop) {
        try { audio.stop(); } catch (e) {}
      }
      stopVoiceSpeech();

      if (interactionManager && typeof interactionManager.dispose === 'function') {
        try { interactionManager.dispose(); } catch (e) {}
      }
      if (controls && typeof controls.dispose === 'function') {
        try { controls.dispose(); } catch (e) {}
      }
      if (activeExternalEnvRef.current && activeExternalEnvRef.current.dispose) {
        try { activeExternalEnvRef.current.dispose(); } catch (e) {}
      }
      activeExternalEnvRef.current = null;
      homeComponentsRef.current = {};

      if (scene) {
        disposeSceneResources(scene);
      }

      if (renderer) {
        if (renderer.domElement) {
          if (handleContextLost) renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
          if (handleContextRestored) renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
          if (renderer.domElement.parentNode) {
            renderer.domElement.parentNode.removeChild(renderer.domElement);
          }
        }
        try {
          const gl = renderer.getContext();
          renderer.dispose();
          if (gl && !gl.isContextLost() && typeof renderer.forceContextLoss === 'function') {
            renderer.forceContextLoss();
          }
        } catch (e) {}
      }

      controllersRef.current = {
        lighting: null,
        curtain: null,
        steam: null,
        interaction: null,
        audio: null,
        controls: null,
        renderer: null,
        scene: null,
        camera: null,
        animId: null
      };
    };

    const initializeScene = () => {
      if (isDisposed || !containerRef.current || !containerRef.current.isConnected) return;

      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      if (width === 0 || height === 0) {
        readyRafId = requestAnimationFrame(initializeScene);
        return;
      }

      // Ensure no stale canvas exists from a prior mount
      while (containerRef.current.firstChild) {
        containerRef.current.removeChild(containerRef.current.firstChild);
      }

      // If an earlier renderer ref survived unexpectedly, dispose it first
      if (controllersRef.current.renderer) {
        try { controllersRef.current.renderer.dispose(); } catch (e) {}
        controllersRef.current.renderer = null;
      }

      const { renderer: createdRenderer, error: webglErr } = createSafeWebGLRenderer();
      if (!createdRenderer) {
        console.warn('[Smriti 3D] WebGL unavailable, activating calm interactive fallback:', webglErr);
        audio = createMultiAmbienceSynthesizer();
        controllersRef.current.audio = audio;
        setWebglUnavailable(true);
        setWebglReason(webglErr || 'WebGL graphics context is unavailable in this browser.');
        setSceneLoading(false);
        return;
      }

      renderer = createdRenderer;
      setWebglUnavailable(false);
      setWebglReason('');
      setContextLost(false);

      // 1. Scene & Renderer configuration
      scene = new THREE.Scene();
      scene.background = new THREE.Color(0xf6ede2);
      scene.fog = new THREE.FogExp2(0xf6ede2, 0.035);

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.02;

      handleContextLost = (event) => {
        event.preventDefault();
        setContextLost(true);
        if (animId) {
          cancelAnimationFrame(animId);
          animId = null;
        }
      };

      handleContextRestored = () => {
        setContextLost(false);
        if (!isDisposed) {
          animate();
        }
      };

      renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, false);

      containerRef.current.appendChild(renderer.domElement);

      // 2. HDR Environment Map
      const rgbeLoader = new RGBELoader();
      rgbeLoader.load(
        '/assets/anniversary_lounge_1k.hdr',
        (texture) => {
          if (isDisposed || !scene) {
            if (texture && texture.dispose) texture.dispose();
            return;
          }
          texture.mapping = THREE.EquirectangularReflectionMapping;
          scene.environment = texture;
          scene.environmentIntensity = 0.85;
        },
        undefined,
        (err) => console.warn('[Smriti 3D] HDR map fallback:', err)
      );

      // 3. Camera & Controls
      const aspect = width / height;
      const initialFov = aspect < 1.0 ? 54 : aspect < 1.4 ? 48 : 42;
      const camera = new THREE.PerspectiveCamera(initialFov, aspect, 0.1, 45);
      camera.position.set(0.05, 1.62, 2.70);

      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;
      controls.minDistance = 0.8;
      controls.maxDistance = 6.0;
      controls.target.set(0.0, 1.02, -0.85);
      controls.maxPolarAngle = Math.PI / 2 - 0.02;
      controls.minPolarAngle = 0.15;
      controls.update();

      // 4. Multi-Environment Audio Synthesizer
      audio = createMultiAmbienceSynthesizer();

      // 5. Build Familiar Home Scene Components
      const room = createRoom();
      scene.add(room);

      const lightingController = createWindowAndLighting(scene);
      if (atmosphere) {
        lightingController.setAtmosphere(atmosphere);
      }
      const curtainController = createCurtains(scene);
      const tableController = createTableAndChai(scene);
      const plantsController = createPlantsAndUrli(scene);
      const steamController = createSteamSystem(scene, tableController.teaSurfaceWorldPos);
      const dustMotes = createDustMotes(scene);

      homeComponentsRef.current = {
        room,
        curtains: curtainController,
        table: tableController,
        plants: plantsController,
        steam: steamController,
        dustMotes
      };

      // 6. Interaction Manager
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

          if (userData.onClick) {
            userData.onClick();
          } else {
            setActiveMemory(userData);
            setSpokenMemoryText('');
            setSpeechSuccess(false);

            const lang = langRef.current || 'en';
            const localizedTitle = (lang === 'hi' && userData.hindiTitle)
              ? userData.hindiTitle
              : (lang === 'as' && userData.assameseTitle)
              ? userData.assameseTitle
              : userData.title;
            const speechContent = `${localizedTitle}. ${userData.reflection || userData.description}`;
            speakWithRole({
              text: speechContent,
              langCode: lang,
              role: userData.objectType === 'photo' ? 'narrator' : 'saathi'
            });
          }
        },
        audio
      );

      interactionManager.register(tableController.chaiGroup);
      interactionManager.register(tableController.kettleGroup);
      interactionManager.register(plantsController.urliGroup);
      interactionManager.register(plantsController.tulsiGroup);
      if (room.artFrameGroup) {
        interactionManager.register(room.artFrameGroup);
      }

      controllersRef.current = {
        lighting: lightingController,
        curtain: curtainController,
        steam: steamController,
        interaction: interactionManager,
        audio,
        controls,
        renderer,
        scene,
        camera,
        table: tableController,
        plants: plantsController
      };

      setSceneLoading(false);

      // If an initial environment other than home was requested, switch now
      if (activeEnvIdRef.current && activeEnvIdRef.current !== 'home') {
        setTimeout(() => {
          if (!isDisposed) handleSwitchEnvironment(activeEnvIdRef.current);
        }, 50);
      }

      // 7. Resize Observer
      resizeObserver = new ResizeObserver((entries) => {
        if (isDisposed || !entries || entries.length === 0 || !containerRef.current || !renderer) return;
        const { width: w, height: h } = entries[0].contentRect;
        if (w > 0 && h > 0) {
          const nextAspect = w / h;
          camera.aspect = nextAspect;
          if (nextAspect < 1.0) {
            camera.fov = 54;
          } else if (nextAspect < 1.4) {
            camera.fov = 48;
          } else {
            camera.fov = 42;
          }
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      });
      resizeObserver.observe(containerRef.current);

      // 8. Animation Loop
      const clock = new THREE.Clock();

      function animate() {
        if (isDisposed || !renderer || !scene) return;
        animId = requestAnimationFrame(animate);

        const delta = clock.getDelta();
        const elapsedTime = clock.getElapsedTime();

        if (activeEnvIdRef.current === 'home') {
          if (curtainController && typeof curtainController.update === 'function') curtainController.update(elapsedTime);
          if (plantsController && typeof plantsController.update === 'function') plantsController.update(elapsedTime);
          if (lightingController && typeof lightingController.update === 'function') lightingController.update(elapsedTime);
          if (tableController && typeof tableController.update === 'function') tableController.update(elapsedTime, delta);
          if (steamController && typeof steamController.update === 'function') steamController.update(delta, elapsedTime);
          if (dustMotes && typeof dustMotes.update === 'function') dustMotes.update(elapsedTime);
        } else if (activeExternalEnvRef.current && typeof activeExternalEnvRef.current.update === 'function') {
          activeExternalEnvRef.current.update(elapsedTime, delta);
        }

        if (interactionManager && typeof interactionManager.update === 'function') {
          interactionManager.update(controls);
        }
        if (controls && typeof controls.update === 'function') {
          controls.update();
        }

        renderer.render(scene, camera);
      }

      animate();
      controllersRef.current.animId = animId;
    };

    // Defer initialization slightly until container has valid laid-out dimensions
    readyRafId = requestAnimationFrame(initializeScene);

    return cleanupResources;
  }, [retryToken, createSafeWebGLRenderer, disposeSceneResources]);

  // Atmospheric preset handler
  const handleAtmosphereChange = (key) => {
    setActiveAtmosphere(key);
    if (controllersRef.current.lighting && typeof controllersRef.current.lighting.setAtmosphere === 'function') {
      controllersRef.current.lighting.setAtmosphere(key);
    }
  };

  // Camera presets handler
  const handleSelectPreset = (key) => {
    setActivePreset(key);
    if (controllersRef.current.interaction && controllersRef.current.controls) {
      controllersRef.current.interaction.moveToPreset(key, controllersRef.current.controls);
    }
  };

  // Sliders
  const handleSunChange = (e) => {
    const val = parseFloat(e.target.value);
    setSunTime(val);
    if (controllersRef.current.lighting && controllersRef.current.lighting.setTimeOfDay) {
      controllersRef.current.lighting.setTimeOfDay(val);
    }
  };

  const handleBreezeChange = (e) => {
    const val = parseFloat(e.target.value);
    setBreeze(val);
    if (controllersRef.current.curtain && controllersRef.current.curtain.setBreezeIntensity) {
      controllersRef.current.curtain.setBreezeIntensity(val);
    }
  };

  const handleSteamChange = (e) => {
    const val = parseFloat(e.target.value);
    setSteam(val);
    if (controllersRef.current.steam && controllersRef.current.steam.setIntensity) {
      controllersRef.current.steam.setIntensity(val);
    }
  };

  const handleToggleAudio = () => {
    if (controllersRef.current.audio) {
      if (isAudioPlaying) {
        controllersRef.current.audio.stop();
        setIsAudioPlaying(false);
      } else {
        const curMeta = getEnvironmentById(activeEnvIdRef.current);
        controllersRef.current.audio.start(curMeta.ambientSoundType);
        setIsAudioPlaying(true);
      }
    }
  };

  const handleStartSpeech = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      alert(t('stories.speechNotSupported', 'Speech recognition is not supported in this browser.'));
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = i18n.language === 'hi' ? 'hi-IN' : (i18n.language === 'as' ? 'as-IN' : 'en-IN');

      recognition.onstart = () => setIsListeningSpeech(true);
      recognition.onresult = (evt) => {
        const transcript = Array.from(evt.results).map(r => r[0].transcript).join('');
        setSpokenMemoryText(transcript);
      };
      recognition.onerror = () => setIsListeningSpeech(false);
      recognition.onend = () => {
        setIsListeningSpeech(false);
        setSpeechSuccess(true);
      };
      recognition.start();
    } catch (e) {
      setIsListeningSpeech(false);
    }
  };

  return (
    <div
      className={`relative overflow-hidden select-none ${
        fullScreen
          ? 'w-full h-full min-h-screen inset-0 rounded-none border-0 shadow-none bg-stone-950/10'
          : isFullscreen
          ? 'fixed inset-0 z-50 rounded-none w-screen h-screen'
          : `w-full h-[540px] md:h-[620px] rounded-3xl shadow-2xl border border-amber-900/10 bg-[#FAF7F2] ${className}`
      }`}
    >
      {/* 3D Canvas Container */}
      <div
        ref={containerRef}
        className={`w-full h-full cursor-grab active:cursor-grabbing ${webglUnavailable ? 'hidden' : 'block'}`}
      />

      {/* Graceful Interactive Sanctuary Fallback when WebGL is disabled/unavailable */}
      {(webglUnavailable || contextLost) && (
        <div
          className={`absolute inset-0 z-10 flex flex-col items-center justify-end pb-28 px-4 transition-colors duration-700 ${
            atmosphere === 'night'
              ? 'bg-gradient-to-b from-slate-950 via-stone-900 to-amber-950'
              : atmosphere === 'sunset'
              ? 'bg-gradient-to-b from-amber-900 via-orange-900/90 to-stone-900'
              : atmosphere === 'afternoon'
              ? 'bg-gradient-to-b from-amber-100 via-[#F8EFE2] to-amber-200/80'
              : 'bg-gradient-to-b from-[#FDF5E6] via-[#F6E6CF] to-[#E6C9A2]'
          }`}
        >
          {/* Warm Sanctuary Backdrop Image + Ambient Glow */}
          <div
            className="absolute inset-0 bg-cover bg-center opacity-35 pointer-events-none"
            style={{ backgroundImage: "url('/models/reference_morning_room.jpg')" }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950/75 via-stone-950/25 to-stone-950/35 pointer-events-none" />

          {/* Interactive Cultural Sanctuary Hotspots (2D Mode) */}
          <div className="relative z-20 flex flex-wrap items-center justify-center gap-2.5 max-w-xl pointer-events-auto">
            {[
              {
                id: 'chai',
                emoji: '☕',
                label: 'Assam Chai',
                objectType: 'chai',
                title: 'Warm Assam Ginger Chai',
                description: 'A comforting cup of morning Assam tea on your teak table.',
                reflection: 'Do you remember the comforting aroma of cardamom and ginger in morning tea?'
              },
              {
                id: 'urli',
                emoji: '🌸',
                label: 'Lotus Urli',
                objectType: 'urli',
                title: 'Floating Flowers & Brass Urli',
                description: 'Fresh marigold and jasmine petals resting in a traditional brass urli.',
                reflection: 'Which flowers did your family love decorating the courtyard with during festivals?'
              },
              {
                id: 'photo',
                emoji: '🖼️',
                label: 'Family Frame',
                objectType: 'photo',
                title: 'Cherished Family Portrait',
                description: 'A framed keepsake celebrating happy family gatherings in Assam.',
                reflection: 'Who is smiling beside you in your favorite family photograph?'
              }
            ].map((spot) => (
              <button
                key={spot.id}
                type="button"
                onClick={() => {
                  setActiveMemory(spot);
                  setSpokenMemoryText('');
                  setSpeechSuccess(false);
                  speakWithRole({
                    text: `${spot.title}. ${spot.reflection}`,
                    langCode: langRef.current || 'en',
                    role: spot.objectType === 'photo' ? 'narrator' : 'saathi'
                  });
                }}
                className="px-4 py-2 rounded-full bg-stone-950/55 hover:bg-stone-950/75 text-[#FAF6EE] border border-white/20 backdrop-blur-md text-xs font-bold flex items-center gap-2 shadow-lg cursor-pointer transition-transform hover:scale-105"
              >
                <span>{spot.emoji}</span>
                <span>{spot.label}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                setSceneLoading(true);
                setWebglUnavailable(false);
                setContextLost(false);
                setRetryToken((prev) => prev + 1);
              }}
              className="px-3.5 py-2 rounded-full bg-amber-500/25 hover:bg-amber-500/40 text-amber-100 border border-amber-300/35 backdrop-blur-md text-xs font-semibold cursor-pointer"
              title={webglReason || 'Retry initializing 3D graphics'}
            >
              {contextLost ? 'Restore 3D Scene' : 'Retry 3D View'}
            </button>
          </div>
        </div>
      )}

      {/* Loading Overlay */}
      {sceneLoading && !webglUnavailable && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-stone-950/85 backdrop-blur-md text-[#FAF6EE]">
          <div className="w-14 h-14 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin mb-4" />
          <p className="text-[#FAF6EE] font-serif font-bold text-lg">
            {t('home3d.loading', 'Bringing your morning home to life...')}
          </p>
        </div>
      )}

      {/* ======================================================== */}
      {/* FLOATING RETURN HOME PILL (WHEN IN OUTSIDE WORLDS)       */}
      {/* ======================================================== */}
      {activeEnvId !== 'home' && (
        <div className="fixed top-20 sm:top-24 left-1/2 -translate-x-1/2 z-40 pointer-events-auto animate-in fade-in slide-in-from-top-3">
          <button
            type="button"
            onClick={() => handleSwitchEnvironment('home')}
            className="px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-[#FAF6EE] font-bold text-xs sm:text-sm shadow-2xl border border-amber-300/40 backdrop-blur-md flex items-center gap-2.5 transition-transform hover:scale-105 active:scale-95 cursor-pointer"
            title="Return to your peaceful Indian Living Room"
          >
            <Home className="w-4 h-4 text-amber-200" />
            <span>🏡 {t('home.returnHome', 'Return to Familiar Home')}</span>
          </button>
        </div>
      )}

      {/* ======================================================== */}
      {/* ZONE 1: CAMERA PRESETS & WORLD SWITCHER (BOTTOM-LEFT)    */}
      {/* ======================================================== */}
      <div className={`fixed ${fullScreen ? 'bottom-5 sm:bottom-6 left-4 sm:left-6 xl:left-8' : 'bottom-4 left-4'} z-30 pointer-events-auto hidden lg:flex items-center gap-1.5 p-1.5 rounded-2xl bg-stone-950/40 hover:bg-stone-950/60 backdrop-blur-md shadow-lg border border-white/10 transition-all`}>
        {/* Explore Worlds Pill Button */}
        <button
          type="button"
          onClick={() => setWorldsModalOpen(true)}
          className="px-3 py-1.5 rounded-xl text-xs font-bold text-amber-200 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/30 flex items-center gap-1.5 transition-all cursor-pointer"
          title="Explore other familiar cultural environments"
        >
          <Compass className="w-3.5 h-3.5 text-amber-300" />
          <span>{activeEnvMeta.name}</span>
        </button>

        <span className="w-[1px] h-4 bg-white/20 mx-0.5" />

        {/* Dynamic Presets for Current Environment */}
        {Object.keys(activeEnvMeta.cameraPresets || {}).map(presetKey => {
          const p = activeEnvMeta.cameraPresets[presetKey];
          return (
            <button
              key={presetKey}
              onClick={() => handleSelectPreset(presetKey)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all shrink-0 cursor-pointer ${
                activePreset === presetKey
                  ? 'bg-gradient-to-r from-[#d97706] to-[#b45309] text-white font-bold shadow'
                  : 'text-stone-300 hover:text-white hover:bg-white/10'
              }`}
              title={p.label}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Mobile/Tablet (<lg): Compact Camera & World Menus */}
      <div className="fixed bottom-22 left-4 z-30 pointer-events-auto lg:hidden flex items-center gap-2">
        <button
          onClick={() => setWorldsModalOpen(true)}
          className="px-3 py-1.5 rounded-2xl bg-amber-500/80 hover:bg-amber-500 text-stone-950 border border-white/20 backdrop-blur-md text-xs font-bold shadow-lg flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5" />
          <span>Worlds</span>
        </button>

        <button
          onClick={() => {
            setMobileCameraOpen(!mobileCameraOpen);
            setMobileEnvOpen(false);
          }}
          className="px-3 py-1.5 rounded-2xl bg-stone-950/70 hover:bg-stone-950/90 text-amber-200 border border-white/20 backdrop-blur-md text-xs font-bold shadow-lg flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer"
        >
          <span>📷</span>
          <span>View</span>
        </button>

        {mobileCameraOpen && (
          <div className="absolute bottom-10 left-0 mb-2 w-48 rounded-2xl bg-stone-900/95 backdrop-blur-xl border border-white/20 shadow-2xl p-2 flex flex-col gap-1 animate-in fade-in slide-in-from-bottom-2">
            {Object.keys(activeEnvMeta.cameraPresets || {}).map(presetKey => {
              const p = activeEnvMeta.cameraPresets[presetKey];
              return (
                <button
                  key={presetKey}
                  onClick={() => {
                    handleSelectPreset(presetKey);
                    setMobileCameraOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2 ${
                    activePreset === presetKey
                      ? 'bg-gradient-to-r from-[#d97706] to-[#b45309] text-white font-bold shadow'
                      : 'text-stone-300 hover:bg-white/10'
                  }`}
                >
                  <span>{p.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* ZONE 3: ENVIRONMENT CONTROLS (BOTTOM-RIGHT)              */}
      {/* ======================================================== */}
      <div className={`fixed ${fullScreen ? 'bottom-5 sm:bottom-6 right-4 sm:right-6 xl:right-8' : 'bottom-4 right-4'} z-30 pointer-events-auto hidden lg:flex items-center gap-2.5 p-1.5 px-2.5 rounded-2xl bg-stone-950/40 hover:bg-stone-950/60 backdrop-blur-md shadow-lg border border-white/10 transition-all`}>
        {/* Sun time */}
        <div className="flex items-center gap-1.5 text-amber-300 text-xs px-1" title="Adjust Sun Lighting">
          <Sun className="w-3.5 h-3.5" />
          <input
            type="range"
            min="6.0"
            max="9.0"
            step="0.1"
            value={sunTime}
            onChange={handleSunChange}
            className="w-14 h-1.5 accent-amber-400 rounded-lg cursor-pointer"
          />
        </div>

        {/* Breeze */}
        <div className="flex items-center gap-1.5 text-sky-300 text-xs px-1" title="Adjust Breeze">
          <Wind className="w-3.5 h-3.5" />
          <input
            type="range"
            min="0.2"
            max="2.0"
            step="0.1"
            value={breeze}
            onChange={handleBreezeChange}
            className="w-14 h-1.5 accent-sky-400 rounded-lg cursor-pointer"
          />
        </div>

        {/* Sound Toggle */}
        <button
          onClick={handleToggleAudio}
          className={`px-2.5 py-1 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
            isAudioPlaying
              ? 'bg-emerald-600 text-white shadow'
              : 'bg-white/10 text-stone-300 hover:text-white'
          }`}
          title="Toggle peaceful ambient soundscape"
        >
          {isAudioPlaying ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>
            {isAudioPlaying ? t('home3d.audioOn', 'Sound') : t('home3d.audioOff', 'Mute')}
          </span>
        </button>
      </div>

      {/* ======================================================== */}
      {/* WORLDS EXPLORER DRAWER / MODAL                          */}
      {/* ======================================================== */}
      {worldsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/75 backdrop-blur-md animate-in fade-in">
          <div className="relative w-full max-w-2xl rounded-3xl bg-[#FAF6EE] text-stone-900 border border-amber-900/20 shadow-2xl p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-800 flex items-center justify-center font-bold">
                  <Compass className="w-5 h-5 text-amber-700" />
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl font-serif font-black text-stone-900">
                    {t('worlds.chooseWorld', 'Explore Living Worlds')}
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-600">
                    {t('worlds.chooseWorldSubtitle', 'Step into familiar Indian cultural settings, memories and nature.')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWorldsModalOpen(false)}
                className="p-2 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-200 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Grid of 6 Environments */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {ENVIRONMENTS.map(env => {
                const isActive = env.id === activeEnvId;
                const lang = i18n.language || 'en';
                const localizedName = lang === 'hi' ? env.nameHi : (lang === 'as' ? env.nameAs : env.name);
                const localizedTagline = lang === 'hi' ? env.taglineHi : (lang === 'as' ? env.taglineAs : env.tagline);

                return (
                  <div
                    key={env.id}
                    className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                      isActive
                        ? 'bg-amber-100/70 border-amber-500 ring-2 ring-amber-400/50 shadow-md'
                        : 'bg-white border-stone-200 hover:border-amber-300 hover:shadow'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-serif font-bold text-base sm:text-lg text-stone-900">
                          {localizedName}
                        </span>
                        {isActive && (
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                            Active World
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-stone-600 mt-1 leading-snug">
                        {localizedTagline}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isActive}
                      onClick={() => {
                        handleSwitchEnvironment(env.id);
                        setWorldsModalOpen(false);
                      }}
                      className={`w-full py-2.5 rounded-xl font-bold text-xs transition-transform active:scale-95 cursor-pointer ${
                        isActive
                          ? 'bg-stone-200 text-stone-500 cursor-default'
                          : 'bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white shadow-sm'
                      }`}
                    >
                      {isActive ? 'Currently Exploring' : `Visit ${localizedName}`}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Peaceful note */}
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-stone-700 flex items-center justify-between">
              <span>🏡 {t('worlds.safeReturn', 'You can always return to your familiar Indian living room at any moment.')}</span>
              <button
                type="button"
                onClick={() => {
                  handleSwitchEnvironment('home');
                  setWorldsModalOpen(false);
                }}
                className="text-amber-800 font-bold hover:underline shrink-0 ml-2"
              >
                Return Home Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* INTERACTIVE HOTSPOT MODAL DIALOG                         */}
      {/* ======================================================== */}
      {activeHotspot && (
        <div className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-stone-950/65 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md p-6 rounded-3xl bg-[#FFFDF9] border border-amber-900/20 shadow-2xl text-stone-900 space-y-4">
            <button
              onClick={() => setActiveHotspot(null)}
              className="absolute top-4 right-4 p-2 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <span className="text-xs uppercase tracking-wider font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full">
                {activeHotspot.environment?.name || 'Living World'}
              </span>
              <h3 className="text-xl font-bold text-stone-900 font-serif pt-2">
                {activeHotspot.name}
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed">
                {activeHotspot.hint}
              </p>
            </div>

            {/* Connected Activity Action */}
            {activeHotspot.environment?.connectedActivity && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
                <div className="flex items-center gap-2 text-amber-900 font-bold text-xs uppercase tracking-wide">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <span>Suggested Activity</span>
                </div>
                <p className="text-xs text-stone-700">
                  {activeHotspot.environment.connectedActivity.description}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const route = activeHotspot.environment.connectedActivity.route;
                    setActiveHotspot(null);
                    if (route) navigate(route);
                  }}
                  className="w-full mt-2 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white font-bold text-xs shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  <span>Begin {activeHotspot.environment.connectedActivity.name}</span>
                </button>
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setActiveHotspot(null)}
                className="px-5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-900 text-white font-medium text-xs transition-colors"
              >
                {t('common.close', 'Continue Exploring')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* INTERACTIVE HOME OBJECT MEMORY MODAL                    */}
      {/* ======================================================== */}
      {activeMemory && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-lg p-6 rounded-3xl bg-[#FFFDF9] border border-amber-900/20 shadow-2xl text-stone-900 space-y-4">
            <button
              onClick={() => setActiveMemory(null)}
              className="absolute top-4 right-4 p-2 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <span className="text-3xl">
                {activeMemory.objectType === 'chai'
                  ? '☕'
                  : activeMemory.objectType === 'kettle'
                  ? '🫖'
                  : activeMemory.objectType === 'urli'
                  ? '🌸'
                  : '🌿'}
              </span>
              <div>
                <h3 className="text-xl font-bold text-stone-900 font-serif">
                  {activeMemory.title}
                </h3>
                <span className="text-xs uppercase tracking-wider font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                  {t('home3d.memoryTag', 'Cultural Memory')}
                </span>
              </div>
            </div>

            <p className="text-sm md:text-base text-stone-600 leading-relaxed">
              {activeMemory.description}
            </p>

            <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-950 space-y-2">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                <Sparkles className="w-4 h-4 text-amber-600" />
                <span>{t('home3d.cognitivePrompt', 'Memory Reflection')}</span>
              </div>
              <p className="text-sm md:text-base italic font-medium leading-snug">
                "{activeMemory.reflection}"
              </p>
            </div>

            {/* Voice Recollection */}
            <div className="pt-2 border-t border-stone-200">
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs text-stone-500">
                  {speechSuccess
                    ? t('home3d.memoryRecorded', 'Memory recorded with love!')
                    : t('home3d.tapToShare', 'Speak your memory aloud to Smriti:')}
                </div>
                <button
                  onClick={handleStartSpeech}
                  disabled={isListeningSpeech}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow ${
                    isListeningSpeech
                      ? 'bg-rose-500 text-white animate-pulse'
                      : speechSuccess
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-600 hover:bg-amber-700 text-white'
                  }`}
                >
                  {isListeningSpeech ? (
                    <>
                      <MicOff className="w-4 h-4" />
                      <span>{t('home3d.listening', 'Listening...')}</span>
                    </>
                  ) : speechSuccess ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{t('home3d.saved', 'Saved')}</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4" />
                      <span>{t('home3d.speakMemory', 'Speak Memory')}</span>
                    </>
                  )}
                </button>
              </div>

              {spokenMemoryText && (
                <div className="mt-3 p-3 rounded-xl bg-stone-100 text-xs md:text-sm text-stone-800 italic border border-stone-200">
                  "{spokenMemoryText}"
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              {activeMemory.objectType === 'photo' && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveMemory(null);
                    navigate('/patient/stories');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#C85A32] to-[#B85026] hover:from-[#B5502E] hover:to-[#A03E18] text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-sm transition-transform active:scale-95"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>{t('stories.exploreStories', 'Open Family Stories Album')}</span>
                </button>
              )}
              <button
                onClick={() => setActiveMemory(null)}
                className="px-5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-900 text-white font-medium text-xs sm:text-sm transition-colors"
              >
                {t('common.close', 'Return to Room')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
