import { WeatherMachine, advanceSeed } from './src/weather.mjs';

const copy = {
  en: {
    brand: 'Thousand-Year Tree', eyebrow: 'FIELD STUDY · WEATHER & GERMINATION',
    title: 'Weather under the canopy', intro: 'Follow one seed through sun, rain and mist. Change the weather and watch the ground respond.',
    seed: 'SEED ON THE FOREST FLOOR', scene: 'THE VALLEY', conditions: 'Weather',
    stage: 'Illustrated woodland and seed weather simulation', meters: 'Weather and seed measurements',
    light: 'Light', wetness: 'Wetness', precipitation: 'Rain', fog: 'Mist', hydration: 'Hydration', growth: 'Seed growth',
    clear: 'Clear', rain: 'Rain', clearDescription: 'Warm light · dry ground',
    rainDescription: 'Softer light · wet ground', fogDescription: 'Low visibility · damp ground',
    pause: 'Pause', resume: 'Resume', reset: 'Reset seed', transition: 'Transitioning',
    resting: 'Resting', germinated: 'Germinated', sapling: 'Sapling',
    tour: 'Play sun → rain → sun', stopTour: 'Stop sequence', tourReady: 'A 10-second weather sequence.',
    tourStarting: '1 / 3 · Clear skies', tourRain: '2 / 3 · Rain moves in', tourClearing: '3 / 3 · Skies clear',
    tourDone: 'Sequence complete.', tourStopped: 'Sequence stopped.', tourPaused: 'Sequence paused.',
    note: 'Weather changes take three seconds. Seed time runs at 6×. Wetness describes the weather preset; the seed accumulates hydration separately.',
    motionNote: 'Reduced motion is enabled. Weather changes apply instantly.',
    footer: 'Procedural art · Browser simulation', source: 'Project on GitHub ↗',
  },
  'zh-CN': {
    brand: '千年老树', eyebrow: '野外观测 · 天气与萌发', title: '树冠下的天气',
    intro: '跟着一粒种子经历晴天、下雨和薄雾。切换天气，观察林地如何变化。',
    seed: '林地上的种子', scene: '林间河谷', conditions: '天气', stage: '林间河谷与种子天气模拟', meters: '天气与生长指标',
    light: '光照', wetness: '湿润度', precipitation: '降雨', fog: '雾', hydration: '种子水分', growth: '生长进度', clear: '晴', rain: '雨',
    clearDescription: '暖光 · 地表干燥', rainDescription: '光线柔和 · 地表湿润', fogDescription: '能见度低 · 地表潮湿',
    pause: '暂停', resume: '继续', reset: '重置种子', transition: '过渡中',
    resting: '休眠', germinated: '已萌发', sapling: '幼苗',
    tour: '播放 晴 → 雨 → 晴', stopTour: '停止演示', tourReady: '10 秒天气演示。',
    tourStarting: '1 / 3 · 晴空', tourRain: '2 / 3 · 雨势渐起', tourClearing: '3 / 3 · 雨后放晴',
    tourDone: '演示完成。', tourStopped: '演示已停止。', tourPaused: '演示已暂停。',
    note: '天气过渡持续三秒，种子时间加速为 6 倍。湿润度表示当前天气带来的地表条件，种子独立累积水分。',
    motionNote: '已启用减少动态效果。天气立即切换。',
    footer: '程序绘景 · 浏览器模拟', source: 'GitHub 项目 ↗',
  },
};

const byId = (id) => document.getElementById(id);
const machine = new WeatherMachine('clear');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const step = 1 / 60;
const speed = 6;
const duration = 3;
const initialSeed = () => ({ phase: 'resting', hydration: 0, lightDose: 0, growth: 0 });
const presetButtons = Array.from(document.querySelectorAll('[data-preset]'));
const readings = Object.fromEntries(['light', 'wetness', 'precipitation', 'fog', 'hydration', 'growth'].map((key) => [key, [byId(key), byId(`${key}-value`)]]));
const canvas = byId('landscape');
const context = canvas.getContext('2d', { alpha: false });
const landscape = document.createElement('canvas');
landscape.width = 1440;
landscape.height = 792;
const paint = landscape.getContext('2d', { alpha: false });
const seedPaint = byId('seed-art').getContext('2d');
const viewWidth = 1200;
const viewHeight = 660;
const colors = (day, rain, mist) => [day, rain, mist];
const clamp = (x, minimum = 0, maximum = 1) => Math.min(maximum, Math.max(minimum, x));
let language = navigator.language.startsWith('zh') ? 'zh-CN' : 'en';
let seed = initialSeed();
let simTime = 0;
let frameAccumulator = 0;
let target = 'clear';
let transitionEnd = 0;
let tour = null;
let tourStatus = 'tourReady';
let paused = false;
let frameTime = performance.now();
let lastDraw = -Infinity;
let lastKey = '';
let forceDraw = true;
let active = machine.sample(0);

