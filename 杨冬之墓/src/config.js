export const STONE = { width: 0.74, height: 1.62, thickness: 0.17 };
export const TEX_W = 3072;
export const TEX_H = Math.round((TEX_W * STONE.height) / STONE.width);
export const DEPTH = 0.001;

export const LAYOUT = {
  medallion: { fx: STONE.width / 2, fy: 1.36, r: 0.108 },
  name: {
    fx: STONE.width / 2,
    fontSize: 0.126,
    spacing: 0.135,
    topCy: 1.1,
    chars: ['杨', '冬', '之', '墓'],
    ids: ['yang', 'dong', 'zhi', 'mu'],
  },
  dates: {
    fy: 0.49,
    fontSize: 0.058,
    tracking: 0.005,
    chars: ['1', '9', '7', '9', '—', '2', '0', '0', '7'],
    ids: ['d1', 'd9', 'd7', 'd9b', 'dash', 'd2', 'd0', 'd0b', 'd7b'],
  },
};

export const NAME_ORDER = ['mu', 'zhi', 'dong', 'yang'];
export const DATE_ORDER = ['d1', 'd9', 'd7', 'd9b', 'dash', 'd2', 'd0', 'd0b', 'd7b'];

// 圆池遗像：把照片放进 public/portrait/ 即可自动启用；找不到照片时回退为抽象蚀刻纹样。
export const PORTRAIT = {
  sources: [
    'portrait/yangdong.jpg',
    'portrait/yangdong.png',
    'portrait/yangdong.jpeg',
    'portrait/yangdong.webp',
  ],
  // 可选：在原图中按归一化坐标裁切 [x, y, w, h]；留 null 则自动居中取正方形。
  crop: null,
  // 双眼在“正方形裁切结果”中的归一化位置 [x, y]（左上为 0,0），褐蚁会绕这两点各爬一圈。
  eyes: [
    [0.39, 0.43],
    [0.61, 0.43],
  ],
  // 自动抠背景：从照片上沿与两侧向上区域采样背景色并做连通填充，把背景彻底压成全黑。
  bg: {
    enabled: true,
    tol: 0.24,
    dilate: 2,
    feather: 3,
    strength: 1.0,
  },
  // 蚀刻影调：压黑、对比曲线与整体亮度。
  blackCut: 0.05,
  gamma: 1.2,
  gain: 1.1,
};
