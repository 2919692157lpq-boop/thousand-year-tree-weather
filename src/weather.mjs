// Standalone game-design sample. These are illustrative values, not climate data.
export const PRESETS = Object.freeze({
  clear: Object.freeze({ light: 0.92, wetness: 0.12, precipitation: 0, fog: 0.08, wind: 0.18, temperature: 24 }),
  rain: Object.freeze({ light: 0.36, wetness: 0.88, precipitation: 0.92, fog: 0.36, wind: 0.68, temperature: 15 }),
  fog: Object.freeze({ light: 0.56, wetness: 0.55, precipitation: 0, fog: 0.85, wind: 0.27, temperature: 12 }),
});

function preset(name) {
  if (!Object.hasOwn(PRESETS, name)) throw new RangeError(`Unknown weather preset: ${name}`);
  return PRESETS[name];
}

function nonnegative(value, label) {
  if (!Number.isFinite(value) || value < 0) throw new RangeError(`${label} must be finite and nonnegative`);
  return value;
}

function normalized(value, label) {
  if (!Number.isFinite(value) || value < 0 || value > 1) throw new RangeError(`${label} must be in [0, 1]`);
  return value;
}

const channels = Object.keys(PRESETS.clear);

/** Sample the current transition at an absolute time in seconds. */
export class WeatherMachine {
  #origin;
  #target;
  #start = 0;
  #duration = 0;

  constructor(initial = 'clear') {
    this.#origin = this.#target = preset(initial);
  }

  sample(nowSeconds) {
    const elapsed = nonnegative(nowSeconds, 'Sample time') - this.#start;
    if (elapsed < 0) return { ...this.#origin };
    if (elapsed >= this.#duration) return { ...this.#target };
    const u = elapsed / this.#duration;
    const weight = u * u * (3 - 2 * u);
    const snapshot = {};
    for (const channel of channels) {
      const from = this.#origin[channel];
      snapshot[channel] = from + (this.#target[channel] - from) * weight;
    }
    return snapshot;
  }

  /** Start at the visible vector. A duration of zero is an intentional cut. */
  retarget(name, nowSeconds, durationSeconds = 3) {
    const target = preset(name);
    nonnegative(nowSeconds, 'Transition time');
    nonnegative(durationSeconds, 'Transition duration');
    if (nowSeconds < this.#start) throw new RangeError('Transition commands must be time ordered');
    this.#origin = this.sample(nowSeconds);
    this.#target = target;
    this.#start = nowSeconds;
    this.#duration = durationSeconds;
  }
}

const germinationHydration = 0.46;
const saplingProgress = 0.60;
const phases = new Set(['resting', 'germinated', 'sapling']);

function waterIntegral(initial, equilibrium, rate, seconds) {
  const exponent = rate * seconds;
  const initialTime = -Math.expm1(-exponent) / rate;
  // Near zero, evaluate the difference with its Taylor series to avoid cancellation.
  const settledTime = exponent < 1e-4
    ? seconds * exponent * (0.5 - exponent / 6 + exponent * exponent / 24)
    : seconds - initialTime;
  return initial * initialTime + equilibrium * settledTime;
}

/** Advance a seed with constant weather during this step. Does not mutate inputs. */
export function advanceSeed(state, weather, dtSeconds) {
  let { phase, hydration, lightDose, growth } = state;
  if (!phases.has(phase)) throw new RangeError(`Unknown seed phase: ${phase}`);
  normalized(hydration, 'Hydration');
  normalized(lightDose, 'Light dose');
  normalized(growth, 'Growth');
  const light = normalized(weather.light, 'Light');
  const wetness = normalized(weather.wetness, 'Wetness');
  const precipitation = normalized(weather.precipitation, 'Precipitation');
  const seconds = nonnegative(dtSeconds, 'Seed step');
  if (seconds === 0) return { phase, hydration, lightDose, growth };

  const recharge = 0.025 * wetness + 0.095 * precipitation;
  const drying = 0.012 + 0.028 * light;
  const rate = recharge + drying;
  const equilibrium = recharge / rate;
  let initial = hydration;
  hydration += (equilibrium - hydration) * -Math.expm1(-rate * seconds);
  let activeSeconds = seconds;

  if (phase === 'resting') {
    if (initial < germinationHydration) {
      if (hydration < germinationHydration || equilibrium <= germinationHydration) {
        return { phase, hydration, lightDose, growth };
      }
      const crossingTime = Math.log1p((germinationHydration - initial) / (equilibrium - germinationHydration)) / rate;
      activeSeconds = Math.max(0, seconds - crossingTime);
      initial = germinationHydration;
    }
    phase = 'germinated';
  }

  const wetSeconds = waterIntegral(initial, equilibrium, rate, activeSeconds);
  lightDose = Math.min(1, lightDose + light * wetSeconds / 12);
  growth = Math.min(1, growth + (0.20 + 0.80 * light) * wetSeconds / 9);
  if (growth >= saplingProgress) phase = 'sapling';
  return { phase, hydration, lightDose, growth };
}
