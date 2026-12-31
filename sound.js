// Small sounds made on the spot, silent until the visitor turns them on.
export function makeSound() {
  let ac, out, humGain, osc = [], noiseBuf, on = false;
  const start = () => {
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .6; const cp = ac.createDynamicsCompressor(); out.connect(cp); cp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * .25, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 720; humGain = ac.createGain(); humGain.gain.value = 0; lp.connect(humGain); humGain.connect(out);
    osc = [['sawtooth', 1], ['triangle', 2.01]].map(([type, m]) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = 70 * m; o.m = m; o.connect(lp); o.start(); return o; });
  };
  const tone = (a, b, d, g, type = 'sine', at = 0) => { const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(v); v.connect(out); o.start(t); o.stop(t + d + .02); };
  const noise = (f, q, d, g) => { const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noiseBuf; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b); b.connect(v); v.connect(out); s.start(t); s.stop(t + d + .02); };
  const bhoop = [0, 2, 4, 7, 9]; // the five notes of raag Bhoop
  const play = {
    grip: () => { noise(2600, 1.4, .035, .35); tone(760, 420, .05, .05, 'square'); }, place: () => { tone(170, 58, .16, .5); noise(420, .8, .07, .3); },
    knock: v => { tone(230, 80, .1, .42 * v); noise(700, .7, .05, .35 * v); }, bat: () => { tone(900, 330, .06, .5, 'triangle'); noise(1500, 1.2, .05, .7); },
    note: i => { const f = 196 * 2 ** ((bhoop[i % 5] + 12 * Math.floor(i / 5)) / 12); tone(f, f, .55, .22); tone(f * 2, f * 2, .3, .07, 'triangle'); }, yes: () => { tone(660, 660, .1, .12); tone(990, 990, .16, .1, 'sine', .07); }, no: () => tone(190, 130, .22, .16, 'square') };
  return {
    get on() { return on; }, toggle() { if (!ac) start(); on = !on; ac.resume(); if (!on) humGain.gain.setTargetAtTime(0, ac.currentTime, .03); else play.yes(); return on; }, fx(n, v = 1) { if (on) play[n]?.(v); },
    servo(s) { if (!on) return; const t = ac.currentTime; humGain.gain.setTargetAtTime(Math.min(.045, s * .0075), t, .05); osc.forEach(o => o.frequency.setTargetAtTime((62 + Math.min(150, s * 17)) * o.m, t, .06)); }, hush() { if (ac) humGain.gain.setTargetAtTime(0, ac.currentTime, .05); },
  };
}
