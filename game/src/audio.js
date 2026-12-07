// Small WebAudio sounds, all synthesized — no audio files, nothing fetched. Every sound
// is guarded: if the browser has no audio, or the player has not interacted yet, the game
// simply plays silent.

let audioCtx = null;
let muted = false;

export function setMuted(v) { muted = !!v; }
export function isMuted() { return muted; }

function ctx() {
  if (audioCtx) return audioCtx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
    return audioCtx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, gain, when = 0, slideTo = 0) {
  const ac = ctx();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime + when);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + when + dur);
    g.gain.setValueAtTime(0.0001, ac.currentTime + when);
    g.gain.exponentialRampToValueAtTime(gain, ac.currentTime + when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + when + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(ac.currentTime + when);
    osc.stop(ac.currentTime + when + dur + 0.05);
  } catch {
    // Sound is garnish; a failure here never stops the game.
  }
}

/** Filtered noise: a band of noise swept through a biquad — wind, waves, thunder beds. */
function filteredNoise(dur, gain, freqFrom, freqTo, type = 'lowpass', when = 0) {
  const ac = ctx();
  if (!ac) return;
  try {
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freqFrom, ac.currentTime + when);
    filter.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), ac.currentTime + when + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, ac.currentTime + when);
    g.gain.exponentialRampToValueAtTime(gain, ac.currentTime + when + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + when + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start(ac.currentTime + when);
  } catch {
    // As below: sound is garnish.
  }
}

function noiseBurst(dur, gain, when = 0) {
  const ac = ctx();
  if (!ac) return;
  try {
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(g);
    g.connect(ac.destination);
    src.start(ac.currentTime + when);
  } catch {
    // As above.
  }
}

/** Play one named game sound. */
export function playSound(name) {
  if (!name || muted) return;
  const ac = ctx();
  if (ac && ac.state === 'suspended') {
    ac.resume().catch(() => {});
  }
  if (name === 'click') tone(660, 0.07, 'triangle', 0.12);
  else if (name === 'talk') tone(440, 0.09, 'sine', 0.08);
  else if (name === 'page') noiseBurst(0.18, 0.1);
  else if (name === 'locked') {
    tone(140, 0.12, 'square', 0.1);
    tone(110, 0.16, 'square', 0.1, 0.12);
  } else if (name === 'unlock') {
    tone(520, 0.08, 'triangle', 0.12);
    tone(780, 0.12, 'triangle', 0.12, 0.09);
    noiseBurst(0.12, 0.08, 0.05);
  } else if (name === 'pickup') tone(880, 0.1, 'triangle', 0.12, 0, 1320);
  else if (name === 'gull') {
    tone(1900, 0.12, 'sine', 0.1, 0, 1200);
    tone(2100, 0.1, 'sine', 0.08, 0.14, 1400);
  } else if (name === 'ignite') {
    noiseBurst(0.7, 0.14);
    tone(220, 0.8, 'sine', 0.1, 0, 440);
    tone(660, 0.5, 'triangle', 0.06, 0.2);
  } else if (name === 'horn') {
    tone(196, 0.9, 'sawtooth', 0.07);
    tone(294, 0.9, 'sawtooth', 0.05, 0.05);
  } else if (name === 'storm') {
    // A gust: noise swelling up through a rising band, then dying back.
    filteredNoise(2.4, 0.16, 300, 1400, 'bandpass');
    filteredNoise(2.4, 0.08, 120, 500, 'lowpass', 0.15);
  } else if (name === 'creak') {
    // Stair wood under a boot: a short descending groan with a knock.
    tone(180, 0.28, 'sawtooth', 0.05, 0, 90);
    tone(96, 0.1, 'square', 0.06, 0.24);
  } else if (name === 'waves') {
    // A slow swell: low noise breathing in and out.
    filteredNoise(3.2, 0.1, 500, 160, 'lowpass');
    filteredNoise(3.2, 0.05, 900, 300, 'bandpass', 0.4);
  } else if (name === 'thunder') {
    // Low rumble that rolls away, with a crack at the front.
    noiseBurst(0.16, 0.14);
    filteredNoise(2.8, 0.2, 220, 45, 'lowpass', 0.08);
    tone(52, 2.4, 'sine', 0.12, 0.08, 34);
  }
}
