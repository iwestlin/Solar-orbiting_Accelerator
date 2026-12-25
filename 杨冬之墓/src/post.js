import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const GradeShader = {
  name: 'GradeShader',
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0.028 },
    uVignette: { value: 0.62 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrain;
    uniform float uVignette;
    varying vec2 vUv;
    void main() {
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      vec2 q = vUv - 0.5;
      float vig = smoothstep(0.92, 0.3, length(q * vec2(1.06, 1.22)));
      col *= mix(1.0, vig, uVignette);
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(col, col * vec3(0.94, 0.985, 1.07), smoothstep(0.34, 0.0, lum) * 0.35);
      col = mix(col, col * vec3(1.045, 1.0, 0.955), smoothstep(0.58, 1.0, lum) * 0.3);
      float n = fract(sin(dot(vUv * vec2(1733.0, 977.0) + fract(uTime) * 61.7, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      col += n * uGrain * (0.55 + 0.45 * (1.0 - lum));
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};

export function createPost(renderer, scene, camera) {
  const size = renderer.getSize(new THREE.Vector2());
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(size.x, size.y);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bokeh = new BokehPass(scene, camera, {
    focus: 2.5,
    aperture: 0.005,
    maxblur: 0.006,
  });
  composer.addPass(bokeh);

  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.3, 0.62, 0.86);
  composer.addPass(bloom);

  composer.addPass(new OutputPass());

  const grade = new ShaderPass(GradeShader);
  composer.addPass(grade);

  function setSize(w, h, dpr) {
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    bloom.setSize(w * dpr, h * dpr);
  }

  function setDof(focus, aperture, maxblur) {
    const u = bokeh.uniforms;
    u.focus.value = focus;
    u.aperture.value = aperture;
    u.maxblur.value = maxblur;
  }

  function update(time) {
    grade.uniforms.uTime.value = time;
  }

  return { composer, bokeh, bloom, grade, renderPass, setSize, setDof, update };
}
