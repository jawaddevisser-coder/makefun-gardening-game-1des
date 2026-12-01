// Synthesised WebAudio sounds: no audio files, everything is an oscillator or a
// burst of filtered noise. The context is created on the first user gesture only,
// and every call is safe when sound is muted or the context never started.
export function createAudio() {
  let context = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.25;
      master.connect(context.destination);
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, dur, type, slideTo, when = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + when;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.6, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + dur + 0.05);
    } catch {
      // A sound that cannot play is never worth breaking the game over.
    }
  }

  function noise(dur, filterFreq, when = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    try {
      const len = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const gain = ctx.createGain();
      gain.gain.value = 0.5;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(ctx.currentTime + when);
    } catch {
      // See tone(): never break the game for a sound.
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** A soft plip when a seed goes in. */
    plant() {
      tone(520, 0.12, 'sine', 340);
    },
    /** A patter of water when the can pours. */
    water() {
      noise(0.28, 1800);
      tone(880, 0.1, 'sine', 620, 0.05);
      tone(760, 0.1, 'sine', 540, 0.12);
    },
    /** A bright pop when a crop is picked. */
    harvest() {
      tone(660, 0.09, 'triangle', 990);
      tone(990, 0.12, 'triangle', 1320, 0.06);
    },
    /** A coin ding at the market stall. */
    sell() {
      tone(1180, 0.1, 'sine');
      tone(1560, 0.16, 'sine', null, 0.09);
    },
    /** A low night chime when the day ends. */
    night() {
      tone(392, 0.35, 'sine');
      tone(294, 0.5, 'sine', null, 0.22);
    },
    /** A short rising jingle when a new season begins. */
    season() {
      tone(523, 0.12, 'triangle');
      tone(659, 0.12, 'triangle', null, 0.1);
      tone(784, 0.2, 'triangle', null, 0.2);
    },
    /** A two-note error buzz for a move that cannot happen. */
    error() {
      tone(180, 0.14, 'square', 140);
    },
  };
}
