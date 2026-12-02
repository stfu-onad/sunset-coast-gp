// Sunset Coast Grand Prix — synthesized sound, no audio files.
// A sawtooth engine whose pitch follows speed, a filtered-noise skid,
// and short beeps for the countdown, laps and the finish.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let skidSrc = null;
  let skidGain = null;
  let muted = false;
  let started = false;

  function ensure() {
    if (started) return;
    started = true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 55;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
      const len = ctx.sampleRate * 1;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      skidSrc = ctx.createBufferSource();
      skidSrc.buffer = buf;
      skidSrc.loop = true;
      const skidFilter = ctx.createBiquadFilter();
      skidFilter.type = 'bandpass';
      skidFilter.frequency.value = 900;
      skidGain = ctx.createGain();
      skidGain.gain.value = 0;
      skidSrc.connect(skidFilter);
      skidFilter.connect(skidGain);
      skidGain.connect(ctx.destination);
      skidSrc.start();
    } catch {
      ctx = null;
    }
  }

  function beep(freq, dur, vol) {
    if (!ctx || muted) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {
      // Sound is garnish: never let it break the race.
    }
  }

  return {
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    engine(speedRatio, drifting) {
      if (!ctx || muted) return;
      try {
        engineOsc.frequency.value = 55 + speedRatio * 165;
        engineGain.gain.value = 0.028 + speedRatio * 0.035;
        skidGain.gain.value = drifting ? 0.05 : 0;
      } catch {
        // Ignore audio hiccups mid-race.
      }
    },
    countBeep(final) {
      beep(final ? 880 : 440, final ? 0.5 : 0.18, 0.12);
    },
    lapBeep() {
      beep(660, 0.12, 0.1);
      setTimeout(() => beep(990, 0.2, 0.1), 120);
    },
    finishBeep() {
      beep(523, 0.15, 0.12);
      setTimeout(() => beep(659, 0.15, 0.12), 150);
      setTimeout(() => beep(784, 0.35, 0.12), 300);
    },
  };
}
