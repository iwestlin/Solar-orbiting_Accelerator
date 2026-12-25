import * as THREE from 'three';
import { STONE, DEPTH } from '../config.js';
import { hash2 } from '../util.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function periodicNoise(x, y, period, seed) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const w = (a) => ((a % period) + period) % period;
  const h = (ix, iy) => hash2(w(ix) + seed * 131, w(iy) + seed * 977);
  const a = h(xi, yi);
  const b = h(xi + 1, yi);
  const c = h(xi, yi + 1);
  const d = h(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function graniteCanvases() {
  const size = 512;
  const cCol = makeCanvas(size, size);
  const cBump = makeCanvas(size, size);
  const col = cCol.getContext('2d');
  const bmp = cBump.getContext('2d');
  const imgC = col.createImageData(size, size);
  const imgB = bmp.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * 8;
      const v = (y / size) * 8;
      const n = periodicNoise(u, v, 8, 3) * 0.55 + periodicNoise(u * 2, v * 2, 16, 5) * 0.3 + periodicNoise(u * 4, v * 4, 32, 9) * 0.15;
      const grain = hash2(x * 3 + 7, y * 3 + 11);
      const fleck = hash2(x + 91, y + 17) > 0.988 ? 1 : 0;
      const g = 0.16 + n * 0.34 + (grain - 0.5) * 0.12 + fleck * 0.28;
      const base = Math.max(0, Math.min(1, g));
      const o = (y * size + x) * 4;
      imgC.data[o] = base * 255 * 0.9;
      imgC.data[o + 1] = base * 255 * 0.93;
      imgC.data[o + 2] = base * 255;
      imgC.data[o + 3] = 255;
      const b = Math.max(0, Math.min(1, 0.5 + (n - 0.5) * 0.7 + (grain - 0.5) * 0.45 + fleck * 0.2));
      imgB.data[o] = b * 255;
      imgB.data[o + 1] = b * 255;
      imgB.data[o + 2] = b * 255;
      imgB.data[o + 3] = 255;
    }
  }
  col.putImageData(imgC, 0, 0);
  bmp.putImageData(imgB, 0, 0);
  return { color: cCol, bump: cBump };
}

function microGrainCanvas() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = 0.5 + (hash2(x + 13, y + 29) - 0.5) * 0.55 + (hash2(x * 2 + 7, y * 2 + 3) - 0.5) * 0.3;
      const v = Math.max(0, Math.min(1, n)) * 255;
      const o = (y * size + x) * 4;
      img.data[o] = v;
      img.data[o + 1] = v;
      img.data[o + 2] = v;
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export function createTombstone(engraving) {
  const group = new THREE.Group();
  const { width: W, height: H, thickness: T } = STONE;
  const { color, roughness, normal, displacement } = engraving.textures;

  const microTex = new THREE.CanvasTexture(microGrainCanvas());
  microTex.wrapS = microTex.wrapT = THREE.RepeatWrapping;
  microTex.repeat.set(26, 57);

  const faceMat = new THREE.MeshPhysicalMaterial({
    map: color,
    roughnessMap: roughness,
    roughness: 1.0,
    metalness: 0.0,
    normalMap: normal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    displacementMap: displacement,
    displacementScale: DEPTH,
    displacementBias: -DEPTH,
    clearcoat: 0.9,
    clearcoatRoughness: 1.0,
    clearcoatRoughnessMap: roughness,
    envMapIntensity: 1.25,
    bumpMap: microTex,
    bumpScale: 0.0008,
  });

  const faceGeo = new THREE.PlaneGeometry(W, H, 300, 660);
  faceGeo.translate(0, H / 2, 0);
  const face = new THREE.Mesh(faceGeo, faceMat);
  face.receiveShadow = true;
  face.name = 'engraved-face';
  group.add(face);

  const gc = graniteCanvases();
  const sideColor = new THREE.CanvasTexture(gc.color);
  sideColor.colorSpace = THREE.SRGBColorSpace;
  const sideBump = new THREE.CanvasTexture(gc.bump);
  const sideMat = new THREE.MeshStandardMaterial({
    map: sideColor,
    color: 0x1e2026,
    roughness: 0.86,
    metalness: 0.0,
    bumpMap: sideBump,
    bumpScale: 0.03,
    envMapIntensity: 0.3,
  });

  // keep the slab's front face behind the deepest possible engraving displacement
  const FRONT_GAP = 0.0024;
  const Tb = T - FRONT_GAP;
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, Tb), sideMat);
  body.position.set(0, H / 2, -FRONT_GAP - Tb / 2);
  body.castShadow = true;
  body.receiveShadow = true;
  body.name = 'slab';
  group.add(body);

  // rim strips closing the gap between the polished face and the rougher slab body
  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0x101216,
    roughness: 0.55,
    metalness: 0.0,
    envMapIntensity: 0.5,
    side: THREE.DoubleSide,
  });
  const bevelGeo = new THREE.BufferGeometry();
  const zf = 0.0;
  const zb = -FRONT_GAP - 0.0002;
  const xl = -W / 2;
  const xr = W / 2;
  const yb = 0;
  const yt = H;
  const verts = new Float32Array([
    // top
    xl, yt, zf, xr, yt, zf, xr, yt, zb, xl, yt, zb,
    // bottom
    xl, yb, zf, xl, yb, zb, xr, yb, zb, xr, yb, zf,
    // left
    xl, yt, zf, xl, yb, zf, xl, yb, zb, xl, yt, zb,
    // right
    xr, yt, zf, xr, yt, zb, xr, yb, zb, xr, yb, zf,
  ]);
  const idx = [
    0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6, 8, 10, 9, 8, 11, 10, 12, 14, 13, 12, 15, 14,
  ];
  bevelGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  bevelGeo.setIndex(idx);
  bevelGeo.computeVertexNormals();
  const bevels = new THREE.Mesh(bevelGeo, edgeMat);
  group.add(bevels);

  return { group, faceMat, sideMat, face };
}
