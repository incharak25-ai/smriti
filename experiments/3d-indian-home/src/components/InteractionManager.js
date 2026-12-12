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
    interactiveRoots.push(group);
  }

  // Camera lerp targets
  const cameraPresets = {
    overview: {
      pos: new THREE.Vector3(0.1, 1.8, 2.8),
      target: new THREE.Vector3(0, 1.1, -1.0)
    },
    table: {
      pos: new THREE.Vector3(0.05, 1.25, 0.45),
      target: new THREE.Vector3(0, 0.95, -0.65)
    },
    window: {
      pos: new THREE.Vector3(0, 1.9, -1.6),
      target: new THREE.Vector3(0, 1.9, -3.8)
    },
    plants: {
      pos: new THREE.Vector3(0.9, 1.5, -2.4),
      target: new THREE.Vector3(0.75, 1.2, -3.6)
    }
  };

  let targetCamPos = cameraPresets.overview.pos.clone();
  let targetCamLook = cameraPresets.overview.target.clone();
  let isTransitioning = false;

  function findInteractiveParent(obj) {
    let curr = obj;
    while (curr) {
      if (curr.userData && curr.userData.isInteractive) {
        return curr;
      }
      curr = curr.parent;
    }
    return null;
  }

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
  domElement.addEventListener('pointermove', (e) => {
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
  });

  domElement.addEventListener('pointerdown', (e) => {
    // Only trigger if clicking directly
    const hits = getRaycastIntersects(e);
    if (hits.length > 0) {
      const selected = hits[0].root;
      audio.playBrassChime();

      if (onObjectSelected) {
        onObjectSelected(selected.userData, selected);
      }
    }
  });

  return {
    register,
    moveToPreset(presetKey, controls) {
      const preset = cameraPresets[presetKey];
      if (preset) {
        targetCamPos.copy(preset.pos);
        targetCamLook.copy(preset.target);
        isTransitioning = true;
      }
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
