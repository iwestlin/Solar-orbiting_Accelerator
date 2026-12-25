import * as THREE from 'three';
import { STONE, TEX_W, TEX_H, DEPTH, LAYOUT, PORTRAIT } from './config.js';
import { mulberry32, clamp, hash2, smoothstep } from './util.js';

const PX = TEX_W / STONE.width;
const PY = TEX_H / STONE.height;
const CW = Math.round(TEX_W * 0.6);
const CH = Math.round(TEX_H * 0.6);
const CS = TEX_W / CW;

const INK_DEPTH = 0.86;
const POOL_DEPTH = 0.14;


function blurU8(src, w, h) {
  const n = w * h;
  const tmp = new Uint8Array(n);
  const out = new Uint8Array(n);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const xm = x > 0 ? x - 1 : x;
      const xp = x < w - 1 ? x + 1 : x;
      tmp[row + x] = (src[row + xm] + 2 * src[row + x] + src[row + xp] + 2) >> 2;
    }
  }
  for (let y = 0; y < h; y++) {
    const ym = (y > 0 ? y - 1 : y) * w;
    const yp = (y < h - 1 ? y + 1 : y) * w;
    const row = y * w;
    for (let x = 0; x < w; x++) {
      out[row + x] = (tmp[ym + x] + 2 * tmp[row + x] + tmp[yp + x] + 2) >> 2;
    }
  }
  return out;
}

const noiseTab = new Float32Array(256 * 256);
for (let y = 0; y < 256; y++) {
  for (let x = 0; x < 256; x++) {
    noiseTab[(y << 8) | x] = hash2(x * 3 + 11, y * 5 + 7);
  }
}

function smoothNoise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const tx = x - xi;
  const ty = y - yi;
  const u = tx * tx * (3 - 2 * tx);
  const v = ty * ty * (3 - 2 * ty);
  const x0 = xi & 255;
  const x1 = (xi + 1) & 255;
  const y0 = (yi & 255) << 8;
  const y1 = ((yi + 1) & 255) << 8;
  const a = noiseTab[y0 | x0];
  const b = noiseTab[y0 | x1];
  const c = noiseTab[y1 | x0];
  const d = noiseTab[y1 | x1];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

async function loadTombFont() {
  const url = new URL('fonts/tomb-serif.otf', document.baseURI).href;
  const face = new FontFace('TombSerif', `url(${url})`);
  await face.load();
  document.fonts.add(face);
}

function toMetersBox(px) {
  return {
    x0: px.x0 / PX,
    x1: px.x1 / PX,
    y0: STONE.height - px.y1 / PY,
    y1: STONE.height - px.y0 / PY,
  };
}

