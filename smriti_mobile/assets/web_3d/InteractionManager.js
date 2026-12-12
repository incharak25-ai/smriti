import * as THREE from 'three';

/**
 * Manages Raycasting, Hover Feedback, Object Clicks,
 * and Smooth Camera Transitions
 */
export function createInteractionManager(camera, scene, domElement, onObjectSelected, audio) {
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();

  let hoveredObject = null;
  const interactiveRoots = [];

  // Register interactive parent groups
  function register(group) {
    if (group && !interactiveRoots.includes(group)) {
      interactiveRoots.push(group);
    }
  }

  function clear() {
    interactiveRoots.length = 0;
    hoveredObject = null;
  }

  // Camera lerp targets with refined cinematic framing
  let cameraPresets = {
    overview: {
      pos: new THREE.Vector3(0.05, 1.62, 2.70),
      target: new THREE.Vector3(0.0, 1.02, -0.85)
    },
    table: {
      pos: new THREE.Vector3(0.05, 1.25, 0.55),
      target: new THREE.Vector3(0.0, 0.94, -0.65)
    },
    window: {
      pos: new THREE.Vector3(0.0, 1.85, -1.4),
      target: new THREE.Vector3(0.0, 1.85, -3.8)
    },
    plants: {
      pos: new THREE.Vector3(0.85, 1.4, -2.2),
      target: new THREE.Vector3(0.75, 1.15, -3.5)
    },
    gallery: {
      pos: new THREE.Vector3(2.2, 1.95, -0.6),
      target: new THREE.Vector3(3.92, 2.05, -0.6)
    }
  };

  function setPresets(newPresets) {
    if (!newPresets) return;
    const formatted = {};
    Object.keys(newPresets).forEach(key => {
      const p = newPresets[key];
      formatted[key] = {
        pos: Array.isArray(p.pos) ? new THREE.Vector3(...p.pos) : p.pos.clone ? p.pos.clone() : new THREE.Vector3(p.pos.x, p.pos.y, p.pos.z),
        target: Array.isArray(p.target) ? new THREE.Vector3(...p.target) : p.target.clone ? p.target.clone() : new THREE.Vector3(p.target.x, p.target.y, p.target.z)
      };
    });
    cameraPresets = formatted;
  }

  let targetCamPos = cameraPresets.overview.pos.clone();
  let targetCamLook = cameraPresets.overview.target.clone();
  let isTransitioning = false;

  function getRaycastIntersects(event) {
    const rect = domElement.getBoundingClientRect();
    const clientX = event.clientX || (event.touches && event.touches[0].clientX);
    const clientY = event.clientY || (event.touches && event.touches[0].clientY);

    if (clientX === undefined || clientY === undefined) return [];

    mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);

    const hitList = [];
    interactiveRoots.forEach((root) => {
      const hits = raycaster.intersectObjects(root.children, true);
      if (hits.length > 0) {
        hitList.push({ root, distance: hits[0].distance, hit: hits[0] });
      }
    });

    hitList.sort((a, b) => a.distance - b.distance);
    return hitList;
  }

  // Event Listeners
  const handlePointerMove = (e) => {
    const hits = getRaycastIntersects(e);
    if (hits.length > 0) {
      const topHit = hits[0].root;
      if (hoveredObject !== topHit) {
        hoveredObject = topHit;
        domElement.style.cursor = 'pointer';
      }
    } else {
      if (hoveredObject) {
        hoveredObject = null;
        domElement.style.cursor = 'grab';
      }
    }
  };

  const handlePointerDown = (e) => {
    // Only trigger if clicking directly
    const hits = getRaycastIntersects(e);
    if (hits.length > 0) {
      const selected = hits[0].root;
      if (audio && typeof audio.playBrassChime === 'function') {
        audio.playBrassChime();
      }

      if (onObjectSelected) {
        onObjectSelected(selected.userData, selected);
      }
    }
  };

  domElement.addEventListener('pointermove', handlePointerMove);
  domElement.addEventListener('pointerdown', handlePointerDown);

  return {
    register,
    clear,
    dispose() {
      domElement.removeEventListener('pointermove', handlePointerMove);
      domElement.removeEventListener('pointerdown', handlePointerDown);
      interactiveRoots.length = 0;
      hoveredObject = null;
    },
    setPresets,
    moveTo(pos, target) {
      if (pos) targetCamPos.copy(pos);
      if (target) targetCamLook.copy(target);
      isTransitioning = true;
    },
    moveToPreset(presetKey, controls) {
      const preset = cameraPresets[presetKey];
      if (preset) {
        targetCamPos.copy(preset.pos);
        targetCamLook.copy(preset.target);
        isTransitioning = true;
      }
    },
    transitionTo(presetKey, controls) {
      this.moveToPreset(presetKey, controls);
    },
    update(controls) {
      if (isTransitioning) {
        camera.position.lerp(targetCamPos, 0.05);
        if (controls) {
          controls.target.lerp(targetCamLook, 0.05);
          controls.update();
        }

        if (camera.position.distanceTo(targetCamPos) < 0.02) {
          isTransitioning = false;
        }
      }
    }
  };
}