const t = (key) => copy[language][key];

function setTourStatus(key) {
  tourStatus = key;
  byId('tour-status').textContent = t(paused && tour ? 'tourPaused' : key);
}

function updateControls() {
  document.documentElement.lang = language;
  document.title = language === 'en' ? 'Weather Lab · Thousand-Year Tree' : '天气实验 · 千年老树';
  document.querySelectorAll('[data-copy]').forEach((element) => { element.textContent = t(element.dataset.copy); });
  document.querySelectorAll('[data-aria]').forEach((element) => element.setAttribute('aria-label', t(element.dataset.aria)));
  const alternate = language === 'en' ? 'zh-CN' : 'en';
  const toggle = byId('language');
  toggle.lang = alternate;
  toggle.textContent = alternate === 'en' ? 'English' : '中文';
  toggle.setAttribute('aria-label', alternate === 'en' ? 'Switch to English' : '切换到中文');
  byId('tour').setAttribute('aria-pressed', String(Boolean(tour)));
  byId('tour-label').textContent = t(tour ? 'stopTour' : 'tour');
  byId('pause').textContent = t(paused ? 'resume' : 'pause');
  byId('transition-label').textContent = t('transition');
  byId('target-name').textContent = t(target);
  for (const button of presetButtons) button.setAttribute('aria-pressed', String(button.dataset.preset === target));
  document.querySelector('.sim-note').textContent = motion.matches ? `${t('note')} ${t('motionNote')}` : t('note');
  setTourStatus(tourStatus);
  updateMeasurements();
}

function retarget(name, time = simTime) {
  target = name;
  const seconds = motion.matches ? 0 : duration;
  machine.retarget(name, time, seconds);
  transitionEnd = time + seconds;
  forceDraw = true;
}

function stopTour(status = 'tourStopped') {
  tour = null;
  setTourStatus(status);
}

for (const button of presetButtons) {
  button.addEventListener('click', () => {
    if (tour) stopTour();
    if (paused) paused = false;
    retarget(button.dataset.preset);
    updateControls();
  });
}
byId('tour').addEventListener('click', () => {
  if (tour) {
    stopTour();
  } else {
    paused = false;
    tour = { start: simTime, stage: 0 };
    retarget('clear');
    setTourStatus('tourStarting');
  }
  updateControls();
});
byId('pause').addEventListener('click', () => {
  paused = !paused;
  updateControls();
});
byId('reset').addEventListener('click', () => {
  seed = initialSeed();
  updateMeasurements();
  drawSeed();
});
byId('language').addEventListener('click', () => {
  language = language === 'en' ? 'zh-CN' : 'en';
  updateControls();
});
motion.addEventListener('change', () => {
  if (motion.matches) retarget(target);
  updateControls();
});

function updateTour() {
  if (!tour) return;
  const elapsed = simTime - tour.start;
  if (tour.stage === 0 && elapsed >= 3) {
    tour.stage = 1;
    retarget('rain', tour.start + 3);
    setTourStatus('tourRain');
    updateControls();
  }
  if (tour.stage === 1 && elapsed >= 7) {
    tour.stage = 2;
    retarget('clear', tour.start + 7);
    setTourStatus('tourClearing');
    updateControls();
  }
  if (elapsed >= 10) {
    stopTour('tourDone');
    updateControls();
  }
}

function updateMeasurements() {
  const values = { ...active, hydration: seed.hydration, growth: seed.growth };
  for (const [key, [meter, output]] of Object.entries(readings)) {
    const rounded = Math.round(clamp(values[key]) * 100);
    const label = `${rounded}%`;
    if (output.textContent !== label) {
      meter.value = rounded / 100;
      output.textContent = label;
    }
  }
  const phase = byId('phase');
  if (phase.textContent !== t(seed.phase)) phase.textContent = t(seed.phase);
  byId('transition-label').hidden = simTime >= transitionEnd;
}