function drawGlyph(ctx, ch, cxPx, cyPx, fontPx) {
  ctx.font = `${fontPx}px TombSerif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#fff';
  const m = ctx.measureText(ch);
  const asc = m.actualBoundingBoxAscent;
  const desc = m.actualBoundingBoxDescent;
  const baseline = cyPx + (asc - desc) / 2;
  ctx.fillText(ch, cxPx, baseline);
  return {
    advance: m.width,
    box: toMetersBox({
      x0: cxPx - m.actualBoundingBoxLeft,
      x1: cxPx + m.actualBoundingBoxRight,
      y0: baseline - asc,
      y1: baseline + desc,
    }),
  };
}

function drawAbstractMedallion(mctx, pctx) {
  const { fx, fy, r } = LAYOUT.medallion;
  const mx = fx * PX;
  const my = (STONE.height - fy) * PY;
  const R = r * PX;
  const rng = mulberry32(9091);

  // the round pool: a shallow, smooth circular recess
  pctx.fillStyle = '#fff';
  pctx.beginPath();
  pctx.arc(mx, my, R, 0, Math.PI * 2);
  pctx.fill();

  // rim grooves
  mctx.save();
  mctx.strokeStyle = '#fff';
  mctx.lineWidth = Math.max(4, PX * 0.0017);
  mctx.beginPath();
  mctx.arc(mx, my, R - 4, 0, Math.PI * 2);
  mctx.stroke();
  mctx.lineWidth = Math.max(2, PX * 0.0006);
  mctx.beginPath();
  mctx.arc(mx, my, R - 15, 0, Math.PI * 2);
  mctx.stroke();
  mctx.restore();

  const rr = R - 28;
  mctx.save();
  mctx.beginPath();
  mctx.arc(mx, my, rr, 0, Math.PI * 2);
  mctx.clip();
  mctx.lineCap = 'round';
  mctx.lineJoin = 'round';
  const stroke = (al, lw) => {
    mctx.strokeStyle = `rgba(255,255,255,${al})`;
    mctx.lineWidth = lw;
  };

  // 1. moiré fans: dense concentric arcs in four quadrants
  for (let q = 0; q < 4; q++) {
    mctx.save();
    mctx.beginPath();
    mctx.moveTo(mx, my);
    mctx.arc(mx, my, rr, (q * Math.PI) / 2, ((q + 1) * Math.PI) / 2);
    mctx.closePath();
    mctx.clip();
    stroke(0.28, 1.25);
    for (let j = 0; j < 30; j++) {
      const rad = rr * (0.12 + j * 0.031);
      mctx.beginPath();
      mctx.arc(mx, my, rad, 0, Math.PI * 2);
      mctx.stroke();
    }
    mctx.restore();
  }

  // 2. concentric broken arcs
  for (let k = 0; k < 4; k++) {
    const rad = rr * (0.24 + k * 0.19);
    stroke(0.5, 1.7);
    const segs = 5 + k * 3;
    for (let s = 0; s < segs; s++) {
      const a0 = (s / segs) * Math.PI * 2 + k * 0.41;
      mctx.beginPath();
      mctx.arc(mx, my, rad, a0, a0 + ((Math.PI * 2) / segs) * (0.42 + 0.22 * rng()));
      mctx.stroke();
    }
  }

  // 3. guilloché rosettes (interlaced multi-lobed curves)
  const rosettes = [
    { n: 7, amp: 0.12, off: 0.46, lw: 2.4, al: 0.85, ph: 0.2 },
    { n: 7, amp: 0.12, off: 0.46, lw: 2.4, al: 0.85, ph: Math.PI / 7 + 0.2 },
    { n: 11, amp: 0.075, off: 0.66, lw: 1.9, al: 0.75, ph: 1.1 },
    { n: 11, amp: 0.075, off: 0.66, lw: 1.9, al: 0.75, ph: 1.1 + Math.PI / 11 },
    { n: 17, amp: 0.045, off: 0.78, lw: 1.5, al: 0.62, ph: 2.3 },
    { n: 5, amp: 0.17, off: 0.38, lw: 1.6, al: 0.55, ph: 0.9 },
  ];
  for (const ro of rosettes) {
    stroke(ro.al, ro.lw);
    mctx.beginPath();
    const steps = 640;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI * 2;
      const rad = rr * (ro.off + ro.amp * Math.sin(ro.n * t + ro.ph));
      const x = mx + Math.cos(t) * rad;
      const y = my + Math.sin(t) * rad;
      if (i === 0) mctx.moveTo(x, y);
      else mctx.lineTo(x, y);
    }
    mctx.closePath();
    mctx.stroke();
  }

  // 4. graduated rim: fine ticks and dots
  const ticks = 108;
  for (let i = 0; i < ticks; i++) {
    const a = (i / ticks) * Math.PI * 2 + 0.01;
    const long = i % 9 === 0;
    const r0 = rr * (long ? 0.82 : 0.875);
    const r1 = rr * 0.955;
    stroke(long ? 0.85 : 0.5, long ? 2.2 : 1.2);
    mctx.beginPath();
    mctx.moveTo(mx + Math.cos(a) * r0, my + Math.sin(a) * r0);
    mctx.lineTo(mx + Math.cos(a) * r1, my + Math.sin(a) * r1);
    mctx.stroke();
  }
  mctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < ticks; i++) {
    const a = ((i + 0.5) / ticks) * Math.PI * 2;
    const rad = rr * 0.915;
    mctx.beginPath();
    mctx.arc(mx + Math.cos(a) * rad, my + Math.sin(a) * rad, 1.5, 0, Math.PI * 2);
    mctx.fill();
  }

  // 5. radial spokes between the middle rings
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    stroke(0.35, 1.2);
    mctx.beginPath();
    mctx.moveTo(mx + Math.cos(a) * rr * 0.55, my + Math.sin(a) * rr * 0.55);
    mctx.lineTo(mx + Math.cos(a) * rr * 0.72, my + Math.sin(a) * rr * 0.72);
    mctx.stroke();
  }

  // 6. phyllotaxis dots in the core
  const golden = Math.PI * (3 - Math.sqrt(5));
  const dots = 260;
  for (let i = 0; i < dots; i++) {
    const t = i / dots;
    const rad = rr * (0.06 + 0.66 * Math.sqrt(t));
    const a = i * golden + 0.6;
    const x = mx + Math.cos(a) * rad;
    const y = my + Math.sin(a) * rad;
    const dr = (1.0 + 2.0 * t) * (0.7 + 0.5 * rng());
    mctx.fillStyle = `rgba(255,255,255,${0.55 + 0.4 * rng()})`;
    mctx.beginPath();
    mctx.arc(x, y, dr, 0, Math.PI * 2);
    mctx.fill();
  }

  // 7. central ring cluster
  stroke(0.8, 2);
  mctx.beginPath();
  mctx.arc(mx, my, rr * 0.09, 0, Math.PI * 2);
  mctx.stroke();
  mctx.fillStyle = 'rgba(255,255,255,0.9)';
  mctx.beginPath();
  mctx.arc(mx, my, rr * 0.028, 0, Math.PI * 2);
  mctx.fill();

  // 8. two almond-shaped lens targets: the two foci the ant lingers on
  const k = (R - 26) / 360;
  const lensPx = [
    [mx - 54 * k, my - 27 * k],
    [mx + 54 * k, my - 27 * k],
  ];
  const lens = (lx, ly, lw, lh, tilt) => {
    mctx.save();
    mctx.translate(lx, ly);
    mctx.rotate(tilt);
    for (let j = 0; j < 3; j++) {
      const s = 1 - j * 0.24;
      stroke(0.92 - j * 0.18, 2.9 - j * 0.5);
      mctx.beginPath();
      mctx.moveTo(-lw * s, 0);
      mctx.quadraticCurveTo(0, -lh * s * 1.45, lw * s, 0);
      mctx.quadraticCurveTo(0, lh * s * 1.45, -lw * s, 0);
      mctx.closePath();
      mctx.stroke();
    }
    stroke(0.85, 2.2);
    mctx.beginPath();
    mctx.ellipse(0, 0, lw * 0.15, lh * 0.44, 0, 0, Math.PI * 2);
    mctx.stroke();
    mctx.fillStyle = 'rgba(255,255,255,0.92)';
    mctx.beginPath();
    mctx.ellipse(0, 0, lw * 0.055, lh * 0.17, 0, 0, Math.PI * 2);
    mctx.fill();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      stroke(0.58, 1.4);
      mctx.beginPath();
      mctx.moveTo(c * lw * 1.26, s * lh * 1.26);
      mctx.lineTo(c * lw * 1.56, s * lh * 1.62);
      mctx.stroke();
    }
    mctx.restore();
  };
  lens(lensPx[0][0], lensPx[0][1], 52, 23, -0.08);
  lens(lensPx[1][0], lensPx[1][1], 52, 23, 0.08);

  mctx.restore();
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`image load failed: ${src}`));
    img.src = src;
  });
}

function boxBlurF(src, W, H, r) {
  const tmp = new Float32Array(W * H);
  const out = new Float32Array(W * H);
  const win = r * 2 + 1;
  for (let y = 0; y < H; y++) {
    const row = y * W;
    let sum = 0;
    for (let x = -r; x <= r; x++) sum += src[row + clamp(x, 0, W - 1)];
    for (let x = 0; x < W; x++) {
      tmp[row + x] = sum / win;
      sum += src[row + clamp(x + r + 1, 0, W - 1)] - src[row + clamp(x - r, 0, W - 1)];
    }
  }
  for (let x = 0; x < W; x++) {
    let sum = 0;
    for (let y = -r; y <= r; y++) sum += tmp[clamp(y, 0, H - 1) * W + x];
    for (let y = 0; y < H; y++) {
      out[y * W + x] = sum / win;
      sum += tmp[clamp(y + r + 1, 0, H - 1) * W + x] - tmp[clamp(y - r, 0, H - 1) * W + x];
    }
  }
  return out;
}

// Estimate the studio/plain backdrop of the photo from its top edge and upper sides,
// flood-fill it, and return a feathered 0..1 mask (null when nothing sensible found).
function computeBackdrop(data, S) {
  const cfg = PORTRAIT.bg;
  if (!cfg || !cfg.enabled) return null;
  const N = S * S;
  const rs = [];
  const gs = [];
  const bs = [];
  const topRows = Math.max(2, Math.round(S * 0.02));
  for (let y = 0; y < topRows; y++) {
    for (let x = 0; x < S; x++) {
      const o = (y * S + x) * 4;
      rs.push(data[o]);
      gs.push(data[o + 1]);
      bs.push(data[o + 2]);
    }
  }
  const sideRows = Math.round(S * 0.34);
  for (let y = 0; y < sideRows; y++) {
    for (const x of [0, 1, S - 2, S - 1]) {
      const o = (y * S + x) * 4;
      rs.push(data[o]);
      gs.push(data[o + 1]);
      bs.push(data[o + 2]);
    }
  }
  const median = (a) => {
    a.sort((p, q) => p - q);
    return a[a.length >> 1];
  };
  const R = median(rs) / 255;
  const G = median(gs) / 255;
  const B = median(bs) / 255;
  const d2 = (o) => {
    const dr = data[o] / 255 - R;
    const dg = data[o + 1] / 255 - G;
    const db = data[o + 2] / 255 - B;
    return dr * dr + dg * dg + db * db;
  };
  const tol2 = cfg.tol * cfg.tol;
  const seedTol2 = (cfg.tol * 1.6) ** 2;
  const mask = new Uint8Array(N);
  const stack = [];
  const seed = (i) => {
    if (!mask[i] && d2(i * 4) < seedTol2) {
      mask[i] = 1;
      stack.push(i);
    }
  };
  for (let x = 0; x < S; x++) {
    seed(x);
    seed((S - 1) * S + x);
  }
  for (let y = 0; y < S; y++) {
    seed(y * S);
    seed(y * S + S - 1);
  }
  let count = 0;
  while (stack.length) {
    const i = stack.pop();
    count++;
    const x = i % S;
    const y = (i / S) | 0;
    if (x > 0) seedNear(i - 1);
    if (x < S - 1) seedNear(i + 1);
    if (y > 0) seedNear(i - S);
    if (y < S - 1) seedNear(i + S);
  }
  function seedNear(j) {
    if (!mask[j] && d2(j * 4) < tol2) {
      mask[j] = 1;
      stack.push(j);
    }
  }
  const frac = count / N;
  if (frac < 0.02 || frac > 0.82) return null;
  // grow the mask a little to swallow the anti-aliased cutout rim
  const dil = Math.max(0, Math.round(cfg.dilate ?? 2));
  for (let it = 0; it < dil; it++) {
    const copy = mask.slice();
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const i = y * S + x;
        if (copy[i]) continue;
        if ((x > 0 && copy[i - 1]) || (x < S - 1 && copy[i + 1]) || (y > 0 && copy[i - S]) || (y < S - 1 && copy[i + S])) mask[i] = 1;
      }
    }
  }
  const f = new Float32Array(N);
  for (let i = 0; i < N; i++) f[i] = mask[i];
  const r = Math.max(1, Math.round(cfg.feather ?? 3));
  return boxBlurF(boxBlurF(f, S, S, r), S, S, r);
}

async function loadPortrait() {
  for (const src of PORTRAIT.sources) {
    try {
      const url = new URL(src, document.baseURI).href;
      const img = await loadImage(url);
      const S = 900;
      const c = makeCanvas(S, S);
      const x = c.getContext('2d', { willReadFrequently: true });
      x.fillStyle = '#000';
      x.fillRect(0, 0, S, S);
      let sx = 0;
      let sy = 0;
      let sw = img.naturalWidth || img.width;
      let sh = img.naturalHeight || img.height;
      if (PORTRAIT.crop && PORTRAIT.crop.length === 4) {
        const [rx, ry, rw, rh] = PORTRAIT.crop;
        sx = rx * sw;
        sy = ry * sh;
        const w2 = rw * sw;
        const h2 = rh * sh;
        sw = w2;
        sh = h2;
      } else {
        const side = Math.min(sw, sh);
        sx = (sw - side) / 2;
        sy = (sh - side) / 2;
        sw = side;
        sh = side;
      }
      x.imageSmoothingQuality = 'high';
      x.drawImage(img, sx, sy, sw, sh, 0, 0, S, S);
      const bg = computeBackdrop(x.getImageData(0, 0, S, S).data, S);
      return { canvas: c, S, eyes: PORTRAIT.eyes, bg };
    } catch (e) {
      // no portrait file yet — fall through to the abstract etching
    }
  }
  return null;
}

function drawPhotoMedallion(mctx, pctx, portrait) {
  const { fx, fy, r } = LAYOUT.medallion;
  const mx = fx * PX;
  const my = (STONE.height - fy) * PY;
  const R = r * PX;
  const rng = mulberry32(31415);

  // the round pool: a shallow, smooth circular recess
  pctx.fillStyle = '#fff';
  pctx.beginPath();
  pctx.arc(mx, my, R, 0, Math.PI * 2);
  pctx.fill();

  // rim grooves
  mctx.save();
  mctx.strokeStyle = '#fff';
  mctx.lineWidth = Math.max(4, PX * 0.0017);
  mctx.beginPath();
  mctx.arc(mx, my, R - 4, 0, Math.PI * 2);
  mctx.stroke();
  mctx.lineWidth = Math.max(2, PX * 0.0006);
  mctx.beginPath();
  mctx.arc(mx, my, R - 15, 0, Math.PI * 2);
  mctx.stroke();
  mctx.restore();

  const rr = R - 26;
  const S = portrait.S;
  const td = portrait.canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, S, S).data;
  const bgMask = portrait.bg;
  const bgStrength = (PORTRAIT.bg && PORTRAIT.bg.strength) ?? 1;

  mctx.save();
  mctx.beginPath();
  mctx.arc(mx, my, rr, 0, Math.PI * 2);
  mctx.clip();

  // laser-etch halftone: bright pixels become larger pale pits, dark pixels stay black granite
  const g = Math.max(2.2, rr * 0.0072);
  const dy = g * 0.866;
  const rows = Math.ceil(rr / dy) + 1;
  const cols = Math.ceil(rr / g) + 1;
  const dots = [];
  for (let row = -rows; row <= rows; row++) {
    for (let col = -cols; col <= cols; col++) {
      const px = (col + (row & 1 ? 0.5 : 0)) * g + (rng() - 0.5) * g * 0.42;
      const py = row * dy + (rng() - 0.5) * dy * 0.42;
      const d = Math.hypot(px, py);
      if (d > rr - 1.5) continue;
      const tx = Math.round((px / rr) * 0.5 * (S - 1) + (S - 1) * 0.5);
      const ty = Math.round((py / rr) * 0.5 * (S - 1) + (S - 1) * 0.5);
      if (tx < 0 || tx >= S || ty < 0 || ty >= S) continue;
      const o = (ty * S + tx) * 4;
      let L = (td[o] * 0.299 + td[o + 1] * 0.587 + td[o + 2] * 0.114) / 255;
      if (bgMask) L *= 1 - bgMask[ty * S + tx] * bgStrength;
      L = (L - PORTRAIT.blackCut) / (1 - PORTRAIT.blackCut);
      L = clamp(L) ** PORTRAIT.gamma * PORTRAIT.gain;
      const rim = 1 - smoothstep(rr * 0.82, rr * 0.995, d);
      L = clamp(L * rim);
      if (L < 0.012) continue;
      dots.push(mx + px, my + py, g * 0.62 * Math.sqrt(L));
    }
  }
  mctx.fillStyle = 'rgba(255,255,255,0.8)';
  mctx.beginPath();
  for (let i = 0; i < dots.length; i += 3) {
    const x = dots[i];
    const y = dots[i + 1];
    const rad = dots[i + 2];
    mctx.moveTo(x + rad, y);
    mctx.arc(x, y, rad, 0, Math.PI * 2);
  }
  mctx.fill();
  mctx.restore();
}

function drawAll(mctx, pctx, portrait) {
  mctx.fillStyle = '#000';
  mctx.fillRect(0, 0, TEX_W, TEX_H);
  pctx.fillStyle = '#000';
  pctx.fillRect(0, 0, TEX_W, TEX_H);

  if (portrait) drawPhotoMedallion(mctx, pctx, portrait);
  else drawAbstractMedallion(mctx, pctx);

  const boxes = {};

  const { fx: nfx, fontSize: nfs, spacing, topCy, chars: nchars, ids: nids } = LAYOUT.name;
  const nFontPx = nfs * PX;
  for (let i = 0; i < nchars.length; i++) {
    const cy = topCy - i * spacing;
    const cxPx = nfx * PX;
    const cyPx = (STONE.height - cy) * PY;
    const r = drawGlyph(mctx, nchars[i], cxPx, cyPx, nFontPx);
    boxes[nids[i]] = r.box;
  }

  const { fy: dfy, fontSize: dfs, tracking, chars: dchars, ids: dids } = LAYOUT.dates;
  const dFontPx = dfs * PX;
  mctx.font = `${dFontPx}px TombSerif`;
  const adv = dchars.map((ch) => mctx.measureText(ch).width);
  const trPx = tracking * PX;
  const total = adv.reduce((a, b) => a + b, 0) + trPx * (dchars.length - 1);
  let acc = nfx * PX - total / 2;
  const cy = (STONE.height - dfy) * PY;
  for (let i = 0; i < dchars.length; i++) {
    const cxPx = acc + adv[i] / 2;
    // use advance-based box so the ant path can traverse the full em cell
    const r = drawGlyph(mctx, dchars[i], cxPx, cy, dFontPx);
    const measuredW = r.box.x1 - r.box.x0;
    const pad = (adv[i] - measuredW * PX) / 2 / PX;
    boxes[dids[i]] = {
      x0: r.box.x0 - pad * 0.5,
      x1: r.box.x1 + pad * 0.5,
      y0: r.box.y0,
      y1: r.box.y1,
    };
    acc += adv[i] + trPx;
  }

  return boxes;
}

export async function buildEngraving(renderer) {
  await loadTombFont();
  const mask = makeCanvas(TEX_W, TEX_H);
  const pool = makeCanvas(TEX_W, TEX_H);
  const mctx = mask.getContext('2d', { willReadFrequently: true });
  const pctx = pool.getContext('2d', { willReadFrequently: true });

  const portrait = await loadPortrait();
  const boxes = drawAll(mctx, pctx, portrait);

  const inkData = mctx.getImageData(0, 0, TEX_W, TEX_H).data;
  const poolData = pctx.getImageData(0, 0, TEX_W, TEX_H).data;
  const N = TEX_W * TEX_H;
  const inkRaw = new Uint8Array(N);
  const poolA = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    inkRaw[i] = inkData[i * 4];
    poolA[i] = poolData[i * 4];
  }
  const inkU8 = inkRaw;
  let soft = blurU8(inkRaw, TEX_W, TEX_H);
  soft = blurU8(soft, TEX_W, TEX_H);
  soft = blurU8(soft, TEX_W, TEX_H);
  const hArr = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const ink = soft[i] / 255;
    const pl = poolA[i] / 255;
    hArr[i] = 1 - ink * INK_DEPTH - pl * (1 - ink) * POOL_DEPTH;
  }

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // normal map
  const nCanvas = makeCanvas(TEX_W, TEX_H);
  const nCtx = nCanvas.getContext('2d');
  const nImg = nCtx.createImageData(TEX_W, TEX_H);
  const nd = nImg.data;
  const slope = DEPTH * PX;
  for (let y = 0; y < TEX_H; y++) {
    const yu = y > 0 ? y - 1 : y;
    const yd = y < TEX_H - 1 ? y + 1 : y;
    for (let x = 0; x < TEX_W; x++) {
      const xl = x > 0 ? x - 1 : x;
      const xr = x < TEX_W - 1 ? x + 1 : x;
      const hl = hArr[y * TEX_W + xl];
      const hr = hArr[y * TEX_W + xr];
      const hu = hArr[yu * TEX_W + x];
      const hd = hArr[yd * TEX_W + x];
      const dx = ((hl - hr) * 0.5 * slope) * 1.15;
      const dy = ((hd - hu) * 0.5 * slope) * 1.15;
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const o = (y * TEX_W + x) * 4;
      nd[o] = Math.round((dx * inv * 0.5 + 0.5) * 255);
      nd[o + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
      nd[o + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      nd[o + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  // half-res color, roughness and displacement
  const mSmall = makeCanvas(CW, CH);
  const sctx = mSmall.getContext('2d', { willReadFrequently: true });
  sctx.imageSmoothingQuality = 'high';
  sctx.filter = 'blur(1.2px)';
  sctx.drawImage(mask, 0, 0, CW, CH);
  sctx.filter = 'none';
  const inkS = sctx.getImageData(0, 0, CW, CH).data;
  const pSmall = makeCanvas(CW, CH);
  const psc = pSmall.getContext('2d', { willReadFrequently: true });
  psc.imageSmoothingQuality = 'high';
  psc.drawImage(pool, 0, 0, CW, CH);
  const poolS = psc.getImageData(0, 0, CW, CH).data;

  const cCanvas = makeCanvas(CW, CH);
  const cCtx = cCanvas.getContext('2d');
  const cImg = cCtx.createImageData(CW, CH);
  const cd = cImg.data;
  const rCanvas = makeCanvas(CW, CH);
  const rCtx = rCanvas.getContext('2d');
  const rImg = rCtx.createImageData(CW, CH);
  const rd = rImg.data;
  const dCanvas = makeCanvas(CW, CH);
  const dCtx = dCanvas.getContext('2d');
  const dImg = dCtx.createImageData(CW, CH);
  const dd = dImg.data;

  for (let y = 0; y < CH; y++) {
    for (let x = 0; x < CW; x++) {
      const si = y * CW + x;
      const ink = inkS[si * 4] / 255;
      const pl = poolS[si * 4] / 255;
      const poolOnly = pl * (1 - ink);
      const h = 1 - ink * INK_DEPTH - poolOnly * POOL_DEPTH;

      const HX = x * CS;
      const HY = y * CS;
      const n1 = hash2(HX * 2.3 + 11, HY * 2.3 + 7);
      const n2 = hash2(HX * 0.7 + 3, HY * 0.7 + 5);
      const n3 = smoothNoise(x * 0.03, y * 0.03);
      const n4 = smoothNoise(x * 0.0065 + 91, y * 0.0065 + 17);
      const fleck = hash2(HX * 0.9 + 91, HY * 0.9 + 17) > 0.9985;
      const pit = hash2(HX * 1.31 + 41, HY * 1.31 + 23) < 0.09;

      // surface: polished black granite
      let sr = 5 + 5 * n1 + 5 * n3 + 5 * n4 + (fleck ? 24 : 0);
      let sg = 6 + 5 * n1 + 5 * n3 + 5 * n4 + (fleck ? 24 : 0);
      let sb = 8 + 6 * n1 + 5 * n3 + 6 * n4 + (fleck ? 28 : 0);

      // pool: smooth, very dark
      const pr = 10 + 3 * n1 + 3 * n4;
      const pg = 11 + 3 * n1 + 3 * n4;
      const pb = 14 + 4 * n1 + 4 * n4;

      // ink: pale, rough, pitted
      const grain = 0.86 + 0.22 * n2;
      const ir = (186 + 34 * n1) * grain - (pit ? 28 : 0);
      const ig = (184 + 33 * n1) * grain - (pit ? 28 : 0);
      const ib = (176 + 32 * n1) * grain - (pit ? 28 : 0);

      let cr = sr + (pr - sr) * poolOnly;
      let cg = sg + (pg - sg) * poolOnly;
      let cb = sb + (pb - sb) * poolOnly;
      cr = cr + (ir - cr) * ink;
      cg = cg + (ig - cg) * ink;
      cb = cb + (ib - cb) * ink;

      const o = si * 4;
      cd[o] = clamp(cr, 0, 255);
      cd[o + 1] = clamp(cg, 0, 255);
      cd[o + 2] = clamp(cb, 0, 255);
      cd[o + 3] = 255;

      const surfR = 0.075 + 0.04 * n1 + 0.05 * n3 + (fleck ? 0.14 : 0);
      const poolR = 0.14 + 0.04 * n1;
      const inkR = 0.82 + 0.15 * n1;
      let rr2 = surfR + (poolR - surfR) * poolOnly;
      rr2 = rr2 + (inkR - rr2) * ink;
      const rb = clamp(rr2 * 255, 8, 255);
      rd[o] = rb;
      rd[o + 1] = rb;
      rd[o + 2] = rb;
      rd[o + 3] = 255;

      const hb = Math.round(clamp(h, 0, 1) * 255);
      dd[o] = hb;
      dd[o + 1] = hb;
      dd[o + 2] = hb;
      dd[o + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  dCtx.putImageData(dImg, 0, 0);

  const colorTex = new THREE.CanvasTexture(cCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.anisotropy = maxAniso;
  colorTex.wrapS = colorTex.wrapT = THREE.ClampToEdgeWrapping;

  const roughTex = new THREE.CanvasTexture(rCanvas);
  roughTex.anisotropy = maxAniso;
  roughTex.wrapS = roughTex.wrapT = THREE.ClampToEdgeWrapping;

  const normalTex = new THREE.CanvasTexture(nCanvas);
  normalTex.anisotropy = maxAniso;
  normalTex.wrapS = normalTex.wrapT = THREE.ClampToEdgeWrapping;

  const dispTex = new THREE.CanvasTexture(dCanvas);
  dispTex.anisotropy = maxAniso;
  dispTex.wrapS = dispTex.wrapT = THREE.ClampToEdgeWrapping;

  function heightAt(fx, fy) {
    const px = clamp(fx * PX - 0.5, 0, TEX_W - 1.001);
    const py = clamp((STONE.height - fy) * PY - 0.5, 0, TEX_H - 1.001);
    const x0 = Math.floor(px);
    const y0 = Math.floor(py);
    const tx = px - x0;
    const ty = py - y0;
    const i = y0 * TEX_W + x0;
    const h00 = hArr[i];
    const h10 = hArr[i + 1];
    const h01 = hArr[i + TEX_W];
    const h11 = hArr[i + TEX_W + 1];
    const h = h00 + (h10 - h00) * tx + (h01 - h00) * ty + (h00 - h10 - h01 + h11) * tx * ty;
    const ink00 = inkU8[i];
    const ink10 = inkU8[i + 1];
    const ink01 = inkU8[i + TEX_W];
    const ink11 = inkU8[i + TEX_W + 1];
    const ink = (ink00 + (ink10 - ink00) * tx + (ink01 - ink00) * ty + (ink00 - ink10 - ink01 + ink11) * tx * ty) / 255;
    return { h, ink };
  }

  function inkAt(fx, fy) {
    const px = clamp(Math.round(fx * PX), 0, TEX_W - 1);
    const py = clamp(Math.round((STONE.height - fy) * PY), 0, TEX_H - 1);
    return inkU8[py * TEX_W + px] / 255;
  }

  // focus points of the round pool, in face coordinates
  const { fx: mfx, fy: mfy, r: mr } = LAYOUT.medallion;
  const mx = mfx * PX;
  const my = (STONE.height - mfy) * PY;
  const R = mr * PX;
  const rrM = R - 26;
  let eyes;
  if (portrait) {
    eyes = portrait.eyes.map(([ex, ey]) => ({
      fx: (mx + (ex - 0.5) * 2 * rrM) / PX,
      fy: STONE.height - (my + (ey - 0.5) * 2 * rrM) / PY,
    }));
  } else {
    const k = rrM / 360;
    const eyeTmp = [
      [360 - 54, 333],
      [360 + 54, 333],
    ];
    eyes = eyeTmp.map(([tx, ty]) => ({
      fx: (mx + (tx - 360) * k) / PX,
      fy: STONE.height - (my + (ty - 360) * k) / PY,
    }));
  }

  return {
    textures: { color: colorTex, roughness: roughTex, normal: normalTex, displacement: dispTex },
    boxes,
    heightAt,
    inkAt,
    eyes,
    portrait: !!portrait,
    medallion: { ...LAYOUT.medallion },
  };
}
