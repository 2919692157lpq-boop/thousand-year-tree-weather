# 提示词工作流 · Prompt workflow

以下原创模板供设计和测试时使用。运行中的演示由确定性代码计算，提示词用于整理方案、生成测试矩阵以及审阅视觉效果。模板是这次整理形成的可复用工具。

## 1. 把天气描述写成可实现参数

```text
目标：让半写实山谷从晴到雨再放晴，镜头始终能辨认树干和落种点。
输入：可用通道 {light, wetness, precipitation, fog, wind, temperature}，
      可用时长 3 s，归一化范围 [0,1]，temperature 单位 °C。
约束：预设只填写目标值。改目标时从当前已呈现的值出发。
      雨强与湿润度分别描述。只使用原创形状和调色。
输出：每个预设一行参数，另给一组明确时间的中断事件，
      逐项说明哪些数字是视觉选择、哪些是源工程实测。
验收：雨起时天光下降，雨停时落雨强度归零，种子的进度保持连续，
      同时给出可能失败的边界。缺少实测的地方标成待验证。
```

接收结果后，人先核对参数单位和耦合方向，再写入预设表。用同一事件时间线回放，避免用不同落点或初始种子比较天气参数。

## 2. 以同机位检查雨雾层次

```text
输入：同一机位的晴、雨、雾三张截图；树干、树冠、水岸三个观察区。
任务：逐区描述轮廓与背景是否可分，按观测证据标注遮蔽来源。
输出：每个天气列出一个最明显问题、一个最小改动、一个可复核指标。
验收：改动优先减少遮挡与误读，保持主体位置和天气差异。
      用同一视角补拍一组对比。只有截图时不推断帧时间或物理照度。
```

## 3. 让回归能重放

```text
输入：事件序列 clear@0、rain@2、fog@3.1、clear@4，
      时间单位为秒，一份初始种子状态，固定采样步长。
输出：列出每个事件前后应相等的连续通道、过渡完成时的目标值、
      不应回退的生命周期字段，以及非法输入的处理方式。
验收：同输入重复执行得到相同结果；普通采样帧和切换点均有断言；
      以浏览器正常入口再走一遍按钮、自动演示、暂停和重置。
```

把模型建议当候选。核对后用 [算法回归](../test/weather.test.mjs) 检查数值，再进入浏览器检查画面。保留失败样本和调整前后的条件，避免用结论补造记录。

## English prompts at a glance

1. **Preset design.** Given a fixed camera and typed weather channels, propose normalized targets and an interrupted transition schedule. Mark every illustrative tuning choice.
2. **Art review.** Given matched screenshots, review tree, shoreline and distant terrain separately. Ask for one bounded adjustment and a comparable recapture for each finding.
3. **Regression.** Given a timestamped event list and initial seed state, list continuity, endpoint, replay, reset and invalid-input assertions. Verify the normal browser entry point separately.
