import * as THREE from 'three';

/**
 * Realistic Animated Steam System for Hot Chai & Kettle
 * Features curling organic drift, expansion, and soft opacity dissipation
 */

function createSoftParticleTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Radial soft puff gradient
  const center = size / 2;
  const grad = ctx.createRadialGradient(center, center, 0, center, center, center);
  grad.addColorStop(0, 'rgba(255, 250, 240, 0.85)');
  grad.addColorStop(0.3, 'rgba(255, 245, 235, 0.45)');
  grad.addColorStop(0.7, 'rgba(255, 240, 225, 0.12)');
  grad.addColorStop(1.0, 'rgba(255, 240, 225, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

export function createSteamSystem(scene, originPos) {
  const count = 55;
  const steamTex = createSoftParticleTexture();

  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const scales = new Float32Array(count);
  const opacities = new Float32Array(count);

  // Particle state arrays
  const lifeTimes = new Float32Array(count);
  const maxLifeTimes = new Float32Array(count);
  const velocities = [];
  const swirlPhases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    // Initial random stagger
    lifeTimes[i] = Math.random() * 2.5;
    maxLifeTimes[i] = 2.0 + Math.random() * 1.5;
    swirlPhases[i] = Math.random() * Math.PI * 2;

    velocities.push({
      vx: (Math.random() - 0.5) * 0.02,
      vy: 0.18 + Math.random() * 0.14,
      vz: (Math.random() - 0.5) * 0.02
    });

    positions[i * 3 + 0] = originPos.x;
    positions[i * 3 + 1] = originPos.y;
    positions[i * 3 + 2] = originPos.z;

    scales[i] = 1.0;
    opacities[i] = 0.0;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('scale', new THREE.BufferAttribute(scales, 1));
  geometry.setAttribute('opacity', new THREE.BufferAttribute(opacities, 1));

  // Custom Shader Material for individual particle opacity & size attenuation
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: steamTex },
      uColor: { value: new THREE.Color(0xfff8ee) },
      uSize: { value: 75.0 }
    },
    vertexShader: `
      attribute float scale;
      attribute float opacity;
      varying float vOpacity;
      uniform float uSize;

      void main() {
        vOpacity = opacity;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = uSize * scale * (1.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D uTexture;
      uniform vec3 uColor;
      varying float vOpacity;

      void main() {
        vec4 tex = texture2D(uTexture, gl_PointCoord);
        gl_FragColor = vec4(uColor, tex.a * vOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending
  });

  const particleSystem = new THREE.Points(geometry, material);
  particleSystem.name = 'ChaiSteam';
  scene.add(particleSystem);

  let active = true;
  let intensity = 1.0;

  return {
    particleSystem,
    group: particleSystem, // Alias for backward compatibility & controller standard
    setIntensity(val) {
      intensity = Math.max(0, Math.min(2.0, val));
    },
    setActive(state) {
      active = state;
      particleSystem.visible = state;
    },
    update(delta, time) {
      if (!active) return;

      const pos = geometry.attributes.position.array;
      const sca = geometry.attributes.scale.array;
      const opc = geometry.attributes.opacity.array;

      for (let i = 0; i < count; i++) {
        lifeTimes[i] += delta;

        // Reset particle when expired
        if (lifeTimes[i] >= maxLifeTimes[i]) {
          lifeTimes[i] = 0;
          maxLifeTimes[i] = 2.0 + Math.random() * 1.5;

          // Spawn at cup surface with slight spread
          const spawnRadius = 0.035;
          const angle = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * spawnRadius;

          pos[i * 3 + 0] = originPos.x + Math.cos(angle) * r;
          pos[i * 3 + 1] = originPos.y;
          pos[i * 3 + 2] = originPos.z + Math.sin(angle) * r;

          velocities[i].vx = (Math.random() - 0.5) * 0.015;
          velocities[i].vy = 0.16 + Math.random() * 0.12;
          velocities[i].vz = (Math.random() - 0.5) * 0.015;
        }

        const progress = lifeTimes[i] / maxLifeTimes[i];

        // Atmospheric turbulence curl
        const curlSpeed = 2.0;
        const curlX = Math.sin(time * curlSpeed + swirlPhases[i] + pos[i * 3 + 1] * 8.0) * 0.018;
        const curlZ = Math.cos(time * curlSpeed * 0.8 + swirlPhases[i] + pos[i * 3 + 1] * 6.0) * 0.018;

        // Upward and drifting motion
        pos[i * 3 + 0] += (velocities[i].vx + curlX) * delta;
        pos[i * 3 + 1] += velocities[i].vy * delta;
        pos[i * 3 + 2] += (velocities[i].vz + curlZ) * delta;

        // Scale expands as steam billows
        sca[i] = (0.5 + progress * 2.8) * intensity;

        // Bell-curve opacity fade (fade in quickly, stay, then dissolve)
        let alpha = 0;
        if (progress < 0.2) {
          alpha = progress / 0.2;
        } else if (progress < 0.6) {
          alpha = 1.0;
        } else {
          alpha = (1.0 - progress) / 0.4;
        }
        opc[i] = alpha * 0.38 * intensity;
      }

      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.scale.needsUpdate = true;
      geometry.attributes.opacity.needsUpdate = true;
    }
  };
}
