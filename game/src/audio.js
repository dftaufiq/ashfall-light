// Procedural sound: every effect is a short WebAudio oscillator phrase.
// No audio files, no network. Audio starts only after a user gesture.

export function createAudio() {
  const audio = { context: null, muted: false };

  function ensure() {
    if (audio.context) return audio.context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      audio.context = new Ctor();
    } catch {
      return null;
    }
    return audio.context;
  }

  // A single tone: frequency slides from `from` to `to` over `seconds`.
  function tone(from, to, seconds, type, gain) {
    if (audio.muted) return;
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') return;
    try {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), ctx.currentTime + seconds);
      amp.gain.setValueAtTime(gain, ctx.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + seconds + 0.02);
    } catch {
      // Sound is garnish; a failure must never stop the game.
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      audio.muted = !audio.muted;
      return audio.muted;
    },
    get muted() {
      return audio.muted;
    },
    // Catch pitch climbs with the combo, so a streak sounds like a streak.
    catchEmber(combo, golden) {
      const base = golden ? 740 : 520 + Math.min(combo, 20) * 18;
      tone(base, base * 1.5, 0.12, 'sine', 0.16);
      if (golden) tone(1180, 1760, 0.18, 'triangle', 0.1);
    },
    wraithHit() {
      tone(220, 55, 0.45, 'sawtooth', 0.2);
    },
    waveClear(wave) {
      [523, 659, 784, 1046].forEach((freq, i) => {
        setTimeout(() => tone(freq, freq, 0.16, 'triangle', 0.14), i * 90);
      });
    },
    powerup() {
      tone(880, 1320, 0.2, 'sine', 0.14);
    },
    gameOver() {
      [392, 330, 262, 196].forEach((freq, i) => {
        setTimeout(() => tone(freq, freq * 0.94, 0.3, 'triangle', 0.14), i * 160);
      });
    },
    dash() {
      tone(300, 900, 0.1, 'sine', 0.07);
    },
  };
}
