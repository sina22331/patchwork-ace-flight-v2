// Patchwork Ace II — gentle procedural audio. Nothing plays until the
// player turns sound on (a click), so there is no autoplay surprise.
let ctx = null, master = null, padTimer = null, chordStep = 0;
const CHORDS = [
  [261.6, 329.6, 392.0], [220.0, 261.6, 329.6],
  [174.6, 220.0, 261.6], [196.0, 246.9, 293.7],
];
export function setSound(on) {
  if (on && !ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
  }
  if (!ctx) return false;
  if (on) {
    ctx.resume();
    if (!padTimer) { playPad(); padTimer = setInterval(playPad, 4200); }
  } else if (padTimer) {
    clearInterval(padTimer); padTimer = null;
    ctx.suspend();
  }
  return true;
}
function playPad() {
  if (!ctx || ctx.state !== "running") return;
  const chord = CHORDS[chordStep++ % CHORDS.length];
  for (const freq of chord) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = "sine"; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.11, ctx.currentTime + 1.4);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 4.4);
    osc.connect(gain); gain.connect(master);
    osc.start(); osc.stop(ctx.currentTime + 4.6);
  }
  // soft prop hum, a low triangle that breathes
  const hum = ctx.createOscillator(), hg = ctx.createGain();
  hum.type = "triangle"; hum.frequency.value = 82;
  hg.gain.setValueAtTime(0.012, ctx.currentTime);
  hg.gain.linearRampToValueAtTime(0.02, ctx.currentTime + 2);
  hg.gain.linearRampToValueAtTime(0.008, ctx.currentTime + 4.4);
  hum.connect(hg); hg.connect(master);
  hum.start(); hum.stop(ctx.currentTime + 4.6);
}
export function chime(step = 0) {
  if (!ctx || ctx.state !== "running") return;
  const notes = [523.3, 587.3, 659.3, 784.0, 880.0, 1046.5];
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = notes[Math.min(step, notes.length - 1)];
  gain.gain.setValueAtTime(0.16, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
  osc.connect(gain); gain.connect(master);
  osc.start(); osc.stop(ctx.currentTime + 1);
}
export function sprayNoise(on) {
  if (!ctx || ctx.state !== "running") return;
  if (on && !sprayNoise.node) {
    const len = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.4;
    const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass"; filter.frequency.value = 2400; filter.Q.value = 0.7;
    const gain = ctx.createGain(); gain.gain.value = 0.035;
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start();
    sprayNoise.node = { src, gain };
  } else if (!on && sprayNoise.node) {
    sprayNoise.node.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.25);
    const node = sprayNoise.node;
    setTimeout(() => { try { node.src.stop(); } catch (e) { /* already stopped */ } }, 320);
    sprayNoise.node = null;
  }
}
