// Tumbleworks — Crash Lab: tiny synthesized sounds.
// One job: pop / thud / boom / chime from the Web Audio API, no audio files.
// Everything is guarded: a missing AudioContext (headless screenshots) is
// silence, never a crash.
export function makeAudio() {
  let ctx = null;
  let muted = false;
  let lastThud = 0;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    const ac = ensure();
    if (!ac || muted) return;
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      g.gain.setValueAtTime(gain, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(g).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // Sound is garnish; never break the game.
    }
  }

  return {
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    pop() {
      tone(520, 0.09, 'triangle', 0.12, 880);
    },
    thud(power) {
      const now = Date.now();
      if (now - lastThud < 90) return; // impacts come in bursts; one thud is enough
      lastThud = now;
      tone(90 + power * 60, 0.14, 'sine', 0.1 + power * 0.16, 45);
    },
    boom() {
      tone(70, 0.5, 'sawtooth', 0.2, 30);
      tone(50, 0.6, 'sine', 0.25, 28);
    },
    chime() {
      tone(660, 0.25, 'sine', 0.14);
      setTimeout(() => tone(880, 0.3, 'sine', 0.14), 120);
      setTimeout(() => tone(1320, 0.4, 'sine', 0.12), 260);
    },
    toggleMute() {
      muted = !muted;
    },
  };
}
