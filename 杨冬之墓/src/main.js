import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STONE, DEPTH, LAYOUT } from './config.js';
import { clamp, lerp, smoothstep, smootherstep, formatTime } from './util.js';
import { buildEngraving } from './engraving.js';
import { buildPath } from './path.js';
import { createTombstone } from './scene/tombstone.js';
import { createSky } from './scene/sky.js';
import { createFlora } from './scene/flora.js';
import { createWeb } from './scene/web.js';
import { createAnt } from './scene/ant.js';
import { createPost } from './post.js';

const V3 = (p) => new THREE.Vector3(p[0], p[1], p[2]);

function makeChapters(path, hasPortrait) {
  const m = path.markers;
  const total = path.total;
  const D = (key) => m[key] / total;
  const f = (v) => (typeof v === 'string' ? D(v) : v);
  const mfx = LAYOUT.medallion.fx - STONE.width / 2;
  const mfy = LAYOUT.medallion.fy;

  const raw = [
    {
      id: 'foot',
      num: '01',
      title: '孤峰脚下',
      dur: 9,
      from: 0,
      to: 'd1',
      dusk: [0.22, 0.28],
      events: [
        {
          marker: 'start',
          text: '它来到孤峰脚下，用触须摸了摸这顶天立地的存在，发现孤峰的表面坚硬光滑，但能爬上去，于是它向上爬去。',
        },
      ],
      cam: {
        type: 'fixed',
        from: { pos: [0.8, 0.62, 2.52], target: [0, 0.79, 0], fov: 40 },
        to: { pos: [0.52, 0.66, 2.32], target: [0, 0.67, 0], fov: 38 },
        aperture: 0.003,
        maxblur: 0.0022,
      },
    },
    {
      id: 'one-nine',
      num: '02',
      title: '「1」与「9」',
      dur: 8,
      from: 'd1',
      to: 'd7',
      dusk: [0.3, 0.36],
      events: [
        {
          marker: 'd1',
          text: '它遇到了一道长长的沟槽，与峭壁表面相比，沟槽的凹面粗糙一些，颜色也不同，呈灰白色……它对槽的整体形状有了一个印象：“1”。',
        },
        {
          marker: 'd9',
          text: '“很弯曲，转了一个完整的圈后再向下延伸一段，让它想起在对气味信息的搜寻后终于找到了回家的路的过程。”',
        },
      ],
      cam: {
        type: 'follow',
        offFrom: [0.028, 0.018, 0.105],
        offTo: [0.022, 0.014, 0.092],
        fov: 30,
        lead: 0.0012,
        aperture: 0.055,
        maxblur: 0.011,
      },
    },
    {
      id: 'dates',
      num: '03',
      title: '横行 · 「7」「9」「—」「2」「0」',
      dur: 13,
      from: 'd7',
      to: 'mu',
      dusk: [0.38, 0.48],
      events: [
        {
          marker: 'd7',
          text: '“它是一个近似于直角的转弯，是这样的：‘7’。它不喜欢这形状……不平滑的、突然的转向，往往意味着危险和战斗。”',
        },
        {
          marker: 'd9b',
          text: '“同在‘7’之前爬过的那个它喜欢的形状‘9’一模一样，它就再横行过去，爬了一遍这个‘9’。”',
        },
        { marker: 'dash', text: '“前面遇到的却是一道直直的与地面平行的横槽……呈‘—’状。”' },
        {
          marker: 'd2',
          text: '“这条路线前面部分很舒适，但后面的急转弯像前面的‘7’一样恐怖，似乎是个不祥之兆。”',
        },
        {
          marker: 'd0',
          text: '“下一道凹槽是一个封闭的形状：‘0’。这种路程是‘9’的一部分，但却是一个陷阱：生活需要平滑，但也需要一个方向，不能总是回到起点。”',
        },
        { marker: 'd0b', text: '“虽然前面还有两道凹槽，但它已失去了兴趣，转身向上攀登。”' },
      ],
      cam: {
        type: 'follow',
        offFrom: [0.015, 0.012, 0.115],
        offTo: [0.02, 0.01, 0.1],
        fov: 30,
        lead: 0.0012,
        aperture: 0.055,
        maxblur: 0.011,
      },
    },
    {
      id: 'mu',
      num: '04',
      title: '「墓」',
      dur: 7.5,
      from: 'mu',
      to: 'zhi',
      dusk: [0.5, 0.55],
      events: [
        {
          marker: 'mu',
          text: '“上方也有凹槽，而且是一堆凹槽的组合，结构像迷宫般复杂。……它在自己简陋的意识中把这个形状建立起来：‘墓’。”',
        },
      ],
      cam: {
        type: 'follow',
        offFrom: [0.02, 0.015, 0.205],
        offTo: [0.016, 0.012, 0.19],
        fov: 31,
        lead: 0.001,
        aperture: 0.05,
        maxblur: 0.011,
      },
    },
    {
      id: 'name',
      num: '05',
      title: '「之」「冬」「杨」',
      dur: 15,
      from: 'zhi',
      to: 'pool',
      dusk: [0.57, 0.69],
      events: [
        {
          marker: 'zhi',
          text: '“它首先爬进一道线条优美的槽，这形态让它想起了不久前发现的一只刚死的蝈蝈的肚子。它很快搞清了这个结构：‘之’。”',
        },
        { marker: 'dong', text: '“前一个中包括两个水滴状的坑和一个蝈蝈肚子——‘冬’。”' },
        { marker: 'yang', text: '“最上面的一个分成两部分，组合起来是‘杨’。这是褐蚁最后记住的一个形状。”' },
      ],
      cam: {
        type: 'follow',
        offFrom: [-0.026, 0.018, 0.225],
        offTo: [-0.016, 0.014, 0.21],
        fov: 32,
        lead: 0.0014,
        aperture: 0.05,
        maxblur: 0.011,
      },
    },
    {
      id: 'pool',
      num: '06',
      title: hasPortrait ? '圆池 · 一双眼睛' : '圆池 · 蚀纹',
      dur: 9,
      from: 'pool',
      to: 'poolOut',
      dusk: [0.72, 0.82],
      events: [
        {
          marker: 'pool',
          text: hasPortrait
            ? '“池内光滑的表面上有一个极其复杂的图像……它似乎认出了图像中的一部分，那是一双眼睛。它对眼睛多少有一些敏感，因为被眼睛注视就意味着危险。”'
            : '“池内光滑的表面上有一个极其复杂的图像，它知道自己那小小的神经网络绝对无力存储这样的东西……”',
        },
      ],
      cam: {
        type: 'fixed',
        from: { pos: [mfx + 0.015, mfy + 0.004, 0.36], target: [mfx, mfy - 0.006, 0], fov: 31 },
        to: { pos: [mfx - 0.002, mfy + 0.002, 0.225], target: [mfx, mfy - 0.004, 0], fov: 29 },
        aperture: 0.045,
        maxblur: 0.011,
      },
    },
    {
      id: 'top',
      num: '07',
      title: '峰顶 · 群星',
      dur: 10,
      from: 'poolOut',
      to: 1,
      dusk: [0.85, 1.0],
      events: [
        { marker: 'poolOut', text: '“接着，它爬出圆池，攀上峰顶。”' },
        {
          t: 0.48,
          text: '天空中的星星密了起来，在孤峰的脚下，褐蚁又与蜘蛛交错而过，它们再次感觉到了对方的存在，但仍然没有交流。',
        },
      ],
      cam: {
        type: 'fixed',
        from: { pos: [0.36, 1.83, 0.8], target: [0, 1.52, 0], fov: 36 },
        to: { pos: [0.82, 0.74, 2.78], target: [0, 1.02, 0], fov: 40 },
        apertureFrom: 0.01,
        aperture: 0.003,
        maxblurFrom: 0.005,
        maxblur: 0.0022,
      },
    },
  ];

  const chapters = raw.map((c) => {
    const from = clamp(f(c.from));
    const to = clamp(f(c.to));
    const events = c.events
      .map((ev) => ({
        at: ev.marker !== undefined ? D(ev.marker) : from + ev.t * (to - from),
        text: ev.text,
        title: ev.title || c.title,
        num: c.num,
      }))
      .sort((a, b) => a.at - b.at);
    return { ...c, from, to, events };
  });

  // normalise the final boundary and remove tiny gaps
  chapters[chapters.length - 1].to = 1;
  let acc = 0;
  for (const ch of chapters) {
    ch.events.sort((a, b) => a.at - b.at);
    ch.t0 = acc;
    acc += ch.dur;
    ch.t1 = acc;
  }
  for (const ch of chapters) {
    ch.tpFrom = ch.t0 / acc;
    ch.tpTo = ch.t1 / acc;
  }
  chapters.totalDur = acc;

  return chapters;
}

