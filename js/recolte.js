/* ==========================================================================
   VEILLEURS III · la récolte (logique pure, sans dessin)
   S'ajoute au moteur du 2 : la défense garde ses règles, l'argent n'arrive plus
   tout seul. Gisements, épaves, rails dessinés case par case, wagons, ateliers,
   carnet de commandes, pièces livrées, doctrines.
   ========================================================================== */
var V3 = (function () {
  'use strict';
  const V = (typeof VEIL !== 'undefined') ? VEIL : require('./d2engine.js');
  const { TOWERS, ENEMIES, LEVELS } = V;
  const C = 40, GW = 40, GH = 22, hyp = Math.hypot;
  const MAT = { f: 'ferraille', c: 'charbon', u: 'cuivre', a: 'acier', b: 'bronze', v: 'fioles' };
  const key = (i, j) => i + ',' + j;
  const mid = i => i * C + C / 2;            // centre d'un bloc de 2 × 2 cases

  /* ---------------- la nuit d'essai ---------------- */
  // blocs de 2 × 2 cases : [i, j, type du 2 ('n' normal, 'b' belvédère, 'v' vapeur, 'r' réverbère), distance (0 près … 3 très loin)]
  const SOC = [[7, 5, 'n', 0], [11, 8, 'n', 1], [10, 11, 'v', 0], [16, 11, 'n', 0], [13, 15, 'n', 1], [20, 9, 'r', 1], [19, 6, 'v', 0], [27, 6, 'n', 0], [31, 10, 'n', 1], [25, 11, 'b', 2], [30, 13, 'v', 0], [13, 6, 'b', 3]];
  const NUIT = {
    id: 'siege', act: 4, index: 99, name: 'Le Faubourg assiégé', of: 'du Faubourg assiégé', n: 16, scrap: 500, hp: 0.65, b: [5, 0.2, 0.008], theme: 'faubourg', W: 1600, H: 880,
    towers: ['gun', 'mortar', 'tesla', 'phare'], powers: ['barrage', 'barricade', 'surtension'],
    pool: [['rat', 1, 1], ['automate', 1, 1]],
    paths: [[[-2, 4], [9, 4], [9, 13], [18, 13], [18, 5], [29, 5], [29, 15], [38, 15]]],
    soclesFix: SOC.map(([i, j, t, d]) => [mid(i), mid(j), t, d]),
  };
  if (!LEVELS.some(l => l.id === 'siege')) LEVELS.push(NUIT);
  // vagues écrites à la main : [type, nombre, écart en secondes, retard]
  const VAGUES = [
    [['rat', 8, 0.9, 0]],
    [['automate', 8, 1.5, 0]],
    [['rat', 14, 0.6, 0], ['automate', 5, 1.5, 6]],
    [['scaph', 3, 2.6, 0], ['automate', 8, 1.3, 5]],
    [['vespere', 8, 0.9, 0], ['automate', 8, 1.3, 5]],
    [['goudron', 2, 4, 0], ['rat', 18, 0.5, 5]],
    [['taupe', 4, 1.6, 0], ['vespere', 6, 0.9, 5], ['automate', 6, 1.3, 8]],
    [['spectre', 4, 1.6, 0], ['scaph', 4, 2.4, 3], ['automate', 10, 1.1, 8]],
    [['loco', 1, 1, 6, 0.55], ['rat', 12, 0.6, 0]],
    [['araignee', 4, 2.2, 0], ['automate', 14, 1, 4]],
    [['golem', 3, 3, 0], ['vespere', 10, 0.8, 6]],
    [['saboteur', 2, 3, 0], ['forgeron', 1, 3, 3], ['automate', 13, 1, 5]],
    [['egoutier', 1, 1, 0], ['rat', 24, 0.4, 3], ['scaph', 5, 2.2, 7]],
    [['cuirassier', 3, 3, 0], ['taupe', 6, 1.4, 4], ['spectre', 6, 1.3, 9]],
    [['golem', 4, 2.8, 0], ['saboteur', 4, 2.2, 4], ['vespere', 16, 0.6, 9]],
    [['colosse', 1, 1, 8, 0.9], ['cuirassier', 3, 3, 0], ['rat', 30, 0.35, 5], ['saboteur', 4, 2.4, 12]],
  ];
  const DEPOTS = [['f', 9, 17, 900], ['f', 30, 19, 900], ['c', 14, 19, 1200], ['f', 13, 1, 1200], ['c', 23, 9, 1200], ['u', 3, 13, 1200], ['f', 34, 6, 1200], ['c', 37, 9, 1200], ['u', 37, 18, 1200], ['f', 2, 8, 2000, 1], ['u', 33, 2, 1800, 1]];
  const RUINES = [[15, 8, 2, 2], [27, 17, 2, 3], [6, 12, 2, 2], [22, 12, 2, 2], [36, 3, 2, 2], [9, 1, 2, 2], [28, 1, 2, 2]];
  const DEPART = [['depot', 23, 17], ['forge', 18, 16], ['ext', 9, 17], ['ext', 14, 19]];

  /* ---------------- réglages des trois difficultés ---------------- */
  const DIFF3 = {
    flaneur: { gap: 32, first: 50, wreck: 40, share: 2.8, dep: 1.25, panne: 0.6 },
    veilleur: { gap: 27, first: 40, wreck: 30, share: 2.5, dep: 1, panne: 1 },
    insomniaque: { gap: 24, first: 34, wreck: 24, share: 2.3, dep: 0.9, panne: 1.4, hp: 0.76 },
  };

  /* ---------------- machines de récolte ---------------- */
  const MT = {
    depot: { name: 'Dépôt', role: 'Garde ce que tu dépenses : ferraille, acier, bronze, fioles. Sa place est limitée. En s’agrandissant, il donne aussi de plus grands wagons.', lv: [{ cap: { f: 600, a: 150, b: 120, v: 12 }, w: 24 }, { cap: { f: 900, a: 260, b: 220, v: 20 }, w: 32 }, { cap: { f: 1400, a: 400, b: 350, v: 30 }, w: 40 }], up: [{ f: 80, a: 40 }, { f: 120, a: 90 }] },
    ext: { name: 'Extracteur', cost: { f: 60 }, role: 'Se pose sur un gisement et le vide peu à peu.', lv: [{ rate: 4, cap: 60 }, { rate: 5.6, cap: 80 }, { rate: 7.5, cap: 100 }],
      spec: { A: { name: 'Forage profond', desc: 'Le gisement rend 60 % de plus.' }, B: { name: 'Double foret', desc: 'Extrait 50 % plus vite.' } } },
    glan: { name: 'Glaneur', cost: { f: 60 }, role: 'Une grue qui ramasse les épaves dans son cercle.', lv: [{ r: 170, t: 1, cap: 80 }, { r: 200, t: 0.75, cap: 110 }, { r: 230, t: 0.55, cap: 150 }],
      spec: { A: { name: 'Grand bras', desc: 'Cercle beaucoup plus grand.' }, B: { name: 'Double grappin', desc: 'Ramasse deux fois plus vite.' } } },
    forge: { name: 'Forge', cost: { f: 100 }, role: '2 ferraille + 1 charbon donnent 1 acier.', lv: [{ rate: 1, cap: 30, in: 40 }, { rate: 1.4, cap: 40, in: 56 }, { rate: 2, cap: 50, in: 72 }],
      spec: { A: { name: 'Trempe', desc: 'Plus d’arrêt après une poussée.' }, B: { name: 'Haut fourneau', desc: 'Produit 50 % plus vite.' } } },
    fond: { name: 'Fonderie', cost: { f: 100, a: 20 }, role: '2 cuivre + 1 charbon donnent 1 bronze.', lv: [{ rate: 0.75, cap: 30, in: 40 }, { rate: 1.05, cap: 40, in: 56 }, { rate: 1.5, cap: 50, in: 72 }],
      spec: { A: { name: 'Trempe', desc: 'Plus d’arrêt après une poussée.' }, B: { name: 'Haut fourneau', desc: 'Produit 50 % plus vite.' } } },
    manu: { name: 'Manufacture', cost: { f: 60, a: 40 }, role: 'Fabrique les pièces maîtresses (rangs 4 à 6) et les munitions spéciales. Un wagon les livre à la tourelle.', lv: [{ sp: 1 }, { sp: 1.4 }, { sp: 1.9 }],
      spec: { A: { name: 'Deux établis', desc: 'Deux commandes à la fois.' }, B: { name: 'Livraison express', desc: 'Les wagons qui portent une pièce vont deux fois plus vite.' } } },
    capt: { name: 'Capteur de Brume', cost: { f: 60, a: 30 }, role: 'Au bord de la rue, se remplit quand les ennemis passent près de lui.', lv: [{ r: 125, k: 1, cap: 6 }, { r: 145, k: 1.4, cap: 8 }, { r: 165, k: 1.9, cap: 10 }],
      spec: { A: { name: 'Grande cloche', desc: 'Cercle beaucoup plus grand.' }, B: { name: 'Double distillation', desc: 'Remplit ses fioles 60 % plus vite.' } } },
  };
  const MUP = [{ f: 30, a: 25 }, { f: 30, a: 45 }, { a: 50, b: 30 }];       // niveau 2, niveau 3, spécialité
  const RAIL = 2, PASSAGE = 8, PONT = { a: 20 }, WAGON = 40, PARC_MAX = 14, VIT = 3.6;
  const JOB = { 4: 14, 5: 18, 6: 24, mun: 8 };
  const COOL = 10, PUSH = 10;

  /* ---------------- doctrines : une par famille ---------------- */
  const DOC = {
    gun: { A: ['Tir croisé', 'Les mitrailleuses qui visent la même cible tirent plus vite (+12 % chacune).'], S: ['Nid', 'Arrose : chaque rafale touche aussi deux ennemis voisins, à moitié dégâts.'], I: ['Escorte', 'Les wagons des lignes qui touchent la mitrailleuse sont armés et tirent en roulant.'] },
    mortar: { A: ['Tir tendu', 'Plus d’angle mort, obus deux fois plus rapide, +12 % de dégâts.'], S: ['Pilonnage', 'Tu choisis un point de la rue : chaque salve y frappe plus fort (jusqu’à +100 %).'], I: ['Sapeur', 'Peut dynamiter un gisement épuisé pour le rouvrir, mais ne tire pas pendant 10 s.'] },
    tesla: { A: ['Accumulateur', 'Se charge au repos : le premier arc peut frapper presque trois fois plus fort.'], S: ['Clôture', 'Deux bobines à moins de 320 pas tendent un arc entre elles : tout ce qui le traverse est brûlé et ralenti.'], I: ['Électrification', 'Les machines de récolte à portée tournent 30 % plus vite.'] },
    cryo: { A: ['Lance à froid', 'Gèle l’ennemi le plus solide toutes les 4 s.'], S: ['Verglas', 'Chaque impulsion laisse une plaque de glace sur la rue.'], I: ['Refroidissement', 'Les machines de récolte à portée s’arrêtent deux fois moins longtemps après une poussée.'] },
    phare: { A: ['Loupe', 'Ses rayons enflamment et frappent 25 % plus fort.'], S: ['Sentinelle', 'Montre les furtifs à ses voisines et désigne l’ennemi le plus solide (+35 % de dégâts).'], I: ['Prospection', 'Découvre les gisements cachés autour de lui.'] },
    caserne: { A: ['Sortie', 'Point de garde plus lointain, +35 % de dégâts, retour plus rapide.'], S: ['Rempart', '+60 % de vie, chaque soldat retient un ennemi de plus.'], I: ['Corvée', 'Les soldats ramassent les épaves autour de leur point de garde.'] },
    alambic: { A: ['Vitriol', 'Flaques plus petites, mais qui rongent bien plus.'], S: ['Nappe', 'Flaques et nuages plus larges et plus longs.'], I: ['Raffinage', 'Une épave trempée dans l’acide rend 60 % de plus.'] },
  };
  const DOCN = { A: 'Assaut', S: 'Siège', I: 'Intendance' };

  /* ---------------- coût des tourelles ---------------- */
  function towerCost(type, lvl, spec) {
    const c = lvl <= 3 ? TOWERS[type].lv[lvl - 1].cost : TOWERS[type].spec[spec].lv[lvl - 4].cost, r = Math.round;
    if (lvl === 1) return { f: c };
    if (lvl === 2) return { f: r(c * 0.2), a: r(c * 0.22) };
    if (lvl === 3) return { f: r(c * 0.2), a: r(c * 0.23) };
    if (lvl === 4) return { a: r(c * 0.16), b: r(c * 0.12) };
    if (lvl === 5) return { a: r(c * 0.15), b: r(c * 0.13) };
    return { a: r(c * 0.12), b: r(c * 0.13), v: 6 };
  }

  class World3 extends V.World {
    constructor(diff, doc, opt) {
      const s = V.newState('siege', { patents: { gun6: 1, mortar6: 1, tesla6: 1, cryo6: 1, phare6: 1, caserne6: 1, alambic6: 1 } }, 'campaign', diff, {});
      super(s, opt);
      this.K = DIFF3[diff] || DIFF3.veilleur;
      s.waves = VAGUES.map(g => ({ ev: null, g: g.map(([t, n, iv, d, h]) => ({ t, n, iv, d, p: 0, h: h || 1 })) }));
      this.doc = Object.assign({ gun: 'A', mortar: 'A', tesla: 'A', cryo: 'A', phare: 'A', caserne: 'A', alambic: 'A' }, doc || {});
      this.docCache = new Map();
      s.scrap = Math.round(NUIT.scrap * (diff === 'flaneur' ? 1.15 : diff === 'insomniaque' ? 1 : 1));
      const h = this.h = {
        a: 0, b: 0, v: 3, mach: [], lines: [], dep: [], wrecks: [], ponts: new Set(), tar: new Map(), parc: 4, keep: 60, orders: [], items: [], jobsDone: 0,
        ids: 1, tick: 0, flow: {}, hist: [], log: [], fences: [], lost: 0, got: 0, revive: 0, made: { a: 0, b: 0, v: 0 }, spent: { f: 0, a: 0, b: 0, v: 0 }, defense: 0, defN: 0,
      };
      for (const k in MAT) { h.flow[k] = 0; }
      this.buckets = []; this.inflow = { f: 0, a: 0, b: 0, v: 0 }; this.bT = 0;
      this.grid();
      DEPOTS.forEach(([k, i, j, q, hid]) => { const Q = Math.round(q * this.K.dep); h.dep.push({ id: h.ids++, k, i, j, x: mid(i), y: mid(j), left: Q, max: Q, hid: !!hid, blast: false }); });
      this.own();
      DEPART.forEach(([t, i, j]) => this.put(t, i, j, true));
    }

    /* ----- quadrillage ----- */
    grid() {
      const st = this.street = new Map(), P = NUIT.paths[0];
      for (let n = 1; n < P.length; n++) {
        const [a, b] = P[n - 1], [c, d] = P[n], di = Math.sign(c - a), dj = Math.sign(d - b);
        for (let i = a, j = b; ; i += di, j += dj) { const k = key(i, j); st.set(k, st.has(k) ? 'x' : di ? 'h' : 'v'); if (i === c && j === d) break; }
      }
      st.set(key(38, 15), 'x');
    }
    own() {
      const o = this.occ = new Map(), h = this.h;
      const fill = (i, j, w, hh, v) => { for (let a = 0; a < w; a++) for (let b = 0; b < hh; b++) o.set(key(i + a, j + b), v); };
      RUINES.forEach(([i, j, w, hh]) => fill(i, j, w, hh, { t: 'ruine' }));
      SOC.forEach(([i, j], si) => fill(i, j, 2, 2, { t: 'socle', si }));
      h.dep.forEach(d => { if (!d.hid && !h.mach.some(m => m.dep === d)) fill(d.i, d.j, 2, 2, { t: 'dep', d }); });
      h.mach.forEach(m => fill(m.i, m.j, 2, 2, { t: 'mach', m }));
      const r = this.rails = new Map();
      h.lines.forEach(L => L.cells.forEach(([i, j], n) => { const k = key(i, j); if (!r.has(k)) r.set(k, []); r.get(k).push({ L, n }); }));
      h.lines.forEach(L => this.stations(L));
    }
    stations(L) {
      const seen = new Set(); L.stops = new Map(); L.st = [];
      L.cells.forEach(([i, j], n) => {
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const o = this.occ.get(key(i + a, j + b)); if (!o) continue;
          const ref = o.t === 'mach' ? o.m : o.t === 'socle' ? 's' + o.si : null; if (ref == null || seen.has(ref)) continue;
          seen.add(ref); const e = o.t === 'mach' ? { m: o.m, n } : { si: o.si, n }; L.st.push(e);
          if (!L.stops.has(n)) L.stops.set(n, []); L.stops.get(n).push(e);
        }
      });
    }
    inside(i, j) { return i >= 1 && i < GW && j >= 1 && j < GH; }
    // un bloc de 2 × 2 cases est-il libre ?
    free(i, j, dep) {
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
        const k = key(i + a, j + b), o = this.occ.get(k);
        if (!this.inside(i + a, j + b) || this.street.has(k) || this.rails.has(k)) return false;
        if (o && !(dep && o.t === 'dep' && o.d === dep)) return false;
      }
      return true;
    }

    /* ----- bourse ----- */
    depot() { return this.h.mach.find(m => m.type === 'depot'); }
    cap(k) { return MT.depot.lv[this.depot().lvl - 1].cap[k]; }
    wcap() { return MT.depot.lv[this.depot().lvl - 1].w; }
    stock(k) { return k === 'f' ? this.s.scrap : this.h[k]; }
    add(k, q, quiet) { const c = this.cap(k), z = Math.max(0, Math.min(q, c - this.stock(k))); if (k === 'f') this.s.scrap += z; else this.h[k] += z; if (!quiet && this.inflow[k] != null) this.inflow[k] += z; return z; }
    can(cost) { for (const k in cost) if (this.stock(k) < cost[k]) return false; return true; }
    pay(cost) { for (const k in cost) { if (k === 'f') this.s.scrap -= cost[k]; else this.h[k] -= cost[k]; this.h.spent[k] += cost[k]; } }
    rend(k) { return this.s.status === 'prep' ? 1 : k; }
    back(cost, k0) { for (const k in cost) this.add(k, Math.floor(cost[k] * k0), true); }

    /* ----- machines de récolte ----- */
    put(type, i, j, gift) {
      const T = MT[type], h = this.h; let dep = null;
      if (!this.canAct()) return { ok: false };
      if (type === 'ext') { dep = h.dep.find(d => !d.hid && Math.abs(d.i - i) <= 1 && Math.abs(d.j - j) <= 1 && !h.mach.some(m => m.dep === d)); if (!dep) return { ok: false, reason: 'L’Extracteur se pose sur un gisement.' }; i = dep.i; j = dep.j; }
      if (!this.free(i, j, dep)) return { ok: false, reason: 'Pas de place ici : il faut 2 × 2 cases libres.' };
      if (type === 'capt' && V.distToRoads(this.paths, mid(i), mid(j)) > 110) return { ok: false, reason: 'Le Capteur doit être au bord de la rue.' };
      if (type === 'glan' && V.distToRoads(this.paths, mid(i), mid(j)) > T.lv[0].r) return { ok: false, reason: 'Trop loin de la rue : son cercle doit la toucher.' };
      if (!gift) { if (!this.can(T.cost)) return { ok: false, reason: this.lack(T.cost) }; this.pay(T.cost); }
      const m = { id: h.ids++, type, i, j, x: mid(i), y: mid(j), lvl: 1, spec: null, out: {}, inp: {}, items: [], jobs: [], dep, prog: 0, state: 'attend', push: 0, cool: 0, panne: 0, act: 0, tot: 0, made: 0, paid: Object.assign({}, gift ? {} : T.cost) };
      h.mach.push(m); this.own(); this.syn();
      this.emit({ k: 'place', x: m.x, y: m.y, type });
      return { ok: true, m };
    }
    remove(m) {
      if (m.type === 'depot') return { ok: false, reason: 'Le Dépôt ne se démonte pas.' };
      this.back(m.paid, this.rend(0.6)); for (const it of [...m.items, ...m.jobs]) this.back(it.cost, 1);
      for (const it of [...m.items, ...m.jobs]) this.unpend(it);
      this.h.mach = this.h.mach.filter(q => q !== m); this.own(); this.syn(); this.emit({ k: 'unplace', x: m.x, y: m.y }); return { ok: true };
    }
    ms(m) {   // statistiques du moment
      const b = MT[m.type].lv[Math.min(m.lvl, 3) - 1], o = Object.assign({}, b);
      if (m.type === 'glan') { if (m.spec === 'A') o.r += 70; if (m.spec === 'B') o.t /= 2; }
      if (m.type === 'capt') { if (m.spec === 'A') o.r += 55; if (m.spec === 'B') o.k *= 1.6; }
      if ((m.type === 'ext' || m.type === 'forge' || m.type === 'fond') && m.spec === 'B') o.rate *= 1.5;
      return o;
    }
    mup(m) { if (m.type === 'depot') return m.lvl < 3 ? MT.depot.up[m.lvl - 1] : null; return m.lvl <= 3 ? MUP[m.lvl - 1] : null; }
    pushM(m) {
      if (m.type === 'depot' || m.push > 0 || m.cool > 0 || m.panne > 0 || this.s.status !== 'run') return false;
      m.push = PUSH; this.emit({ k: 'push', x: m.x, y: m.y }); return true;
    }
    repair(m) { if (m.panne <= 0 || this.s.scrap < 10) return false; this.pay({ f: 10 }); m.panne = 0; this.emit({ k: 'fixed', x: m.x, y: m.y }); return true; }
    has(m, k) { return m.out[k] || 0; }

    /* ----- rails ----- */
    // peut-on prolonger ce tracé jusqu'à cette case ? (rend null si oui, sinon la raison)
    stepOk(cells, i, j, self) {
      const k = key(i, j), n = cells.length, o = this.occ.get(k), st = this.street.get(k);
      if (!this.inside(i, j)) return 'Hors de la carte.';
      if (o) return 'Case occupée.';
      if (cells.some(c => c[0] === i && c[1] === j)) return 'Le rail se recoupe.';
      if (n) {
        const [a, b] = cells[n - 1]; if (Math.abs(a - i) + Math.abs(b - j) !== 1) return 'Une case à la fois.';
        const ho = j === b, pk = key(a, b), need = this.street.has(pk) || (this.rails.get(pk) || []).some(r => r.L !== self);
        if (need && n > 1) { const [c, d] = cells[n - 2]; if (i - a !== a - c || j - b !== b - d) return 'Tout droit pour traverser.'; }
        if (need && n === 1 && this.street.has(pk)) return 'Un rail ne commence pas dans la rue.';
        if (st && (st === 'x' || (st === 'h') === ho)) return 'La rue se traverse tout droit.';
        for (const r of this.rails.get(k) || []) { const D = this.dirAt(r.L, r.n); if (D !== (ho ? 'v' : 'h')) return 'Un rail occupe déjà cette case.'; }
      } else if (st) return 'Un rail ne commence pas dans la rue.';
      else if (this.rails.has(k)) return 'Un rail occupe déjà cette case.';
      return null;
    }
    dirAt(L, n) { const a = L.cells[n - 1], b = L.cells[n + 1]; if (!a || !b) return 'x'; return a[1] === b[1] ? 'h' : a[0] === b[0] ? 'v' : 'x'; }
    railCost(cells, from) { let f = 0; cells.slice(from || 0).forEach(([i, j]) => { f += this.street.has(key(i, j)) ? PASSAGE : RAIL; }); return f; }
    // plus court chemin permis depuis le bout du tracé (sert à combler les gestes rapides)
    route(cells, i, j, max, self) {
      const q = [cells], seen = new Set(); let guard = 0;
      while (q.length && guard++ < 3000) {
        const c = q.shift(), [a, b] = c[c.length - 1]; if (a === i && b === j) return c;
        if (c.length - cells.length >= (max || 60)) continue;
        const p = c[c.length - 2], dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        if (p) dirs.sort((x, y) => (y[0] === a - p[0] && y[1] === b - p[1]) - (x[0] === a - p[0] && x[1] === b - p[1]));
        for (const [x, y] of dirs) { const kk = key(a + x, b + y) + (this.street.has(key(a + x, b + y)) || this.rails.has(key(a + x, b + y)) ? x + ',' + y : ''); if (seen.has(kk) || this.stepOk(c, a + x, b + y, self)) continue; seen.add(kk); q.push([...c, [a + x, b + y]]); }
      }
      return null;
    }
    endOk(cells) { const [a, b] = cells[cells.length - 1]; const k = key(a, b); return !this.street.has(k) && !(this.rails.get(k) || []).length; }
    lay(cells, ext) {
      const h = this.h, from = ext ? ext.cells.length : 0;
      if (!this.canAct()) return { ok: false };
      if (cells.length < 2) return { ok: false, reason: 'Fais glisser pour dessiner au moins deux cases.' };
      if (cells.length > from && !this.endOk(cells)) return { ok: false, reason: 'Le rail doit finir sur une case libre.' };
      const cost = { f: this.railCost(cells, from) };
      if (!this.can(cost)) return { ok: false, reason: this.lack(cost) };
      this.pay(cost);
      const [a, b] = cells[0], [c, d] = cells[cells.length - 1], loop = cells.length >= 8 && Math.abs(a - c) + Math.abs(b - d) === 1;
      let L = ext;
      if (L) { L.cells = cells; L.loop = loop; L.paid += cost.f; if (loop) L.wg.forEach(w => { w.dir = 1; }); }
      else { L = { id: h.ids++, n: 0, cells, loop, wg: [], cut: null, paid: cost.f }; L.n = Math.max(0, ...h.lines.map(q => q.n)) + 1; h.lines.push(L); }
      this.own(); if (!L.wg.length) this.wagon(L, 1);
      this.emit({ k: 'rail', x: c * C, y: d * C }); return { ok: true, L };
    }
    // raccourcir une ligne : on ne garde que ses premières cases
    trim(L, cells) {
      if (!this.canAct()) return { ok: false }; if (cells.length < 2) { this.unlay(L); return { ok: true }; } if (!this.endOk2(L, cells)) return { ok: false, reason: 'Le rail doit finir sur une case libre.' };
      const q = this.railCost(L.cells, cells.length), n = cells.length; this.back({ f: q }, this.rend(0.5)); L.paid = Math.max(0, L.paid - q); L.cells = cells.slice(); L.loop = false; if (L.cut && L.cut.n >= n - 1) L.cut = null;
      L.wg.forEach(w => { if (w.u > n - 1) { w.u = n - 1; w.dir = -1; } }); this.own(); this.emit({ k: 'unplace', x: cells[n - 1][0] * C, y: cells[n - 1][1] * C }); return { ok: true, L };
    }
    endOk2(L, cells) { const [a, b] = cells[cells.length - 1], k = key(a, b); return !this.street.has(k) && !(this.rails.get(k) || []).some(q => q.L !== L); }
    unlay(L) { this.back({ f: L.paid }, this.rend(0.5)); for (const w of L.wg) this.dropItems(w); this.h.lines = this.h.lines.filter(q => q !== L); this.own(); }
    idle() { return this.h.parc - this.h.lines.reduce((a, L) => a + L.wg.length, 0); }
    wagon(L, d) {
      if (d > 0) { if (this.idle() <= 0) return false; const n = L.wg.length, u = L.loop ? Math.floor(L.cells.length * ((n * 0.382) % 1)) : 0; L.wg.push({ id: this.h.ids++, u, dir: 1, wait: n * 0.6, c: {}, items: [], down: 0, hold: null, gcd: 0, neuf: true }); return true; }
      if (!L.wg.length) return false; const w = L.wg.pop(); this.dropItems(w); for (const k in w.c) if (this.stock(k) != null && 'fabv'.includes(k)) this.add(k, w.c[k], true); return true;
    }
    buyWagon() { const h = this.h; if (h.parc >= PARC_MAX) return { ok: false, reason: 'Le parc est complet.' }; if (!this.can({ f: WAGON })) return { ok: false, reason: this.lack({ f: WAGON }) }; this.pay({ f: WAGON }); h.parc++; return { ok: true }; }
    dropItems(w) { const M = this.h.mach.find(m => m.type === 'manu'); for (const it of w.items) { if (M) M.items.push(it); else { this.back(it.cost, 1); this.unpend(it); } } w.items = []; }
    wpos(L, w) { const n = L.cells.length, a = Math.floor(w.u + 1e-9), k = w.u - a, A = L.cells[((a % n) + n) % n], B = L.cells[(((a + 1) % n) + n) % n] || A; return [(A[0] + (B[0] - A[0]) * k) * C, (A[1] + (B[1] - A[1]) * k) * C, (B[0] - A[0]) * w.dir, (B[1] - A[1]) * w.dir]; }
    busy(i, j) { const x = i * C, y = j * C; for (const e of this.s.enemies) if (!e.dead && !e.fly && !e.under) { const d = hyp(e.x - x, e.y - y); if (d < 40 + ENEMIES[e.type].size * 0.6 + this.speedOf(e) * 0.75) return true; } return false; }
    moveWagon(L, w, dt) {
      if (w.down > 0) { w.down -= dt; if (w.down <= 0) { w.u = 0; w.dir = 1; } return; }
      if (w.wait > 0) { w.wait -= dt; return; }
      if (w.neuf) { w.neuf = false; const S = L.stops.get(Math.round(w.u)); if (S) this.serve(L, w, S); if (w.wait > 0) return; }
      const n = L.cells.length, at = Math.round(w.u), on = Math.abs(w.u - at) < 1e-6;
      if (on && !L.loop) { if (at >= n - 1) w.dir = -1; else if (at <= 0) w.dir = 1; }
      const tgt = w.dir > 0 ? Math.floor(w.u + 1e-6) + 1 : Math.ceil(w.u - 1e-6) - 1, ti = L.loop ? ((tgt % n) + n) % n : tgt, c = L.cells[ti], k = key(c[0], c[1]);
      if (on) {
        w.hold = null;
        if (L.cut && L.cut.n === ti) { w.hold = 'coupee'; return; }
        if (this.street.has(k) && !this.h.ponts.has(k) && this.busy(c[0], c[1])) { w.hold = 'rue'; return; }
      }
      let v = VIT * dt; if (this.h.tar.has(k) && !this.h.ponts.has(k)) v *= 0.35; if (w.items.length && this.h.mach.some(m => m.type === 'manu' && m.spec === 'B')) v *= 2;
      if (v >= Math.abs(tgt - w.u) - 1e-9) { w.u = L.loop ? ti : tgt; const S = L.stops.get(ti); if (S) this.serve(L, w, S); if (!L.loop && (ti === 0 || ti === n - 1)) this.purge(L, w); } else w.u += w.dir * v;
    }
    purge(L, w) { for (const k in w.c) if (w.c[k] > 0 && !L.st.some(q => q.m && this.takes(q.m, k))) delete w.c[k]; }
    load(w) { let n = w.items.length * 4; for (const k in w.c) n += w.c[k]; return n; }
    takes(m, k) { return m.type === 'depot' ? 'fabv'.includes(k) : m.type === 'forge' ? k === 'f' || k === 'c' : m.type === 'fond' ? k === 'u' || k === 'c' : false; }
    room(m, k, L) {
      if (!this.takes(m, k)) return 0;
      if (m.type === 'depot') return Math.max(0, this.cap(k) - this.stock(k));
      if (m.off || (k === 'f' && this.s.scrap < this.h.keep && L && L.st.some(q => q.m && q.m.type === 'depot'))) return 0;
      const c = this.ms(m).in * (k === 'c' ? 0.5 : 1); return Math.max(0, c - (m.inp[k] || 0));
    }
    want(L, k, from) {   // ce que la ligne peut encore absorber de cette matière
      let q = 0, low = 1; for (const t of L.st) if (t.m && t.m !== from && !(from.type === 'depot' && t.m.type === 'depot')) { const r = this.room(t.m, k, L); if (r > 0) { q += r; if (t.m.type !== 'depot') low = Math.min(low, 1 - r / (r + (t.m.inp[k] || 0))); } }
      for (const w of L.wg) q -= w.c[k] || 0; return [q, low];
    }
    serve(L, w, S) {
      let did = false; const h = this.h;
      for (const t of S) {
        if (t.si != null) { const mine = w.items.filter(it => it.si === t.si); if (mine.length) { w.items = w.items.filter(it => it.si !== t.si); mine.forEach(it => this.deliver(it)); did = true; } continue; }
        const m = t.m; if (m.panne > 0) continue;
        for (const k in w.c) if (w.c[k] > 0) { const q = Math.min(w.c[k], this.room(m, k, L)); if (q > 0.01) { w.c[k] -= q; if (m.type === 'depot') this.add(k, q); else m.inp[k] = (m.inp[k] || 0) + q; did = true; } }
        if (m.type === 'depot') { const go = w.items.filter(it => !L.st.some(q => q.si === it.si)); if (go.length) { w.items = w.items.filter(it => !go.includes(it)); m.items.push(...go); did = true; } }
      }
      for (const t of S) {
        const m = t.m; if (!m || m.panne > 0) continue;
        if (m.items.length) for (const it of m.items.slice()) { if (this.load(w) + 4 > this.wcap()) break; if (L.st.some(q => q.si === it.si) || (m.type !== 'depot' && L.st.some(q => q.m && q.m.type === 'depot'))) { m.items.splice(m.items.indexOf(it), 1); w.items.push(it); did = true; } }
        const off = m.type === 'depot' ? { f: Math.max(0, this.s.scrap - h.keep) } : m.out, c = [];
        for (const k in off) if (off[k] >= 0.5) { const [q, low] = this.want(L, k, m); if (q >= 0.5) c.push([low, k, Math.min(off[k], q)]); }
        c.sort((a, b) => a[0] - b[0]);
        c.forEach(([, k, q], n) => { const left = this.wcap() - this.load(w), z = Math.min(q, left, n < c.length - 1 ? this.wcap() * 0.7 : this.wcap()); if (z < 0.5) return; w.c[k] = (w.c[k] || 0) + z; if (m.type === 'depot') this.s.scrap -= z; else m.out[k] -= z; did = true; });
      }
      if (did) w.wait = 0.4;
    }

    /* ----- pièces et munitions ----- */
    linked(si) {   // une Manufacture peut-elle livrer cette tourelle ?
      const h = this.h, M = h.mach.filter(m => m.type === 'manu'); if (!M.length) return null;
      const T = h.lines.filter(L => L.st.some(q => q.si === si)); if (!T.length) return null;
      for (const m of M) { const ml = h.lines.filter(L => L.st.some(q => q.m === m)); if (ml.some(L => T.includes(L))) return m; if (ml.some(L => L.st.some(q => q.m && q.m.type === 'depot')) && T.some(L => L.st.some(q => q.m && q.m.type === 'depot'))) return m; }
      return null;
    }
    linkWhy(si) { const h = this.h; if (!h.mach.some(m => m.type === 'manu')) return 'Construis une Manufacture : elle fabrique la pièce.'; if (!h.lines.some(L => L.st.some(q => q.si === si))) return 'Aucun rail ne touche cette tourelle.'; return this.linked(si) ? null : 'La Manufacture n’est pas reliée à cette tourelle.'; }
    unpend(it) { const tw = this.s.towers[it.si]; if (tw && tw.id === it.tid) { if (it.kind === 'piece') tw.pend = null; else tw.munP = 0; } }
    deliver(it) {
      const tw = this.s.towers[it.si]; if (!tw || tw.id !== it.tid) { this.back(it.cost, 0.6); return; }
      if (it.kind === 'mun') { tw.mun = 30; tw.munP = 0; this.emit({ k: 'mun', x: tw.x, y: tw.y }); return; }
      tw.pend = null; this.raise(it.si, it.spec); this.h.jobsDone++;
    }
    raise(si, spec) { const k = this.s.scrap; this.s.scrap = 1e9; const r = super.upgrade(si, spec); this.s.scrap = k; return r; }

    /* ----- défense : construire, faire évoluer ----- */
    build(si, type) {
      const c = towerCost(type, 1); if (!this.can(c)) return { ok: false, reason: this.lack(c) };
      const r = super.build(si, type); if (r.ok) { this.h.spent.f += c.f; const tw = this.s.towers[si]; tw.paid = Object.assign({}, c); if (type === 'alambic' && this.doc.alambic === 'A') tw.mode = 'strong'; this.syn(); } return r;
    }
    sell(si) {
      const tw = this.s.towers[si]; if (!tw || !this.canAct()) return { ok: false }; const k = this.s.scrap; const r = super.sell(si); this.s.scrap = k; this.back(tw.paid, this.rend(0.6));
      this.h.orders = this.h.orders.filter(o => o.si !== si); this.syn(); return r;
    }
    lack(cost) { const m = []; for (const k in cost) if (this.stock(k) < cost[k]) m.push(Math.ceil(cost[k] - this.stock(k)) + ' ' + MAT[k]); return 'Il manque ' + m.join(', ') + '.'; }
    // tout ce qui passe par le carnet : exécuté tout de suite si c'est possible, sinon dès que le Dépôt le permet
    order(o) {
      const h = this.h, s = this.s; if (!this.canAct()) return { ok: false };
      if (o.kind === 'up') {
        const tw = s.towers[o.si]; if (!tw || tw.pend || tw.lvl >= 6) return { ok: false }; if (h.orders.some(q => q.kind === 'up' && q.si === o.si)) return { ok: false, reason: 'Déjà dans le carnet.' };
        o.lvl = tw.lvl + 1; if (o.lvl === 4 && !o.spec) return { ok: false, reason: 'Choisis une voie.' }; if (o.lvl > 4) o.spec = tw.spec;
        o.cost = towerCost(tw.type, o.lvl, o.spec); o.tid = tw.id; o.label = TOWERS[tw.type].name + ' rang ' + o.lvl; o.piece = o.lvl >= 4;
      } else if (o.kind === 'mun') {
        const tw = s.towers[o.si]; if (!tw || tw.munP || h.orders.some(q => q.kind === 'mun' && q.si === o.si)) return { ok: false }; o.cost = { b: 8, v: 1 }; o.tid = tw.id; o.label = 'Munitions pour ' + TOWERS[tw.type].name; o.piece = true;
      } else if (o.kind === 'hup') {
        const m = o.m; if (h.orders.some(q => q.kind === 'hup' && q.m === m)) return { ok: false, reason: 'Déjà dans le carnet.' }; o.cost = this.mup(m); if (!o.cost || (m.lvl === 3 && m.type !== 'depot' && !o.spec)) return { ok: false }; o.label = MT[m.type].name + (m.lvl === 3 && m.type !== 'depot' ? ' : ' + MT[m.type].spec[o.spec].name : ' niveau ' + (m.lvl + 1));
      } else if (o.kind === 'pont') { if (h.ponts.has(o.key) || h.orders.some(q => q.key === o.key)) return { ok: false }; o.cost = PONT; o.label = 'Pont sur la rue'; }
      o.id = h.ids++; h.orders.push(o); this.runOrders(); return { ok: true, queued: h.orders.includes(o) };
    }
    valid(o) { if (o.kind === 'up' || o.kind === 'mun') { const tw = this.s.towers[o.si]; return !!tw && tw.id === o.tid; } if (o.kind === 'hup') return this.h.mach.includes(o.m); return true; }
    runOrders() {
      const h = this.h, left = {}; for (const k of 'fabv') left[k] = this.stock(k);
      for (const o of h.orders.slice()) {
        if (!this.valid(o)) { h.orders.splice(h.orders.indexOf(o), 1); continue; }
        o.why = o.piece ? this.linkWhy(o.si) : null; if (o.why) continue;
        let ok = true; for (const k in o.cost) if (left[k] < o.cost[k]) ok = false;
        for (const k in o.cost) left[k] -= Math.min(left[k], o.cost[k]);
        if (!ok) continue;
        this.pay(o.cost); h.orders.splice(h.orders.indexOf(o), 1);
        if (o.kind === 'up') { const tw = this.s.towers[o.si]; for (const k in o.cost) tw.paid[k] = (tw.paid[k] || 0) + o.cost[k]; if (o.piece) { tw.pend = { lvl: o.lvl, spec: o.spec }; this.job(o, 'piece'); } else this.raise(o.si, o.spec); }
        else if (o.kind === 'mun') { this.s.towers[o.si].munP = 1; this.job(o, 'mun'); }
        else if (o.kind === 'hup') { const m = o.m; if (m.lvl === 3 && m.type !== 'depot') { m.spec = o.spec; if (m.type === 'ext' && o.spec === 'A' && m.dep) { m.dep.left *= 1.6; m.dep.max *= 1.6; } } m.lvl++; for (const k in o.cost) m.paid[k] = (m.paid[k] || 0) + o.cost[k]; this.emit({ k: 'hup', x: m.x, y: m.y }); }
        else if (o.kind === 'pont') { h.ponts.add(o.key); this.emit({ k: 'hup', x: o.x, y: o.y }); }
      }
    }
    job(o, kind) { const m = this.linked(o.si), T = kind === 'mun' ? JOB.mun : JOB[o.lvl]; m.jobs.push({ kind, si: o.si, tid: o.tid, spec: o.spec, lvl: o.lvl, t: T, T, cost: o.cost, label: o.label }); }

    /* ----- heure prévue de chaque commande ----- */
    rate(k) { const n = Math.max(1, this.buckets.length); let q = 0; for (const b of this.buckets) q += b[k]; return q / n; }
    etas() {
      const need = { f: 0, a: 0, b: 0, v: 0 }, out = [];
      for (const o of this.h.orders) { let t = 0; if (!o.why) for (const k in o.cost) { need[k] += o.cost[k]; const lack = need[k] - this.stock(k); if (lack > 0) { const r = this.rate(k); t = Math.max(t, r > 0.03 ? lack / r : Infinity); } } else t = Infinity; if (o.piece && t < Infinity) t += (o.kind === 'mun' ? JOB.mun : JOB[o.lvl]) + 8; out.push({ o, t }); }
      return out;
    }
    timeline() {   // tout ce qui a une heure, sur une même ligne de temps
      const s = this.s, h = this.h, L = [];
      if (s.status === 'run') {
        let t = s.next != null ? s.next : s.queue.length ? s.queue[s.queue.length - 1].t - s.t + this.K.gap : null;
        for (let w = s.wave + 1; t != null && w <= s.n && t < 95; w++) { L.push({ t, k: 'vague', w }); const W = this.waveDef(w); let e = 0; for (const g of W.g) e = Math.max(e, g.d + (g.n - 1) * g.iv); t += e + this.K.gap; }
      }
      this.etas().forEach(({ o, t }) => { if (t < 95) L.push({ t, k: 'ordre', o }); });
      for (const m of h.mach) { if (m.type === 'manu') { let t = 0; m.jobs.forEach(j => { t += j.t / this.ms(m).sp; L.push({ t: t + 6, k: 'piece', label: j.label }); }); } if (m.type === 'ext' && m.dep.left > 0 && m.state === 'marche') { const t = m.dep.left / this.ms(m).rate; if (t < 95) L.push({ t, k: 'epuise', label: 'Gisement de ' + MAT[m.dep.k] + ' épuisé' }); } }
      return L;
    }

    /* ----- épaves ----- */
    kill(e, src) {
      if (e.dead) return; const k = this.s.scrap; super.kill(e, src); this.s.scrap = k;
      const D = ENEMIES[e.type], b = D.bounty * (D.act >= 2 && !D.boss ? 1.2 : 1) * (e.h || 1) * (1 + 0.04 * (this.s.wave - 1)) * this.K.share, v = { f: b };
      if (e.type === 'golem') { v.f = b * 0.4; v.c = b * 0.8; } if (e.type === 'scaph' || e.type === 'cuirassier') { v.f = b * 0.6; v.u = b * 0.5; } if (e.risen) v.f = 1; if (D.boss) { v.a = b * 0.25; v.f = b * 0.75; }
      this.wreck(e.x, e.y, v, this.K.wreck * (D.boss ? 2.4 : 1), D.boss);
    }
    wreck(x, y, v, t, big) {
      const h = this.h, o = big ? null : h.wrecks.find(w => !w.big && hyp(w.x - x, w.y - y) < 24 && w.t > this.K.wreck * 0.6);
      if (o) { for (const k in v) o.v[k] = (o.v[k] || 0) + v[k]; return; }
      h.wrecks.push({ x, y, v: Object.assign({}, v), t, T: t, big: !!big, ref: 0 });
    }
    wsum(w) { let q = 0; for (const k in w.v) q += w.v[k]; return q; }

    /* ----- appels de vague : la prime d'avance reste, l'argent automatique disparaît ----- */
    start() { const s = this.s; if (s.status !== 'prep') return; s.status = 'run'; s.next = this.K.first; this.emit({ k: 'start' }); }
    earlyBonus() { const s = this.s; if (s.status !== 'run' || s.next == null || s.wave === 0) return 0; return Math.round(s.next * (0.8 + 0.05 * s.wave)); }
    callWave() {
      const s = this.s; if (s.status !== 'run' || !this.canCall()) return false; const b = this.earlyBonus(), k = s.scrap; const r = super.callWave(); s.scrap = k; if (b > 0) { this.add('f', b, true); const D = this.depot(); super.emit({ k: 'prime', x: D.x, y: D.y, b }); }
      this.h.log.push({ w: s.wave, t: Math.round(s.t), f: Math.round(s.scrap), a: Math.round(this.h.a), b: Math.round(this.h.b), v: this.h.v, l: s.lives, d: this.force(), m: this.h.mach.length, g: this.h.parc }); return r;
    }
    force() { return this.s.towers.reduce((a, t) => a + (t ? t.lvl : 0), 0); }

    /* ----- crochets sur les évènements du moteur du 2 ----- */
    hpMul(w) { return super.hpMul(w) * (this.K.hp || 1) * (this.hpK || 1); }
    bossMul(w) { return super.bossMul(w) * (this.K.hp || 1) * (this.hpK || 1); }
    emit(e) { if (this.h) this.hook(e); super.emit(e); }
    twById(id) { return this.s.towers.find(t => t && t.id === id); }
    hook(e) {
      const s = this.s, h = this.h, D = this.doc;
      if (e.k === 'fire' && e.type === 'gun' && D.gun === 'S') {
        const tw = this.twById(e.id), st = this.stats(tw), L = []; for (const q of s.enemies) if (this.targetable(q, st)) { const d = hyp(q.x - tw.x, q.y - tw.y); if (d <= st.range) L.push([d, q]); }
        L.sort((a, b) => a[0] - b[0]); L.slice(0, 2).forEach(([, q]) => this.hurt(q, st.dmg * 0.5, 'B', tw, { pen: st.pen || 0 }));
      } else if (e.k === 'fire' && e.type === 'mortar') {
        const tw = this.twById(e.id), p = s.proj[s.proj.length - 1]; if (!p || p.k !== 'shell') return;
        if (D.mortar === 'A') { p.dur *= 0.5; const q = s.enemies.find(z => z.id === p.tid); if (q) [p.x1, p.y1] = this.lead(q, p.dur); }
        if (D.mortar === 'S' && tw.aimPt) { tw.salve = Math.min(10, (tw.salve || 0) + 1); p.dmg *= 1 + 0.1 * tw.salve; p.x1 = tw.aimPt.x; p.y1 = tw.aimPt.y; }
      } else if (e.k === 'pulse' && D.cryo === 'S') { const n = V.nearest(this.paths[0], e.x, e.y), q = V.at(this.paths[0], n.s); s.smokes.push({ x: q.x, y: q.y, r: 54, t: 3.2, ice: true }); }
      else if (e.k === 'chain') { const tw = this.twById(e.id); if (tw) tw.chg = 0; }
      else if (e.k === 'emerge') { let b = null, bd = 170; for (const L of h.lines) L.cells.forEach(([i, j], n) => { const d = hyp(i * C - e.x, j * C - e.y); if (d < bd && n > 0 && n < L.cells.length - 1) { bd = d; b = [L, n]; } }); if (b) { b[0].cut = { n: b[1], t: 14 * this.K.panne }; const c = b[0].cells[b[1]]; super.emit({ k: 'coupe', x: c[0] * C, y: c[1] * C }); } }
      else if (e.k === 'stomp' && !e.small) { for (const m of h.mach) if (m.type !== 'depot' && hyp(m.x - e.x, m.y - e.y) < e.r + 30) m.panne = Math.max(m.panne, 4 * this.K.panne); }
      else if (e.k === 'leak') h.log.push({ x: e.type, n: e.n, w: s.wave, t: Math.round(s.t) });
    }
    hurt(e, a, type, src, o) { if (src && src.mun > 0) { a *= 1.5; o = Object.assign({}, o, { pen: Math.max((o && o.pen) || 0, 0.4) }); } return super.hurt(e, a, type, src, o); }
    pick(tw, st, mode, ex) {
      if (tw.type === 'mortar' && tw.aimPt && this.doc.mortar === 'S') { let b = null, bd = 85; for (const e of this.s.enemies) if (this.targetable(e, st)) { const d = hyp(e.x - tw.aimPt.x, e.y - tw.aimPt.y); if (d < bd) { bd = d; b = e; } } return b; }
      return super.pick(tw, st, mode, ex);
    }
    setAim(si, x, y) { const tw = this.s.towers[si], n = V.nearest(this.paths[0], x, y); if (n.d > 40) return { ok: false, reason: 'Le point doit être sur la rue.' }; const q = V.at(this.paths[0], n.s), st = this.stats(tw), d = hyp(q.x - tw.x, q.y - tw.y); if (d > st.range || d < (st.minRange || 0)) return { ok: false, reason: 'Hors de portée du mortier.' }; tw.aimPt = { x: q.x, y: q.y }; tw.salve = 0; return { ok: true }; }
    blastable(si) { const tw = this.s.towers[si], r = this.stats(tw).range * 1.6; return this.h.dep.filter(d => !d.hid && !d.blast && d.left <= 0 && hyp(d.x - tw.x, d.y - tw.y) <= r); }
    blast(si) { const d = this.blastable(si)[0]; if (!d) return { ok: false, reason: 'Aucun gisement épuisé à portée.' }; d.blast = true; d.left = d.max * 0.5; this.s.towers[si].off = 10; this.emit({ k: 'boom', x: d.x, y: d.y, r: 60, big: 4 }); return { ok: true }; }

    /* ----- doctrines : chiffres ----- */
    stats(tw) {
      const b = super.stats(tw); if (!this.doc) return b; let m = this.docCache.get(b); if (m) return m;
      m = Object.assign({}, b); if (b.puddle) m.puddle = Object.assign({}, b.puddle); if (b.cloud) m.cloud = Object.assign({}, b.cloud);
      const Z = [m.puddle, m.cloud].filter(Boolean);
      switch (tw.type + this.doc[tw.type]) {
        case 'mortarA': m.minRange = 0; m.dmg *= 1.12; break;
        case 'phareA': m.ignite = Math.max(8, m.ignite || 0); m.dmg *= 1.25; if (m.ramp) m.ramp *= 1.25; break;
        case 'phareS': m.signal = true; m.mark = true; break;
        case 'caserneA': m.rallyRt = Math.min(5, (m.rt || 2) + 1); m.dmg *= 1.35; m.respawn *= 0.75; break;
        case 'caserneS': m.hp *= 1.6; m.blocks += 1; break;
        case 'alambicA': Z.forEach(z => { z.cor += 14; z.dps *= 1.35; z.r *= 0.85; }); break;
        case 'alambicS': Z.forEach(z => { z.r *= 1.35; z.t += 2; }); break;
      }
      this.docCache.set(b, m); return m;
    }
    lightPass(dt) {
      super.lightPass(dt); const s = this.s, D = this.doc;
      if (D.gun === 'A') {
        this.gT = (this.gT || 0) - dt; if (this.gT <= 0) { this.gT = 0.2; const n = new Map(); for (const tw of s.towers) if (tw && tw.type === 'gun') { const e = this.pick(tw, this.stats(tw), tw.mode || 'first'); tw._tg = e ? e.id : 0; if (e) n.set(e.id, (n.get(e.id) || 0) + 1); } for (const tw of s.towers) if (tw && tw.type === 'gun') tw._x = tw._tg ? Math.min(4, n.get(tw._tg) - 1) * 0.12 : 0; }
        for (const tw of s.towers) if (tw && tw.type === 'gun' && tw._x) tw.buffR += tw._x;
      }
      if (D.tesla === 'A') for (const tw of s.towers) if (tw && tw.type === 'tesla' && tw.off <= 0 && tw.web <= 0) { if (tw.cd <= 0) tw.chg = Math.min(6, (tw.chg || 0) + dt); if (tw.chg > 0.3) tw.buffD += Math.round(tw.chg * 3) / 10; }
    }
    syn() {   // qui aide qui (recalculé quatre fois par seconde)
      const s = this.s, h = this.h, D = this.doc;
      for (const m of h.mach) { m.elec = 1; m.froid = false; }
      h.fences = [];
      s.towers.forEach(tw => {
        if (!tw) return; const st = this.stats(tw), on = tw.off <= 0 && tw.web <= 0;
        if (tw.type === 'tesla' && D.tesla === 'I' && on) for (const m of h.mach) if (hyp(m.x - tw.x, m.y - tw.y) <= st.range + 50) m.elec = 1.3;
        if (tw.type === 'cryo' && D.cryo === 'I' && on) for (const m of h.mach) if (hyp(m.x - tw.x, m.y - tw.y) <= st.range + 50) m.froid = true;
        if (tw.type === 'phare' && D.phare === 'I') for (const d of h.dep) if (d.hid && hyp(d.x - tw.x, d.y - tw.y) <= st.light * 1.5 && !this.blockBusy(d)) { d.hid = false; this.own(); super.emit({ k: 'trouve', x: d.x, y: d.y, d }); }
      });
      if (D.tesla === 'S') { const T = s.towers.filter(t => t && t.type === 'tesla' && t.off <= 0 && t.web <= 0); for (let a = 0; a < T.length; a++) for (let b = a + 1; b < T.length; b++) if (hyp(T[a].x - T[b].x, T[a].y - T[b].y) <= 320) h.fences.push([T[a], T[b]]); }
    }
    statsAt(type, si) { return this.stats({ type, lvl: 1, spec: null, socle: si }); }
    // retourne une ligne pour pouvoir la prolonger depuis son premier bout
    flip(L) { const n = L.cells.length; L.cells.reverse(); if (L.cut) L.cut.n = n - 1 - L.cut.n; L.wg.forEach(w => { w.u = n - 1 - w.u; w.dir = -w.dir; }); this.own(); }
    blockBusy(d) { for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const k = key(d.i + a, d.j + b); if (this.occ.has(k) || this.rails.has(k)) return true; } return false; }

    /* ----- un pas ----- */
    step(dt) {
      const s = this.s; if (s.status !== 'run') return;
      const sp = s.spawning; super.step(dt); if (sp && !s.spawning && s.next != null) s.next = this.K.gap;
      if (s.status === 'run') this.hstep(dt);
    }
    hstep(dt) {
      const s = this.s, h = this.h, D = this.doc;
      this.bT += dt; if (this.bT >= 1) { this.bT -= 1; this.buckets.push(this.inflow); if (this.buckets.length > 20) this.buckets.shift(); this.inflow = { f: 0, a: 0, b: 0, v: 0 }; h.defense += this.force(); h.defN++; }
      h.tick += dt; if (h.tick >= 0.25) { h.tick = 0; this.syn(); this.runOrders(); }
      // épaves : rongées par les rats, relevées par la Brume
      for (const e of s.enemies) if (!e.dead && !e.fly && !e.under && (e.type === 'rat' || e.type === 'egoutier') && !e.fed && !e.risen) for (const w of h.wrecks) if (hyp(w.x - e.x, w.y - e.y) < 15) { const all = e.type === 'egoutier'; if (!all) e.fed = 1; const q = this.wsum(w), z = all ? q : Math.min(q, 5); for (const k in w.v) w.v[k] *= 1 - z / Math.max(q, 0.01); h.lost += z; if (all) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.1); break; }
      for (const w of h.wrecks) {
        w.t -= dt;
        if (D.alambic === 'I' && !w.ref && (s.puddles.some(p => hyp(p.x - w.x, p.y - w.y) < p.r + 8) || s.clouds.some(p => hyp(p.x - w.x, p.y - w.y) < p.r + 8))) { w.ref = 1; for (const k in w.v) w.v[k] *= 1.6; }
        if (w.t <= 0) { const q = this.wsum(w); h.lost += q; if (q >= 4 && !w.big) { const n = V.nearest(this.paths[0], w.x, w.y), z = Math.min(3, 1 + Math.floor(q / 14)); for (let a = 0; a < z; a++) { const r = this.spawn('rat', 0, 1, { s: Math.max(0, n.s - a * 14), p: 0, w: Math.max(1, s.wave) }); r.risen = 1; } h.revive += z; super.emit({ k: 'releve', x: w.x, y: w.y }); } }
      }
      h.wrecks = h.wrecks.filter(w => w.t > 0 && this.wsum(w) > 0.4);
      for (const m of h.mach) this.mstep(m, dt);
      // rails coupés, passages englués
      for (const L of h.lines) { if (L.cut) { L.cut.t -= dt; if (L.cut.t <= 0) L.cut = null; } for (const w of L.wg) this.moveWagon(L, w, dt); }
      for (const [k, t] of h.tar) if (t - dt <= 0) h.tar.delete(k); else h.tar.set(k, t - dt);
      for (const e of s.enemies) {
        if (e.dead || e.under) continue; const E = ENEMIES[e.type];
        if (e.type === 'goudron') { const k = key(Math.round(e.x / C), Math.round(e.y / C)); if (this.rails.has(k)) h.tar.set(k, 9 * this.K.panne); }
        if (E.sabotage || E.web) { e.hcd = (e.hcd == null ? 2.5 : e.hcd) - dt; if (e.hcd <= 0) { let b = null, bd = 150; for (const m of h.mach) if (m.type !== 'depot' && m.panne <= 0) { const d = hyp(m.x - e.x, m.y - e.y); if (d < bd) { bd = d; b = m; } } if (b) { b.panne = (E.sabotage ? 14 : 7) * this.K.panne; e.hcd = 9; super.emit({ k: 'panne', x: b.x, y: b.y, fx: e.x, fy: e.y, m: b }); } else e.hcd = 0.6; } }
      }
      // un wagon surpris dans la rue est renversé
      for (const L of h.lines) for (const w of L.wg) if (w.down <= 0) { const [x, y] = this.wpos(L, w), k = key(Math.round(x / C), Math.round(y / C)); if (this.street.has(k) && !h.ponts.has(k)) for (const e of s.enemies) if (!e.dead && !e.fly && !e.under && hyp(e.x - x, e.y - y) < 14 + ENEMIES[e.type].size * 0.4) { this.dropItems(w); const v = {}; for (const q in w.c) if (w.c[q] > 0) v[q] = w.c[q]; w.c = {}; if (Object.keys(v).length) this.wreck(x, y, v, this.K.wreck); w.down = 10 * this.K.panne; super.emit({ k: 'renverse', x, y }); break; } }
      this.docStep(dt);
    }
    mstep(m, dt) {
      const s = this.s, h = this.h, S = this.ms(m); if (m.type === 'depot') return; m.tot += dt;
      if (m.panne > 0) { m.panne -= dt; m.state = 'panne'; return; }
      if (m.off) { m.state = 'arret'; return; }
      if (m.push > 0) { m.push -= dt; if (m.push <= 0) m.cool = (m.type === 'forge' || m.type === 'fond') && m.spec === 'A' ? 0 : COOL * (m.froid ? 0.5 : 1); }
      else if (m.cool > 0) { m.cool -= dt; m.state = 'repos'; return; }
      const sp = (m.push > 0 ? 2 : 1) * (m.elec || 1); let run = false;
      switch (m.type) {
        case 'ext': { const d = m.dep, o = m.out[d.k] || 0; if (d.left <= 0) m.state = 'epuise'; else if (o >= S.cap) m.state = 'plein'; else { const q = Math.min(S.rate * sp * dt, d.left); d.left -= q; m.out[d.k] = o + q; m.made += q; run = true; } break; }
        case 'forge': case 'fond': {
          const a = m.type === 'forge' ? 'f' : 'u', z = m.type === 'forge' ? 'a' : 'b', q = S.rate * sp * dt, o = m.out[z] || 0;
          if (o >= S.cap) m.state = 'plein'; else if ((m.inp[a] || 0) < 2 * q) m.state = 'manque ' + MAT[a]; else if ((m.inp.c || 0) < q) m.state = 'manque charbon'; else { m.inp[a] -= 2 * q; m.inp.c -= q; m.out[z] = o + q; m.made += q; h.made[z] += q; run = true; } break;
        }
        case 'glan': {
          let o = 0; for (const k in m.out) o += m.out[k]; if (o >= S.cap) { m.state = 'plein'; break; }
          if (!m.w || m.w.t <= 0 || this.wsum(m.w) < 0.4 || !h.wrecks.includes(m.w)) { m.w = null; let b = null, bv = Infinity; for (const w of h.wrecks) if (hyp(w.x - m.x, w.y - m.y) <= S.r && !h.mach.some(q => q !== m && q.w === w && !w.big)) { const v = w.t - this.wsum(w) * 0.4; if (v < bv) { bv = v; b = w; } } m.w = b; m.prog = 0; }
          if (!m.w) { m.state = 'attend'; break; }
          run = true; m.prog += dt * sp; if (m.prog >= S.t) { m.prog = 0; const q = this.wsum(m.w), z = Math.min(1, 30 / q); for (const k in m.w.v) { const g = m.w.v[k] * z; m.out[k] = (m.out[k] || 0) + g; m.w.v[k] -= g; h.got += g; m.made += g; } if (z >= 1) { h.wrecks.splice(h.wrecks.indexOf(m.w), 1); m.w = null; } }
          break;
        }
        case 'capt': { const o = m.out.v || 0; if (o >= S.cap) { m.state = 'plein'; break; } let n = 0; for (const e of s.enemies) if (!e.dead && !e.under && hyp(e.x - m.x, e.y - m.y) <= S.r) n += e.type === 'rat' ? 0.35 : ENEMIES[e.type].boss ? 6 : 1; if (!n) { m.state = 'attend'; break; } run = true; m.prog += n * S.k * sp * dt / 30; while (m.prog >= 1) { m.prog -= 1; m.out.v = (m.out.v || 0) + 1; m.made++; h.made.v++; } break; }
        case 'manu': { if (!m.jobs.length) { m.state = 'attend'; break; } run = true; const n = m.spec === 'A' ? 2 : 1; m.jobs.slice(0, n).forEach(j => { j.t -= S.sp * sp * dt; }); for (const j of m.jobs.filter(q => q.t <= 0)) { m.jobs.splice(m.jobs.indexOf(j), 1); m.items.push(j); m.made++; super.emit({ k: 'fini', x: m.x, y: m.y, label: j.label }); } break; }
      }
      if (run) { m.state = 'marche'; m.act += dt; }
    }
    docStep(dt) {
      const s = this.s, h = this.h, D = this.doc;
      for (const [a, b] of h.fences) { const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy; for (const e of s.enemies) { if (e.dead || e.under) continue; const u = Math.max(0, Math.min(1, ((e.x - a.x) * dx + (e.y - a.y) * dy) / l2)); if (hyp(e.x - a.x - u * dx, e.y - a.y - u * dy) < 20) { this.hurt(e, (this.stats(a).dmg + this.stats(b).dmg) * 1.4 * dt, 'E', a, { arc: true }); if (!e.dead) this.slowE(e, 0.3, 0.3); } } }
      for (const tw of s.towers) {
        if (!tw) continue; if (tw.mun > 0) tw.mun -= dt; if (tw.off > 0 || tw.web > 0) continue;
        if (tw.type === 'cryo' && D.cryo === 'A') { tw.lf = (tw.lf || 0) + dt; if (tw.lf >= 4) { const st = this.stats(tw), e = this.pick(tw, st, 'strong'); if (e) { tw.lf = 0; this.hurt(e, st.dmg * 5, 'T', tw); if (!e.dead) { this.freezeE(e, 1.3, st); this.slowE(e, 0.5, 2.5); } super.emit({ k: 'lance', x: tw.x, y: tw.y, tx: e.x, ty: e.y }); } } }
        if (tw.type === 'caserne' && D.caserne === 'I' && tw.units && tw.units.some(u => u.alive)) { tw.cv = (tw.cv || 0) + dt; if (tw.cv >= 1.7) { const w = h.wrecks.find(q => hyp(q.x - tw.rally.x, q.y - tw.rally.y) < 110); if (w) { tw.cv = 0; const q = this.wsum(w), z = Math.min(1, 24 / q); let f = 0; for (const k in w.v) { f += w.v[k] * z; w.v[k] *= 1 - z; } this.add('f', f * 0.8); h.got += f; super.emit({ k: 'corvee', x: w.x, y: w.y, q: Math.round(f * 0.8) }); } } }
      }
      if (D.gun === 'I') for (const L of h.lines) { const t = L.st.find(q => q.si != null && s.towers[q.si] && s.towers[q.si].type === 'gun'); if (!t) continue; const tw = s.towers[t.si], st = this.stats(tw); for (const w of L.wg) { w.gcd -= dt; if (w.down > 0 || w.gcd > 0) continue; const [x, y] = this.wpos(L, w); let b = null, bd = 135; for (const e of s.enemies) if (this.targetable(e, st)) { const d = hyp(e.x - x, e.y - y); if (d < bd) { bd = d; b = e; } } if (b) { w.gcd = Math.max(0.25, st.cd * 1.5); this.hurt(b, st.dmg * 1.1, 'B', tw, { pen: st.pen || 0 }); super.emit({ k: 'tir', x, y, tx: b.x, ty: b.y - (b.fly ? 34 : 10) }); } } }
    }

    /* ----- pouvoirs : payés en fioles, avec une courte recharge ----- */
    powerCd() { return 12; }
    canPower(k) { return super.canPower(k) && this.h.v >= 1; }
    pw(r) { if (r.ok) this.h.v -= 1; return r; }
    barrage(x, y) { return this.pw(super.barrage(x, y)); }
    barricade(x, y) { return this.pw(super.barricade(x, y)); }
    surtension(si) { return this.pw(super.surtension(si)); }

    /* ----- bilan ----- */
    rendement() { let a = 0, t = 0; for (const m of this.h.mach) if (['ext', 'forge', 'fond'].includes(m.type)) { a += m.act; t += m.tot; } return t ? a / t : 0; }
    sceau() { const r = this.rendement(); return r >= 0.8 ? 'or' : r >= 0.65 ? 'argent' : r >= 0.5 ? 'bronze' : null; }
    report() {
      const s = this.s, h = this.h, r = Math.round;
      const T = s.towers.map((t, i) => t ? `${i}:${t.type}${t.lvl}${t.spec || ''} d${r(t.dmg)} k${t.kills}` : null).filter(Boolean).join(' | ');
      const M = h.mach.map(m => `${m.type}${m.lvl}${m.spec || ''}@${m.i},${m.j} ${m.tot ? r(100 * m.act / m.tot) : 0}% p${r(m.made)}`).join(' | ');
      const L = h.lines.map(l => `L${l.n}:${l.cells.length}c w${l.wg.length}${l.loop ? ' boucle' : ''} ${l.st.map(q => q.m ? q.m.type : 's' + q.si).join('-')}`).join(' | ');
      const W = h.log.map(q => q.x ? `fuite ${q.x}-${q.n}@v${q.w}` : `v${q.w} ${q.t}s f${q.f} a${q.a} b${q.b} v${q.v} vie${q.l} rangs${q.d} mach${q.m} parc${q.g}`).join('\n');
      return `VEILLEURS III, vitrine\n${s.status} ${s.diff} vague ${s.wave}/${s.n} lumieres ${s.lives} duree ${r(s.t)}s\ndoctrines ${Object.entries(this.doc).filter(([k]) => NUIT.towers.includes(k)).map(([k, v]) => k + v).join(' ')}\nepaves prises ${r(h.got)} perdues ${r(h.lost)} relevees ${h.revive} · acier ${r(h.made.a)} bronze ${r(h.made.b)} fioles ${h.made.v} · pieces ${h.jobsDone} · rendement ${r(100 * this.rendement())}%\ndepense ${JSON.stringify(h.spent)}\ntourelles ${T}\nmachines ${M}\nlignes ${L}\n${W}`;
    }
  }

  return { World3, NUIT, VAGUES, SOC, DEPOTS, RUINES, MT, MUP, DOC, DOCN, DIFF3, MAT, C, GW, GH, RAIL, PASSAGE, PONT, WAGON, PARC_MAX, PUSH, COOL, JOB, key, mid, towerCost };
})();
if (typeof module !== 'undefined') module.exports = V3;
