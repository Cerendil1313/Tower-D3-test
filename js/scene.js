/* ==========================================================================
   VEILLEURS III · la scène
   Traduit l'état du jeu (tourelles, machines, wagons, ennemis…) en images, en
   lumières et en effets pour le moteur gl.js, puis pose par-dessus les aides
   de jeu (portées, tracés, jauges) sur une toile 2D.
   Images : assets/<nom>.webp (couleur) et <nom>_g.webp (matière, relief, hauteur).
   ========================================================================== */
var R3 = (function () {
  'use strict';
  const V = VEIL, C = V3.C, MT = V3.MT, NUIT = V3.NUIT, SOC = V3.SOC, EN = V.ENEMIES, key = V3.key, hyp = Math.hypot, TAU = Math.PI * 2, { SE, KZ } = GL3, U = 32;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, k) => a + (b - a) * k, rd = (a, b) => a + Math.random() * (b - a), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const h1 = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const X0 = -14, X1 = 1614, S0 = -84, S1 = 672;                       // fenêtre de jeu, en px logiques d'écran
  const PONT = { 1: 0.27, 2: 0.31, 3: 0.66, 4: 0.74, 5: 0.93, 6: 0.82 };
  const COL = { f: '#c98a55', c: '#8f97ad', u: '#e8804a', a: '#a9cbe4', b: '#ecc250', v: '#b594ff' };
  const LCOL = ['#e6b450', '#58b7c9', '#df6f5a', '#9cc468', '#bd8fe2', '#dcd3bb', '#6b93dc', '#d97fae', '#74c9a0', '#c9a27a'];
  const lcol = L => LCOL[(L.n - 1) % LCOL.length];
  const rgb = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2)), LRGB = LCOL.map(rgb);
  // couleurs de lumière par famille
  const L_ = { gun: [1, 0.52, 0.18], mortar: [1, 0.26, 0.07], tesla: [0.22, 0.58, 1], phare: [1, 0.82, 0.46], brume: [0.42, 0.14, 1], feu: [1, 0.36, 0.08], blanc: [1, 0.95, 0.85] };
  const R = { s: 1, ox: 0, oy: 0, z: 1, cx: 800, cy: 294, time: 0, ta: 0, pad: { l: 0, r: 0, t: 0, b: 0 }, q: 1, qmax: 1, aube: 0, pluie: 1, COL, lcol, pin: null, way: null, opt: { secousse: true, eclairs: true, sang: true }, stats: {} };

  /* ---------------- images : gardées comprimées, préparées à la demande ---------------- */
  let META = {}; const IM = {}, DIR = 'assets/';
  const existe = n => !!META[n];
  async function lire(url) { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return r.blob(); }
  function tex(n) { const o = IM[n]; if (!o) return null; if (o.t) return o; if (!o.p) o.p = prepare(o, n); return null; }
  async function prepare(o, n) {
    try {
      const opt = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, L = await Promise.all(o.b.map(b => createImageBitmap(b, opt)));
      const mip = n.slice(0, 5) !== 'carte'; o.W = L[0].width; o.H = L[0].height; const t = { c: GL3.texture(L[0], mip) }; if (L[1]) t.g = GL3.texture(L[1], mip); L.forEach(i => i.close && i.close()); o.t = t;
    } catch (e) { o.err = e; }
    return o;
  }
  const veut = L => Promise.all(L.filter(n => IM[n]).map(n => IM[n].t ? 1 : (IM[n].p || (IM[n].p = prepare(IM[n], n)))));
  R.veut = veut; R.existe = existe;
  const nomT = (t, l, s) => { const v = l >= 4 ? s || 'A' : ''; const f = t === 'tesla' || (t === 'phare' && v === 'B'); return f ? ['b_' + t + l + v, null] : ['b_' + t + l, 't_' + t + l + v]; };
  R.charge = async suivi => {
    META = await (await fetch(DIR + 'meta.json')).json(); R.meta = META; const N = Object.keys(META).filter(n => n !== 'carte').concat(['carte']), J = []; let fait = 0;
    N.forEach(n => { IM[n] = { b: [] }; J.push([n, 0, n + '.webp'], [n, 1, n + '_g.webp']); }); IM.carte_becs = { b: [] }; IM.carte_aube = { b: [] }; J.push(['carte_becs', 0, 'carte_becs.webp'], ['carte_aube', 0, 'carte_aube.webp']);
    const tot = J.length, suite = async () => { for (let j; (j = J.shift());) { let k = 0; for (;;) try { IM[j[0]].b[j[1]] = await lire(DIR + j[2]); break; } catch (e) { if (++k > 2) { if (j[0].startsWith('carte')) throw e; IM[j[0]] = null; break; } await new Promise(r => setTimeout(r, 300 * k)); } suivi && suivi(++fait / tot); } };
    await Promise.all(Array.from({ length: 8 }, suite)); for (const n in IM) if (!IM[n]) delete IM[n];
    await veut(['carte', 'carte_becs', 'carte_aube', 'r_rails', 'r_wagon', 'r_charge', 'r_tas', 'r_epaves', 'r_lanterne', 'r_socle_n', 'r_socle_b', 'r_socle_v', 'r_socle_r', 'r_molette', 'r_roue', 'r_pignon', 'r_outils', 'r_signes', 'r_cloche1', 'r_bras1', 'r_depot1', 'r_ext1', 'r_glan1', 'r_forge1', 'r_fond1', 'r_manu1', 'r_capt1', 'm_rat', 'm_automate', 'm_escarbille']);
    if (!IM.carte || !IM.carte.t) throw new Error('carte illisible');
  };
  const avenir = {};   // prépare à l'avance ce qui va bientôt servir
  function prevoir(w) {
    if (R.ta < (avenir.t || 0)) return; avenir.t = R.ta + 0.8; const L = [];
    for (const t of w.s.towers) if (t) { const l = Math.min(6, t.lvl + 1); (t.lvl === 3 ? ['A', 'B'] : [t.spec]).forEach(s => L.push(...nomT(t.type, l, s))); }
    for (const k of [1, 2]) if (w.s.wave + k <= w.s.n) for (const g of w.waveDef(w.s.wave + k).g) { L.push('m_' + g.t); if (g.t === 'golem') L.push('m_escarbille'); }
    for (const m of w.h.mach) if (m.lvl < 3) L.push('r_' + m.type + (m.lvl + 1), 'r_bras' + (m.lvl + 1), 'r_cloche' + (m.lvl + 1)); const n = L.find(x => x && IM[x] && !IM[x].p); if (n) { avenir.t = R.ta + 0.12; tex(n); }
  }

  /* ---------------- toiles, vue ---------------- */
  let cv, ov, c;
  R.init = (gl, dessus) => { cv = gl; ov = dessus; c = ov.getContext('2d'); if (!GL3.init(cv)) return false; try { const g = GL3.gl, x = g.getExtension('WEBGL_debug_renderer_info'); R.logiciel = /swiftshader|llvmpipe|software|basic render/i.test(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); } catch (e) { /* inconnu */ } GL3.tex.sang = taches(); return true; };
  R.reset = () => { parts.length = evts.length = decals.length = morts.length = txts.length = 0; tst.clear(); est.clear(); mst.clear(); R.aube = 0; R.pluie = 1; R.leak = 0; R.shake = 0; R.debut = true; orage.n = 5; pst = new WeakMap(); };
  R.resize = (w, h, dpr, pad) => {
    R.cw = w; R.ch = h; R.dpr = dpr; if (pad) R.pad = pad; const W = Math.round(w * dpr), H = Math.round(h * dpr); if (ov.width !== W || ov.height !== H) { ov.width = W; ov.height = H; }
    R.qmax = Math.min(1, Math.sqrt((R.fin ? 9e6 : 2.9e6) / (W * H))); R.qa = R.qa || 1; R.q = R.qmax * R.qa; GL3.resize(W * R.q, H * R.q); R.view();
  };
  R.view = () => {
    const p = R.pad, iw = Math.max(80, R.cw - p.l - p.r), ih = Math.max(80, R.ch - p.t - p.b), fit = Math.min(iw / (X1 - X0), ih / (S1 - S0)); R.fit = fit; R.zmax = Math.max(1.6, 2.5 / fit); R.z = clamp(R.z, 1, R.zmax); R.s = fit * R.z;
    const hw = iw / 2 / R.s, hh = ih / 2 / R.s; if (R.libre) { R.cx = clamp(R.cx, -52 + hw, 1652 - hw); R.cy = hh * 2 > 790 ? 290 : clamp(R.cy, -104 + hh, 684 - hh); } else R.cx = hw * 2 >= X1 - X0 ? (X0 + X1) / 2 : clamp(R.cx, X0 + hw, X1 - hw); if (!R.libre) R.cy = hh * 2 >= S1 - S0 ? (S0 + S1) / 2 : clamp(R.cy, S0 + hh, S1 - hh);
    R.ox = p.l + iw / 2 - R.cx * R.s; R.oy = p.t + ih / 2 - R.cy * R.s;
  };
  R.toWorld = (px, py) => [(px - R.ox) / R.s, (py - R.oy) / R.s / SE];
  R.toScreen = (x, y, z) => [x * R.s + R.ox, (y * SE - (z || 0) * KZ) * R.s + R.oy];
  R.zoomAt = (px, py, k) => { const x = (px - R.ox) / R.s, y = (py - R.oy) / R.s; R.z = clamp(R.z * k, 1, R.zmax); R.view(); R.cx += x - (px - R.ox) / R.s; R.cy += y - (py - R.oy) / R.s; R.view(); };
  R.pan = (dx, dy) => { R.cx -= dx / R.s; R.cy -= dy / R.s; R.view(); };
  R.centre = (x, y, z) => { R.z = z || R.z; R.cx = x; R.cy = y * SE; R.view(); };

  /* ---------------- listes d'une image ---------------- */
  const SPR = [], SOLS = [], LUM = [], FX = []; let T = 0, TA = 0, DT = 0, DP = 0;
  function spr(n, x, y, z, f, o) {
    const q = tex(n); if (!q) return false; const m = META[n], cs = m.cols || 1, i = f % cs, j = (f / cs) | 0; o = o || {}; const k = o.c || BL, bi = o.bi == null ? 0.06 : o.bi; y += bi * KZ / SE; z += bi;     // relevé d'un rien, sans bouger à l'écran : pas de scintillement avec ce qui le porte
    (o.sol ? SOLS : SPR).push({ t: q.t, x, y, z, k: o.k || 1, u0: i * m.w / q.W, v0: j * m.h / q.H, u1: (i + 1) * m.w / q.W, v1: (j + 1) * m.h / q.H, w: m.w, h: m.h, ax: m.ax, ay: m.ay, m: o.m || 0, f1: o.f1 || 0, f2: o.f2 || 0, f3: o.f3 || 0, r: k[0], g: k[1], b: k[2], a: o.a == null ? 1 : o.a, o: o.o == null ? y - bi * KZ / SE : o.o }); return true;
  }
  const BL = [1, 1, 1];
  function plat(t, x, y, w, h, a, u0, u1, k) { SOLS.push({ t, x, y, z: 0.012, k: 1, u0, v0: 0, u1, v1: 1, w: w * 2, h: h * 2, ax: w, ay: h, m: 0, f1: 0, f2: 0, f3: 0, r: (k || BL)[0], g: (k || BL)[1], b: (k || BL)[2], a, o: 0 }); }
  const ombre = (x, y, w, a) => plat(GL3.tex.ombre, x, y, w, w * 0.62, a, 0, 1);
  const lum = (x, y, z, r, col, e, sol, cone) => { if (e > 0.004) LUM.push({ x, y, z, r, c: col, e, sol: sol == null ? 1 : sol, dx: cone ? cone[0] : null, dy: cone ? cone[1] : 0, co: cone ? cone[2] : 0 }); };
  const fx = (x, y, z, w, h, col, a, i, m, o, l, bi, z2) => { if (a > 0.003) FX.push({ x, y, z, z2: z2 || 0, w, h, o: o || 0, c: col, a, i, m: m || 0, l: l || 0, bi: bi || 0 }); };
  const halo = (x, y, z, d, col, a, i) => fx(x, y, z, d, d, col, a, i || 0, 0, 0, 0, 0.4);
  const auSol = (x, y, w, h, col, a, i, m, o) => fx(x, y, 0.03, w, h, col, a, i, m, o || 0, 1, 0, 0.03);
  function trait(p, q, ep, col, a, i, m, bi) { const x0 = p[0], y0 = p[1] * SE - p[2] * KZ, x1 = q[0], y1 = q[1] * SE - q[2] * KZ, dx = x1 - x0, dy = y1 - y0, l = hyp(dx, dy); if (l < 0.3) return; fx((x0 + x1) / 2, ((y0 + y1) / 2 + p[2] * KZ) / SE, p[2], l + (i === 12 ? ep * 0.4 : 0), ep, col, a, i == null ? 12 : i, m || 0, Math.atan2(dy, dx), 1, bi == null ? 0.25 : bi, q[2]); }
  function eclair(a, b, col, ep, al, seed, amp) {
    const d = hyp(b[0] - a[0], (b[1] - a[1]) * SE - (b[2] - a[2]) * KZ), n = clamp(Math.round(d / 13), 3, 16), g = Math.floor(TA * 26) + seed * 17.3, A = (amp || 1) * Math.min(15, 3 + d * 0.07); let p = a;
    for (let i = 1; i <= n; i++) { const u = i / n, e = i === n ? 0 : A * Math.sin(Math.PI * u) + (i === n ? 0 : 2), q = [lerp(a[0], b[0], u) + (h1(g + i * 3.1) - 0.5) * 2 * e, lerp(a[1], b[1], u) + (h1(g + i * 5.7) - 0.5) * 1.2 * e, Math.max(0.05, lerp(a[2], b[2], u) + (h1(g + i * 7.9) - 0.5) * e / 13)]; trait(p, q, ep * 5.5, col, al * 0.34, 9); trait(p, q, ep, [0.85, 0.95, 1.25], al, 12); if (h1(g + i * 11.3) > 0.72 && i < n) trait(q, [q[0] + (h1(g + i) - 0.5) * 46, q[1] + (h1(g + i + 40) - 0.5) * 40, Math.max(0.03, q[2] + (h1(g + i + 80) - 0.7) * 0.9)], ep * 0.6, col, al * 0.8, 12); p = q; }
  }

  /* ---------------- traces au sol : sang, huile, brûlures ---------------- */
  const decals = [], DW = 128;
  function taches() {   // 8 cases : 0-3 sang, 4-5 huile, 6 brûlure, 7 bitume
    const N = 8, W = DW * N, H = DW, a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = W; a.height = H; b.width = W; b.height = H * 3; const g = a.getContext('2d'), k = b.getContext('2d'), im = g.createImageData(W, H), jm = k.createImageData(W, H * 3);
    const nz = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, q = y - j; f = f * f * (3 - 2 * f); q = q * q * (3 - 2 * q); const h = (u, v) => h1(u * 1.7 + v * 57.3 + s * 13.1); return lerp(lerp(h(i, j), h(i + 1, j), f), lerp(h(i, j + 1), h(i + 1, j + 1), f), q); }, fb = (x, y, s) => nz(x, y, s) * 0.55 + nz(x * 2.1, y * 2.1, s + 1) * 0.28 + nz(x * 4.3, y * 4.3, s + 2) * 0.17;
    const COLS = [[0.105, 0.008, 0.006], [0.10, 0.007, 0.005], [0.11, 0.010, 0.007], [0.095, 0.006, 0.005], [0.016, 0.013, 0.011], [0.020, 0.016, 0.013], [0.012, 0.010, 0.009], [0.010, 0.009, 0.009]];
    for (let n = 0; n < N; n++) { const go = []; if (n < 6) for (let i = 0; i < 16; i++) { const an = h1(n * 31 + i) * TAU, d = 0.35 + h1(n * 7 + i * 3) * 0.55; go.push([Math.cos(an) * d, Math.sin(an) * d, 0.025 + h1(i * 5 + n) * 0.07, an]); }
      for (let j = 0; j < H; j++) for (let i = 0; i < DW; i++) { const x = (i + 0.5) / DW * 2 - 1, y = (j + 0.5) / H * 2 - 1, r = hyp(x, y), an = Math.atan2(y, x), f = fb(x * 2.4 + n * 9, y * 2.4 + 3, n); let v; if (n === 6) v = ss(0.95, 0.15, r + (f - 0.5) * 0.7) * (0.45 + 0.6 * fb(x * 7, y * 7, 9)); else { v = ss(0.52, 0.44, r * (0.62 + f * 0.9) + 0.05 * Math.sin(an * 5 + n)); for (const q of go) { const dx = x - q[0], dy = y - q[1], u = dx * Math.cos(q[3]) + dy * Math.sin(q[3]), w = -dx * Math.sin(q[3]) + dy * Math.cos(q[3]); v = Math.max(v, ss(1, 0.7, hyp(u / (q[2] * 2.1), w / q[2]))); } if (n === 7) v = ss(0.95, 0.8, r + (f - 0.5) * 0.5); }
        v *= ss(1, 0.93, Math.max(Math.abs(x), Math.abs(y))); const K = COLS[n], o = (j * W + n * DW + i) * 4, sh = 0.75 + 0.5 * f; for (let z = 0; z < 3; z++) im.data[o + z] = Math.pow(K[z] * 0.32 * sh / 2, 1 / 2.2) * 255; im.data[o + 3] = v * 255; const p = (l => ((l * H + j) * W + n * DW + i) * 4); for (let z = 0; z < 3; z++) { jm.data[p(0) + z] = Math.pow(K[z] * 1.6 * sh, 1 / 2.2) * 255; jm.data[p(1) + z] = [128, 128, 255][z]; jm.data[p(2) + z] = 0; } if (n < 6 || n === 7) { jm.data[p(1)] = 128 + (nz(x * 9, y * 9, 3) - 0.5) * 16; jm.data[p(1) + 1] = 128 + (nz(x * 9 + 5, y * 9, 4) - 0.5) * 16; } for (let l = 0; l < 3; l++) jm.data[p(l) + 3] = 255; } }
    g.putImageData(im, 0, 0); k.putImageData(jm, 0, 0); return { c: GL3.texture(a, true), g: GL3.texture(b, true) };
  }
  function tache(x, y, r, k, a, vie) { if (decals.length > 170) decals.shift(); const s = Math.random() < 0.5 ? -1 : 1; decals.push({ x, y, r, k, s, a: a || 1, t: 0, vie: vie || 90 }); }
  const sang = (x, y, r) => { if (R.opt.sang) tache(x, y, r, Math.random() * 4 | 0, 0.95); else tache(x, y, r * 0.8, 4 + (Math.random() * 2 | 0), 0.7); };

  /* ---------------- particules et effets datés ---------------- */
  const parts = [], evts = [], txts = [], morts = [], tst = new Map(), est = new Map(), mst = new Map(); let pst = new WeakMap();
  function part(o) { if (parts.length > 900) return; o.t = 0; o.pz = R.pause; parts.push(o); }
  const evt = (k, vie, o) => { if (evts.length < 240) evts.push(Object.assign({ k, t: 0, vie, g: Math.random() * 999 | 0, pz: R.pause }, o)); };
  const say = (x, y, txt, col, vie, z) => { txts.push({ x, y, z: z || 1.6, txt, col: col || '#efe6d0', t: 0, vie: vie || 1.8 }); if (txts.length > 14) txts.shift(); }; R.say = say;
  const fumee = (x, y, z, n, o) => { o = o || {}; for (let i = 0; i < n; i++) { const d = (o.d || 14) * rd(0.6, 1.2); part({ x: x + rd(-1, 1) * (o.e || 4), y: y + rd(-1, 1) * (o.e || 4), z: z + rd(0, 0.2), vx: rd(-9, 9) + (o.vx || 5), vy: rd(-5, 5), vz: (o.vz || 0.7) * rd(0.6, 1.3), g: 0, vie: (o.vie || 1.8) * rd(0.7, 1.3), d, gr: o.gr || 26, c: o.c || [0.055, 0.052, 0.055], a: (o.a || 0.5) * rd(0.7, 1), i: 1 + (Math.random() * 3 | 0), m: 1, o: rd(0, TAU), vo: rd(-0.5, 0.5), k: 'f' }); } };
  const feu = (x, y, z, n, o) => { o = o || {}; for (let i = 0; i < n; i++) part({ x: x + rd(-1, 1) * (o.e || 6), y: y + rd(-1, 1) * (o.e || 6), z: z + rd(0, 0.15), vx: rd(-1, 1) * (o.v || 12), vy: rd(-1, 1) * (o.v || 12), vz: (o.vz || 1.1) * rd(0.5, 1.4), g: 0, vie: (o.vie || 0.5) * rd(0.7, 1.3), d: (o.d || 20) * rd(0.7, 1.3), gr: o.gr == null ? -12 : o.gr, c: o.c || [1.9, 0.62, 0.13], a: (o.a || 0.85) * rd(0.7, 1), i: 7 + (Math.random() * 2 | 0), m: o.m == null ? 0.12 : o.m, o: rd(0, TAU), vo: rd(-2, 2), k: 'b' }); };
  const etinc = (x, y, z, n, o) => { o = o || {}; for (let i = 0; i < n; i++) { const a = rd(0, TAU), v = (o.v || 110) * rd(0.25, 1); part({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rd(0.4, 1) * (o.vz || 4), g: 11, vie: (o.vie || 0.5) * rd(0.5, 1.2), d: o.d || 1.5, gr: 0, c: o.c || [2.6, 1.3, 0.4], a: 1, k: 't', reb: 1 }); } };
  const eclabousse = (x, y, z, n, col, v) => { for (let i = 0; i < n; i++) { const a = rd(0, TAU), q = (v || 60) * rd(0.2, 1); part({ x, y, z, vx: Math.cos(a) * q, vy: Math.sin(a) * q, vz: rd(0.6, 2.6), g: 10, vie: rd(0.35, 0.7), d: rd(2.4, 5), gr: 0, c: col, a: 0.95, i: 10, m: 1, o: 0, vo: 0, k: 'g' }); } };
  const eclats = (x, y, z, n, v) => { for (let i = 0; i < n; i++) { const a = rd(0, TAU), q = v * rd(0.25, 1); part({ x, y, z, vx: Math.cos(a) * q, vy: Math.sin(a) * q, vz: rd(1.4, 4.6), g: 11, vie: rd(0.45, 0.85), d: rd(0.9, 1.7), gr: 0, c: [0.030, 0.026, 0.023], a: 0.95, k: 't', m: 1, reb: 1 }); } };
  function poussiere(x, y, r, n, k) { for (let i = 0; i < n; i++) { const a = i / n * TAU + rd(-0.2, 0.2); part({ x: x + Math.cos(a) * r * 0.5, y: y + Math.sin(a) * r * 0.5, z: 0.1, vx: Math.cos(a) * r * 1.5, vy: Math.sin(a) * r * 1.5, vz: 0.25, g: 0, fr: 3, vie: rd(0.7, 1.2), d: r * 0.3, gr: r * 0.6, c: k || [0.10, 0.088, 0.075], a: 0.42, i: 1 + i % 3, m: 1, o: rd(0, TAU), vo: rd(-0.4, 0.4), k: 'f' }); } }
  function boum(x, y, r, big, o) {
    o = o || {}; const q = r / 60; evt('flash', 0.42, { x, y, z: 0.9, r: 150 + r * 3.4, c: o.c || [1, 0.46, 0.14], e: 2.6 + big * 0.55 }); evt('boule', 0.16, { x, y, z: 0.55, r: r * 1.5, c: o.c || [2.6, 1.25, 0.4] }); feu(x, y, 0.15, Math.round(9 * q + 5), { e: r * 0.34, d: r * 0.62, vie: 0.42, v: r * 0.9, vz: 1.7, gr: r * 0.3, a: 0.95 }); fumee(x, y, 0.3, Math.round(7 * q + 4), { e: r * 0.4, d: r * 0.42, gr: r * 0.62, vie: 1.9, vz: 1.0, a: 0.62, c: [0.040, 0.037, 0.038] });
    etinc(x, y, 0.3, Math.round(12 * q + 6), { v: r * 3.2, vz: 5.5, vie: 0.7 }); poussiere(x, y, r, Math.round(10 + 6 * q)); eclats(x, y, 0.2, Math.round(8 * q + 4), r * 2.6); tache(x, y, r * 0.95, 6, 0.75, 70); R.secoue(1.2 * q + big * 0.5);
  }
  R.secoue = k => { if (R.opt.secousse) R.shake = Math.min(9, (R.shake || 0) + k); };

  /* ---------------- repères des pièces ---------------- */
  const zsoc = si => SOC[si][2] === 'b' ? 0.46 : 0;
  const ang = (a, b, k) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * k; };
  const cran = a => ((Math.round(-a / (Math.PI / 12)) % 24) + 24) % 24;
  function etat(tw) { let q = tst.get(tw.id); if (!q) { const n = V.nearest(NUITP(), tw.x, tw.y), p = V.at(NUITP(), n.s); q = { a: Math.atan2(p.y - tw.y, p.x - tw.x), vise: 0, kick: 0, heat: 0, lvl: tw.lvl, spec: tw.spec, t0: R.debut ? 9 : 0, old: null, n: tw.n, bout: 0 }; q.a0 = q.a; tst.set(tw.id, q); } return q; }
  let PATH = null; const NUITP = () => PATH;
  function bouche(tw, q, cote) {
    const nm = nomT(tw.type, tw.lvl, tw.spec), m = META[nm[1] || nm[0]] || {}, z0 = PONT[tw.lvl] + zsoc(tw.socle), a = q ? q.a : tw.aim || 0;
    if (tw.type === 'tesla' || (m.top && m.top.length)) { const p = m.top && m.top.length ? m.top[(cote || 0) % m.top.length] : [0, 0, 1.4]; return [tw.x + p[0] * U, tw.y - p[1] * U, z0 + p[2]]; }
    const mu = m.muz || [0.8, 0.9], dy = (m.dy || 0) * U * (cote % 2 ? 1 : -1), d = mu[0] * U; return [tw.x + Math.cos(a) * d - Math.sin(a) * dy, tw.y + Math.sin(a) * d + Math.cos(a) * dy, z0 + mu[1]];
  }
  const vol = e => e.fly ? 1.5 : 0, coeur = e => [e.x + ((est.get(e.id) || {}).lx || 0), e.y + ((est.get(e.id) || {}).ly || 0), vol(e) + Math.min(1.1, (EN[e.type].size || 12) / 26)];
  const twDe = (w, id) => w.s.towers.find(t => t && t.id === id), proche = (w, x, y, d) => { let b = null, bd = d || 40; for (const e of w.s.enemies) { const q = hyp(e.x - x, e.y - y); if (q < bd) { bd = q; b = e; } } return b; };

  /* ---------------- évènements du jeu ---------------- */
  const CHAIR = { rat: 0.55, vespere: 0.6, taupe: 0.9, egoutier: 1.7, saboteur: 1, forgeron: 1.2, automate: 0.75, araignee: 0.5, scaph: 0.9, cuirassier: 1 };
  R.event = (e, w) => {
    PATH = w.paths[0]; const tw = e.id != null ? twDe(w, e.id) : null, q = tw && etat(tw);
    switch (e.k) {
      case 'fire': {
        if (!tw) break; q.n++; q.a = tw.aim || 0; q.bout = (q.bout + 1) % 6; const b = bouche(tw, q, q.bout), ca = Math.cos(tw.aim), sa = Math.sin(tw.aim);
        if (tw.type === 'gun') { const L = tw.lvl, lourd = tw.spec === 'B' && L >= 4; q.kick = 1; q.heat = Math.min(1, q.heat + 0.07); evt('tirf', 0.075, { x: b[0], y: b[1], z: b[2], r: 24 + L * 3.5 + (lourd ? 22 : 0), a: tw.aim, l: 1 }); if (Math.random() < 0.6) fumee(b[0], b[1], b[2], 1, { d: 7 + L, gr: 22, vie: 0.7, a: 0.22, vx: ca * 30, c: [0.10, 0.095, 0.09] }); if (Math.random() < 0.55) part({ x: tw.x + ca * 10, y: tw.y + sa * 10, z: b[2], vx: -sa * 55 + rd(-12, 12), vy: ca * 55 + rd(-12, 12), vz: 2.2, g: 11, vie: 0.55, d: 1.6, gr: 0, c: [0.9, 0.55, 0.16], a: 0.9, k: 't' }); }
        else if (tw.type === 'mortar') { q.kick = 1; evt('tirf', 0.12, { x: b[0], y: b[1], z: b[2], r: 46 + tw.lvl * 7, a: null, l: 1.6 }); feu(b[0], b[1], b[2], 4, { d: 16 + tw.lvl * 2, vie: 0.22, vz: 3, e: 2 }); fumee(b[0], b[1], b[2], 5 + tw.lvl, { d: 14, gr: 34, vie: 1.5, a: 0.42, c: [0.085, 0.08, 0.078] }); poussiere(tw.x, tw.y + 20, 34, 7); R.secoue(0.25 + tw.lvl * 0.06); }
        break;
      }
      case 'gauss': { if (!tw) break; q.kick = 1.6; q.a = Math.atan2(e.ty + 20 - tw.y, e.tx - tw.x); const b = bouche(tw, q, 0); evt('gauss', 0.36, { p: b, q: [e.tx, e.ty + 20, 0.55] }); evt('tirf', 0.13, { x: b[0], y: b[1], z: b[2], r: 78, a: q.a, l: 2, c: [0.5, 0.8, 1.3] }); R.secoue(0.9); break; }
      case 'hit': { const g = proche(w, e.x, e.y + 10, 46), z = g && g.fly ? 1.7 : 0.45, y = e.y + 10 + (g && g.fly ? 34 : 0); etinc(e.x, y, z, e.c === 'snipe' ? 6 : 2, { v: 70, vz: 2.4, vie: 0.28, c: [2, 1.2, 0.5], d: 1.1 }); if (g) { const s = est.get(g.id); if (s) s.coup = 1; if (CHAIR[g.type] && R.opt.sang && Math.random() < 0.35) eclabousse(e.x, y, z, 2, [0.075, 0.005, 0.004], 46); } break; }
      case 'boom': boum(e.x, e.y, e.r || 50, e.big || 1, e.stun ? { c: [1.3, 0.9, 0.7] } : null); break;
      case 'gasboom': boum(e.x, e.y, e.r || 60, 2); break;
      case 'chain': { if (!tw) break; q.n++; const top = bouche(tw, q, Math.random() * 6 | 0), P = [top]; e.pts.slice(1).forEach(p => { const g = proche(w, p[0], p[1] + 10, 30) || proche(w, p[0], p[1] + 44, 30); P.push(g ? coeur(g) : [p[0], p[1] + 10, 0.5]); if (g) { const s = est.get(g.id); if (s) s.coup = 1; } }); q.kick = 1; evt('arc', e.big ? 0.3 : 0.2, { P, ep: (e.big ? 2.3 : 1.45) + tw.lvl * 0.08, c: e.big ? [0.65, 0.35, 1.5] : [0.22, 0.60, 1.6] }); P.slice(1).forEach(p => etinc(p[0], p[1], p[2], 3, { c: [0.8, 1.4, 2.6], v: 80, vie: 0.3, d: 1.1 })); break; }
      case 'zap': evt('arc', 0.18, { P: [[e.x, e.y, 0.8]].concat(e.pts.map(p => [p[0], p[1] + 10, 0.5])), ep: 1.3, c: [0.45, 0.35, 1.6] }); break;
      case 'strike': { const g = proche(w, e.x, e.y, 30), z = g ? 0.5 : 0.1; evt('arc', 0.3, { P: [[e.x + rd(-60, 60), e.y - 30, 13], [e.x, e.y, z]], ep: 3, c: [0.5, 0.65, 1.7] }); if (tw) evt('arc', 0.16, { P: [bouche(tw, q, 0), [tw.x + rd(-30, 30), tw.y - 10, 9]], ep: 1.8, c: [0.4, 0.6, 1.6] }); evt('flash', 0.3, { x: e.x, y: e.y, z: 1.4, r: 300, c: [0.5, 0.7, 1], e: 3 }); etinc(e.x, e.y, 0.3, 12, { c: [1, 1.5, 2.6], v: 150 }); tache(e.x, e.y, 22, 6, 0.6, 40); R.secoue(1); break; }
      case 'ray': { if (!tw) break; const g = proche(w, e.x, e.y, 30) || proche(w, e.x, e.y + 34, 30); q.a = tw.aim || q.a; evt('rayon', 0.2, { p: bouche(tw, q, 0), q: g ? coeur(g) : [e.x, e.y, 0.5] }); if (g) { const s = est.get(g.id); if (s) s.coup = 1; } break; }
      case 'tir': { const g = proche(w, e.tx, e.ty + 10, 40), z = g ? coeur(g) : [e.tx, e.ty + 10, 0.5]; evt('tirf', 0.06, { x: e.x, y: e.y, z: 0.75, r: 22, l: 0.7, a: Math.atan2(z[1] - e.y, z[0] - e.x) }); evt('trace', 0.07, { p: [e.x, e.y, 0.75], q: z }); break; }
      case 'flash': evt('onde', 0.55, { x: e.x, y: e.y, r: e.r, c: [1.2, 0.95, 0.5] }); evt('flash', 0.4, { x: e.x, y: e.y, z: 3, r: e.r * 1.7, c: L_.phare, e: 3 }); break;
      case 'stomp': evt('onde', 0.6, { x: e.x, y: e.y, r: e.r, c: [0.9, 0.35, 0.15] }); poussiere(e.x, e.y, e.r * 0.55, 20); R.secoue(e.small ? 0.8 : 3); tache(e.x, e.y, 40, 6, 0.5, 40); break;
      case 'shieldup': evt('onde', 0.7, { x: e.x, y: e.y, r: e.r, c: [0.5, 0.3, 1.3] }); break;
      case 'summon': case 'roar': fumee(e.x, e.y, 1, 8, { d: 26, gr: 40, c: [0.05, 0.02, 0.10], a: 0.6 }); break;
      case 'kill': {
        let s = null, b = 30; for (const [id, z] of est) if (z.type === e.type && !z.mort) { const d = hyp(z.x - e.x, z.y - e.y); if (d < b) { b = d; s = z; } } const boss = EN[e.type].boss, k = CHAIR[e.type]; if (s) s.mort = 1; morts.push({ type: e.type, f: s ? s.f : 0, x: e.x + (s ? s.lx : 0), y: e.y + (s ? s.ly : 0), z: e.fly ? 1.5 : 0, t: 0, vie: boss ? 2.6 : 0.95, g: Math.random() * 90, a: s && s.a != null ? s.a : 1 });
        if (k) { sang(e.x + rd(-4, 4), e.y + rd(-3, 3), 20 * Math.sqrt(k) + 8); if (R.opt.sang) { eclabousse(e.x, e.y, (e.fly ? 1.5 : 0) + 0.35, Math.round(5 + 7 * k), [0.085, 0.006, 0.004], 75); part({ x: e.x, y: e.y, z: (e.fly ? 1.5 : 0) + 0.4, vx: 0, vy: 0, vz: 0.4, g: 0, vie: 0.4, d: 16 + 10 * k, gr: 50, c: [0.085, 0.007, 0.005], a: 0.55, i: 11, m: 1, o: rd(0, TAU), vo: 0, k: 'f' }); } } else tache(e.x, e.y, 24, 4 + (Math.random() * 2 | 0), 0.85);
        etinc(e.x, e.y, (e.fly ? 1.5 : 0) + 0.4, boss ? 40 : 5, { v: boss ? 200 : 80, vz: 3.4, vie: 0.5 }); fumee(e.x, e.y, 0.3, boss ? 16 : 2, { d: boss ? 40 : 16, gr: 30, c: [0.07, 0.03, 0.15], a: 0.5, vie: boss ? 2.4 : 1.2 }); evt('flash', 0.3, { x: e.x, y: e.y, z: 0.8, r: boss ? 420 : 95, c: L_.brume, e: boss ? 3 : 0.9 }); if (boss) { boum(e.x, e.y, 90, 5); setTimeout(() => boum(e.x + 26, e.y - 14, 70, 4), 260); setTimeout(() => boum(e.x - 30, e.y + 12, 80, 4), 560); sang(e.x, e.y, 60); } break;
      }
      case 'leak': R.leak = 1; R.secoue(2.4); break;
      case 'build': case 'place': case 'upgrade': case 'hup': { const z = e.k === 'upgrade' || e.k === 'hup'; evt('flash', 0.9, { x: e.x, y: e.y, z: 1.3, r: 210, c: [1, 0.55, 0.2], e: z ? 2.2 : 1.2 }); evt('onde', 0.6, { x: e.x, y: e.y, r: 66, c: [1.1, 0.62, 0.22] }); etinc(e.x, e.y, 0.4, z ? 34 : 16, { v: 120, vz: 6, vie: 0.8 }); poussiere(e.x, e.y, 46, 14); if (z) fumee(e.x, e.y, 0.3, 6, { d: 26, gr: 34, a: 0.4, c: [0.10, 0.095, 0.09] }); break; }
      case 'unplace': case 'sell': poussiere(e.x, e.y, 44, 16); fumee(e.x, e.y, 0.3, 6, { d: 24, gr: 30, a: 0.45 }); break;
      case 'push': evt('flash', 0.6, { x: e.x, y: e.y, z: 1, r: 190, c: L_.feu, e: 1.8 }); etinc(e.x, e.y, 1.4, 18, { vz: 5 }); fumee(e.x, e.y, 1.6, 7, { d: 18, gr: 36, vz: 2, a: 0.6 }); break;
      case 'fixed': etinc(e.x, e.y, 0.8, 14); break;
      case 'mun': evt('onde', 0.7, { x: e.x, y: e.y, r: 64, c: [1.3, 0.8, 0.25] }); etinc(e.x, e.y, 0.9, 16); say(e.x, e.y, 'Munitions chargées', '#ffcf5a', 2, 2.6); break;
      case 'fini': say(e.x, e.y, 'Pièce prête', '#ffcf5a', 2, 2.2); break;
      case 'panne': say(e.x, e.y, 'En panne', '#ff7a5a', 2.2, 2.2); evt('trace', 0.5, { p: [e.fx, e.fy, 0.6], q: [e.x, e.y, 0.9], c: [1.6, 0.3, 0.2] }); etinc(e.x, e.y, 0.9, 16); fumee(e.x, e.y, 0.8, 5, { a: 0.7 }); break;
      case 'renverse': say(e.x, e.y, 'Wagon renversé', '#ff7a5a', 2.2); poussiere(e.x, e.y, 40, 14); etinc(e.x, e.y, 0.4, 14); R.secoue(1.2); break;
      case 'coupe': say(e.x, e.y, 'Rail coupé', '#ff7a5a', 2.2); poussiere(e.x, e.y, 44, 16); eclabousse(e.x, e.y, 0.2, 12, [0.03, 0.026, 0.022], 110); tache(e.x, e.y, 34, 6, 0.8); break;
      case 'releve': evt('onde', 0.9, { x: e.x, y: e.y, r: 40, c: [0.6, 0.25, 1.6] }); fumee(e.x, e.y, 0.2, 7, { c: [0.07, 0.03, 0.16], d: 20, a: 0.6 }); break;
      case 'trouve': say(e.x, e.y, 'Gisement découvert', '#ffe9a8', 3); evt('onde', 0.9, { x: e.x, y: e.y, r: 70, c: [1.2, 0.95, 0.5] }); break;
      case 'prime': say(e.x, e.y, '+' + e.b + ' ferraille', COL.f, 2, 2.2); break;
      case 'power': if (e.p === 'surtension') { evt('onde', 0.8, { x: e.x, y: e.y, r: 76, c: [0.3, 0.8, 1.5] }); evt('flash', 0.5, { x: e.x, y: e.y, z: 1.6, r: 240, c: L_.tesla, e: 2.6 }); etinc(e.x, e.y, 1.2, 26, { c: [0.8, 1.6, 2.6], vz: 6 }); } else if (e.p === 'barricade') poussiere(e.x, e.y, 34, 12); break;
      case 'emerge': poussiere(e.x, e.y, 34, 14); eclabousse(e.x, e.y, 0.2, 14, [0.03, 0.026, 0.022], 100); tache(e.x, e.y, 26, 6, 0.7); break;
      case 'pop': evt('onde', 0.35, { x: e.x, y: e.y + 14, r: 26, c: [0.7, 0.5, 1.5] }); break;
      case 'boss': R.secoue(3); orage.n = Math.min(orage.n, 0.4); break;
      case 'won': R.finie = 1; break;
    }
  };

  /* ---------------- orage ---------------- */
  const orage = { n: 5, l: 0, x: 0.3, coups: 0, p: 0 };
  function meteo(dt) {
    orage.n -= dt; if (orage.n <= 0 && R.pluie > 0.4) { orage.n = rd(11, 27); orage.coups = Math.random() < 0.5 ? 2 : 1; orage.p = 0; orage.x = rd(-0.7, 0.7); if (R.tonnerre) R.tonnerre(rd(0.4, 1.6)); }
    if (orage.coups > 0) { orage.p -= dt; if (orage.p <= 0) { orage.l = Math.max(orage.l, rd(0.65, 1)); orage.coups--; orage.p = rd(0.16, 0.3); } } orage.l = Math.max(0, orage.l - dt * (orage.l > 0.5 ? 3.2 : 1.7));
  }

  /* ---------------- une tourelle ---------------- */
  function tourelle(w, si, tw, sel) {
    const q = etat(tw), z0 = zsoc(si), x = tw.x, y = tw.y, P = PONT[tw.lvl], off = tw.off > 0.65 || tw.web > 0; tw.socle = tw.socle == null ? si : tw.socle; const st = w.stats(tw), F = L_[tw.type];
    if (q.lvl !== tw.lvl || q.spec !== tw.spec) { q.old = [q.lvl, q.spec]; q.lvl = tw.lvl; q.spec = tw.spec; q.t0 = 0; } q.t0 += DT || DP; q.kick = Math.max(0, q.kick - DT * (tw.type === 'mortar' ? 2.4 : tw.type === 'tesla' ? 5 : 11)); q.heat = Math.max(0, q.heat - DT * 0.3); if (tw.aim != null && tw.n + (tw.beams ? 1 : 0) > 0) q.vise = tw.aim; else if (tw.aim) q.vise = tw.aim; else q.vise = q.a0 + Math.sin(T * 0.35 + tw.id) * 0.4;
    if (tw.type === 'phare' && tw.sweep != null && tw.lvl === 3) q.vise = tw.sweep; q.a = ang(q.a, q.vise, 1 - Math.exp(-DT * 11));
    const nm = nomT(tw.type, tw.lvl, tw.spec), pose = q.t0 < 1.25 ? clamp(q.t0 / 1.15, 0, 1) : 1, neuf = pose < 1, H = (META[nm[0]] ? META[nm[0]].ay : 100) / 2 / KZ + 0.3, dz = 1.5 + tw.lvl * 0.28;
    const m0 = neuf ? { m: 1, f1: pose, f2: H } : off ? { m: 4, f1: 0.75 } : {}, eclat = tw.over > 0 ? { f3: 0.12 + 0.08 * Math.sin(T * 30) } : {}, id24 = cran(q.a);
    if (neuf && q.old) { const v = nomT(tw.type, ...q.old), k = { m: 2, f1: pose * 1.05, f3: tw.id * 3.7 }; spr(v[0], x, y, z0, 0, Object.assign({ o: y - 0.5 }, k)); if (v[1]) spr(v[1], x, y, z0 + PONT[q.old[0]], id24, Object.assign({ o: y - 0.4 }, k)); }
    spr(nm[0], x, y, z0, 0, Object.assign({}, m0, eclat));
    if (nm[1]) { const rk = tw.type === 'gun' ? q.kick * 3.4 : 0, bz = tw.type === 'mortar' ? -q.kick * 0.07 : 0; spr(nm[1], x - Math.cos(q.a) * rk, y - Math.sin(q.a) * rk, z0 + P + bz, id24, Object.assign({ o: y + 0.4, bi: 0.2 }, neuf ? { m: 1, f1: clamp(pose * 1.5 - 0.5, 0, 1), f2: dz } : m0, eclat)); }
    if (neuf) { lum(x, y, 1.2, 230, [1, 0.5, 0.17], 1.5 * (1 - pose), 0.9); if (Math.random() < DT * 40) etinc(x + rd(-34, 34), y + rd(-20, 26), pose * H * 0.7, 1, { v: 40, vz: 3, vie: 0.6 }); }
    // l'enseigne de la doctrine, au pied
    const D = w.doc[tw.type], fs = ['gun', 'mortar', 'tesla', 'phare'].indexOf(tw.type); if (fs >= 0) spr('r_signes', x - 33, y + 33, z0 ? 0 : 0, fs * 3 + 'ASI'.indexOf(D), { o: y + 34, a: clamp(q.t0 * 2 - 0.6, 0, 1) || 0.01 });
    // sa lumière propre
    const vac = 0.88 + 0.12 * Math.sin(T * 9 + tw.id * 5) * Math.sin(T * 5.3 + tw.id); if (!off) lum(x + 12, y + 30, 0.9, 92 + tw.lvl * 9, F, (0.34 + tw.lvl * 0.05) * vac, 0.8);
    if (tw.mun > 0) { lum(x, y, 1.4, 130, [1, 0.6, 0.15], 0.8, 0.8); if (Math.random() < DT * 8) etinc(x + rd(-14, 14), y + rd(-8, 8), z0 + P + 0.8, 1, { v: 20, vz: 2 }); }
    if (tw.over > 0) { lum(x, y, 1.6, 210, L_.tesla, 1.2 + 0.5 * Math.sin(T * 40), 0.9); if (Math.random() < DT * 14) { const a = rd(0, TAU); evt('arc', 0.12, { P: [[x + Math.cos(a) * 30, y + Math.sin(a) * 24, 0.2], [x + rd(-8, 8), y, z0 + P + 0.9]], ep: 0.9, c: [0.22, 0.6, 1.6] }); } }
    if (tw.web > 0 && tw.webBy !== 'stun') for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, b = (i + 2.6) / 9 * TAU; trait([x + Math.cos(a) * 42, y + Math.sin(a) * 38, 0.05], [x + Math.cos(b) * 14, y + Math.sin(b) * 10, z0 + P + 0.9 + 0.4 * h1(i)], 1.1, [0.32, 0.34, 0.36], 0.55, 12, 1); }
    if (tw.off > 0.65 || (tw.web > 0 && tw.webBy === 'stun')) { if (Math.random() < DT * 5) etinc(x + rd(-14, 14), y + rd(-8, 8), z0 + P + 0.6, 2, { v: 40, vz: 2 }); if (Math.random() < DT * 3) fumee(x, y, z0 + P + 0.5, 1, { a: 0.5 }); }
    if (neuf && pose < 0.8) return;
    if (tw.type === 'gun') { if (q.heat > 0.55 && Math.random() < DT * 9 * q.heat) { const b = bouche(tw, q, 0); fumee(b[0], b[1], b[2], 1, { d: 5, gr: 14, a: 0.24, vie: 0.9, c: [0.14, 0.13, 0.13] }); } }
    else if (tw.type === 'tesla' && !off) { const n = Math.max(1, ((META[nm[0]] || {}).top || [0]).length), p = bouche(tw, q, T * 3 | 0); const e = 0.42 + 0.3 * h1(Math.floor(T * 18) + tw.id) + q.kick * 1.4 + (tw.chg || 0) * 0.07; lum(p[0], p[1], p[2] + 0.2, 125 + tw.lvl * 14, F, e, 0.75); halo(p[0], p[1], p[2], 40 + 30 * q.kick + tw.lvl * 4, [0.10, 0.30, 0.85], 0.4 + 0.4 * q.kick); if (h1(Math.floor(T * 14) + tw.id * 7) > 0.55) { const a = h1(Math.floor(T * 14) + tw.id) * TAU, r = 9 + tw.lvl * 2, b = n > 1 ? bouche(tw, q, (T * 3 | 0) + 1) : [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r * 0.8, p[2] - 0.5]; eclair(p, b, [0.22, 0.6, 1.6], 0.75, 0.7, tw.id, 0.55); } if (tw.chg > 1.5 && w.doc.tesla === 'A') halo(p[0], p[1], p[2], 28 + tw.chg * 6, [0.22, 0.46, 1.2], 0.075 * tw.chg * (0.7 + 0.3 * Math.sin(T * 12))); }
    else if (tw.type === 'phare' && !off) feuDePhare(w, tw, q, st, vac);
  }
  function feuDePhare(w, tw, q, st, vac) {
    const p = bouche(tw, q, 0), fixe = tw.lvl >= 4 && tw.spec === 'B', Rg = st.range || st.light || 170, B = (tw.beams || []).map(b => b && [b, w.s.enemies.find(e => e.id === b.id && !e.dead)]).filter(z => z && z[1]), F = L_.phare;
    halo(p[0], p[1], p[2], 34 + tw.lvl * 5, [1.1, 0.82, 0.42], 0.55 * vac); lum(p[0], p[1], p[2], 150 + tw.lvl * 10, F, 0.75 * vac, 0.7);
    if (B.length) for (const [b, e] of B) { const g = coeur(e), k = clamp(b.t / 2.5, 0, 1), d = 0.9 + 0.1 * Math.sin(T * 38 + e.id); trait(p, g, 20 + 20 * k, [1.1, 0.62, 0.2], (0.16 + 0.18 * k) * d, 14); trait(p, g, 4 + 5 * k, [1.35, 0.88, 0.36], 0.6 * d, 9); trait(p, g, 1.1 + 1.3 * k, [2.1, 1.65, 0.95], 0.85, 12); halo(g[0], g[1], g[2], 34 + 34 * k, [2, 1.05, 0.36], 0.75 * d, 0); lum(g[0], g[1], g[2] + 0.3, 130 + 70 * k, [1, 0.62, 0.24], 1.1 + 1.3 * k, 0.9); lum((p[0] + g[0]) / 2, (p[1] + g[1]) / 2, 0.9, 120, F, 0.4 + 0.4 * k, 0.6); if (Math.random() < DT * (10 + 26 * k)) etinc(g[0], g[1], g[2], 1, { v: 70, vz: 3, vie: 0.5 }); if (Math.random() < DT * 7 * k) feu(g[0], g[1], g[2] - 0.2, 1, { d: 13, vie: 0.35 }); const s = est.get(e.id); if (s) s.coup = Math.max(s.coup, 0.35 * k); }
    const A = fixe ? [T * 0.5 + tw.id, T * 0.5 + tw.id + Math.PI] : [q.a]; for (const a of A) { const ca = Math.cos(a), sa = Math.sin(a), L = Math.min(330, Rg * 1.02), k = B.length ? 0.45 : 1; lum(p[0] + ca * 6, p[1] + sa * 6, p[2] + 0.1, L * 1.25, F, 1.15 * k * vac, 0.75, [ca, sa, Math.cos(0.25)]); const f = [p[0] + ca * L * 0.86, p[1] + sa * L * 0.86, 0.25]; trait(f, p, 74, [0.95, 0.76, 0.42], 0.10 * k, 4, 0, 0.6); trait(f, p, 34, [1, 0.82, 0.5], 0.12 * k, 4, 0, 0.6); }
  }

  /* ---------------- machines de récolte ---------------- */
  function chemine(m, q, x, y, z, n, o) { q.f = (q.f || 0) + DT * n; while (q.f > 1) { q.f--; fumee(x, y, z, 1, Object.assign({ d: 9, gr: 24, vie: 2.4, vz: 1.05, a: 0.46, e: 1.5, vx: 9, c: m.push > 0 ? [0.022, 0.020, 0.020] : [0.075, 0.070, 0.070] }, o)); } }
  function machine(w, m) {
    let q = mst.get(m.id); if (!q) { q = { t0: R.debut ? 9 : 0, lvl: Math.min(3, m.lvl), a: 0.6, cy: Math.random() * 9 }; mst.set(m.id, q); } const n = Math.min(3, m.lvl), x = m.x, y = m.y, S = w.ms(m), on = m.state === 'marche' && !(m.panne > 0), v = m.push > 0 ? 2 : 1, ps = m.panne > 0;
    if (q.lvl !== n) { q.old = q.lvl; q.lvl = n; q.t0 = 0; } q.t0 += DT || DP; if (on) q.cy += DT * v * (m.elec > 1 ? 1.3 : 1); const cy = q.cy, pose = clamp(q.t0 / 1.05, 0, 1), neuf = pose < 1, nm = 'r_' + m.type + n, H = ((META[nm] || {}).ay || 110) / 2 / KZ, o0 = neuf ? { m: 1, f1: pose, f2: H } : ps ? { m: 4, f1: 0.55 } : m.off ? { m: 4, f1: 0.35 } : {}, FER = [0.80, 0.79, 0.80], at = (dx, dy) => [x + dx * U, y - dy * U], pc = (nom, dx, dy, z, f, o) => { if (neuf && pose < 0.85) return; const [a, b] = at(dx, dy); spr(nom, a, b, z, f, Object.assign({ o: b + 0.3, bi: 0.14, c: FER }, ps ? { m: 4, f1: 0.55 } : {}, o)); };
    if (neuf && q.old) spr('r_' + m.type + q.old, x, y, 0, 0, { m: 2, f1: pose * 1.05, f3: m.id, o: y - 1 }); spr(nm, x, y, 0, 0, Object.assign({ c: FER }, o0)); if (neuf) lum(x, y, 1, 200, [1, 0.5, 0.17], 1.3 * (1 - pose));
    const charge = (k, r, dx, dy, z) => { if (r > 0.06) pc('r_charge', dx, dy, z, META.r_charge.noms.indexOf(k + (r > 0.5 ? 1 : 0)), { k: 0.9 }); }, vac = 0.8 + 0.2 * Math.sin(T * 13 + m.id) * Math.sin(T * 7.1);
    lum(x + 32, y + 6, 0.8, 78, L_.gun, 0.34, 0.8);
    switch (m.type) {
      case 'depot': { ['f', 'a', 'b', 'v'].forEach((k, i) => charge(k, w.stock(k) / w.cap(k) * 1.4, -0.78 + 0.52 * i, -0.42, 0.22)); m.items.forEach((it, i) => i < 3 && pc('r_charge', -0.5 + i * 0.5, -0.86, 0.02, it.kind === 'mun' ? 13 : 12)); lum(x, y + 20, 0.7, 120, L_.gun, 0.55, 0.8); break; }
      case 'ext': { const zz = 1.75 + 0.15 * n + 0.28, c2 = Math.abs(Math.sin(cy * 4.2)); pc('r_molette', -0.25, 0.15, zz, Math.floor(cy * 13) % 6); pc('r_outils', -0.25, 0.15, 0.12 + 0.26 * c2, 0); if (on && c2 < 0.12 && !q.ch) { q.ch = 1; const [a, b] = at(-0.25, 0.15); poussiere(a, b, 16, 5); } if (c2 > 0.4) q.ch = 0; charge(m.dep.k, (m.out[m.dep.k] || 0) / S.cap, 0.42, -0.94, 0.02); if (n > 1 && on) chemine(m, q, ...at(0.88, 0.6), 1.1 + 0.1 * n, 3 * v); if (n > 1) lum(...at(0.3, 0.6), 0.4, 70, L_.feu, (on ? 0.8 : 0.2) * vac); break; }
      case 'glan': {
        const W0 = m.w, u = W0 && on ? clamp(m.prog / S.t, 0, 1) : 0, va = W0 ? Math.atan2(W0.y - y, W0.x - x) : q.a + Math.sin(T * 0.4 + m.id) * 0.004; q.a = ang(q.a, W0 ? va : q.a0 == null ? (q.a0 = Math.atan2(PATH ? V.at(PATH, V.nearest(PATH, x, y).s).y - y : 1, PATH ? V.at(PATH, V.nearest(PATH, x, y).s).x - x : 0)) : q.a0 + Math.sin(T * 0.3 + m.id) * 0.5, 1 - Math.exp(-DT * 6)); pc('r_bras' + n, 0, 0, 0.74, cran(q.a), { o: y + 1 });
        const tip = [x + Math.cos(q.a) * 46, y + Math.sin(q.a) * 46, 1.76], go = W0 && on ? Math.sin(Math.min(1, u * 1.08) * Math.PI) : 0; let g = [tip[0], tip[1], 1.05 + 0.05 * Math.sin(T * 2 + m.id)]; if (go > 0) { const k = Math.min(1, go * 1.25); g = [lerp(tip[0], W0.x, k), lerp(tip[1], W0.y, k), lerp(1.05, 0.12, k * k)]; }
        if (!neuf) { trait(tip, [g[0], g[1], g[2] + 0.38], 1.3, [0.02, 0.018, 0.016], 0.9, 12, 1); spr('r_outils', g[0], g[1], g[2], 2, { o: Math.max(g[1], y) + 2 }); if (W0 && u > 0.5) spr('r_charge', g[0], g[1], g[2] - 0.12, 0, { k: 0.55, o: Math.max(g[1], y) + 1.8 }); } let s = 0; for (const k in m.out) s += m.out[k]; charge('f', s / S.cap, 0.72, -0.74, 0.14); break;
      }
      case 'forge': { if (n > 1) { const c3 = (cy * 1.5) % 1, z = c3 < 0.7 ? c3 / 0.7 : 1 - (c3 - 0.7) / 0.3; pc('r_outils', 0.60, -0.42, 0.30 + 0.42 * (on ? z : 0.5), 1); if (on && c3 > 0.97 && !q.ch) { q.ch = 1; const [a, b] = at(0.6, -0.5); etinc(a, b, 0.36, 9, { v: 90, vz: 2.6, vie: 0.4 }); } if (c3 < 0.5) q.ch = 0; } const k = on ? 1 : 0.28, [a, b] = at(-0.3, -0.45); lum(a, b, 0.4, 150, L_.feu, 1.7 * k * vac * v, 1); halo(a, b - 6, 0.36, 40, [1.2, 0.36, 0.07], 0.35 * k * vac); if (on && Math.random() < DT * 5 * v) etinc(a, b, 0.4, 2, { v: 34, vz: 2.6 }); if (on) chemine(m, q, ...(n === 1 ? at(-0.55, 0.55) : at(q.cy * 2 % 2 < 1 ? 0.42 : 0.76, 0.78)), n === 1 ? 1.55 : 1.8, 5 * v); charge('a', (m.out.a || 0) / S.cap, -0.85, -0.85, 0.02); break; }
      case 'fond': { const k = on ? 1 : 0.28, [a, b] = at(0.12, -0.62); lum(a, b, 0.5, 145, [1, 0.45, 0.1], 1.6 * k * vac * v, 1); halo(a, b, 0.3, 46, [1.2, 0.45, 0.09], 0.3 * k * vac); if (on && Math.random() < DT * 3 * v) feu(...at(0.02, 0.2), 0.95, 1, { d: 11, vie: 0.4, vz: 1 }); if (on) chemine(m, q, ...at(0.86, 0.8), 1.25 + 0.2 * n, 5 * v, { c: [0.085, 0.075, 0.055] }); charge('b', (m.out.b || 0) / S.cap, -0.85, -0.95, 0.02); break; }
      case 'manu': { pc('r_roue', 0.62, -0.36, 0.62, Math.floor(cy * 9) % 4); pc('r_pignon', 0.98, -0.36, 0.34, 3 - Math.floor(cy * 14) % 4); lum(...at(-0.6, -0.5), 0.6, 130, L_.gun, (on ? 1.0 : 0.45) * (0.93 + 0.07 * vac), 1); if (on) { chemine(m, q, ...at(0.86, 0.86), 1.75, 3 * v); if (Math.random() < DT * 4) etinc(...at(0.1, -0.35), 0.5, 3, { v: 50, vz: 2 }); } m.items.forEach((it, i) => i < 2 && pc('r_charge', -0.8 + i * 0.5, -0.8, 0.2, it.kind === 'mun' ? 13 : 12)); break; }
      case 'capt': { const k = clamp(((m.out.v || 0) + (m.prog || 0)) / S.cap, 0, 1), qq = [0, 0.85, 1, 1.08][n]; q.k = lerp(q.k || 0, k, 1 - Math.exp(-DT * 3)); if (!neuf || pose > 0.8) spr('r_cloche' + n, x, y, 0.49, 0, { m: 5, f1: q.k, f2: 1.1 * qq, o: y + 0.5 }); lum(x, y + 8, 0.9, 130, L_.brume, 0.25 + 1.0 * q.k * vac, 1); if (on) { q.f = (q.f || 0) + DT * 7; while (q.f > 1) { q.f--; const a = rd(0, TAU), r = rd(60, 110); part({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, z: 0.25, vx: -Math.cos(a) * r * 1.05, vy: -Math.sin(a) * r * 1.05, vz: 0.35, g: 0, vie: 0.9, d: 15, gr: -8, c: [0.16, 0.06, 0.42], a: 0.42, i: 1 + (Math.random() * 3 | 0), m: 0.35, o: rd(0, 6), vo: 1, k: 'f' }); } } if ((m.out.v || 0) >= 1) charge('v', (m.out.v || 0) / S.cap, -0.35, -1.02, 0.02); break; }
    }
    if (ps) { if (Math.random() < DT * 6) etinc(x + rd(-20, 20), y + rd(-12, 12), rd(0.4, 1.1), 3, { v: 60, vz: 2.4 }); if (Math.random() < DT * 5) fumee(x + rd(-10, 10), y, 0.9, 1, { a: 0.7, d: 14, c: [0.02, 0.018, 0.018] }); } if (m.elec > 1 && on && Math.random() < DT * 2.4) evt('arc', 0.14, { P: [[x + rd(-34, 34), y + rd(-26, 26), rd(0.2, 1)], [x + rd(-20, 20), y + rd(-14, 14), rd(0.6, 1.4)]], ep: 0.8, c: [0.22, 0.6, 1.6] }); if (m.push > 0) lum(x, y, 1.1, 170, L_.feu, 0.7 * vac, 0.8);
  }

  /* ---------------- rails et wagons ---------------- */
  const RID = {}; ['h', 'v', 'xx', 'ph', 'pv', 'ne', 'nw', 'se', 'sw', 'eo', 'en', 'ee', 'es'].forEach((k, i) => { RID[k] = i; });
  function voisins(L, n) { const N = L.cells.length, a = n > 0 ? L.cells[n - 1] : L.loop ? L.cells[N - 1] : null, b = n < N - 1 ? L.cells[n + 1] : L.loop ? L.cells[0] : null; return [a, b]; }
  const cote = (p, q) => q[0] > p[0] ? 'e' : q[0] < p[0] ? 'w' : q[1] < p[1] ? 'n' : 's';
  function rails(w, cells, L, o) {
    cells.forEach((p, n) => {
      const k = key(p[0], p[1]), M = { cells, loop: L && L.loop }, [a, b] = voisins(M, n), s = [a, b].filter(Boolean).map(q => cote(p, q)).sort().join(''); let t; const rue = w.street.has(k), hor = /[ew]/.test(s) && !/[ns]/.test(s);
      if (L && L.cut && L.cut.n === n) { plat(GL3.tex.sang, p[0] * C, p[1] * C, 27, 20, 0.95, 6 / 8, 7 / 8); if (Math.random() < DT * 5) etinc(p[0] * C + rd(-10, 10), p[1] * C, 0.1, 2, { v: 40, vz: 2 }); return; }
      if (rue) { if (w.h.ponts.has(k)) return; t = hor ? 'ph' : 'pv'; } else if ((w.rails.get(k) || []).length > 1 && !o) t = 'xx'; else if (s.length === 1) t = 'e' + (s === 'w' ? 'o' : s); else if (s === 'ew') t = 'h'; else if (s === 'ns') t = 'v'; else t = { en: 'ne', es: 'se', nw: 'nw', sw: 'sw' }[s] || 'h';
      spr('r_rails', p[0] * C, p[1] * C, 0, RID[t], Object.assign({ sol: 1, o: 1 }, o));
    });
  }
  function posRail(L, u) {   // position lissée dans les courbes, et cap
    const N = L.cells.length, n0 = Math.round(u), n = L.loop ? ((n0 % N) + N) % N : clamp(n0, 0, N - 1), p = L.cells[n], [a, b] = voisins(L, n), t = u - n0; const P = [p[0] * C, p[1] * C];
    if (!a || !b) { const q = b || a; if (!q) return [P[0], P[1], 0]; const sg = b ? 1 : -1, dx = (q[0] - p[0]) * sg, dy = (q[1] - p[1]) * sg; return [P[0] + dx * t * C, P[1] + dy * t * C, Math.atan2(dy, dx)]; }
    const ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1]; if (ax + bx === 0 && ay + by === 0) return [P[0] + bx * t * C, P[1] + by * t * C, Math.atan2(by, bx)];
    const r = C / 2, cx = P[0] + (ax + bx) * r, cy = P[1] + (ay + by) * r, a0 = Math.atan2(-by, -bx), a1 = Math.atan2(-ay, -ax), k = t + 0.5; let d = a1 - a0; d = Math.atan2(Math.sin(d), Math.cos(d)); const g = a0 + d * k; return [cx + Math.cos(g) * r, cy + Math.sin(g) * r, g + Math.sign(d) * Math.PI / 2];
  }
  function wagons(w, L) {
    const col = LRGB[(L.n - 1) % LRGB.length]; for (const g of L.wg) {
      const [x, y, a] = posRail(L, g.u); let z = 0; for (const k of w.h.ponts) { const [i, j] = k.split(',').map(Number), d = Math.abs(x - i * C) + Math.abs(y - j * C); if (d < 37 && (Math.abs(x - i * C) < 6 || Math.abs(y - j * C) < 6) && L.cells.some(q => q[0] === i && q[1] === j)) z = 0.62 * Math.cos(Math.PI * d / U / 2.45); }
      let f = Math.round(-a / (Math.PI / 4)) % 4; f = (f + 4) % 4; if (g.down > 0) { spr('r_wagon', x, y, 0.05, 1, { c: [0.6, 0.55, 0.52], m: 4, f1: 0.4 }); if (Math.random() < DT * 2) fumee(x, y, 0.3, 1, { a: 0.5 }); continue; }
      ombre(x, y + 2, 24, 0.55); spr('r_wagon', x, y, z, f, { o: y + 1 + z * 9 }); let b = null, q = 0; for (const k in g.c) if (g.c[k] > q) { q = g.c[k]; b = k; } const it = g.items[0]; if (it) spr('r_charge', x, y, z + 0.36, it.kind === 'mun' ? 13 : 12, { k: 0.92, o: y + 1.2 + z * 9 }); else if (b && q > 0.4) spr('r_charge', x, y, z + 0.34, META.r_charge.noms.indexOf(b + (q > w.wcap() * 0.5 ? 1 : 0)), { k: 0.98, o: y + 1.2 + z * 9 });
      const ca = Math.cos(a) * (g.dir || 1), sa = Math.sin(a) * (g.dir || 1); halo(x + ca * 15, y + sa * 15, z + 0.52, 13, col.map(v => v * 2.6 + 0.12), 0.95); lum(x + ca * 20, y + sa * 20, z + 0.6, 74, [1, 0.62, 0.28], 0.75, 0.9); if (g.hold === 'rue') halo(x, y, z + 1, 16, [1.6, 0.25, 0.1], 0.5 + 0.4 * Math.sin(T * 8));
    }
  }

  /* ---------------- ennemis ---------------- */
  const PAS = { rat: 24, automate: 31, scaph: 33, goudron: 32, taupe: 26, loco: 34, araignee: 34, golem: 40, saboteur: 34, forgeron: 36, egoutier: 32, cuirassier: 36, colosse: 66, escarbille: 22 }, BRUL = { golem: 1, escarbille: 1, colosse: 1, loco: 1 };
  let LOIN = 1;     // 1 quand la rue entière est à l'écran, 0 de près : le liseré ne sert que de loin
  const GROS = 1.16, CLAIR = [1.42, 1.40, 1.46];     // un peu plus grands et plus clairs que nature : on doit les lire de loin
  const LARG = { rat: 12, automate: 9, vespere: 15, escarbille: 11, saboteur: 9, spectre: 7, loco: 0, colosse: 0 };
  function ennemi(w, e) {
    let q = est.get(e.id); if (!q) { q = { type: e.type, x: e.x, y: e.y, d: h1(e.id) * 40, hp: e.hp, coup: 0, dir: 0, f: 0, lat: (h1(e.id * 1.37) - 0.5) * 2 * (LARG[e.type] == null ? 5 : LARG[e.type]), lx: 0, ly: 0 }; est.set(e.id, q); } const m = META['m_' + e.type], D = EN[e.type], nf = m ? m.nf || m.cols : 8, dx = e.x - q.x, dy = e.y - q.y, mv = hyp(dx, dy); if (mv < 60) q.d += mv; q.x = e.x; q.y = e.y; q.v = 1; const hx = e.dx, hy = e.dy == null ? 0 : e.dy; { const k = 1 - Math.exp(-DT * 5); q.lx = lerp(q.lx, -hy * q.lat, k); q.ly = lerp(q.ly, hx * q.lat * 0.8, k); } if (Math.abs(hx) + Math.abs(hy) > 0.1) q.dir = Math.abs(hx) >= Math.abs(hy) ? (hx >= 0 ? 0 : 2) : (hy < 0 ? 1 : 3); if (e.hp < q.hp - e.maxHp * 0.004) q.coup = Math.max(q.coup, 0.6); q.hp = e.hp; q.coup = Math.max(0, q.coup - DT * 7);
    if (e.under) { if (Math.random() < DT * 14) { poussiere(e.x, e.y, 14, 2); eclabousse(e.x, e.y, 0.1, 1, [0.03, 0.026, 0.022], 40); } q.f = 0; if ((q.tr = (q.tr || 0) + mv) > 16) { q.tr = 0; tache(e.x, e.y, 15, 6, 0.5, 14); } return; }
    const X = e.x + q.lx, Y = e.y + q.ly;
    const vis = w.visible(e), gel = e.freeze > 0, lent = (e.slowT > 0 && e.slow > 0) || e.fslow > 0, brul = e.burn && e.burn.length > 0; const fr = e.type === 'spectre' ? T * 7 + e.id : e.type === 'vespere' ? T * 15 + e.id * 3 : q.d / (PAS[e.type] || 32) * nf; const f = q.dir * nf + Math.floor(fr) % nf, z = e.fly ? 1.5 + 0.09 * Math.sin(T * 3 + e.id) : e.type === 'spectre' ? 0.1 + 0.05 * Math.sin(T * 2.4 + e.id) : 0; q.f = f;
    const a = D.stealth && !vis ? 0.17 : e.type === 'spectre' ? 0.86 : 1, k = gel ? [0.55, 0.85, 1.5] : lent ? [0.78, 0.95, 1.3] : e.risen ? [0.85, 0.68, 1.3] : brul ? [1.25, 0.92, 0.8] : e.expose > 0 ? [1.25, 1.12, 0.8] : BL, kk = CLAIR.map((v, i) => (1.16 + (v - 1.16) * LOIN) * k[i]); q.a = a; if (a > 0.3 && !D.boss) lum(X, Y, 0.55, 40 + D.size, L_.brume, 0.14 + 0.3 * LOIN, 0.9); if (a > 0.3) ombre(X, Y + 1, (D.size || 12) * 1.7, e.fly ? 0.45 : 0.9);
    spr('m_' + e.type, X, Y, z, f, { c: kk, k: GROS, a, f1: a > 0.3 ? 0.34 * LOIN + 0.05 : 0, f3: q.coup * (D.boss ? 0.14 : 0.45), o: Y + (e.fly ? 60 : 0) }); const cz = z + Math.min(1.1, D.size / 26);
    if (e.risen) halo(X, Y, 0.3, 28, [0.20, 0.07, 0.6], 0.5); if (e.type === 'spectre') { lum(X, Y, 0.9, 120, L_.brume, 0.85, 0.9); halo(X, Y, cz, 40, [0.22, 0.08, 0.7], 0.42); } if (BRUL[e.type]) lum(X, Y, 0.7, D.boss ? 230 : 86, L_.feu, (D.boss ? 1.5 : 0.7) * (0.85 + 0.15 * Math.sin(T * 11 + e.id)), 0.9);
    if (e.type === 'loco' && Math.random() < DT * 26) fumee(X + hx * 26, Y + hy * 26, 2.3, 1, { d: 22, gr: 44, vie: 2.2, vz: 1.5, a: 0.75, c: Math.random() < 0.35 ? [0.06, 0.02, 0.12] : [0.022, 0.02, 0.024] }); if (e.type === 'colosse' && Math.random() < DT * 9) fumee(X, Y, 3, 1, { d: 20, gr: 36, a: 0.6, c: [0.03, 0.026, 0.026] }); if (e.type === 'goudron' && Math.random() < DT * 2.2) tache(X, Y, 13, 7, 0.75, 22); if (e.type === 'escarbille' && Math.random() < DT * 9) feu(X, Y, 0.25, 1, { d: 10, vie: 0.35 });
    if (e.hp < e.maxHp * 0.45 && CHAIR[e.type] && R.opt.sang && (q.sg = (q.sg || 0) + mv) > 26) { q.sg = 0; tache(X + rd(-4, 4), Y + rd(-3, 3), rd(5, 9), Math.random() * 4 | 0, 0.85, 45); }
    if (brul) { if (Math.random() < DT * 13) feu(X, Y, z + 0.15, 1, { d: D.size * 1.2, vie: 0.4, e: D.size * 0.4 }); lum(X, Y, 0.8, 84, L_.feu, 0.8 * (0.8 + 0.2 * Math.sin(T * 17 + e.id)), 0.9); } if (e.stun > 0 && h1(Math.floor(T * 12) + e.id) > 0.45) eclair([X - 9, Y, cz - 0.2], [X + 9, Y, cz + 0.35], [0.22, 0.6, 1.6], 0.7, 0.8, e.id, 0.7); if (e.shield > 0) { halo(X, Y, cz, D.size * 3.4, [0.25, 0.16, 0.8], 0.36); fx(X, Y, cz, D.size * 2.7, D.size * 2.9, [0.5, 0.35, 1.4], 0.5, 5, 0, 0, 0, 0.5); }
  }

  /* ---------------- projectiles ---------------- */
  function projectile(w, p) {
    let q = pst.get(p); const s = w.s;
    if (!q) { const tw = p.src ? twDe(w, p.src) : null, e = tw && etat(tw); q = { m: tw && p.k !== 'bomblet' && p.k !== 'ball' ? bouche(tw, e, e.bout) : null, x: p.x, y: p.y, d: 0 }; if (p.k === 'bullet' || p.k === 'snipe') q.L = Math.max(20, hyp((p.lx || 0) - p.x, (p.ly || 0) - p.y)); pst.set(p, q); }
    switch (p.k) {
      case 'bullet': case 'snipe': { if (!q.m) break; const e = s.enemies.find(z => z.id === p.tid), t = e ? coeur(e) : [p.lx, p.ly + 10, 0.4], r = hyp(p.lx - p.x, p.ly - p.y), u = clamp(1 - r / q.L, 0, 1), P = [lerp(q.m[0], t[0], u), lerp(q.m[1], t[1], u), lerp(q.m[2], t[2], u)], l = (p.k === 'snipe' ? 46 : 21) / q.L, v = Math.max(0, u - l), Q = [lerp(q.m[0], t[0], v), lerp(q.m[1], t[1], v), lerp(q.m[2], t[2], v)], c1 = p.burn ? [2.4, 0.7, 0.16] : p.k === 'snipe' ? [1.1, 1.5, 2.1] : [2.4, 1.35, 0.42]; trait(Q, P, 7, c1, 0.35, 4); trait(Q, P, p.k === 'snipe' ? 2.4 : 1.8, c1.map(x => x * 1.3), 1, 4); break; }
      case 'shell': case 'bomblet': case 'skyshell': {
        if (p.k === 'skyshell') { if (p.t < 0) break; const u = clamp(p.t / p.dur, 0, 1), z = 15 * (1 - u * u), y = p.y1, x = p.x1 + (1 - u) * 50; trait([x + 26, y, z + 5], [x, y, z], 8, [2.2, 0.9, 0.25], 0.6, 4); halo(x, y, z, 22, [2.4, 1.1, 0.35], 0.9); lum(x, y, Math.min(3, z), 150, L_.feu, 0.7 * u); break; }
        const u = clamp(p.t / p.dur, 0, 1), d = hyp(p.x1 - p.x0, p.y1 - p.y0), h = ((p.k === 'bomblet' ? 26 : 78) + d * 0.2) / KZ, a = q.m || [p.x0, p.y0, 0.2], x = lerp(a[0], p.x1, u), y = lerp(a[1], p.y1, u), z = lerp(a[2], 0.05, u) + 4 * h * u * (1 - u), r = p.k === 'bomblet' ? 5 : 7 + (p.big || 1) * 0.9; ombre(x, y, 12, 0.6 * (1 - Math.min(1, z / 6)) + 0.1);
        fx(x, y, z, r, r, [0.03, 0.028, 0.03], 1, 10, 1, 0, 0, 0.6); const hot = p.fire ? 1 : 0.35; halo(x, y, z, r * 3.4, [1.9, 0.62, 0.14], 0.55 * hot); if ((q.d += DT) > 0.028) { q.d = 0; fumee(x, y, z, 1, { d: r * 0.7, gr: 9, vie: 0.8, a: 0.34, vz: 0.1, c: [0.11, 0.10, 0.10], e: 0.5 }); if (p.fire) feu(x, y, z, 1, { d: 9, vie: 0.22, v: 3 }); } if (p.fire) lum(x, y, z, 120, L_.feu, 0.6); break;
      }
      case 'ball': { const x = p.x, y = p.born < 0.4 ? p.y : p.y, z = 0.85, k = 0.85 + 0.15 * Math.sin(T * 31); halo(x, y, z, p.r * 1.5 * k, [0.30, 0.22, 1.2], 0.55); halo(x, y, z, 26 * k, [1.1, 1.0, 2.6], 1); lum(x, y, z, 210, [0.4, 0.42, 1], 1.9 * k); for (let i = 0; i < 3; i++) { const a = h1(Math.floor(T * 16) + i * 7) * TAU, r = 18 + 20 * h1(i + Math.floor(T * 16)); eclair([x, y, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, 0.1], [0.4, 0.35, 1.6], 0.8, 0.8, i, 0.7); } break; }
    }
  }

  /* ---------------- effets datés et particules ---------------- */
  function joue(dt, dr) {   // dr : temps réel, pour ce qui a été posé pendant la pause
    for (const f of evts) {
      f.t += dt || (f.pz ? dr : 0); const u = clamp(f.t / f.vie, 0, 1), i = 1 - u; switch (f.k) {
        case 'flash': lum(f.x, f.y, f.z, f.r, f.c, f.e * i * i, 1); break;
        case 'boule': halo(f.x, f.y, f.z, f.r * (0.7 + 0.5 * u), f.c, 0.95 * i); fx(f.x, f.y, f.z, f.r * 1.5, f.r * 1.2, f.c, 0.6 * i, 6, 0, f.g, 0, 0.5); break;
        case 'tirf': { const k = f.c || [2.6, 1.35, 0.42], r = f.r * (0.8 + 0.4 * h1(f.g)); lum(f.x, f.y, f.z, 120 + f.r * 3.2, f.c ? L_.tesla : [1, 0.6, 0.24], 1.9 * f.l * i, 0.9); fx(f.x, f.y, f.z, r, r, k, i, 6, 0, f.g, 0, 0.6); if (f.a != null) { const q = [f.x + Math.cos(f.a) * r * 1.15, f.y + Math.sin(f.a) * r * 1.15, f.z]; trait(q, [f.x, f.y, f.z], r * 0.5, k, i, 4, 0, 0.5); } halo(f.x, f.y, f.z, r * 2.1, [k[0] * 0.5, k[1] * 0.5, k[2] * 0.5], 0.5 * i); break; }
        case 'arc': { const a = Math.min(1, i * 1.8); for (let n = 1; n < f.P.length; n++) { eclair(f.P[n - 1], f.P[n], f.c, f.ep, a, f.g + n); const p = f.P[n]; lum(p[0], p[1], p[2] + 0.3, 170, [f.c[0] * 0.6 + 0.05, f.c[1] * 0.6 + 0.05, 1], 1.7 * a, 0.9); halo(p[0], p[1], p[2], 34, f.c, 0.7 * a); } const p = f.P[0]; lum(p[0], p[1], Math.min(4, p[2]), 200, [0.24, 0.6, 1], 1.5 * a, 0.9); break; }
        case 'gauss': { trait(f.p, f.q, 30 * (1 + u), [0.25, 0.55, 1.4], 0.55 * i, 14); trait(f.p, f.q, 5 * i + 1, [1.7, 2.1, 2.8], i, 12); for (let n = 1; n < 5; n++) lum(lerp(f.p[0], f.q[0], n / 5), lerp(f.p[1], f.q[1], n / 5), 0.8, 150, [0.3, 0.62, 1], 1.2 * i, 0.9); break; }
        case 'rayon': { trait(f.p, f.q, 17, [1.2, 0.8, 0.34], 0.6 * i, 14); trait(f.p, f.q, 2.6, [2.6, 2.2, 1.4], i, 12); halo(f.q[0], f.q[1], f.q[2], 36, [1.8, 1.1, 0.45], 0.9 * i); lum(f.q[0], f.q[1], f.q[2] + 0.2, 120, L_.phare, 1.5 * i, 0.9); break; }
        case 'trace': trait(f.p, f.q, 2.2, f.c || [2.4, 1.35, 0.42], i, 9); break;
        case 'onde': { const r = f.r * (0.25 + 0.75 * Math.sqrt(u)) * 2.44; auSol(f.x, f.y, r, r * SE, f.c, 0.85 * i, 5); auSol(f.x, f.y, r * 1.05, r * SE * 1.05, f.c, 0.25 * i, 15); break; }
      }
    }
    for (let i = evts.length - 1; i >= 0; i--) if (evts[i].t >= evts[i].vie) evts.splice(i, 1);
    let n = 0; const dt0 = dt; for (const p of parts) {
      dt = dt0 || (p.pz ? dr : 0); p.t += dt; if (p.t >= p.vie) continue; parts[n++] = p; const u = p.t / p.vie, fr = p.fr ? Math.exp(-dt * p.fr) : 1; p.vx *= fr; p.vy *= fr; p.vz -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.z < 0.02 && p.vz < 0) { if (p.reb) { p.z = 0.02; p.vz *= -0.35; p.vx *= 0.5; p.vy *= 0.5; } else if (p.k === 'g') { p.t = p.vie; continue; } else p.z = 0.02; }
      if (p.k === 't') { const k = 0.022, a = 1 - u * u; trait([p.x - p.vx * k, p.y - p.vy * k, Math.max(0.01, p.z - p.vz * k)], [p.x, p.y, p.z], p.d * 2.2, p.c, a * p.a, p.m ? 12 : 4, p.m || 0, 0.3); continue; }
      const d = Math.max(1, p.d + p.gr * p.t), a = p.a * (p.k === 'f' ? ss(0, 0.12, u) * (1 - u) : p.k === 'b' ? (1 - u) * 1.2 : 1); p.o += p.vo * dt; if (p.k === 'b') { const f = 1 - u * 0.75; fx(p.x, p.y, p.z, d, d, [p.c[0] * f, p.c[1] * f * f, p.c[2] * f * f * f], a, p.i, p.m, p.o, 0, 0.4); } else fx(p.x, p.y, p.z, d, d, p.c, a, p.i, p.m, p.o, 0, 0.35);
    } parts.length = n;
  }

  /* ---------------- une image ---------------- */
  const LUNE = [1, 1, 1];
  R.draw = (w, ui, dt, reel) => {
    LOIN = 1 - ss(0.85, 1.7, R.s); DT = dt; DP = R.pause ? reel || 0 : 0; T = R.time += dt; TA = R.ta += (reel == null ? dt : reel); const s = w.s, h = w.h; PATH = w.paths[0]; SPR.length = SOLS.length = LUM.length = FX.length = 0; meteo(reel == null ? dt : reel); prevoir(w);
    if (R.leveJour) { R.aube = Math.min(1, R.aube + (reel || dt) / 7); R.pluie = Math.max(0, 1 - R.aube * 2.2); }
    // sol : taches, rails, socles, tas
    let n = 0; for (const d of decals) { d.t += dt; if (d.t > d.vie) continue; decals[n++] = d; const a = d.a * Math.min(1, d.t * 9) * clamp((d.vie - d.t) / 12, 0, 1), r = d.r * (0.8 + 0.2 * Math.min(1, d.t * 2)); plat(GL3.tex.sang, d.x, d.y, r, r * SE, a, (d.k + (d.s < 0 ? 1 : 0)) / 8, (d.k + (d.s < 0 ? 0 : 1)) / 8); } decals.length = n;
    for (const [k, t] of h.tar) { const [i, j] = k.split(',').map(Number); plat(GL3.tex.sang, i * C, j * C, 25, 19, 0.92 * clamp(t, 0, 1), 7 / 8, 1); }
    for (const L of h.lines) rails(w, L.cells, L); for (const k of h.ponts) { const [i, j] = k.split(',').map(Number); spr(w.street.get(k) === 'h' ? 'r_pontv' : 'r_ponth', i * C, j * C, 0, 0, { o: j * C + 22 }); }
    SOC.forEach((q, si) => { const x = V3.mid(q[0]), y = V3.mid(q[1]); if (!s.towers[si] || q[2] === 'b' || q[2] === 'r') spr('r_socle_' + q[2], x, y, 0, 0, { o: y - 30, f3: ui && ui.hov && ui.hov.t === 'socle' && ui.hov.si === si && !s.towers[si] ? 0.35 : 0 }); if (q[2] === 'r') { lum(x - 31, y - 30, 1.7, 170, L_.gun, 1.1, 0.9); halo(x - 31, y - 30, 1.7, 26, [1.3, 0.75, 0.3], 0.5); } });
    for (const d of h.dep) if (!d.hid && !h.mach.some(m => m.dep === d)) { if (d.left > 0) spr('r_tas', d.x, d.y, 0, 'fcu'.indexOf(d.k) * 3 + (d.left > d.max * 0.6 ? 0 : d.left > d.max * 0.25 ? 1 : 2), {}); else plat(GL3.tex.sang, d.x, d.y, 34, 26, 0.8, 6 / 8, 7 / 8); }
    for (const q of h.wrecks) { const g = Math.floor(h1(q.x * 3.3 + q.y) * 10) % 10, k = clamp((q.T - q.t) * 2, 0, 1), fin = clamp(1 - q.t / 10, 0, 1); spr(q.big ? 'r_grosse' : 'r_epaves', q.x, q.y, 0, q.big ? 0 : g, { a: k, k: q.big ? 1 : clamp(0.75 + w.wsum(q) / 60, 0.75, 1.15) }); lum(q.x, q.y, 0.4, 46 + 34 * fin, L_.brume, 0.28 + 0.9 * fin * (0.6 + 0.4 * Math.sin(T * (4 + 8 * fin))), 0.9); if (fin > 0 && Math.random() < DT * 7 * fin) fumee(q.x, q.y, 0.1, 1, { c: [0.06, 0.025, 0.14], d: 10, gr: 18, a: 0.5, vie: 1.1 }); }
    // machines, tourelles, wagons, ennemis
    for (const m of h.mach) machine(w, m); s.towers.forEach((tw, si) => { if (tw) tourelle(w, si, tw); }); for (const L of h.lines) wagons(w, L);
    for (const q of est.values()) q.v = 0; for (const e of s.enemies) if (!e.dead) ennemi(w, e); if (est.size > 60) for (const [id, q] of est) if (!q.v && !q.mort) est.delete(id); else if (q.mort && (q.fin = (q.fin || 0) + 1) > 30) est.delete(id);
    for (const m of morts) { m.t += dt; const u = clamp(m.t / m.vie, 0, 1); if (u < 1) { spr('m_' + m.type, m.x, m.y, Math.max(0, m.z - m.t * m.t * 5), m.f, { c: CLAIR, k: GROS, m: 2, f1: u, f3: m.g, a: m.a, o: m.y - 1 }); if (Math.random() < DT * 10) part({ x: m.x + rd(-10, 10), y: m.y + rd(-6, 6), z: rd(0.1, 0.9), vx: rd(-8, 8), vy: rd(-4, 4), vz: rd(0.6, 1.4), g: 0, vie: 0.8, d: 9, gr: 6, c: [0.22, 0.07, 0.6], a: 0.6, i: 1, m: 0.2, o: 0, vo: 1, k: 'f' }); } } for (let i = morts.length - 1; i >= 0; i--) if (morts[i].t >= morts[i].vie) morts.splice(i, 1);
    for (const b of s.barricades) spr(Math.abs(Math.cos(b.ang)) > 0.7 ? 'r_barh' : 'r_barv', b.x, b.y, 0, 0, {});
    lanterne(s); for (const p of s.proj) projectile(w, p);
    for (const f of s.fires) { const k = clamp(f.t, 0, 1); if (Math.random() < DT * f.r * 0.5) feu(f.x + rd(-0.7, 0.7) * f.r, f.y + rd(-0.5, 0.5) * f.r, 0.05, 1, { d: 22, vie: 0.6, vz: 1.3, e: 2 }); lum(f.x, f.y, 0.7, f.r * 3.4, L_.feu, 1.3 * k * (0.8 + 0.2 * Math.sin(T * 15 + f.x)), 1); if (Math.random() < DT * 3) fumee(f.x, f.y, 0.8, 1, { d: 18, a: 0.5, c: [0.02, 0.018, 0.018] }); }
    for (const m of s.smokes) if (Math.random() < DT * 9) fumee(m.x + rd(-0.6, 0.6) * m.r, m.y + rd(-0.4, 0.4) * m.r, 0.2, 1, { d: 26, gr: 20, a: 0.4, vz: 0.3, vie: 1.5 });
    for (const [a, b] of h.fences) { const p = bouche(a, etat(a), 0), q = bouche(b, etat(b), 0); p[2] = Math.min(p[2], 1.7); q[2] = Math.min(q[2], 1.7); eclair(p, q, [0.22, 0.55, 1.5], 1, 0.8, a.id, 0.8); for (let i = 1; i < 4; i++) lum(lerp(p[0], q[0], i / 4), lerp(p[1], q[1], i / 4), 0.9, 130, L_.tesla, 0.7, 0.9); }
    joue(dt, reel || 0);
    // éclairage de la rue
    const nuit = 1 - R.aube; for (const [i, b] of ((META.carte || {}).becs || []).entries()) { const k = nuit * (0.94 + 0.06 * Math.sin(TA * 8 + i * 9) * Math.sin(TA * 3.1 + i)); lum(b[0], b[1], b[2], 205, [1, 0.56, 0.24], 1.25 * k, 0); halo(b[0], b[1], b[2], 34, [1.2, 0.66, 0.26], 0.42 * k); }
    if (ui && ui.ghostS) fantome(w, ui, T); if (ui && ui.dessous) ui.dessous();
    SPR.sort((a, b) => a.o - b.o); SOLS.sort((a, b) => a.o - b.o); const S = SOLS.concat(SPR), q = R.dpr * R.q, k = R.s * q; R.shake = Math.max(0, (R.shake || 0) - (reel || dt) * 14 * (0.3 + (R.shake || 0) * 0.3)); const sx = R.shake ? Math.sin(TA * 71) * R.shake * q : 0, sy = R.shake ? Math.cos(TA * 83) * R.shake * q : 0;
    const L = R.opt.eclairs ? orage.l : 0, av = 1 + 0.05 * Math.sin(TA * 0.13), suns = [{ d: [-0.45, -0.52, 0.726], c: [0.10 * nuit * av, 0.125 * nuit, 0.18 * nuit], sol: 0 }]; if (R.aube > 0.01) suns.push({ d: [0.889, -0.254, 0.381], c: [1.7 * R.aube, 1.05 * R.aube, 0.58 * R.aube], sol: 0 }); if (L > 0.01) { const d = [orage.x, -0.55, 0.62], g = hyp(...d); suns.push({ d: d.map(v => v / g), c: [0.8 * L, 0.95 * L, 1.35 * L], sol: 0.75 }); }
    const vague = s.queue && s.queue.length ? 1 : 0; R.pb = lerp(R.pb || 0.6, 0.62 + 0.3 * vague, 0.02); R.stats = { spr: S.length, lum: LUM.length, fx: FX.length, parts: parts.length };
    if (R.leak > 0) R.leak -= (reel || dt) * 1.1;
    GL3.frame({ map: { c: IM.carte.t.c, g: IM.carte.t.g, becs: IM.carte_becs.t.c, aube: IM.carte_aube.t.c, x0: META.carte.x0, y0: META.carte.y0, w: META.carte.w, h: META.carte.h }, ox: R.ox * q + sx, oy: R.oy * q + sy, s: k, t: TA % 1000, lune: [1 + 1.5 * L, 1 + 1.8 * L, 1 + 2.4 * L], bec: 3.7, aube: R.aube, pluie: R.pluie, brume: 0.30 * nuit, expo: 1.25, rouge: Math.max(0, R.leak || 0), gris: ui && ui.gris || 0, porte: [-30, 160, 250, R.pb * nuit], sprites: S, lights: LUM, suns, fx: FX });
    R.debut = false; if (!R.sansDessus) dessus(w, ui, T);
  };
  function lanterne(s) {
    const x = 38 * C, y = 15 * C, k = clamp(s.lives / s.livesMax, 0, 1), v = 0.9 + 0.1 * Math.sin(T * 7) * Math.sin(T * 3.3), n = 1 - R.aube * 0.8, c1 = [1, lerp(0.24, 0.58, k), lerp(0.06, 0.24, k)]; spr('r_lanterne', x, y, 0, 0, {}); halo(x, y, 2.35, 150, c1, 0.42 * (0.35 + 0.65 * k) * v * n); halo(x, y, 2.3, 60, [1.8, 1.1 * k + 0.3, 0.4], 0.6 * v * n); lum(x, y, 2.4, 420, c1, (0.7 + 1.5 * k) * v * n, 0.55); if (Math.random() < DT * 5) part({ x: x + rd(-5, 5), y: y + 2, z: 2.3, vx: rd(-7, 7), vy: rd(-4, 4), vz: rd(1.2, 2.4), g: -0.4, vie: 1.2, d: 1.4, gr: 0, c: [2.4, 1.2, 0.35], a: 0.9, k: 't' }); if (R.leak > 0) { lum(x, y, 2.4, 520, [1, 0.10, 0.04], 3 * R.leak); halo(x, y, 2.3, 260, [1.4, 0.12, 0.05], 0.8 * R.leak); }
  }
  // fantôme de ce qu'on s'apprête à poser
  function fantome(w, ui, t) { const g = ui.ghostS, col = g.ok ? [1.0, 0.82, 0.42] : [1.2, 0.18, 0.10]; if (g.t === 'tour') { const nm = nomT(g.type, g.lvl || 1, g.spec), x = g.x, y = g.y, z = g.z || 0; spr(nm[0], x, y, z, 0, { m: 3, c: col, a: 0.8 }); if (nm[1]) spr(nm[1], x, y, z + PONT[g.lvl || 1], cran(g.a || 0), { m: 3, c: col, a: 0.8, o: y + 0.4 }); } else { spr('r_' + g.type + '1', g.x, g.y, 0, 0, { m: 3, c: col, a: 0.8 }); if (g.type === 'glan') spr('r_bras1', g.x, g.y, 0.74, 21, { m: 3, c: col, a: 0.8, o: g.y + 1 }); if (g.type === 'ext') spr('r_molette', g.x - 8, g.y - 5, 2.18, 0, { m: 3, c: col, a: 0.8, o: g.y + 1 }); if (g.type === 'capt') spr('r_cloche1', g.x, g.y, 0.49, 0, { m: 3, c: col, a: 0.6, o: g.y + 1 }); } lum(g.x, g.y, 1.4, 190, col, 0.5); }

  /* ---------------- aides de jeu, dessinées par-dessus ---------------- */
  const STATE = { plein: ['pleine', '#ffb04a'], epuise: ['vide', '#c9bda2'], panne: ['en panne', '#ff6a4a'], arret: ['arrêtée', '#c9bda2'], repos: ['refroidit', '#ff9a5a'] };
  R.stateOf = m => STATE[m.state] || (/^manque/.test(m.state) ? [m.state, '#ffd04a'] : null);
  const hexA = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;
  const PX = (x, y, z) => [x * R.s + R.ox, (y * SE - (z || 0) * KZ) * R.s + R.oy];
  function ell(x, y, r, col, o) { o = o || {}; const [a, b] = PX(x, y); c.beginPath(); c.ellipse(a, b, r * R.s, r * SE * R.s, 0, 0, TAU); if (o.f) { c.fillStyle = hexA(col, o.f); c.fill(); } c.setLineDash(o.d || []); c.lineDashOffset = -T * 12; c.strokeStyle = 'rgba(8,6,4,0.55)'; c.lineWidth = (o.w || 1.6) + 2; c.stroke(); c.strokeStyle = hexA(col, o.a || 0.9); c.lineWidth = o.w || 1.6; c.stroke(); c.setLineDash([]); }
  function quad(x0, y0, x1, y1) { const P = [PX(x0, y0), PX(x1, y0), PX(x1, y1), PX(x0, y1)]; c.beginPath(); P.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); }
  function coins(x, y, r, col, a) { const g = 11 + 1.5 * Math.sin(TA * 4); c.strokeStyle = 'rgba(8,6,4,0.7)'; for (const z of [4.4, 2]) { c.lineWidth = z; if (z < 3) c.strokeStyle = hexA(col, a || 1); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo(...PX(x + i * (r - g), y + j * r)); c.lineTo(...PX(x + i * r, y + j * r)); c.lineTo(...PX(x + i * r, y + j * (r - g))); c.stroke(); } } }
  function mot(x, y, s, px, col, o) { o = o || {}; c.font = `${o.w || 600} ${px}px "Barlow Condensed","Arial Narrow",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (o.fond) { const W = c.measureText(s).width + px * 0.9, H = px * 1.4; c.fillStyle = 'rgba(14,11,9,0.88)'; c.fillRect(x - W / 2, y - H / 2, W, H); c.fillStyle = o.fond; c.fillRect(x - W / 2, y + H / 2 - 2, W, 2); } else { c.strokeStyle = 'rgba(8,6,4,0.9)'; c.lineWidth = px * 0.26; c.lineJoin = 'round'; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y + px * 0.04); }
  R.mot = mot;
  function barre(x, y, W, k, H, col) { c.fillStyle = 'rgba(8,6,5,0.85)'; c.fillRect(x - W / 2 - 1, y - 1, W + 2, H + 2); c.fillStyle = col || (k > 0.5 ? '#c9b27a' : k > 0.25 ? '#d9823e' : '#c8321e'); c.fillRect(x - W / 2, y, W * clamp(k, 0, 1), H); }
  function trace(cells, loop) { c.beginPath(); cells.forEach(([i, j], n) => { const p = PX(i * C, j * C); n ? c.lineTo(...p) : c.moveTo(...p); }); if (loop) c.closePath(); }
  function chemin(cells, col, o) { trace(cells, o && o.loop); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = 'rgba(8,6,4,0.55)'; c.lineWidth = ((o && o.w) || 5) + 3; c.stroke(); c.strokeStyle = col; c.lineWidth = (o && o.w) || 5; if (o && o.d) c.setLineDash(o.d); c.stroke(); c.setLineDash([]); c.lineCap = 'butt'; c.lineJoin = 'miter'; }
  function dessus(w, ui, t) {
    const s = w.s, h = w.h, q = R.dpr; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, ov.width, ov.height); if (!ui || ui.muet) return; c.setTransform(q, 0, 0, q, 0, 0); const pt = clamp(R.s * 12.5, 11, 15), pose = ui.tool || ui.draft;
    // quadrillage pendant la pose
    if (pose) { c.lineWidth = 1; c.strokeStyle = 'rgba(236,222,190,0.13)'; c.beginPath(); for (let i = 1; i <= V3.GW; i++) { c.moveTo(...PX((i - 0.5) * C, C / 2)); c.lineTo(...PX((i - 0.5) * C, (V3.GH - 0.5) * C)); } for (let j = 1; j <= V3.GH; j++) { c.moveTo(...PX(C / 2, (j - 0.5) * C)); c.lineTo(...PX((V3.GW - 0.5) * C, (j - 0.5) * C)); } c.stroke(); for (const [k, o] of w.occ) if (o.t === 'ruine') { const [i, j] = k.split(',').map(Number); quad((i - 0.5) * C, (j - 0.5) * C, (i + 0.5) * C, (j + 0.5) * C); c.fillStyle = 'rgba(190,50,30,0.20)'; c.fill(); } }
    // lignes : leur couleur apparaît quand on s'en occupe
    const selL = ui.sel && ui.sel.t === 'line' ? ui.sel.L : null, hovL = ui.hov && ui.hov.t === 'line' ? ui.hov.L : null; for (const L of h.lines) if (pose || L === selL || L === hovL) { c.globalAlpha = L === selL ? 0.95 : L === hovL ? 0.8 : 0.6; chemin(L.cells, lcol(L), { w: L === selL ? 5 : 3.5, loop: L.loop }); c.globalAlpha = 1; if (L === selL || pose) { const e = L.cells[Math.floor(L.cells.length / 2)], [x, y] = PX(e[0] * C, e[1] * C); c.beginPath(); c.arc(x, y, 10, 0, TAU); c.fillStyle = '#14100c'; c.fill(); c.strokeStyle = lcol(L); c.lineWidth = 2; c.stroke(); mot(x, y, String(L.n), 13, lcol(L), { w: 700 }); } } if (selL) selL.st.forEach(p => { if (p.m) coins(p.m.x, p.m.y, 40, lcol(selL)); else if (s.towers[p.si]) coins(s.towers[p.si].x, s.towers[p.si].y, 40, lcol(selL)); });
    // choix en cours : portée, liaisons
    if (ui.sel && ui.sel.t === 'socle') { const si = ui.sel.si, tw = s.towers[si], [x, y] = NUIT.soclesFix[si]; coins(x, y, 43, '#ffd98a'); const st = tw ? w.stats(tw) : ui.ghost ? w.statsAt(ui.ghost, si) : null; if (st) { ell(x, y, st.range || st.light || 100, '#ffe0a0', { f: 0.05, d: [9, 6] }); if (st.minRange) ell(x, y, st.minRange, '#ff7a5a', { f: 0.07, d: [4, 5] }); } if (tw && tw.aimPt) cible(tw.aimPt.x, tw.aimPt.y); if (tw && w.linked(si)) for (const L of h.lines) if (L.st.some(p => p.si === si)) { c.globalAlpha = 0.55; chemin(L.cells, lcol(L), { w: 3, loop: L.loop }); c.globalAlpha = 1; } }
    if (ui.sel && ui.sel.t === 'mach' && h.mach.includes(ui.sel.m)) { const m = ui.sel.m, S = w.ms(m); coins(m.x, m.y, 42, '#ffd98a'); if (S.r) ell(m.x, m.y, S.r, m.type === 'capt' ? '#b594ff' : '#ffcf7a', { f: 0.05, d: [9, 6] }); if (m.type === 'glan') for (const p of h.wrecks) if (hyp(p.x - m.x, p.y - m.y) <= S.r) { const [a, b] = PX(p.x, p.y, 0.7); mot(a, b, String(Math.round(w.wsum(p))), 13, COL.f); } } if (ui.sel && ui.sel.t === 'dep') coins(ui.sel.d.x, ui.sel.d.y, 42, COL[ui.sel.d.k]);
    // pose d'une machine
    if (ui.tool === 'ext') for (const d of h.dep) if (!d.hid && d.left > 0 && !h.mach.some(m => m.dep === d)) coins(d.x, d.y, 42, COL[d.k]);
    if (ui.tool && MT[ui.tool] && ui.block) { const S = MT[ui.tool], [i, j] = ui.block, ok = !ui.why, x = V3.mid(i), y = V3.mid(j); quad(x - 40, y - 40, x + 40, y + 40); c.fillStyle = ok ? 'rgba(160,200,110,0.16)' : 'rgba(220,60,30,0.22)'; c.fill(); coins(x, y, 40, ok ? '#a9d07c' : '#ff5a3a'); if (S.lv[0].r) ell(x, y, S.lv[0].r, ok ? '#ffcf7a' : '#ff5a3a', { f: 0.05, d: [9, 6] }); }
    // tracé du rail
    if (ui.tool === 'rail') {
      for (const L of h.lines) if (!L.loop) for (const e of [L.cells[0], L.cells[L.cells.length - 1]]) ell(e[0] * C, e[1] * C, 15 + 2 * Math.sin(TA * 6), lcol(L), { w: 2 }); const D = ui.draft;
      if (D && D.cells.length) { const from = D.ext ? D.ext.cells.length - 1 : 0; D.cells.slice(Math.max(0, from)).forEach(([i, j]) => { quad((i - 0.5) * C + 3, (j - 0.5) * C + 3, (i + 0.5) * C - 3, (j + 0.5) * C - 3); c.fillStyle = w.street.has(key(i, j)) ? 'rgba(255,170,80,0.34)' : 'rgba(255,236,190,0.2)'; c.fill(); }); chemin(D.cells.slice(Math.max(0, from)), D.ext ? lcol(D.ext) : '#ffeec4', { w: 4, d: [10, 6] }); if (D.cut) { c.globalAlpha = 0.8; chemin(D.cut, '#ff5032', { w: 8 }); c.globalAlpha = 1; } for (const p of D.touch || []) { if (p.m) coins(p.m.x, p.m.y, 41, '#fff1c4'); else { const [x, y] = NUIT.soclesFix[p.si]; coins(x, y, 41, '#fff1c4'); } } const e = D.cells[D.cells.length - 1]; ell(e[0] * C, e[1] * C, 13, D.why ? '#ff5a3a' : '#fff1c4', { f: 0.4, w: 2 }); }
      else if (ui.cell && !ui.touch) { const [i, j] = ui.cell; quad((i - 0.5) * C + 2, (j - 0.5) * C + 2, (i + 0.5) * C - 2, (j + 0.5) * C - 2); c.strokeStyle = ui.why ? 'rgba(255,90,58,0.9)' : 'rgba(255,241,196,0.95)'; c.lineWidth = 2; c.stroke(); }
    }
    if (ui.power && ui.mouse) { const [x, y] = ui.mouse; if (ui.power === 'barrage') ell(x, y, 70, '#ff7a4a', { f: 0.12, d: [8, 6] }); else ell(x, y, 34, ui.power === 'surtension' ? '#7fe7ff' : '#e8c46a', { f: 0.15 }); } if (ui.pick && ui.mouse) cible(ui.mouse[0], ui.mouse[1]);
    // vie des ennemis
    for (const e of s.enemies) { if (e.dead || e.under || (e.hp >= e.maxHp && !e.shield)) continue; const D = EN[e.type]; if (D.stealth && !w.visible(e)) continue; const m = META['m_' + e.type], H = (m ? m.ay : 60) / 2 * GROS + vol(e) * KZ + 4, q3 = est.get(e.id), [x, y] = PX(e.x + (q3 ? q3.lx : 0), e.y + (q3 ? q3.ly : 0)), W = D.boss ? 84 : clamp(D.size * 1.9 * R.s, 16, 46); if (!D.boss) barre(x, y - H * R.s, W, e.hp / e.maxHp, 3); }
    const B = s.enemies.find(e => !e.dead && EN[e.type].boss); R.boss = B || null; for (const b of s.barricades) { const [x, y] = PX(b.x, b.y, 1.1); barre(x, y, 40, b.hp / b.max, 3); }
    // état des machines
    for (const m of h.mach) { const z = R.stateOf(m), p = PX(m.x, m.y, ((META['r_' + m.type + Math.min(3, m.lvl)] || {}).ay || 100) / 2 / KZ * 0.86 + 0.2); if (z) mot(p[0], p[1], z[0], pt, z[1], { fond: z[1], w: 600 }); else if (pose || (ui.hov && ui.hov.m === m)) { const b = PX(m.x, m.y + 46); mot(b[0], b[1], MT[m.type].name + (m.dep ? ' de ' + V3.MAT[m.dep.k] : ''), pt, '#e6dcc4'); } } if (pose || ui.guideDep) for (const d of h.dep) if (!d.hid && !h.mach.some(m => m.dep === d)) { const p = PX(d.x, d.y + 40); mot(p[0], p[1], d.left > 0 ? Math.round(d.left) + ' ' + V3.MAT[d.k] : 'épuisé', pt, COL[d.k]); }
    for (const q2 of h.wrecks) if (q2.t < 10 && !q2.big) { const [x, y] = PX(q2.x, q2.y, 0.75); c.beginPath(); c.arc(x, y, 6, -Math.PI / 2, -Math.PI / 2 + TAU * q2.t / 10); c.strokeStyle = 'rgba(8,6,4,0.8)'; c.lineWidth = 4.5; c.stroke(); c.strokeStyle = '#b594ff'; c.lineWidth = 2.2; c.stroke(); }
    for (const p of s.proj) if (p.k === 'skyshell' && p.t < p.dur) cible(p.x1, p.y1);
    // messages flottants
    for (const f of txts) { f.t += DT || 0.016; const u = f.t / f.vie, [x, y] = PX(f.x, f.y, f.z); c.globalAlpha = clamp((1 - u) * 3, 0, 1); mot(x, y - u * 24, f.txt, 15, f.col, { w: 700 }); c.globalAlpha = 1; } for (let i = txts.length - 1; i >= 0; i--) if (txts[i].t >= txts[i].vie) txts.splice(i, 1);
    // repères du guide
    if (R.way) { c.lineCap = 'round'; c.setLineDash([2, 13]); c.lineDashOffset = -TA * 22; c.beginPath(); c.moveTo(...PX(R.way[0][0] * C, R.way[0][1] * C)); c.lineTo(...PX(R.way[1][0] * C, R.way[1][1] * C)); c.strokeStyle = 'rgba(8,6,4,0.7)'; c.lineWidth = 8; c.stroke(); c.strokeStyle = '#ffd98a'; c.lineWidth = 5; c.stroke(); c.setLineDash([]); c.lineCap = 'butt'; }
    if (R.pin) for (const p of R.pin) { const [x, y0] = PX(p[0], p[1], 0.9), y = y0 + Math.sin(TA * 5) * 6; ell(p[0], p[1], 46, '#ffd98a', { w: 2, d: [7, 6] }); c.beginPath(); c.moveTo(x, y); c.lineTo(x - 11, y - 20); c.lineTo(x, y - 15); c.lineTo(x + 11, y - 20); c.closePath(); c.fillStyle = '#ffd98a'; c.fill(); c.strokeStyle = '#14100c'; c.lineWidth = 2; c.stroke(); }
  }
  function cible(x, y) { ell(x, y, 26 + 3 * Math.sin(TA * 9), '#ff5a3a', { w: 2 }); const [a, b] = PX(x, y); c.beginPath(); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(a + i * 9, b + j * 7); c.lineTo(a + i * 20, b + j * 15); } c.strokeStyle = '#ff5a3a'; c.lineWidth = 2; c.stroke(); }
  return R;
})();
