import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const SRC_IMG_PATH = '/Users/incharak/Downloads/Smriti-main/frontend/src/assets/branding/smriti-logo-original.jpg';
const BRANDING_DIR = '/Users/incharak/Downloads/Smriti-main/frontend/src/assets/branding';
const PUBLIC_BRANDING_DIR = '/Users/incharak/Downloads/Smriti-main/frontend/public/branding';
const ANDROID_ICONS_DIR = '/Users/incharak/Downloads/Smriti-main/frontend/public/android-icons';

// Brand colors
const WARM_IVORY = { r: 248, g: 243, b: 234 }; // #F8F3EA
const BG_SAMPLE = { r: 253.5, g: 246.5, b: 236.5 }; // Corner sample from original

async function generateAssets() {
  console.log('✨ Starting Smriti Brand Asset Generation from Master Reference...');

  const originalImg = sharp(SRC_IMG_PATH);
  const { data, info } = await originalImg.raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  const H = info.height;

  // 1. Create High-Quality Transparent Version via Matte Separation
  console.log('1. Generating Master Transparent Alpha PNG...');
  const transparentBuffer = Buffer.alloc(W * H * 4);

  for (let i = 0; i < W * H; i++) {
    const srcIdx = i * 3;
    const dstIdx = i * 4;

    const r = data[srcIdx];
    const g = data[srcIdx + 1];
    const b = data[srcIdx + 2];

    const dr = BG_SAMPLE.r - r;
    const dg = BG_SAMPLE.g - g;
    const db = BG_SAMPLE.b - b;
    const dist = Math.sqrt(dr * dr * 0.9 + dg * dg * 1.1 + db * db * 1.4);

    let alpha = 0;
    if (dist < 10) {
      alpha = 0;
    } else if (dist < 26) {
      const t = (dist - 10) / (26 - 10);
      alpha = t * t * (3 - 2 * t);
    } else {
      alpha = 1;
    }

    if (alpha <= 0) {
      transparentBuffer[dstIdx] = 0;
      transparentBuffer[dstIdx + 1] = 0;
      transparentBuffer[dstIdx + 2] = 0;
      transparentBuffer[dstIdx + 3] = 0;
    } else {
      const a = alpha;
      const fgR = Math.max(0, Math.min(255, (r - (1 - a) * BG_SAMPLE.r) / a));
      const fgG = Math.max(0, Math.min(255, (g - (1 - a) * BG_SAMPLE.g) / a));
      const fgB = Math.max(0, Math.min(255, (b - (1 - a) * BG_SAMPLE.b) / a));

      transparentBuffer[dstIdx] = Math.round(fgR);
      transparentBuffer[dstIdx + 1] = Math.round(fgG);
      transparentBuffer[dstIdx + 2] = Math.round(fgB);
      transparentBuffer[dstIdx + 3] = Math.round(alpha * 255);
    }
  }

  // Save Full Transparent Logo (1024x1024)
  const fullTransparent = sharp(transparentBuffer, { raw: { width: W, height: H, channels: 4 } });
  await fullTransparent.clone().png().toFile(path.join(BRANDING_DIR, 'smriti-logo-full-transparent.png'));
  await fullTransparent.clone().png().toFile(path.join(PUBLIC_BRANDING_DIR, 'smriti-logo-full-transparent.png'));

  // Save Full Ivory Logo (1024x1024)
  await sharp(SRC_IMG_PATH).png().toFile(path.join(BRANDING_DIR, 'smriti-logo-full.png'));
  await sharp(SRC_IMG_PATH).png().toFile(path.join(PUBLIC_BRANDING_DIR, 'smriti-logo-full.png'));

  // 2. Crop Tightly Around Full Logo Content
  // Content bounds: minX: 154, maxX: 860, minY: 216, maxY: 775
  const fullCropX = 145;
  const fullCropY = 205;
  const fullCropW = 875 - fullCropX;
  const fullCropH = 785 - fullCropY;

  console.log('2. Generating Cropped Full Logo (Header / Hero variations)...');
  await fullTransparent
    .clone()
    .extract({ left: fullCropX, top: fullCropY, width: fullCropW, height: fullCropH })
    .png()
    .toFile(path.join(BRANDING_DIR, 'smriti-logo-full-cropped-transparent.png'));
  await fullTransparent
    .clone()
    .extract({ left: fullCropX, top: fullCropY, width: fullCropW, height: fullCropH })
    .png()
    .toFile(path.join(PUBLIC_BRANDING_DIR, 'smriti-logo-full-cropped-transparent.png'));

  // Cropped on ivory background
  await sharp(SRC_IMG_PATH)
    .extract({ left: fullCropX, top: fullCropY, width: fullCropW, height: fullCropH })
    .png()
    .toFile(path.join(BRANDING_DIR, 'smriti-logo-full-cropped.png'));
  await sharp(SRC_IMG_PATH)
    .extract({ left: fullCropX, top: fullCropY, width: fullCropW, height: fullCropH })
    .png()
    .toFile(path.join(PUBLIC_BRANDING_DIR, 'smriti-logo-full-cropped.png'));

  // 3. Create Symbol-Only Variations (Ginkgo Leaf + Crescent Curve)
  console.log('3. Generating Symbol-Only Variations...');
  const symbolBuffer = Buffer.from(transparentBuffer);

  // Remove brown text pixels ('Smriti' and 'MEMORIES • COMPANIONSHIP • CONTINUITY' and accent line)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4;
      const a = symbolBuffer[idx + 3];
      if (a === 0) continue;

      const r = symbolBuffer[idx];
      const g = symbolBuffer[idx + 1];
      const b = symbolBuffer[idx + 2];

      // Remove tagline and accent line
      if (y > 645 && x > 255) {
        symbolBuffer[idx + 3] = 0;
        continue;
      }

      // Remove wordmark 'Smriti'
      if (x > 240 && y > 450 && y <= 645) {
        const brightness = (r * 299 + g * 587 + b * 114) / 1000;
        const isGold = (r > 165 && g > 130) || (r > 140 && g > 105 && r - b > 55);
        if (!isGold || brightness < 118) {
          symbolBuffer[idx + 3] = 0;
        }
      }
    }
  }

  // Find exact bounds of the isolated golden emblem (ginkgo leaf + crescent curve)
  // Notice: The core emblem is the leaf + crescent.
  // Leftmost edge: x ~ 155 (crescent), Rightmost of leaf: x ~ 560
  // Topmost of leaf: y ~ 217, Bottom of crescent: y ~ 775
  let symMinX = W, symMaxX = 0, symMinY = H, symMaxY = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4;
      if (symbolBuffer[idx + 3] > 25) {
        // Core emblem (exclude far-right floating leaves for the centered square icon)
        if (x < 565) {
          if (x < symMinX) symMinX = x;
          if (x > symMaxX) symMaxX = x;
          if (y < symMinY) symMinY = y;
          if (y > symMaxY) symMaxY = y;
        }
      }
    }
  }

  console.log(`Symbol Core Bounds: left=${symMinX}, right=${symMaxX}, top=${symMinY}, bottom=${symMaxY}`);
  const symW = symMaxX - symMinX;
  const symH = symMaxY - symMinY;

  // Extract isolated symbol as PNG buffer
  const coreSymbolTransparent = await sharp(symbolBuffer, { raw: { width: W, height: H, channels: 4 } })
    .extract({ left: symMinX, top: symMinY, width: symW, height: symH })
    .png()
    .toBuffer();

  // Save tight transparent symbol
  await sharp(coreSymbolTransparent)
    .png()
    .toFile(path.join(BRANDING_DIR, 'smriti-symbol-transparent.png'));
  await sharp(coreSymbolTransparent)
    .png()
    .toFile(path.join(PUBLIC_BRANDING_DIR, 'smriti-symbol-transparent.png'));

  // 4. Create App Icon: Centered Golden Ginkgo Symbol on Warm Ivory (#F8F3EA)
  console.log('4. Generating Centered Square App Icon on Warm Ivory...');
  const ICON_SIZE = 1024;
  // Fit symbol inside 1024 with 18% margin (target size ~650px)
  const targetSymbolH = Math.round(ICON_SIZE * 0.72);
  const resizedSymbolBuffer = await sharp(coreSymbolTransparent)
    .resize({ height: targetSymbolH, fit: 'inside' })
    .toBuffer();

  const resizedMeta = await sharp(resizedSymbolBuffer).metadata();
  const posX = Math.round((ICON_SIZE - resizedMeta.width) / 2);
  const posY = Math.round((ICON_SIZE - resizedMeta.height) / 2);

  // Background canvas #F8F3EA
  const appIconMaster = sharp({
    create: {
      width: ICON_SIZE,
      height: ICON_SIZE,
      channels: 4,
      background: { r: 248, g: 243, b: 234, alpha: 1 }
    }
  }).composite([
    {
      input: resizedSymbolBuffer,
      left: posX,
      top: posY
    }
  ]);

  const appIconMasterBuffer = await appIconMaster.png().toBuffer();

  // Save 1024x1024 master app icon
  await sharp(appIconMasterBuffer).toFile(path.join(BRANDING_DIR, 'smriti-app-icon.png'));
  await sharp(appIconMasterBuffer).toFile(path.join(PUBLIC_BRANDING_DIR, 'smriti-app-icon.png'));

  // Also save Transparent centered symbol (1024x1024)
  const appIconTransparentMaster = sharp({
    create: {
      width: ICON_SIZE,
      height: ICON_SIZE,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    }
  }).composite([
    {
      input: resizedSymbolBuffer,
      left: posX,
      top: posY
    }
  ]);
  const appIconTransparentBuffer = await appIconTransparentMaster.png().toBuffer();
  await sharp(appIconTransparentBuffer).toFile(path.join(BRANDING_DIR, 'smriti-symbol-centered-transparent.png'));
  await sharp(appIconTransparentBuffer).toFile(path.join(PUBLIC_BRANDING_DIR, 'smriti-symbol-centered-transparent.png'));

  // 5. Generate PWA & Web Icons (512, 192, 180, 64, 48, 32, 16)
  console.log('5. Generating PWA, Apple Touch, and Web icons...');
  await sharp(appIconMasterBuffer).resize(512, 512).toFile('/Users/incharak/Downloads/Smriti-main/frontend/public/pwa-512x512.png');
  await sharp(appIconMasterBuffer).resize(192, 192).toFile('/Users/incharak/Downloads/Smriti-main/frontend/public/pwa-192x192.png');
  await sharp(appIconMasterBuffer).resize(180, 180).toFile('/Users/incharak/Downloads/Smriti-main/frontend/public/apple-touch-icon.png');
  await sharp(appIconMasterBuffer).resize(48, 48).toFile(path.join(PUBLIC_BRANDING_DIR, 'favicon-48x48.png'));
  await sharp(appIconMasterBuffer).resize(32, 32).toFile(path.join(PUBLIC_BRANDING_DIR, 'favicon-32x32.png'));

  // Also in dist/ if dist exists
  if (fs.existsSync('/Users/incharak/Downloads/Smriti-main/frontend/dist')) {
    await sharp(appIconMasterBuffer).resize(512, 512).toFile('/Users/incharak/Downloads/Smriti-main/frontend/dist/pwa-512x512.png');
    await sharp(appIconMasterBuffer).resize(192, 192).toFile('/Users/incharak/Downloads/Smriti-main/frontend/dist/pwa-192x192.png');
    await sharp(appIconMasterBuffer).resize(180, 180).toFile('/Users/incharak/Downloads/Smriti-main/frontend/dist/apple-touch-icon.png');
  }

  // 6. Generate Android Launcher Icon Mipmap Assets
  console.log('6. Generating Android Launcher Icon Mipmap Assets...');
  const androidMipmaps = [
    { folder: 'mipmap-mdpi', size: 48 },
    { folder: 'mipmap-hdpi', size: 72 },
    { folder: 'mipmap-xhdpi', size: 96 },
    { folder: 'mipmap-xxhdpi', size: 144 },
    { folder: 'mipmap-xxxhdpi', size: 192 }
  ];

  for (const m of androidMipmaps) {
    const targetDir = path.join(ANDROID_ICONS_DIR, m.folder);
    fs.mkdirSync(targetDir, { recursive: true });
    // Square standard launcher icon
    await sharp(appIconMasterBuffer).resize(m.size, m.size).toFile(path.join(targetDir, 'ic_launcher.png'));
    // Round launcher icon
    const roundMask = Buffer.from(
      `<svg><circle cx="${m.size / 2}" cy="${m.size / 2}" r="${m.size / 2}" fill="#fff"/></svg>`
    );
    await sharp(appIconMasterBuffer)
      .resize(m.size, m.size)
      .composite([{ input: roundMask, blend: 'dest-in' }])
      .toFile(path.join(targetDir, 'ic_launcher_round.png'));
    // Adaptive icon foreground
    await sharp(appIconTransparentBuffer)
      .resize(m.size, m.size)
      .toFile(path.join(targetDir, 'ic_launcher_foreground.png'));
  }

  // 7. Compact Logo (Simplified horizontal icon + wordmark or tight badge)
  console.log('7. Generating Compact Badge Logo...');
  await sharp(coreSymbolTransparent)
    .resize(120, 120, { fit: 'inside' })
    .png()
    .toFile(path.join(BRANDING_DIR, 'smriti-symbol-compact.png'));
  await sharp(coreSymbolTransparent)
    .resize(120, 120, { fit: 'inside' })
    .png()
    .toFile(path.join(PUBLIC_BRANDING_DIR, 'smriti-symbol-compact.png'));

  console.log('✅ ALL BRANDING ASSETS GENERATED SUCCESSFULLY!');
}

generateAssets().catch(err => {
  console.error('❌ Error generating assets:', err);
  process.exit(1);
});