function seededRandom(seedValue) {
  let value = seedValue >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

const rand = seededRandom(507932);
const dot = (ctx, x, y, rx, ry, color, angle = 0) => {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
};
const trace = (ctx, path, color) => { ctx.fillStyle = color; ctx.fill(path); };
const blend = (a, b, amount) => a.map((v, i) => v + (b[i] - v) * amount);
const rgb = (values) => `rgb(${values.map(Math.round).join(',')})`;
const rgba = (values, alpha) => `rgba(${values.map(Math.round).join(',')},${alpha})`;
const palette = {
  highSky: colors([85, 132, 145], [42, 63, 81], [112, 138, 140]),
  lowSky: colors([233, 211, 153], [125, 142, 147], [199, 210, 192]),
  far: colors([120, 143, 130], [83, 109, 120], [153, 172, 169]),
  mid: colors([85, 116, 104], [54, 84, 104], [121, 155, 145]),
  near: colors([55, 93, 75], [38, 67, 83], [93, 130, 118]),
  bank: colors([127, 146, 82], [61, 86, 76], [104, 133, 104]),
  meadow: colors([103, 128, 68], [49, 69, 63], [72, 107, 82]),
  ground: colors([42, 62, 36], [25, 42, 38], [36, 66, 49]),
  river: colors([205, 189, 127], [117, 143, 151], [174, 196, 180]),
  deepRiver: colors([81, 125, 113], [53, 86, 105], [102, 145, 132]),
  bark: colors([94, 76, 48], [51, 53, 48], [76, 76, 57]),
  leaf: colors([88, 114, 50], [39, 64, 58], [59, 94, 64]),
  leafGold: colors([173, 157, 75], [84, 111, 101], [109, 137, 86]),
};

function shades(weather) {
  const rain = clamp(weather.precipitation / .92);
  const fog = clamp((weather.fog - .10) / .75) * (1 - .48 * rain);
  return { rain, fog, color: (key) => blend(blend(palette[key][0], palette[key][1], rain), palette[key][2], fog) };
}

const ridge = (points) => new Path2D(`M 0 660 L ${points.map(([x, y]) => `${x} ${y}`).join(' L ')} L 1200 660 Z`);
const backRidge = ridge([[0,337],[49,310],[109,270],[170,226],[202,244],[229,240],[271,271],[327,244],[374,264],[425,296],[504,315],[570,290],[630,264],[692,225],[714,231],[766,194],[791,214],[814,209],[864,250],[928,263],[984,287],[1055,245],[1121,209],[1200,247]]);
const middleRidge = ridge([[0,363],[56,325],[108,327],[170,318],[211,329],[266,301],[304,287],[334,301],[354,293],[399,318],[474,345],[527,353],[576,337],[623,329],[668,305],[729,319],[794,309],[858,272],[906,281],[939,263],[995,279],[1067,315],[1112,304],[1200,321]]);
const closeRidge = new Path2D('M0 348 Q61 343 125 364 Q220 400 366 374 Q439 361 544 398 Q630 385 704 357 Q804 344 912 368 Q1040 382 1200 326 L1200 660 H0 Z');
const meadow = new Path2D('M0 419 Q102 397 186 408 T373 400 Q468 402 542 432 Q687 410 806 415 Q922 392 1058 405 Q1160 399 1200 365 V660 H0 Z');
const foreground = new Path2D('M0 530 C147 477 267 504 352 542 C494 608 554 604 665 551 C754 492 891 462 965 465 Q1077 438 1200 464 V660 H0 Z');
const river = new Path2D('M496 407 C541 400 641 413 666 429 C701 454 537 459 580 499 C607 533 604 554 525 581 Q440 610 382 660 H106 C240 612 417 592 463 568 C529 536 512 528 500 502 C467 446 665 455 629 430 C610 418 545 412 496 407 Z');
const trunk = new Path2D('M953 550 C905 535 864 538 836 530 C809 523 779 545 740 553 L674 560 C710 545 757 530 769 505 C782 478 784 434 783 396 L778 331 C764 302 740 284 704 268 Q660 247 631 215 L640 209 Q677 236 705 245 Q680 216 678 177 L685 172 Q698 223 724 240 Q768 265 784 283 C794 246 786 222 770 191 Q752 168 738 161 L744 151 Q766 159 782 179 Q806 211 811 244 Q818 215 851 185 Q878 160 899 139 L911 149 Q890 182 862 214 C830 246 820 282 819 322 Q856 299 881 283 C925 264 941 252 961 222 L972 226 Q960 263 942 277 C922 292 903 297 877 315 C846 340 827 360 825 389 C821 436 831 469 841 491 C863 512 914 527 953 550 Z');
const trunkPatterns = [
  'M790 518 C808 486 812 441 799 405 Q802 364 791 328 Q805 350 807 375 Q821 443 806 501',
  'M808 485 Q830 504 843 514 Q824 506 804 508 L772 527 Q791 513 798 497',
  'M804 349 C802 300 811 268 829 242 Q821 285 812 326',
  'M799 319 Q783 278 741 260 Q782 271 795 287 L802 307',
  'M814 356 Q847 320 892 304 Q852 325 821 369',
  'M806 471 Q796 451 803 433 Q817 407 803 392 Q797 403 798 423 Q792 437 796 455 Z',
].map((d) => new Path2D(d));
const crowns = [
  [679,187,66,34],[706,171,56,48],[637,216,66,27],[681,230,69,34],[714,208,85,42],
  [751,179,68,39],[759,143,57,41],[793,143,82,49],[799,110,58,37],[841,125,71,43],
  [890,126,70,43],[910,162,75,35],[934,146,66,32],[951,209,68,37],[989,227,62,35],
  [891,208,64,37],[849,189,74,39],[761,224,62,34],[816,213,71,38],[890,244,67,30],
].map(([x,y,rx,ry]) => ({ x,y,rx,ry, lobes: Array.from({ length: 33 }, () => {
  const a = rand() * Math.PI * 2, radius = Math.sqrt(rand());
  return { x: Math.cos(a) * rx * radius, y: Math.sin(a) * ry * radius, r: 5 + rand() * 11, shade: rand(), angle: rand() * Math.PI };
}) }));

const grove = Array.from({ length: 255 }, (_, i) => {
  const x = rand() * viewWidth;
  const depth = rand();
  const side = x < 485 || x > 663;
  const y = 375 + depth * (side ? 122 : 38) + 17 * Math.sin(x / 119);
  return { x, y, h: (4 + rand() * 23) * (.52 + depth), shade: rand(), pine: i % 3 !== 0 };
}).sort((a, b) => a.y - b.y);
const grasses = Array.from({ length: 590 }, () => {
  const x = rand() * viewWidth, y = 430 + rand() * 240;
  return { x, y, h: (.6 + rand() * 1.8) * (2 + (y - 425) / 19), angle: rand() * 10 - 4, shade: rand() };
});
const stones = Array.from({ length: 40 }, () => ({ x: rand() * viewWidth, y: 448 + rand() * 220, r: 1 + rand() * 7 }));
const clouds = Array.from({ length: 22 }, (_, i) => ({ x: 18 + i * 56, y: 43 + rand() * 155, rx: 24 + rand() * 115, ry: 4 + rand() * 15, opacity: .04 + rand() * .11 }));
const drops = Array.from({ length: 210 }, () => ({ x: rand() * viewWidth, y: rand() * viewHeight, speed: 260 + rand() * 540, length: 8 + rand() * 19, opacity: .13 + rand() * .32 }));
const dust = Array.from({ length: 34 }, () => ({ x: rand() * viewWidth, y: 220 + rand() * 370, drift: rand() * 5, radius: .65 + rand() * 1.3 }));

function paintTree(x, y, h, pine, fill, highlight) {
  paint.fillStyle = fill;
  if (pine) {
    paint.beginPath();
    paint.moveTo(x, y - h);
    paint.lineTo(x + h * .15, y - h * .65);
    paint.lineTo(x + h * .095, y - h * .68);
    paint.lineTo(x + h * .26, y - h * .30);
    paint.lineTo(x + h * .15, y - h * .34);
    paint.lineTo(x + h * .29, y - h * .09);
    paint.lineTo(x + h * .035, y - h * .07);
    paint.lineTo(x + h * .02, y);
    paint.lineTo(x - h * .04, y);
    paint.lineTo(x - h * .04, y - h * .08);
    paint.lineTo(x - h * .26, y - h * .09);
    paint.lineTo(x - h * .17, y - h * .33);
    paint.lineTo(x - h * .27, y - h * .28);
    paint.lineTo(x - h * .13, y - h * .67);
    paint.lineTo(x - h * .18, y - h * .62);
    paint.closePath();
    paint.fill();
  } else {
    paint.fillRect(x - h * .03, y - h * .38, h * .06, h * .38);
    dot(paint, x, y - h * .61, h * .42, h * .35, fill);
    dot(paint, x - h * .12, y - h * .68, h * .25, h * .24, highlight);
  }
}

function atmosphere(mix, fromY, toY, mistColor) {
  const veil = paint.createLinearGradient(0, fromY, 0, toY);
  veil.addColorStop(0, rgba(mistColor, 0));
  veil.addColorStop(.62, rgba(mistColor, mix));
  veil.addColorStop(1, rgba(mistColor, 0));
  paint.fillStyle = veil;
  paint.fillRect(0, fromY, viewWidth, toY - fromY);
}

function drawLandscape(weather) {
  const { rain, fog, color } = shades(weather);
  paint.setTransform(1.2, 0, 0, 1.2, 0, 0);
  const sky = paint.createLinearGradient(0, 0, 0, 435);
  sky.addColorStop(0, rgb(color('highSky')));
  sky.addColorStop(1, rgb(color('lowSky')));
  paint.fillStyle = sky;
  paint.fillRect(0, 0, viewWidth, viewHeight);

  const glowStrength = (1 - .97 * rain) * (1 - .86 * fog);
  const glow = paint.createRadialGradient(547, 195, 8, 547, 195, 290);
  glow.addColorStop(0, `rgba(254,219,148,${.58 * glowStrength})`);
  glow.addColorStop(.39, `rgba(255,224,151,${.28 * glowStrength})`);
  glow.addColorStop(1, 'rgba(255,218,133,0)');
  paint.fillStyle = glow;
  paint.fillRect(0, 0, viewWidth, 460);
  dot(paint, 547, 195, 31, 31, `rgba(255,234,172,${.91 * glowStrength})`);
  for (const cloud of clouds) {
    const opacity = cloud.opacity * (.53 + 2.1 * rain + .5 * fog);
    dot(paint, cloud.x, cloud.y, cloud.rx, cloud.ry * (.9 + 1.5 * rain), rgba(blend([246, 226, 179], [55, 79, 96], rain), opacity));
  }

  trace(paint, backRidge, rgb(color('far')));
  trace(paint, middleRidge, rgb(color('mid')));
  for (const tree of grove) {
    if (tree.y > 398) continue;
    const fill = blend(color('mid'), color('near'), .38 + tree.shade * .25);
    paintTree(tree.x, tree.y - 38, tree.h * .65, true, rgb(fill), rgb(fill));
  }
  atmosphere(.12 + .36 * fog + .19 * rain, 231, 430, [195, 208, 191]);
  trace(paint, closeRidge, rgb(color('near')));
  trace(paint, meadow, rgb(color('meadow')));
  trace(paint, new Path2D('M0 441 Q122 406 209 421 Q309 439 429 417 Q317 454 218 451 Q92 438 0 461 Z'), rgba(color('bank'), .62));
  trace(paint, new Path2D('M653 446 Q754 405 870 430 Q1043 389 1200 417 V443 Q1041 419 885 453 Q748 439 653 446 Z'), rgba(color('bank'), .69));
  for (const tree of grove) {
    if (tree.y > 470 || paint.isPointInPath(river, tree.x * 1.2, tree.y * 1.2)) continue;
    const fill = blend(color('near'), color('ground'), tree.shade * .58);
    paintTree(tree.x, tree.y, tree.h, tree.pine, rgb(fill), rgb(blend(fill, color('bank'), .34)));
  }
  atmosphere(.08 + .35 * fog + .08 * rain, 342, 511, [198, 212, 201]);
  trace(paint, foreground, rgb(color('ground')));
  const riverColor = paint.createLinearGradient(450, 405, 463, 660);
  riverColor.addColorStop(0, rgb(color('river')));
  riverColor.addColorStop(.53, rgb(blend(color('river'), color('deepRiver'), .47)));
  riverColor.addColorStop(1, rgb(color('deepRiver')));
  paint.save();
  paint.strokeStyle = rgba(color('bank'), .75);
  paint.lineWidth = 6;
  paint.stroke(river);
  trace(paint, river, riverColor);
  paint.clip(river);
  const ripples = seededRandom(81231);
  for (let i = 0; i < 230; i++) {
    const y = 403 + 257 * ripples();
    const x = 174 + 562 * ripples();
    paint.fillStyle = i % 6 === 0 ? rgba(color('ground'), .29) : rgba(color('river'), .12 + ripples() * .28);
    paint.fillRect(x, y, 1.1 + ripples() * (9 + (y - 409) * .17), .62 + (y - 403) * .006);
  }
  paint.restore();
  for (const stone of stones) {
    if (!paint.isPointInPath(foreground, stone.x * 1.2, stone.y * 1.2) || paint.isPointInPath(river, stone.x * 1.2, stone.y * 1.2)) continue;
    dot(paint, stone.x, stone.y + 1, stone.r + 2, stone.r * .48 + 1, '#18292280');
    dot(paint, stone.x, stone.y, stone.r, stone.r * .46, rgba(blend(color('far'), color('bark'), .25), .9), -.15);
  }

  dot(paint, 811, 545, 166, 19, 'rgba(18,36,27,.44)', -.052);
  const bark = paint.createLinearGradient(704, 310, 910, 390);
  bark.addColorStop(0, rgb(blend(color('bark'), color('ground'), .31)));
  bark.addColorStop(.48, rgb(color('bark')));
  bark.addColorStop(.72, rgb(blend(color('bark'), color('ground'), .73)));
  bark.addColorStop(1, rgb(blend(color('bark'), color('leaf'), .26)));
  trace(paint, trunk, bark);
  for (let i = 0; i < trunkPatterns.length; i++) trace(paint, trunkPatterns[i], rgba(i % 2 ? color('ground') : color('leafGold'), i % 2 ? .5 : .29));
  for (let index = 0; index < crowns.length; index++) {
    const crown = crowns[index], hillside = color('ground'), leaf = color('leaf'), gold = color('leafGold');
    const base = blend(leaf, hillside, .14 + (index % 4) * .14);
    dot(paint, crown.x + 1, crown.y + 4, crown.rx * .87, crown.ry * .82, rgb(base));
    for (const lobe of crown.lobes) {
      const lift = clamp((.54 - lobe.y / (crown.ry * 2)) * lobe.shade);
      const tint = blend(base, gold, lift * .77);
      dot(paint, crown.x + lobe.x, crown.y + lobe.y, lobe.r * 1.18, lobe.r * .49, rgba(tint, .97), lobe.angle * .45 - .35);
      if (lobe.shade > .8) dot(paint, crown.x + lobe.x + 2, crown.y + lobe.y - 3, 2.2, 1, rgba(gold, .46), lobe.angle);
    }
  }

  for (const grass of grasses) {
    const { x, y, h, angle, shade } = grass;
    if (!paint.isPointInPath(foreground, 1.2 * x, 1.2 * y) || paint.isPointInPath(river, 1.2 * x, 1.2 * y)) continue;
    paint.strokeStyle = rgba(blend(color('ground'), color('bank'), .21 + shade * .55), .72);
    paint.lineWidth = .45 + h * .033;
    paint.beginPath();
    paint.moveTo(x, y);
    paint.quadraticCurveTo(x - 1, y - h * .62, x + angle, y - h);
    paint.stroke();
  }
  const border = paint.createRadialGradient(603, 310, 235, 593, 315, 724);
  border.addColorStop(0, 'rgba(18,32,24,0)');
  border.addColorStop(1, 'rgba(12,22,16,.44)');
  paint.fillStyle = border;
  paint.fillRect(0, 0, viewWidth, viewHeight);
}

function resize() {
  const box = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 1.65);
  canvas.width = Math.max(1, Math.round(box.width * dpr));
  canvas.height = Math.max(1, Math.round(box.height * dpr));
  forceDraw = true;
}
new ResizeObserver(resize).observe(canvas);

