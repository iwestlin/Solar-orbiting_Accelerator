import * as THREE from 'three';
import { mulberry32 } from '../util.js';

function segmentMesh(mat, a, b, r0, r1, radial = 6) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(r1, r0, len, radial, 1, false);
  geo.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(a);
  mesh.quaternion.copy(q);
  return mesh;
}

function buildSpider() {
  const pivot = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x24150d,
    roughness: 0.34,
    clearcoat: 0.75,
    clearcoatRoughness: 0.25,
    envMapIntensity: 0.8,
    sheen: 0.8,
    sheenColor: new THREE.Color(0x5a3a20),
  });
  const legMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a0f09,
    roughness: 0.42,
    clearcoat: 0.5,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.7,
  });

  const prosoma = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), mat);
  prosoma.scale.set(0.0022, 0.0017, 0.0013);
  prosoma.position.set(0, 0.0019, 0.0011);
  pivot.add(prosoma);

  const abdomen = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), mat);
  abdomen.scale.set(0.003, 0.0036, 0.0027);
  abdomen.position.set(0, 0.006, 0.0019);
  pivot.add(abdomen);

  // tiny pale markings on abdomen
  const markMat = new THREE.MeshStandardMaterial({ color: 0x9c8760, roughness: 0.7 });
  for (let i = 0; i < 3; i++) {
    const mk = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), markMat);
    mk.scale.set(0.00055, 0.00035, 0.00025);
    mk.position.set(0, 0.0052 + i * 0.0011, 0.0044 - i * 0.00035);
    pivot.add(mk);
  }

  const legs = [];
  const defs = [
    { bx: 0.0012, by: 0.0028, ky: 0.006, kx: 0.0075, tx: 0.0105, ty: 0.0125, lift: 0.0022, phase: 0.0 },
    { bx: 0.0015, by: 0.0024, ky: 0.0025, kx: 0.0085, tx: 0.0125, ty: 0.0045, lift: 0.002, phase: 1.1 },
    { bx: 0.0015, by: 0.0018, ky: -0.0005, kx: 0.0085, tx: 0.0135, ty: -0.0045, lift: 0.002, phase: 2.4 },
    { bx: 0.0012, by: 0.0012, ky: -0.004, kx: 0.007, tx: 0.0105, ty: -0.0125, lift: 0.0022, phase: 3.3 },
  ];
  for (const s of [1, -1]) {
    for (const d of defs) {
      const a = new THREE.Vector3(s * d.bx, d.by, 0.0014);
      const knee = new THREE.Vector3(s * d.kx, d.ky, 0.0004 + d.lift);
      const mid = new THREE.Vector3(s * (d.kx * 0.55 + d.tx * 0.45), (d.ky + d.ty) * 0.5, 0.0009 + d.lift * 0.5);
      const tip = new THREE.Vector3(s * (d.tx + Math.abs(d.by - 0.002) * 2.2), d.ty + (d.ty > 0 ? 0.004 : -0.004), 0.0001);
      const inner = new THREE.Group();
      inner.add(segmentMesh(legMat, a, knee, 0.00028, 0.00022));
      inner.add(segmentMesh(legMat, knee, mid, 0.00022, 0.00016));
      inner.add(segmentMesh(legMat, mid, tip, 0.00016, 0.00008));
      const joint = new THREE.Mesh(new THREE.SphereGeometry(0.00026, 8, 6), legMat);
      joint.position.copy(knee);
      inner.add(joint);
      pivot.add(inner);
      legs.push({ inner, phase: d.phase, side: s });
    }
  }

  // small pedipalps
  for (const s of [1, -1]) {
    pivot.add(segmentMesh(legMat, new THREE.Vector3(s * 0.0009, 0.001, 0.0012), new THREE.Vector3(s * 0.0016, -0.0008, 0.0016), 0.00018, 0.0001));
  }

  return { pivot, legs };
}

