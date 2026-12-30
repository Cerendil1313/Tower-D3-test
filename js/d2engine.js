/* ==========================================================================
   VEILLEURS II · moteur déterministe (pas fixe 1/60 s)
   ========================================================================== */
var VEIL = (function () {
  'use strict';
  const D = (typeof VDATA !== 'undefined') ? VDATA : require('./d2data.js');
  const { RT, DIST, TOWERS, ENEMIES, TP, SPACING, POWERS, PATENTS, LEVELS, ENDLESS_MAP, EVENTS, MUTATIONS, DIFFS } = D;
  const DT = 1 / 60, CELL = 40, TAU = Math.PI * 2, FILLET = 24;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const hyp = Math.hypot;

  function rnd(o) {
    o.rng = (o.rng + 0x6D2B79F5) | 0;
    let t = o.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function seedOf(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h | 0; }

  function form(type, lvl, spec) { const T = TOWERS[type]; return lvl <= 3 ? T.lv[lvl - 1] : T.spec[spec].lv[lvl - 4]; }
  function formKey(type, lvl, spec) { return type + ':' + (lvl <= 3 ? lvl : spec + lvl); }

  /* ---------------- routes anguleuses ---------------- */
  // waypoints en cases → échantillons tous les ~5 px, virages arrondis (r = 24)
  function buildPath(cells) {
    const P = cells.map(c => [c[0] * CELL, c[1] * CELL]);
    const pts = [], segs = [], corners = [];
    const push = (x, y) => { const l = pts[pts.length - 1]; if (!l || hyp(l[0] - x, l[1] - y) > 0.01) pts.push([x, y]); };
    let cur = P[0];
    push(cur[0], cur[1]);
    for (let i = 1; i < P.length; i++) {
      const A = P[i - 1], B = P[i], C = P[i + 1];
      const d1 = [Math.sign(B[0] - A[0]), Math.sign(B[1] - A[1])];
      if (C) {
        const d2 = [Math.sign(C[0] - B[0]), Math.sign(C[1] - B[1])];
        if (d1[0] === d2[0] && d1[1] === d2[1]) continue; // point aligné
        const a = [B[0] - d1[0] * FILLET, B[1] - d1[1] * FILLET], b = [B[0] + d2[0] * FILLET, B[1] + d2[1] * FILLET];
        segs.push([cur[0], cur[1], a[0], a[1]]);
        const L = Math.max(1, Math.ceil(hyp(a[0] - cur[0], a[1] - cur[1]) / 5));
        for (let k = 1; k <= L; k++) push(cur[0] + (a[0] - cur[0]) * k / L, cur[1] + (a[1] - cur[1]) * k / L);
        // quart de cercle : centre = B - d1*r + d2*r
        const cx = B[0] - d1[0] * FILLET + d2[0] * FILLET, cy = B[1] - d1[1] * FILLET + d2[1] * FILLET;
        const a0 = Math.atan2(a[1] - cy, a[0] - cx), a1 = Math.atan2(b[1] - cy, b[0] - cx);
        let da = a1 - a0; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
        for (let k = 1; k <= 8; k++) { const an = a0 + da * k / 8; push(cx + Math.cos(an) * FILLET, cy + Math.sin(an) * FILLET); }
        corners.push({ x: B[0], y: B[1], d1, d2 });
        cur = b;
      } else {
        segs.push([cur[0], cur[1], B[0], B[1]]);
        const L = Math.max(1, Math.ceil(hyp(B[0] - cur[0], B[1] - cur[1]) / 5));
        for (let k = 1; k <= L; k++) push(cur[0] + (B[0] - cur[0]) * k / L, cur[1] + (B[1] - cur[1]) * k / L);
      }
    }
    const xs = [], ys = [], cum = [];
    let acc = 0;
    pts.forEach((p, i) => { if (i) acc += hyp(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); xs.push(p[0]); ys.push(p[1]); cum.push(acc); });
    return { xs, ys, cum, len: acc, n: xs.length, segs, corners, end: P[P.length - 1] };
  }
  function at(path, s) {
    const { xs, ys, cum, n } = path;
    if (s <= 0) return { x: xs[0], y: ys[0], dx: xs[1] - xs[0], dy: ys[1] - ys[0] };
    if (s >= path.len) return { x: xs[n - 1], y: ys[n - 1], dx: xs[n - 1] - xs[n - 2], dy: ys[n - 1] - ys[n - 2] };
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
    const k = (s - cum[lo]) / Math.max(1e-6, cum[hi] - cum[lo]);
    return { x: xs[lo] + (xs[hi] - xs[lo]) * k, y: ys[lo] + (ys[hi] - ys[lo]) * k, dx: xs[hi] - xs[lo], dy: ys[hi] - ys[lo] };
  }
  function nearest(path, x, y) {
    let best = 0, bd = Infinity;
    for (let i = 0; i < path.n; i++) { const d = hyp(path.xs[i] - x, path.ys[i] - y); if (d < bd) { bd = d; best = i; } }
    return { s: path.cum[best], d: bd, i: best };
  }
  function distSeg(px, py, s) {
    const dx = s[2] - s[0], dy = s[3] - s[1], l2 = dx * dx + dy * dy || 1;
    const u = clamp(((px - s[0]) * dx + (py - s[1]) * dy) / l2, 0, 1);
    return hyp(px - s[0] - dx * u, py - s[1] - dy * u);
  }
  function distToRoads(paths, x, y) {
    let d = Infinity;
    for (const p of paths) {
      for (const s of p.segs) d = Math.min(d, distSeg(x, y, s));
      for (let i = 0; i < p.n; i += 3) d = Math.min(d, hyp(p.xs[i] - x, p.ys[i] - y));
    }
    return d;
  }
  // longueur de rue couverte par un cercle (toutes routes confondues, tronçons communs comptés une fois)
  function coverage(paths, x, y, r, minR) {
    const seen = new Set(); let len = 0;
    for (const p of paths) for (let i = 1; i < p.n; i++) {
      const mx = (p.xs[i] + p.xs[i - 1]) / 2, my = (p.ys[i] + p.ys[i - 1]) / 2, d = hyp(mx - x, my - y);
      if (d > r || (minR && d < minR)) continue;
      const key = Math.round(mx / 4) + ':' + Math.round(my / 4);
      if (seen.has(key)) continue;
      seen.add(key); len += hyp(p.xs[i] - p.xs[i - 1], p.ys[i] - p.ys[i - 1]);
    }
    return len;
  }

  /* ---------------- socles aux distances normalisées ---------------- */
  function genSocles(L, paths, W, H) {
    const o = { rng: seedOf(L.id + ':socles') };
    const cands = [];
    const exit = paths[0].end;
    const okPos = (x, y) => x > 44 && x < W - 44 && y > 96 && y < H - 40 && !(x < 300 && y > H - 110) && hyp(x - exit[0], y - exit[1]) > 90;
    const check = (x, y, d) => {
      if (!okPos(x, y)) return false;
      const dd = distToRoads(paths, x, y);
      return Math.abs(dd - d) < 1.5;
    };
    paths.forEach(p => {
      // creux des virages : à égale distance des deux bras
      for (const c of p.corners) for (let ci = 0; ci < 3; ci++) {
        const d = DIST[ci];
        const x = c.x - c.d1[0] * d + c.d2[0] * d, y = c.y - c.d1[1] * d + c.d2[1] * d;
        if (check(x, y, d)) cands.push({ x, y, cls: ci, corner: true, score: 3 - ci * 0.5 });
      }
      // le long des tronçons droits
      for (const s of p.segs) {
        const len = hyp(s[2] - s[0], s[3] - s[1]);
        if (len < 120) continue;
        const ux = (s[2] - s[0]) / len, uy = (s[3] - s[1]) / len, nx = -uy, ny = ux;
        for (const u of [0.3, 0.5, 0.7]) for (const side of [-1, 1]) for (let ci = 0; ci < 4; ci++) {
          const d = DIST[ci], x = s[0] + ux * len * u + nx * d * side, y = s[1] + uy * len * u + ny * d * side;
          if (check(Math.round(x), Math.round(y), d)) cands.push({ x: Math.round(x), y: Math.round(y), cls: ci, corner: false, score: 1.4 - Math.abs(u - 0.5) + (ci === 3 ? 0.4 : 0) });
        }
      }
    });
    // tirage glouton : mélange de classes, espacement minimal
    const want = L.socles || 12, target = [0.3, 0.36, 0.24, 0.1];
    const out = [], counts = [0, 0, 0, 0];
    const spacing = 86;
    for (let guard = 0; out.length < want && guard < 400; guard++) {
      let best = null, bv = -Infinity;
      for (const c of cands) {
        if (c.used) continue;
        if (out.some(s => hyp(s.x - c.x, s.y - c.y) < spacing)) { c.used = true; continue; }
        const lack = target[c.cls] * want - counts[c.cls];
        const v = c.score + lack * 1.4 + rnd(o) * 0.6;
        if (v > bv) { bv = v; best = c; }
      }
      if (!best) break;
      best.used = true; out.push(best); counts[best.cls]++;
    }
    // types : belvédère sur les lointains, vapeur sur les proches, réverbères
    const res = out.map(c => [c.x, c.y, 'n', c.cls]);
    const far = res.filter(s => s[3] >= 2), near = res.filter(s => s[3] === 0), mid = res.filter(s => s[3] === 1);
    const nb = Math.max(2, Math.round(res.length / 7)), nv = Math.max(2, Math.round(res.length / 7)), nr = Math.max(1, Math.round(res.length / 13));
    for (let k = 0; k < Math.min(nb, far.length); k++) far[Math.floor(rnd(o) * far.length)][2] = 'b';
    for (let k = 0; k < Math.min(nv, near.length); k++) near[Math.floor(rnd(o) * near.length)][2] = 'v';
    for (let k = 0; k < nr; k++) { const rl = mid.filter(s => s[2] === 'n'); if (rl.length) rl[Math.floor(rnd(o) * rl.length)][2] = 'r'; }
    return res.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  }

  const MAP_CACHE = new Map();
  function mapOf(id) {
    if (MAP_CACHE.has(id)) return MAP_CACHE.get(id);
    const L = id === 'grande' ? ENDLESS_MAP : LEVELS.find(l => l.id === id);
    const W = L.W || 1280, H = L.H || 720;
    const paths = L.paths.map(buildPath);
    const socles = L.soclesFix || genSocles(L, paths, W, H);
    const m = { L, W, H, paths, socles, exit: paths[0].end };
    MAP_CACHE.set(id, m);
    return m;
  }

  /* ---------------- vagues ---------------- */
  const CLS_OF = t => ENEMIES[t].cls || 'basic';
  function pickW(o, list) { const tot = list.reduce((t, x) => t + x[1], 0); let r = rnd(o) * tot; for (const x of list) if ((r -= x[1]) < 0) return x[0]; return list[list.length - 1][0]; }
  const ENDLESS_POOL = [['rat', 1, 1], ['automate', 1, 1], ['vespere', 2, 0.8], ['scaph', 3, 0.8], ['spectre', 4, 0.7], ['taupe', 5, 0.7], ['forgeron', 6, 0.6], ['rodeur', 7, 0.6], ['goudron', 8, 0.6], ['golem', 9, 0.6], ['bouclier', 11, 0.6], ['cuirassier', 12, 0.6], ['araignee', 13, 0.6], ['gargouille', 14, 0.6], ['corsaire', 15, 0.6], ['egoutier', 16, 0.5], ['nuee', 17, 0.6], ['ingenieur', 18, 0.5], ['saboteur', 19, 0.5], ['dirigeable', 21, 0.4], ['titan', 25, 0.3]];
  const ENDLESS_BOSSES = ['loco', 'colosse', 'foreuse', 'leviathan', 'hydre', 'amiral', 'reine'];
  function genWave(L, w, endless, nPaths) {
    const o = { rng: seedOf((endless ? 'E' : 'C') + L.id + ':' + w) };
    let B;
    if (endless) { const k = w - 1; B = 7 * (1 + 0.15 * k + 0.002 * k * k); }
    else { const b = L.b, k = w - 1; B = b[0] * (1 + b[1] * k + b[2] * k * k); }
    const last = !endless && w === L.n;
    if (last) B *= 1.15;
    if (w % 5 === 0) B *= 1.1;
    let ev = null;
    if (endless && w % 5 === 0 && w % 10 !== 0) { const evs = EVENTS.filter(e => !(e.id === 'cortege' && w < 15) && !(e.id === 'maree' && w < 10)); ev = evs[Math.floor(rnd(o) * evs.length)].id; }
    if (ev === 'maree') B *= 1.5;
    const pool = (endless ? ENDLESS_POOL : L.pool).filter(p => p[1] <= w);
    const fresh = endless ? [] : pool.filter(p => p[1] === w && w > 1).map(p => p[0]);
    const weighted = pool.map(p => [p[0], p[2]]);
    const kinds = [];
    if (fresh.length) kinds.push(fresh[0]);
    else if (w <= 2) { const basic = weighted.filter(x => x[0] === 'rat' || x[0] === 'automate'); if (basic.length) kinds.push(w === 1 ? basic[basic.length - 1][0] : basic[0][0]); }
    const nk = w <= 2 ? (fresh.length ? 2 : 1) : w <= 5 ? 2 : endless && w > 20 ? 4 : 3;
    while (kinds.length < nk && kinds.length < weighted.length) {
      // diversité : on favorise une classe d'ennemis différente de celles déjà choisies
      const used = new Set(kinds.map(CLS_OF));
      const cand = weighted.filter(x => !kinds.includes(x[0])).map(x => [x[0], x[1] * (used.has(CLS_OF(x[0])) ? 0.35 : 3)]);
      if (!cand.length) break;
      kinds.push(pickW(o, cand));
    }
    if (ev === 'nuit' && !kinds.includes('rodeur')) kinds.push('rodeur');
    const shares = kinds.length === 1 ? [1] : kinds.length === 2 ? [0.6, 0.4] : kinds.length === 3 ? [0.45, 0.33, 0.22] : [0.36, 0.28, 0.2, 0.16];
    if (fresh.length && kinds.length > 1) { shares[0] = 0.35; const r = 0.65 / (kinds.length - 1); for (let i = 1; i < kinds.length; i++) shares[i] = r; }
    const groups = [];
    let delay = 0;
    kinds.forEach((t, i) => {
      let n = Math.max(1, Math.round(B * (shares[i] || 0.2) / TP[t]));
      if (t === 'dirigeable') n = Math.min(n, 1 + Math.floor(w / 8));
      if (t === 'titan') n = Math.min(n, 1 + Math.floor(w / 12));
      let h = 1;
      const cap = t === 'rat' || t === 'nuee' || t === 'escarbille' ? 44 : 26;
      if (n > cap) { h = Math.round(n / cap * 100) / 100; n = cap; }
      const iv = Math.round(SPACING[t] * clamp(12 / (n + 8), 0.6, 1.4) * 100) / 100;
      // sur la grande carte, les entrées s'ouvrent peu à peu : deux, puis trois, puis quatre
      const open = nPaths >= 4 ? (w <= 4 ? 2 : w <= 9 ? 3 : nPaths) : nPaths;
      const p = open > 1 ? (i + w) % open : 0;
      if (nPaths > 1 && (n >= 8 || ev === 'maree')) {
        const parts = ev === 'maree' ? nPaths : 2;
        const pp = ev === 'maree' ? nPaths : open;
        for (let k = 0; k < parts; k++) groups.push({ t, n: Math.max(1, Math.round(n / parts)), iv, d: delay + k * iv / parts, p: (p + k) % pp, h });
      } else groups.push({ t, n, iv, d: delay, p, h });
      delay += Math.min(9, n * iv * 0.5) + 1.5;
    });
    let extra = null;
    if (endless) { if (w % 10 === 0) extra = [[ENDLESS_BOSSES[(w / 10 - 1) % ENDLESS_BOSSES.length], 1 + Math.floor(w / 70)]]; if (ev === 'cortege') extra = [[ENDLESS_BOSSES[Math.floor(rnd(o) * 3)], 1]]; }
    else extra = L.extra && L.extra[w];
    if (extra) extra.forEach(([t, n], k) => { for (let j = 0; j < n; j++) groups.push({ t, n: 1, iv: 2, d: (last ? 8 : 4) + k * 3 + j * 6, p: (w + k + j) % nPaths, h: 1 }); });
    return { g: groups, ev };
  }
  function hpMul(L, w, endless) {
    const k = w - 1;
    if (endless) return 0.8 * (1 + 0.085 * k + 0.001 * k * k);
    return L.hp * (1 + 0.1 * k + 0.003 * k * k);
  }

  /* ---------------- état d'une nuit ---------------- */
  function unlockedTowers(lvIndex) {
    const out = ['gun', 'mortar', 'tesla', 'cryo', 'phare'];
    if (lvIndex >= 6) out.push('caserne');
    if (lvIndex >= 8) out.push('alambic');
    return out;
  }
  function newState(mapId, profile, mode, diff, opts) {
    opts = opts || {};
    const m = mapOf(mapId), L = m.L, endless = mode === 'endless';
    const pat = Object.assign({}, (profile && profile.patents) || {});
    const Df = DIFFS[diff] || DIFFS.veilleur;
    let allowed;
    if (endless) allowed = opts.loadout && opts.loadout.length ? opts.loadout.slice() : D.TOWER_ORDER.slice();
    else if (L.towers) allowed = L.towers.slice();
    else { const unl = unlockedTowers(L.index); allowed = opts.loadout && opts.loadout.length ? opts.loadout.filter(t => unl.includes(t)).slice(0, 5) : unl.slice(0, 5); if (L.newTower && !allowed.includes(L.newTower)) { if (allowed.length < 5) allowed.push(L.newTower); else allowed[4] = L.newTower; } }
    const livesMax = 20 + (pat.lan1 ? 3 : 0);
    const s = {
      v: 2, map: mapId, mode: endless ? 'endless' : 'campaign', diff: diff || 'veilleur', pat,
      rng: seedOf(mapId + mode + (diff || '')), t: 0, status: 'prep', wave: 0, n: endless ? 0 : L.n,
      scrap: Math.round(((L.scrap || 300) + (pat.eco1 ? 60 : 0) + (endless && mapId !== 'grande' ? 80 : 0)) * Df.scrap), lives: livesMax, livesMax,
      towers: m.socles.map(() => null), enemies: [], proj: [], fires: [], puddles: [], clouds: [], smokes: [], barricades: [], queue: [], next: null, spawning: false,
      eid: 1, tid: 1, cds: { barrage: 0, barricade: 0, surtension: 0 },
      towersAllowed: allowed, powers: (L.powers || ['barrage', 'barricade', 'surtension']).slice(),
      waves: [], ev: null, muts: [], found: {},
      stats: { kills: 0, leaks: 0, built: 0, spent: 0, early: 0, maxTowers: 0, mortar: 0, gun: 0, rodeurLeak: 0, locoLeak: 0, bossLeak: 0, spectreLeak: 0, corsaireLeak: 0, foreuseLeak: 0, amiralLeak: 0, powers: 0, sold: 0, families: {} },
      score: 0,
    };
    const cnt = endless ? 6 : L.n;
    for (let w = 1; w <= cnt; w++) s.waves.push(genWave(L, w, endless, m.paths.length));
    return s;
  }

  /* ======================================================================
     LE MONDE
     ====================================================================== */
  class World {
    constructor(s, opt) {
      this.s = s; this.headless = !!(opt && opt.headless); this.fx = [];
      this.m = mapOf(s.map); this.paths = this.m.paths; this.statsCache = new Map();
      // vue de la nuit pour le rendu : socles posés, Lanterne, taille de la carte, décor
      this.Lv = Object.assign(Object.create(this.m.L), { socles: this.m.socles, exit: this.m.exit, W: this.m.W, H: this.m.H, decor: { theme: this.m.L.theme || this.m.L.id } });
      this.lamps = this.mapLamps();
    }
    get L() { return this.Lv; }
    emit(e) { if (!this.headless) this.fx.push(e); }
    P(id) { return !!this.s.pat[id]; }
    mapLamps() {
      const out = [], socles = this.m.socles;
      this.paths.forEach((p, pi) => {
        for (let s = 140; s < p.len - 100; s += 280) {
          const q = at(p, s), l = hyp(q.dx, q.dy) || 1, side = (Math.floor(s / 280) + pi) % 2 ? 1 : -1;
          const x = q.x - q.dy / l * 36 * side, y = q.y + q.dx / l * 36 * side;
          if (socles.some(sc => hyp(sc[0] - x, sc[1] - y) < 70)) continue;
          if (out.some(o => hyp(o.x - x, o.y - y) < 120)) continue;
          if (distToRoads(this.paths, x, y) < 30) continue;
          out.push({ x, y, r: 56 });
        }
      });
      return out;
    }

    /* ----- statistiques d'une machine (brevets, socle, aura) ----- */
    stats(tw) {
      const key = tw.type + tw.lvl + tw.spec + tw.socle + '|' + (tw.buffR || 0) + '|' + (tw.buffD || 0) + '|' + (tw.sight ? 1 : 0);
      const hit = this.statsCache.get(key);
      if (hit) return hit;
      const T = TOWERS[tw.type], f = form(tw.type, tw.lvl, tw.spec), P = id => this.P(id);
      const st = Object.assign({}, f);
      if (f.puddle) st.puddle = Object.assign({}, f.puddle);
      if (f.cloud) st.cloud = Object.assign({}, f.cloud);
      let rt = f.rt || 2;
      const sc = this.m.socles[tw.socle];
      if (sc && sc[2] === 'b') rt++;
      let dmgMul = 1;
      switch (tw.type) {
        case 'gun': if (P('gun1')) st.cd /= 1.1; if (P('gun2')) st.pen = Math.min(0.9, (st.pen || 0) + 0.1); if (P('gun4') && (tw.lvl <= 3 || tw.spec === 'A')) { rt++; st.cd *= 1.1; } if (P('gun3')) st.tracer = true; break;
        case 'mortar': if (P('mortar1')) dmgMul *= 1.12; if (P('mortar2')) st.splash *= 1.15; if (P('mortar3')) st.smoke = true; if (P('mortar4')) { st.cd /= 1.15; st.minRange = 0; } break;
        case 'tesla': if (P('tesla1')) st.jumps = (st.jumps || 0) + 1; if (P('tesla2')) dmgMul *= 1.15; if (P('tesla3')) st.zap = 0.15; if (P('tesla4')) st.big = 8; break;
        case 'cryo': if (P('cryo1')) st.slow = (st.slow || 0) + 0.06; if (P('cryo2') && st.beh === 'pulse') rt++; if (P('cryo3')) dmgMul *= 1.25; if (P('cryo4')) st.shards = 60; break;
        case 'phare': if (P('phare1')) st.light *= 1.15; if (P('phare2')) st.expose += 0.05; if (P('phare3') && tw.lvl >= 3) st.ignite = 6; if (P('phare4')) st.signal = true; if (P('phare5') && tw.lvl >= 3) st.mark = true; break;
        case 'caserne': if (P('caserne1')) st.hp *= 1.25; if (P('caserne2')) st.dmg *= 1.25; if (P('caserne3')) { st.respawn *= 0.7; st.rallyRt = rt + 1; } if (P('caserne4')) st.grenade = true; if (P('caserne5')) st.exorcist = true; break;
        case 'alambic': { const ex = P('alambic2') ? 1 : 0, mul = P('alambic1') ? 1.15 : 1; if (st.puddle) { st.puddle.dps *= mul; st.puddle.t += ex; if (P('alambic4')) st.puddle.ignitable = 120; if (P('alambic3')) st.puddle.fume = true; } if (st.cloud) { st.cloud.dps *= mul; st.cloud.t += ex; if (P('alambic3')) st.cloud.fume = true; } break; }
      }
      if (T.minRange != null && st.minRange == null) st.minRange = T.minRange;
      if (tw.sight) st.sight = true;
      st.dmg = (st.dmg || 0) * dmgMul;
      if (st.fire) st.fire = Object.assign({}, st.fire, { dps: st.fire.dps * dmgMul });
      if (st.cluster) st.cluster = Object.assign({}, st.cluster, { dmg: st.cluster.dmg * dmgMul });
      if (sc && sc[2] === 'v' && st.cd) st.cd /= 1.15;
      if (tw.buffR) st.cd /= 1 + tw.buffR;
      if (tw.buffD) { st.dmg *= 1 + tw.buffD; if (st.puddle) st.puddle.dps *= 1 + tw.buffD; if (st.cloud) st.cloud.dps *= 1 + tw.buffD; }
      st.rt = Math.min(5, rt);
      st.range = RT[st.rt];
      st.dmgType = T.dmg; st.air = T.air;
      this.statsCache.set(key, st);
      return st;
    }
    buildCost(type) { return form(type, 1).cost; }
    maxLevel(tw) { return this.P(tw.type + '6') ? 6 : 5; }
    upCost(tw, spec) {
      if (tw.lvl < 3) return form(tw.type, tw.lvl + 1).cost;
      if (tw.lvl === 3) return spec ? TOWERS[tw.type].spec[spec].lv[0].cost : null;
      if (tw.lvl < this.maxLevel(tw)) return TOWERS[tw.type].spec[tw.spec].lv[tw.lvl - 3].cost;
      return null;
    }
    refund(tw) { return Math.floor(tw.inv * (this.P('eco2') ? 0.75 : 0.6)); }
    canAct() { return this.s.status === 'prep' || this.s.status === 'run'; }
    build(si, type) {
      const s = this.s;
      if (!this.canAct() || s.towers[si] || !s.towersAllowed.includes(type)) return { ok: false };
      const c = this.buildCost(type);
      if (s.scrap < c) return { ok: false, reason: 'Pas assez de ferraille.' };
      s.scrap -= c; s.stats.spent += c; s.stats.built++;
      const [x, y] = this.m.socles[si];
      let aim = 0.6, bd = Infinity;
      for (const p of this.paths) { const n = nearest(p, x, y); if (n.d < bd) { bd = n.d; const q = at(p, n.s); aim = Math.atan2(q.y - y, q.x - x); } }
      const tw = { id: s.tid++, socle: si, type, lvl: 1, spec: null, x, y, inv: c, cd: 0.4, mode: TOWERS[type].modes ? TOWERS[type].modes[0] : null, aim, off: 0, web: 0, over: 0, kills: 0, dmg: 0, n: 0, built: s.t };
      s.towers[si] = tw;
      s.found[formKey(type, 1)] = 1;
      s.stats.families[type] = 1;
      if (type === 'mortar') s.stats.mortar++;
      if (type === 'gun') s.stats.gun++;
      s.stats.maxTowers = Math.max(s.stats.maxTowers, s.towers.filter(Boolean).length);
      if (type === 'caserne') this.initBarracks(tw);
      this.emit({ k: 'build', id: tw.id, x, y, type });
      return { ok: true };
    }
    upgrade(si, spec) {
      const s = this.s, tw = s.towers[si];
      if (!tw || !this.canAct()) return { ok: false };
      if (tw.lvl >= this.maxLevel(tw)) return { ok: false, reason: tw.lvl === 5 ? 'Le rang 6 se débloque à l’Atelier (Chef-d’œuvre).' : 'Forme ultime atteinte.' };
      if (tw.lvl === 3 && !spec) return { ok: false, reason: 'Choisis une voie.' };
      const c = this.upCost(tw, spec);
      if (c == null) return { ok: false };
      if (s.scrap < c) return { ok: false, reason: 'Pas assez de ferraille.' };
      s.scrap -= c; s.stats.spent += c; tw.inv += c;
      if (tw.lvl === 3) tw.spec = spec;
      tw.lvl++;
      tw.off = Math.max(tw.off, 0.6); tw.beams = null; tw.n = 0;
      s.found[formKey(tw.type, tw.lvl, tw.spec)] = 1;
      if (tw.type === 'caserne') this.initBarracks(tw, true);
      this.emit({ k: 'upgrade', id: tw.id, x: tw.x, y: tw.y, type: tw.type, lvl: tw.lvl, spec: tw.spec });
      return { ok: true };
    }
    sell(si) {
      const s = this.s, tw = s.towers[si];
      if (!tw || !this.canAct()) return { ok: false };
      s.scrap += this.refund(tw); s.stats.sold++;
      if (tw.units) for (const u of tw.units) this.release(u);
      s.towers[si] = null;
      this.emit({ k: 'sell', x: tw.x, y: tw.y, type: tw.type, form: { type: tw.type, lvl: tw.lvl, spec: tw.spec } });
      return { ok: true };
    }
    setMode(si, m) { const tw = this.s.towers[si]; if (tw) tw.mode = m; }

    /* ----- caserne : soldats et point de garde ----- */
    initBarracks(tw, keep) {
      const st = this.stats(tw);
      if (!tw.rally) {
        let best = null;
        this.paths.forEach((p, i) => { const n = nearest(p, tw.x, tw.y); if (!best || n.d < best.d) best = { p: i, s: n.s, d: n.d }; });
        const q = at(this.paths[best.p], best.s);
        tw.rally = { x: q.x, y: q.y, p: best.p, s: best.s, ang: Math.atan2(q.dy, q.dx) };
      }
      const old = tw.units || [];
      tw.units = [];
      for (let k = 0; k < st.units; k++) {
        const o = old[k];
        const u = o ? Object.assign(o, { max: st.hp, hp: o.alive ? Math.max(o.hp, st.hp * (o.hp / (o.max || 1))) : st.hp }) : { id: k, max: st.hp, hp: st.hp, alive: true, x: tw.x, y: tw.y, cd: 0.5, tg: [], respawn: 0, gren: 2 + k };
        u.slot = k;
        tw.units.push(u);
      }
      for (let k = st.units; k < old.length; k++) this.release(old[k]);
    }
    rallyRange(tw) { const st = this.stats(tw); return RT[Math.min(5, st.rallyRt || st.rt)]; }
    setRally(si, x, y) {
      const tw = this.s.towers[si];
      if (!tw || tw.type !== 'caserne') return { ok: false };
      const r = this.rallyRange(tw);
      let best = null;
      this.paths.forEach((p, i) => { const n = nearest(p, x, y); if (n.d < 40 && (!best || n.d < best.d)) best = { p: i, s: n.s, d: n.d }; });
      if (!best) return { ok: false, reason: 'Le point de garde doit être sur la rue.' };
      const q = at(this.paths[best.p], best.s);
      if (hyp(q.x - tw.x, q.y - tw.y) > r) return { ok: false, reason: 'Trop loin de la caserne.' };
      for (const u of tw.units) this.release(u);
      tw.rally = { x: q.x, y: q.y, p: best.p, s: best.s, ang: Math.atan2(q.dy, q.dx) };
      this.emit({ k: 'rally', id: tw.id, x: q.x, y: q.y });
      return { ok: true };
    }
    slotPos(tw, k, n) {
      const r = tw.rally, off = (k - (n - 1) / 2) * 15;
      return [r.x + Math.cos(r.ang) * off, r.y + Math.sin(r.ang) * off];
    }
    release(u) { if (!u || !u.tg) return; for (const e of u.tg) if (e && e.blockedBy === u) e.blockedBy = null; u.tg = []; }

    /* ----- vagues ----- */
    waveDef(w) {
      const s = this.s;
      if (s.mode === 'endless') while (s.waves.length < w + 2) s.waves.push(genWave(this.L, s.waves.length + 1, true, this.paths.length));
      return s.waves[w - 1];
    }
    hpMul(w) { return hpMul(this.L, w, this.s.mode === 'endless') * (DIFFS[this.s.diff] || DIFFS.veilleur).hp; }
    bossMul(w) { return (this.s.mode === 'endless' ? 0.6 * (1 + 0.06 * (w - 1) + 0.001 * (w - 1) * (w - 1)) : this.L.hp * (1 + 0.025 * (w - 1))) * (DIFFS[this.s.diff] || DIFFS.veilleur).hp; }
    canCall() { const s = this.s; return (s.status === 'prep' || (s.status === 'run' && s.next != null)) && (s.mode === 'endless' || s.wave < s.n); }
    earlyBonus() { const s = this.s; if (s.status !== 'run' || s.next == null) return 0; return Math.round(s.next * (1 + 0.08 * s.wave) * (this.P('eco3') ? 1.5 : 1)); }
    callWave() {
      const s = this.s;
      if (!this.canCall()) return false;
      const bonus = this.earlyBonus();
      if (bonus > 0) { s.scrap += bonus; s.stats.early += bonus; this.emit({ k: 'early', bonus }); }
      if (s.status === 'prep') s.status = 'run';
      s.wave++;
      s.scrap += Math.round((10 + 3 * Math.min(s.wave, 40)) * (DIFFS[s.diff] || DIFFS.veilleur).scrap);
      const W = this.waveDef(s.wave);
      s.ev = W.ev || null;
      if (s.mode === 'endless' && s.wave % 10 === 1 && s.wave > 1) {
        // une mutation s'ajoute après chaque monstre
        const o = { rng: seedOf('mut' + s.map + s.wave) }, left = MUTATIONS.filter(m => !s.muts.includes(m.id));
        const pick = left.length ? left[Math.floor(rnd(o) * left.length)].id : MUTATIONS[Math.floor(rnd(o) * MUTATIONS.length)].id;
        s.muts.push(pick);
        this.emit({ k: 'mutation', id: pick });
      }
      for (const g of W.g) for (let k = 0; k < g.n; k++) s.queue.push({ t: s.t + g.d + k * g.iv, type: g.t, p: g.p, h: g.h || 1, w: s.wave });
      s.queue.sort((a, b) => a.t - b.t);
      s.next = null; s.spawning = true;
      this.emit({ k: 'wave', w: s.wave, ev: s.ev });
      return true;
    }
    mutCount(id) { return this.s.muts.filter(m => m === id).length; }

    spawn(type, p, h, at0) {
      const s = this.s, Dn = ENEMIES[type];
      const w = at0 && at0.w ? at0.w : s.wave;
      const hp = Dn.hp * (Dn.boss ? this.bossMul(w) : this.hpMul(w)) * (h || 1);
      const e = {
        id: s.eid++, type, p: p % this.paths.length, s: 0, hp, maxHp: hp, h: h || 1,
        x: 0, y: 0, dx: 1, dy: 0, slow: 0, slowT: 0, freeze: 0, stun: 0, burn: [], wet: 0, cor: 0, corT: 0, expose: 0, lit: false, t: 0, anim: rnd(s) * 10,
        webCd: Dn.web ? 2 : 0, sumCd: Dn.summon ? Dn.summon.every : 0, stompCd: Dn.stomp ? Dn.stomp.every * 0.6 : 0, bombCd: Dn.bomb ? Dn.bomb.every : 0, dropCd: Dn.drop ? Dn.drop.every : 0,
        sabCd: Dn.sabotage ? Dn.sabotage.every * 0.5 : 0, shCd: Dn.shieldAura ? 1 : 0, suCd: Dn.stompUnits ? Dn.stompUnits.every : 0, shield: 0, under: false, phase: 0, mark: 0, reveal: 0, tracer: 0,
      };
      if (Dn.fly) e.fly = 1;
      if (s.mode === 'endless') {
        if (s.ev === 'epaisse') e.shield = hp * 0.25;
        if (this.mutCount('ombre') && !Dn.boss && rnd(s) < 0.1 * this.mutCount('ombre')) e.shade = true;
        if (this.mutCount('scission') && !Dn.boss && rnd(s) < 0.15 * this.mutCount('scission')) e.fission = true;
      }
      if (at0) { e.s = at0.s; e.p = at0.p; }
      this.place(e);
      s.enemies.push(e);
      if (Dn.boss && !at0) this.emit({ k: 'boss', type, id: e.id });
      return e;
    }
    pathOf(e) { return this.paths[e.p]; }
    place(e) { const q = at(this.pathOf(e), e.s), l = hyp(q.dx, q.dy) || 1; e.x = q.x; e.y = q.y; e.dx = q.dx / l; e.dy = q.dy / l; }
    remain(e) { return this.pathOf(e).len - e.s; }
    stealthy(e) { return ENEMIES[e.type].stealth || e.shade || (e.qStealth > 0); }
    visible(e) { return !this.stealthy(e) || e.lit || e.reveal > 0; }
    targetable(e, st) {
      if (e.dead || e.under) return false;
      if (e.fly && !st.air) return false;
      if (!st.sight && !this.visible(e)) return false;
      return true;
    }

    /* ----- dégâts et statuts ----- */
    resOf(e, type) {
      const Dn = ENEMIES[e.type];
      let r = Dn.res[type] || 0;
      if (this.s.mode === 'endless') {
        const mm = { B: 'blindage', E: 'isolation', T: 'ignifuge', C: 'etanche' }[type];
        r += 0.12 * this.mutCount(mm);
      }
      if (e.corT > 0 && r < 1 && type !== 'C') r -= e.cor / 100;
      return r;
    }
    hurt(e, amount, type, src, o) {
      if (e.dead || e.under || amount <= 0) return 0;
      const s = this.s;
      let r = this.resOf(e, type);
      if (r >= 1) return 0;
      if (o && o.pen && r > 0) r *= 1 - o.pen;
      let m = 1 - r;
      if (e.expose > 0) m *= 1 + e.expose;
      if (e.tracer > 0) m *= 1.08;
      if (e.mark > 0) m *= 1.35;
      if (e.freeze > 0) { if (type === 'B' && e.shatter) m *= 1 + e.shatter * (this.P('cryo5') ? 2 : 1); if (e.frail) m *= 1 + e.frail; }
      if (e.wet > 0) { if (type === 'E') m *= this.P('tesla5') ? 2 : 1.4; if (e.soak) m *= 1 + e.soak; }
      if (this.P('cryo3') && e.slowT > 0 && e.slow > 0) m *= 1.08;
      if (this.P('alambic5') && e.corT > 0 && (type === 'B' || type === 'E')) m *= 1.25;
      if (src) {
        if (src.type === 'gun' && this.P('gun5') && (e.freeze > 0 || e.stun > 0)) m *= 2;
        if (src.type === 'mortar' && this.P('mortar5')) { if (e.lit) m *= 1.3; if (e.blockedBy) m *= 1.3; }
      }
      if (e.ward > 0) m *= 1 - e.ward;
      if (s.mode === 'endless' && s.ev === 'froid' && o && o.fire) m *= 0.7;
      let d = amount * m;
      if (e.shield > 0) { const a = Math.min(e.shield, d); e.shield -= a; d -= a; if (e.shield <= 0) this.emit({ k: 'pop', x: e.x, y: e.y - 14, c: '#c9b8ff' }); }
      d = Math.min(e.hp, d);
      e.hp -= d;
      if (src) src.dmg += d;
      // le gaz s'enflamme
      if (s.clouds.length && ((o && o.fire) || (type === 'E' && o && o.arc))) for (const c of s.clouds) if (!c.ignite && hyp(e.x - c.x, e.y - c.y) <= c.r && ((o && o.fire) || c.igniteE)) c.ignite = true;
      if (s.puddles.length && o && o.fire) for (const pd of s.puddles) if (pd.ignitable && !pd.ignite && hyp(e.x - pd.x, e.y - pd.y) <= pd.r) pd.ignite = true;
      if (o && o.execute && !ENEMIES[e.type].boss && e.hp > 0 && e.hp < e.maxHp * o.execute) { e.hp = 0; this.emit({ k: 'execute', x: e.x, y: e.y }); }
      if (e.hp <= 1e-6) this.kill(e, src);
      return d;
    }
    burnE(e, dps, dur, src) {
      if (e.dead || e.wet > 0 || (this.s.mode === 'endless' && this.s.ev === 'orage')) return;
      if (this.P('alambic3') && e.corT > 0) dur *= 2;
      const sid = src ? src.id : 0, ob = e.burn[0];
      if (!ob) e.burn.push({ dps, t: dur, src: sid });
      else if (dps >= ob.dps) { ob.dps = dps; ob.src = sid; ob.t = Math.max(ob.t, dur); }
      else ob.t = Math.max(ob.t, Math.min(dur, 1));
    }
    wetE(e, dur, soak) { e.wet = Math.max(e.wet, dur); e.burn.length = 0; if (soak) e.soak = Math.max(e.soak || 0, soak); }
    corE(e, pts, dur, fume) { if (ENEMIES[e.type].res.C >= 1) return; e.cor = Math.max(e.corT > 0 ? e.cor : 0, pts); e.corT = Math.max(e.corT, dur); if (fume) e.fume = Math.max(e.fume || 0, dur); }
    stunE(e, dur) { if (!ENEMIES[e.type].noStun && !ENEMIES[e.type].boss) e.stun = Math.max(e.stun, dur); }
    slowE(e, v, t) {
      const Dn = ENEMIES[e.type];
      if (Dn.slowCap) v = Math.min(v, Dn.slowCap);
      if (v >= e.slow || e.slowT <= 0) { e.slow = v; e.slowT = Math.max(e.slowT, t); } else e.slowT = Math.max(e.slowT, t * 0.5);
    }
    speedOf(e) {
      const Dn = ENEMIES[e.type], s = this.s;
      if (e.freeze > 0 || e.stun > 0 || e.block || e.blockedBy) return 0;
      let sl = Math.max(e.slowT > 0 ? e.slow : 0, e.fslow || 0, e.lslow || 0, e.smoke || 0, e.fume > 0 ? 0.1 : 0, e.pslow || 0);
      if (Dn.slowCap) sl = Math.min(sl, Dn.slowCap);
      let v = Dn.speed * (1 - sl);
      if (e.under) v *= Dn.burrow.mul;
      if (e.rage) v *= 1 + 0.15 * e.rage;
      if (s.mode === 'endless') { v *= 1 + 0.08 * this.mutCount('vitesse'); if (s.ev === 'ruee') v *= 1.3; if (s.ev === 'froid') v *= 0.85; }
      return v;
    }
    kill(e, src) {
      const s = this.s, Dn = ENEMIES[e.type];
      if (e.dead) return;
      e.dead = 1;
      if (e.blockedBy) e.blockedBy = null;
      const growth = s.mode === 'endless' ? 0.02 : 0.04;
      const bounty = Math.round(Dn.bounty * (Dn.act >= 2 && !Dn.boss ? 1.2 : 1) * (e.h || 1) * (1 + growth * (s.wave - 1)) * (DIFFS[s.diff] || DIFFS.veilleur).scrap * (this.P('eco4') ? 1.08 : 1));
      s.scrap += bounty; s.stats.kills++; s.score += bounty * 10;
      if (src) src.kills++;
      const p = this.paths[e.p];
      const drop = (type, n, spread) => { if (e.fly) { for (let k = 0; k < n; k++) { const ne = nearest(p, e.x, e.y); this.spawn(type, e.p, 1, { s: Math.max(0, ne.s - 20 + k * 12), p: e.p, w: s.wave }); } } else for (let k = 0; k < n; k++) this.spawn(type, e.p, 1, { s: Math.max(0, e.s - k * (spread || 10)), p: e.p, w: s.wave }); };
      if (Dn.burst) drop(Dn.burst.type, Dn.burst.n, 12);
      if (Dn.split) drop(Dn.split.type, Dn.split.n, 9);
      if (e.fission && !Dn.boss) drop(e.type, 1, 8);
      if (e.inAcid && e.inAcid.pop) {
        for (const q of s.enemies) if (!q.dead && !q.fly && hyp(q.x - e.x, q.y - e.y) <= 50) this.hurt(q, e.inAcid.pop, 'C', e.inAcid.src);
        this.emit({ k: 'acidpop', x: e.x, y: e.y });
      }
      this.emit({ k: 'kill', x: e.x, y: e.y, type: e.type, bounty, fly: !!e.fly });
    }
    leak(e) {
      const s = this.s, Dn = ENEMIES[e.type];
      e.dead = 1;
      s.lives = Math.max(0, s.lives - Dn.lives);
      s.stats.leaks += Dn.lives;
      const key = { rodeur: 'rodeurLeak', loco: 'locoLeak', spectre: 'spectreLeak', corsaire: 'corsaireLeak', foreuse: 'foreuseLeak', amiral: 'amiralLeak' }[e.type];
      if (key) s.stats[key]++;
      if (Dn.boss) s.stats.bossLeak++;
      this.emit({ k: 'leak', n: Dn.lives, type: e.type });
      if (s.lives <= 0) { s.status = 'lost'; this.emit({ k: 'lost' }); }
    }

    /* ----- lumière ----- */
    lights() {
      const s = this.s, k = s.mode === 'endless' && s.ev === 'nuit' ? 0.6 : 1;
      const out = this.lamps.map(l => ({ x: l.x, y: l.y, r: l.r * k }));
      this.m.socles.forEach(sc => { if (sc[2] === 'r') out.push({ x: sc[0], y: sc[1], r: 90 * k }); });
      for (const tw of s.towers) if (tw && tw.type === 'phare' && tw.off <= 0 && tw.web <= 0) out.push({ x: tw.x, y: tw.y, r: this.stats(tw).light * k, tw });
      if (this.P('lan2')) out.push({ x: this.m.exit[0], y: this.m.exit[1], r: 160 * k, lan: true });
      return out;
    }

    /* ----- un pas ----- */
    step(dt) {
      const s = this.s;
      if (s.status !== 'run') return;
      s.t += dt;
      while (s.queue.length && s.queue[0].t <= s.t) { const q = s.queue.shift(); this.spawn(q.type, q.p, q.h, null); }
      if (s.spawning && !s.queue.length) { s.spawning = false; if (s.mode === 'endless' || s.wave < s.n) s.next = 25; }
      if (s.next != null) { s.next -= dt; if (s.next <= 0) { s.next = 0; this.callWave(); } }
      for (const k in s.cds) if (s.cds[k] > 0) s.cds[k] = Math.max(0, s.cds[k] - dt);
      this.lightPass(dt);
      this.towerPass(dt);
      this.unitPass(dt);
      this.projPass(dt);
      this.groundPass(dt);
      this.enemyPass(dt);
      this.barricadePass(dt);
      if (s.enemies.some(e => e.dead)) s.enemies = s.enemies.filter(e => !e.dead);
      if (s.status !== 'run') return;
      if (!s.queue.length && !s.spawning && s.next == null && !s.enemies.length && s.mode !== 'endless' && s.wave >= s.n) {
        s.status = 'won'; s.score += s.lives * 500; this.emit({ k: 'won' });
      }
    }

    lightPass(dt) {
      const s = this.s, lights = this.lights();
      this.curLights = lights;
      for (const tw of s.towers) if (tw) { tw.buffR = 0; tw.buffD = 0; tw.sight = false; }
      const reine = s.enemies.find(e => e.type === 'reine' && !e.dead);
      for (const l of lights) {
        if (!l.tw) continue;
        const st = this.stats(l.tw);
        if (!st.aura && !st.signal) continue;
        for (const tw of s.towers) {
          if (!tw || tw === l.tw || (st.aura && !st.signal && tw.type === 'phare')) continue;
          const d = hyp(tw.x - l.x, tw.y - l.y);
          if (st.aura && d <= st.range) { tw.buffR = Math.max(tw.buffR, st.aura.rate); tw.buffD = Math.max(tw.buffD, st.aura.dmg); if (st.aura.sight) tw.sight = true; }
          if (st.signal && d <= st.light) tw.sight = true;
        }
      }
      if (reine) for (const tw of s.towers) if (tw && hyp(tw.x - reine.x, tw.y - reine.y) <= 120) tw.fog = 1; else if (tw) tw.fog = 0;
      for (const e of s.enemies) {
        e.lit = false; e.expose = 0; e.lslow = 0;
        if (e.under) continue;
        for (const l of lights) {
          if (hyp(e.x - l.x, e.y - l.y) > l.r) continue;
          e.lit = true;
          if (l.tw) { const st = this.stats(l.tw); e.expose = Math.max(e.expose, st.expose); if (st.lightSlow) e.lslow = Math.max(e.lslow, st.lightSlow); }
          if (l.lan) e.expose = Math.max(e.expose, 0.1);
        }
      }
    }

    pick(tw, st, mode, exclude) {
      const s = this.s;
      let best = null, bv = Infinity;
      const minR = st.minRange || 0;
      for (const e of s.enemies) {
        if (!this.targetable(e, st)) continue;
        if (exclude && exclude.has(e)) continue;
        const d = hyp(e.x - tw.x, e.y - tw.y);
        if (d > st.range || d < minR) continue;
        let v;
        switch (mode) { case 'last': v = -this.remain(e); break; case 'strong': v = -e.hp; break; case 'near': v = d; break; default: v = this.remain(e); }
        if (v < bv) { bv = v; best = e; }
      }
      return best;
    }
    lead(e, t) { const sp = this.speedOf(e), p = this.pathOf(e); const q = at(p, Math.min(p.len, e.s + sp * t)); return [q.x, q.y]; }

    towerPass(dt) {
      const s = this.s;
      for (const tw of s.towers) {
        if (!tw) continue;
        if (tw.off > 0) { tw.off -= dt; continue; }
        if (tw.web > 0) { tw.web -= dt; continue; }
        if (tw.over > 0) tw.over -= dt;
        const st = this.stats(tw);
        let rate = (tw.over > 0 ? 2 : 1) * (tw.fog ? 0.7 : 1);
        if (st.volley) { tw.vT = (tw.vT || 0) + dt; if (tw.vT >= st.volley.every) { tw.vT = 0; tw.vOn = st.volley.dur; this.emit({ k: 'volley', id: tw.id }); } if (tw.vOn > 0) { tw.vOn -= dt; rate *= 2; } }
        tw.cd -= dt * rate;
        const mode = tw.mode || 'first';
        switch (st.beh) {
          case 'bullet': case 'sniper': {
            const e = this.pick(tw, st, mode);
            if (e) tw.aim = Math.atan2(e.y - tw.y, e.x - tw.x);
            if (tw.cd > 0 || !e) { if (tw.cd < 0) tw.cd = 0; break; }
            tw.cd += st.cd; tw.n++;
            let dmg = st.dmg, crit = false;
            if (st.crit && rnd(s) < st.crit) { dmg *= 2; crit = true; }
            if (st.pierce) this.rail(tw, st, e, dmg, crit);
            else s.proj.push({ k: st.beh === 'sniper' ? 'snipe' : 'bullet', x: tw.x, y: tw.y - 30, tid: e.id, lx: e.x, ly: e.y, sp: st.beh === 'sniper' ? 1400 : 760, dmg, pen: st.pen || 0, burn: st.burn || 0, src: tw.id, crit, tracer: st.tracer, execute: st.execute });
            this.emit({ k: 'fire', id: tw.id, type: tw.type, lvl: tw.lvl, spec: tw.spec, crit });
            break;
          }
          case 'shell': {
            const e = this.pick(tw, st, mode);
            if (e) tw.aim = Math.atan2(e.y - tw.y, e.x - tw.x);
            if (tw.cd > 0 || !e) { if (tw.cd < 0) tw.cd = 0; break; }
            tw.cd += st.cd; tw.n++;
            const fl = 0.9 + hyp(e.x - tw.x, e.y - tw.y) / 900;
            const [ax, ay] = this.lead(e, fl);
            s.proj.push({ k: 'shell', x0: tw.x, y0: tw.y - 34, x1: ax, y1: ay, t: 0, dur: fl, dmg: st.dmg, splash: st.splash, fire: st.fire || null, cluster: st.cluster || null, stun: st.stun || 0, smoke: st.smoke, src: tw.id, big: tw.lvl, tid: e.id });
            this.emit({ k: 'fire', id: tw.id, type: tw.type, lvl: tw.lvl, spec: tw.spec });
            break;
          }
          case 'chain': this.teslaTower(tw, st, dt, rate, mode); break;
          case 'pulse': {
            if (tw.cd > 0) break;
            let any = false;
            for (const e of s.enemies) if (!e.dead && !e.under && hyp(e.x - tw.x, e.y - tw.y) <= st.range) { any = true; break; }
            if (!any) { tw.cd = 0; break; }
            tw.cd += st.cd; tw.n++;
            const fr = st.freeze && tw.n % st.freeze.every === 0;
            for (const e of s.enemies) {
              if (e.dead || e.under || hyp(e.x - tw.x, e.y - tw.y) > st.range) continue;
              this.hurt(e, st.dmg, 'T', tw);
              if (e.dead) continue;
              this.slowE(e, st.slow, st.slowT);
              const wetFreeze = this.P('cryo5') && e.wet > 0;
              if (fr || wetFreeze) this.freezeE(e, st.freeze ? st.freeze.dur : 0.8, st);
            }
            this.emit({ k: 'pulse', id: tw.id, x: tw.x, y: tw.y, r: st.range, freeze: fr, lvl: tw.lvl, spec: tw.spec });
            break;
          }
          case 'icicle': {
            const e = this.pick(tw, st, mode);
            if (e) tw.aim = Math.atan2(e.y - tw.y, e.x - tw.x);
            if (st.burst) {
              tw.bT = (tw.bT || 0) + dt * rate;
              if (tw.bT >= st.burst.every && e) {
                tw.bT = 0;
                const a = tw.aim;
                for (const q of s.enemies) {
                  if (q.dead || q.under) continue;
                  const d = hyp(q.x - tw.x, q.y - tw.y);
                  if (d > st.burst.r) continue;
                  let da = Math.atan2(q.y - tw.y, q.x - tw.x) - a; da = Math.atan2(Math.sin(da), Math.cos(da));
                  if (Math.abs(da) > st.burst.cone) continue;
                  this.hurt(q, st.burst.dmg, 'T', tw); if (!q.dead) this.slowE(q, st.burst.slow, 1.6);
                }
                this.emit({ k: 'blizzard', id: tw.id, x: tw.x, y: tw.y, a, r: st.burst.r, cone: st.burst.cone });
              }
            }
            if (tw.cd > 0 || !e) { if (tw.cd < 0) tw.cd = 0; break; }
            tw.cd += st.cd; tw.n++;
            const a = Math.atan2(e.y - tw.y, e.x - tw.x);
            s.proj.push({ k: 'icicle', x: tw.x, y: tw.y - 20, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, left: st.range + 40, dmg: st.dmg, slow: st.slow, slowT: st.slowT, pierce: st.pierce, hits: [], src: tw.id });
            this.emit({ k: 'fire', id: tw.id, type: tw.type, lvl: tw.lvl, spec: tw.spec });
            break;
          }
          case 'ray': case 'beam': this.lightTower(tw, st, dt, rate, mode); break;
          case 'flask': case 'gas': {
            const e = this.pick(tw, Object.assign({}, st, { air: st.beh === 'gas' }), mode);
            if (e) tw.aim = Math.atan2(e.y - tw.y, e.x - tw.x);
            if (tw.cd > 0 || !e) { if (tw.cd < 0) tw.cd = 0; break; }
            tw.cd += st.cd; tw.n++;
            const fl = 0.7 + hyp(e.x - tw.x, e.y - tw.y) / 1000;
            const [ax, ay] = e.fly ? [e.x + e.dx * 30, e.y + e.dy * 30] : this.lead(e, fl * 0.9);
            s.proj.push({ k: st.beh === 'gas' ? 'gasflask' : 'flask', x0: tw.x, y0: tw.y - 36, x1: ax, y1: ay, t: 0, dur: fl, src: tw.id, st, tid: e.id });
            this.emit({ k: 'fire', id: tw.id, type: tw.type, lvl: tw.lvl, spec: tw.spec });
            break;
          }
          case 'barracks': {
            if (st.hose) {
              tw.hT = (tw.hT || 0) + dt;
              if (tw.hT >= st.hose.every && tw.units.some(u => u.alive)) {
                let any = false;
                for (const e of s.enemies) {
                  if (e.dead || e.fly || e.under || hyp(e.x - tw.rally.x, e.y - tw.rally.y) > st.hose.r) continue;
                  any = true;
                  this.wetE(e, st.hose.wet, st.hose.soak);
                  if (st.hose.kb && !ENEMIES[e.type].boss && !e.blockedBy) { e.s = Math.max(0, e.s - st.hose.kb); this.place(e); }
                }
                if (any) { tw.hT = 0; this.emit({ k: 'hose', id: tw.id, x: tw.rally.x, y: tw.rally.y, r: st.hose.r }); } else tw.hT = st.hose.every;
              }
            }
            break;
          }
        }
        if (st.mark) {
          tw.mT = (tw.mT || 0) + dt;
          if (tw.mT >= 6) { const e = this.pick(tw, st, 'strong'); if (e) { tw.mT = 0; e.mark = 4; this.emit({ k: 'mark', id: e.id, x: e.x, y: e.y }); } }
        }
      }
    }
    freezeE(e, dur, st) {
      if (ENEMIES[e.type].noStun || ENEMIES[e.type].boss) return;
      e.freeze = Math.max(e.freeze, dur); e.shatter = st.shatter || 0.3; e.frail = st.frail || 0; e.shardsOn = st.shards || 0; e.shardSrc = null;
    }
    rail(tw, st, e, dmg, crit) {
      const s = this.s, a = Math.atan2(e.y - tw.y, e.x - tw.x), ux = Math.cos(a), uy = Math.sin(a), len = st.range + 60;
      const hit = [];
      for (const q of s.enemies) {
        if (!this.targetable(q, st)) continue;
        const px = q.x - tw.x, py = q.y - tw.y, t = px * ux + py * uy;
        if (t < 0 || t > len) continue;
        if (Math.abs(px * uy - py * ux) <= 16 + ENEMIES[q.type].size * 0.5) hit.push([t, q]);
      }
      hit.sort((p, q) => p[0] - q[0]);
      hit.slice(0, st.pierce).forEach(([, q], k) => { if (ENEMIES[q.type].evade && rnd(s) < ENEMIES[q.type].evade) return; this.hurt(q, dmg * Math.pow(0.8, k), 'B', tw, { pen: st.pen, execute: st.execute }); });
      this.emit({ k: 'gauss', id: tw.id, x: tw.x, y: tw.y - 44, tx: tw.x + ux * len, ty: tw.y + uy * len - 20, crit, lvl: tw.lvl });
    }
    teslaTower(tw, st, dt, rate, mode) {
      const s = this.s;
      if (st.field) {
        for (const e of s.enemies) {
          if (e.dead || e.under || hyp(e.x - tw.x, e.y - tw.y) > st.range) continue;
          this.hurt(e, st.field * dt * rate, 'E', tw, { arc: true });
          e.fslow = Math.max(e.fslow || 0, st.slow);
        }
      }
      if (st.strike) {
        tw.sT = (tw.sT || 0) + dt * rate;
        if (tw.sT >= st.strike.every) {
          const used = new Set();
          for (let k = 0; k < st.strike.n; k++) { const t = this.pick(tw, st, 'strong', used); if (!t) break; used.add(t); this.hurt(t, st.strike.dmg, 'E', tw, { arc: true }); this.emit({ k: 'strike', id: tw.id, x: t.x, y: t.y }); }
          if (used.size) tw.sT = 0;
        }
      }
      if (st.ball) {
        tw.bT = (tw.bT || 0) + dt * rate;
        if (tw.bT >= st.ball.every) {
          const e = this.pick(tw, st, mode);
          if (e) { tw.bT = 0; const p = this.paths[e.p], ne = nearest(p, e.x, e.y); s.proj.push({ k: 'ball', p: e.p, s: ne.s, x: tw.x, y: tw.y - 70, life: st.ball.life, dps: st.ball.dps, r: st.ball.r, sp: st.ball.speed, src: tw.id, born: 0 }); }
        }
      }
      if (tw.cd > 0) return;
      const e = this.pick(tw, st, mode);
      if (!e) { tw.cd = 0; return; }
      tw.cd += st.cd; tw.n++;
      const big = st.big && tw.n % st.big === 0 ? 3 : 1;
      const hits = [e];
      let last = e, jumps = st.jumps || 0;
      if (this.P('tesla5') && e.wet > 0) jumps += 2;
      for (let k = 0; k < jumps; k++) {
        let nb = null, nd = Infinity;
        for (const q of s.enemies) {
          if (hits.includes(q) || !this.targetable(q, st)) continue;
          const d = hyp(q.x - last.x, q.y - last.y);
          if (d < 80 && d < nd) { nd = d; nb = q; }
        }
        if (!nb) break;
        hits.push(nb); last = nb;
      }
      const pts = [[tw.x, tw.y - (tw.lvl >= 3 ? 62 : 40)]];
      const zap = Math.max(st.stun || 0, st.zap || 0);
      hits.forEach((q, k) => {
        pts.push([q.x, q.y - 10 - (q.fly ? 34 : 0)]);
        this.hurt(q, st.dmg * big * Math.pow(0.8, k), 'E', tw, { arc: true });
        if (zap && !q.dead) this.stunE(q, zap);
      });
      this.emit({ k: 'chain', id: tw.id, pts, lvl: tw.lvl, spec: tw.spec, big: big > 1 });
    }
    lightTower(tw, st, dt, rate, mode) {
      const s = this.s;
      if (st.flash) {
        tw.fT = (tw.fT || 0) + dt * rate;
        if (tw.fT >= st.flash.every) {
          let any = false;
          for (const e of s.enemies) if (!e.dead && !e.under && hyp(e.x - tw.x, e.y - tw.y) <= st.light) { any = true; this.stunE(e, st.flash.stun); }
          if (any) { tw.fT = 0; this.emit({ k: 'flash', id: tw.id, x: tw.x, y: tw.y, r: st.light }); }
        }
      }
      if (st.sweep) {
        tw.sweep = ((tw.sweep || 0) + dt * rate * TAU / 3) % TAU;
        const a = tw.sweep;
        for (const e of s.enemies) {
          if (e.dead || e.under) continue;
          const d = hyp(e.x - tw.x, e.y - tw.y);
          if (d > st.range) continue;
          let da = Math.atan2(e.y - tw.y, e.x - tw.x) - a; da = Math.atan2(Math.sin(da), Math.cos(da));
          if (Math.abs(da) < 0.22 && (e.swept || 0) < s.t) { this.hurt(e, st.sweep, 'T', tw); e.swept = s.t + 0.6; }
        }
      }
      if (st.beh === 'ray') {
        const first = this.pick(tw, st, mode);
        if (first) tw.aim = Math.atan2(first.y - tw.y, first.x - tw.x);
        if (tw.cd > 0 || !first) { if (tw.cd < 0) tw.cd = 0; return; }
        tw.cd += st.cd; tw.n++;
        const used = new Set();
        for (let k = 0; k < (st.targets || 1); k++) {
          const e = k === 0 ? first : this.pick(tw, st, mode, used);
          if (!e) break;
          used.add(e);
          this.hurt(e, st.dmg, 'T', tw, { fire: !!st.ignite });
          if (st.ignite && !e.dead) this.burnE(e, st.ignite, 2, tw);
          this.emit({ k: 'ray', id: tw.id, x: e.x, y: e.y - (e.fly ? 34 : 0), lvl: tw.lvl, spec: tw.spec });
        }
        return;
      }
      // faisceaux suivis
      const nb = st.beams || 1;
      if (!tw.beams) tw.beams = [];
      const used = new Set();
      for (let k = 0; k < nb; k++) {
        let b = tw.beams[k];
        let e = b ? s.enemies.find(q => q.id === b.id) : null;
        if (e && (!this.targetable(e, st) || hyp(e.x - tw.x, e.y - tw.y) > st.range || used.has(e))) e = null;
        if (!e) { const heat = b ? b.t * 0.6 : 0; e = this.pick(tw, st, mode, used); b = e ? { id: e.id, t: Math.min(2.5, heat) } : null; tw.beams[k] = b; }
        if (!e) continue;
        used.add(e);
        b.t += dt;
        const dps = st.dmg + Math.min(1, b.t / 2.5) * st.ramp;
        this.hurt(e, dps * dt * rate, 'T', tw, { fire: !!(st.burn || st.ignite) });
        if ((st.burn || st.ignite) && !e.dead) this.burnE(e, st.burn || st.ignite, 2, tw);
      }
      tw.beams.length = nb;
      const lead = tw.beams[0] && s.enemies.find(q => q.id === tw.beams[0].id);
      if (lead) tw.aim = Math.atan2(lead.y - tw.y, lead.x - tw.x);
    }

    /* ----- soldats ----- */
    unitPass(dt) {
      const s = this.s;
      for (const tw of s.towers) {
        if (!tw || tw.type !== 'caserne' || !tw.units) continue;
        const st = this.stats(tw), n = tw.units.length;
        const disabled = tw.off > 0 || tw.web > 0;
        for (const u of tw.units) {
          if (!u.alive) {
            u.respawn -= dt;
            if (u.respawn <= 0 && !disabled) { u.alive = true; u.hp = u.max; u.x = tw.x; u.y = tw.y; u.tg = []; this.emit({ k: 'respawn', id: tw.id }); }
            continue;
          }
          const [sx, sy] = this.slotPos(tw, u.slot, n);
          // nettoyage des cibles
          u.tg = u.tg.filter(e => e && !e.dead && e.blockedBy === u);
          const fighting = u.tg.length > 0;
          const tx = fighting ? u.tg[0].x : sx, ty = fighting ? u.tg[0].y : sy;
          const dd = hyp(tx - u.x, ty - u.y);
          if (dd > (fighting ? 12 : 1)) { const v = Math.min(dd, 75 * dt); u.x += (tx - u.x) / dd * v; u.y += (ty - u.y) / dd * v; u.walk = true; } else u.walk = false;
          // engagement
          if (u.tg.length < st.blocks) {
            for (const e of s.enemies) {
              if (u.tg.length >= st.blocks) break;
              const Dn = ENEMIES[e.type];
              if (e.dead || e.fly || e.under || e.blockedBy || Dn.boss || (Dn.noBlock && !(st.exorcist && e.type === 'spectre'))) continue;
              if (hyp(e.x - sx, e.y - sy) > 24) continue;
              e.blockedBy = u; u.tg.push(e);
              if (st.charge && !u.charged) { this.stunE(e, st.charge); u.charged = true; }
            }
          }
          if (!u.tg.length) u.charged = false;
          // combat
          u.cd -= dt;
          if (u.tg.length && u.cd <= 0 && hyp(u.tg[0].x - u.x, u.tg[0].y - u.y) < 22) {
            u.cd = st.cd;
            const e = u.tg[0];
            this.hurt(e, st.dmg * (st.exorcist && e.lit ? 1.5 : 1), st.exorcist && ENEMIES[e.type].cls === 'ghost' ? 'T' : 'B', tw);
            u.swing = 0.2;
          }
          if (u.swing > 0) u.swing -= dt;
          if (st.grenade) {
            u.gren -= dt;
            if (u.gren <= 0) {
              let tg = null, bd = 90;
              for (const e of s.enemies) { if (e.dead || e.fly || e.under) continue; const d = hyp(e.x - u.x, e.y - u.y); if (d < bd && d > 20) { bd = d; tg = e; } }
              if (tg) { u.gren = 4; s.proj.push({ k: 'bomblet', x0: u.x, y0: u.y - 10, x1: tg.x, y1: tg.y, t: 0, dur: 0.5, dmg: 35 * (this.P('caserne2') ? 1.25 : 1), splash: 40, src: tw.id, gren: true }); }
              else u.gren = 0.5;
            }
          }
          // coups reçus
          let inc = 0;
          for (const e of u.tg) inc += (ENEMIES[e.type].atk || 0) * (1 + 0.04 * (s.wave - 1));
          if (inc) u.hp -= inc * dt * (1 - st.armor);
          if (st.regen) u.hp = Math.min(u.max, u.hp + u.max * st.regen * dt);
          if (u.hp <= 0) { u.alive = false; this.release(u); u.respawn = st.respawn; this.emit({ k: 'unitdie', id: tw.id, x: u.x, y: u.y }); }
        }
      }
    }

    projPass(dt) {
      const s = this.s;
      const byId = new Map(s.enemies.map(e => [e.id, e]));
      const srcOf = id => s.towers.find(t => t && t.id === id);
      for (const p of s.proj) {
        switch (p.k) {
          case 'bullet': case 'snipe': {
            const e = byId.get(p.tid);
            if (e && !e.dead && !e.under) { p.lx = e.x; p.ly = e.y - 10 - (e.fly ? 34 : 0); }
            const dx = p.lx - p.x, dy = p.ly - p.y, d = hyp(dx, dy), stp = p.sp * dt;
            if (d <= stp + 2) {
              p.done = 1;
              if (e && !e.dead && !e.under) {
                if (ENEMIES[e.type].evade && rnd(s) < ENEMIES[e.type].evade) { this.emit({ k: 'miss', x: e.x, y: e.y - 40 }); break; }
                const src = srcOf(p.src);
                this.hurt(e, p.dmg, 'B', src, { pen: p.pen, fire: !!p.burn, execute: p.execute });
                if (p.burn && !e.dead) this.burnE(e, p.burn, 2, src);
                if (p.tracer && !e.dead) { e.reveal = 2; e.tracer = 2; }
                this.emit({ k: 'hit', x: p.lx, y: p.ly, c: p.k === 'snipe' ? 'snipe' : p.burn ? 'hot' : 'bullet', crit: p.crit });
              }
            } else { p.x += dx / d * stp; p.y += dy / d * stp; }
            break;
          }
          case 'shell': {
            p.t += dt;
            if (p.t >= p.dur) {
              p.done = 1;
              const src = srcOf(p.src);
              this.boom(p.x1, p.y1, p.dmg, p.splash, src, p.stun, !!p.fire);
              if (p.fire) s.fires.push({ x: p.x1, y: p.y1, r: p.fire.r, dps: p.fire.dps, t: p.fire.dur, src: p.src });
              if (p.smoke) s.smokes.push({ x: p.x1, y: p.y1, r: p.splash, t: 3 });
              if (p.cluster) for (let k = 0; k < p.cluster.n; k++) {
                const a = k / p.cluster.n * TAU + rnd(s), r = 30 + rnd(s) * 26;
                s.proj.push({ k: 'bomblet', x0: p.x1, y0: p.y1, x1: p.x1 + Math.cos(a) * r, y1: p.y1 + Math.sin(a) * r * 0.8, t: 0, dur: 0.35, dmg: p.cluster.dmg, splash: p.cluster.r, src: p.src });
              }
              this.emit({ k: 'boom', x: p.x1, y: p.y1, r: p.splash, big: p.big, fire: !!p.fire, stun: p.stun });
            }
            break;
          }
          case 'bomblet': case 'skyshell': {
            p.t += dt;
            if (p.t >= p.dur) {
              p.done = 1;
              const src = p.src ? srcOf(p.src) : null;
              this.boom(p.x1, p.y1, p.dmg, p.splash, src, 0, false);
              this.emit({ k: 'boom', x: p.x1, y: p.y1, r: p.splash, big: p.k === 'skyshell' ? 4 : 1 });
            }
            break;
          }
          case 'flask': case 'gasflask': {
            p.t += dt;
            if (p.t >= p.dur) {
              p.done = 1;
              const st = p.st;
              if (p.k === 'flask') {
                const pd = st.puddle;
                s.puddles.push({ x: p.x1, y: p.y1, r: pd.r, t: pd.t, max: pd.t, dps: pd.dps, cor: pd.cor, corT: pd.corT, slow: pd.slow || 0, pop: pd.pop || 0, ignitable: pd.ignitable || 0, fume: pd.fume, src: p.src });
              } else {
                const cl = st.cloud;
                const mine = s.clouds.filter(c => c.src === p.src);
                if (mine.length >= cl.n) mine[0].t = 0;
                s.clouds.push({ x: p.x1, y: p.y1, r: cl.r, t: cl.t, max: cl.t, dps: cl.dps, cor: cl.cor, corT: cl.corT, boom: cl.boom, igniteE: !!cl.igniteE, burn: cl.burn || 0, fume: cl.fume, src: p.src });
              }
              this.emit({ k: 'splash', x: p.x1, y: p.y1, gas: p.k === 'gasflask' });
            }
            break;
          }
          case 'icicle': {
            const stp = hyp(p.vx, p.vy) * dt;
            p.x += p.vx * dt; p.y += p.vy * dt; p.left -= stp;
            for (const e of s.enemies) {
              if (e.dead || e.under || p.hits.includes(e.id)) continue;
              const ey = e.y - 10 - (e.fly ? 34 : 0);
              if (hyp(e.x - p.x, ey - p.y) < 14 + ENEMIES[e.type].size * 0.5) {
                p.hits.push(e.id);
                if (ENEMIES[e.type].evade && rnd(s) < ENEMIES[e.type].evade) continue;
                const src = srcOf(p.src);
                this.hurt(e, p.dmg, 'T', src);
                if (!e.dead) this.slowE(e, p.slow, p.slowT);
                this.emit({ k: 'hit', x: e.x, y: ey, c: 'ice' });
                if (p.hits.length >= p.pierce) { p.done = 1; break; }
              }
            }
            if (p.left <= 0) p.done = 1;
            break;
          }
          case 'ball': {
            p.born += dt; p.life -= dt;
            const path = this.paths[p.p];
            if (p.born > 0.35) { p.s = Math.max(0, p.s - p.sp * dt); const q = at(path, p.s); p.x += (q.x - p.x) * Math.min(1, dt * 6); p.y += (q.y - 16 - p.y) * Math.min(1, dt * 6); }
            p.tick = (p.tick || 0) + dt;
            if (p.tick >= 0.2) {
              p.tick = 0;
              const src = srcOf(p.src), hit = [];
              for (const e of s.enemies) if (!e.dead && !e.under && hyp(e.x - p.x, e.y - 10 - p.y) <= p.r) { this.hurt(e, p.dps * 0.2, 'E', src, { arc: true }); hit.push([e.x, e.y - 10]); }
              if (hit.length) this.emit({ k: 'zap', x: p.x, y: p.y, pts: hit.slice(0, 4) });
            }
            if (p.life <= 0) { p.done = 1; this.emit({ k: 'pop', x: p.x, y: p.y }); }
            break;
          }
        }
      }
      if (s.proj.some(p => p.done)) s.proj = s.proj.filter(p => !p.done);
    }
    boom(x, y, dmg, r, src, stun, fire) {
      const s = this.s;
      for (const e of s.enemies) {
        if (e.dead || e.fly || e.under) continue;
        const d = hyp(e.x - x, e.y - y);
        if (d > r) continue;
        this.hurt(e, dmg * (d < r * 0.5 ? 1 : 0.7), 'B', src, { fire });
        if (stun && !e.dead) this.stunE(e, stun);
      }
    }
    groundPass(dt) {
      const s = this.s;
      if (s.fires.length) {
        const heat = new Map();
        for (const f of s.fires) {
          f.t -= dt;
          for (const e of s.enemies) if (!e.dead && !e.fly && !e.under && !ENEMIES[e.type].float && hyp(e.x - f.x, e.y - f.y) <= f.r) { let m = heat.get(e); if (!m) heat.set(e, m = new Map()); if ((m.get(f.src) || 0) < f.dps) m.set(f.src, f.dps); }
        }
        for (const [e, m] of heat) for (const [sid, dps] of m) if (!e.dead) this.hurt(e, dps * dt, 'T', s.towers.find(t => t && t.id === sid) || null, { fire: true });
        // le feu allume le gaz et les flaques inflammables qu'il touche
        for (const f of s.fires) { for (const c of s.clouds) if (hyp(c.x - f.x, c.y - f.y) < c.r + f.r * 0.5) c.ignite = true; for (const pd of s.puddles) if (pd.ignitable && hyp(pd.x - f.x, pd.y - f.y) < pd.r + f.r * 0.5) pd.ignite = true; }
        s.fires = s.fires.filter(f => f.t > 0);
      }
      if (s.smokes.length) { for (const m of s.smokes) m.t -= dt; s.smokes = s.smokes.filter(m => m.t > 0); }
      for (const e of s.enemies) { e.smoke = 0; e.pslow = 0; e.inAcid = null; }
      for (const m of s.smokes) for (const e of s.enemies) if (!e.fly && !ENEMIES[e.type].float && hyp(e.x - m.x, e.y - m.y) <= m.r) e.smoke = 0.25;
      const acid = new Map(); // ennemi → (machine → dps max)
      const addAcid = (e, src, dps) => { let m = acid.get(e); if (!m) acid.set(e, m = new Map()); if ((m.get(src) || 0) < dps) m.set(src, dps); };
      if (s.puddles.length) {
        for (const pd of s.puddles) {
          pd.t -= dt;
          const src = s.towers.find(t => t && t.id === pd.src) || null;
          for (const e of s.enemies) {
            if (e.dead || e.fly || e.under || ENEMIES[e.type].float || hyp(e.x - pd.x, e.y - pd.y) > pd.r) continue;
            this.corE(e, pd.cor, pd.corT, pd.fume);
            if (pd.slow) e.pslow = Math.max(e.pslow, pd.slow);
            if (pd.pop) e.inAcid = { pop: pd.pop, src };
            addAcid(e, src, pd.dps);
          }
          if (pd.ignite) { pd.t = 0; for (const e of s.enemies) if (!e.dead && !e.fly && hyp(e.x - pd.x, e.y - pd.y) <= pd.r + 10) this.hurt(e, pd.ignitable, 'T', src, { fire: true }); this.emit({ k: 'gasboom', x: pd.x, y: pd.y, r: pd.r + 10 }); }
        }
        s.puddles = s.puddles.filter(p => p.t > 0);
      }
      if (s.clouds.length) {
        for (const c of s.clouds) {
          c.t -= dt;
          const src = s.towers.find(t => t && t.id === c.src);
          if (c.ignite) {
            c.t = 0;
            for (const e of s.enemies) if (!e.dead && !e.under && hyp(e.x - c.x, e.y - c.y) <= c.r + 10) { this.hurt(e, c.boom, 'T', src, { fire: true }); if (c.burn && !e.dead) this.burnE(e, c.burn, 3, src); }
            this.emit({ k: 'gasboom', x: c.x, y: c.y, r: c.r + 10, big: true });
            continue;
          }
          for (const e of s.enemies) {
            if (e.dead || e.under || hyp(e.x - c.x, e.y - c.y) > c.r) continue;
            this.corE(e, c.cor, c.corT, c.fume);
            addAcid(e, src, c.dps);
          }
        }
        s.clouds = s.clouds.filter(c => c.t > 0);
      }
      for (const [e, m] of acid) for (const [src, dps] of m) if (!e.dead) this.hurt(e, dps * dt, 'C', src);
    }

    enemyPass(dt) {
      const s = this.s;
      const regen = s.mode === 'endless' ? 0.01 * this.mutCount('regen') : 0;
      for (const e of s.enemies) e.ward = 0;
      for (const e of s.enemies) { const Dn = ENEMIES[e.type]; if (Dn.ward && !e.dead) for (const o of s.enemies) if (o !== e && !o.dead && hyp(o.x - e.x, o.y - e.y) <= Dn.ward.r) o.ward = Math.max(o.ward, Dn.ward.red); }
      for (const e of s.enemies) {
        if (e.dead) continue;
        const Dn = ENEMIES[e.type];
        e.t += dt;
        if (e.slowT > 0) e.slowT -= dt;
        if (e.stun > 0) e.stun -= dt;
        if (e.reveal > 0) e.reveal -= dt;
        if (e.tracer > 0) e.tracer -= dt;
        if (e.mark > 0) e.mark -= dt;
        if (e.wet > 0) { e.wet -= dt; if (e.wet <= 0) e.soak = 0; }
        if (s.mode === 'endless' && s.ev === 'orage' && !e.fly) e.wet = Math.max(e.wet, 0.5);
        if (e.corT > 0) e.corT -= dt;
        if (e.fume > 0) e.fume -= dt;
        if (e.qStealth > 0) e.qStealth -= dt;
        if (e.freeze > 0) {
          e.freeze -= dt;
          if (e.freeze <= 0 && e.shardsOn) { for (const q of s.enemies) if (q !== e && !q.dead && !q.fly && hyp(q.x - e.x, q.y - e.y) <= 40) this.hurt(q, e.shardsOn, 'T', null); this.emit({ k: 'shards', x: e.x, y: e.y }); e.shardsOn = 0; }
        }
        e.fslow = 0;
        if (e.burn.length) {
          for (const b of e.burn) { const src = s.towers.find(t => t && t.id === b.src); this.hurt(e, b.dps * Math.min(dt, b.t), 'T', src, { fire: true }); b.t -= dt; }
          e.burn = e.burn.filter(b => b.t > 0);
          if (e.dead) continue;
        }
        if (regen) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * regen * dt);
        if (Dn.heal) for (const o of s.enemies) if (o !== e && !o.dead && hyp(o.x - e.x, o.y - e.y) <= Dn.heal.r) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * Dn.heal.pct * dt * (ENEMIES[o.type].boss ? 0.08 : 1));
        if (Dn.web) {
          e.webCd -= dt;
          if (e.webCd <= 0) {
            let best = null, bd = Dn.web.r;
            for (const tw of s.towers) if (tw && tw.web <= 0) { const d = hyp(tw.x - e.x, tw.y - e.y); if (d < bd) { bd = d; best = tw; } }
            if (best) { best.web = Dn.web.dur; best.webBy = 'web'; e.webCd = Dn.web.cd; this.emit({ k: 'web', id: best.id, x: best.x, y: best.y, fx: e.x, fy: e.y }); }
          }
        }
        if (Dn.sabotage && !e.under) {
          e.sabCd -= dt;
          if (e.sabCd <= 0) {
            let best = null, bd = Dn.sabotage.r;
            for (const tw of s.towers) if (tw && tw.web <= 0) { const d = hyp(tw.x - e.x, tw.y - e.y); if (d < bd) { bd = d; best = tw; } }
            if (best) { best.web = Dn.sabotage.dur; best.webBy = 'sab'; e.sabCd = Dn.sabotage.every; this.emit({ k: 'sabotage', id: best.id, x: best.x, y: best.y, fx: e.x, fy: e.y }); } else e.sabCd = 0.5;
          }
        }
        if (Dn.summon) {
          e.sumCd -= dt;
          if (e.sumCd <= 0) { e.sumCd = Dn.summon.every; for (let k = 0; k < Dn.summon.n; k++) this.spawn(Dn.summon.type, e.p, 1, { s: Math.max(0, e.s - 34 - k * 14), p: e.p, w: s.wave }); this.emit({ k: 'summon', x: e.x, y: e.y }); }
        }
        if (Dn.drop) {
          e.dropCd -= dt;
          if (e.dropCd <= 0) { e.dropCd = Dn.drop.every; for (let k = 0; k < Dn.drop.n; k++) { const sp = this.spawn(Dn.drop.type, e.p, 1, { s: Math.max(0, e.s - 10 - k * 8), p: e.p, w: s.wave }); sp.fly = 1; } this.emit({ k: 'summon', x: e.x, y: e.y - 80 }); }
        }
        if (Dn.stomp) {
          e.stompCd -= dt;
          if (e.stompCd <= 0) { e.stompCd = Dn.stomp.every; for (const tw of s.towers) if (tw && hyp(tw.x - e.x, tw.y - e.y) <= Dn.stomp.r) { tw.web = Math.max(tw.web, Dn.stomp.dur); tw.webBy = 'stun'; } this.emit({ k: 'stomp', x: e.x, y: e.y, r: Dn.stomp.r }); }
        }
        if (Dn.stompUnits) {
          e.suCd -= dt;
          if (e.suCd <= 0) { e.suCd = Dn.stompUnits.every; for (const tw of s.towers) if (tw && tw.units) for (const u of tw.units) if (u.alive && hyp(u.x - e.x, u.y - e.y) <= Dn.stompUnits.r) u.hp -= Dn.stompUnits.dmg * (1 + 0.04 * (s.wave - 1)); this.emit({ k: 'stomp', x: e.x, y: e.y, r: Dn.stompUnits.r, small: true }); }
        }
        if (Dn.bomb) {
          e.bombCd -= dt;
          if (e.bombCd <= 0) { e.bombCd = Dn.bomb.every; const list = s.towers.filter(Boolean).sort((a, b) => hyp(a.x - e.x, a.y - e.y) - hyp(b.x - e.x, b.y - e.y)); if (list[0]) { list[0].web = Math.max(list[0].web, Dn.bomb.dur); list[0].webBy = 'stun'; this.emit({ k: 'bomb', id: list[0].id, x: list[0].x, y: list[0].y, fx: e.x, fy: e.y }); } }
        }
        if (Dn.shieldAura) {
          e.shCd -= dt;
          if (e.shCd <= 0) { e.shCd = Dn.shieldAura.every; const hpS = Dn.shieldAura.hp * this.hpMul(s.wave); for (const o of s.enemies) if (!o.dead && hyp(o.x - e.x, o.y - e.y) <= Dn.shieldAura.r) o.shield = Math.max(o.shield, hpS); this.emit({ k: 'shieldup', x: e.x, y: e.y, r: Dn.shieldAura.r }); }
        }
        if (Dn.heads) {
          const k = e.hp / e.maxHp;
          while (e.phase < Dn.heads.at.length && k <= Dn.heads.at[e.phase]) { e.phase++; e.rage = e.phase; for (let j = 0; j < Dn.heads.n; j++) this.spawn(Dn.heads.type, e.p, 1, { s: Math.max(0, e.s - 30 - j * 20), p: e.p, w: s.wave }); this.emit({ k: 'roar', x: e.x, y: e.y }); }
        }
        if (Dn.queen) {
          const k = e.hp / e.maxHp;
          while (e.phase < Dn.queen.at.length && k <= Dn.queen.at[e.phase]) {
            e.phase++; e.qStealth = 4; e.shield = Math.max(e.shield, e.maxHp * 0.12);
            for (let j = 0; j < Dn.queen.summon.n + e.phase; j++) this.spawn(Dn.queen.summon.type, e.p, 1, { s: Math.max(0, e.s - 20 - j * 18), p: e.p, w: s.wave });
            this.emit({ k: 'roar', x: e.x, y: e.y });
          }
        }
        // terriers
        if (Dn.burrow) {
          const f = e.s / this.pathOf(e).len, b = Dn.burrow;
          const under = (f > b.a && f < b.b) || (b.a2 != null && f > b.a2 && f < b.b2);
          if (under !== e.under) {
            e.under = under; e.blockedBy = null;
            this.emit({ k: under ? 'dig' : 'emerge', x: e.x, y: e.y, big: !!Dn.boss });
            if (!under && Dn.summonOut) for (let j = 0; j < Dn.summonOut.n; j++) this.spawn(Dn.summonOut.type, e.p, 1, { s: Math.max(0, e.s - 16 - j * 14), p: e.p, w: s.wave });
          }
        }
        // barricades
        e.block = false;
        if (!e.fly && !e.under) for (const b of s.barricades) {
          if (b.p !== e.p || b.hp <= 0) continue;
          const ds = b.s - e.s;
          if (ds > 0 && ds < 16) { e.block = true; b.hp -= (Dn.atk ? Dn.atk * 1.5 : 30) * dt * (Dn.boss ? 8 : 1); break; }
        }
        const sp = this.speedOf(e);
        e.s += sp * dt;
        this.place(e);
        if (e.s >= this.pathOf(e).len) { this.leak(e); if (s.status !== 'run') return; }
      }
    }
    barricadePass(dt) {
      const s = this.s;
      if (!s.barricades.length) return;
      for (const b of s.barricades) b.t -= dt;
      const gone = s.barricades.filter(b => b.t <= 0 || b.hp <= 0);
      if (gone.length) { for (const b of gone) this.emit({ k: 'unbar', x: b.x, y: b.y }); s.barricades = s.barricades.filter(b => b.t > 0 && b.hp > 0); }
    }

    /* ----- pouvoirs ----- */
    powerCd(k) { return POWERS[k].cd * (this.P('pow3') ? 0.8 : 1); }
    canPower(k) { const s = this.s; return s.status === 'run' && s.powers.includes(k) && s.cds[k] <= 0; }
    barrageDmg() { return (60 + 12 * Math.max(1, this.s.wave)) * (this.P('pow1') ? 1.3 : 1); }
    barricadeHp() { return (300 + 60 * Math.max(1, this.s.wave)) * (this.P('pow2') ? 2 : 1); }
    barrage(x, y) {
      const s = this.s;
      if (!this.canPower('barrage')) return { ok: false };
      const dmg = this.barrageDmg();
      for (let k = 0; k < 5; k++) { const a = rnd(s) * TAU, r = rnd(s) * 55; s.proj.push({ k: 'skyshell', x0: x + Math.cos(a) * r, y0: -60, x1: x + Math.cos(a) * r, y1: y + Math.sin(a) * r * 0.7, t: -k * 0.22, dur: 0.6, dmg, splash: 58, src: null }); }
      s.cds.barrage = this.powerCd('barrage'); s.stats.powers++;
      this.emit({ k: 'power', p: 'barrage', x, y });
      return { ok: true };
    }
    barricade(x, y) {
      const s = this.s;
      if (!this.canPower('barricade')) return { ok: false };
      let best = null;
      this.paths.forEach((p, i) => { const n = nearest(p, x, y); if (!best || n.d < best.d) best = { p: i, s: n.s, d: n.d }; });
      if (!best || best.d > 40) return { ok: false, reason: 'Pose la barricade sur une rue.' };
      const q = at(this.paths[best.p], best.s), made = [];
      this.paths.forEach((p, i) => { const n = nearest(p, q.x, q.y); if (n.d < 10) made.push({ p: i, s: n.s }); });
      const hp = this.barricadeHp();
      for (const m of made) s.barricades.push({ p: m.p, s: m.s, x: q.x, y: q.y, hp, max: hp, t: 12, ang: Math.atan2(q.dy, q.dx) });
      s.cds.barricade = this.powerCd('barricade'); s.stats.powers++;
      this.emit({ k: 'power', p: 'barricade', x: q.x, y: q.y });
      return { ok: true };
    }
    surtension(si) {
      const s = this.s, tw = s.towers[si];
      if (!this.canPower('surtension') || !tw) return { ok: false };
      tw.over = 8; s.cds.surtension = this.powerCd('surtension'); s.stats.powers++;
      this.emit({ k: 'power', p: 'surtension', x: tw.x, y: tw.y, id: tw.id });
      return { ok: true };
    }

    /* ----- lecture ----- */
    wavePreview(w) {
      const W = this.waveDef(w);
      if (!W) return [];
      const m = new Map();
      for (const g of W.g) { const c = m.get(g.t) || { t: g.t, n: 0, hp: 0, paths: new Set() }; c.n += g.n; c.hp = ENEMIES[g.t].hp * (ENEMIES[g.t].boss ? this.bossMul(w) : this.hpMul(w)) * (g.h || 1); c.paths.add(g.p); m.set(g.t, c); }
      return [...m.values()];
    }
    coverageOf(x, y, r, minR) { return coverage(this.paths, x, y, r, minR); }
    defiDone() {
      const s = this.s, st = s.stats;
      switch (this.L.id) {
        case 'quais': return s.lives === s.livesMax;
        case 'faubourg': return st.mortar === 0;
        case 'butte': return st.maxTowers <= 8;
        case 'halles': return st.rodeurLeak === 0;
        case 'gare': return st.locoLeak === 0;
        case 'expo': case 'coeur': return s.diff === 'insomniaque';
        case 'egouts': return s.towers.filter(t => t && t.type === 'caserne').length >= 2;
        case 'catacombes': return st.spectreLeak === 0;
        case 'metro': return st.foreuseLeak === 0;
        case 'carrieres': return Object.keys(st.families).length >= 5;
        case 'usine': return st.bossLeak === 0;
        case 'source': return st.powers === 0;
        case 'toits': return st.gun === 0;
        case 'observatoire': return st.corsaireLeak === 0;
        case 'tour': return st.sold === 0;
        case 'aerodrome': return st.amiralLeak === 0;
        case 'flotte': return s.lives >= 20;
      }
      return false;
    }
  }
  function starsOf(s) { if (s.status !== 'won') return 0; return s.lives >= 20 ? 3 : s.lives >= 10 ? 2 : 1; }

  return Object.assign({}, D, { DT, CELL, WORLD_W: 1280, WORLD_H: 720, World, newState, genWave, hpMul, buildPath, at, nearest, coverage, distToRoads, form, formKey, starsOf, seedOf, mapOf, unlockedTowers, ENDLESS_BOSSES });
})();
if (typeof module !== 'undefined') module.exports = VEIL;