function render(weather, time) {
  const key = ['light', 'precipitation', 'fog'].map((name) => Math.round(weather[name] * 42)).join(':');
  if (key !== lastKey) {
    lastKey = key;
    drawLandscape(weather);
  }
  const scale = Math.max(canvas.width / viewWidth, canvas.height / viewHeight);
  const x = Math.min(0, Math.max(canvas.width - viewWidth * scale, canvas.width * .52 - 715 * scale));
  const y = (canvas.height - viewHeight * scale) * .61;
  context.setTransform(scale, 0, 0, scale, x, y);
  context.drawImage(landscape, 0, 0, viewWidth, viewHeight);
  const still = motion.matches;
  const animationTime = still ? 0 : time;
  if (weather.precipitation > .008) {
    const n = Math.ceil(drops.length * weather.precipitation);
    context.lineWidth = .92;
    for (let i = 0; i < n; i++) {
      const drop = drops[i];
      const py = ((drop.y + animationTime * drop.speed) % (viewHeight + 65)) - 42;
      const px = ((drop.x + animationTime * (20 + weather.wind * 160)) % (viewWidth + 65)) - 30;
      context.strokeStyle = `rgba(213,234,239,${weather.precipitation * drop.opacity})`;
      context.beginPath();
      context.moveTo(px, py);
      context.lineTo(px + drop.length * (.22 + weather.wind * .76), py + drop.length);
      context.stroke();
    }
  }
  if (weather.fog > .22) {
    const alpha = (weather.fog - .22) * .14;
    const mist = context.createLinearGradient(0, 229, 0, 590);
    mist.addColorStop(0, 'rgba(213,226,218,0)');
    mist.addColorStop(.48, `rgba(213,226,218,${alpha})`);
    mist.addColorStop(1, 'rgba(213,226,218,0)');
    context.fillStyle = mist;
    context.fillRect(0, 229, viewWidth, 361);
  }
  for (const fleck of dust) {
    const px = (fleck.x + animationTime * (fleck.drift + weather.wind * 22)) % viewWidth;
    const yShift = Math.sin(animationTime * .6 + fleck.y) * 13;
    const opacity = .30 * weather.light * (1 - weather.precipitation) * (1 - weather.fog);
    dot(context, px, fleck.y + yShift, fleck.radius, fleck.radius, `rgba(255,235,165,${opacity})`);
  }
}

