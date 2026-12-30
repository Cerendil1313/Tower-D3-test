/* ==========================================================================
   VEILLEURS III · l'interface
   Les règles sont dans recolte.js, l'image dans scene.js. Ici : gestes, pupitre,
   écrans, touches, guide, arsenal, bestiaire, réglages.
   ========================================================================== */
(function () {
  'use strict';
  const V = VEIL, R = R3, { MT, MAT, DOC, DOCN, C, GW, GH } = V3, TW = V.TOWERS, EN = V.ENEMIES, FAM = V3.NUIT.towers, SOC = V3.NUIT.soclesFix;
  const $ = s => document.querySelector(s), r0 = Math.round, hyp = Math.hypot, key = V3.key, B = document.body;
  const esc = s => String(s).replace(/[&<>"]/g, h => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[h]));
  const n1 = x => (Math.round(x * 10) / 10).toString().replace('.', ','), low = s => s.charAt(0).toLowerCase() + s.slice(1), cap1 = s => s.charAt(0).toUpperCase() + s.slice(1), ROM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
  const TOOLS = ['ext', 'glan', 'forge', 'fond', 'manu', 'capt'], TYPES = { B: 'balistiques', E: 'électriques', T: 'thermiques', C: 'chimiques' };
  const BETES = [...new Set(V3.VAGUES.flat().map(g => g[0]))]; BETES.splice(BETES.indexOf('golem') + 1, 0, 'escarbille');
  // conseils réécrits pour une nuit où seules quatre familles sont en ville
  Object.entries({ vespere: 'Volante : ni le mortier ni la Tesla ne l’atteignent.', spectre: 'Balles et obus la traversent. Lumière et feu : +50 %. Électricité : −30 %.', cuirassier: '−75 % contre les balles et les obus. La Tesla le traverse.', goudron: 'Isolé (−80 % Tesla), mais il brûle très bien (+40 %).', escarbille: 'Insensible au feu, mais fragile.' }).forEach(([k, v]) => { EN[k].tip = v; });

  /* ---------------- réglages gardés d'une fois sur l'autre ---------------- */
  const STORE = 'veilleurs3.vitrine', P = { vol: 0.5, diff: 'flaneur', doc: {}, keys: {}, guide: true, pluie: true, musique: true, net: 'auto', secousse: true, eclairs: true, sang: true };
  FAM.forEach(t => { P.doc[t] = 'A'; });
  try { const o = JSON.parse(localStorage.getItem(STORE) || '{}'); for (const k in P) if (o[k] != null) P[k] = typeof P[k] === 'object' ? Object.assign(P[k], o[k]) : o[k]; } catch (e) { /* rien de gardé */ }
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { P.secousse = false; P.eclairs = false; }
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(P)); } catch (e) { /* tant pis */ } };
  function applique() { SETTINGS.vol = P.vol; SETTINGS.ambient = P.pluie; SETTINGS.musique = P.musique; SND.vol(P.vol); SND.ambient(P.pluie); SND.musique(P.musique); R.opt.secousse = P.secousse; R.opt.eclairs = P.eclairs; R.opt.sang = P.sang; R.fin = P.net === 'fine'; R.qa = P.net === 'legere' ? 0.62 : 1; if (R.cw) layout(); }

  const KEYDEF = [['pause', ' ', 'Pause'], ['call', 'f', 'Commencer la nuit, puis appeler la vague suivante'], ['auto', 'r', 'Vague auto'], ['speed', 't', 'Changer de vitesse'],
    ['pw:barrage', 'q', 'Barrage d’obus'], ['pw:barricade', 'w', 'Barricade'], ['pw:surtension', 'e', 'Surtension'],
    ['rail', 'c', 'Rail'], ['ext', 'x', 'Extracteur'], ['glan', 'g', 'Glaneur'], ['forge', 'h', 'Forge'], ['fond', 'j', 'Fonderie'], ['manu', 'm', 'Manufacture'], ['capt', 'k', 'Capteur de Brume'], ['wagon', 'n', 'Ajouter un wagon'],
    ['push', 'p', 'Pousser la machine choisie'], ['stop', 'o', 'Arrêter ou relancer la machine choisie'], ['up', 'u', 'Améliorer ce qui est choisi'], ['specA', 'a', 'Prendre la voie A'], ['specB', 'b', 'Prendre la voie B'], ['mun', 'y', 'Munitions spéciales'], ['sell', 'v', 'Démonter ce qui est choisi'],
    ...FAM.map((t, n) => ['b' + (n + 1), String(n + 1), 'Construire : ' + TW[t].name])];
  const keyOf = a => P.keys[a] != null ? P.keys[a] : (KEYDEF.find(k => k[0] === a) || [])[1] || '';
  const actOf = k => { const d = KEYDEF.find(q => keyOf(q[0]) === k); return d ? d[0] : null; };
  const kn = a => { const k = keyOf(a); return k === ' ' ? 'Espace' : k.startsWith('arrow') ? { up: '↑', down: '↓', left: '←', right: '→' }[k.slice(5)] : k.length === 1 ? k.toUpperCase() : k; };

  /* ---------------- état ---------------- */
  let w = null, last = 0, acc = 0, slow = 0, endT = 0, shown = '', shownTop = '', freeze = 0, marks = [], demo = null, lentes = 0;
  const ui = { tool: null, sel: null, draft: null, hov: null, cell: null, block: null, why: null, power: null, pick: null, mouse: null, ghost: null, touch: false, speed: 1, paused: false, auto: false, step: 0 };
  window.__v3 = { get w() { return w; }, ui, R, P };

  function toast(t, bad) { const d = document.createElement('div'); d.textContent = t; if (bad) { d.className = 'bad'; SND.sfx('error'); } const b = $('#toasts'); while (b.children.length > 1) b.firstChild.remove(); b.appendChild(d); setTimeout(() => d.remove(), bad ? 3200 : 3800); }
  const res = (r, ok) => { if (r && r.ok) { if (ok) toast(ok); return true; } if (r && r.reason) toast(r.reason, true); return false; };
  const cost = q => Object.entries(q).map(([k, v]) => `<span class="m ${k}${w && w.stock(k) < v ? ' lack' : ''}"><span class="ic i-${k}"></span>${v}</span>`).join('');
  const costT = q => Object.entries(q).map(([k, v]) => v + ' ' + MAT[k]).join(', ');
  const crossings = cells => cells.filter(([i, j]) => w.street.has(key(i, j)));
  const select = s => { ui.sel = s; ui.ghost = null; ui.pick = null; if (s) { ui.tool = null; ui.power = null; ui.draft = null; } refresh(); };
  const cancel = () => { if (ui.draft) ui.draft = null; else if (ui.pick) ui.pick = null; else if (ui.power) ui.power = null; else if (ui.tool) { ui.tool = null; ui.block = null; } else if (ui.sel) ui.sel = null; else return false; hint(); refresh(); return true; };
  function setTool(t) { ui.power = null; ui.pick = null; ui.draft = null; ui.block = null; ui.tool = ui.tool === t ? null : t; if (ui.tool && ui.tool !== 'wagon') ui.sel = null; hint(); refresh(); SND.sfx('click'); }

  /* ---------------- actions ---------------- */
  function doBuild(t) { if (!ui.sel || ui.sel.t !== 'socle') { toast('Choisis d’abord un socle vide.', true); return; } if (w.s.towers[ui.sel.si]) return; if (res(w.build(ui.sel.si, t))) { ui.ghost = null; refresh(); } }
  function doUp(spec) {
    const q = ui.sel; if (!q) return;
    if (q.t === 'socle') { const tw = w.s.towers[q.si]; if (!tw || tw.lvl >= 6) return; if (tw.lvl === 3 && !spec) { toast('Choisis une voie : ' + kn('specA') + ' ou ' + kn('specB') + '.', true); return; } if (w.libre) { w.raise(q.si, spec || tw.spec); refresh(); return; } const r = w.order({ kind: 'up', si: q.si, spec: spec || tw.spec }); if (res(r)) { if (r.queued) toast('Noté dans le carnet : ça partira dès que possible.'); SND.sfx('click'); } }
    else if (q.t === 'mach') { const m = q.m; if (!w.mup(m)) return; if (m.type !== 'depot' && m.lvl === 3 && !spec) { toast('Choisis une spécialité : ' + kn('specA') + ' ou ' + kn('specB') + '.', true); return; } const r = w.order({ kind: 'hup', m, spec }); if (res(r)) { if (r.queued) toast('Noté dans le carnet.'); SND.sfx('click'); } }
    refresh();
  }
  function doSell() { const q = ui.sel; if (!q) return; if (q.t === 'socle' && w.s.towers[q.si]) w.sell(q.si); else if (q.t === 'mach') { if (!res(w.remove(q.m))) return; ui.sel = null; } else if (q.t === 'line') { w.unlay(q.L); ui.sel = null; SND.sfx('sell'); } refresh(); }
  function addWagon(L) { if (w.idle() <= 0 && !res(w.buyWagon())) return; w.wagon(L, 1); SND.sfx('coin'); refresh(); }
  function callWave() { const s = w.s; if (s.status === 'prep') { w.start(); toast(`La nuit commence. Première vague dans ${w.K.first} s.`); SND.sfx('wave'); } else if (!w.callWave()) toast('La vague en cours sort encore.', true); refresh(); }
  function arm(p) { ui.draft = null; ui.tool = null; ui.pick = null; if (w.s.status !== 'run') return toast('Les pouvoirs servent pendant la nuit.', true); if (w.h.v < 1) return toast('Il faut une fiole.', true); if (!w.canPower(p)) return toast(V.POWERS[p].name + ' se recharge.', true); ui.power = ui.power === p ? null : p; refresh(); }
  function setSpeed(v) { ui.speed = v; refresh(); }
  function togglePause(v) { ui.paused = v == null ? !ui.paused : v; B.classList.toggle('paused', ui.paused); refresh(); }
  function act(a, d) {
    d = d || {}; const q = ui.sel, tw = q && q.t === 'socle' ? w.s.towers[q.si] : null, m = q && q.t === 'mach' ? q.m : null, L = q && q.t === 'line' ? q.L : null, h = w.h;
    if (a === 'pause') togglePause(); else if (a === 'call') callWave(); else if (a === 'auto') { ui.auto = !ui.auto; refresh(); } else if (a === 'speed') setSpeed([1, 2, 3, 5][([1, 2, 3, 5].indexOf(ui.speed) + 1) % 4]);
    else if (a.startsWith('pw:')) arm(a.slice(3)); else if (a === 'rail' || TOOLS.includes(a)) setTool(a);
    else if (a === 'wagon') { if (L) addWagon(L); else setTool('wagon'); }
    else if (/^b\d$/.test(a)) doBuild(FAM[+a[1] - 1]); else if (a === 'build') doBuild(d.t);
    else if (a === 'up') doUp(); else if (a === 'specA') doUp('A'); else if (a === 'specB') doUp('B'); else if (a === 'sell') doSell();
    else if (a === 'push' && m) { if (!w.pushM(m)) toast(m.cool > 0 ? 'Elle refroidit encore.' : m.panne > 0 ? 'Elle est en panne.' : w.s.status !== 'run' ? 'La nuit n’a pas commencé.' : 'Déjà poussée.', true); else SND.sfx('vapeur'); }
    else if (a === 'stop' && m && m.type !== 'depot') { m.off = !m.off; SND.sfx('click'); } else if (a === 'fix' && m) { if (!w.repair(m)) toast('Il faut 10 ferraille.', true); }
    else if (a === 'mun' && tw) { const r = w.order({ kind: 'mun', si: q.si }); if (res(r)) toast(r.queued ? 'Munitions notées dans le carnet.' : 'Munitions commandées à la Manufacture.'); }
    else if (a === 'mode' && tw) { w.setMode(q.si, d.v); SND.sfx('click'); } else if (a === 'aim' || a === 'rally') { ui.pick = ui.pick ? null : { k: a, si: q.si }; if (ui.pick) toast(a === 'aim' ? 'Touche le point de la rue à pilonner.' : 'Touche l’endroit de la rue à garder.'); }
    else if (a === 'blast' && tw) res(w.blast(q.si), 'Gisement rouvert.');
    else if (a === 'wadd') { const l = h.lines.find(z => z.id === +d.id); if (l) addWagon(l); } else if (a === 'wdel' && L) { w.wagon(L, -1); SND.sfx('click'); }
    else if (a === 'pont') { const [i, j] = d.id.split(',').map(Number), r = w.order({ kind: 'pont', key: d.id, x: i * C, y: j * C }); if (res(r) && r.queued) toast('Pont noté dans le carnet.'); }
    else if (a === 'keep') { h.keep = Math.max(0, Math.min(400, h.keep + +d.v)); } else if (a === 'odel') { h.orders = h.orders.filter(o => o.id !== +d.id); } else if (a === 'oup') { const n = h.orders.findIndex(o => o.id === +d.id); if (n > 0) h.orders.splice(n - 1, 0, h.orders.splice(n, 1)[0]); }
    else if (a === 'go') { const z = h.mach.find(o => o.id === +d.id) || h.lines.find(o => o.id === +d.id); if (z) select(z.cells ? { t: 'line', L: z } : { t: 'mach', m: z }); } else if (a === 'tower') select({ t: 'socle', si: +d.id });
    else if (a === 'close') select(null); else if (a === 'gnext') { ui.step++; } else if (a === 'goff') { P.guide = false; save(); } else if (a === 'gon') { P.guide = true; if (ui.step >= GUIDE.length) ui.step = 0; save(); }
    else if (a === 'exthere') { const D = q.d; res(w.put('ext', D.i, D.j)) && select({ t: 'mach', m: w.h.mach[w.h.mach.length - 1] }); }
    refresh();
  }

  /* ---------------- guide pas à pas ---------------- */
  const pos = si => [SOC[si][0], SOC[si][1]], machPin = t => w.h.mach.filter(m => m.type === t).map(m => [m.x, m.y]), served = (t, u) => w.h.lines.some(L => L.st.some(q => q.m && q.m.type === t) && L.st.some(q => q.m && q.m.type === (u || 'depot')));
  const GUIDE = [
    { h: 'Une première tourelle', p: () => `Clique sur un des socles signalés, puis choisis la Mitrailleuse dans le pupitre. Le premier rang se paie seulement en ferraille. La molette rapproche la vue, un glissé la déplace.`, ok: () => w.s.towers.some(Boolean), pin: () => [pos(2), pos(3)] },
    { h: 'Ton premier rail', p: () => `Rien n’arrive tout seul au Dépôt. Prends <b>Rail (${kn('rail')})</b> et fais glisser, case par case, de l’Extracteur de gauche jusqu’au Dépôt. Un rail dessert toutes les machines qu’il touche : suis les pointillés, il passera contre le charbon et la Forge.`, ok: () => served('ext'), pin: () => [[V3.mid(9), V3.mid(17)], [V3.mid(23), V3.mid(17)]], way: [[11, 18], [22, 18]] },
    { h: 'Ramasser les épaves', p: () => `Un ennemi abattu ne donne plus d’argent : il laisse une épave, qui se relève en rats au bout de ${w.K.wreck} s. Pose un <b>Glaneur (${kn('glan')})</b> au bord de la rue, là où tes tourelles tuent, puis prolonge ton rail jusqu’à lui en repartant du bout de la ligne.`, ok: () => served('glan'), pin: () => served('glan') ? [] : machPin('glan').length ? machPin('glan') : [[V3.mid(10), V3.mid(14)]] },
    { h: 'La nuit peut commencer', p: () => `Le temps ne court pas encore : dépense ta ferraille comme tu veux. Une deuxième tourelle près du coude aide beaucoup. Puis lance la nuit avec <b>${kn('call')}</b> ou le bouton du haut. Avant la nuit, tout ce que tu démontes est remboursé en entier.`, ok: () => w.s.status === 'run' },
    { h: 'L’acier, puis le rang 2', p: () => `La Forge change 2 ferraille et 1 charbon en 1 acier. Dès que le Dépôt en a, clique sur une tourelle et améliore-la (<b>${kn('up')}</b>). Si tu ne peux pas payer, l’ordre attend dans le carnet et part tout seul.`, ok: () => w.s.towers.some(t => t && t.lvl >= 2) },
    { h: 'Trouver le bouchon', p: () => `Une machine « pleine » attend un wagon : clique sur sa ligne et ajoutes-en un (<b>${kn('wagon')}</b>). Une machine qui « manque » de quelque chose attend un rail. Relie maintenant un deuxième gisement de ferraille : celui de droite est tout près du Dépôt.`, ok: () => w.h.mach.filter(m => m.type === 'ext' && w.h.lines.some(L => L.st.some(q => q.m === m))).length >= 3, pin: () => [[V3.mid(30), V3.mid(19)]] },
    { h: 'Le bronze', p: () => `À partir du rang 4, il faut du bronze. Pose un Extracteur sur le cuivre et une <b>Fonderie (${kn('fond')})</b>, et relie-les au charbon et au Dépôt.`, ok: () => w.h.b > 0 || w.h.spent.b > 0, pin: () => [[V3.mid(3), V3.mid(13)]] },
    { h: 'Les pièces maîtresses', p: () => `Les rangs 4 à 6 sont des pièces fabriquées à la <b>Manufacture (${kn('manu')})</b>. Un wagon les livre : un rail relié au Dépôt doit toucher la Manufacture, et un rail doit toucher la tourelle.`, ok: () => w.h.jobsDone > 0 },
    { h: 'Les fioles', p: () => `Un <b>Capteur de Brume (${kn('capt')})</b> au bord de la rue se remplit quand les ennemis passent. Les fioles paient les pouvoirs (${kn('pw:barrage')}, ${kn('pw:barricade')}, ${kn('pw:surtension')}), les munitions spéciales et le rang 6.`, ok: () => w.h.made.v > 0 && served('capt') },
    { h: 'Tu as tout vu', p: () => `Pour aller plus loin : pousse une Forge au bon moment (<b>${kn('push')}</b>), ferme une ligne en boucle pour que les wagons tournent sans demi-tour, et pose un pont là où tes wagons attendent devant la rue.`, ok: () => false },
  ];

  /* ---------------- pupitre ---------------- */
  const btn = (a, label, o) => { o = o || {}; const ds = Object.entries(o.d || {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join(''); return `<button type="button" class="${o.c || ''}${o.off ? ' off' : ''}" data-a="${a}"${ds}>${label}</button>`; };
  const flow = (k, q, cap, lab) => `<div class="fl ${k}"><span>${lab || MAT[k]}</span><i style="--w:${Math.min(100, r0(100 * q / cap))}%"></i><span>${r0(q)}/${r0(cap)}</span></div>`;
  const forme = (t, l, s) => `<span class="port fo-${t}${l}${l >= 4 ? s || 'A' : ''}"></span>`;
  function statLine(st) {
    const rg = ['Portée', st.range ? r0(st.range) : '—'];
    if (st.beh === 'beam') return [['Dégâts/s', r0(st.dmg) + ' à ' + r0(st.dmg + st.ramp)], ['Faisceaux', st.beams || 1], rg]; return [['Dégâts', r0(st.dmg)], ['Cadence', n1(1 / st.cd) + '/s'], rg];
  }
  const statsH = st => `<div class="stats">${statLine(st).map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>`;
  const etaT = t => t === Infinity ? 'pas de date' : t < 1 ? 'maintenant' : 'dans ' + r0(t) + ' s';
  const back = `<div class="row" style="margin:0 0 8px">${btn('close', '‹ Retour')}</div>`;
  const DIST = ['Au bord de la rue', 'Proche de la rue', 'Loin de la rue', 'Très loin de la rue'], SOCT = { n: '', b: ' · belvédère : plus de portée', v: ' · socle à vapeur : cadence plus rapide', r: ' · réverbère : voit les furtifs' };

  function panelSocle(si) {
    const tw = w.s.towers[si], sc = SOC[si], place = DIST[sc[3]] + SOCT[sc[2]];
    if (!tw) return back + `<h2>Socle vide</h2><p class="dim">${place}</p>` + FAM.map((t, n) => btn('build', `${forme(t, 1)}<span><b>${TW[t].name}</b><small>${TW[t].role}</small></span><span class="px">${cost(V3.towerCost(t, 1))}<kbd>${kn('b' + (n + 1))}</kbd></span>`, { c: 'pick', d: { t }, off: !w.can(V3.towerCost(t, 1)) })).join('');
    const T = TW[tw.type], f = V.form(tw.type, tw.lvl, tw.spec), st = w.stats(tw), o = w.h.orders.find(q => q.kind === 'up' && q.si === si), D = DOC[tw.type][w.doc[tw.type]];
    let H = back + `<div class="fiche">${forme(tw.type, tw.lvl, tw.spec)}<div><h2>${T.name}</h2><div class="rangs">${ROM.slice(1).map((r, n) => tw.lvl > n ? `<b>${r}</b>` : `<i>${r}</i>`).join('')}</div><div class="nomf">${esc(f.name)}</div></div></div>${f.desc ? `<p>${esc(f.desc)}</p>` : ''}` + statsH(st) + `<p class="dim">${r0(tw.dmg)} dégâts faits, ${tw.kills} ennemis abattus. ${place}.</p>`;
    if (T.modes) H += `<div class="row">${T.modes.map(m => btn('mode', V.MODE_NAMES[m], { d: { v: m }, c: tw.mode === m ? 'on' : '' })).join('')}</div>`;
    if (tw.type === 'mortar' && w.doc.mortar === 'S') H += `<div class="row">${btn('aim', tw.aimPt ? 'Changer le point pilonné' : 'Choisir le point à pilonner')}</div>`; if (tw.type === 'mortar' && w.doc.mortar === 'I') H += `<div class="row">${btn('blast', 'Dynamiter un gisement épuisé', { off: !w.blastable(si).length })}</div>`;
    H += `<h3>Évolution</h3>`; const piece = tw.lvl >= 3 && !w.libre, why = piece ? w.linkWhy(si) : null;
    if (tw.pend) { const M = w.h.mach.find(m => m.jobs.some(j => j.si === si && j.kind === 'piece')), j = M && M.jobs.find(q => q.si === si && q.kind === 'piece'); H += `<div class="evo">${forme(tw.type, tw.pend.lvl, tw.pend.spec || tw.spec)}<span><b>Rang ${ROM[tw.pend.lvl]}</b><span class="good">${j ? 'Pièce prête dans ' + r0(j.t / w.ms(M).sp) + ' s' : 'Pièce terminée, un wagon l’apporte'}.</span></span></div>`; }
    else if (o) { const e = w.etas().find(q => q.o === o); H += `<div class="evo">${forme(tw.type, o.lvl, o.spec || tw.spec)}<span><b>Rang ${ROM[o.lvl]} commandé</b>${o.why ? `<span class="bad">${o.why}</span>` : cap1(etaT(e ? e.t : 0)) + '.'}</span></div><div class="row">${btn('odel', 'Annuler la commande', { d: { id: o.id } })}</div>`; }
    else if (tw.lvl < 6) {
      const L = tw.lvl === 3 ? ['A', 'B'] : [tw.spec]; H += L.map(z => { const nf = V.form(tw.type, tw.lvl + 1, z), c = V3.towerCost(tw.type, tw.lvl + 1, z), a = tw.lvl === 3 ? 'spec' + z : 'up'; return btn(a, `${forme(tw.type, tw.lvl + 1, z)}<span><b><span>${tw.lvl === 3 ? `Voie ${z} : ${T.spec[z].title}` : 'Rang ' + ROM[tw.lvl + 1]}</span><kbd>${kn(a)}</kbd></b><small>${esc(nf.name)}.${nf.desc ? ' ' + esc(nf.desc) : ''}</small>${cost(c)}</span>`, { c: 'evo' }); }).join('');
      if (piece) H += `<p class="${why ? 'bad' : 'good'}">${why || 'Reliée à la Manufacture : la pièce arrivera par wagon.'}</p>`;
    } else H += '<p class="good">Rang maximal.</p>';
    if (w.h.mach.some(m => m.type === 'manu')) H += `<div class="row">${tw.mun > 0 ? `<span class="good">Munitions spéciales : encore ${r0(tw.mun)} s</span>` : tw.munP ? '<span class="dim">Munitions en route</span>' : btn('mun', `Munitions spéciales, +50 % pendant 30 s <br>${cost({ b: 8, v: 1 })}<kbd>${kn('mun')}</kbd>`, { off: !!w.linkWhy(si) })}</div>`;
    return H + `<h3>Doctrine : ${D[0]}</h3><p class="dim">${D[1]}</p><div class="row">${btn('sell', `Démonter (${w.s.status === 'prep' ? 'rend tout' : 'rend 60 %'}) <kbd>${kn('sell')}</kbd>`)}</div>`;
  }
  const ADV = { plein: 'Pleine : rien ne vient la vider. Ajoute un wagon à sa ligne, ou une machine qui consomme plus.', epuise: 'Gisement vide. Démonte-la, il te rend 60 %.', panne: 'Un ennemi l’a mise en panne. Elle repart toute seule, ou tout de suite si tu paies.', repos: 'Elle refroidit après la poussée.', arret: 'Arrêtée par toi.' };
  function advice(m) { if (!w.h.lines.some(L => L.st.some(q => q.m === m))) return ['Aucun rail ne la touche.', 1]; if (m.state === 'plein') {
      const k = m.type === 'ext' ? m.dep.k : { forge: 'a', fond: 'b', capt: 'v', glan: 'f' }[m.type];
      if (k !== 'c' && k !== 'u' && w.stock(k) > w.cap(k) - 6) return [`Pleine, parce que le Dépôt est plein lui aussi : dépense ${k === 'f' ? 'ta ferraille' : k === 'v' ? 'tes fioles' : 'ton ' + MAT[k]}, ou agrandis le Dépôt.`, 1];
      if ((k === 'c' || k === 'u') && !w.h.mach.some(q => q.state === 'manque ' + MAT[k])) return [`Pleine, mais personne ne manque de ${MAT[k]} : rien d’urgent.`, 0];
    }
    if (ADV[m.state]) return [ADV[m.state], m.state === 'panne' ? 2 : 1]; if (/^manque/.test(m.state)) { const k = m.state.slice(7); return [k === 'ferraille' ? `Elle manque de ferraille : la réserve du Dépôt passe avant elle (${w.h.keep}), ou sa ligne n’en apporte pas.` : `Elle manque de ${k} : relie un Extracteur de ${k}, ou ajoute un wagon.`, 1]; } if (m.state === 'attend') return [m.type === 'glan' ? 'Aucune épave dans son cercle.' : m.type === 'capt' ? 'Aucun ennemi près d’elle.' : m.type === 'manu' ? 'Aucune commande pour l’instant.' : 'Elle attend la nuit.', 0]; return [m.push > 0 ? 'Poussée : deux fois plus vite.' : 'En marche.', 0]; }
  function panelMach(m) {
    const T = MT[m.type], S = w.ms(m), o = w.h.orders.find(q => q.kind === 'hup' && q.m === m), c = w.mup(m);
    let H = back + `<div class="fiche"><span class="port r mc-${m.type}${Math.min(3, m.lvl)}"></span><div><h2>${T.name}</h2><div class="rangs">${[1, 2, 3].map(n => m.lvl >= n ? `<b>${ROM[n]}</b>` : `<i>${ROM[n]}</i>`).join('')}</div><div class="nomf">${m.spec ? T.spec[m.spec].name : 'niveau ' + m.lvl}</div></div></div><p class="dim">${T.role}</p>`;
    if (m.type === 'depot') { H += ['f', 'a', 'b', 'v'].map(k => flow(k, w.stock(k), w.cap(k))).join('') + `<h3>Réserve de ferraille</h3><p class="dim">Les Forges reliées au Dépôt ne prennent que ce qui dépasse ce seuil.</p><div class="row">${btn('keep', '− 20', { d: { v: -20 } })}<b style="min-width:50px;text-align:center">${w.h.keep}</b>${btn('keep', '+ 20', { d: { v: 20 } })}</div>`; if (m.items.length) H += `<p>${m.items.length} pièce(s) en attente d’un wagon.</p>`; }
    else {
      const [t, z] = advice(m); H += `<p class="${z === 2 ? 'bad' : z ? 'warn' : 'good'}">${t}</p>`;
      if (m.type === 'ext') { const d = m.dep; H += flow(d.k, m.out[d.k] || 0, S.cap, 'prête') + flow(d.k, d.left, d.max, 'gisement') + `<p class="dim">${n1(S.rate)} par seconde${d.left > 0 ? `, vide dans ${r0(d.left / S.rate)} s de marche` : ''}.</p>`; }
      if (m.type === 'forge') H += flow('f', m.inp.f || 0, S.in) + flow('c', m.inp.c || 0, S.in / 2) + flow('a', m.out.a || 0, S.cap, 'acier') + `<p class="dim">${n1(S.rate)} acier par seconde en marche.</p>`; if (m.type === 'fond') H += flow('u', m.inp.u || 0, S.in) + flow('c', m.inp.c || 0, S.in / 2) + flow('b', m.out.b || 0, S.cap, 'bronze') + `<p class="dim">${n1(S.rate)} bronze par seconde en marche.</p>`;
      if (m.type === 'glan') { let q = 0; for (const k in m.out) q += m.out[k]; H += flow('f', q, S.cap, 'ramassé') + `<p class="dim">Une prise toutes les ${n1(S.t)} s, cercle de ${S.r}.</p>`; } if (m.type === 'capt') H += flow('v', m.out.v || 0, S.cap) + `<p class="dim">Prochaine fiole : ${r0(m.prog * 100)} %.</p>`;
      if (m.type === 'manu') H += m.jobs.map(j => `<div class="ord"><span>${j.label}<small>${r0(j.t / S.sp)} s</small></span></div>`).join('') + (m.items.length ? `<p>${m.items.length} pièce(s) en attente d’un wagon.</p>` : '');
      if (m.elec > 1) H += '<p class="good">Électrifiée : +30 %.</p>'; if (m.tot > 5) H += `<p class="dim">A travaillé ${r0(100 * m.act / m.tot)} % du temps.</p>`;
      H += `<div class="row">${m.panne > 0 ? btn('fix', `Réparer ${cost({ f: 10 })}`) : btn('push', `${m.push > 0 ? 'Poussée ' + r0(m.push) + ' s' : m.cool > 0 ? 'Refroidit ' + r0(m.cool) + ' s' : 'Pousser'} <kbd>${kn('push')}</kbd>`, { off: m.push > 0 || m.cool > 0 })}${btn('stop', `${m.off ? 'Relancer' : 'Arrêter'} <kbd>${kn('stop')}</kbd>`)}</div><p class="dim">Pousser : deux fois plus vite pendant 10 s, puis 10 s d’arrêt.</p>`;
    }
    H += '<h3>Amélioration</h3>'; if (o) { const e = w.etas().find(q => q.o === o); H += `<p>Commandée : ${etaT(e ? e.t : 0)}.</p><div class="row">${btn('odel', 'Annuler', { d: { id: o.id } })}</div>`; }
    else if (c && (m.lvl < 3 || m.type === 'depot')) { const n = T.lv[m.lvl], b = T.lv[m.lvl - 1], D = m.type === 'depot' ? `Ferraille ${b.cap.f} → ${n.cap.f}, acier ${b.cap.a} → ${n.cap.a}, bronze ${b.cap.b} → ${n.cap.b}. Wagons de ${b.w} → ${n.w}.` : Object.keys(n).map(k => ({ rate: `${n1(b[k])} → ${n1(n[k])} par seconde`, cap: `garde ${b[k]} → ${n[k]}`, r: `cercle ${b[k]} → ${n[k]}`, t: `une prise toutes les ${n1(n[k])} s`, sp: `+${r0(100 * (n[k] / b[k] - 1))} % de vitesse`, k: `+${r0(100 * (n[k] / b[k] - 1))} % de Brume` }[k])).filter(Boolean).join(', '); H += btn('up', `<b><span>Niveau ${m.lvl + 1}</span><kbd>${kn('up')}</kbd></b><small>${D}</small>${cost(c)}`, { c: 'evo seul' }); }
    else if (c) H += ['A', 'B'].map(z => btn('spec' + z, `<b><span>${T.spec[z].name}</span><kbd>${kn('spec' + z)}</kbd></b><small>${T.spec[z].desc}</small>${cost(c)}`, { c: 'evo seul' })).join(''); else H += '<p class="good">Au maximum.</p>';
    return H + (m.type === 'depot' ? '' : `<div class="row">${btn('sell', `Démonter (${w.s.status === 'prep' ? 'rend tout' : 'rend 60 %'}) <kbd>${kn('sell')}</kbd>`)}</div>`);
  }
  function panelLine(L) {
    const S = L.st.map(q => q.m ? MT[q.m.type].name : w.s.towers[q.si] ? TW[w.s.towers[q.si].type].name : null).filter(Boolean), X = crossings(L.cells), hold = L.wg.filter(g => g.hold === 'rue').length, len = L.cells.length;
    let H = back + `<h2 style="color:${R.lcol(L)}">Ligne ${L.n} <small>${len} cases${L.loop ? ', en boucle' : ''}</small></h2><p>${S.length ? 'Dessert : ' + S.join(', ') + '.' : '<span class="bad">Ne touche aucune machine.</span>'}</p>`;
    if (L.cut) H += `<p class="bad">Coupée par une Taupe : réparée dans ${r0(L.cut.t)} s.</p>`; if (hold) H += `<p class="warn">${hold} wagon(s) attendent devant la rue.</p>`;
    H += `<div class="row">${btn('wdel', '− 1 wagon', { off: !L.wg.length })}<b style="min-width:74px;text-align:center">${L.wg.length} wagon${L.wg.length > 1 ? 's' : ''}</b>${btn('wagon', `+ 1 wagon ${w.idle() > 0 ? `<small class="dim">(${w.idle()} libre${w.idle() > 1 ? 's' : ''})</small>` : cost({ f: V3.WAGON })}<kbd>${kn('wagon')}</kbd>`)}</div><p class="dim">Un aller-retour prend environ ${r0((L.loop ? 1 : 2) * len / 3.6 + L.st.length * 0.6)} s. Chaque wagon porte ${w.wcap()}.</p>`;
    if (X.length) H += `<h3>Passages de la rue</h3>` + X.map(([i, j], n) => { const k = key(i, j); return `<div class="ord"><span>Passage ${n + 1}<small>${w.h.ponts.has(k) ? 'Pont : les wagons ne s’arrêtent plus' : w.h.orders.some(o => o.key === k) ? 'Pont commandé' : 'Les wagons laissent passer les ennemis'}</small></span>${w.h.ponts.has(k) || w.h.orders.some(o => o.key === k) ? '' : btn('pont', `Pont ${cost(V3.PONT)}`, { d: { id: k } })}</div>`; }).join('');
    return H + (L.loop ? '' : `<p class="dim">Pour la prolonger ou la raccourcir : outil Rail, puis repars d’un de ses bouts. Si les deux bouts se rejoignent, les wagons tournent en boucle.</p>`) + `<div class="row">${btn('sell', `Démonter (rend ${Math.floor(L.paid * w.rend(0.5))} ferraille)`)}</div>`;
  }
  function panelMain() {
    const s = w.s, h = w.h; let H = '';
    if (P.guide && GUIDE[ui.step]) { const g = GUIDE[ui.step]; H += `<div class="guide"><div class="n">Guide, étape ${ui.step + 1} sur ${GUIDE.length}</div><h2>${g.h}</h2><p>${g.p()}</p><div class="row">${btn('gnext', ui.step === GUIDE.length - 1 ? 'Fermer' : 'Passer')}${btn('goff', 'Masquer')}</div></div>`; }
    if (s.wave < s.n) { const n = s.wave + 1; H += `<h3>Vague ${n}${s.next != null && s.status === 'run' ? ', dans ' + Math.ceil(s.next) + ' s' : ''}</h3><div class="nw">${w.wavePreview(n).map(q => `<span data-e="${q.t}" data-hp="${r0(q.hp)}"><span class="ic be-${q.t}"></span>${q.n}</span>`).join('')}</div>`; }
    const al = h.mach.map(m => [m, advice(m)]).filter(([m, a]) => a[1] && (m._bad = (m._bad || 0) + 1) > 12 || (a[1] ? false : (m._bad = 0, false))).sort((a, b) => b[1][1] - a[1][1]); const hold = h.lines.filter(L => L.cut);
    if (al.length || hold.length) H += '<h3>À regarder</h3>' + hold.map(L => btn('go', `Ligne ${L.n} : rail coupé`, { c: 'al r', d: { id: L.id } })).join('') + al.slice(0, 5).map(([m, a]) => btn('go', `${MT[m.type].name}${m.dep ? ' (' + MAT[m.dep.k] + ')' : ''} : ${/^Aucun rail/.test(a[0]) ? 'aucun rail' : (R.stateOf(m) || ['attend'])[0]}`, { c: 'al' + (a[1] === 2 ? ' r' : ''), d: { id: m.id } })).join('');
    const E = w.etas(), jobs = []; h.mach.forEach(m => { if (m.type === 'manu') { let t = 0; m.jobs.forEach(j => { t += j.t / w.ms(m).sp; jobs.push([j, t]); }); } });
    H += `<h3>Carnet de commandes</h3>`; if (!E.length && !jobs.length) H += '<p class="dim">Vide. Une amélioration que tu ne peux pas encore payer se range ici et part toute seule.</p>';
    H += jobs.map(([j, t]) => `<div class="ord"><span>${j.label}<small>en fabrication, ${r0(t)} s</small></span></div>`).join('') + E.map(({ o, t }, n) => `<div class="ord"><span>${o.label}<small>${o.why ? `<span class="bad">${o.why}</span>` : cost(o.cost) + etaT(t)}</small></span>${n ? btn('oup', '↑', { d: { id: o.id } }) : '<i></i>'}${btn('odel', '✕', { d: { id: o.id } })}</div>`).join('');
    if (!P.guide || ui.step >= GUIDE.length) H += `<div class="row" style="margin-top:14px">${btn('gon', 'Afficher le guide')}</div>`;
    return H;
  }
  function panel() {
    const q = ui.sel; if (q && ((q.t === 'mach' && !w.h.mach.includes(q.m)) || (q.t === 'line' && !w.h.lines.includes(q.L)))) ui.sel = null; const s = ui.sel;
    if (!s) return panelMain(); if (s.t === 'socle') return panelSocle(s.si); if (s.t === 'mach') return panelMach(s.m); if (s.t === 'line') return panelLine(s.L);
    const d = s.d; return back + `<h2>Gisement de ${MAT[d.k]}</h2>${flow(d.k, d.left, d.max, 'reste')}${d.left > 0 ? `<div class="row">${btn('exthere', `Poser un Extracteur ${cost(MT.ext.cost)}`)}</div>` : '<p class="dim">Épuisé.</p>'}`;
  }

  /* ---------------- bandeau et outils ---------------- */
  function buildTools() {
    const it = (a, name, ic) => `<button type="button" class="t" data-a="${a}"><span class="ic ${ic}"></span><span><b>${name}<kbd>${kn(a)}</kbd></b><span class="cx"></span></span></button>`;
    $('#tools').innerHTML = it('rail', 'Rail', 'i-rail') + TOOLS.map(t => it(t, t === 'capt' ? 'Capteur' : MT[t].name, 'mc-' + t + '1')).join('') + it('wagon', '+ Wagon', 'i-wagon') + '<span class="gap"></span>' + ['barrage', 'barricade', 'surtension'].map(p => it('pw:' + p, V.POWERS[p].short, 'i-' + p)).join('');
    $('#bSpeed').innerHTML = [1, 2, 3, 5].map(v => `<button type="button" data-s="${v}">×${v}</button>`).join('');
  }
  const PAU = '<svg viewBox="0 0 20 20" width="18" height="18"><path d="M5 3h4v14H5zM11 3h4v14h-4z" fill="currentColor"/></svg>', PLA = '<svg viewBox="0 0 20 20" width="18" height="18"><path d="M5 3l12 7-12 7z" fill="currentColor"/></svg>';
  // espaces insécables : « 3 s », « 20 % » et les deux-points ne passent jamais seuls à la ligne
  const lie = h => h && h.replace(/(\d) (s|%|m|min)(?=[\s.,;:)<]|$)/g, '$1\u00a0$2').replace(/ ([:;!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  const pose = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = lie(h); } };
  function bars() {
    const s = w.s, h = w.h; pose($('#tLives'), String(s.lives)); pose($('#tWave'), 'Vague ' + s.wave + '<small>/' + s.n + '</small>');
    pose($('#tClock'), s.status === 'prep' ? 'avant la nuit' : s.next != null ? 'suivante dans ' + Math.ceil(s.next) + ' s' : s.wave >= s.n ? 'la dernière' : 'elle sort encore');
    const M = ['f', 'a', 'b', 'v'].map(k => { const q = w.stock(k), c = w.cap(k), rt = w.rate(k); return `<div class="mat ${k}${q >= c - 0.5 ? ' plein' : ''}" data-tip="${cap1(MAT[k])} au Dépôt. Le débit est la moyenne des vingt dernières secondes."><span class="ic i-${k}"></span><span><b>${Math.floor(q)}<i>/${c}</i></b><small>${MAT[k]}${k !== 'v' && rt >= 0.05 ? ' +' + n1(rt) + '/s' : ''}</small></span></div>`; }).join(''); if (M !== shownTop) { shownTop = M; $('#tMat').innerHTML = M; }
    pose($('#tWag b'), w.idle() + '/' + h.parc);
    const eb = w.earlyBonus(), cb = $('#bCall'); pose(cb, s.status === 'prep' ? `Commencer la nuit<kbd>${kn('call')}</kbd>` : s.wave >= s.n ? 'Dernière vague' : `Vague suivante${eb > 0 ? ' +' + eb : ''}<kbd>${kn('call')}</kbd>`); cb.disabled = !(s.status === 'prep' || w.canCall());
    $('#iAuto').checked = ui.auto; pose($('#bPause'), ui.paused ? PLA : PAU); $('#bPause').classList.toggle('on', ui.paused); document.querySelectorAll('#bSpeed button').forEach(b => b.classList.toggle('on', +b.dataset.s === ui.speed));
    document.querySelectorAll('#tools .t').forEach(b => { const a = b.dataset.a, cx = b.querySelector('.cx'); let on = false, off = false, t = ''; if (a === 'rail') { on = ui.tool === 'rail'; t = cost({ f: V3.RAIL }) + ' la case'; } else if (a === 'wagon') { on = ui.tool === 'wagon'; t = w.idle() > 0 ? w.idle() + ' libre' + (w.idle() > 1 ? 's' : '') : cost({ f: V3.WAGON }); off = w.idle() <= 0 && (!w.can({ f: V3.WAGON }) || h.parc >= V3.PARC_MAX); } else if (a.startsWith('pw:')) { const p = a.slice(3), cd = s.cds[p]; on = ui.power === p; off = !w.canPower(p); t = cd > 0 ? 'dans ' + Math.ceil(cd) + ' s' : cost({ v: 1 }); } else { on = ui.tool === a; off = !w.can(MT[a].cost); t = cost(MT[a].cost); } b.classList.toggle('on', on); b.classList.toggle('off', off && !on); pose(cx, t); });
    const b = s.enemies.find(e => !e.dead && EN[e.type].boss), z = $('#boss'); z.classList.toggle('show', !!b); if (b) { pose(z.querySelector('b'), EN[b.type].name); z.querySelector('u').style.width = Math.max(0, 100 * b.hp / b.maxHp) + '%'; }
  }
  function refresh() { if (!w || demo) return; bars(); if (freeze) return; const H = panel(); if (H !== shown) { shown = H; const el = $('#side'), y = el.scrollTop, k = ui.sel ? ui.sel.t + (ui.sel.si != null ? ui.sel.si : '') : ''; $('#panel').innerHTML = lie(H); el.scrollTop = panel._k === k ? y : 0; panel._k = k; } }

  /* ---------------- frise : tout ce qui a une heure ---------------- */
  const FC = { vague: '#ff9a72', ordre: '#a9cbe4', piece: '#ffcf6a', epuise: '#b3a68c' };
  function frise() {
    const cv = $('#frise'), q = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight, c = cv.getContext('2d'); if (!W) return; if (cv.width !== r0(W * q) || cv.height !== r0(H * q)) { cv.width = r0(W * q); cv.height = r0(H * q); }
    c.setTransform(q, 0, 0, q, 0, 0); c.clearRect(0, 0, W, H); const X = t => 14 + (W - 28) * t / 90, F = H < 40 ? 12 : 14; marks = []; c.textBaseline = 'middle';
    if (w.s.status === 'prep') { c.fillStyle = '#a99c84'; c.font = `500 ${F + 1}px "Barlow Condensed",sans-serif`; c.textAlign = 'left'; c.fillText(W < 760 ? 'Ici s’affichera l’heure de tout ce qui arrive.' : 'Ici s’affichera l’heure de tout : vagues, commandes, pièces, gisements qui s’épuisent. Le temps ne court pas encore.', 14, H / 2, W - 28); return; }
    c.fillStyle = '#c99a4c55'; c.fillRect(14, H - 1, W - 28, 1); for (let t = 0; t <= 90; t += 5) { c.fillStyle = t % 15 ? '#c99a4c44' : '#c99a4c77'; c.fillRect(X(t), H - (t % 15 ? 5 : 10), 1, t % 15 ? 5 : 10); if (t % 15 === 0 && t) { c.fillStyle = '#8f8268'; c.font = '500 11px "Barlow Condensed",sans-serif'; c.textAlign = 'left'; c.fillText(t + ' s', X(t) + 3, H - 6); } }
    const L = w.timeline().filter(e => e.t >= 0 && e.t <= 90).sort((a, b) => a.t - b.t), rows = [0, 0], rh = (H - 9) / 2;
    for (const e of L) {
      const x = X(e.t), lab = e.k === 'vague' ? 'Vague ' + e.w : e.k === 'ordre' ? e.o.label : e.label, txt = lab + ' · ' + Math.ceil(e.t) + ' s'; c.font = `${e.k === 'vague' ? 700 : 500} ${F}px "Barlow Condensed",sans-serif`; const tw = c.measureText(txt).width + 14; let n = rows.findIndex(v => v <= x); if (n < 0) { marks.push([x, e, lab]); c.fillStyle = FC[e.k]; c.fillRect(x - 1, H - 10, 3, 9); continue; }
      const lx = Math.min(x, W - tw - 4), y = 2 + n * rh; rows[n] = lx + tw + 6; c.fillStyle = e.k === 'vague' ? '#4a1c12ee' : '#1c1713ee'; c.fillRect(lx, y, tw, rh - 2); c.fillStyle = FC[e.k]; c.globalAlpha = 0.5; c.fillRect(x, y + rh - 2, 1, H - y - rh); c.globalAlpha = 1; c.fillRect(lx, y, 2, rh - 2); c.textAlign = 'left'; c.fillText(txt, lx + 8, y + rh / 2 - 0.5); marks.push([x, e, lab, lx, lx + tw, y, y + rh]);
    }
  }

  /* ---------------- bulles d'aide ---------------- */
  function tip(html, x, y) { const t = $('#tip'); if (!html) { t.style.display = 'none'; return; } t.innerHTML = lie(html); t.style.display = 'block'; const b = t.getBoundingClientRect(); t.style.left = Math.max(6, Math.min(innerWidth - b.width - 6, x + 14)) + 'px'; t.style.top = (y + 18 + b.height > innerHeight ? Math.max(6, y - b.height - 12) : y + 18) + 'px'; }
  function hint(txt, x, y, bad) { const h = $('#hint'); if (!txt) { h.style.display = 'none'; return; } h.innerHTML = lie(txt); h.className = bad ? 'bad' : ''; h.style.display = 'block'; const W = innerWidth - R.pad.r, H = innerHeight - R.pad.b; h.style.transform = `translate(${Math.min(W - h.offsetWidth - 4, x + 18)}px,${Math.min(H - h.offsetHeight - 4, y + 20)}px)`; }
  const nomsB = L => L.filter(q => BETES.includes(q)).map(q => EN[q].name).join(', ');
  const famTip = (t, si) => { const T = TW[t], D = DOC[t][w.doc[t]]; return `<b>${T.name}</b><br>Dégâts ${TYPES[T.dmg]}. ${statLine(w.statsAt(t, si)).map(q => q.join(' ')).join(' · ')}<br><span class="good">Bonne contre :</span> ${nomsB(T.good)}<br><span class="bad">Faible contre :</span> ${nomsB(T.bad)}<br><span class="warn">${D[0]} :</span> ${low(D[1])}`; };
  const enemyTip = (t, hp) => `<b>${EN[t].name}</b>${hp ? `, ${hp} points de vie` : ''}<br>${esc(EN[t].desc || '')} <span class="warn">${esc(EN[t].tip || '')}</span>`;
  function hovTip(q) {
    if (q.t === 'mach') { const [a] = advice(q.m); return `<b>${MT[q.m.type].name}</b><br>${q.m.type === 'depot' ? MT.depot.role : a}`; } if (q.t === 'line') return `<b>Ligne ${q.L.n}</b><br>${q.L.wg.length} wagon${q.L.wg.length > 1 ? 's' : ''}`; if (q.t === 'dep') return `<b>Gisement de ${MAT[q.d.k]}</b><br>Reste ${r0(q.d.left)}. Un Extracteur s’y pose.`;
    if (q.t === 'socle') { const tw = w.s.towers[q.si]; return tw ? `<b>${TW[tw.type].name}</b><br>Rang ${ROM[tw.lvl]}, ${esc(V.form(tw.type, tw.lvl, tw.spec).name)}` : `<b>Socle vide</b><br>${DIST[SOC[q.si][3]] + SOCT[SOC[q.si][2]]}`; } if (q.t === 'wreck') return `<b>Épave</b><br>${cap1(costT(Object.fromEntries(Object.entries(q.w.v).map(([k, v]) => [k, r0(v)]).filter(z => z[1] > 0))))}. Se relève dans ${r0(q.w.t)} s.`; if (q.t === 'enemy') return enemyTip(q.e.type, r0(q.e.hp)); return '';
  }

  /* ---------------- carte : souris et doigts ---------------- */
  const cell = (x, y) => [r0(x / C), r0(y / C)], blockAt = (x, y) => [r0((x - C / 2) / C), r0((y - C / 2) / C)];
  // ce qui est sous le curseur : les hauteurs comptent, l'image est vue de biais
  function hit(x, y, all) {
    const [i, j] = cell(x, y), o = w.occ.get(key(i, j)), sy = y * 0.75; if (all) { let b = null, bd = 22; for (const e of w.s.enemies) if (!e.dead && !e.under) { const d = hyp(e.x - x, e.y * 0.75 - (e.fly ? 46 : 14) - sy); if (d < bd + EN[e.type].size * 0.4 && d < bd + 12) { bd = d; b = e; } } if (b) return { t: 'enemy', e: b }; }
    if (o && o.t === 'mach') return { t: 'mach', m: o.m }; if (o && o.t === 'socle') return { t: 'socle', si: o.si };
    const L = w.rails.get(key(i, j)); if (L && L.length) { const cur = ui.sel && ui.sel.t === 'line' ? L.findIndex(q => q.L === ui.sel.L) : -1; return { t: 'line', L: L[(cur + 1) % L.length].L }; }
    if (all) for (const q of w.h.wrecks) if (hyp(q.x - x, q.y - y) < 18) return { t: 'wreck', w: q };
    if (o && o.t === 'dep') return { t: 'dep', d: o.d }; let b = null; w.s.towers.forEach((tw, si) => { if (tw && Math.abs(x - tw.x) < 30 && sy < tw.y * 0.75 && sy > tw.y * 0.75 - 34 - 12 * tw.lvl && (!b || tw.y > w.s.towers[b.si].y)) b = { t: 'socle', si }; }); if (!b) for (const m of w.h.mach) if (Math.abs(x - m.x) < 34 && sy < m.y * 0.75 && sy > m.y * 0.75 - 58) b = { t: 'mach', m }; return b;
  }
  const around = (i, j) => { const L = []; for (let a = 0; a < 2; a++) L.push([i + a, j - 1], [i + a, j + 2], [i - 1, j + a], [i + 2, j + a]); return L; };
  const blockOf = o => o && (o.t === 'mach' ? [o.m.i, o.m.j] : o.t === 'socle' ? V3.SOC[o.si] : null);
  function endOf(i, j) { for (const L of w.h.lines) if (!L.loop) { const a = L.cells[0], b = L.cells[L.cells.length - 1]; if (b[0] === i && b[1] === j) return [L, 1]; if (a[0] === i && a[1] === j) return [L, 0]; } return null; }
  function startDraft(i, j) {
    const e = endOf(i, j); if (e) { if (!e[1]) w.flip(e[0]); ui.draft = { ext: e[0], cells: e[0].cells.slice() }; draftInfo(); return; }
    const b = blockOf(w.occ.get(key(i, j))); if (b) { ui.draft = { cells: [], from: b }; return; }
    const why = w.stepOk([], i, j); if (why) { toast(/occupe/.test(why) && w.rails.has(key(i, j)) ? 'Un rail part d’une case libre ou du bout d’une ligne. Pour croiser une ligne, traverse-la tout droit.' : why, true); return; } ui.draft = { cells: [[i, j]] }; draftInfo();
  }
  function moveDraft(i, j) {
    const D = ui.draft; if (!D) return; const keep = D.ext ? D.ext.cells.length : 1;
    if (!D.cells.length) { const L = around(D.from[0], D.from[1]).filter(q => !w.stepOk([], q[0], q[1])).sort((a, b) => hyp(a[0] - i, a[1] - j) - hyp(b[0] - i, b[1] - j)); const o = blockOf(w.occ.get(key(i, j))); if (!L.length || (o && o[0] === D.from[0] && o[1] === D.from[1])) return; D.cells = [L[0]]; }
    const n = D.cells.findIndex(q => q[0] === i && q[1] === j); if (n >= 0) { if (n + 1 >= keep || (D.ext && !D.ext.loop)) D.cells = D.cells.slice(0, n + 1); D.why = null; draftInfo(); return; }
    const o = w.occ.get(key(i, j)), b = blockOf(o); let to = null;
    if (b) { const A = around(b[0], b[1]), [x, y] = D.cells[D.cells.length - 1]; if (A.some(q => q[0] === x && q[1] === y)) { D.why = null; draftInfo(); return; } for (const q of A) { const r = w.route(D.cells, q[0], q[1], 60, D.ext); if (r && (!to || r.length < to.length)) to = r; } } else to = w.stepOk(D.cells, i, j, D.ext) ? w.route(D.cells, i, j, 60, D.ext) : D.cells.concat([[i, j]]);
    if (to) { D.cells = to; D.why = null; } else D.why = w.stepOk(D.cells, i, j, D.ext) || 'Pas de chemin jusque-là.'; draftInfo();
  }
  function draftInfo() { const D = ui.draft; D.touch = []; const seen = new Set(); D.cells.forEach(([i, j]) => { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const o = w.occ.get(key(i + a, j + b)); if (!o || (o.t !== 'mach' && !(o.t === 'socle' && w.s.towers[o.si]))) continue; const r = o.t === 'mach' ? o.m : 's' + o.si; if (!seen.has(r)) { seen.add(r); D.touch.push(o.t === 'mach' ? { m: o.m } : { si: o.si }); } } }); D.cut = D.ext && D.cells.length < D.ext.cells.length ? D.ext.cells.slice(D.cells.length - 1) : null; D.cost = D.cut ? 0 : w.railCost(D.cells, D.ext ? D.ext.cells.length : 0); D.x = crossings(D.cells.slice(D.ext ? D.ext.cells.length : 0)).length; }
  function endDraft() {
    const D = ui.draft; ui.draft = null; hint(); if (!D || !D.cells.length) return; const nw = D.cells.length - (D.ext ? D.ext.cells.length : 0); if (D.ext && nw < 0) { if (res(w.trim(D.ext, D.cells), D.cells.length < 2 ? 'Ligne démontée.' : 'Ligne raccourcie.')) SND.sfx('sell'); refresh(); return; } if (D.ext && nw <= 0) return; if (!D.ext && nw < 2) { toast('Fais glisser pour dessiner le rail, case par case.', true); return; }
    const c = D.cells; while (c.length > 1 && !w.endOk(c) && c.length > (D.ext ? D.ext.cells.length : 1)) c.pop(); const r = w.lay(c, D.ext); if (res(r)) { SND.sfx('rail'); if (!r.L.wg.length) toast('Aucun wagon libre : ajoute un wagon à cette ligne.', true); if (w.s.status === 'prep' && !said.prep) { said.prep = 1; toast('Rail posé. Les wagons partiront quand la nuit commencera.'); } if (r.L.loop) toast('Boucle fermée : les wagons tournent dans un seul sens.'); }
    refresh();
  }
  function place(x, y) { const [i, j] = blockAt(x, y), r = w.put(ui.tool, i, j); if (res(r)) { const linked = w.h.lines.some(L => L.st.some(q => q.m === r.m)); ui.tool = null; ui.block = null; hint(); const e = ['forge', 'fond', 'manu'].includes(r.m.type) ? 'e' : ''; toast(MT[r.m.type].name + (linked ? ` posé${e} et déjà relié${e}.` : ` posé${e}. Il lui faut un rail.`)); } refresh(); }
  function whyPut(t, i, j) { const T = MT[t]; if (t === 'ext') return w.h.dep.some(d => !d.hid && d.left > 0 && Math.abs(d.i - i) <= 1 && Math.abs(d.j - j) <= 1 && !w.h.mach.some(m => m.dep === d)) ? null : 'Se pose sur un gisement.'; if (!w.free(i, j)) return 'Il faut 2 × 2 cases libres.'; const d = V.distToRoads(w.paths, V3.mid(i), V3.mid(j)); if (t === 'capt' && d > 110) return 'Au bord de la rue.'; if (t === 'glan' && d > T.lv[0].r) return 'Trop loin de la rue.'; return null; }
  function hoverTool(x, y, px, py) {
    if (ui.tool === 'rail') { ui.cell = cell(x, y); const D = ui.draft; if (D && D.cells.length) { const to = D.touch.filter(q => q.m).map(q => MT[q.m.type].name), tt = D.touch.filter(q => q.si != null).length; hint(D.cut ? `Raccourcir de ${D.cut.length - 1} case${D.cut.length > 2 ? 's' : ''}` : D.why ? D.why : `<span class="m f${w.s.scrap < D.cost ? ' lack' : ''}">${D.cost}</span>${D.x ? D.x + ' passage' + (D.x > 1 ? 's' : '') + ' de rue. ' : ''}${to.length || tt ? 'Touche : ' + to.concat(tt ? [tt + ' tourelle' + (tt > 1 ? 's' : '')] : []).join(', ') : 'Ne touche rien'}`, px, py, !!D.why); } else { const [i, j] = ui.cell; ui.why = endOf(i, j) || blockOf(w.occ.get(key(i, j))) ? null : w.stepOk([], i, j); hint(endOf(i, j) ? 'Glisse pour prolonger cette ligne, ou reviens en arrière pour la raccourcir' : ui.why ? '' : 'Glisse pour dessiner', px, py); } }
    else if (MT[ui.tool]) { let [i, j] = blockAt(x, y); if (ui.tool === 'ext') { const d = w.h.dep.find(q => !q.hid && Math.abs(q.i - i) <= 1 && Math.abs(q.j - j) <= 1); if (d) { i = d.i; j = d.j; } } ui.block = [i, j]; ui.why = whyPut(ui.tool, i, j); hint(ui.why || 'Clique pour poser', px, py, !!ui.why); } else if (ui.tool === 'wagon') hint('Clique sur une ligne pour lui donner un wagon', px, py);
  }
  const ptr = new Map(); let pinch = null, pan = null, downAt = null;
  function initMap() {
    const cv = $('#ov'), at = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    cv.addEventListener('contextmenu', e => { e.preventDefault(); cancel(); });
    cv.addEventListener('wheel', e => { e.preventDefault(); const [px, py] = at(e); if (!demo) R.zoomAt(px, py, e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
    cv.addEventListener('pointerdown', e => {
      SND.init(); if (!w || demo || ui.menu || e.button === 2) return; const [px, py] = at(e), [x, y] = R.toWorld(px, py); ui.touch = e.pointerType !== 'mouse'; ui.mouse = [x, y]; try { cv.setPointerCapture(e.pointerId); } catch (z) { /* pointeur déjà relâché */ } ptr.set(e.pointerId, [px, py]); downAt = [px, py]; tip();
      if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = { d: hyp(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; ui.draft = null; pan = null; hint(); return; }
      if (e.button === 1) { pan = [px, py, 0]; return; } if (ui.tool === 'rail') { startDraft(...cell(x, y)); hoverTool(x, y, px, py); } else if (!ui.power && !ui.pick) pan = [px, py, 0];
    });
    cv.addEventListener('pointermove', e => {
      if (!w || demo) return; const [px, py] = at(e), [x, y] = R.toWorld(px, py); ui.mouse = [x, y]; if (ptr.has(e.pointerId)) ptr.set(e.pointerId, [px, py]);
      if (pinch && ptr.size >= 2) { const [a, b] = [...ptr.values()], d = hyp(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; R.pan(mx - pinch.x, my - pinch.y); R.zoomAt(mx, my, d / Math.max(20, pinch.d)); pinch = { d, x: mx, y: my }; return; }
      if (ui.draft) { moveDraft(...cell(x, y)); hoverTool(x, y, px, py); return; }
      if (pan && ptr.has(e.pointerId)) { const dx = px - pan[0], dy = py - pan[1]; pan[2] += Math.abs(dx) + Math.abs(dy); pan[0] = px; pan[1] = py; if (pan[2] > 8 && R.z > 1) R.pan(dx, dy); }
      if (ui.tool) hoverTool(x, y, px, py); if (e.pointerType === 'mouse') { const q = ui.tool || ui.power ? null : hit(x, y, true); ui.hov = q; cv.style.cursor = ui.tool || ui.power || ui.pick ? 'crosshair' : q && q.t !== 'wreck' && q.t !== 'enemy' ? 'pointer' : 'default'; tip(q ? hovTip(q) : '', e.clientX, e.clientY); }
    });
    const up = e => {
      if (!ptr.has(e.pointerId)) return; const [px, py] = at(e), [x, y] = R.toWorld(px, py); ptr.delete(e.pointerId); if (pinch) { if (!ptr.size) pinch = null; pan = null; return; } if (e.type === 'pointercancel') { ui.draft = null; pan = null; return; } if (!w) return;
      if (ui.draft) { endDraft(); return; } const moved = pan ? pan[2] > 8 && (R.z > 1 || ui.touch) : hyp(px - downAt[0], py - downAt[1]) > 14; pan = null; if (moved || e.button === 1) return;
      if (ui.power) { const p = ui.power, r = p === 'surtension' ? (q => q && q.t === 'socle' && w.s.towers[q.si] ? w.surtension(q.si) : { ok: false, reason: 'Touche une tourelle.' })(hit(x, y)) : w[p](x, y); if (r.ok) ui.power = null; else toast(r.reason || 'Pas ici.', true); refresh(); return; }
      if (ui.pick) { const q = ui.pick, r = q.k === 'aim' ? w.setAim(q.si, x, y) : w.setRally(q.si, x, y); if (r && r.ok === false) toast(r.reason || 'Trop loin.', true); else ui.pick = null; refresh(); return; }
      if (ui.tool === 'wagon') { const q = hit(x, y); if (q && q.t === 'line') addWagon(q.L); else toast('Touche une ligne de rails.', true); return; } if (MT[ui.tool]) { place(x, y); return; }
      const q = hit(x, y); if (!q) { select(null); return; } SND.sfx('click'); select(q);
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { ui.hov = null; ui.cell = null; if (!ui.draft) { ui.block = null; hint(); } tip(); });
  }

  /* ---------------- évènements : sons et messages ---------------- */
  const SN = { chain: 'tesla', zap: 'tesla', strike: 'foudre', gauss: 'gauss', ray: 'phare', flash: 'phare', kill: 'kill', build: 'build', place: 'build', sell: 'sell', unplace: 'sell', stomp: 'stomp', emerge: 'stomp', hup: 'upgrade', fini: 'coin', mun: 'coin', trouve: 'coin', fixed: 'coin', panne: 'web', renverse: 'sell', coupe: 'stomp', push: 'vapeur' }, said = {};
  const once = (k, t) => { if (!said[k]) { said[k] = 1; toast(t); } };
  function onEvent(e) {
    if (SN[e.k]) SND.sfx(SN[e.k], e.lvl);
    switch (e.k) {
      case 'fire': SND.sfx(e.type === 'gun' ? (e.lvl >= 4 && e.spec === 'B' ? 'snipe' : 'gun') : e.type === 'mortar' ? 'mortar' : 'tesla', e.lvl); break; case 'boom': SND.sfx('boom', e.big); break; case 'upgrade': SND.sfx('upgrade', e.lvl); break;
      case 'wave': SND.sfx('wave'); for (const g of w.waveDef(e.w).g) if (!said['e' + g.t]) { said['e' + g.t] = 1; toast(`${EN[g.t].name} : ${EN[g.t].tip || EN[g.t].desc}`); } break; case 'boss': SND.sfx('boss'); toast(`${EN[e.type].name}. ${EN[e.type].tip}`); break;
      case 'leak': SND.sfx('leak'); { const el = $('.vies'); el.classList.remove('hurt'); void el.offsetWidth; el.classList.add('hurt'); } break; case 'power': SND.sfx('power', e.p); break;
      case 'panne': once('panne', 'Une machine est en panne. Elle repart seule, ou tout de suite pour 10 ferraille.'); break; case 'renverse': once('renverse', 'Un wagon a été renversé dans la rue : son chargement est au sol, un Glaneur peut le reprendre.'); break; case 'coupe': once('coupe', 'Une Taupe a coupé un rail. Les wagons attendent la réparation.'); break; case 'releve': once('releve', 'Une épave oubliée s’est relevée en rats. Ramasse-les plus vite.'); break; case 'fini': once('fini', 'Pièce terminée. Un wagon doit maintenant la livrer à la tourelle.'); break;
    }
  }
  R.tonnerre = r => { if (P.pluie) SND.sfx('tonnerre', r); };

  /* ---------------- écrans ---------------- */
  const scr = h => { const s = $('#screen'); s.innerHTML = lie(h) || ''; s.classList.toggle('show', !!h); s.scrollTop = 0; tip(); };
  const DTX = { flaneur: 'Pour découvrir. Ennemis plus fragiles, 32 s entre deux vagues, épaves pendant 40 s.', veilleur: 'La nuit prévue. 27 s entre deux vagues, épaves pendant 30 s.', insomniaque: 'Rien ne pardonne. 24 s entre deux vagues, épaves pendant 24 s, pannes plus longues, gisements plus petits.', visite: 'Pour regarder, pas pour jouer. Tout est gratuit et chaque évolution est immédiate, pour regarder les formes et les effets de près.' }, NDIF = k => k === 'visite' ? 'Visite libre' : V.DIFFS[k].name;
  const VUE = { n: 'accueil', a: null }, seg = (t, L, v, d) => `<div class="seg">${L.map(([k, n]) => `<button type="button" data-${d || 'reg'}="${t}" data-v="${k}" class="${String(v) === String(k) ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  const page = (t, h, o) => `<div class="page ${(o && o.c) || ''}"><header><h2>${t}</h2><button type="button" data-x="retour">Retour</button></header>${h}</div>`;
  const ECR = {
    accueil: () => `<div class="accueil"><h1>Veilleurs <span>III</span></h1><p class="sous">Le Faubourg assiégé</p><nav><button type="button" class="cire" data-vue="nuit">Jouer la nuit</button><button type="button" data-vue="arsenal">Arsenal</button><button type="button" data-vue="betes">Bestiaire</button><button type="button" data-vue="reglages">Réglages</button></nav><p class="note">Une seule nuit, dans l’aspect prévu pour le jeu entier : quatre familles de tourelles sur sept, seize créatures, sept machines de récolte. Se joue à la souris, sur ordinateur.</p>${R.logiciel ? '<p class="note warn">Ton navigateur dessine sans la carte graphique : l’image sera moins nette et saccadée. Active l’accélération matérielle dans ses paramètres, rubrique Système.</p>' : ''}</div>`,
    nuit: () => page('Le Faubourg assiégé', `<p class="lead">Troisième nuit de pluie sur Lutèce. La Brume remonte la rue et relève ce qu’elle trouve : des rats, des machines, des hommes. Au bout du faubourg, la Lanterne brûle encore. Seize vagues avant l’aube. Personne ne te donnera d’argent : ce que tu dépenses, tu le ramasses.</p>
      <h3>Difficulté</h3><div class="dif">${Object.keys(DTX).map(k => `<button type="button" data-diff="${k}" class="${P.diff === k ? 'on' : ''}"><b>${NDIF(k)}</b><small>${DTX[k]}</small></button>`).join('')}</div>
      <h3>Doctrines, une par famille</h3><div class="docs">${FAM.map(t => { const D = DOC[t][P.doc[t]]; return `<section>${forme(t, 3)}<h4>${TW[t].name}</h4>${seg(t, ['A', 'S', 'I'].map(k => [k, DOCN[k]]), P.doc[t], 'doc')}<p><b>${D[0]}.</b> ${D[1]}</p></section>`; }).join('')}</div>
      <h3>Ce qui viendra</h3><div class="nw">${BETES.map(t => `<span data-e="${t}"><span class="ic be-${t}"></span></span>`).join('')}</div>
      <div class="row" style="justify-content:center;margin-top:22px"><button type="button" class="cire go" style="flex:none" data-x="jouer">Allumer la Lanterne</button></div>`),
    arsenal: a => { const f = a || 'gun', T = TW[f], c = (l, s) => { const F = V.form(f, l, s), n = l <= 3 ? T.lv[l - 1] : T.spec[s].lv[l - 4]; return `<article>${forme(f, l, s)}<div><div class="rg">Rang ${ROM[l]}</div><h4>${esc(F.name)}</h4><p>${esc(F.desc || (l === 1 ? T.role + '.' : l === 2 ? 'Plus forte et plus rapide.' : 'Dernière forme commune, avant le choix d’une voie.'))}</p><div>${cost(V3.towerCost(f, l, s))}</div></div></article>`; };
      return page('Arsenal', `<div class="onglets">${FAM.map(t => `<button type="button" data-vue="arsenal" data-arg="${t}" class="${t === f ? 'on' : ''}">${TW[t].name}</button>`).join('')}</div><p class="lead" style="margin-top:12px">${T.desc}</p><div class="arbre">${[1, 2, 3].map(l => c(l)).join('')}${['A', 'B'].map(z => `<div class="voie">Voie ${z} : ${T.spec[z].title}</div>` + [4, 5, 6].map(l => c(l, z)).join('')).join('')}</div>`); },
    betes: () => page('Bestiaire', `<div class="betes">${BETES.map(t => `<article><span class="ic be-${t}"></span><div><h4>${EN[t].name}</h4><p>${esc(EN[t].desc)}</p><p>${esc(EN[t].tip)}</p></div></article>`).join('')}</div>`),
    reglages: () => page('Réglages', `<div class="fond"><div class="regl"><label>Volume<input type="range" id="vol" min="0" max="1" step="0.05" value="${P.vol}"></label>${[['musique', 'Musique'], ['pluie', 'Bruit de la pluie et de l’orage'], ['secousse', 'Secousses de l’image'], ['eclairs', 'Éclairs de l’orage'], ['sang', 'Sang']].map(([k, n]) => `<div class="l"><span>${n}</span>${seg(k, [['true', 'Oui'], ['false', 'Non']], P[k])}</div>`).join('')}<div class="l"><span>Netteté de l’image</span>${seg('net', [['auto', 'Automatique'], ['fine', 'Fine'], ['legere', 'Légère']], P.net)}</div><div class="l"><span>Affichage</span><button type="button" data-x="plein">Plein écran</button></div></div>
      <h3>Touches</h3><p class="dim" style="margin-bottom:8px">Clique sur une touche, puis appuie sur la nouvelle.</p><div class="keys">${KEYDEF.map(([a, , n]) => `<div><span>${n}</span><button type="button" data-key="${a}">${kn(a)}</button></div>`).join('')}</div></div>`),
    pause: () => `<div class="page sm"><div class="fond"><h2 style="font-size:46px">Pause</h2><nav style="display:grid;gap:6px;margin-top:14px">${[['x', 'reprendre', 'Reprendre', 'cire'], ['vue', 'betes', 'Bestiaire', ''], ['vue', 'arsenal', 'Arsenal', ''], ['vue', 'reglages', 'Réglages et touches', ''], ['x', 'quitter', 'Abandonner la nuit', '']].map(([k, v, n, c]) => `<button type="button" class="${c}" style="font:700 24px/1.1 var(--titre);min-height:48px" data-${k}="${v}">${n}</button>`).join('')}</nav></div></div>`,
  };
  function voir(n, a, garde) { const y = $('#screen').scrollTop; VUE.n = n; VUE.a = a; ui.menu = true; B.classList.toggle('titre', !w); B.classList.toggle('lecture', n !== 'accueil'); scr(ECR[n](a)); if (garde) $('#screen').scrollTop = y; if (!w && !demo) vitrine(); }
  function retour() { if (VUE.n === 'pause') reprendre(); else voir(w ? 'pause' : 'accueil'); }
  function reprendre() { ui.menu = false; B.classList.remove('lecture', 'titre', 'aube'); scr(''); buildTools(); layout(); refresh(); }
  const menu = () => { if (w && !endT) voir('pause'); };
  function home() { w = null; B.classList.remove('aube'); SND.ambient(P.pluie); R.leveJour = false; ui.gris = 0; voir('accueil'); layout(); }
  function start() {
    demo = null; w = new V3.World3(P.diff === 'visite' ? 'flaneur' : P.diff, P.doc, { headless: false }); w.libre = P.diff === 'visite'; w.fx = w.fx || []; w.fx.length = 0; Object.assign(ui, { tool: null, sel: null, draft: null, hov: null, power: null, pick: null, ghost: null, ghostS: null, auto: false, speed: 1, step: 0, gris: 0, muet: false }); for (const k in said) delete said[k]; shown = shownTop = ''; endT = 0; acc = 0; R.leveJour = false; R.reset(); R.z = 1; R.cx = 800; R.cy = 294; togglePause(false); SND.init(); SND.ambient(P.pluie); reprendre();
  }
  function finish() {
    const s = w.s, h = w.h, win = s.status === 'won', st = !win ? 0 : s.lives >= 20 ? 3 : s.lives >= 10 ? 2 : 1, sc = w.sceau(), rp = w.report(), T = s.towers.filter(Boolean).sort((a, b) => b.dmg - a.dmg), tot = T.reduce((a, t) => a + t.dmg, 0) || 1, sec = r0(s.t), min = Math.floor(sec / 60) + ' min ' + String(sec % 60).padStart(2, '0');
    ui.menu = true; VUE.n = 'fin'; B.classList.add('lecture'); scr(`<div class="page sm"><div class="fond"><h2 style="font-size:50px">${win ? 'L’aube se lève' : 'La Lanterne s’est éteinte'}</h2><p class="lead">${NDIF(w.libre ? 'visite' : s.diff)}. ${win ? s.lives + ' lumière' + (s.lives > 1 ? 's gardées' : ' gardée') : 'Tombée à la vague ' + s.wave}, en ${min}.</p>${win ? `<div class="stars">${'★'.repeat(st)}<i>${'★'.repeat(3 - st)}</i></div>` : ''}
      <h3>La récolte</h3><table><tr><td>Ateliers au travail</td><td>${r0(100 * w.rendement())} % du temps${sc ? ', sceau ' + { or: 'd’or', argent: 'd’argent', bronze: 'de bronze' }[sc] : ''}</td></tr><tr><td>Épaves ramassées</td><td>${r0(h.got)} sur ${r0(h.got + h.lost)}</td></tr><tr><td>Relevés en rats</td><td>${h.revive}</td></tr><tr><td>Acier, bronze, fioles produits</td><td>${r0(h.made.a)}, ${r0(h.made.b)}, ${h.made.v}</td></tr><tr><td>Pièces livrées</td><td>${h.jobsDone}</td></tr></table>
      <h3>La défense</h3><table><tr><th>Tourelle</th><th>Rang</th><th>Abattus</th><th>Part des dégâts</th></tr>${T.slice(0, 8).map(t => `<tr><td>${TW[t.type].name}</td><td>${ROM[t.lvl]}</td><td>${t.kills}</td><td>${r0(100 * t.dmg / tot)} %</td></tr>`).join('')}</table>
      <div class="row"><button type="button" class="cire" data-x="encore">Rejouer cette nuit</button><button type="button" data-x="changer">Changer de réglages</button><button type="button" data-x="quitter">Titre</button></div>
      <h3>Rapport à coller dans notre conversation</h3><textarea id="rep" readonly></textarea><div class="row"><button type="button" data-x="copier">Copier le rapport</button></div></div></div>`); $('#rep').value = rp;
  }
  function initScreens() {
    $('#screen').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; SND.init(); SND.sfx('click'); const d = b.dataset;
      if (d.vue) voir(d.vue, d.arg || null, d.vue === VUE.n); else if (d.diff) { P.diff = d.diff; save(); voir('nuit', null, true); } else if (d.doc) { P.doc[d.doc] = d.v; save(); voir('nuit', null, true); }
      else if (d.reg) { P[d.reg] = d.v === 'true' ? true : d.v === 'false' ? false : d.v; save(); applique(); voir('reglages', null, true); } else if (d.key) { ui.cap = d.key; b.textContent = '…'; }
      else if (d.x === 'retour') retour(); else if (d.x === 'jouer' || d.x === 'encore') start(); else if (d.x === 'reprendre') reprendre(); else if (d.x === 'quitter') home(); else if (d.x === 'changer') { w = null; B.classList.remove('aube'); R.leveJour = false; ui.gris = 0; voir('nuit'); layout(); }
      else if (d.x === 'plein') { const el = document.documentElement; try { (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen()).catch(() => { b.textContent = 'Indisponible ici'; }); } catch (z) { b.textContent = 'Indisponible ici'; } }
      else if (d.x === 'copier') { const t = $('#rep'), ok = () => { b.textContent = 'Copié'; }, ko = () => { t.focus(); t.select(); b.textContent = 'Sélectionné : fais Copier'; }; try { navigator.clipboard.writeText(t.value).then(ok, ko); } catch (z) { ko(); } }
    });
    $('#screen').addEventListener('input', e => { if (e.target.id === 'vol') { P.vol = +e.target.value; save(); applique(); } });
  }

  /* ---------------- derrière l'écran titre : une nuit qui se joue seule ---------------- */
  const ligne = (...P2) => { const L = [P2[0]]; for (let n = 1; n < P2.length; n++) { let [i, j] = P2[n - 1]; const [a, b] = P2[n]; while (i !== a || j !== b) { i += Math.sign(a - i); j += Math.sign(b - j); L.push([i, j]); } } return L; };
  function vitrine() {
    const d = demo = new V3.World3('veilleur', { gun: 'A', mortar: 'A', tesla: 'A', phare: 'A' }, { headless: false }), s = d.s, h = d.h; d.hpK = 2.6; const plein = () => { s.scrap = 1e5; h.a = h.b = 1e5; h.v = 99; }; plein();
    [['glan', 10, 14], ['ext', 30, 19], ['glan', 19, 13], ['ext', 23, 9], ['forge', 22, 14], ['fond', 18, 19], ['manu', 19, 11], ['capt', 22, 6], ['glan', 11, 5]].forEach(q => { plein(); d.put(...q); });
    [ligne([11, 16], [11, 18], [22, 18]), ligne([29, 20], [24, 20], [24, 19]), ligne([24, 11], [24, 16])].forEach(L => { plein(); d.lay(L); });
    [[0, 'gun', 6, 'A'], [1, 'mortar', 5, 'B'], [2, 'tesla', 3], [3, 'gun', 4, 'B'], [4, 'mortar', 2], [5, 'tesla', 6, 'A'], [6, 'phare', 5, 'A'], [7, 'gun', 5, 'A'], [8, 'mortar', 6, 'A'], [9, 'gun', 6, 'B'], [10, 'tesla', 5, 'B'], [11, 'phare', 4, 'A']].forEach(([si, t, l, z]) => { plein(); d.build(si, t); for (let k = 1; k < l; k++) d.raise(si, k >= 3 ? z : undefined); });
    h.mach.forEach(m => { if (m.type !== 'depot') m.lvl = 2 + (m.id % 2); }); s.wave = 3; d.start(); s.next = 0.5; for (let i = 0; i < 60 * 16; i++) d.step(1 / 60); d.fx.length = 0; R.reset(); demo.t = 0; ui.muet = true;
  }
  const VUES = [[620, 380], [860, 500], [1160, 330], [1330, 560], [980, 300]];
  function joueVitrine(dt) {
    const d = demo, s = d.s; d.t += dt; s.lives = 20; acc += Math.min(dt, 0.05); while (acc >= 1 / 60) { acc -= 1 / 60; d.step(1 / 60); } if (s.next != null && s.next > 6) s.next = 6; if (d.canCall() && s.enemies.length < 7 && s.wave < s.n) d.callWave(); for (const e of d.fx) R.event(e, d); d.fx.length = 0; if (s.status !== 'run' || (s.wave >= s.n && !s.enemies.length)) { demo = null; vitrine(); return; }
    const u = d.t / 26, i = Math.floor(u) % VUES.length, k = u % 1, e = k * k * (3 - 2 * k), a = VUES[i], b = VUES[(i + 1) % VUES.length]; R.z = Math.min(R.zmax, Math.max(1.25, 1.5 / R.fit)); R.view(); R.cx = a[0] + (b[0] - a[0]) * e - (innerWidth > 900 ? innerWidth * 0.17 / R.s : 0); R.cy = (a[1] + (b[1] - a[1]) * e) * 0.75; R.view();
  }

  /* ---------------- branchements ---------------- */
  function wire() {
    document.addEventListener('click', e => { const b = e.target.closest('#side [data-a], #tools [data-a]'); if (b && w) { SND.init(); act(b.dataset.a, b.dataset); } const s = e.target.closest('#bSpeed button'); if (s && w) { setSpeed(+s.dataset.s); SND.sfx('click'); } });
    $('#side').addEventListener('pointerdown', () => { freeze = 1; }); addEventListener('pointerup', () => { if (freeze) setTimeout(() => { freeze = 0; }, 30); }); addEventListener('pointercancel', () => { freeze = 0; });
    $('#side').addEventListener('pointerover', e => { const b = e.target.closest('[data-a=build]'); ui.ghost = b ? b.dataset.t : null; const q = e.target.closest('[data-e]'); if (e.pointerType === 'mouse') tip(q ? enemyTip(q.dataset.e, q.dataset.hp) : b && ui.sel && ui.sel.t === 'socle' ? famTip(b.dataset.t, ui.sel.si) : '', $('#side').getBoundingClientRect().left - 340, e.clientY - 30); }); $('#side').addEventListener('pointerleave', () => { ui.ghost = null; tip(); });
    $('#screen').addEventListener('pointerover', e => { const q = e.target.closest('[data-e]'); if (e.pointerType === 'mouse') tip(q ? enemyTip(q.dataset.e) : '', e.clientX, e.clientY); });
    $('#top').addEventListener('pointerover', e => { const q = e.target.closest('[data-tip]'); if (e.pointerType === 'mouse') tip(q ? q.dataset.tip : '', e.clientX, e.clientY); }); $('#top').addEventListener('pointerleave', () => tip());
    $('#tools').addEventListener('pointerover', e => { const b = e.target.closest('[data-a]'); if (e.pointerType !== 'mouse') return; const a = b && b.dataset.a; tip(!a ? '' : a === 'rail' ? '<b>Rail</b><br>Case par case. La rue se traverse tout droit (8 ferraille le passage).' : a === 'wagon' ? '<b>Wagon</b><br>Donne un wagon à une ligne. Un wagon libre part d’abord, sinon tu en achètes un.' : a.startsWith('pw:') ? `<b>${V.POWERS[a.slice(3)].name}</b><br>${V.POWERS[a.slice(3)].desc} Coûte une fiole.` : `<b>${MT[a].name}</b><br>${MT[a].role}`, e.clientX, e.clientY - 70); }); $('#tools').addEventListener('pointerleave', () => tip());
    $('#frise').addEventListener('pointermove', e => { if (!w) return; const b = e.currentTarget.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; const q = marks.find(m => m[3] != null && x >= m[3] && x <= m[4] && y >= m[5] && y <= m[6]) || marks.find(m => Math.abs(m[0] - x) < 5); tip(!q ? '' : q[1].k === 'vague' ? `<b>Vague ${q[1].w}</b> dans ${Math.ceil(q[1].t)} s<br>${w.wavePreview(q[1].w).map(z => z.n + ' ' + EN[z.t].name).join(', ')}` : `<b>${q[2]}</b> dans ${Math.ceil(q[1].t)} s`, e.clientX, e.clientY); }); $('#frise').addEventListener('pointerleave', () => tip());
    $('#bCall').addEventListener('click', () => w && act('call')); $('#iAuto').addEventListener('change', () => { ui.auto = $('#iAuto').checked; $('#iAuto').blur(); }); $('#bPause').addEventListener('click', () => w && act('pause')); $('#bMenu').addEventListener('click', () => w && menu());
    addEventListener('keydown', e => {
      const k = e.key.toLowerCase(); if (ui.cap) { e.preventDefault(); if (k !== 'escape' && !['shift', 'control', 'alt', 'altgraph', 'meta', 'dead'].includes(k)) { const o = actOf(k); if (o && o !== ui.cap) P.keys[o] = keyOf(ui.cap); P.keys[ui.cap] = k; save(); } ui.cap = null; voir('reglages', null, true); return; }
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'TEXTAREA') return; if (k === 'escape') { if (ui.menu) { if (VUE.n !== 'accueil' && VUE.n !== 'fin') retour(); } else if (w && !cancel()) menu(); return; } if (ui.menu || !w) return;
      const a = actOf(k) || (/^Digit\d$/.test(e.code || '') ? actOf(e.code.slice(5)) : null); if (a) { e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); act(a); }
    });
    addEventListener('resize', layout); document.addEventListener('visibilitychange', () => { if (document.hidden && w && w.s.status === 'run' && !ui.menu) togglePause(true); });
  }
  function layout() {
    const W = innerWidth, H = innerHeight; let p; R.libre = !w; if (!w || B.classList.contains('aube')) p = { l: 0, r: 0, t: 0, b: 0 }; else { const g = s => $(s).getBoundingClientRect(), a = g('#side'), f = g('#frise'), t = g('#tools'), bas = a.width > W * 0.9; p = { l: 0, r: bas ? 0 : a.width, t: f.bottom - 4, b: H - t.top - 6 }; }
    R.resize(W, H, Math.min(2, devicePixelRatio || 1), p);
  }

  /* ---------------- boucle ---------------- */
  const plein = () => { w.s.scrap = w.cap('f'); w.h.a = w.cap('a'); w.h.b = w.cap('b'); w.h.v = w.cap('v'); };
  function advance(dt) {
    if (w.libre) plein();
    if (!ui.paused && !ui.menu) { acc += dt * ui.speed; let n = 0; while (acc >= 1 / 60 && n++ < 12) { acc -= 1 / 60; w.step(1 / 60); if (ui.auto && w.s.status === 'run' && w.s.wave > 0 && w.s.wave < w.s.n && w.canCall()) w.callWave(); } if (n >= 12) acc = 0; }
    if (w.fx.length) { for (const e of w.fx) { R.event(e, w); onEvent(e); } w.fx.length = 0; }
    while (ui.step < GUIDE.length - 1 && GUIDE[ui.step].ok()) { ui.step++; if (P.guide) SND.sfx('coin'); }
    const g = P.guide && !endT && GUIDE[ui.step]; R.pin = g && g.pin && !ui.sel && !ui.draft ? g.pin() : null; R.way = g && g.way && !ui.sel ? g.way : null; ui.guideDep = !!(g && w.s.status === 'prep');
    if (w.s.status === 'won' || w.s.status === 'lost') { if (w.s.status === 'lost') ui.gris = Math.min(1, (ui.gris || 0) + dt * 0.7); if (!endT) { const gagne = w.s.status === 'won'; endT = gagne ? 6.4 : 2.6; if (gagne) { R.leveJour = true; SND.ambient(false); ui.sel = null; ui.tool = ui.draft = ui.power = null; ui.muet = true; B.classList.add('aube'); } SND.sfx(gagne ? 'win' : 'lose'); } else if (!ui.menu && (endT -= dt) <= 0) { endT = 1; finish(); } }
  }
  // à la victoire, le pupitre s'efface et la rue prend tout l'écran
  function plan(dt) { if (!R.leveJour || !w) return; const k = Math.exp(-dt * 1.1); for (const c in R.pad) R.pad[c] *= k; R.z += (1 - R.z) * (1 - k); R.view(); }
  function fantome() {
    ui.ghostS = null; if (ui.menu) return; if (ui.sel && ui.sel.t === 'socle' && !w.s.towers[ui.sel.si] && ui.ghost) { const [x, y, t] = SOC[ui.sel.si], n = V.nearest(w.paths[0], x, y), q = V.at(w.paths[0], n.s); ui.ghostS = { t: 'tour', type: ui.ghost, x, y, z: t === 'b' ? 0.46 : 0, a: Math.atan2(q.y - y, q.x - x), ok: w.can(V3.towerCost(ui.ghost, 1)) }; }
    else if (ui.tool && MT[ui.tool] && ui.block) ui.ghostS = { t: 'mach', type: ui.tool, x: V3.mid(ui.block[0]), y: V3.mid(ui.block[1]), ok: !ui.why };
  }
  function regime(dt) {   // baisse la finesse de l'image si l'ordinateur peine
    if (P.net !== 'auto' || document.hidden || regime.fige) return; regime.n = (regime.n || 0) + 1; regime.t = (regime.t || 0) + dt; if (regime.n < 70 && regime.t < 2.4) return; const m = regime.t / regime.n; regime.n = regime.t = 0;
    if (regime.av) { const mieux = m < regime.av * 0.9; regime.av = 0; if (!mieux) { R.qa = regime.q0; regime.fige = 1; layout(); return; } }   // baisser n'a rien changé : le frein est ailleurs, on rend la finesse
    if (m > 0.027 && R.qa > 0.5) { if (m > 0.05 || ++lentes >= 2) { lentes = 0; regime.av = m; regime.q0 = R.qa; R.qa = Math.max(0.5, R.qa * (m > 0.05 ? 0.7 : 0.82)); layout(); } } else lentes = 0;
  }
  function loop(now) {
    requestAnimationFrame(loop); const brut = Math.min(1, (now - last) / 1000 || 0), dt = Math.min(0.1, brut); last = now; if (window.__v3.stop) return; regime(brut);
    if (demo && !w) { joueVitrine(dt); if (demo) R.draw(demo, ui, dt, dt); return; } if (!w) return;
    R.pause = ui.paused; advance(dt); if (!w) return; plan(dt); fantome(); R.draw(w, ui, ui.paused || (ui.menu && VUE.n !== 'fin') ? 0 : dt, dt); slow += dt; if (slow > 0.16) { slow = 0; refresh(); frise(); }
  }
  window.__v3.tick = (dt, n) => { for (let k = 0; k < (n || 1) && w; k++) advance(dt); };
  window.__v3.image = (dt, n) => { for (let k = 0; k < (n || 1); k++) { if (demo && !w) { joueVitrine(dt); if (demo) R.draw(demo, ui, dt, dt); } else if (w) { R.pause = ui.paused; advance(dt); plan(dt); fantome(); R.draw(w, ui, ui.paused || (ui.menu && VUE.n !== 'fin') ? 0 : dt, dt); } } refresh(); if (w) frise(); };
  Object.assign(window.__v3, { act, start, voir, select, layout, refresh, menu, get demo() { return demo; } });
  async function boot() {
    const fin = () => { $('#chargement').classList.add('fini'); setTimeout(() => $('#chargement').remove(), 1000); }, dire = t => { $('#chTxt').textContent = t; };
    let ok = false; try { ok = R.init($('#gl'), $('#ov')); } catch (e) { console.error(e); } if (!ok) { dire('Ce navigateur ne peut pas afficher le jeu : il lui faut WebGL 2. Essaie avec une version récente de Chrome, Edge ou Firefox, sur ordinateur.'); $('#chBar').parentNode.remove(); return; }
    $('#gl').addEventListener('webglcontextlost', e => { e.preventDefault(); window.__v3.stop = true; if (w) ui.paused = true; scr('<div class="page sm"><div class="fond"><h2>L’image s’est arrêtée</h2><p class="lead">La carte graphique a coupé le dessin. Recharge la page pour reprendre une nuit.</p></div></div>'); });
    applique(); try { await R.charge(k => { $('#chBar').style.width = r0(k * 94) + '%'; }); } catch (e) { console.error(e); dire('Une image n’est pas arrivée. Recharge la page.'); return; }
    dire('La Brume se lève'); $('#chBar').style.width = '100%'; await new Promise(r => setTimeout(r, 30)); buildTools(); initMap(); initScreens(); wire(); B.classList.remove('charge'); home(); window.__v3.pret = true; requestAnimationFrame(loop); fin();
  }
  boot();
})();
