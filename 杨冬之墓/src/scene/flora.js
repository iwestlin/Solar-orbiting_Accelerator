import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STONE } from '../config.js';
import { mulberry32, clamp, lerp, valueNoise } from '../util.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function groundTexture() {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const rng = mulberry32(991);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = valueNoise(x * 0.03, y * 0.03) * 0.55 + valueNoise(x * 0.12, y * 0.12) * 0.3 + rng() * 0.15;
      const pebble = rng() > 0.988 ? 1 : 0;
      const o = (y * size + x) * 4;
      const base = 0.07 + n * 0.15 + pebble * 0.14;
      img.data[o] = clamp(base * 1.05) * 255;
      img.data[o + 1] = clamp(base * 0.95) * 255;
      img.data[o + 2] = clamp(base * 0.84) * 255;
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function bladeGeometry() {
  const segs = 6;
  const width = 0.0085;
  const pos = [];
  const aT = [];
  const idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const w = width * Math.pow(1 - t, 0.72) * (0.55 + 0.45 * Math.sin(Math.min(1, t * 3) * Math.PI * 0.5));
    const bend = 0.16 * t * t;
    pos.push(-w / 2, t, bend, w / 2, t, bend);
    aT.push(t, t);
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aT', new THREE.Float32BufferAttribute(aT, 1));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function grassMaterial(uniforms) {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.22,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader =
      'uniform float uTime;\nattribute float aT;\nvarying float vBladeT;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        vBladeT = aT;
        #ifdef USE_INSTANCING
          vec3 iPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        #else
          vec3 iPos = vec3(0.0);
        #endif
        float ph = iPos.x * 1.7 + iPos.z * 2.3;
        float sway = sin(uTime * 1.15 + ph) * 0.042 + sin(uTime * 2.1 + ph * 1.7) * 0.018;
        transformed.x += sway * aT * aT;
        transformed.z += cos(uTime * 0.9 + ph) * 0.03 * aT * aT;
        transformed.x += sin(uTime * 3.3 + ph * 3.0) * 0.007 * aT;
      `,
      );
    shader.fragmentShader =
      'varying float vBladeT;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        diffuseColor.rgb *= mix(0.34, 1.08, smoothstep(0.0, 0.62, vBladeT));
      `,
      );
  };
  return mat;
}

function scatterGrass(mesh, count, rng, kind) {
  const dummy = new THREE.Object3D();
  const colors = ['#26331b', '#2f3d20', '#3b4a29', '#22301c', '#40472a', '#344026'];
  const W = STONE.width;
  const T = STONE.thickness;
  const col = new THREE.Color();
  let placed = 0;
  let guard = 0;
  while (placed < count && guard < count * 30) {
    guard++;
    let x;
    let z;
    let h;
    let wScale;
    if (kind === 'tall') {
      const ang = rng() * Math.PI * 2;
      const rad = 0.1 + Math.pow(rng(), 1.65) * 4.4;
      x = Math.cos(ang) * rad;
      z = Math.sin(ang) * rad;
      if (x > -W / 2 - 0.04 && x < W / 2 + 0.04 && z < 0.04 && z > -T - 0.06) continue;
      if (z > 0 && z < 0.5 && x > -0.46 && x < 0.46) {
        if (rng() < 0.92) continue;
      }
      h = 0.1 + Math.pow(rng(), 1.55) * 0.34;
      if (rad < 0.5) h *= 0.8;
      wScale = 0.72 + rng() * 0.72;
    } else {
      const ang = rng() * Math.PI * 2;
      const rad = 0.05 + Math.pow(rng(), 1.3) * 0.62;
      x = Math.cos(ang) * rad;
      z = Math.sin(ang) * rad;
      if (x > -W / 2 - 0.02 && x < W / 2 + 0.02 && z < 0.018 && z > -T - 0.03) continue;
      if (z < 0.0) continue;
      if (x > -0.36 && x < -0.13 && z < 0.14) continue;
      h = 0.012 + Math.pow(rng(), 1.4) * 0.075;
      wScale = 0.45 + rng() * 0.5;
    }
    dummy.position.set(x, 0, z);
    dummy.rotation.set((rng() - 0.5) * 0.34, rng() * Math.PI * 2, (rng() - 0.5) * 0.34);
    dummy.scale.set(wScale, h, wScale);
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);
    col.set(colors[Math.floor(rng() * colors.length)]);
    const dark = kind === 'tall' ? 0.62 + rng() * 0.45 : 0.7 + rng() * 0.4;
    col.multiplyScalar(dark);
    mesh.setColorAt(placed, col);
    placed++;
  }
  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