function drawSeed() {
  seedPaint.clearRect(0, 0, 112, 112);
  dot(seedPaint, 56, 56, 49, 49, '#2a3928');
  dot(seedPaint, 56, 79, 36, 8, '#18251f');
  if (seed.phase === 'resting') {
    dot(seedPaint, 58, 69, 17, 11, '#bd8b53', -.5);
    dot(seedPaint, 55, 66, 12, 5, '#efd798', -.58);
  } else {
    const height = 15 + 36 * clamp(seed.growth);
    seedPaint.strokeStyle = '#c3d88a';
    seedPaint.lineWidth = 4;
    seedPaint.lineCap = 'round';
    seedPaint.beginPath();
    seedPaint.moveTo(56, 79);
    seedPaint.quadraticCurveTo(49, 68 - height * .44, 58, 77 - height);
    seedPaint.stroke();
    dot(seedPaint, 47, 80 - height, 12 + seed.growth * 3, 5.4, '#93b86a', .48);
    dot(seedPaint, 67, 74 - height, 11 + seed.growth * 5, 6, '#d4d88c', -.44);
    if (seed.growth > .55) dot(seedPaint, 66, 66 - height, 11, 4.8, '#a9cf6a', -.7);
  }
}

document.addEventListener('visibilitychange', () => { frameTime = performance.now(); });

function frame(now) {
  // A visible tab can drop frames. Keep the weather/seed timeline on fixed simulation ticks.
  const dt = clamp((now - frameTime) / 1000, 0, 2);
  frameTime = now;
  if (!paused && !document.hidden) {
    frameAccumulator += dt;
    while (frameAccumulator >= step) {
      seed = advanceSeed(seed, machine.sample(simTime), step * speed);
      simTime += step;
      frameAccumulator -= step;
      updateTour();
    }
    active = machine.sample(simTime);
  }
  if (forceDraw || (!paused && now - lastDraw >= 32)) {
    updateMeasurements();
    render(active, simTime);
    drawSeed();
    lastDraw = now;
    forceDraw = false;
  }
  requestAnimationFrame(frame);
}

updateControls();
requestAnimationFrame(frame);
