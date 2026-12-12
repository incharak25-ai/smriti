import * as THREE from 'three';

/**
 * High-Fidelity Procedural PBR Texture Generator
 * Generates self-contained, rich textures using HTML5 Canvas.
 * Supports wood planks, terracotta floor, dhurrie rug, wall art, biscuits, and PBR normal/roughness maps.
 */

function createNoiseHelper(seed = 12345) {
  let s = seed;
  return function() {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

/**
 * 1. Warm Teak Wood Planks Texture (Multi-plank with subtle seams & grain)
 */
export function createTeakWoodTexture(width = 1024, height = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rng = createNoiseHelper(42);

  // Base warm golden-brown teak
  const baseGrad = ctx.createLinearGradient(0, 0, width, 0);
  baseGrad.addColorStop(0.0, '#583015');
  baseGrad.addColorStop(0.3, '#6e3c19');
  baseGrad.addColorStop(0.6, '#4c260e');
  baseGrad.addColorStop(1.0, '#633617');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  // Longitudinal wood grain fibers
  for (let i = 0; i < 500; i++) {
    const x = rng() * width;
    const w = 0.8 + rng() * 3.5;
    const alpha = 0.04 + rng() * 0.14;
    const isDark = rng() > 0.45;
    ctx.fillStyle = isDark ? `rgba(28, 14, 5, ${alpha})` : `rgba(142, 82, 38, ${alpha})`;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    const cp1x = x + (rng() - 0.5) * 18;
    const cp2x = x + (rng() - 0.5) * 28;
    const endx = x + (rng() - 0.5) * 36;
    ctx.bezierCurveTo(cp1x, height * 0.33, cp2x, height * 0.66, endx, height);
    ctx.lineWidth = w;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.stroke();
  }

  // Organic wood knots and swirl rings
  for (let k = 0; k < 3; k++) {
    const kx = (0.2 + k * 0.35) * width;
    const ky = (0.25 + rng() * 0.5) * height;
    for (let r = 8; r < 240; r += 14) {
      ctx.beginPath();
      ctx.ellipse(kx, ky, r * 0.35, r * 2.2, 0.04, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(25, 12, 4, ${0.06 + (240 - r) / 3200})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * 2. Wood Bump / Normal Texture
 */
export function createWoodBumpTexture(width = 512, height = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rng = createNoiseHelper(99);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, width, height);

  for (let i = 0; i < 350; i++) {
    const x = rng() * width;
    const val = Math.floor(rng() * 110 + 75);
    ctx.strokeStyle = `rgba(${val}, ${val}, ${val}, 0.28)`;
    ctx.lineWidth = 1 + rng() * 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (rng() - 0.5) * 12, height);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * 3. Traditional Indian Terracotta & Kota Stone Floor Tiles
 */
export function createTerracottaTileTexture(width = 1024, height = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rng = createNoiseHelper(777);

  // Grout line mortar base
  ctx.fillStyle = '#3c2e26';
  ctx.fillRect(0, 0, width, height);

  const tileSize = 256;
  const gap = 8;
  const cols = width / tileSize;
  const rows = height / tileSize;

  const tileColors = [
    '#c85a32', '#ba4f2a', '#d2673d', '#ae4724',
    '#bf552e', '#c45e35', '#b34d26', '#cb6138'
  ];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * tileSize + gap / 2;
      const y = r * tileSize + gap / 2;
      const w = tileSize - gap;
      const h = tileSize - gap;

      const col = tileColors[Math.floor(rng() * tileColors.length)];
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);

      // Clay bake radial gradient
      const grad = ctx.createRadialGradient(x + w * 0.5, y + h * 0.5, 10, x + w * 0.5, y + h * 0.5, w * 0.75);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.07)');
      grad.addColorStop(0.7, 'rgba(0, 0, 0, 0.02)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);

      // Micro clay pores
      for (let s = 0; s < 140; s++) {
        const sx = x + rng() * w;
        const sy = y + rng() * h;
        const sr = 0.5 + rng() * 1.5;
        ctx.fillStyle = rng() > 0.5 ? 'rgba(0,0,0,0.14)' : 'rgba(255,220,180,0.16)';
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * 4. Terracotta Bump / Roughness Map
 */
export function createTileBumpTexture(width = 512, height = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  const tileSize = 128;
  const gap = 4;
  const cols = width / tileSize;
  const rows = height / tileSize;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * tileSize + gap / 2;
      const y = r * tileSize + gap / 2;
      const w = tileSize - gap;
      const h = tileSize - gap;

      ctx.fillStyle = '#d2d2d2';
      ctx.fillRect(x, y, w, h);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  return texture;
}

/**
 * 5. Traditional Indian Woven Dhurrie (Rug) Texture
 * Handwoven cotton/jute rug with authentic geometric borders in warm indigo, terracotta, and cream
 */
export function createDhurrieRugTexture(width = 1024, height = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rng = createNoiseHelper(888);

  // Natural warm jute/cotton base
  ctx.fillStyle = '#e8dec8';
  ctx.fillRect(0, 0, width, height);

  // Micro woven horizontal & vertical weft/warp threads
  for (let y = 0; y < height; y += 3) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(0, y, width, 1.5);
  }
  for (let x = 0; x < width; x += 3) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.025)';
    ctx.fillRect(x, 0, 1.5, height);
  }

  // Outer Border Bands (Deep Indigo & Terracotta)
  const b1 = 48;
  ctx.strokeStyle = '#8d351b'; // Madder terracotta
  ctx.lineWidth = 14;
  ctx.strokeRect(b1, b1, width - b1 * 2, height - b1 * 2);

  const b2 = 72;
  ctx.strokeStyle = '#223c58'; // Natural indigo
  ctx.lineWidth = 18;
  ctx.strokeRect(b2, b2, width - b2 * 2, height - b2 * 2);

  // Traditional Diamond / Chevron Motif in Border
  ctx.fillStyle = '#d9942a'; // Turmeric gold
  const spacing = 36;
  for (let x = b2 + 18; x < width - b2 - 18; x += spacing) {
    // Top border diamonds
    ctx.beginPath();
    ctx.moveTo(x, b2);
    ctx.lineTo(x + spacing / 2, b2 - 10);
    ctx.lineTo(x + spacing, b2);
    ctx.lineTo(x + spacing / 2, b2 + 10);
    ctx.closePath();
    ctx.fill();

    // Bottom border diamonds
    ctx.beginPath();
    ctx.moveTo(x, height - b2);
    ctx.lineTo(x + spacing / 2, height - b2 - 10);
    ctx.lineTo(x + spacing, height - b2);
    ctx.lineTo(x + spacing / 2, height - b2 + 10);
    ctx.closePath();
    ctx.fill();
  }

  // Central Field Medallions
  const midX = width / 2;
  const midY = height / 2;
  for (let i = 0; i < 3; i++) {
    const cy = midY + (i - 1) * 220;
    // Layered octagonal star medallion
    ctx.fillStyle = '#8d351b';
    ctx.beginPath();
    ctx.arc(midX, cy, 75, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d9942a';
    ctx.beginPath();
    ctx.arc(midX, cy, 52, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#223c58';
    ctx.beginPath();
    ctx.arc(midX, cy, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e8dec8';
    ctx.beginPath();
    ctx.arc(midX, cy, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * 6. Traditional Indian Block-Print Fabric Runner (Kalamkari / Jaipur motif)
 */
export function createFabricBlockPrintTexture(width = 512, height = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f6f1e5';
  ctx.fillRect(0, 0, width, height);

  for (let x = 0; x < width; x += 4) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.025)';
    ctx.fillRect(x, 0, 1.5, height);
  }
  for (let y = 0; y < height; y += 4) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.025)';
    ctx.fillRect(0, y, width, 1.5);
  }

  const spacing = 128;
  for (let bx = spacing / 2; bx < width; bx += spacing) {
    for (let by = spacing / 2; by < height; by += spacing) {
      ctx.save();
      ctx.translate(bx, by);

      ctx.fillStyle = '#8b2512';
      for (let p = 0; p < 8; p++) {
        const angle = (p * Math.PI) / 4;
        const px = Math.cos(angle) * 24;
        const py = Math.sin(angle) * 24;
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#d99b26';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1e385b';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#8b2512';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  ctx.fillStyle = '#8b2512';
  ctx.fillRect(0, 0, width, 8);
  ctx.fillRect(0, height - 8, width, 8);
  ctx.fillStyle = '#d99b26';
  ctx.fillRect(0, 8, width, 4);
  ctx.fillRect(0, height - 12, width, 4);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * 7. Sheer Indian Cotton / Chikan Curtain Weave
 */
export function createCurtainWeaveTexture(width = 512, height = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(255, 252, 245, 0.72)';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 3) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  for (let x = 0; x < width; x += 64) {
    const foldGrad = ctx.createLinearGradient(x, 0, x + 64, 0);
    foldGrad.addColorStop(0, 'rgba(0, 0, 0, 0.0)');
    foldGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0.08)');
    foldGrad.addColorStop(1, 'rgba(255, 255, 255, 0.12)');
    ctx.fillStyle = foldGrad;
    ctx.fillRect(x, 0, 64, height);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * 8. Brushed Brass & Patina Texture
 */
export function createBrassTexture(width = 512, height = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rng = createNoiseHelper(314);

  const grad = ctx.createRadialGradient(width * 0.5, height * 0.5, 20, width * 0.5, height * 0.5, width * 0.7);
  grad.addColorStop(0.0, '#ffd86b');
  grad.addColorStop(0.5, '#cca03b');
  grad.addColorStop(0.85, '#a47820');
  grad.addColorStop(1.0, '#7c5710');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  for (let i = 0; i < 200; i++) {
    const y = rng() * height;
    ctx.lineWidth = 0.5 + rng() * 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  for (let i = 0; i < 60; i++) {
    const px = rng() * width;
    const py = rng() * height;
    const pr = 1 + rng() * 3;
    ctx.fillStyle = 'rgba(60, 40, 10, 0.18)';
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * 9. Marigold Petal Texture (Genda Phool)
 */
export function createMarigoldTexture(width = 256, height = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(width / 2, height / 2, 5, width / 2, height / 2, width / 2);
  grad.addColorStop(0, '#f97316');
  grad.addColorStop(0.5, '#f59e0b');
  grad.addColorStop(0.85, '#fbbf24');
  grad.addColorStop(1, '#d97706');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(180, 60, 0, 0.22)';
  ctx.lineWidth = 2;
  for (let a = 0; a < Math.PI * 2; a += 0.18) {
    ctx.beginPath();
    ctx.moveTo(width / 2, height / 2);
    ctx.lineTo(width / 2 + Math.cos(a) * 120, height / 2 + Math.sin(a) * 120);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * 10. Atmospheric Morning Sky Backdrop
 */
export function createMorningSkyTexture(width = 1024, height = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0.0, '#759ec8');
  grad.addColorStop(0.4, '#a2bdda');
  grad.addColorStop(0.65, '#fcd4ac');
  grad.addColorStop(0.85, '#ffa96b');
  grad.addColorStop(1.0, '#ff9240');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Soft rising morning sun disk
  const sunX = width * 0.42;
  const sunY = height * 0.72;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 15, sunX, sunY, 220);
  sunGlow.addColorStop(0, 'rgba(255, 255, 240, 1.0)');
  sunGlow.addColorStop(0.15, 'rgba(255, 245, 200, 0.9)');
  sunGlow.addColorStop(0.4, 'rgba(255, 215, 140, 0.4)');
  sunGlow.addColorStop(1, 'rgba(255, 180, 100, 0.0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 220, 0, Math.PI * 2);
  ctx.fill();

  // Distant Indian trees
  ctx.fillStyle = 'rgba(38, 70, 42, 0.65)';
  for (let x = 0; x < width; x += 36) {
    const rawH = 28 + Math.sin(x * 0.05) * 18 + Math.cos(x * 0.12) * 12;
    const treeH = Math.max(10, Math.abs(rawH));
    ctx.beginPath();
    ctx.ellipse(x + 18, height - 10, 30, treeH, 0, Math.PI, 0);
    ctx.fill();
  }

  // Mist layer
  const mistGrad = ctx.createLinearGradient(0, height - 60, 0, height);
  mistGrad.addColorStop(0, 'rgba(255, 225, 185, 0)');
  mistGrad.addColorStop(1, 'rgba(255, 225, 185, 0.55)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, height - 60, width, 60);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * 11. Traditional Indian Wall Art (Madhubani / Assamese Lotus & Peacock Motif)
 */
export function createWallArtTexture(width = 512, height = 700) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Handmade parchment / Khadi paper background
  ctx.fillStyle = '#f5ede0';
  ctx.fillRect(0, 0, width, height);

  // Antique frame border
  ctx.strokeStyle = '#6b2d18';
  ctx.lineWidth = 16;
  ctx.strokeRect(16, 16, width - 32, height - 32);

  ctx.strokeStyle = '#c58b29';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  // Traditional Sacred Lotus Blossom
  const cx = width / 2;
  const cy = height * 0.42;

  // Lotus petals in Madder red and saffron
  for (let p = 0; p < 12; p++) {
    const angle = (p * Math.PI) / 6;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = p % 2 === 0 ? '#b93a20' : '#e08f25';
    ctx.beginPath();
    ctx.ellipse(0, -60, 22, 55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Central golden stamen
  ctx.fillStyle = '#f9c536';
  ctx.beginPath();
  ctx.arc(cx, cy, 32, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#4c1e10';
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.fill();

  // Decorative border vines & fish/peacock motifs
  ctx.strokeStyle = '#2b4d30';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 140, 0, Math.PI * 2);
  ctx.stroke();

  // Lower calligraphic title: "स्मृति • शांति" (Memory & Peace)
  ctx.fillStyle = '#6b2d18';
  ctx.font = 'bold 24px serif';
  ctx.textAlign = 'center';
  ctx.fillText('स्मृति • शांति', cx, height - 60);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * 12. Traditional Tea Biscuit Texture (Marie / Parle-G embossed)
 */
export function createBiscuitTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Golden-baked crust gradient
  const grad = ctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#f2d08a');
  grad.addColorStop(0.7, '#deb262');
  grad.addColorStop(1, '#b57c32');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Embossed decorative rim
  ctx.strokeStyle = '#9e6720';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, size - 28, size - 28);

  // Tiny fork pricks
  ctx.fillStyle = '#784610';
  for (let r = 40; r < size - 40; r += 32) {
    for (let c = 40; c < size - 40; c += 32) {
      ctx.beginPath();
      ctx.arc(c, r, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
