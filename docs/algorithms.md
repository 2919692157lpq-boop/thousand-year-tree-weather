# 算法说明 · Algorithms

同一份天气样本驱动画面和种子。渲染读数值，模拟推进生命周期。两者共享绝对时间，帧率决定绘制频率，种子使用固定步长。所有常量是公开样例的调校值。Unity 一侧的实际实现见 [实验笔记](unity-notes.md)。

## 1. 可打断的天气过渡

| 目标 | 天光 | 湿润 | 降雨 | 雾 | 风 | 温度 °C |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 晴 | .92 | .12 | .00 | .08 | .18 | 24 |
| 雨 | .36 | .88 | .92 | .36 | .68 | 15 |
| 雾 | .56 | .55 | .00 | .85 | .27 | 12 |

每条通道共用相位 `u = clamp((t−start)/duration, 0, 1)`，权重 `w = u²(3−2u)`，输出 `origin + (target − origin) × w`。端点斜率为零，正常过渡平稳启停。中途切换时，先在命令时间采样当前向量，再用该向量作为新起点。这样数值连续，速度可以变化。时长为零表示明确的硬切。采样不修改状态，API 要求切换命令按时间顺序执行。对象只保留当前过渡段，重放历史需要重新提交命令序列。

例如 `clear → rain` 在 0 秒开始、时长 3 秒，1.5 秒时 `light=.64`，`precipitation=.46`。此刻改成雾，第一帧仍是 `.64/.46`，随后逐渐趋向 `.56/.00`。湿润和降雨是独立通道，雾天可以湿润而无降雨。

## 2. 水合与生长

令 `H` 为种子水合，`W` 为湿润、`P` 为雨强、`L` 为天光，均在 `[0,1]`。每步按恒定天气计算：

```text
R = .025 W + .095 P             补水系数
D = .012 + .028 L               干燥系数
k = R + D
H∞ = R / k
H(t) = H∞ + (H₀ − H∞) exp(−kt)
```

水合趋向平衡值，干土与饱和区都不会靠无限累加维持。种子状态按 `resting → germinated → sapling` 单向推进。`H` 首次到 `.46` 时萌发。若跨过阈值，求步内过阈时间 `log(1 + (.46−H₀)/(H∞−.46)) / k`，只为阈值后的剩余时间计算生长。萌发后用积分 `I = ∫H(t)dt` 累加 `L×I/12` 到光照累计量，累加 `(.20+.80L)×I/9` 到生长进度。两者最多为 `1`，生长到 `.60` 时标记为幼苗。光照累计是读数，当前不会再次乘入生长式。边界 `dt=0` 保持输入，非法范围会报错。

下雨时补水大，晴天时单位水合下的生长更快。晴天变干后，树苗会变慢，先前进度仍保留。这一反馈刻意采用易观察的无量纲代理和加速时间。它适合讨论落种后的玩法反馈，生理尺度另需独立建模。

## 3. 复现与代价

```js
import { WeatherMachine, advanceSeed } from './src/weather.mjs';

const weather = new WeatherMachine('clear');
let seed = { phase: 'resting', hydration: 0, lightDose: 0, growth: 0 };
for (let tick = 0; tick < 1200; tick++) {
  const t = tick / 60;
  if (tick === 120) weather.retarget('rain', t, 3);
  if (tick === 660) weather.retarget('clear', t, 3);
  seed = advanceSeed(seed, weather.sample(t), 1 / 60);
}
console.log(seed);
```

六通道采样耗时与通道数成正比，储存两个向量。种子每步常数时间、常数空间，解析式在恒定天气下对步长划分保持一致，浮点误差除外。天气连续变化时，固定步长逐步采样近似输入；用同一时间线和步长回放得到相同状态。渲染复杂度由像素与绘制量决定，不能从核心模拟的复杂度推断帧率。

以 `node --test` 运行 [回归](../test/weather.test.mjs)。测试覆盖目标值、连续中断、刻意硬切、固定步重放、恒定天气下的步长划分、萌发界限和输入校验。

## English summary

The six scalar channels interpolate with cubic smoothstep. Retargeting samples the visible vector first, so values stay continuous when commands arrive mid-transition. A zero duration is an explicit cut. Seed hydration has an analytic exponential solution for each frozen-weather step, including the exact crossing of the germination threshold within that step. Dose and growth integrate hydration after germination. A fixed timeline and fixed step produce a deterministic replay. The table and equations above describe the browser sample's original design and tuning.
