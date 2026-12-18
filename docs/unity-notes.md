# Unity 实验笔记 · Unity field notes

这里记录从《千年老树》正式工程和独立实验中核对到的第一方行为。方程和验证结论按实现转述。浏览器演示采用独立的模拟与渲染。有关演示参数，请参阅 [算法说明](algorithms.md)。

## 从天气输入到玩法

| 责任 | Unity 中核对到的行为 |
| --- | --- |
| 天气和时间 | 正式 `ValleyWeather` 管理共享相机、日期和 9 种天气选择。实验 `EnviroMapWeatherControls` 提供 06:00、12:00、18:00、00:00 及倍速、暂停。云形 1–4 是不同形状。手动选预设通过提供方的即时切换入口。 |
| 环境读数 | 读取当前、目标天气及提供方的混合进度，再插值归一化雨雪信号。每个预设的 `snow = unit(snowTarget)`，`rain = unit(wetnessTarget) × (1 − snow)`。此处的雨量是为玩法提供的湿润代理。 |
| 生长 | 正式 `ValleyClimate` 和实验 `SeasonGrowthEnvironment` 以连续的日照与水分调整表现用生长速率。环境读数和树自身的落种进度由不同的组件维护。 |
| 水面风 | 正式 `ValleyWater` 将归一化风力映射至 `0.50–1.00`。强度以 `1−exp(−2dt)` 响应，方向按最短角差以 `1−exp(−1.4dt)` 响应。偏移量累加 `单位方向 × (0.10 + 0.64×强度) × dt`，维持水纹相位连续。|
| 落种 | 正式 `SeedJourney` 处理携带、下落、漂浮、滑动、停留、萌发、丢失。扫掠接触决定分支，水面漂浮使用固定平面漂移 `(.42, .20)` 米/秒。视觉水纹接收环境风，玩法种子仍使用自身漂移。|

### 连续的生长反馈

1. 令 `s = smoothstep(unit((solarTime − .48)/(.95 − .48)))`。目标日照 `L* = s × unit(1 − .45×rain − .35×snow)`。
2. 日照用 `1 − exp(−dt/1.2)` 响应目标。实验传感器把单步 `dt` 封顶为 `.25 s`，以限制编辑器卡顿后的输入跃变。
3. `moisture += (.030×rain×(1−moisture) − (.001+.003×light)×(1−rain))×dt`，随后钳制到 `[0,1]`。湿土补水较慢，强光下无雨时干得较快。雪量折算在雨信号中，避免把全部湿润目标当液态降水。
4. 目标生长倍率是 `clamp(.60 + .35×light + .20×moisture, .60, 1.15)`，再用同样的指数响应平滑。天气信号改变倍率，种子轨迹和现有生长进度各自由原组件持有。

这些无量纲代理服务于可读的玩法反馈。独立演示使用自己的水合模型和时间尺度，方便开源观察与测试。

### 画面与验证

- 历史 Unity 实验在编辑器 Game 视图检查了 9 个正午天气与 4 个附加时段样本。正式工程的河谷试玩记录也检查了 9 种预设和 4 个时钟入口，包含晴与风暴下相同水面落种轨迹、拒绝水上种植的探针。两轮记录范围分别以各自场景为限。
- 一次定向生长检查中，晴段末日照代理为约 `.84`、水分约 `.69`，转雨段末约为 `.55`、`.71`。降光和补水同时出现。阶段使用固定测试条件，这组值不应用来推断真实生长速度或长期季节表现。
- 夜间可读性实验用同机位对照。暴风午夜仅提高全局亮度时，猿脸与岩壁采样中位数同为 `13/255`。改用受渲染层约束的局部补光后，脸、胸、岩壁分别为约 `64/255`、`29/255`、`13/255`。晴天正午固定画面的中位数几乎一致。数值是截图 RGB 采样，仅说明该构图中主体分离度。
- 这些是既往编辑器证据。完整天气×时段组合、独立发行构建以及跨设备 GPU 性能需要另测。公共项目的回归范围见 [测试](../test/weather.test.mjs)。

体积云雾通常要考虑全屏分辨率、采样和渲染目标带宽。雨粒子的屏幕覆盖率会影响透明叠加开销。URP 中应分别测量 GPU 时长、渲染目标占用和画面静稳性，再选择雾的分辨率、距离和雨量上限。把同机位、分辨率、画质与各天气组合一起写入测量记录。

## English summary

Arbor's Unity scenes select authored weather presets through a provider. Manual selection uses the provider's instant-change entry point. First-party adapters read normalized rain, snow and solar signals, smooth the sunlight response and integrate a bounded moisture proxy. The growth rate is derived from those signals. Water surface wind uses a separate, time-integrated offset, while the seed's float drift stays fixed under clear and storm conditions in the recorded probes.

The historical evidence comes from Unity Editor runs, including preset/time controls, targeted seed and growth checks, and matched-camera night readings. It does not establish independent-player or cross-device performance. The browser lab implements an original, inspectable version of the weather-to-feedback architecture.
