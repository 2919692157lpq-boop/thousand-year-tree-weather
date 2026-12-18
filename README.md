# 千年老树天气实验室

**Thousand-Year Tree Weather Lab** · [English](README.en.md)

雨来时，山谷变暗，种子开始吸水。放晴后，降雨停下，已萌发的种子继续生长。这个可玩的天气样例来自《千年老树》的山谷实验，把天气如何改变画面与玩法拆成可以阅读、修改和测试的代码。

**[打开在线演示](https://2919692157lpq-boop.github.io/thousand-year-tree-weather/)** · [算法说明](docs/algorithms.md) · [Unity 实验笔记](docs/unity-notes.md)

![原创山谷演示的晴空、雨天与雾天](art/cover.svg)

点击自动演示，十秒内看完晴 → 雨 → 晴的变化。也可以在天气过渡中改点雾天，观察天光、降雨、湿润度和种子水合如何接着当前值变化。重置种子便可用不同天气重试萌发。

| 想看什么 | 从哪里开始 |
| --- | --- |
| 天气怎样平滑衔接，种子在哪一步萌发 | [曲线、阈值、复杂度和复现代码](docs/algorithms.md) |
| 实际 Unity 工程如何处理天气、水面风和落种 | [真实实现与编辑器验证的范围](docs/unity-notes.md) |
| 怎样给雨雾分层、保持主体可见 | [色板、构图、运动与负载预算](docs/art-direction.md) |
| 怎样写可验收的生成式设计任务 | [参数设计、视觉审阅和回归提示词](docs/prompt-workflow.md) |
| 哪些内容可复用 | [素材来源与范围](docs/provenance.md) · [MIT 许可](LICENSE) |

## 本地打开

使用 Node.js 20 或更新版本。样例无需安装依赖。

```sh
git clone https://github.com/2919692157lpq-boop/thousand-year-tree-weather.git
cd thousand-year-tree-weather
node scripts/serve.mjs
```

浏览器打开 `http://127.0.0.1:4173/`。在同一目录执行 `node --test`，可以重放切换、检验边界与生长的确定性。

`src/weather.mjs` 实现可打断的天气过渡和落种后的连续反馈。`app.mjs` 把天气样本绘成原创山谷，使用固定步进推进种子。Unity 笔记单独注明实际工程怎样读取天气与生长信号。公开演示中的预设与时间尺度是设计值。
