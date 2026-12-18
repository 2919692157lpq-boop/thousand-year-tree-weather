import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceSeed, PRESETS, WeatherMachine } from '../src/weather.mjs';

const seed = Object.freeze({ phase: 'resting', hydration: 0, lightDose: 0, growth: 0 });

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} differs from ${expected}`);
}

test('sampled weather follows smoothstep, lands exactly and can intentionally cut', () => {
  const weather = new WeatherMachine();
  weather.retarget('rain', 10, 4);
  assert.deepEqual(weather.sample(9), PRESETS.clear);
  assert.deepEqual(weather.sample(10), PRESETS.clear);
  close(weather.sample(11).light, PRESETS.clear.light + (PRESETS.rain.light - PRESETS.clear.light) * 0.15625);
  close(weather.sample(12).temperature, 19.5);
  assert.deepEqual(weather.sample(14), PRESETS.rain);
  const snapshot = weather.sample(15);
  snapshot.light = 1;
  assert.deepEqual(weather.sample(15), PRESETS.rain);
  weather.retarget('fog', 15, 0);
  assert.deepEqual(weather.sample(15), PRESETS.fog);
});

test('rain interrupted by fog and then clear has no channel jumps', () => {
  const weather = new WeatherMachine();
  weather.retarget('rain', 0, 4);
  const halfway = weather.sample(2);
  weather.retarget('fog', 2, 4);
  assert.deepEqual(weather.sample(2), halfway);
  const interrupted = weather.sample(3);
  weather.retarget('clear', 3, 2);
  assert.deepEqual(weather.sample(3), interrupted);
  for (const channel of Object.keys(interrupted)) {
    assert.ok(Math.abs(weather.sample(3.001)[channel] - interrupted[channel]) < 0.001);
  }
  assert.deepEqual(weather.sample(5), PRESETS.clear);
});

test('frozen rain gives the same seed result when the germination step is subdivided', () => {
  const full = advanceSeed(seed, PRESETS.rain, 18);
  let stepped = seed;
  for (let i = 0; i < 1080; i++) stepped = advanceSeed(stepped, PRESETS.rain, 1 / 60);
  assert.equal(full.phase, 'germinated');
  assert.equal(stepped.phase, full.phase);
  close(stepped.hydration, full.hydration);
  close(stepped.lightDose, full.lightDose);
  close(stepped.growth, full.growth);
});

test('sun alone cannot germinate a dry seed, while rain hydrates and growth caps', () => {
  assert.deepEqual(advanceSeed(seed, PRESETS.rain, 0), seed);
  const dry = advanceSeed(seed, PRESETS.clear, 1000);
  assert.equal(dry.phase, 'resting');
  assert.equal(dry.growth, 0);
  assert.equal(dry.lightDose, 0);
  const wet = advanceSeed(seed, PRESETS.rain, 7);
  assert.equal(wet.phase, 'germinated');
  assert.ok(wet.hydration > 0.46);
  assert.ok(wet.growth > 0);
  const grown = advanceSeed(wet, PRESETS.clear, 1000);
  assert.equal(grown.phase, 'sapling');
  assert.equal(grown.growth, 1);
  assert.equal(grown.lightDose, 1);
  assert.ok(grown.hydration < wet.hydration);
});

test('same fixed-tick weather commands and initial seed replay deterministically', () => {
  function replay() {
    const machine = new WeatherMachine();
    let state = seed;
    for (let tick = 0; tick < 1200; tick++) {
      const now = tick / 60;
      if (tick === 45) machine.retarget('fog', now, 2);
      if (tick === 90) machine.retarget('rain', now, 3);
      if (tick === 900) machine.retarget('clear', now, 2);
      state = advanceSeed(state, machine.sample(now), 1 / 60);
    }
    return state;
  }
  const state = replay();
  assert.equal(state.phase, 'germinated');
  assert.ok(state.growth > 0 && state.growth < 1);
  assert.deepEqual(replay(), state);
});

test('invalid input and out-of-order changes are rejected without corrupting state', () => {
  assert.throws(() => new WeatherMachine('constructor'), RangeError);
  const machine = new WeatherMachine();
  machine.retarget('rain', 2, 4);
  const before = machine.sample(3);
  assert.throws(() => machine.retarget('clear', 1), RangeError);
  assert.throws(() => machine.retarget('fog', 3, -1), RangeError);
  assert.throws(() => machine.sample(NaN), RangeError);
  assert.deepEqual(machine.sample(3), before);
  assert.throws(() => advanceSeed(seed, PRESETS.rain, -1), RangeError);
  assert.throws(() => advanceSeed(seed, { ...PRESETS.clear, light: Infinity }, 1), RangeError);
  assert.throws(() => advanceSeed({ ...seed, hydration: 1.1 }, PRESETS.rain, 1), RangeError);
});
