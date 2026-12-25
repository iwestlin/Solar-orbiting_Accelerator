import * as THREE from 'three';

const MM = 0.001;

function ellipsoid(parent, mat, sx, sy, sz, x, y, z, rot = null, seg = 22) {
  const geo = new THREE.SphereGeometry(1, seg, Math.max(10, Math.round(seg * 0.62)));
  geo.scale(sx, sy, sz);
  if (rot) {
    geo.rotateX(rot.x || 0);
    geo.rotateY(rot.y || 0);
    geo.rotateZ(rot.z || 0);
  }
  geo.translate(x, y, z);
  const m = new THREE.Mesh(geo, mat);
  parent.add(m);
  return m;
}

function segment(parent, mat, a, b, r0, r1, radial = 8) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(r1, r0, len, radial, 1, false);
  geo.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(a);
  mesh.quaternion.copy(q);
  parent.add(mesh);
  return mesh;
}

function joint(parent, mat, p, r) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
  m.position.copy(p);
  parent.add(m);
  return m;
}

function tube(parent, mat, pts, radius, tubular = 20, radial = 6) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, tubular, radius, radial, false), mat);
  parent.add(mesh);
  return mesh;
}

export function createAnt() {
  const root = new THREE.Group();
  root.name = 'ant';
  root.scale.setScalar(MM);
  const rig = new THREE.Group();
  root.add(rig);

  const dark = new THREE.MeshPhysicalMaterial({
    color: 0x2c170c,
    roughness: 0.3,
    clearcoat: 0.85,
    clearcoatRoughness: 0.22,
    sheen: 1.0,
    sheenColor: new THREE.Color(0x7c4424),
    sheenRoughness: 0.45,
    envMapIntensity: 1.0,
    emissive: 0x140803,
    emissiveIntensity: 0.4,
  });
  const headMat = new THREE.MeshPhysicalMaterial({
    color: 0x3a1e0e,
    roughness: 0.34,
    clearcoat: 0.8,
    clearcoatRoughness: 0.25,
    sheen: 1.0,
    sheenColor: new THREE.Color(0x8a4d28),
    sheenRoughness: 0.45,
    envMapIntensity: 1.0,
    emissive: 0x180a04,
    emissiveIntensity: 0.45,
  });
  const amber = new THREE.MeshPhysicalMaterial({
    color: 0x5b2e13,
    roughness: 0.36,
    clearcoat: 0.65,
    clearcoatRoughness: 0.3,
    sheen: 0.8,
    sheenColor: new THREE.Color(0xa35c2c),
    sheenRoughness: 0.5,
    envMapIntensity: 0.95,
    emissive: 0x1d0c04,
    emissiveIntensity: 0.5,
  });
  const legMat = new THREE.MeshPhysicalMaterial({
    color: 0x4a2611,
    roughness: 0.42,
    clearcoat: 0.5,
    clearcoatRoughness: 0.32,
    envMapIntensity: 0.9,
    emissive: 0x170a04,
    emissiveIntensity: 0.45,
  });
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x050403,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.8,
  });

  // gaster, built from overlapping segments
  ellipsoid(rig, dark, 1.02, 0.84, 0.8, -1.48, 0, 1.12, new THREE.Euler(0, 0.11, 0, 'XYZ'), 26);
  ellipsoid(rig, dark, 0.7, 0.66, 0.63, -2.1, 0, 1.2, new THREE.Euler(0, 0.11, 0, 'XYZ'), 24);
  ellipsoid(rig, dark, 0.44, 0.46, 0.45, -2.56, 0, 1.27, new THREE.Euler(0, 0.11, 0, 'XYZ'), 20);

  // thorax (alitrunk)
  ellipsoid(rig, amber, 0.6, 0.47, 0.5, 1.2, 0, 1.07, new THREE.Euler(0, -0.2, 0, 'XYZ'), 24);
  ellipsoid(rig, amber, 0.53, 0.41, 0.45, 0.72, 0, 0.98, new THREE.Euler(0, -0.12, 0, 'XYZ'), 22);
  ellipsoid(rig, amber, 0.4, 0.37, 0.4, 0.2, 0, 0.93, null, 20);
  ellipsoid(rig, amber, 0.3, 0.3, 0.32, 1.42, 0, 1.3, null, 16);

  // petiole (waist node)
  ellipsoid(rig, amber, 0.2, 0.27, 0.36, -0.32, 0, 0.97, null, 14);
  segment(rig, amber, new THREE.Vector3(-0.08, 0, 0.92), new THREE.Vector3(-0.42, 0, 0.98), 0.13, 0.13, 8);
  segment(rig, amber, new THREE.Vector3(-0.44, 0, 0.99), new THREE.Vector3(-0.62, 0, 1.04), 0.15, 0.2, 8);

  // head
  ellipsoid(rig, headMat, 0.6, 0.58, 0.55, 2.12, 0, 1.15, new THREE.Euler(0, 0.06, 0, 'XYZ'), 24);
  ellipsoid(rig, headMat, 0.44, 0.55, 0.48, 1.96, 0, 1.09, null, 18);
  // eyes
  for (const s of [1, -1]) {
    ellipsoid(rig, eyeMat, 0.13, 0.14, 0.12, 2.36, s * 0.46, 1.32, null, 12);
  }
  // mandibles
  for (const s of [1, -1]) {
    tube(
      rig,
      amber,
      [
        new THREE.Vector3(2.52, s * 0.27, 0.95),
        new THREE.Vector3(2.82, s * 0.3, 0.9),
        new THREE.Vector3(3.12, s * 0.18, 0.83),
        new THREE.Vector3(3.3, s * 0.05, 0.8),
      ],
      0.078,
      14,
      6,
    );
  }

  // antennae
  const antennae = [];
  for (const s of [1, -1]) {
    const ag = new THREE.Group();
    ag.position.set(2.4, s * 0.23, 1.48);
    rig.add(ag);
    tube(
      ag,
      legMat,
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.14, s * 0.14, 0.24),
        new THREE.Vector3(0.33, s * 0.4, 0.48),
      ],
      0.062,
      14,
      6,
    );
    joint(ag, legMat, new THREE.Vector3(0.33, s * 0.4, 0.48), 0.078);
    tube(
      ag,
      legMat,
      [
        new THREE.Vector3(0.33, s * 0.4, 0.48),
        new THREE.Vector3(0.55, s * 0.58, 0.62),
        new THREE.Vector3(0.85, s * 0.8, 0.56),
        new THREE.Vector3(1.08, s * 0.95, 0.38),
        new THREE.Vector3(1.22, s * 1.0, 0.2),
      ],
      0.046,
      22,
      6,
    );
    joint(ag, legMat, new THREE.Vector3(1.22, s * 1.0, 0.2), 0.058);
    antennae.push({ group: ag, side: s });
  }

  // legs
  const legDefs = [
    { side: 1, attach: [1.36, 0.32, 0.8], hip: [1.6, 0.6, 0.72], knee: [2.1, 1.14, 0.96], ankle: [2.86, 1.72, 0.24], mid: [3.16, 1.93, 0.07], foot: [3.42, 2.1, 0.03], phase: 0 },
    { side: 1, attach: [0.86, 0.36, 0.78], hip: [1.0, 0.64, 0.7], knee: [1.06, 1.42, 0.92], ankle: [1.12, 2.16, 0.26], mid: [1.18, 2.42, 0.07], foot: [1.22, 2.62, 0.03], phase: Math.PI },
    { side: 1, attach: [0.38, 0.34, 0.76], hip: [0.3, 0.64, 0.68], knee: [-0.18, 1.28, 0.92], ankle: [-0.78, 1.98, 0.26], mid: [-1.0, 2.22, 0.07], foot: [-1.16, 2.4, 0.03], phase: 0 },
    { side: -1, attach: [1.36, 0.32, 0.8], hip: [1.6, 0.6, 0.72], knee: [2.1, 1.14, 0.96], ankle: [2.86, 1.72, 0.24], mid: [3.16, 1.93, 0.07], foot: [3.42, 2.1, 0.03], phase: Math.PI },
    { side: -1, attach: [0.86, 0.36, 0.78], hip: [1.0, 0.64, 0.7], knee: [1.06, 1.42, 0.92], ankle: [1.12, 2.16, 0.26], mid: [1.18, 2.42, 0.07], foot: [1.22, 2.62, 0.03], phase: 0 },
    { side: -1, attach: [0.38, 0.34, 0.76], hip: [0.3, 0.64, 0.68], knee: [-0.18, 1.28, 0.92], ankle: [-0.78, 1.98, 0.26], mid: [-1.0, 2.22, 0.07], foot: [-1.16, 2.4, 0.03], phase: Math.PI },
  ];

  const legs = [];
  for (const d of legDefs) {
    const s = d.side;
    const at = new THREE.Vector3(d.attach[0], d.attach[1] * s, d.attach[2]);
    const P = (a) => new THREE.Vector3(a[0] - at.x, a[1] * s - at.y, a[2] - at.z);
    const hip = P(d.hip);
    const knee = P(d.knee);
    const ankle = P(d.ankle);
    const mid = P(d.mid);
    const foot = P(d.foot);
    const g = new THREE.Group();
    g.position.copy(at);
    rig.add(g);

    segment(g, legMat, new THREE.Vector3(0, 0, 0), hip, 0.11, 0.095, 8);
    joint(g, legMat, hip, 0.1);
    segment(g, legMat, hip, knee, 0.085, 0.068, 8);
    joint(g, legMat, knee, 0.078);
    segment(g, legMat, knee, ankle, 0.062, 0.048, 8);
    joint(g, legMat, ankle, 0.058);
    segment(g, legMat, ankle, mid, 0.042, 0.032, 6);
    joint(g, legMat, mid, 0.04);
    segment(g, legMat, mid, foot, 0.03, 0.016, 6);
    joint(g, legMat, foot, 0.022);

    legs.push({ group: g, side: s, phase: d.phase });
  }

  let gait = 0;

  function update(dt, moving, time) {
    const activity = moving ? 1 : 0.14;
    gait += dt * 33 * (moving ? 1 : 0.25);
    for (const leg of legs) {
      const p = gait + leg.phase;
      const swing = Math.sin(p) * 0.078 * activity;
      const lift = Math.max(0, Math.cos(p)) * 0.062 * activity;
      leg.group.rotation.z = -swing * leg.side;
      leg.group.rotation.x = lift * leg.side;
    }
    rig.position.z = Math.abs(Math.sin(gait * 2)) * 0.032 * activity;
    rig.rotation.x = Math.sin(gait) * 0.02 * activity;
    rig.rotation.y = Math.sin(gait) * 0.018 * activity;

    for (const a of antennae) {
      a.group.rotation.z = Math.sin(time * 2.2 + a.side * 1.3) * 0.11 * (0.5 + 0.5 * activity) - 0.04 * a.side;
      a.group.rotation.x = Math.sin(time * 1.4 + a.side * 0.7) * 0.08;
    }
  }

  return { group: root, rig, legs, antennae, update };
}
