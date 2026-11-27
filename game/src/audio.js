// Synthesised sound effects, no audio files: every sound is a few WebAudio
// oscillators and a noise burst, built fresh each call. Sound starts only after
// the player's first gesture (the browser's autoplay rule), and M toggles mute.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx === null) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx !== null && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = 0) {
    const audio = ensure();
    if (audio === null || muted) return;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    const start = audio.currentTime + when;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  function noise(dur, gain, lowpass) {
    const audio = ensure();
    if (audio === null || muted) return;
    const length = Math.floor(audio.sampleRate * dur);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const amp = audio.createGain();
    amp.gain.value = gain;
    source.connect(filter);
    filter.connect(amp);
    amp.connect(audio.destination);
    source.start();
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(280, 0.16, 'square', 0.08, 0, 560);
    },
    corn() {
      tone(880, 0.09, 'sine', 0.1);
      tone(1320, 0.12, 'sine', 0.08, 0.07);
    },
    wing() {
      tone(520, 0.1, 'triangle', 0.1, 0, 780);
      tone(780, 0.1, 'triangle', 0.1, 0.09, 1170);
      tone(1170, 0.16, 'triangle', 0.1, 0.18);
    },
    hay() {
      tone(330, 0.12, 'triangle', 0.09, 0, 440);
      tone(440, 0.14, 'triangle', 0.09, 0.1);
    },
    hit() {
      noise(0.22, 0.22, 900);
      tone(180, 0.25, 'sawtooth', 0.12, 0, 60);
    },
    zone() {
      tone(660, 0.12, 'sine', 0.08);
      tone(880, 0.18, 'sine', 0.08, 0.1);
    },
    caught() {
      tone(392, 0.22, 'sawtooth', 0.1, 0, 311);
      tone(311, 0.22, 'sawtooth', 0.1, 0.2, 233);
      tone(233, 0.45, 'sawtooth', 0.12, 0.4, 116);
    },
    escaped() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, index) => tone(freq, 0.22, 'triangle', 0.11, index * 0.12));
    },
  };
}
