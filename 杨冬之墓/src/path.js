import { STONE, TEX_W, TEX_H } from './config.js';

const PX = TEX_W / STONE.width;
const PY = TEX_H / STONE.height;
const W = STONE.width;
const H = STONE.height;

export function buildPath(engraving) {
  const { boxes, inkAt, eyes, medallion } = engraving;
  const nodes = [];
  const markers = {};

  const f = (x, y) => ({ x, y, snap: false });
  const g = (id, u, v) => {
    const b = boxes[id];
    return { x: b.x0 + (b.x1 - b.x0) * u, y: b.y0 + (b.y1 - b.y0) * v, snap: true };
  };
  const add = (node, marker) => {
    if (marker) markers[marker] = nodes.length;
    nodes.push(node);
    return nodes.length - 1;
  };
  const midY = (id) => (boxes[id].y0 + boxes[id].y1) / 2;
  const enter = (id, pad = 0.009) => f(boxes[id].x0 - pad, midY(id));
  const exit = (id, pad = 0.009) => f(boxes[id].x1 + pad, midY(id));
  const glyph = (id, pts, marker) => {
    for (let i = 0; i < pts.length; i++) add(g(id, pts[i][0], pts[i][1]), i === 0 ? marker : undefined);
  };

  // --- 碑脚 -> 「1」 ---
  add(f(0.205, 0.015), 'start');
  add(f(0.198, 0.11));
  add(f(0.206, 0.27));
  add(f(0.212, 0.41));
  glyph('d1', [[0.5, 0.04], [0.5, 0.32], [0.5, 0.64], [0.5, 0.97]], 'd1');
  add(exit('d1'));

  // --- 「9」 ---
  add(enter('d9'));
  glyph(
    'd9',
    [
      [0.14, 0.66], [0.30, 0.84], [0.56, 0.88], [0.72, 0.70], [0.54, 0.50],
      [0.26, 0.52], [0.20, 0.68], [0.44, 0.82], [0.56, 0.68], [0.52, 0.42],
      [0.48, 0.08], [0.50, 0.28], [0.52, 0.52],
    ],
    'd9',
  );
  add(exit('d9'));

  // --- 「7」 ---
  add(enter('d7'));
  glyph('d7', [[0.08, 0.86], [0.5, 0.86], [0.9, 0.86], [0.62, 0.45], [0.38, 0.06]], 'd7');
  add(exit('d7'));

  // --- 第二个「9」 ---
  add(enter('d9b'));
  glyph(
    'd9b',
    [
      [0.14, 0.66], [0.30, 0.84], [0.56, 0.88], [0.72, 0.70], [0.54, 0.50],
      [0.26, 0.52], [0.20, 0.68], [0.44, 0.82], [0.56, 0.68], [0.52, 0.42], [0.48, 0.08],
    ],
    'd9b',
  );
  add(exit('d9b'));

  // --- 「—」 ---
  add(enter('dash'));
  glyph('dash', [[0.04, 0.5], [0.5, 0.5], [0.96, 0.5]], 'dash');
  add(exit('dash'));

  // --- 「2」 ---
  add(enter('d2', 0.008));
  glyph(
    'd2',
    [[0.12, 0.78], [0.42, 0.90], [0.78, 0.84], [0.72, 0.62], [0.45, 0.30], [0.20, 0.08], [0.6, 0.06], [0.86, 0.07]],
    'd2',
  );
  add(exit('d2'));

  // --- 「0」 ---
  add(enter('d0'));
  glyph(
    'd0',
    [[0.16, 0.45], [0.34, 0.78], [0.62, 0.88], [0.82, 0.64], [0.76, 0.32], [0.50, 0.08], [0.24, 0.30], [0.26, 0.60], [0.46, 0.82], [0.62, 0.70]],
    'd0',
  );
  add(exit('d0'));

  // --- 第二个「0」 ---
  add(enter('d0b'));
  glyph(
    'd0b',
    [[0.16, 0.45], [0.34, 0.78], [0.62, 0.88], [0.82, 0.64], [0.76, 0.32], [0.50, 0.08], [0.24, 0.30], [0.26, 0.60], [0.46, 0.82]],
    'd0b',
  );
  add(exit('d0b'));

  // --- 末尾「7」 ---
  add(enter('d7b'));
  glyph('d7b', [[0.08, 0.86], [0.5, 0.86], [0.9, 0.86], [0.62, 0.45], [0.38, 0.06]], 'd7b');

  // --- 转身向上：「墓」 ---
  add(f(W / 2 + 0.02, 0.6));
  add(f(W / 2, boxes.mu.y0 - 0.03));
  glyph(
    'mu',
    [
      [0.5, 0.03], [0.3, 0.08], [0.7, 0.08], [0.5, 0.08], [0.5, 0.24], [0.25, 0.28],
      [0.75, 0.28], [0.5, 0.36], [0.5, 0.48], [0.28, 0.48], [0.28, 0.63], [0.72, 0.63],
      [0.72, 0.48], [0.28, 0.48], [0.5, 0.58], [0.5, 0.74], [0.25, 0.84], [0.75, 0.84],
      [0.32, 0.84], [0.32, 0.96], [0.68, 0.96], [0.68, 0.84], [0.5, 0.92],
    ],
    'mu',
  );

  // --- 「之」 ---
  add(f(W / 2, boxes.mu.y1 + 0.005));
  glyph('zhi', [[0.78, 0.09], [0.52, 0.10], [0.24, 0.22], [0.30, 0.40], [0.62, 0.50], [0.72, 0.62], [0.46, 0.72], [0.32, 0.82], [0.5, 0.93]], 'zhi');

  // --- 「冬」 ---
  add(f(W / 2, boxes.zhi.y1 + 0.005));
  glyph('dong', [[0.32, 0.07], [0.44, 0.14], [0.64, 0.08], [0.58, 0.22], [0.38, 0.36], [0.30, 0.50], [0.50, 0.58], [0.68, 0.66], [0.42, 0.78], [0.34, 0.90], [0.58, 0.94], [0.72, 0.82]], 'dong');

  // --- 「杨」 ---
  add(f(W / 2, boxes.dong.y1 + 0.005));
  glyph(
    'yang',
    [
      [0.36, 0.06], [0.30, 0.10], [0.30, 0.46], [0.14, 0.58], [0.30, 0.52], [0.44, 0.58], [0.30, 0.40],
      [0.30, 0.88], [0.52, 0.60], [0.58, 0.46], [0.68, 0.10], [0.84, 0.30], [0.66, 0.42], [0.86, 0.56],
      [0.66, 0.64], [0.68, 0.84], [0.88, 0.88], [0.86, 0.62], [0.72, 0.58], [0.72, 0.94],
    ],
    'yang',
  );

  // --- 圆池 ---
  const { fx: mfx, fy: mfy, r: mr } = medallion;
  add(f(W / 2, boxes.yang.y1 + 0.03));
  add(f(mfx, mfy - mr - 0.012));
  add(f(mfx, mfy - mr + 0.006), 'pool');
  add(f(mfx + 0.012, mfy - 0.055));
  const eyeR = 0.0095;
  const loopEye = (ex, ey, dir) => {
    const pts = [];
    for (let i = 0; i < 7; i++) {
      const a = dir * (i / 7) * Math.PI * 2 + 0.4;
      pts.push(f(ex + Math.cos(a) * eyeR, ey + Math.sin(a) * eyeR * 0.7));
    }
    return pts;
  };
  const eL = eyes[0];
  const eR = eyes[1];
  // first eye (right), then left, mirroring a small loop on each
  loopEye(eR.fx, eR.fy, 1).forEach((p) => add(p));
  add(f(mfx + 0.008, mfy + 0.012));
  add(f(mfx, mfy + 0.022));
  add(f(mfx - 0.008, mfy + 0.012));
  loopEye(eL.fx, eL.fy, -1).forEach((p) => add(p));
  add(f(mfx - 0.01, mfy + 0.04));
  add(f(mfx, mfy + 0.07));
  const eyesIndex = markers.pool + 5;
  markers.eyes = eyesIndex;
  add(f(mfx, mfy + mr - 0.004), 'poolOut');
  add(f(W / 2, H - 0.01), 'top');

  // --- sampling ---
  const heightAt = engraving.heightAt;
  const step = 0.0009;
  const rawX = [];
  const rawY = [];
  const nodeSample = new Array(nodes.length).fill(0);

  function snap(x, y) {
    if (inkAt(x, y) > 0.35) return [x, y];
    const dirs = 16;
    for (let r = 1; r <= 26; r += 1) {
      let best = null;
      let bestD = 1e9;
      for (let k = 0; k < dirs; k++) {
        const a = (k / dirs) * Math.PI * 2 + r * 0.37;
        const px = x + (Math.cos(a) * r) / PX;
        const py = y + (Math.sin(a) * r) / PY;
        if (px < 0 || px > W || py < 0 || py > H) continue;
        if (inkAt(px, py) > 0.55) {
          const d = (px - x) * (px - x) + (py - y) * (py - y);
          if (d < bestD) {
            bestD = d;
            best = [px, py];
          }
        }
      }
      if (best) return best;
    }
    return [x, y];
  }

  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i];
    const b = nodes[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const n = Math.max(1, Math.ceil(len / step));
    const doSnap = a.snap && b.snap;
    nodeSample[i] = rawX.length;
    for (let k = 0; k < n; k++) {
      const t = k / n;
      let x = a.x + dx * t;
      let y = a.y + dy * t;
      if (doSnap) {
        const p = snap(x, y);
        x = p[0];
        y = p[1];
      }
      rawX.push(x);
      rawY.push(y);
    }
  }
  nodeSample[nodes.length - 1] = rawX.length;
  rawX.push(nodes[nodes.length - 1].x);
  rawY.push(nodes[nodes.length - 1].y);

  // smooth
  const nS = rawX.length;
  const sx = new Float32Array(nS);
  const sy = new Float32Array(nS);
  const wk = [1, 2, 3, 4, 3, 2, 1];
  for (let i = 0; i < nS; i++) {
    let ax = 0;
    let ay = 0;
    let wsum = 0;
    for (let k = -3; k <= 3; k++) {
      const j = Math.min(nS - 1, Math.max(0, i + k));
      ax += rawX[j] * wk[k + 3];
      ay += rawY[j] * wk[k + 3];
      wsum += wk[k + 3];
    }
    sx[i] = ax / wsum;
    sy[i] = ay / wsum;
  }

  const dists = new Float64Array(nS);
  for (let i = 1; i < nS; i++) {
    dists[i] = dists[i - 1] + Math.hypot(sx[i] - sx[i - 1], sy[i] - sy[i - 1]);
  }
  const total = dists[nS - 1];

  const markerDist = {};
  for (const key of Object.keys(markers)) {
    markerDist[key] = dists[Math.min(nodeSample[markers[key]], nS - 1)];
  }

  function sampleIndexAt(dist) {
    const d = Math.min(total, Math.max(0, dist));
    let lo = 0;
    let hi = nS - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (dists[mid] <= d) lo = mid;
      else hi = mid;
    }
    const span = dists[hi] - dists[lo] || 1;
    return { i: lo, t: (d - dists[lo]) / span };
  }

  function at(dist) {
    const { i, t } = sampleIndexAt(dist);
    const j = Math.min(nS - 1, i + 1);
    const fx = sx[i] + (sx[j] - sx[i]) * t;
    const fy = sy[i] + (sy[j] - sy[i]) * t;
    const i0 = Math.max(0, i - 3);
    const i1 = Math.min(nS - 1, i + 4);
    let tx = sx[i1] - sx[i0];
    let ty = sy[i1] - sy[i0];
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    const hs = heightAt(fx, fy);
    return { fx, fy, tx, ty, h: hs.h, ink: hs.ink };
  }

  return { total, markers: markerDist, at, samples: { x: sx, y: sy, d: dists } };
}