function petalGeometry(len, wid, thick) {
  const g = new THREE.SphereGeometry(1, 8, 6);
  g.scale(wid, len, thick);
  g.translate(0, len * 1.12, 0);
  return g;
}

function makeFlower(s, rng) {
  const parts = [];
  const layers = [
    { n: 15, cup: 0.24, sc: 1.0, rot: 0 },
    { n: 11, cup: 0.62, sc: 0.72, rot: 0.22 },
  ];
  const base = petalGeometry(0.0086, 0.0027, 0.0011);
  for (const L of layers) {
    for (let i = 0; i < L.n; i++) {
      const a = (i / L.n) * Math.PI * 2 + L.rot + (rng() - 0.5) * 0.1;
      const g = base.clone();
      g.scale(L.sc * s, L.sc * s, L.sc * s);
      g.rotateX(L.cup + (rng() - 0.5) * 0.1);
      g.rotateZ(a);
      parts.push(g);
    }
  }
  return mergeGeometries(parts, false);
}

function leafGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.011, 0.016, 0.004, 0.045);
  shape.quadraticCurveTo(-0.004, 0.022, 0, 0);
  const geo = new THREE.ShapeGeometry(shape, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, (x * x) * 90 + Math.sin((y / 0.045) * Math.PI) * 0.004);
  }
  geo.computeVertexNormals();
  return geo;
}

function createBouquet(uniforms) {
  const g = new THREE.Group();
  const rng = mulberry32(4242);

  const stemMat = new THREE.MeshStandardMaterial({ color: 0x2c3a21, roughness: 0.76, envMapIntensity: 0.3 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x344428, roughness: 0.72, side: THREE.DoubleSide, envMapIntensity: 0.3 });
  const petalMat = new THREE.MeshStandardMaterial({
    color: 0xd9d2bd,
    roughness: 0.62,
    side: THREE.DoubleSide,
    emissive: 0x211c12,
    emissiveIntensity: 0.42,
    envMapIntensity: 0.45,
  });
  const centerMat = new THREE.MeshStandardMaterial({
    color: 0xa8853e,
    roughness: 0.85,
    emissive: 0x171006,
    emissiveIntensity: 0.35,
    envMapIntensity: 0.3,
  });
  const budMat = new THREE.MeshStandardMaterial({
    color: 0xc9c7ad,
    roughness: 0.68,
    emissive: 0x1a1810,
    emissiveIntensity: 0.3,
    envMapIntensity: 0.4,
  });
  const tieMat = new THREE.MeshStandardMaterial({ color: 0x4c3a26, roughness: 0.92 });

  const tie = new THREE.Vector3(0, 0.058, 0.028);
  const heads = [
    { x: -0.065, y: 0.245, z: 0.02, s: 1.0, open: true },
    { x: -0.025, y: 0.33, z: 0.026, s: 1.08, open: true },
    { x: 0.018, y: 0.285, z: 0.005, s: 0.96, open: true },
    { x: 0.058, y: 0.345, z: 0.022, s: 1.02, open: true },
    { x: 0.088, y: 0.235, z: 0.012, s: 0.9, open: true },
    { x: -0.092, y: 0.325, z: 0.034, s: 0.95, open: false },
    { x: 0.105, y: 0.3, z: 0.04, s: 0.95, open: false },
  ];

  const leafGeos = [];

  for (const hd of heads) {
    const head = new THREE.Vector3(hd.x, hd.y, hd.z);
    const base = new THREE.Vector3((rng() - 0.5) * 0.06, 0.004, 0.035 + rng() * 0.045);
    const mid = new THREE.Vector3(lerp(base.x, head.x, 0.45), lerp(base.y, head.y, 0.5), Math.max(base.z, tie.z + 0.008));
    const curve = new THREE.CatmullRomCurve3([
      base,
      new THREE.Vector3(lerp(base.x, tie.x, 0.55), tie.y * 0.55, tie.z + (base.z - tie.z) * 0.35),
      tie.clone().add(new THREE.Vector3((head.x - tie.x) * 0.12, 0.005, (head.z - tie.z) * 0.2)),
      mid,
      head,
    ]);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.0015 + rng() * 0.0003, 5, false), stemMat);
    stem.castShadow = true;
    g.add(stem);

    // leaves along the stem
    const nLeaves = hd.open ? 2 : 1;
    for (let k = 0; k < nLeaves; k++) {
      const t = 0.35 + rng() * 0.3;
      const p = curve.getPointAt(t);
      const lg = leafGeometry();
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((rng() - 0.5) * 0.5, rng() * Math.PI * 2, -0.9 + (rng() - 0.5) * 0.9));
      const m = new THREE.Matrix4().compose(p, q, new THREE.Vector3(1.1 + rng() * 0.5, 1.1 + rng() * 0.6, 1));
      lg.applyMatrix4(m);
      leafGeos.push(lg);
    }

    const dir = new THREE.Vector3(hd.x * 0.55 + (rng() - 0.5) * 0.15, hd.open ? 0.32 : 1.0, 1.0).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    const hg = new THREE.Group();
    hg.position.copy(head);
    hg.quaternion.copy(q);
    if (hd.open) {
      const petals = new THREE.Mesh(makeFlower(hd.s, rng), petalMat);
      petals.castShadow = true;
      hg.add(petals);
      const cg = new THREE.SphereGeometry(0.0062 * hd.s, 12, 8);
      cg.scale(1, 1, 0.5);
      cg.translate(0, 0, 0.002);
      const center = new THREE.Mesh(cg, centerMat);
      hg.add(center);
    } else {
      const bg = new THREE.SphereGeometry(0.0075 * hd.s, 12, 10);
      bg.scale(1, 1, 1.85);
      bg.translate(0, 0, 0.0095);
      const bud = new THREE.Mesh(bg, budMat);
      bud.castShadow = true;
      hg.add(bud);
    }
    g.add(hg);
  }

  if (leafGeos.length) {
    const leaves = new THREE.Mesh(mergeGeometries(leafGeos, false), leafMat);
    leaves.castShadow = true;
    g.add(leaves);
  }

  // hmm, head geometry faces +Z; petals are built in +Z frame
  const tieRing = new THREE.Mesh(new THREE.TorusGeometry(0.0105, 0.0024, 6, 18), tieMat);
  tieRing.position.copy(tie);
  tieRing.rotation.x = Math.PI * 0.5 - 0.28;
  tieRing.rotation.z = 0.2;
  g.add(tieRing);

  // two loose wrapping stems
  for (let i = 0; i < 2; i++) {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.03 + i * 0.06, 0.005, 0.05 + i * 0.03),
      new THREE.Vector3(-0.02 + i * 0.05, 0.05, 0.03),
      new THREE.Vector3(0.01 + i * 0.035, 0.12, 0.035 + i * 0.015),
      new THREE.Vector3(0.03 + i * 0.04, 0.2, 0.05 + i * 0.035),
    ]);
    const s = new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.0014, 5, false), stemMat);
    s.castShadow = true;
    g.add(s);
  }

  return g;
}

