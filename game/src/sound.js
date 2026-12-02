// Tiny synthesized sounds: no audio files, just the Web Audio oscillator.
// The game stays silent until the player first interacts (browsers demand
// a gesture before audio), and M mutes everything.
let ctx = null;
let muted = false;

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function blip(freq, seconds, type = 'sine', gain = 0.08) {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ac.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + seconds);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + seconds);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

export const sound = {
  key() {
    blip(660, 0.05, 'square', 0.03);
  },
  correct() {
    blip(523, 0.12);
    setTimeout(() => blip(659, 0.12), 90);
    setTimeout(() => blip(784, 0.22), 180);
  },
  wrong() {
    blip(180, 0.18, 'sawtooth', 0.05);
  },
  tick() {
    blip(880, 0.04, 'square', 0.02);
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.25), i * 120));
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  isMuted() {
    return muted;
  },
};
