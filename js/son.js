/* ==========================================================================
   VEILLEURS III · sons
   Tout est fabriqué par le navigateur : aucun fichier audio. Un compresseur en
   sortie évite que dix explosions d'affilée fassent saturer.
   ========================================================================== */
var SETTINGS = { vol: 0.5, ambient: true, musique: true };
const SND = (function () {
  'use strict';
  let ac = null, out = null, bruit = null, brun = null, salle = null, amb = null; const last = {};
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = SETTINGS.vol * 0.9; const k = ac.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 5; out.connect(k); k.connect(ac.destination);
      const mk = (s, f) => { const b = ac.createBuffer(1, ac.sampleRate * s, ac.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; v = f ? (v + 0.02 * w) / 1.02 : w; d[i] = f ? v * 3.5 : w; } return b; }; bruit = mk(2, 0); brun = mk(3, 1);
      const r = ac.createBuffer(2, ac.sampleRate * 1.9, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = r.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); } const conv = ac.createConvolver(); conv.buffer = r; salle = ac.createGain(); salle.gain.value = 0.22; salle.connect(conv); conv.connect(out);
      if (SETTINGS.ambient) ambient(true); if (SETTINGS.musique) musique(true);
    } catch (e) { ac = null; }
  }
  const vol = v => { if (out) out.gain.value = v * 0.9; };
  function env(g, t, a, d, p) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function ton(f, d, type, p, f2, r, e, att) { const t = ac.currentTime + (r || 0), o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, att || 0.004, d, p || 0.2); o.connect(g); g.connect(out); if (e) g.connect(salle); o.start(t); o.stop(t + d + 0.1); }
  function souffle(d, p, f, q, type, r, f2, e, b, att) { const t = ac.currentTime + (r || 0), s = ac.createBufferSource(), k = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b ? brun : bruit; s.loop = true; k.type = type || 'lowpass'; k.frequency.setValueAtTime(f || 1200, t); if (f2) k.frequency.exponentialRampToValueAtTime(f2, t + d); k.Q.value = q || 0.7; env(g, t, att || 0.003, d, p || 0.2); s.connect(k); k.connect(g); g.connect(out); if (e) g.connect(salle); s.start(t, Math.random()); s.stop(t + d + 0.1); }
  function ambient(on) {   // la pluie, le vent, un fond grave
    if (!ac) return; if (on && !amb) {
      const g = ac.createGain(); g.gain.value = 0.0001; g.connect(out); g.gain.linearRampToValueAtTime(1, ac.currentTime + 2.5); const N = [], voie = (b, type, f, q, v) => { const s = ac.createBufferSource(), k = ac.createBiquadFilter(), h = ac.createGain(); s.buffer = b; s.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q; h.gain.value = v; s.connect(k); k.connect(h); h.connect(g); s.start(0, Math.random()); N.push(s); return h; };
      voie(bruit, 'highpass', 3800, 0.3, 0.016); voie(bruit, 'bandpass', 1500, 0.4, 0.020); const v = voie(brun, 'lowpass', 260, 0.6, 0.10); const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 0.09; lg.gain.value = 0.05; l.connect(lg); lg.connect(v.gain); l.start(); N.push(l);
      [41.2, 61.7, 82.6].forEach((f, i) => { const o = ac.createOscillator(), h = ac.createGain(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = f; h.gain.value = [0.020, 0.012, 0.007][i]; o.connect(h); h.connect(g); o.start(); N.push(o); }); amb = { g, N };
    } else if (!on && amb) { const a = amb; amb = null; a.g.gain.linearRampToValueAtTime(0.0001, ac.currentTime + 1.5); setTimeout(() => a.N.forEach(n => { try { n.stop(); } catch (e) { /* déjà arrêté */ } }), 1800); }
  }
  // une nappe d'orgue lente, quatre accords en ré mineur, une cloche lointaine de temps en temps
  const ACC = [[73.4, 146.8, 220, 349.2], [58.3, 116.5, 233.1, 293.7], [49, 98, 233.1, 392], [55, 110, 277.2, 329.6]]; let mus = null;
  function nappe(f, t, d, p) { const g = ac.createGain(), k = ac.createBiquadFilter(); k.type = 'lowpass'; k.frequency.value = 760; k.Q.value = 0.4; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(p, t + d * 0.32); g.gain.linearRampToValueAtTime(p * 0.8, t + d * 0.62); g.gain.linearRampToValueAtTime(0.0001, t + d); k.connect(g); g.connect(mus.g); [[1, 'triangle', 0.7], [1.004, 'triangle', 0.5], [2.003, 'sine', 0.28], [3, 'sine', 0.10]].forEach(([m, type, a]) => { const o = ac.createOscillator(), h = ac.createGain(); o.type = type; o.frequency.value = f * m; h.gain.value = a; o.connect(h); h.connect(k); o.start(t); o.stop(t + d + 0.1); }); }
  function mesure() { if (!mus || ac.state !== 'running') return; if (mus.t < ac.currentTime) mus.t = ac.currentTime + 0.1; while (mus.t < ac.currentTime + 1.2) { const A = ACC[mus.n % 4]; A.forEach((f, i) => nappe(f, mus.t, 12.5, [0.060, 0.040, 0.026, 0.017][i])); if (mus.n % 3 === 2) { const f = A[3] * 2, t = mus.t + 3 - ac.currentTime; ton(f, 3.2, 'sine', 0.010, 0, t, 1, 0.01); ton(f * 2.4, 1.6, 'sine', 0.004, 0, t, 1, 0.01); } mus.t += 9; mus.n++; } }
  function musique(on) { if (!ac) return; if (on && !mus) { const g = ac.createGain(); g.gain.value = 1; g.connect(out); g.connect(salle); mus = { g, n: 0, t: ac.currentTime + 1.5 }; mus.h = setInterval(mesure, 400); } else if (!on && mus) { const m = mus; mus = null; clearInterval(m.h); m.g.gain.setTargetAtTime(0.0001, ac.currentTime, 0.7); setTimeout(() => m.g.disconnect(), 4000); } }
  const cloche = (f, p, d, r) => [[1, 1], [2.0, 0.5], [2.4, 0.36], [3.0, 0.22], [4.5, 0.12], [0.5, 0.55]].forEach(([k, a]) => ton(f * k, d / Math.sqrt(k), 'sine', p * a, 0, r, 1, 0.006));
  const JEU = {
    gun(l) { souffle(0.045, 0.17, l >= 4 ? 1500 : 2300, 0.9, 'bandpass', 0, 500); ton(l >= 4 ? 105 : 150, 0.06, 'triangle', 0.15, 48); souffle(0.10, 0.035, 700, 0.6, 'lowpass', 0.02, 0, 1); },
    snipe() { souffle(0.10, 0.26, 2600, 1.2, 'bandpass', 0, 400, 1); ton(170, 0.14, 'triangle', 0.20, 42, 0, 1); souffle(0.5, 0.05, 900, 0.6, 'bandpass', 0.05, 300, 1); },
    gauss() { ton(240, 0.32, 'sawtooth', 0.05, 1900); souffle(0.30, 0.22, 3600, 2, 'bandpass', 0.03, 500, 1); ton(70, 0.4, 'sine', 0.24, 32, 0.03, 1); },
    mortar(l) { ton(l >= 4 ? 78 : 98, 0.30, 'sine', 0.42, 34, 0, 1); souffle(0.20, 0.24, 620, 0.7, 'lowpass', 0, 120, 1); souffle(0.03, 0.12, 2600, 1, 'bandpass'); },
    boom(b) { const k = Math.min(5, b || 1); souffle(0.55 + k * 0.12, 0.42, 900, 0.7, 'lowpass', 0, 70, 1); ton(62, 0.5 + k * 0.05, 'sine', 0.40, 25, 0, 1); souffle(0.9 + k * 0.1, 0.10, 300, 0.6, 'lowpass', 0.08, 60, 1, 1); souffle(0.04, 0.16, 3000, 0.8, 'bandpass'); },
    tesla(l) { souffle(0.13, 0.17, 4600, 3, 'bandpass', 0, 1400, 1); ton(1300, 0.09, 'sawtooth', 0.045, 160); souffle(0.05, 0.12, 7000, 1, 'highpass', 0.03); if (l >= 4) souffle(0.35, 0.06, 900, 0.8, 'lowpass', 0.02, 120, 1); },
    foudre() { souffle(0.10, 0.4, 5200, 1, 'bandpass', 0, 900, 1); souffle(0.9, 0.24, 500, 0.6, 'lowpass', 0.03, 60, 1); },
    phare() { ton(1180, 0.20, 'sine', 0.035, 0, 0, 1); ton(1770, 0.26, 'sine', 0.018, 0, 0.02, 1); souffle(0.12, 0.03, 5200, 2, 'bandpass'); },
    kill() { souffle(0.09, 0.10, 900 + Math.random() * 700, 1.4, 'bandpass', 0, 260); souffle(0.05, 0.06, 3200, 2, 'bandpass', 0.02); ton(130 + Math.random() * 50, 0.08, 'triangle', 0.06, 60); },
    build() { souffle(0.10, 0.28, 420, 0.8, 'lowpass', 0, 120, 1); [0, 0.13, 0.26].forEach(r => { ton(1450 + Math.random() * 200, 0.10, 'triangle', 0.045, 0, r + 0.1, 1); souffle(0.03, 0.14, 3400, 3, 'bandpass', r + 0.1, 0, 1); }); },
    upgrade(l) { souffle(0.9, 0.20, 240, 0.8, 'lowpass', 0, 900, 1, 1, 0.3); [0, 0.16, 0.32].forEach(r => { souffle(0.04, 0.22, 2900, 3, 'bandpass', r, 0, 1); ton(1700, 0.14, 'triangle', 0.05, 0, r, 1); }); const f = [131, 147, 165, 196, 220, 262][l - 1] || 131; cloche(f, l >= 4 ? 0.13 : 0.08, l >= 4 ? 2.6 : 1.5, 0.5); if (l >= 4) { [1, 1.5, 2].forEach((k, i) => ton(f * k, 1.6, 'sawtooth', 0.018, 0, 0.55 + i * 0.02, 1, 0.25)); } },
    sell() { souffle(0.35, 0.22, 500, 0.7, 'lowpass', 0, 140, 1); ton(620, 0.08, 'triangle', 0.05, 0, 0.05); ton(410, 0.12, 'triangle', 0.05, 0, 0.13); },
    wave() { cloche(98, 0.17, 3.4); cloche(98, 0.14, 3.2, 1.05); souffle(1.8, 0.07, 240, 0.8, 'lowpass', 0, 130, 1, 1, 0.5); },
    boss() { ton(46, 2.6, 'sawtooth', 0.13, 38, 0, 1, 0.3); ton(69, 2.4, 'sawtooth', 0.07, 57, 0.1, 1, 0.3); souffle(2.2, 0.3, 160, 0.9, 'lowpass', 0, 60, 1, 1, 0.4); cloche(73, 0.18, 4, 0.3); },
    leak() { cloche(185, 0.15, 2.2); ton(92, 0.9, 'sawtooth', 0.06, 60, 0, 1); }, win() { [196, 247, 294, 392].forEach((f, i) => cloche(f, 0.12, 3.6, i * 0.34)); [98, 147, 196, 247].forEach((f, i) => ton(f, 4.2, 'triangle', 0.045, 0, 0.6 + i * 0.05, 1, 0.9)); },
    lose() { [147, 139, 110, 73].forEach((f, i) => cloche(f, 0.14, 3.2, i * 0.6)); souffle(3.4, 0.24, 200, 0.7, 'lowpass', 0.3, 40, 1, 1, 0.8); }, click() { souffle(0.018, 0.10, 2400, 2, 'bandpass'); ton(720, 0.03, 'triangle', 0.03); }, error() { ton(130, 0.13, 'square', 0.035, 95); souffle(0.06, 0.08, 500, 1, 'lowpass'); },
    coin() { ton(1180, 0.08, 'triangle', 0.04, 0, 0, 1); ton(1570, 0.14, 'triangle', 0.035, 0, 0.05, 1); }, rail() { [0, 0.07].forEach(r => { souffle(0.03, 0.16, 2600, 4, 'bandpass', r, 0, 1); ton(980, 0.12, 'triangle', 0.04, 0, r, 1); }); }, vapeur() { souffle(0.7, 0.16, 5200, 0.7, 'bandpass', 0, 1800, 1, 0, 0.05); },
    power(k) { if (k === 'barrage') for (let i = 0; i < 5; i++) { ton(1500 - i * 50, 0.6, 'sine', 0.035, 320, i * 0.22, 1, 0.05); } else if (k === 'barricade') { souffle(0.3, 0.3, 420, 0.8, 'lowpass', 0, 110, 1); ton(110, 0.2, 'triangle', 0.14, 60, 0.05); } else { ton(150, 0.7, 'sawtooth', 0.05, 1500, 0, 1); souffle(0.6, 0.16, 3000, 2, 'bandpass', 0.1, 6000, 1); } },
    web() { souffle(0.25, 0.10, 1400, 5, 'bandpass', 0, 260, 1); }, stomp() { ton(44, 0.8, 'sine', 0.42, 24, 0, 1); souffle(0.7, 0.30, 260, 0.7, 'lowpass', 0, 60, 1, 1); }, tonnerre(r) { souffle(0.25, 0.10, 1600, 0.6, 'lowpass', r, 300, 1); souffle(3.6, 0.42, 260, 0.6, 'lowpass', r + 0.05, 45, 1, 1, 0.12); souffle(2.2, 0.22, 130, 0.8, 'lowpass', r + 1.1, 40, 1, 1, 0.5); },
  };
  const GAP = { gun: 0.055, snipe: 0.09, gauss: 0.1, tesla: 0.08, kill: 0.06, boom: 0.09, phare: 0.14, mortar: 0.09, foudre: 0.2, coin: 0.05 };
  function sfx(n, a) { if (!ac || SETTINGS.vol <= 0 || ac.state !== 'running') return; const t = ac.currentTime; if (GAP[n] && last[n] && t - last[n] < GAP[n]) return; last[n] = t; try { if (JEU[n]) JEU[n](a); } catch (e) { /* son ignoré */ } }
  return { init, sfx, vol, ambient, musique, get on() { return !!ac; } };
})();
