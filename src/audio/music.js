/** @typedef {'idle' | 'starting' | 'playing' | 'paused' | 'blocked' | 'unavailable'} Status */
/** @typedef {Pick<import('../core/state.js').Settings, 'volume' | 'muted'>} Preferences */
/** @typedef {{context: AudioContext, analyser: AnalyserNode, gain: GainNode,
 * samples: Float32Array<ArrayBuffer>, source?: MediaElementAudioSourceNode}} Analysis */

/** @param {string | null} url @param {(status: Status) => void} onStatus */
export function createMusic(url, onStatus) {
  const listeners = new AbortController();
  /** @type {Status} */
  let status = 'idle';
  /** @type {Analysis | null} */
  let analysis = null;
  let analysisDisabled = typeof AudioContext !== 'function';
  let preferences = { volume: 0.35, muted: false };
  let intensity = 0;
  let attempt = 0;
  let disposed = false;
  let audio = url === null ? null : makeAudio();

  function makeAudio() {
    const media = new Audio();
    media.loop = true;
    media.preload = 'none';
    media.addEventListener('error', () => {
      if (audio !== media) return;
      attempt++;
      setStatus('unavailable');
    }, { signal: listeners.signal });
    return media;
  }

  /** @param {Status} next */
  function setStatus(next) {
    status = next;
    onStatus(next);
  }

  /** @param {Preferences} next */
  function setPreferences(next) {
    preferences = next;
    if (!audio) return;
    if (!analysis?.source) {
      audio.volume = next.volume;
      audio.muted = next.muted;
      return;
    }
    const time = analysis.context.currentTime;
    const param = analysis.gain.gain;
    param.cancelScheduledValues(time);
    param.setTargetAtTime(next.muted ? 0 : next.volume, time, 0.02);
  }

  /** @param {HTMLAudioElement} media */
  function release(media) {
    media.pause();
    if (media.hasAttribute('src')) {
      media.removeAttribute('src');
      media.load();
    }
  }

  function closeAnalysis() {
    const current = analysis;
    analysis = null;
    if (!current) return;
    current.source?.disconnect();
    current.analyser.disconnect();
    current.gain.disconnect();
    if (current.context.state !== 'closed') void current.context.close().catch(() => {});
  }

  function useDirectPlayback() {
    const routed = Boolean(analysis?.source);
    analysisDisabled = true;
    intensity = 0;
    closeAnalysis();
    if (!routed || disposed || !audio || !url) return;
    const time = audio.currentTime;
    attempt++;
    release(audio);
    audio = makeAudio();
    setPreferences(preferences);
    audio.src = url;
    if (Number.isFinite(time) && time > 0) audio.currentTime = time;
    if (status !== 'unavailable') setStatus('paused');
  }

  /** @param {HTMLAudioElement} media */
  function startAnalysis(media) {
    if (analysisDisabled) return;
    /** @type {AudioContext | undefined} */
    let context;
    try {
      if (!analysis) {
        context = new AudioContext();
        const analyser = context.createAnalyser();
        analyser.fftSize = 1024;
        const gain = context.createGain();
        analysis = { context, analyser, gain, samples: new Float32Array(analyser.fftSize) };
        analyser.connect(gain).connect(context.destination);
        context.addEventListener('statechange', () => {
          if (context?.state === 'closed' && context === analysis?.context) useDirectPlayback();
        }, { signal: listeners.signal });
      }
      const current = analysis;
      // Start the media element in the same gesture. Route it only after Web Audio is ready.
      void current.context.resume().then(() => {
        if (disposed || audio !== media || analysis !== current || current.source) return;
        current.gain.gain.value = preferences.muted ? 0 : preferences.volume;
        current.source = current.context.createMediaElementSource(media);
        current.source.connect(current.analyser);
        media.volume = 1;
        media.muted = false;
      }).catch(() => {
        if (analysis === current) useDirectPlayback();
      });
    } catch {
      if (context && !analysis) void context.close().catch(() => {});
      useDirectPlayback();
    }
  }

  return {
    setPreferences,
    play() {
      if (!audio || !url || disposed || status === 'playing' || status === 'starting' || status === 'unavailable') return;
      const media = audio;
      const current = ++attempt;
      setPreferences(preferences);
      if (!media.hasAttribute('src')) media.src = url;
      setStatus('starting');
      startAnalysis(media);
      if (attempt !== current) return;
      media.play().then(() => {
        if (current === attempt) setStatus('playing');
      }, (error) => {
        if (current === attempt) setStatus(error?.name === 'NotAllowedError' ? 'blocked' : 'unavailable');
      });
    },
    pause() {
      if (status !== 'playing' && status !== 'starting') return false;
      attempt++;
      audio?.pause();
      intensity = 0;
      setStatus('paused');
      return true;
    },
    /** @param {number} elapsed Milliseconds since the last visual frame. */
    sample(elapsed) {
      if (status !== 'playing' || preferences.muted || preferences.volume === 0 ||
        !analysis?.source || analysis.context.state !== 'running') {
        intensity = 0;
        return intensity;
      }
      const { analyser, samples } = analysis;
      analyser.getFloatTimeDomainData(samples);
      let energy = 0;
      for (const value of samples) energy += value * value;
      const target = Math.min(1, 4 * Math.sqrt(energy / samples.length)) * Math.sqrt(preferences.volume);
      const time = target > intensity ? 80 : 400;
      intensity += (target - intensity) * -Math.expm1(-elapsed / time);
      return intensity;
    },
    dispose() {
      disposed = true;
      attempt++;
      listeners.abort();
      if (audio) release(audio);
      closeAnalysis();
      audio = null;
    },
  };
}
