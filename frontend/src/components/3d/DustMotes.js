import * as THREE from 'three';

/**
 * Animated Volumetric Dust Motes in the Morning Sunbeam
 * Floating luminous micro-particles that glisten when catching the sunlight
 */
export function createDustMotes(scene) {
  const count = 120;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);

  // Position particles along the sunbeam shaft entering through the window
  // Window is at z = -3.8, table at z = -0.7
  for (let i = 0; i < count; i++) {
    const t = Math.random(); // 0 at window, 1 near table
    const x = -0.8 + t * 0.9 + (Math.random() - 0.5) * 1.4;
    const y = 2.4 - t * 1.5 + (Math.random() - 0.5) * 0.8;
    const z = -3.5 + t * 2.8 + (Math.random() - 0.5) * 1.0;

    positions[i * 3 + 0] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    phases[i] = Math.random() * Math.PI * 2;
    speeds[i] = 0.4 + Math.random() * 0.8;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  // Small soft circular particle texture
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255, 245, 210, 1.0)');
  grad.addColorStop(0.4, 'rgba(255, 230, 170, 0.6)');
  grad.addColorStop(1, 'rgba(255, 220, 140, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  const texture = new THREE.CanvasTexture(canvas);

  const material = new THREE.PointsMaterial({
    map: texture,
    size: 0.05,
    color: 0xfff5d6,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const motes = new THREE.Points(geometry, material);
  motes.name = 'SunbeamDustMotes';
  scene.add(motes);

  return {
    motes,
    points: motes, // Alias for backward compatibility & controller standard
    group: motes,
    update(time) {
      const pos = geometry.attributes.position.array;
      for (let i = 0; i < count; i++) {
        const ph = phases[i];
        const sp = speeds[i];

        // Organic slow Brownian drift
        pos[i * 3 + 0] += Math.sin(time * sp + ph) * 0.001;
        pos[i * 3 + 1] += Math.cos(time * sp * 0.7 + ph) * 0.0008;
        pos[i * 3 + 2] += Math.sin(time * sp * 0.5 + ph) * 0.0008;

        // Keep motes bound within sunbeam bounds
        if (pos[i * 3 + 1] < 0.8) pos[i * 3 + 1] = 2.4;
        if (pos[i * 3 + 1] > 2.6) pos[i * 3 + 1] = 0.9;
      }
      geometry.attributes.position.needsUpdate = true;
    }
  };
}
