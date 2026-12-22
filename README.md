# 环日加速器 · 三体 Ⅲ 死神永生

基于 WebGL（three.js）的三维交互场景，还原刘慈欣《三体 Ⅲ·死神永生》中掩体纪元 11 年木星轨道上的环日加速器。

—— Created by codex + Astra 6.3

## 使用

直接用浏览器打开 `index.html` 即可，无需构建或服务器。 [在线预览](https://iwestlin.github.io/Solar-orbiting_Accelerator/)

也可以运行`./bundle.js` 打包生成单文件 `环日加速器.html`

## 截图

![](./环日加速器.png)

## 视角

| 视角 | 说明 |
| --- | --- |
| 线圈近景（1 / `#`） | 程心目测的 200 m 外径单枚线圈，环箍直径 50 m，内孔 100 m |
| 轴向视角（2） | 沿线圈轴线观察环孔 |
| 轨道全景（3） | 半径 5.2 AU 的近似木星轨道，均匀排布 3,200 枚线圈，间距约 150 万 km |
| 增强显示（4 / `#enhanced`） | 等比放大线圈 50 万–500 万倍，观察相邻线圈排列；可用滑块调节放大倍数 |

全景与增强显示为示意效果，并非肉眼可见的真实比例。太阳按 5.2 AU 处的真实视直径渲染。

## 操作

- 拖动旋转视角，滚轮缩放，双击重置当前视角
- `1`–`4` 切换视角，`R` 重置，`H` 隐藏 / 显示界面，`F` 全屏
- `S` 在增强显示中切换「朝向太阳 / 沿轨道看」
- `+` / `-` 放大 / 缩小
- 点击「导出图像」导出带左下角参数的高清 PNG（最长边 3840 px）；按住 `Shift` 导出无参数纯图

## 文件结构

```
index.html            页面结构与说明弹窗
style.css             界面样式
shaders.js            星空、太阳辉光、金属线圈、标记点着色器
viewer.js             场景、相机、交互与导出逻辑
vendor/three.min.js   three.js 运行库
vendor/sky.js         银河背景贴图（内嵌 base64）
bundle.js             合并资源生成单文件 HTML
环日加速器.html       打包产物
```

修改 JS / CSS 后重新生成单文件：

```bash
node bundle.js
```

## 素材与许可

- 银河背景：NASA SVS / Ernie Wright, [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/)
- three.js：MIT License，见 `vendor/THREE-LICENSE.txt`
- 原著依据：刘慈欣《死神永生》第四部第三节「掩体纪元 11 年，星环城」
