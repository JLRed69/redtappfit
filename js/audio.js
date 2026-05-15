// audio.js — Web Audio API sound effects

const GymAudio = (() => {
  let ctx = null;

  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, startTime, duration, gain = 0.35, type = 'sine') {
    const c = getCtx();
    const osc = c.createOscillator();
    const vol = c.createGain();
    const now = c.currentTime + startTime;

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    vol.gain.setValueAtTime(0, now);
    vol.gain.linearRampToValueAtTime(gain, now + 0.01);
    vol.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(vol);
    vol.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  // Short clean chime on each rep
  function playRep() {
    tone(1046.5, 0,    0.12, 0.28, 'sine'); // C6
    tone(1318.5, 0.05, 0.10, 0.15, 'sine'); // E6 overtone
  }

  // Ascending 4-note fanfare when set is complete
  function playSetComplete() {
    const notes = [
      { f: 523.25, t: 0.00 }, // C5
      { f: 659.25, t: 0.13 }, // E5
      { f: 783.99, t: 0.26 }, // G5
      { f: 1046.5, t: 0.39 }, // C6
    ];
    notes.forEach(({ f, t }) => tone(f, t, 0.30, 0.30, 'sine'));
    // Warm pad underneath
    tone(261.63, 0.00, 0.80, 0.10, 'triangle'); // C4
  }

  // Full workout complete — 8-note melody
  function playWorkoutComplete() {
    const seq = [
      { f: 523.25, t: 0.00 },
      { f: 659.25, t: 0.18 },
      { f: 783.99, t: 0.36 },
      { f: 1046.5, t: 0.54 },
      { f: 783.99, t: 0.72 },
      { f: 880.00, t: 0.90 },
      { f: 1046.5, t: 1.08 },
      { f: 1318.5, t: 1.26 },
    ];
    seq.forEach(({ f, t }) => tone(f, t, 0.25, 0.28, 'sine'));
    tone(261.63, 0, 1.8, 0.08, 'triangle');
  }

  // Soft tick for rest timer countdown
  function playTick() {
    tone(440, 0, 0.06, 0.15, 'square');
  }

  // Alert when rest is over
  function playRestEnd() {
    tone(880, 0.00, 0.15, 0.30, 'sine');
    tone(880, 0.20, 0.15, 0.30, 'sine');
  }

  // Unlock the audio context (call from first user interaction)
  function unlock() {
    getCtx();
  }

  return { playRep, playSetComplete, playWorkoutComplete, playTick, playRestEnd, unlock };
})();
