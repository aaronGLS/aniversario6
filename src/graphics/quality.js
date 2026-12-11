/** @typedef {import('../config/visual.js').Profile | 'svg'} RenderProfile */
/** @type {Record<Exclude<RenderProfile, 'svg'>, RenderProfile>} */
const lighter = { high: 'standard', standard: 'light', light: 'svg' };

/** @param {number[]} samples @param {number} rank */
export function percentile(samples, rank) {
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * rank) - 1)] ?? 0;
}

/** @param {number[]} intervals */
export function medianFps(intervals) {
  const sorted = [...intervals].sort((a, b) => a - b);
  if (!sorted.length) return 0;
  const middle = Math.floor(sorted.length / 2);
  return 2000 / (sorted[middle] + sorted[Math.floor((sorted.length - 1) / 2)]);
}

export function createQuality() {
  /** @type {RenderProfile} */
  let profile = 'standard';
  let soft = false;
  let triedHigh = false;
  let firstSample = true;
  let tryingHigh = false;
  let warmup = 2000;
  let cooldown = 0;
  let slowWindows = 0;
  let windowMs = 0;
  let trialMs = 0;
  /** @type {number[]} */
  const intervals = [];
  /** @type {number[]} */
  const trialIntervals = [];
  /** @type {number[]} */
  const trialCosts = [];

  function interrupt() {
    windowMs = trialMs = slowWindows = 0;
    intervals.length = trialIntervals.length = trialCosts.length = 0;
  }

  /** @param {RenderProfile} next */
  function change(next) {
    profile = next;
    cooldown = 6000;
    interrupt();
    return profile;
  }

  return {
    interrupt,
    /** @param {boolean} value */
    setSoft(value) {
      if (soft === value || profile === 'svg') return profile;
      soft = value;
      tryingHigh = false;
      if (value) firstSample = false;
      return change(value ? 'light' : 'standard');
    },
    /** @param {number} interval @param {number} cost */
    sample(interval, cost) {
      if (profile === 'svg' || !(interval > 0)) return profile;
      if (warmup > 0) {
        warmup -= interval;
        return profile;
      }
      cooldown = Math.max(0, cooldown - interval);
      intervals.push(interval);
      windowMs += interval;
      if (tryingHigh || (firstSample && !soft)) {
        trialIntervals.push(interval);
        trialCosts.push(cost);
        trialMs += interval;
        if (trialMs >= 6000) {
          const fps = medianFps(trialIntervals);
          const fast = fps >= 55 && percentile(trialCosts, 0.95) < 6;
          firstSample = false;
          if (tryingHigh) {
            tryingHigh = false;
            if (fps < 50) return change('standard');
          } else if (!triedHigh && profile === 'standard' && fast && cooldown === 0) {
            triedHigh = tryingHigh = true;
            return change('high');
          }
          trialIntervals.length = trialCosts.length = 0;
        }
      }
      if (windowMs < 2000) return profile;
      const fps = medianFps(intervals);
      const p95 = percentile(intervals, 0.95);
      intervals.length = 0;
      windowMs = 0;
      const slow = profile === 'light' ? fps < 28 || p95 > 50 : fps < 45 || p95 > 33;
      slowWindows = slow ? slowWindows + 1 : 0;
      if (cooldown > 0 || slowWindows < 2) return profile;
      tryingHigh = firstSample = false;
      return change(lighter[profile]);
    },
  };
}
