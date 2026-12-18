# 山谷天气艺术规范 · Valley weather art direction

面向半写实的微缩景观。玩家视线先落在树，再跟随雨、雾和水纹读到环境变化。每种天气都保留同一树冠轮廓和地平线构图，便于在同一机位对照。

| 层次 | 晴 | 雨 | 雾 |
| --- | --- | --- | --- |
| 天光 | 奶金 `#efd49a`，暖色高光小面积出现 | 蓝灰 `#657985`，压低直射高光，保留天空层次 | 冷灰绿 `#aebeb5`，漫射明亮，减少硬阴影 |
| 远山 | 三层清楚的明度阶，越远越轻 | 背景先降饱和，雨线主要留给天空与空旷水面 | 远山先融入雾色，中景逐渐衰减 |
| 主体树 | 深橄榄 `#294737` 形成轮廓 | 冠层转冷，树干和冠层保持分离 | 近树仍可辨，雾主要吃掉远景细节 |
| 水面 | 细碎暖反光，低振幅 | 冷色反光与短暂涟漪，避免整面镜亮 | 反光薄且扩散，保留水岸轮廓 |

色值是美术目标作参考。当前浏览器画面有自己的参数映射与调色，见 [实现](../app.mjs)。

## 运动与可读性

- 雨的速度和倾斜给出风向感。近层粒子略粗，远层更密、反差更低。降雨减弱后允许地面湿感留一段时间，避免雨停一帧就更换地表。
- 背景雾先遮远处，近处保持种子、树干和落点的分界。固定相机截取树干、背景、落点三块区域，再检查实际游玩镜头。
- 夜间先检查主体和背景是否分开。在树下和动物脸部优先试短程局部补光，再决定是否提升整体曝光。用同机位保留晴昼对照。
- 正常比例、窄屏和减弱动态偏好各测一次。天气变化的文字、数值和画面共同传达结果。颜色以外至少留一种状态提示。

## 控制开销

浏览器版先预算一块画布和固定上限的雨粒子。场景用程序生成的形状与颜色绘制，无需模型、素材请求或下载字体。限制像素比，减少粒子、反射和远景层数这一顺序可作为降级起点。暂停和减弱动态各有明确行为。URP 场景应在固定相机下逐个开关雨、体积雾和反射，记录各自开销后再做叠加。

## English summary

Keep the tree readable across all weather. In rain, remove harsh highlights, retain trunk/canopy separation and use angled streaks and short ripples. In fog, erase distant contrast before foreground detail. Evaluate a matched camera and a normal gameplay camera, check narrow layouts and reduced motion, and measure each render layer before committing a Unity effect budget.