export function createFlora() {
  const group = new THREE.Group();
  const uniforms = { uTime: { value: 0 } };

  const gTex = new THREE.CanvasTexture(groundTexture());
  gTex.colorSpace = THREE.SRGBColorSpace;
  gTex.wrapS = gTex.wrapT = THREE.RepeatWrapping;
  gTex.repeat.set(22, 22);
  const groundMat = new THREE.MeshStandardMaterial({
    map: gTex,
    color: 0x9b9388,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.2,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90, 1, 1), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.name = 'ground';
  group.add(ground);

  const blade = bladeGeometry();
  const mat = grassMaterial(uniforms);
  const rng = mulberry32(1887);

  const tallCount = 4200;
  const tall = new THREE.InstancedMesh(blade, mat, tallCount);
  scatterGrass(tall, tallCount, rng, 'tall');
  tall.castShadow = true;
  tall.receiveShadow = true;
  tall.name = 'grass-tall';
  group.add(tall);

  const shortCount = 340;
  const short = new THREE.InstancedMesh(blade, mat, shortCount);
  scatterGrass(short, shortCount, rng, 'short');
  short.receiveShadow = true;
  short.name = 'grass-short';
  group.add(short);

  const bouquet = createBouquet(uniforms);
  bouquet.position.set(STONE.width * 0.5 - STONE.width / 2, 0, 0.052);
  bouquet.rotation.y = 0.1;
  bouquet.name = 'bouquet';
  group.add(bouquet);

  function update(time) {
    uniforms.uTime.value = time;
  }

  return { group, update, ground, tall, short, bouquet };
}
