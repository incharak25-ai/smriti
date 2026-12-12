import * as THREE from 'three';
import {
  createTerracottaTileTexture,
  createTileBumpTexture,
  createTeakWoodTexture,
  createWoodBumpTexture,
  createDhurrieRugTexture,
  createWallArtTexture,
  createBrassTexture
} from './textureGenerator.js';

/**
 * Authentic Indian Heritage Home Interior Architecture
 * Features lime-washed plaster walls, terracotta floor, exposed teak beams,
 * handwoven dhurrie rug, open wooden window shutters, and framed heritage art.
 */
export function createRoom() {
  const roomGroup = new THREE.Group();
  roomGroup.name = 'RoomGroup';

  // 1. Terracotta Tile Floor (Expansive 24x24m floor ensuring full viewport coverage)
  const floorTileTex = createTerracottaTileTexture();
  const floorBumpTex = createTileBumpTexture();
  floorTileTex.repeat.set(12, 12);
  floorBumpTex.repeat.set(12, 12);

  const floorGeo = new THREE.PlaneGeometry(24, 24, 32, 32);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTileTex,
    bumpMap: floorBumpTex,
    bumpScale: 0.04,
    roughness: 0.62,
    metalness: 0.04
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.name = 'TerracottaFloor';
  roomGroup.add(floor);

  // 2. Handwoven Cotton/Jute Dhurrie (Rug) Under Table
  const rugTex = createDhurrieRugTexture(1024, 1024);
  const rugMat = new THREE.MeshStandardMaterial({
    map: rugTex,
    roughness: 0.92,
    metalness: 0.01
  });
  const rugGeo = new THREE.PlaneGeometry(3.2, 2.4, 16, 16);
  const rug = new THREE.Mesh(rugGeo, rugMat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.003, -0.65);
  rug.receiveShadow = true;
  roomGroup.add(rug);

  // Fringe tassels on rug short ends
  const fringeMat = new THREE.MeshStandardMaterial({ color: 0xdfd3b8, roughness: 0.9 });
  const fringe1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.004, 2.4), fringeMat);
  fringe1.position.set(-1.62, 0.003, -0.65);
  roomGroup.add(fringe1);

  const fringe2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.004, 2.4), fringeMat);
  fringe2.position.set(1.62, 0.003, -0.65);
  roomGroup.add(fringe2);

  // 3. Interior Walls (Traditional Lime-Wash / Chuna plaster)
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xfcf8f2, // Warm ivory lime-wash
    roughness: 0.94,
    metalness: 0.01
  });

  const winW = 2.4;
  const winH = 1.8;
  const winY = 1.9;
  const wallH = 3.8;
  const wallW = 8;
  const zPos = -3.8;

  // Back Wall Segments around window
  const btmH = winY - winH / 2;
  const btmGeo = new THREE.BoxGeometry(wallW, btmH, 0.25);
  const btmWall = new THREE.Mesh(btmGeo, wallMat);
  btmWall.position.set(0, btmH / 2, zPos);
  btmWall.receiveShadow = true;
  roomGroup.add(btmWall);

  const topH = wallH - (winY + winH / 2);
  const topGeo = new THREE.BoxGeometry(wallW, topH, 0.25);
  const topWall = new THREE.Mesh(topGeo, wallMat);
  topWall.position.set(0, wallH - topH / 2, zPos);
  topWall.receiveShadow = true;
  roomGroup.add(topWall);

  const sideW = (wallW - winW) / 2;
  const leftGeo = new THREE.BoxGeometry(sideW, winH, 0.25);
  const leftWall = new THREE.Mesh(leftGeo, wallMat);
  leftWall.position.set(-winW / 2 - sideW / 2, winY, zPos);
  leftWall.receiveShadow = true;
  roomGroup.add(leftWall);

  const rightGeo = new THREE.BoxGeometry(sideW, winH, 0.25);
  const rightWall = new THREE.Mesh(rightGeo, wallMat);
  rightWall.position.set(winW / 2 + sideW / 2, winY, zPos);
  rightWall.receiveShadow = true;
  roomGroup.add(rightWall);

  // Left Room Wall
  const leftRoomWallGeo = new THREE.PlaneGeometry(8, wallH);
  const leftRoomWall = new THREE.Mesh(leftRoomWallGeo, wallMat);
  leftRoomWall.position.set(-4, wallH / 2, 0);
  leftRoomWall.rotation.y = Math.PI / 2;
  leftRoomWall.receiveShadow = true;
  roomGroup.add(leftRoomWall);

  // Right Room Wall
  const rightRoomWallGeo = new THREE.PlaneGeometry(8, wallH);
  const rightRoomWall = new THREE.Mesh(rightRoomWallGeo, wallMat);
  rightRoomWall.position.set(4, wallH / 2, 0);
  rightRoomWall.rotation.y = -Math.PI / 2;
  rightRoomWall.receiveShadow = true;
  roomGroup.add(rightRoomWall);

  // 4. Ceiling with Exposed Teak Wood Beams
  const ceilGeo = new THREE.PlaneGeometry(8, 8);
  const ceilMat = new THREE.MeshStandardMaterial({
    color: 0xf6efe0,
    roughness: 0.95
  });
  const ceiling = new THREE.Mesh(ceilGeo, ceilMat);
  ceiling.position.y = wallH;
  ceiling.rotation.x = Math.PI / 2;
  roomGroup.add(ceiling);

  // Teak Wood Material
  const woodTex = createTeakWoodTexture(512, 512);
  const woodBumpTex = createWoodBumpTexture(256, 256);
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    bumpMap: woodBumpTex,
    bumpScale: 0.03,
    roughness: 0.42,
    metalness: 0.05
  });

  // Ceiling Beams
  for (let z = -3.2; z <= 3.2; z += 1.3) {
    const beamGeo = new THREE.BoxGeometry(8, 0.16, 0.18);
    const beam = new THREE.Mesh(beamGeo, woodMat);
    beam.position.set(0, wallH - 0.08, z);
    beam.castShadow = true;
    roomGroup.add(beam);
  }

  // Baseboards (Skirting)
  const baseboardBack = new THREE.Mesh(new THREE.BoxGeometry(8, 0.14, 0.04), woodMat);
  baseboardBack.position.set(0, 0.07, zPos + 0.14);
  roomGroup.add(baseboardBack);

  const baseboardLeft = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 8), woodMat);
  baseboardLeft.position.set(-3.96, 0.07, 0);
  roomGroup.add(baseboardLeft);

  const baseboardRight = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 8), woodMat);
  baseboardRight.position.set(3.96, 0.07, 0);
  roomGroup.add(baseboardRight);

  // 5. Open Wooden Window Shutters (authentic heritage louvers resting on walls)
  const shutterW = 0.55;
  const shutterH = winH - 0.08;
  const shutterMat = woodMat;

  // Left Shutter (hinged open against back wall)
  const leftShutter = new THREE.Group();
  leftShutter.position.set(-winW / 2 - 0.04, winY, zPos + 0.12);
  leftShutter.rotation.y = -Math.PI * 0.12;

  const leftShutterFrame = new THREE.Mesh(new THREE.BoxGeometry(shutterW, shutterH, 0.035), shutterMat);
  leftShutterFrame.position.x = -shutterW / 2;
  leftShutterFrame.castShadow = true;
  leftShutter.add(leftShutterFrame);
  roomGroup.add(leftShutter);

  // Right Shutter (hinged open against back wall)
  const rightShutter = new THREE.Group();
  rightShutter.position.set(winW / 2 + 0.04, winY, zPos + 0.12);
  rightShutter.rotation.y = Math.PI * 0.12;

  const rightShutterFrame = new THREE.Mesh(new THREE.BoxGeometry(shutterW, shutterH, 0.035), shutterMat);
  rightShutterFrame.position.x = shutterW / 2;
  rightShutterFrame.castShadow = true;
  rightShutter.add(rightShutterFrame);
  roomGroup.add(rightShutter);

  // Antique Brass Shutter Hinges
  const brassTex = createBrassTexture(256, 256);
  const hingeMat = new THREE.MeshStandardMaterial({
    map: brassTex,
    roughness: 0.3,
    metalness: 0.9
  });
  const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 0.04), hingeMat);
  h1.position.set(-winW / 2, winY + 0.5, zPos + 0.13);
  roomGroup.add(h1);

  const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 0.04), hingeMat);
  h2.position.set(-winW / 2, winY - 0.5, zPos + 0.13);
  roomGroup.add(h2);

  const h3 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 0.04), hingeMat);
  h3.position.set(winW / 2, winY + 0.5, zPos + 0.13);
  roomGroup.add(h3);

  const h4 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 0.04), hingeMat);
  h4.position.set(winW / 2, winY - 0.5, zPos + 0.13);
  roomGroup.add(h4);

  // 6. Framed Heritage Family Photograph (Right Wall)
  const artTex = createWallArtTexture(512, 700);
  const artMat = new THREE.MeshStandardMaterial({
    map: artTex,
    roughness: 0.35,
    metalness: 0.02
  });

  // Load real archival family photograph onto wall frame
  const photoLoader = new THREE.TextureLoader();
  photoLoader.load(
    '/family/family_umiam_lake.png',
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      artMat.map = tex;
      artMat.needsUpdate = true;
    },
    undefined,
    (err) => console.warn('[Smriti 3D] Archival photo load fallback:', err)
  );

  const artFrameGroup = new THREE.Group();
  artFrameGroup.name = 'ArtFrameGroup';
  artFrameGroup.position.set(3.92, 2.1, -0.6);
  artFrameGroup.rotation.y = -Math.PI / 2;
  artFrameGroup.userData = {
    title: 'Framed Family Memories',
    hindiTitle: 'पारिवारिक स्मृतियां',
    assameseTitle: 'পৰিয়ালৰ স্মৃতি আলোকচিত্ৰ',
    description: 'A framed photograph capturing treasured family moments, ancestral home celebrations, and cherished stories across generations.',
    reflection: 'Every family picture holds a story waiting to be remembered and retold with love.',
    objectType: 'photo'
  };

  // Dark Teak Frame Molding
  const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.45, 0.04), woodMat);
  frameOuter.castShadow = true;
  frameOuter.userData = artFrameGroup.userData;
  artFrameGroup.add(frameOuter);

  // Art Canvas
  const artCanvas = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.32), artMat);
  artCanvas.position.z = 0.022;
  artCanvas.userData = artFrameGroup.userData;
  artFrameGroup.add(artCanvas);

  roomGroup.add(artFrameGroup);
  roomGroup.artFrameGroup = artFrameGroup;

  // 7. Traditional Wooden Wall Switchboard (Right Wall near door/corner)
  const switchboard = new THREE.Group();
  switchboard.position.set(3.94, 1.3, 1.5);
  switchboard.rotation.y = -Math.PI / 2;

  const boardBack = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.22, 0.03), woodMat);
  switchboard.add(boardBack);

  // Brass toggle switches
  for (let s = -0.09; s <= 0.09; s += 0.06) {
    const sw = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.025, 8), hingeMat);
    sw.rotation.x = Math.PI / 2;
    sw.position.set(s, 0, 0.02);
    switchboard.add(sw);
  }
  roomGroup.add(switchboard);

  return roomGroup;
}
