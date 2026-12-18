# Thousand-Year Tree Weather Lab

[简体中文](README.md) · **[Open the live demo](https://2919692157lpq-boop.github.io/thousand-year-tree-weather/)**

As rain darkens the valley, the seed takes up water. When the sky clears, the rain stops and the germinated seed continues to grow. Explore the link between a readable weather scene and a small, deterministic simulation inspired by the Unity game *Thousand-Year Tree*.

![Original valley scene in clear, rainy and foggy weather](art/cover.svg)

Run the short clear → rain → clear tour or interrupt a transition with the Fog preset. Watch light, precipitation, wetness and seed hydration change from the values already on screen. Reset the seed to try a different sequence.

- [Algorithms](docs/algorithms.md) — cubic transitions, interrupted targets, the exact hydration step, a germination threshold and replay.
- [Unity field notes](docs/unity-notes.md) — source-derived weather channels, seed contacts, water wind and measured visual comparisons.
- [Art direction](docs/art-direction.md) — depth, palettes, readable silhouettes, motion and rendering budgets.
- [Prompt workflow](docs/prompt-workflow.md) — reusable prompts for parameter proposals, visual review and reproducible tests.
- [Provenance and MIT license](docs/provenance.md) — scope and asset policy for the public sample.

## Run locally

Node.js 20 or newer. No dependencies to install.

```sh
git clone https://github.com/2919692157lpq-boop/thousand-year-tree-weather.git
cd thousand-year-tree-weather
node scripts/serve.mjs
```

Open `http://127.0.0.1:4173/`. Run `node --test` to check transition endpoints, interruptions, replay and seed boundaries. The browser lab uses original code, procedural visuals and illustrative preset values. The Unity notes describe the separate game implementation and the limits of its recorded checks.