export function createWeb() {
  const group = new THREE.Group();
  group.name = 'web';
  const rng = mulberry32(5150);

  const hub = new THREE.Vector3(-0.24, 0.066, 0.044);
  const e1 = new THREE.Vector3(1, 0, 0);
  const e2 = new THREE.Vector3(0, -0.72, 0.69).normalize();
  const n = new THREE.Vector3().crossVectors(e2, e1).normalize();

  const RAYS = 14;
  const dirs = [];
  const tips = [];
  const radii = [];
  for (let i = 0; i < RAYS; i++) {
    const theta = (i / RAYS) * Math.PI * 2 + 0.24 + (rng() - 0.5) * 0.07;
    const dir = new THREE.Vector3().addScaledVector(e1, Math.cos(theta)).addScaledVector(e2, Math.sin(theta)).normalize();
    let tmax = Infinity;
    if (dir.z < -1e-4) tmax = Math.min(tmax, -hub.z / dir.z);
    if (dir.y < -1e-4) tmax = Math.min(tmax, -hub.y / dir.y);
    let radius;
    if (!isFinite(tmax)) radius = 0.062 + rng() * 0.012;
    else radius = Math.max(0.028, Math.min(tmax - 0.0015, 0.108)) * (0.9 + rng() * 0.1);
    dirs.push(dir);
    radii.push(radius);
    tips.push(hub.clone().addScaledVector(dir, radius));
  }

  const pos = [];
  const wRadial = 0.00036;
  const wSpiral = 0.00027;
  const wAnchor = 0.0003;

  function addRibbon(A, B, width) {
    const d = new THREE.Vector3().subVectors(B, A);
    const side = new THREE.Vector3().crossVectors(d, n);
    if (side.lengthSq() < 1e-14) return;
    side.normalize().multiplyScalar(width / 2);
    const a = A.clone().sub(side);
    const b = A.clone().add(side);
    const c = B.clone().add(side);
    const e = B.clone().sub(side);
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, e.x, e.y, e.z);
  }

  for (let i = 0; i < RAYS; i++) {
    addRibbon(hub, tips[i], wRadial);
    // anchor thread if the ray does not reach wall or ground
    if (tips[i].z > 0.008) {
      addRibbon(tips[i], new THREE.Vector3(tips[i].x, tips[i].y, 0.0005), wAnchor);
    }
  }

  const fractions = [0.13, 0.24, 0.35, 0.47, 0.59, 0.71, 0.83, 0.94];
  const spiralNodes = [];
  for (const f of fractions) {
    for (let i = 0; i < RAYS; i++) {
      const j = (i + 1) % RAYS;
      const A = hub.clone().addScaledVector(dirs[i], radii[i] * f);
      const B = hub.clone().addScaledVector(dirs[j], radii[j] * f);
      addRibbon(A, B, wSpiral);
      if (rng() < 0.12) spiralNodes.push(A.clone().addScaledVector(n, 0.0003));
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();

  const webMat = new THREE.MeshStandardMaterial({
    color: 0xbfcbe0,
    roughness: 0.22,
    metalness: 0.0,
    emissive: 0x2a3448,
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 0.9,
  });
  const silk = new THREE.Mesh(geo, webMat);
  silk.renderOrder = 2;
  silk.name = 'silk';
  group.add(silk);

  // dew beads
  const dewMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6eefc,
    roughness: 0.04,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.8,
    envMapIntensity: 2.0,
  });
  const dew = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), dewMat, spiralNodes.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < spiralNodes.length; i++) {
    dummy.position.copy(spiralNodes[i]);
    const r = 0.00045 + rng() * 0.0005;
    dummy.scale.set(r, r, r);
    dummy.updateMatrix();
    dew.setMatrixAt(i, dummy.matrix);
  }
  dew.renderOrder = 3;
  group.add(dew);

  // spider sitting on the hub
  const spider = buildSpider();
  spider.pivot.position.copy(hub).addScaledVector(n, 0.0012);
  const basis = new THREE.Matrix4().makeBasis(e1, e2, n);
  const baseQuat = new THREE.Quaternion().setFromRotationMatrix(basis);
  spider.pivot.quaternion.copy(baseQuat);
  group.add(spider.pivot);
  const zAxis = new THREE.Vector3(0, 0, 1);
  const sway = new THREE.Quaternion();

  function update(time) {
    for (const leg of spider.legs) {
      leg.inner.rotation.z = Math.sin(time * 5.2 + leg.phase) * 0.04 * leg.side;
    }
    sway.setFromAxisAngle(zAxis, 0.035 * Math.sin(time * 0.6));
    spider.pivot.quaternion.copy(baseQuat).multiply(sway);
  }

  return { group, update, hub, tips, spider };
}