async function boot() {
  const $ = (id) => document.getElementById(id);
  const canvas = $('scene');
  const loaderStep = $('loader-step');
  let hasFatal = false;
  const fatal = (err) => {
    hasFatal = true;
    console.error(err);
    const el = $('fatal');
    el.hidden = false;
    $('fatal-msg').textContent =
      '需要支持 WebGL 2 的浏览器（推荐较新的 Chrome / Edge / Safari / Firefox）。' +
      (err && err.message ? ` 技术信息：${err.message}` : '');
  };
  const tick = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  const step = async (text) => {
    loaderStep.textContent = text;
    await tick();
  };

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    fatal(e);
    return;
  }
  if (!renderer.capabilities.isWebGL2) {
    fatal(new Error('WebGL2 not supported'));
    return;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x02040a, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.008, 200);
  camera.position.set(0.8, 0.62, 2.52);
  camera.lookAt(0, 0.79, 0);

  // ---------------- build world ----------------
  await step('正在研墨，为孤峰刻字…');
  const engraving = await buildEngraving(renderer);
  const path = buildPath(engraving);
  const chapters = makeChapters(path, engraving.portrait);
  const TOTAL = chapters.totalDur;

  await step('正在立碑…');
  const tombstone = createTombstone(engraving);
  scene.add(tombstone.group);

  await step('正在铺开暮色与群星…');
  const sky = createSky(renderer, scene);

  await step('正在种下荒草与花束…');
  const flora = createFlora();
  scene.add(flora.group);

  await step('正在结网…');
  const web = createWeb();
  scene.add(web.group);

  await step('正在等一只褐蚁苏醒…');
  const ant = createAnt();
  scene.add(ant.group);

  // lights
  const hemi = new THREE.HemisphereLight(0x35466e, 0x090705, 0.34);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffa668, 1.9);
  keyLight.position.set(-3.4, 2.6, -1.6);
  keyLight.target.position.set(0, 0.9, 0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -1.7;
  keyLight.shadow.camera.right = 1.7;
  keyLight.shadow.camera.top = 2.3;
  keyLight.shadow.camera.bottom = -0.9;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 16;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.012;
  keyLight.shadow.radius = 4;
  scene.add(keyLight);
  scene.add(keyLight.target);

  const frontLight = new THREE.DirectionalLight(0xfff0dc, 1.25);
  frontLight.position.set(-2.2, 2.6, 4.2);
  scene.add(frontLight);

  const fillLight = new THREE.DirectionalLight(0x8ea8d8, 0.5);
  fillLight.position.set(3.0, 1.8, 3.6);
  scene.add(fillLight);

  const warmCol = new THREE.Color(0xffa668);
  const coolCol = new THREE.Color(0xa8b4d6);
  const frontWarm = new THREE.Color(0xfff0dc);
  const frontCool = new THREE.Color(0xcfd8ee);

  // post
  const post = createPost(renderer, scene, camera);

  // controls
  const controls = new OrbitControls(camera, canvas);
  controls.enabled = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.7;
  controls.panSpeed = 0.6;
  controls.minDistance = 0.035;
  controls.maxDistance = 8;
  controls.minPolarAngle = 0.22;
  controls.maxPolarAngle = 1.585;
  controls.target.set(0, 0.79, 0);

  // ---------------- state ----------------
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timePos = 0; // 0..1 along the tour (weighted by chapter duration)
  let progress = 0; // 0..1 along the ant's path
  let playing = !reduceMotion;
  let guided = true;
  let scrubbing = false;
  let wasPlaying = false;
  let quality = 'fine';
  let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let dprCap = dpr;
  let time = 0;
  let lastT = performance.now();
  let dirty = true;
  let idle = false;
  const view = { w: window.innerWidth, h: window.innerHeight };
  let perfWarm = 3.0;
  let perfAcc = 0;
  let perfN = 0;
  let perfCool = 0;

  const camCur = {
    pos: new THREE.Vector3(0.8, 0.62, 2.52),
    target: new THREE.Vector3(0, 0.79, 0),
    fov: 40,
    focus: 2.6,
    aperture: 0.003,
    maxblur: 0.0022,
    dusk: 0.22,
  };
  let camReady = false;

  const antState = { wx: 0, wy: 0, wz: 0, tx: 0, ty: 0, ink: 0 };
  const tmpV = new THREE.Vector3();
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const Xaxis = new THREE.Vector3();
  const Yaxis = new THREE.Vector3();
  const Zaxis = new THREE.Vector3();

  function timeChapterAt(tp) {
    for (let i = 0; i < chapters.length; i++) {
      if (tp < chapters[i].tpTo - 1e-9 || i === chapters.length - 1) return i;
    }
    return chapters.length - 1;
  }

  function timeToProgress(tp) {
    const ch = chapters[timeChapterAt(tp)];
    const local = clamp((tp - ch.tpFrom) / Math.max(1e-9, ch.tpTo - ch.tpFrom));
    return ch.from + local * (ch.to - ch.from);
  }

  function progressToTime(pr) {
    pr = clamp(pr);
    for (let i = 0; i < chapters.length; i++) {
      const ch = chapters[i];
      if (pr < ch.to - 1e-9 || i === chapters.length - 1) {
        const local = clamp((pr - ch.from) / Math.max(1e-9, ch.to - ch.from));
        return ch.tpFrom + local * (ch.tpTo - ch.tpFrom);
      }
    }
    return 1;
  }

  function eventAt(pr) {
    let found = null;
    for (const ch of chapters) {
      for (const ev of ch.events) {
        if (ev.at <= pr + 1e-6) found = ev;
      }
    }
    return found || chapters[0].events[0];
  }

  function sampleAnt(pr) {
    const s = path.at(pr * path.total);
    antState.wx = s.fx - STONE.width / 2;
    antState.wy = s.fy;
    antState.wz = (s.h - 1) * DEPTH * 0.8 + 0.00007;
    antState.tx = s.tx;
    antState.ty = s.ty;
    antState.ink = s.ink;
  }

  function applyAnt(dt, moving) {
    const g = ant.group;
    g.position.set(antState.wx, antState.wy, antState.wz);
    Xaxis.set(antState.tx, antState.ty, 0.07).normalize();
    Zaxis.set(0, 0, 1);
    Yaxis.crossVectors(Zaxis, Xaxis).normalize();
    Zaxis.crossVectors(Xaxis, Yaxis).normalize();
    tmpM.makeBasis(Xaxis, Yaxis, Zaxis);
    tmpQ.setFromRotationMatrix(tmpM);
    g.quaternion.copy(tmpQ);
    ant.update(dt, moving, time);
  }

  function desiredPose(pr, tp) {
    const idx = timeChapterAt(tp);
    const ch = chapters[idx];
    const local = clamp((tp - ch.tpFrom) / Math.max(1e-9, ch.tpTo - ch.tpFrom));
    const te = smootherstep(local);
    const dusk = lerp(ch.dusk[0], ch.dusk[1], smootherstep(local));
    const c = ch.cam;
    if (c.type === 'follow') {
      const off = tmpV.set(
        lerp(c.offFrom[0], c.offTo[0], te),
        lerp(c.offFrom[1], c.offTo[1], te),
        lerp(c.offFrom[2], c.offTo[2], te),
      );
      const tx = antState.wx + antState.tx * c.lead;
      const ty = antState.wy + antState.ty * c.lead;
      const pos = new THREE.Vector3(antState.wx, antState.wy, 0).add(off);
      pos.x += Math.sin(time * 0.45) * 0.0022;
      pos.y += Math.sin(time * 0.33 + 1.1) * 0.0018;
      const target = new THREE.Vector3(tx, ty, 0);
      return {
        pos,
        target,
        fov: c.fov,
        focus: pos.distanceTo(target),
        aperture: c.aperture,
        maxblur: c.maxblur,
        dusk,
      };
    }
    const pos = V3(c.from.pos).lerp(V3(c.to.pos), te);
    const target = V3(c.from.target).lerp(V3(c.to.target), te);
    const fov = lerp(c.from.fov, c.to.fov, te);
    const aperture = lerp(c.apertureFrom ?? c.aperture, c.aperture, te);
    const maxblur = lerp(c.maxblurFrom ?? c.maxblur, c.maxblur, te);
    return { pos, target, fov, focus: pos.distanceTo(target), aperture, maxblur, dusk };
  }

  function applyDpr() {
    renderer.setPixelRatio(dpr);
    renderer.setSize(view.w, view.h, false);
    post.setSize(view.w, view.h, dpr);
    dirty = true;
  }

  function resize() {
    dirty = true;
    view.w = window.innerWidth;
    view.h = window.innerHeight;
    dprCap = quality === 'fine' ? Math.min(window.devicePixelRatio || 1, 1.5) : Math.min(window.devicePixelRatio || 1, 1.0);
    dpr = Math.min(dpr, dprCap);
    if (dpr <= 0) dpr = dprCap;
    renderer.setPixelRatio(dpr);
    renderer.setSize(view.w, view.h, false);
    post.setSize(view.w, view.h, dpr);
    camera.aspect = view.w / view.h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();
  dpr = dprCap;

  // wake the render loop on user input while idle/paused
  controls.addEventListener('change', () => {
    dirty = true;
  });
  const wake = () => {
    dirty = true;
  };
  canvas.addEventListener('pointerdown', wake, { passive: true });
  canvas.addEventListener('pointermove', (e) => {
    if (e.buttons) dirty = true;
  }, { passive: true });
  canvas.addEventListener('wheel', wake, { passive: true });
  canvas.addEventListener('touchstart', wake, { passive: true });

  // ---------------- UI ----------------
  const ui = {
    mode: $('btn-mode'),
    quality: $('btn-quality'),
    hide: $('btn-ui'),
    rail: $('rail'),
    caption: $('caption'),
    capIndex: $('caption-index'),
    capTitle: $('caption-title'),
    capText: $('caption-text'),
    play: $('btn-play'),
    playIcon: $('play-icon'),
    track: $('track'),
    trackFill: $('track-fill'),
    trackHead: $('track-head'),
    trackMarks: $('track-marks'),
    timeNow: $('time-now'),
    timeTotal: $('time-total'),
    hint: $('hint'),
  };
  ui.timeTotal.textContent = formatTime(TOTAL);

  const railButtons = [];
  chapters.forEach((ch, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'rail-item';
    b.innerHTML = `<span class="rail-num">${ch.num}</span><span class="rail-title">${ch.title}</span>`;
    b.addEventListener('click', () => {
      jumpToChapter(i);
      b.blur();
    });
    ui.rail.appendChild(b);
    railButtons.push(b);
    if (i > 0) {
      const mk = document.createElement('span');
      mk.className = 'track-mark';
      mk.style.left = `${ch.tpFrom * 100}%`;
      ui.trackMarks.appendChild(mk);
    }
  });

  let activeChapter = -1;
  let lastCaptionKey = '';
  let lastTimeLabel = '';
  function refreshUI(tp, pr) {
    const idx = timeChapterAt(tp);
    if (idx !== activeChapter) {
      activeChapter = idx;
      railButtons.forEach((b, i) => b.classList.toggle('is-active', i === idx));
    }
    const ev = eventAt(pr);
    const key = `${ev.at.toFixed(5)}|${ev.text}`;
    if (key !== lastCaptionKey) {
      lastCaptionKey = key;
      ui.capIndex.textContent = ev.num;
      ui.capTitle.textContent = ev.title;
      ui.capText.textContent = ev.text;
      ui.capText.classList.remove('swap');
      void ui.capText.offsetWidth;
      ui.capText.classList.add('swap');
    }
    ui.trackFill.style.transform = `scaleX(${tp})`;
    ui.trackHead.style.left = `${tp * 100}%`;
    const label = formatTime(tp * TOTAL);
    if (label !== lastTimeLabel) {
      lastTimeLabel = label;
      ui.timeNow.textContent = label;
    }
    ui.track.setAttribute('aria-valuenow', String(Math.round(tp * 100)));
  }

  function updatePlayUI() {
    const ended = timePos >= 0.9995;
    ui.playIcon.textContent = playing ? 'II' : '▶';
    ui.play.classList.toggle('is-paused', !playing);
    ui.play.setAttribute('aria-label', playing ? '暂停' : ended ? '重播' : '播放');
  }

  function togglePlay() {
    if (!playing && timePos >= 0.9995) timePos = 0;
    playing = !playing;
    updatePlayUI();
  }

  function setTime(tp) {
    timePos = clamp(tp);
    progress = timeToProgress(timePos);
    dirty = true;
    if (timePos < 0.9995 && !playing) updatePlayUI();
  }

  function jumpToChapter(i) {
    const idx = Math.max(0, Math.min(chapters.length - 1, i));
    setTime(chapters[idx].tpFrom + 0.0003);
    playing = true;
    updatePlayUI();
  }

  function currentChapterIndex() {
    return timeChapterAt(timePos);
  }

  function setGuided(v) {
    guided = v;
    dirty = true;
    controls.enabled = !guided;
    if (!guided) {
      controls.target.copy(camCur.target);
      camCur.pos.copy(camera.position);
      controls.update();
      ui.mode.textContent = '回到导览';
      ui.hint.textContent = '拖动旋转 · 滚轮缩放 · 右键平移';
    } else {
      ui.mode.textContent = '自由视角';
      ui.hint.textContent = '导览运镜中 · 点击章节或拖动时间轴';
      camReady = true;
    }
    ui.mode.blur();
  }

  function setQuality(q) {
    quality = q;
    ui.quality.textContent = q === 'fine' ? '画质 · 精细' : '画质 · 流畅';
    ui.quality.blur();
    resize();
    dpr = dprCap;
    applyDpr();
    perfWarm = 2.5;
    perfAcc = 0;
    perfN = 0;
    perfCool = 0;
  }

  ui.play.addEventListener('click', () => {
    togglePlay();
    ui.play.blur();
  });
  ui.mode.addEventListener('click', () => setGuided(!guided));
  ui.quality.addEventListener('click', () => setQuality(quality === 'fine' ? 'fast' : 'fine'));
  ui.hide.addEventListener('click', () => {
    document.body.classList.toggle('ui-hidden');
    ui.hide.blur();
  });

  function trackProgress(e) {
    const r = ui.track.getBoundingClientRect();
    return clamp((e.clientX - r.left) / Math.max(1, r.width));
  }
  ui.track.addEventListener('pointerdown', (e) => {
    scrubbing = true;
    wasPlaying = playing;
    playing = false;
    ui.track.setPointerCapture(e.pointerId);
    setTime(trackProgress(e));
    updatePlayUI();
  });
  ui.track.addEventListener('pointermove', (e) => {
    if (scrubbing) setTime(trackProgress(e));
  });
  const endScrub = () => {
    if (!scrubbing) return;
    scrubbing = false;
    if (wasPlaying) playing = timePos < 0.999;
    updatePlayUI();
  };
  ui.track.addEventListener('pointerup', endScrub);
  ui.track.addEventListener('pointercancel', endScrub);

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Space') {
      e.preventDefault();
      togglePlay();
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      jumpToChapter(currentChapterIndex() + 1);
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      jumpToChapter(currentChapterIndex() - 1);
    } else if (e.key === 'g' || e.key === 'G') {
      setGuided(!guided);
    } else if (e.key === 'h' || e.key === 'H') {
      document.body.classList.toggle('ui-hidden');
    } else if (e.key >= '1' && e.key <= '7') {
      jumpToChapter(Number(e.key) - 1);
    }
  });

  // ---------------- frame loop ----------------
  // Render on demand: when the tour is paused and the camera has settled, the
  // loop goes idle and does no simulation or rendering until something wakes it.
  const settleEps = { pos: 3e-4, target: 3e-4, fov: 0.01, aperture: 0.0012, maxblur: 6e-4, dusk: 6e-4 };
  function poseSettled(d) {
    return (
      camCur.pos.distanceTo(d.pos) < settleEps.pos &&
      camCur.target.distanceTo(d.target) < settleEps.target &&
      Math.abs(camCur.fov - d.fov) < settleEps.fov &&
      Math.abs(camCur.aperture - d.aperture) < settleEps.aperture &&
      Math.abs(camCur.maxblur - d.maxblur) < settleEps.maxblur &&
      Math.abs(camCur.dusk - d.dusk) < settleEps.dusk
    );
  }

  function frame(now) {
    if (hasFatal) return;
    requestAnimationFrame(frame);
    if (idle && !dirty && !playing && !scrubbing) {
      lastT = now;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000 || 0.016));
    lastT = now;
    const running = (playing && !scrubbing) || scrubbing;

    if (running) {
      time += dt;
      if (playing && !scrubbing) {
        timePos += dt / TOTAL;
        if (timePos >= 1) {
          timePos = 1;
          playing = false;
          updatePlayUI();
        }
      }
      progress = timeToProgress(timePos);
    }

    sampleAnt(progress);
    applyAnt(running ? dt : 0, playing && timePos < 0.999);

    const idx = timeChapterAt(timePos);
    const ch = chapters[idx];
    let focus;
    let aperture;
    let maxblur;
    let desiredDusk;
    let settled = false;
    let moved = false;

    if (guided) {
      const d = desiredPose(progress, timePos);
      desiredDusk = d.dusk;
      if (!camReady) {
        camCur.pos.copy(d.pos);
        camCur.target.copy(d.target);
        camCur.fov = d.fov;
        camCur.focus = d.focus;
        camCur.aperture = d.aperture;
        camCur.maxblur = d.maxblur;
        camReady = true;
      } else if (running || !poseSettled(d)) {
        const k = 1 - Math.exp(-dt * (scrubbing ? 11 : 4.2));
        camCur.pos.lerp(d.pos, k);
        camCur.target.lerp(d.target, k);
        camCur.fov = lerp(camCur.fov, d.fov, k);
        camCur.focus = lerp(camCur.focus, d.focus, k);
        camCur.aperture = lerp(camCur.aperture, d.aperture, k);
        camCur.maxblur = lerp(camCur.maxblur, d.maxblur, k);
      }
      if (poseSettled(d)) {
        camCur.pos.copy(d.pos);
        camCur.target.copy(d.target);
        camCur.fov = d.fov;
        camCur.focus = d.focus;
        camCur.aperture = d.aperture;
        camCur.maxblur = d.maxblur;
        settled = true;
      }
      camera.position.copy(camCur.pos);
      camera.lookAt(camCur.target);
      if (Math.abs(camera.fov - camCur.fov) > 1e-4) {
        camera.fov = camCur.fov;
        camera.updateProjectionMatrix();
      }
      controls.target.copy(camCur.target);
      focus = camCur.focus;
      aperture = camCur.aperture;
      maxblur = camCur.maxblur;
    } else {
      desiredDusk = desiredPose(progress, timePos).dusk;
      moved = controls.update();
      camCur.pos.copy(camera.position);
      camCur.target.copy(controls.target);
      focus = camera.position.distanceTo(controls.target);
      aperture = ch.cam.aperture;
      maxblur = ch.cam.maxblur;
    }
    if (!camReady) {
      camCur.dusk = desiredDusk;
    } else if (running || Math.abs(camCur.dusk - desiredDusk) > settleEps.dusk) {
      camCur.dusk = lerp(camCur.dusk, desiredDusk, 1 - Math.exp(-dt * 2.6));
    }
    if (!guided) {
      settled = !moved && Math.abs(camCur.dusk - desiredDusk) < settleEps.dusk;
    }

    const dusk = camCur.dusk;

    // sky & lights
    sky.update(dusk, time, dpr, view.h);
    keyLight.intensity = lerp(1.9, 1.2, dusk);
    keyLight.color.copy(warmCol).lerp(coolCol, smoothstep(0.5, 1.0, dusk));
    frontLight.intensity = lerp(1.28, 0.85, dusk);
    frontLight.color.copy(frontWarm).lerp(frontCool, smoothstep(0.5, 1.0, dusk));
    fillLight.intensity = lerp(0.5, 0.38, dusk);
    hemi.intensity = lerp(0.34, 0.26, dusk);
    renderer.toneMappingExposure = lerp(1.08, 0.98, dusk);
    scene.environmentIntensity = lerp(0.86, 0.62, dusk);

    flora.update(time);
    web.update(time);

    // render
    if (quality === 'fine') {
      post.setDof(focus, aperture, maxblur);
      post.update(time);
      post.composer.render(dt);
    } else {
      renderer.render(scene, camera);
    }

    // UI
    refreshUI(timePos, progress);

    // adaptive resolution (only while animating; ignores the initial shader-compile warm-up)
    if (running) {
      perfWarm -= dt;
      if (perfWarm > 0) {
        perfAcc = 0;
        perfN = 0;
        perfCool = 0;
      } else {
        perfAcc += dt;
        perfN++;
        perfCool -= dt;
        if (perfAcc > 2.0 && perfCool <= 0) {
          const fps = perfN / perfAcc;
          perfAcc = 0;
          perfN = 0;
          if (fps < 26 && dpr > 0.65) {
            dpr = Math.max(0.65, dpr - 0.15);
            applyDpr();
            perfCool = 2.6;
          } else if (fps > 52 && dpr < dprCap) {
            dpr = Math.min(dprCap, dpr + 0.08);
            applyDpr();
            perfCool = 2.6;
          }
        }
      }
    }

    idle = !running && settled && !dirty;
    dirty = false;
  }

  window.__antTomb = {
    setProgress: (pr) => {
      timePos = progressToTime(pr);
      progress = timeToProgress(timePos);
      dirty = true;
      if (timePos < 0.9995 && !playing) updatePlayUI();
    },
    setTime: (tp) => setTime(tp),
    pause: () => {
      playing = false;
      updatePlayUI();
    },
    play: () => {
      playing = true;
      updatePlayUI();
    },
    snap: () => {
      camReady = false;
      camCur.dusk = desiredPose(timeToProgress(timePos), timePos).dusk;
      dirty = true;
    },
    chapters: () =>
      chapters.map((c) => ({
        id: c.id,
        title: c.title,
        from: c.from,
        to: c.to,
        tpFrom: c.tpFrom,
        tpTo: c.tpTo,
        dur: c.dur,
      })),
    setGuided,
    setQuality,
    get state() {
      return { timePos, progress, playing, guided, dpr, quality, idle, total: TOTAL, pathLen: path.total, portrait: engraving.portrait, markers: path.markers };
    },
  };

  // initial pose & exposure, then start
  updatePlayUI();
  refreshUI(0, 0);
  camera.position.copy(camCur.pos);
  camera.lookAt(camCur.target);
  sampleAnt(0);
  applyAnt(0.016, false);
  requestAnimationFrame((t) => {
    lastT = t;
    frame(t);
    document.body.classList.add('is-ready');
  });
}

boot().catch((err) => {
  const el = document.getElementById('fatal');
  if (el) {
    el.hidden = false;
    const msg = document.getElementById('fatal-msg');
    if (msg) msg.textContent = `初始化失败：${err && err.message ? err.message : err}`;
  }
  console.error(err);
});
