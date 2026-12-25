import * as THREE from 'three';
import { mulberry32 } from '../util.js';

const SKY_RADIUS = 85;

const skyVert = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const skyFrag = /* glsl */ `
  varying vec3 vDir;
  uniform float uDusk;
  uniform vec3 uGlowDir;
  void main() {
    vec3 dir = normalize(vDir);
    float h = dir.y;
    float d = smoothstep(0.0, 1.0, uDusk);

    float up = smoothstep(-0.02, 0.92, h);
    vec3 zen = mix(vec3(0.012, 0.028, 0.088), vec3(0.0022, 0.0050, 0.018), d);
    vec3 hor = mix(vec3(0.075, 0.085, 0.135), vec3(0.009, 0.015, 0.038), d);
    vec3 col = mix(hor, zen, pow(up, 0.5));

    float az = max(dot(normalize(vec3(dir.x, 0.0, dir.z)), normalize(vec3(uGlowDir.x, 0.0, uGlowDir.z))), 0.0);
    float glow = pow(az, 6.0) * exp(-max(h, 0.0) * 7.0);
    vec3 warm = mix(vec3(0.95, 0.40, 0.15), vec3(0.15, 0.056, 0.024), d);
    col += warm * glow * (1.0 - 0.55 * d) * 1.05;

    float band = exp(-max(h, 0.0) * 20.0);
    col += mix(vec3(0.10, 0.09, 0.13), vec3(0.012, 0.018, 0.036), d) * band * (0.25 + 0.55 * az);

    float below = 1.0 - smoothstep(-0.07, 0.0, h);
    col = mix(col, vec3(0.005, 0.006, 0.009), below);

    float dither = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * (3.0 / 255.0);
    gl_FragColor = vec4(max(col + dither, 0.0), 1.0);
  }
`;

const starVert = /* glsl */ `
  uniform float uTime;
  uniform float uDusk;
  uniform float uPixelRatio;
  uniform float uSizeScale;
  attribute float aSize;
  attribute float aRank;
  attribute float aTint;
  attribute float aPhase;
  attribute float aTw;
  varying float vAlpha;
  varying float vTint;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float threshold = mix(0.055, 1.06, smoothstep(0.1, 1.0, uDusk));
    float vis = smoothstep(aRank - 0.015, aRank + 0.045, threshold);
    float tw = 0.72 + 0.28 * sin(uTime * (0.8 + aTw * 2.0) + aPhase);
    gl_PointSize = aSize * uPixelRatio * uSizeScale * (0.85 + 0.15 * tw);
    vec3 dir = normalize(position);
    float ext = smoothstep(0.008, 0.16, dir.y);
    vAlpha = vis * tw * ext * (0.7 + 0.45 * uDusk);
    vTint = aTint;
  }
`;

const starFrag = /* glsl */ `
  varying float vAlpha;
  varying float vTint;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c) * 2.0;
    float a = smoothstep(1.0, 0.0, d);
    a = pow(a, 2.0);
    vec3 cool = vec3(0.72, 0.82, 1.0);
    vec3 warm = vec3(1.0, 0.86, 0.72);
    vec3 col = mix(cool, warm, vTint);
    gl_FragColor = vec4(col * (0.95 + 0.85 * vAlpha), a * vAlpha);
  }
`;

function buildStars() {
  const rng = mulberry32(2037);
  const N = 2400;
  const pos = new Float32Array(N * 3);
  const size = new Float32Array(N);
  const rank = new Float32Array(N);
  const tint = new Float32Array(N);
  const phase = new Float32Array(N);
  const tw = new Float32Array(N);
  const bandN = new THREE.Vector3(0.5, 0.62, -0.6).normalize();

  for (let i = 0; i < N; i++) {
    let x;
    let y;
    let z;
    const u = rng();
    const v = rng();
    const phi = v * Math.PI * 2;
    const cy = Math.pow(u, 0.78) * 0.985 + 0.015;
    const r = Math.sqrt(Math.max(0, 1 - cy * cy));
    x = Math.cos(phi) * r;
    y = cy;
    z = Math.sin(phi) * r;
    const isBand = rng() < 0.32;
    if (isBand) {
      const d = new THREE.Vector3(x, y, z);
      d.addScaledVector(bandN, -d.dot(bandN) * 0.86);
      d.x += (rng() - 0.5) * 0.28;
      d.y += (rng() - 0.5) * 0.2;
      d.z += (rng() - 0.5) * 0.28;
      if (d.y < 0.03) d.y = 0.03 + Math.abs(d.y) * 0.8;
      d.normalize();
      x = d.x;
      y = d.y;
      z = d.z;
    }
    const scale = SKY_RADIUS;
    pos[i * 3] = x * scale;
    pos[i * 3 + 1] = y * scale;
    pos[i * 3 + 2] = z * scale;
    const bright = rng();
    size[i] = isBand ? 0.75 + Math.pow(bright, 2.2) * 1.6 : 1.05 + Math.pow(bright, 2.1) * 3.4;
    rank[i] = isBand ? 0.3 + 0.7 * rng() : Math.pow(rng(), 1.25) * 0.92;
    tint[i] = rng();
    phase[i] = rng() * Math.PI * 2;
    tw[i] = 0.4 + rng() * 1.8;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aRank', new THREE.BufferAttribute(rank, 1));
  geo.setAttribute('aTint', new THREE.BufferAttribute(tint, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  geo.setAttribute('aTw', new THREE.BufferAttribute(tw, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDusk: { value: 0.25 },
      uPixelRatio: { value: 1 },
      uSizeScale: { value: 1 },
    },
    vertexShader: starVert,
    fragmentShader: starFrag,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.name = 'stars';
  return points;
}

export function createSky(renderer, scene) {
  const skyGeo = new THREE.SphereGeometry(SKY_RADIUS, 64, 32);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      uDusk: { value: 0.25 },
      uGlowDir: { value: new THREE.Vector3(-0.66, 0.09, -0.74).normalize() },
    },
    vertexShader: skyVert,
    fragmentShader: skyFrag,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const dome = new THREE.Mesh(skyGeo, skyMat);
  dome.name = 'sky';
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  scene.add(dome);

  const stars = buildStars();
  scene.add(stars);

  const envScene = new THREE.Scene();
  const envDome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat);
  envDome.frustumCulled = false;
  envScene.add(envDome);

  const pmrem = new THREE.PMREMGenerator(renderer);
  let envRT = null;
  let lastEnvDusk = -10;

  function regenerateEnv(dusk) {
    const old = envRT;
    envRT = pmrem.fromScene(envScene, 0.035, 0.5, 100);
    scene.environment = envRT.texture;
    if (old) old.dispose();
    lastEnvDusk = dusk;
  }

  function update(dusk, time, pixelRatio, viewH) {
    skyMat.uniforms.uDusk.value = dusk;
    stars.material.uniforms.uTime.value = time;
    stars.material.uniforms.uDusk.value = dusk;
    stars.material.uniforms.uPixelRatio.value = pixelRatio;
    stars.material.uniforms.uSizeScale.value = Math.min(1.9, Math.max(0.85, viewH / 900));
    if (Math.abs(dusk - lastEnvDusk) > 0.045) regenerateEnv(dusk);
  }

  regenerateEnv(0.25);

  return { dome, stars, update, regenerateEnv, envScene };
}
