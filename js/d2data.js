/* ==========================================================================
   VEILLEURS II · données : machines, Brume, brevets, nuits
   ========================================================================== */
var VDATA = (function () {
  'use strict';
  const RT = [0, 110, 150, 200, 260, 330];             // paliers de portée
  const RT_NAMES = ['', 'courte', 'moyenne', 'longue', 'très longue', 'extrême'];
  const DIST = [60, 100, 140, 180];                   // classes de socles
  const DIST_NAMES = ['Près', 'Moyen', 'Loin', 'Très loin'];
  const DMG = {
    B: { name: 'Balistique', res: 'Blindage', color: '#e8b04a' },
    E: { name: 'Électrique', res: 'Isolation', color: '#7fe7ff' },
    T: { name: 'Thermique', res: 'Réfractaire', color: '#ff8a4c' },
    C: { name: 'Chimique', res: 'Étanchéité', color: '#b6f05a' },
  };

  /* ------------------------------------------------------------------------
     MACHINES : N1-N3 puis voie A ou B, rangs 4-5-6 (6 = légendaire, brevet requis)
     rt = palier de portée. Chaque rang garde tout ce que le précédent savait faire.
     ------------------------------------------------------------------------ */
  const TOWERS = {
    gun: {
      name: 'Mitrailleuse', dmg: 'B', air: true, modes: ['first', 'last', 'strong', 'near'],
      role: 'Tir rapide sur une cible, sol et air',
      desc: 'Une rafale continue sur une seule cible, au sol comme en l’air. La voie Puissance de feu noie les essaims sous le plomb mais bute sur le blindage ; la voie Précision perce les cuirasses mais tire lentement.',
      good: ['vespere', 'rat', 'automate', 'corsaire', 'dirigeable'], bad: ['scaph', 'cuirassier', 'spectre', 'nuee', 'gargouille'],
      lv: [
        { name: 'Tourelle', cost: 90, beh: 'bullet', dmg: 6, cd: 0.32, rt: 2 },
        { name: 'Tourelle jumelée', cost: 110, beh: 'bullet', dmg: 8, cd: 0.25, rt: 2 },
        { name: 'Gatling', cost: 170, beh: 'bullet', dmg: 11, cd: 0.17, rt: 2 },
      ],
      spec: {
        A: { title: 'Puissance de feu', col: '#ff8a3d', lv: [
          { name: 'Mitrailleuse lourde', cost: 250, beh: 'bullet', dmg: 15, cd: 0.15, rt: 2, desc: 'Un déluge de plomb : idéal contre les essaims et les volants, mais le blindage l’arrête.' },
          { name: 'Canon-revolver', cost: 350, beh: 'bullet', dmg: 21, cd: 0.13, rt: 2, burn: 8, desc: 'Balles chauffées à blanc : elles brûlent (8 dégâts/s), ce qui entame un peu les blindés.' },
          { name: 'Orgue de feu', cost: 520, beh: 'bullet', dmg: 26, cd: 0.11, rt: 3, burn: 12, volley: { every: 7, dur: 1.5 }, desc: 'Douze canons en orgue : portée longue, balles brûlantes, et toutes les 7 s une salve à cadence double.' },
        ] },
        B: { title: 'Précision', col: '#5fe3ff', lv: [
          { name: 'Fusil à aiguilles', cost: 250, beh: 'sniper', dmg: 100, cd: 1.4, rt: 4, crit: 0.25, pen: 0.15, sight: true, desc: 'Très longue portée, aiguilles qui percent 15 % du blindage, un tir sur quatre double ses dégâts, voit les furtifs.' },
          { name: 'Canon de Gauss', cost: 350, beh: 'sniper', dmg: 135, cd: 1.4, rt: 4, crit: 0.25, pen: 0.2, sight: true, pierce: 3, desc: 'Le trait traverse jusqu’à 3 ennemis alignés (−20 % à chaque traversée).' },
          { name: 'Canon foudroyant', cost: 520, beh: 'sniper', dmg: 185, cd: 1.4, rt: 5, crit: 0.3, pen: 0.25, sight: true, pierce: 4, execute: 0.12, desc: 'Portée extrême, traverse 4 ennemis, et achève net tout ennemi ordinaire sous 12 % de vie.' },
        ] },
      },
    },
    mortar: {
      name: 'Mortier', dmg: 'B', air: false, modes: ['first', 'strong', 'near'], minRange: 60,
      role: 'Obus en zone, sol seulement, angle mort',
      desc: 'Des obus en cloche qui frappent un groupe. Lent, aveugle aux volants, et il ne peut pas tirer à moins de 60 pas : sur un socle « Près », la portion de rue la plus proche lui échappe.',
      good: ['rat', 'automate', 'escarbille', 'taupe', 'forgeron'], bad: ['vespere', 'spectre', 'corsaire', 'nuee', 'gargouille'],
      lv: [
        { name: 'Mortier', cost: 100, beh: 'shell', dmg: 30, cd: 2.5, rt: 3, splash: 48 },
        { name: 'Mortier renforcé', cost: 130, beh: 'shell', dmg: 48, cd: 2.4, rt: 3, splash: 52 },
        { name: 'Obusier', cost: 180, beh: 'shell', dmg: 72, cd: 2.3, rt: 3, splash: 56 },
      ],
      spec: {
        A: { title: 'Incendie', col: '#ff5a2c', lv: [
          { name: 'Bombarde incendiaire', cost: 250, beh: 'shell', dmg: 80, cd: 2.2, rt: 3, splash: 58, fire: { dps: 24, dur: 3, r: 50 }, desc: 'L’obus laisse une flaque de feu (24 dégâts/s pendant 3 s).' },
          { name: 'Grande Bombarde', cost: 350, beh: 'shell', dmg: 104, cd: 2.1, rt: 3, splash: 62, fire: { dps: 36, dur: 4, r: 58 }, desc: 'La gueule de dragon embrase la rue (36 dégâts/s pendant 4 s).' },
          { name: 'Gueule de Vulcain', cost: 520, beh: 'shell', dmg: 140, cd: 2.0, rt: 4, splash: 66, fire: { dps: 52, dur: 5, r: 66 }, desc: 'Une forge à canon : très longue portée, flaques de 52 dégâts/s pendant 5 s.' },
        ] },
        B: { title: 'Démesure', col: '#f3c969', lv: [
          { name: 'Batterie à grappe', cost: 250, beh: 'shell', dmg: 76, cd: 2.3, rt: 3, splash: 56, cluster: { n: 4, dmg: 34, r: 40 }, desc: 'Chaque obus s’ouvre en 4 bombettes autour de l’impact.' },
          { name: 'Columbiad', cost: 370, beh: 'shell', dmg: 160, cd: 2.3, rt: 4, splash: 84, cluster: { n: 6, dmg: 40, r: 44 }, stun: 0.5, desc: 'Le canon de Jules Verne : obus énorme, 6 bombettes, onde de choc qui étourdit.' },
          { name: 'Canon de la Lune', cost: 540, beh: 'shell', dmg: 240, cd: 2.3, rt: 5, splash: 100, cluster: { n: 8, dmg: 44, r: 48 }, stun: 0.8, desc: 'Il visait la Lune : portée extrême, 8 bombettes, choc de 0,8 s.' },
        ] },
      },
    },
    tesla: {
      name: 'Bobine Tesla', short: 'Tesla', dmg: 'E', air: false, modes: ['first', 'strong', 'near'],
      role: 'Arc en chaîne, portée courte, sol seulement',
      desc: 'L’arc saute d’ennemi en ennemi et ignore le blindage, mais la portée est courte (elle veut un socle « Près ») et il reste au sol : les volants lui échappent. Le goudron et les spectres l’isolent.',
      good: ['scaph', 'cuirassier', 'rat', 'automate', 'taupe'], bad: ['goudron', 'spectre', 'vespere', 'gargouille', 'nuee'],
      lv: [
        { name: 'Bobine', cost: 110, beh: 'chain', dmg: 18, cd: 1.3, rt: 1, jumps: 2 },
        { name: 'Double bobine', cost: 130, beh: 'chain', dmg: 25, cd: 1.2, rt: 1, jumps: 3 },
        { name: 'Tour de Tesla', cost: 180, beh: 'chain', dmg: 34, cd: 1.1, rt: 1, jumps: 4 },
      ],
      spec: {
        A: { title: 'Champ', col: '#7fa8ff', lv: [
          { name: 'Cage de Faraday', cost: 260, beh: 'chain', dmg: 34, cd: 1.0, rt: 1, jumps: 4, field: 10, slow: 0.2, desc: 'Un champ permanent : 14 dégâts/s et −20 % de vitesse à portée, en plus de l’arc.' },
          { name: 'Orage artificiel', cost: 370, beh: 'chain', dmg: 40, cd: 0.95, rt: 1, jumps: 5, field: 16, slow: 0.25, strike: { dmg: 200, every: 3, n: 1 }, desc: 'Champ de 16/s, et la foudre frappe le plus solide toutes les 3 s (200).' },
          { name: 'Œil du cyclone', cost: 540, beh: 'chain', dmg: 48, cd: 0.9, rt: 2, jumps: 6, field: 22, slow: 0.3, strike: { dmg: 280, every: 2.5, n: 2 }, desc: 'Portée moyenne, champ de 22/s, deux éclairs de 280 toutes les 2,5 s.' },
        ] },
        B: { title: 'Arc', col: '#c48cff', lv: [
          { name: 'Arc voltaïque', cost: 260, beh: 'chain', dmg: 38, cd: 1.0, rt: 1, jumps: 7, stun: 0.25, desc: '7 rebonds, chaque coup étourdit 0,25 s.' },
          { name: 'Foudre en boule', cost: 370, beh: 'chain', dmg: 44, cd: 0.95, rt: 1, jumps: 8, stun: 0.3, ball: { dps: 80, r: 50, life: 3, every: 2.8, speed: 80 }, desc: 'Garde son arc et lâche une boule de foudre qui remonte la rue (80/s).' },
          { name: 'Couronne de Tesla', cost: 540, beh: 'chain', dmg: 52, cd: 0.9, rt: 2, jumps: 10, stun: 0.35, ball: { dps: 110, r: 58, life: 4, every: 2.4, speed: 80 }, desc: 'Portée moyenne, 10 rebonds, boules de 110/s toutes les 2,4 s.' },
        ] },
      },
    },
    cryo: {
      name: 'Cryogène', dmg: 'T', air: true, modes: null,
      role: 'Ralentit tout autour de lui',
      desc: 'Une impulsion de froid ralentit tout ce qui passe, volants compris. Peu de dégâts : elle rend les autres machines meilleures.',
      good: ['corsaire', 'rat', 'nuee', 'spectre', 'escarbille'], bad: ['titan', 'goudron'],
      lv: [
        { name: 'Condenseur', cost: 90, beh: 'pulse', dmg: 4, cd: 1.8, rt: 1, slow: 0.28, slowT: 1.6 },
        { name: 'Double condenseur', cost: 110, beh: 'pulse', dmg: 6, cd: 1.7, rt: 1, slow: 0.34, slowT: 1.7 },
        { name: 'Tour frigorifique', cost: 160, beh: 'pulse', dmg: 9, cd: 1.6, rt: 1, slow: 0.4, slowT: 1.8 },
      ],
      spec: {
        A: { title: 'Gel', col: '#d9f3ff', lv: [
          { name: 'Zéro absolu', cost: 240, beh: 'pulse', dmg: 10, cd: 1.5, rt: 1, slow: 0.45, slowT: 1.9, freeze: { every: 4, dur: 1.0 }, shatter: 0.4, desc: 'Une impulsion sur quatre gèle sur place 1 s ; les gelés prennent +40 % de dégâts balistiques.' },
          { name: 'Hiver éternel', cost: 340, beh: 'pulse', dmg: 12, cd: 1.4, rt: 1, slow: 0.5, slowT: 2.0, freeze: { every: 3, dur: 1.3 }, shatter: 0.6, desc: 'Gel une impulsion sur trois (1,3 s), +60 % de dégâts balistiques sur les gelés.' },
          { name: 'Cœur de l’hiver', cost: 500, beh: 'pulse', dmg: 14, cd: 1.3, rt: 2, slow: 0.55, slowT: 2.1, freeze: { every: 2, dur: 1.5 }, shatter: 0.8, frail: 0.15, desc: 'Portée moyenne, gel une impulsion sur deux ; les gelés prennent +15 % de tous les dégâts et +80 % des balles.' },
        ] },
        B: { title: 'Glace vive', col: '#5fe0c8', lv: [
          { name: 'Canon à glace', cost: 240, beh: 'icicle', dmg: 36, cd: 1.0, rt: 3, slow: 0.4, slowT: 1.6, pierce: 3, desc: 'Des stalactites qui transpercent 3 ennemis et les ralentissent, à longue portée.' },
          { name: 'Canon-blizzard', cost: 340, beh: 'icicle', dmg: 44, cd: 0.9, rt: 3, slow: 0.45, slowT: 1.7, pierce: 4, burst: { every: 3, cone: 0.6, r: 170, dmg: 36, slow: 0.55 }, desc: 'Garde ses stalactites et souffle un cône de blizzard toutes les 3 s.' },
          { name: 'Avalanche', cost: 500, beh: 'icicle', dmg: 54, cd: 0.8, rt: 4, slow: 0.5, slowT: 1.8, pierce: 6, burst: { every: 2, cone: 0.7, r: 220, dmg: 44, slow: 0.6 }, desc: 'Très longue portée, transperce 6 ennemis, blizzard toutes les 2 s.' },
        ] },
      },
    },
    phare: {
      name: 'Phare', dmg: 'T', air: true, modes: ['first', 'strong', 'near'],
      role: 'Lumière : révèle et expose',
      desc: 'La lumière révèle les furtifs et expose tout ce qu’elle touche : chaque ennemi éclairé subit plus de dégâts de toutes les machines.',
      good: ['rodeur', 'spectre', 'saboteur', 'dirigeable'], bad: ['nuee', 'rat', 'escarbille'],
      lv: [
        { name: 'Réverbère', cost: 80, beh: 'ray', dmg: 6, cd: 1.0, rt: 2, targets: 1, light: 120, expose: 0.1 },
        { name: 'Double réverbère', cost: 100, beh: 'ray', dmg: 7, cd: 0.9, rt: 2, targets: 2, light: 135, expose: 0.13 },
        { name: 'Phare', cost: 150, beh: 'ray', dmg: 9, cd: 0.85, rt: 2, targets: 2, light: 155, expose: 0.16, sweep: 6 },
      ],
      spec: {
        A: { title: 'Faisceau', col: '#fff1c2', lv: [
          { name: 'Projecteur', cost: 250, beh: 'beam', dmg: 14, ramp: 66, cd: 0.1, rt: 3, beams: 1, light: 170, expose: 0.2, desc: 'Un faisceau fixé sur sa cible, de plus en plus brûlant : de 14 à 80 dégâts/s.' },
          { name: 'Phare de Fresnel', cost: 360, beh: 'beam', dmg: 18, ramp: 84, cd: 0.1, rt: 3, beams: 2, light: 190, expose: 0.24, desc: 'Deux faisceaux, jusqu’à 100 dégâts/s chacun.' },
          { name: 'Phare-Soleil', cost: 530, beh: 'beam', dmg: 22, ramp: 104, cd: 0.1, rt: 4, beams: 3, burn: 14, light: 220, expose: 0.28, desc: 'Trois faisceaux jusqu’à 126/s, qui enflamment ce qu’ils touchent.' },
        ] },
        B: { title: 'Aura', col: '#ffb3d1', lv: [
          { name: 'Fanal des Veilleurs', cost: 220, beh: 'ray', dmg: 10, cd: 0.85, rt: 3, targets: 2, light: 200, expose: 0.22, aura: { rate: 0.18, dmg: 0.08 }, lightSlow: 0.08, desc: 'Les machines à portée tirent 18 % plus vite et frappent 8 % plus fort. Les ennemis éclairés ralentissent.' },
          { name: 'Aurore', cost: 330, beh: 'ray', dmg: 12, cd: 0.8, rt: 3, targets: 3, light: 230, expose: 0.28, aura: { rate: 0.28, dmg: 0.12 }, lightSlow: 0.1, flash: { every: 8, stun: 0.6 }, desc: '+28 % de cadence et +12 % de dégâts aux voisines ; un éclair étourdit toutes les 8 s.' },
          { name: 'Soleil de minuit', cost: 500, beh: 'ray', dmg: 15, cd: 0.75, rt: 4, targets: 3, light: 270, expose: 0.34, aura: { rate: 0.38, dmg: 0.16, sight: true }, lightSlow: 0.12, flash: { every: 6, stun: 0.8 }, desc: 'Les voisines gagnent +38 % de cadence, +16 % de dégâts et voient les furtifs.' },
        ] },
      },
    },
    caserne: {
      name: 'Caserne', dmg: 'B', air: false, modes: null,
      role: 'Soldats qui barrent la rue',
      desc: 'Des sergents mécaniques tiennent un point de la rue et arrêtent les ennemis au sol. Les volants, les spectres et les monstres ne se laissent pas arrêter.',
      good: ['automate', 'rat', 'taupe', 'rodeur', 'araignee'], bad: ['vespere', 'spectre', 'titan', 'nuee', 'gargouille'],
      lv: [
        { name: 'Poste de garde', cost: 90, beh: 'barracks', rt: 2, units: 2, hp: 90, dmg: 8, cd: 1.0, armor: 0, blocks: 1, respawn: 10 },
        { name: 'Caserne', cost: 110, beh: 'barracks', rt: 2, units: 3, hp: 130, dmg: 11, cd: 1.0, armor: 0.1, blocks: 1, respawn: 9 },
        { name: 'Grande caserne', cost: 160, beh: 'barracks', rt: 2, units: 3, hp: 190, dmg: 15, cd: 0.9, armor: 0.2, blocks: 1, respawn: 8 },
      ],
      spec: {
        A: { title: 'Cuirassiers', col: '#e8c46a', lv: [
          { name: 'Cuirassiers', cost: 240, beh: 'barracks', rt: 2, units: 3, hp: 320, dmg: 22, cd: 0.9, armor: 0.35, blocks: 2, respawn: 8, desc: 'Cuirasses et casques à crinière : chacun retient deux ennemis.' },
          { name: 'Garde à cheval', cost: 350, beh: 'barracks', rt: 2, units: 4, hp: 420, dmg: 30, cd: 0.85, armor: 0.45, blocks: 2, respawn: 7, charge: 0.6, desc: 'Quatre cavaliers d’acier ; leur charge étourdit 0,6 s.' },
          { name: 'Légion de bronze', cost: 520, beh: 'barracks', rt: 3, units: 4, hp: 600, dmg: 40, cd: 0.8, armor: 0.55, blocks: 3, respawn: 6, charge: 0.8, regen: 0.02, desc: 'Chevaliers de bronze : chacun retient trois ennemis, et ils se réparent en combattant.' },
        ] },
        B: { title: 'Pompiers', col: '#7fc6ff', lv: [
          { name: 'Brigade des pompiers', cost: 240, beh: 'barracks', rt: 2, units: 3, hp: 240, dmg: 16, cd: 0.9, armor: 0.2, blocks: 1, respawn: 8, hose: { every: 2.0, r: 80, wet: 3, kb: 0, soak: 0 }, desc: 'La lance mouille les ennemis autour du point de garde : la Tesla leur fait +40 %, le feu s’éteint.' },
          { name: 'Pompe à vapeur', cost: 350, beh: 'barracks', rt: 2, units: 4, hp: 320, dmg: 20, cd: 0.85, armor: 0.25, blocks: 1, respawn: 7, hose: { every: 1.8, r: 90, wet: 3.5, kb: 22, soak: 0 }, desc: 'La pompe repousse aussi les ennemis de 22 pas en arrière.' },
          { name: 'Pompe-Titan', cost: 520, beh: 'barracks', rt: 3, units: 4, hp: 420, dmg: 26, cd: 0.8, armor: 0.3, blocks: 2, respawn: 6, hose: { every: 1.5, r: 100, wet: 4, kb: 30, soak: 0.15 }, desc: 'Le jet géant repousse de 30 pas, et les ennemis mouillés prennent +15 % de tous les dégâts.' },
        ] },
      },
    },
    alambic: {
      name: 'Alambic', dmg: 'C', air: false, modes: ['first', 'strong'],
      role: 'Corrosion : fait fondre les résistances',
      desc: 'Lance des fioles d’acide qui laissent des flaques : dégâts chimiques et corrosion qui abaisse toutes les résistances. Lent à tuer, il rend les autres machines redoutables. Les spectres n’ont pas de corps à ronger.',
      good: ['cuirassier', 'scaph', 'titan', 'gargouille', 'golem'], bad: ['spectre', 'corsaire', 'vespere'],
      lv: [
        { name: 'Alambic', cost: 90, beh: 'flask', cd: 2.4, rt: 2, puddle: { r: 40, t: 3, dps: 10, cor: 15, corT: 4 } },
        { name: 'Double alambic', cost: 110, beh: 'flask', cd: 2.2, rt: 2, puddle: { r: 44, t: 3.5, dps: 15, cor: 20, corT: 4 } },
        { name: 'Laboratoire', cost: 160, beh: 'flask', cd: 2.0, rt: 2, puddle: { r: 48, t: 4, dps: 22, cor: 25, corT: 4 } },
      ],
      spec: {
        A: { title: 'Corrosion', col: '#b6f05a', lv: [
          { name: 'Distillerie d’acide', cost: 240, beh: 'flask', cd: 1.8, rt: 2, puddle: { r: 52, t: 4.5, dps: 30, cor: 35, corT: 6 }, desc: 'Acide plus mordant : −35 points de résistance pendant 6 s.' },
          { name: 'Cuve de vitriol', cost: 340, beh: 'flask', cd: 1.7, rt: 2, puddle: { r: 56, t: 5, dps: 40, cor: 45, corT: 6, slow: 0.15 }, desc: 'Flaques de vitriol qui ralentissent : −45 points de résistance.' },
          { name: 'Grand Œuvre', cost: 500, beh: 'flask', cd: 1.6, rt: 3, puddle: { r: 62, t: 6, dps: 55, cor: 60, corT: 7, slow: 0.2, pop: 90 }, desc: 'L’œuvre de l’alchimiste : −60 points de résistance, et tout ennemi qui meurt dans l’acide éclate en gerbe corrosive.' },
        ] },
        B: { title: 'Gaz', col: '#8fe07a', lv: [
          { name: 'Gazomètre', cost: 240, beh: 'gas', cd: 3.0, rt: 2, cloud: { r: 70, t: 5, dps: 26, cor: 15, corT: 4, boom: 160, n: 1 }, desc: 'Un nuage de gaz qui touche aussi les volants. Une flamme l’allume : explosion de 160.' },
          { name: 'Raffinerie', cost: 340, beh: 'gas', cd: 2.8, rt: 2, cloud: { r: 80, t: 6, dps: 36, cor: 20, corT: 4, boom: 240, n: 1, igniteE: true }, desc: 'Gaz plus riche : les arcs électriques l’allument aussi (explosion de 240).' },
          { name: 'Grand gazomètre', cost: 500, beh: 'gas', cd: 2.5, rt: 3, cloud: { r: 90, t: 7, dps: 48, cor: 25, corT: 4, boom: 340, n: 2, igniteE: true, burn: 30 }, desc: 'Deux nuages à la fois, explosions de 340 qui enflamment.' },
        ] },
      },
    },
  };
  const TOWER_ORDER = ['gun', 'mortar', 'tesla', 'cryo', 'phare', 'caserne', 'alambic'];
  const MODE_NAMES = { first: 'Le plus avancé', last: 'Le dernier', strong: 'Le plus solide', near: 'Le plus proche' };

  /* ------------------------------------------------------------------------
     LA BRUME
     cls : armor (blindés), ghost (spectraux), swarm (nuées), air, support, special
     atk : dégâts par seconde contre les soldats ; noBlock : ne se laisse pas arrêter
     ------------------------------------------------------------------------ */
  const R0 = { B: 0, E: 0, T: 0, C: 0 };
  const res = o => Object.assign({}, R0, o);
  const ENEMIES = {
    rat: { name: 'Rat de ferraille', act: 1, hp: 34, speed: 72, bounty: 3, lives: 1, res: res({}), size: 9, atk: 4, cls: 'swarm', desc: 'Un rat de boulons et de tôle, rapide, qui vient par nuées.', tip: 'Le mortier et la Tesla les fauchent par paquets.' },
    automate: { name: 'Automate', act: 1, hp: 110, speed: 40, bounty: 7, lives: 1, res: res({ B: 0.2 }), size: 13, atk: 10, cls: 'basic', desc: 'Le fantassin de la Brume, remonté par une clé qui tourne dans son dos.', tip: 'Rien de spécial : tout le blesse un peu.' },
    scaph: { name: 'Scaphandrier', act: 1, hp: 380, speed: 27, bounty: 18, lives: 2, res: res({ B: 0.75, E: -0.25, T: 0.4, C: 0.2 }), size: 17, atk: 18, cls: 'armor', desc: 'Un scaphandre de cuivre vide, mû par la brume.', tip: 'Blindé (−65 % balistique) mais il conduit l’électricité (+25 % Tesla).' },
    vespere: { name: 'Vespère', act: 1, hp: 64, speed: 64, bounty: 6, lives: 1, res: res({}), size: 12, fly: true, cls: 'air', desc: 'Une chauve-souris de tôle aux ailes de parapluie.', tip: 'Volante : ni le mortier, ni la caserne, ni les flaques ne l’atteignent.' },
    spectre: { name: 'Feu follet', act: 1, hp: 100, speed: 50, bounty: 12, lives: 1, res: res({ B: 1, E: 0.3, T: -0.5, C: 1 }), size: 13, float: true, noBlock: true, cls: 'ghost', desc: 'Une flamme de brume qui flotte au ras des pavés.', tip: 'Balles et obus la traversent, l’acide n’a rien à ronger, les soldats ne peuvent la saisir. Froid, lumière et feu : +50 %. Électricité : −30 %.' },
    dirigeable: { name: 'Dirigeable', act: 1, hp: 900, speed: 19, bounty: 40, lives: 3, res: res({ B: 0.3, E: 0.1, T: -0.3 }), size: 30, fly: true, burst: { type: 'rat', n: 4 }, cls: 'air', desc: 'Un ballon de toile goudronnée, plein de rats et d’hydrogène.', tip: 'Le feu l’embrase (+30 %). À sa mort, 4 rats tombent sur la rue.' },
    rodeur: { name: 'Rôdeur', act: 1, hp: 190, speed: 46, bounty: 14, lives: 1, res: res({ B: 0.3, E: 0.3 }), size: 13, stealth: true, atk: 12, cls: 'stealth', desc: 'Une silhouette de brume en manteau, invisible dans le noir.', tip: 'Furtif : il faut de la lumière (réverbère, phare) ou une lunette pour le viser.' },
    forgeron: { name: 'Forgeron', act: 1, hp: 260, speed: 33, bounty: 16, lives: 1, res: res({ B: 0.5, E: 0.2, T: 0.45 }), size: 16, heal: { r: 90, pct: 0.04 }, atk: 20, cls: 'support', desc: 'Un colosse à clé anglaise qui ressoude ses voisins en marchant.', tip: 'Soigne 4 % de vie par seconde autour de lui : abats-le en premier.' },
    goudron: { name: 'Goudron', act: 1, hp: 450, speed: 29, bounty: 18, lives: 2, res: res({ B: 0.5, E: 0.8, T: -0.4, C: 0.5 }), size: 17, noStun: true, atk: 14, cls: 'armor', desc: 'Une masse de bitume qui bouillonne et isole tout.', tip: 'Isolé (−80 % Tesla), résiste à l’acide, mais brûle très bien (+40 %).' },
    araignee: { name: 'Araignée d’horloge', act: 1, hp: 240, speed: 55, bounty: 15, lives: 1, res: res({ B: 0.3 }), size: 15, web: { r: 78, dur: 2.5, cd: 7 }, atk: 12, cls: 'special', desc: 'Huit pattes d’horlogerie et un cœur de brume.', tip: 'Englue la machine la plus proche (2,5 s hors service).' },
    taupe: { name: 'Taupe-foreuse', act: 2, hp: 230, speed: 50, bounty: 13, lives: 1, res: res({ B: 0.3 }), size: 14, burrow: { a: 0.3, b: 0.58, mul: 1.5 }, atk: 10, cls: 'special', desc: 'Une taupe à vrille qui creuse sous les pavés.', tip: 'Sous terre au milieu de la rue : intouchable. Défends la sortie de son tunnel.' },
    egoutier: { name: 'Roi des rats', act: 2, hp: 760, speed: 30, bounty: 34, lives: 2, res: res({ B: 0.3, T: 0.3, C: -0.2 }), size: 18, summon: { type: 'rat', n: 2, every: 5 }, atk: 16, cls: 'support', desc: 'Une couronne de rats noués par la queue, qui en recrache sans cesse.', tip: 'Deux rats toutes les 5 s : à abattre vite.' },
    cuirassier: { name: 'Cuirassé', act: 2, hp: 700, speed: 24, bounty: 26, lives: 2, res: res({ B: 0.75, E: -0.1, T: 0.3, C: -0.3 }), size: 18, atk: 30, cls: 'armor', desc: 'Une armure de chaudière rivetée, lente et presque invulnérable aux balles.', tip: '−75 % balistique ; l’acide le ronge (+30 %), la Tesla le traverse.' },
    bouclier: { name: 'Porte-bouclier', act: 2, hp: 320, speed: 36, bounty: 18, lives: 1, res: res({ B: 0.4, E: 0.2 }), size: 15, shieldAura: { r: 85, every: 6, hp: 140 }, atk: 14, cls: 'support', desc: 'Il déploie des bulles de brume sur ses voisins.', tip: 'Ses bulles absorbent 140 dégâts : les zones et les arcs les crèvent vite.' },
    golem: { name: 'Golem de charbon', act: 2, hp: 520, speed: 30, bounty: 20, lives: 2, res: res({ B: 0.5, E: 0.3, T: 0.5 }), size: 18, split: { type: 'escarbille', n: 3 }, atk: 22, cls: 'armor', desc: 'Un tas de charbon qui marche, braises au ventre.', tip: 'Se brise en 3 escarbilles rapides à sa mort.' },
    escarbille: { name: 'Escarbille', act: 2, hp: 60, speed: 80, bounty: 3, lives: 1, res: res({ T: 1 }), size: 7, atk: 4, cls: 'swarm', desc: 'Une braise vive échappée d’un golem.', tip: 'Insensible au feu et au froid, mais fragile.' },
    gargouille: { name: 'Gargouille', act: 3, hp: 420, speed: 44, bounty: 18, lives: 1, res: res({ B: 0.6, E: 0.4, T: 0.2 }), size: 16, fly: true, cls: 'air', desc: 'Une gargouille de toit qui s’est arrachée à sa gouttière.', tip: 'Volante et en pierre : l’acide des gaz et les faisceaux en viennent à bout.' },
    corsaire: { name: 'Corsaire du ciel', act: 3, hp: 260, speed: 74, bounty: 16, lives: 1, res: res({ B: 0.1 }), size: 14, fly: true, evade: 0.25, cls: 'air', desc: 'Un pirate à hélice, accroché à son parapluie-voile.', tip: 'Esquive 25 % des projectiles. Les arcs, faisceaux et impulsions ne ratent jamais.' },
    ingenieur: { name: 'Ingénieur de la Brume', act: 3, hp: 380, speed: 34, bounty: 22, lives: 1, res: res({ B: 0.3, E: 0.3, T: 0.3 }), size: 15, heal: { r: 90, pct: 0.03 }, ward: { r: 90, red: 0.2 }, atk: 12, cls: 'support', desc: 'Un savant fou à lunettes qui répare et cuirasse ses voisins.', tip: 'Soigne 3 %/s et réduit de 20 % les dégâts subis autour de lui.' },
    saboteur: { name: 'Saboteur', act: 3, hp: 260, speed: 58, bounty: 20, lives: 1, res: res({ B: 0.2, E: 0.2 }), size: 13, stealth: true, sabotage: { r: 85, every: 6, dur: 3 }, atk: 12, cls: 'stealth', desc: 'Une ombre à clé à molette qui dévisse les machines.', tip: 'Furtif ; coupe la machine la plus proche 3 s toutes les 6 s.' },
    nuee: { name: 'Nuée de phalènes', act: 3, hp: 34, speed: 80, bounty: 2, lives: 1, res: res({}), size: 6, fly: true, cls: 'swarm', desc: 'Des papillons de cuivre attirés par la Lanterne.', tip: 'Par dizaines : les arcs et le gaz les grillent en masse.' },
    titan: { name: 'Titan de fonte', act: 3, hp: 2600, speed: 15, bounty: 70, lives: 5, res: res({ B: 0.5, E: 0.3, T: 0.3, C: 0.2 }), size: 26, noStun: true, slowCap: 0.4, stompUnits: { r: 80, dmg: 160, every: 7 }, noBlock: true, cls: 'armor', desc: 'Un géant de fonte sans visage, lent et inarrêtable.', tip: 'Écrase les soldats autour de lui ; corrosion et faisceaux le font tomber.' },
    loco: { name: 'La Locomotive', act: 1, boss: true, hp: 4600, speed: 23, bounty: 300, lives: 12, res: res({ B: 0.5, E: 0.2, T: 0.2 }), size: 34, summon: { type: 'automate', n: 2, every: 7 }, noStun: true, slowCap: 0.3, noBlock: true, desc: 'Une locomotive noire qui crache une fumée violette.', tip: 'Déverse 2 automates toutes les 7 s. Jamais étourdie, ralentie de 30 % au plus.' },
    colosse: { name: 'Le Colosse', act: 1, boss: true, hp: 6000, speed: 16, bounty: 400, lives: 12, res: res({ B: 0.4, E: 0.4, T: 0.2 }), size: 36, stomp: { r: 130, dur: 2, every: 9 }, noStun: true, slowCap: 0.3, noBlock: true, desc: 'Un géant de fonte à fourneau ouvert.', tip: 'Toutes les 9 s il frappe le sol : les machines à 130 pas s’arrêtent 2 s.' },
    leviathan: { name: 'Le Léviathan', act: 1, boss: true, hp: 9000, speed: 15, bounty: 600, lives: 12, res: res({ B: 0.35, E: 0.3, T: 0.1 }), size: 48, fly: true, bomb: { every: 6, dur: 3 }, noStun: true, slowCap: 0.3, desc: 'Un cuirassé volant, le vaisseau amiral de la Brume.', tip: 'Bombarde une machine toutes les 6 s (3 s hors service).' },
    foreuse: { name: 'La Foreuse', act: 2, boss: true, hp: 8000, speed: 18, bounty: 500, lives: 8, res: res({ B: 0.5, E: 0.2, T: 0.3, C: -0.2 }), size: 34, burrow: { a: 0.22, b: 0.42, mul: 1.3, a2: 0.6, b2: 0.78 }, summonOut: { type: 'taupe', n: 3 }, noStun: true, slowCap: 0.3, noBlock: true, desc: 'Une tunnelière de fonte à tête de vrille.', tip: 'Plonge deux fois sous la rue et ressort avec trois taupes.' },
    hydre: { name: 'L’Hydre de vapeur', act: 2, boss: true, hp: 15000, speed: 14, bounty: 700, lives: 12, res: res({ B: 0.4, E: 0.2, T: 0.4, C: 0 }), size: 40, heads: { at: [0.75, 0.5, 0.25], type: 'golem', n: 2 }, noStun: true, slowCap: 0.3, noBlock: true, desc: 'Une chaudière à sept cous qui sifflent.', tip: 'À 75, 50 et 25 % de vie, elle crache deux golems et accélère.' },
    amiral: { name: 'L’Amiral', act: 3, boss: true, hp: 20000, speed: 14, bounty: 900, lives: 12, res: res({ B: 0.4, E: 0.3, T: 0.2, C: 0.1 }), size: 50, fly: true, bomb: { every: 7, dur: 3 }, drop: { type: 'nuee', n: 6, every: 8 }, noStun: true, slowCap: 0.3, desc: 'Le dirigeable-amiral de la flotte de Brume.', tip: 'Lâche 6 phalènes toutes les 8 s et bombarde une machine toutes les 7 s.' },
    reine: { name: 'La Reine Brume', act: 3, boss: true, hp: 40000, speed: 13, bounty: 1500, lives: 20, res: res({ B: 0.4, E: 0.4, T: 0.3, C: 0.3 }), size: 42, queen: { at: [0.7, 0.4], fog: { r: 120, slow: 0.3 }, summon: { type: 'spectre', n: 3 } }, noStun: true, slowCap: 0.25, noBlock: true, desc: 'Le cœur de la Brume a pris forme : une reine de vapeur et de verre.', tip: 'Ses voiles ralentissent les machines proches de 30 %. À 70 % et 40 % de vie elle disparaît, invoque des spectres et se protège.' },
  };
  const ENEMY_ORDER = ['rat', 'automate', 'scaph', 'vespere', 'spectre', 'forgeron', 'rodeur', 'goudron', 'araignee', 'dirigeable', 'taupe', 'egoutier', 'cuirassier', 'bouclier', 'golem', 'escarbille', 'gargouille', 'corsaire', 'ingenieur', 'saboteur', 'nuee', 'titan', 'loco', 'colosse', 'leviathan', 'foreuse', 'hydre', 'amiral', 'reine'];
  const TP = { rat: 0.6, automate: 1, scaph: 3.4, spectre: 1.4, vespere: 0.85, dirigeable: 8, rodeur: 1.8, forgeron: 2.8, goudron: 4, araignee: 2.3, taupe: 2, egoutier: 6, cuirassier: 6, bouclier: 3, golem: 4.8, escarbille: 0.5, gargouille: 3.8, corsaire: 2.4, ingenieur: 3.6, saboteur: 2.6, nuee: 0.5, titan: 20 };
  const SPACING = { rat: 0.32, automate: 0.9, scaph: 2.0, spectre: 1.0, vespere: 0.6, dirigeable: 5, rodeur: 1.1, forgeron: 1.8, goudron: 2.2, araignee: 1.4, taupe: 1.2, egoutier: 3, cuirassier: 2.6, bouclier: 1.8, golem: 2.2, escarbille: 0.3, gargouille: 1.4, corsaire: 0.9, ingenieur: 2.2, saboteur: 1.4, nuee: 0.16, titan: 6 };

  /* ------------------------------------------------------------------------
     POUVOIRS
     ------------------------------------------------------------------------ */
  const POWERS = {
    barrage: { name: 'Barrage d’obus', short: 'Barrage', key: 'Q', cd: 40, desc: 'Cinq obus tombent du ciel sur la zone choisie.' },
    barricade: { name: 'Barricade', short: 'Barricade', key: 'W', cd: 35, desc: 'Une barricade sur la rue : les ennemis au sol s’y arrêtent et la frappent (12 s au plus).' },
    surtension: { name: 'Surtension', short: 'Surtension', key: 'E', cd: 45, desc: 'Une machine tire deux fois plus vite pendant 8 s.' },
  };

  /* ------------------------------------------------------------------------
     L'ATELIER : brevets d'invention
     tier 1 : réglage · 2 : nouveau comportement · 3 : synergie · 4 : chef-d'œuvre (rang 6)
     vis : ce que le brevet ajoute à l'apparence de toutes les formes de la famille
     ------------------------------------------------------------------------ */
  const PATENTS = [
    { id: 'gun1', t: 'gun', tier: 1, cost: 1, name: 'Culasses huilées', desc: '+10 % de cadence.', vis: 'Un réservoir d’huile en laiton et son goutte-à-goutte.' },
    { id: 'gun2', t: 'gun', tier: 1, cost: 1, name: 'Plomb durci', desc: 'Les balles percent 10 % de blindage en plus.', vis: 'Une caisse de cartouches à pointe rouge.' },
    { id: 'gun3', t: 'gun', tier: 2, cost: 2, name: 'Balles traçantes', desc: 'Chaque touche révèle la cible et l’expose de +8 % pendant 2 s : la mitrailleuse peut tirer sur un furtif déjà touché.', vis: 'Un tambour de traçantes vertes qui luit.' },
    { id: 'gun4', t: 'gun', tier: 2, cost: 2, name: 'Télémètre', desc: '+1 palier de portée pour les niveaux 1 à 3 et la voie Puissance de feu, mais −10 % de cadence (le tir est plus posé).', vis: 'Une lunette télémétrique sur trépied.' },
    { id: 'gun5', t: 'gun', tier: 3, cost: 3, name: 'Coup de grâce', desc: 'Synergie : +100 % de dégâts sur les ennemis gelés ou étourdis (Cryogène, Tesla, Columbiad, Aurore).', vis: 'Un écusson au flocon et à l’éclair.' },
    { id: 'gun6', t: 'gun', tier: 4, cost: 4, name: 'Chef-d’œuvre : Mitrailleuse', desc: 'Débloque le rang 6 : Orgue de feu et Canon foudroyant.', vis: 'Une couronne de laurier dorée.' },
    { id: 'mortar1', t: 'mortar', tier: 1, cost: 1, name: 'Poudre fine', desc: '+12 % de dégâts.', vis: 'Deux barils de poudre cerclés.' },
    { id: 'mortar2', t: 'mortar', tier: 1, cost: 1, name: 'Fusées de proximité', desc: '+15 % de zone d’impact.', vis: 'Un boîtier de fusées à lampe clignotante.' },
    { id: 'mortar3', t: 'mortar', tier: 2, cost: 2, name: 'Obus fumigènes', desc: 'Chaque impact laisse une fumée 3 s : −25 % de vitesse dedans.', vis: 'Un râtelier d’obus fumigènes gris-vert.' },
    { id: 'mortar4', t: 'mortar', tier: 2, cost: 2, name: 'Affût tournant', desc: '+15 % de cadence et plus d’angle mort.', vis: 'Une grande couronne dentée dorée sous le canon.' },
    { id: 'mortar5', t: 'mortar', tier: 3, cost: 3, name: 'Artillerie guidée', desc: 'Synergie : +30 % de dégâts sur les ennemis éclairés (Phare) et +30 % sur ceux retenus par des soldats (Caserne).', vis: 'Un mât de sémaphore à fanions.' },
    { id: 'mortar6', t: 'mortar', tier: 4, cost: 4, name: 'Chef-d’œuvre : Mortier', desc: 'Débloque le rang 6 : Gueule de Vulcain et Canon de la Lune.', vis: 'Une couronne de laurier dorée.' },
    { id: 'tesla1', t: 'tesla', tier: 1, cost: 1, name: 'Fil de cuivre pur', desc: '+1 rebond.', vis: 'Des bobines de fil de cuivre.' },
    { id: 'tesla2', t: 'tesla', tier: 1, cost: 1, name: 'Condensateurs', desc: '+15 % de dégâts.', vis: 'Des bouteilles de Leyde en verre.' },
    { id: 'tesla3', t: 'tesla', tier: 2, cost: 2, name: 'Survolteur', desc: 'Chaque arc étourdit 0,15 s (sauf monstres).', vis: 'Un mât d’antenne crépitant.' },
    { id: 'tesla4', t: 'tesla', tier: 2, cost: 2, name: 'Grande décharge', desc: 'Un arc sur huit est une décharge triple.', vis: 'Un paratonnerre doré.' },
    { id: 'tesla5', t: 'tesla', tier: 3, cost: 3, name: 'Cuivre conducteur', desc: 'Synergie : les ennemis mouillés (Pompiers) prennent +100 % d’électricité au lieu de +40 %, et l’arc saute 2 fois de plus sur eux.', vis: 'Des tuyaux d’eau bleus autour de la bobine.' },
    { id: 'tesla6', t: 'tesla', tier: 4, cost: 4, name: 'Chef-d’œuvre : Tesla', desc: 'Débloque le rang 6 : Œil du cyclone et Couronne de Tesla.', vis: 'Une couronne de laurier dorée.' },
    { id: 'cryo1', t: 'cryo', tier: 1, cost: 1, name: 'Saumure', desc: '+6 points de ralentissement.', vis: 'Un tonneau de saumure givré.' },
    { id: 'cryo2', t: 'cryo', tier: 1, cost: 1, name: 'Détendeurs', desc: '+1 palier de portée pour les impulsions.', vis: 'Des buses supplémentaires.' },
    { id: 'cryo3', t: 'cryo', tier: 2, cost: 2, name: 'Givre mordant', desc: '+25 % de dégâts, et les ennemis ralentis prennent +8 % de tous les dégâts.', vis: 'Des cristaux bleus sur le sommet.' },
    { id: 'cryo4', t: 'cryo', tier: 2, cost: 2, name: 'Brise-glace', desc: 'Quand un gel se termine, l’ennemi éclate en éclats de glace (60 dégâts autour).', vis: 'Une collerette de pics de glace.' },
    { id: 'cryo5', t: 'cryo', tier: 3, cost: 3, name: 'Givre cassant', desc: 'Synergie : bonus de bris doublé sur les gelés, et un ennemi mouillé gèle à la première impulsion.', vis: 'Une plaque runique bleu et blanc.' },
    { id: 'cryo6', t: 'cryo', tier: 4, cost: 4, name: 'Chef-d’œuvre : Cryogène', desc: 'Débloque le rang 6 : Cœur de l’hiver et Avalanche.', vis: 'Une couronne de laurier dorée.' },
    { id: 'phare1', t: 'phare', tier: 1, cost: 1, name: 'Mèches longues', desc: '+15 % de rayon de lumière.', vis: 'Deux lampes à mèche supplémentaires.' },
    { id: 'phare2', t: 'phare', tier: 1, cost: 1, name: 'Verres taillés', desc: '+5 points d’exposition.', vis: 'Des plaques de verre prismatique.' },
    { id: 'phare3', t: 'phare', tier: 2, cost: 2, name: 'Lentilles ardentes', desc: 'Les rayons et faisceaux des Phares de niveau 3 et plus enflamment (6 dégâts/s pendant 2 s ; une seule brûlure à la fois par ennemi).', vis: 'Une lentille rouge orangé.' },
    { id: 'phare4', t: 'phare', tier: 2, cost: 2, name: 'Signal des Veilleurs', desc: 'Toutes les machines dans sa lumière voient les furtifs.', vis: 'Un miroir de signalisation.' },
    { id: 'phare5', t: 'phare', tier: 3, cost: 3, name: 'Désignation', desc: 'Synergie : toutes les 6 s, chaque Phare de niveau 3 et plus marque l’ennemi le plus solide à portée : +35 % de dégâts de toutes les machines pendant 4 s.', vis: 'Une lanterne à réticule rouge.' },
    { id: 'phare6', t: 'phare', tier: 4, cost: 4, name: 'Chef-d’œuvre : Phare', desc: 'Débloque le rang 6 : Phare-Soleil et Soleil de minuit.', vis: 'Une couronne de laurier dorée.' },
    { id: 'caserne1', t: 'caserne', tier: 1, cost: 1, name: 'Rations', desc: '+25 % de vie des soldats.', vis: 'Des caisses de vivres.' },
    { id: 'caserne2', t: 'caserne', tier: 1, cost: 1, name: 'Baïonnettes', desc: '+25 % de dégâts des soldats.', vis: 'Un râtelier d’armes.' },
    { id: 'caserne3', t: 'caserne', tier: 2, cost: 2, name: 'Clairons', desc: 'Point de garde plaçable un palier plus loin, et les soldats reviennent 30 % plus vite.', vis: 'Un mât à drapeau et un clairon.' },
    { id: 'caserne4', t: 'caserne', tier: 2, cost: 2, name: 'Grenadiers', desc: 'Les soldats lancent une grenade toutes les 4 s (35 dégâts en zone, sol).', vis: 'Des caisses de grenades.' },
    { id: 'caserne5', t: 'caserne', tier: 3, cost: 3, name: 'Exorcistes', desc: 'Synergie : les soldats arrêtent aussi les spectres, et frappent +50 % les ennemis éclairés.', vis: 'Une lanterne sacrée sur la bannière.' },
    { id: 'caserne6', t: 'caserne', tier: 4, cost: 4, name: 'Chef-d’œuvre : Caserne', desc: 'Débloque le rang 6 : Légion de bronze et Pompe-Titan.', vis: 'Une couronne de laurier dorée.' },
    { id: 'alambic1', t: 'alambic', tier: 1, cost: 1, name: 'Cornues', desc: '+15 % de dégâts chimiques.', vis: 'Des cornues de verre fumantes.' },
    { id: 'alambic2', t: 'alambic', tier: 1, cost: 1, name: 'Bain-marie', desc: 'Flaques et nuages durent 1 s de plus.', vis: 'Une petite chaudière à bain-marie.' },
    { id: 'alambic3', t: 'alambic', tier: 2, cost: 2, name: 'Acide fumant', desc: 'La corrosion ralentit aussi de 10 %, et les brûlures durent deux fois plus longtemps sur les corrodés.', vis: 'Des cheminées qui fument vert.' },
    { id: 'alambic4', t: 'alambic', tier: 2, cost: 2, name: 'Gaz inflammable', desc: 'Les flaques d’acide explosent aussi au contact du feu (120 dégâts).', vis: 'Une fiole rouge à tête de mort.' },
    { id: 'alambic5', t: 'alambic', tier: 3, cost: 3, name: 'Catalyse', desc: 'Synergie : les corrodés prennent +25 % des balles et +25 % de l’électricité.', vis: 'Un cristal catalyseur qui luit.' },
    { id: 'alambic6', t: 'alambic', tier: 4, cost: 4, name: 'Chef-d’œuvre : Alambic', desc: 'Débloque le rang 6 : Grand Œuvre et Grand gazomètre.', vis: 'Une couronne de laurier dorée.' },
    { id: 'eco1', t: 'eco', tier: 1, cost: 1, name: 'Bourse de départ', desc: '+60 de ferraille au début de chaque nuit.' },
    { id: 'eco2', t: 'eco', tier: 2, cost: 2, name: 'Démontage soigneux', desc: 'Revente à 75 % au lieu de 60 %.' },
    { id: 'eco3', t: 'eco', tier: 3, cost: 3, name: 'Prime d’audace', desc: 'Appeler une vague en avance rapporte 50 % de plus.' },
    { id: 'eco4', t: 'eco', tier: 3, cost: 3, name: 'Crédit municipal', desc: '+8 % sur toutes les primes.' },
    { id: 'pow1', t: 'pow', tier: 1, cost: 1, name: 'Artificiers', desc: 'Barrage : +30 % de dégâts.' },
    { id: 'pow2', t: 'pow', tier: 2, cost: 2, name: 'Pavés scellés', desc: 'Barricade deux fois plus solide.' },
    { id: 'pow3', t: 'pow', tier: 3, cost: 3, name: 'Réseau électrique', desc: 'Les pouvoirs se rechargent 20 % plus vite.' },
    { id: 'lan1', t: 'lan', tier: 2, cost: 2, name: 'Lanterne renforcée', desc: '+3 lumières par nuit.' },
    { id: 'lan2', t: 'lan', tier: 3, cost: 3, name: 'Phare de la Lanterne', desc: 'La Lanterne éclaire et expose tout ce qui l’approche (rayon 160).' },
  ];
  const PATENT_COLS = [['gun', 'Mitrailleuse'], ['mortar', 'Mortier'], ['tesla', 'Tesla'], ['cryo', 'Cryogène'], ['phare', 'Phare'], ['caserne', 'Caserne'], ['alambic', 'Alambic'], ['eco', 'Intendance'], ['pow', 'Pouvoirs'], ['lan', 'Lanterne']];

  /* ------------------------------------------------------------------------
     LES NUITS · routes en cases de 40 px (orthogonales), dernière case = Lanterne
     ------------------------------------------------------------------------ */
  const A1 = ['gun', 'mortar', 'tesla', 'cryo', 'phare'];
  const LEVELS = [
    // ===== Acte I · Lutèce =====
    { id: 'quais', act: 1, name: 'Les Quais', of: 'des Quais', n: 12, scrap: 280, hp: 0.9, b: [4, 0.22, 0.008], theme: 'quais',
      towers: ['gun', 'mortar'], powers: ['barrage'], pool: [['rat', 1, 1], ['automate', 1, 1.2]],
      paths: [[[-2, 5], [7, 5], [7, 10], [16, 10], [16, 6], [24, 6], [24, 11], [31, 11]]], socles: 11,
      intro: 'La brume monte de la Seine. Une seule rue longe les quais jusqu’à la Lanterne. Regarde les socles : chacun est près, moyen, loin ou très loin de la rue, et ta machine ne couvre que ce que sa portée atteint.',
      defi: { id: 'quais', text: 'Ne perdre aucune lumière.' } },
    { id: 'faubourg', act: 1, name: 'Le Faubourg', of: 'du Faubourg', n: 14, scrap: 300, hp: 0.76, b: [5, 0.21, 0.008], theme: 'faubourg',
      towers: ['gun', 'mortar', 'tesla'], powers: ['barrage', 'barricade'], pool: [['rat', 1, 1], ['automate', 1, 1.1], ['scaph', 3, 1.1], ['goudron', 9, 0.7]],
      paths: [[[-2, 3], [8, 3], [8, 8], [17, 8], [17, 4], [25, 4], [25, 10], [31, 10]], [[-2, 14], [12, 14], [12, 8], [17, 8], [17, 4], [25, 4], [25, 10], [31, 10]]], socles: 12,
      intro: 'Deux ruelles se rejoignent avant la place. Les scaphandriers arrivent : leurs casques arrêtent les balles, mais le cuivre conduit l’électricité. La Tesla a une portée courte : donne-lui des socles « Près ».',
      defi: { id: 'faubourg', text: 'Gagner sans aucun mortier.' } },
    { id: 'butte', act: 1, name: 'La Butte', of: 'de la Butte', n: 15, scrap: 320, hp: 0.65, b: [5.5, 0.21, 0.008], theme: 'butte',
      towers: ['gun', 'mortar', 'tesla', 'cryo'], powers: ['barrage', 'barricade'], pool: [['rat', 1, 0.9], ['automate', 1, 1], ['scaph', 1, 1.2], ['vespere', 3, 1], ['forgeron', 6, 1], ['goudron', 8, 1]],
      paths: [[[-2, 15], [12, 15], [12, 11], [4, 11], [4, 6], [16, 6], [16, 11], [24, 11], [24, 4], [31, 4]]], socles: 13,
      intro: 'La rue grimpe la butte en lacets : les socles au creux des virages couvrent deux tronçons à la fois. Les vespères volent au-dessus des toits ; le Cryogène ralentit tout, même ce qui vole.',
      defi: { id: 'butte', text: 'Gagner avec 8 machines au plus.' } },
    { id: 'halles', act: 1, name: 'Les Halles', of: 'des Halles', n: 16, scrap: 360, hp: 0.68, b: [6, 0.21, 0.008], theme: 'halles',
      towers: A1, powers: ['barrage', 'barricade', 'surtension'], pool: [['rat', 1, 0.8], ['automate', 1, 0.9], ['scaph', 1, 0.8], ['vespere', 1, 0.8], ['spectre', 3, 1.0], ['rodeur', 5, 1], ['forgeron', 5, 0.7], ['goudron', 7, 0.6]],
      paths: [[[-2, 4], [12, 4], [12, 14], [22, 14], [22, 8], [31, 8]]], socles: 12,
      intro: 'La rue fait le tour des pavillons de fer et de verre. Les rôdeurs sont invisibles dans le noir et les feux follets traversent les balles : le Phare révèle les uns, brûle les autres, et fait mieux frapper toutes tes machines.',
      defi: { id: 'halles', text: 'Aucun rôdeur ne passe.' } },
    { id: 'gare', act: 1, name: 'La Gare', of: 'de la Gare', n: 18, scrap: 420, hp: 0.61, b: [6.2, 0.21, 0.008], theme: 'gare', rails: true,
      towers: A1, powers: ['barrage', 'barricade', 'surtension'], pool: [['rat', 1, 0.8], ['automate', 1, 0.9], ['scaph', 1, 1.1], ['vespere', 2, 0.7], ['spectre', 3, 1], ['araignee', 4, 1.1], ['rodeur', 6, 0.6], ['forgeron', 7, 0.6], ['dirigeable', 8, 0.7], ['goudron', 9, 0.6]],
      extra: { 10: [['dirigeable', 1]], 18: [['loco', 1]] },
      paths: [[[-2, 4], [10, 4], [10, 9], [20, 9], [20, 6], [27, 6], [27, 10], [31, 10]], [[-2, 14], [10, 14], [10, 9], [20, 9], [20, 6], [27, 6], [27, 10], [31, 10]]], socles: 13,
      intro: 'Deux voies ferrées entrent dans la gare de triage. Les araignées engluent les machines, les dirigeables passent au-dessus des quais. À la dernière vague, la Locomotive noire.',
      defi: { id: 'gare', text: 'La Locomotive n’éteint aucune lumière.' } },
    { id: 'expo', act: 1, name: 'L’Exposition', of: 'de l’Exposition', n: 20, scrap: 480, hp: 0.68, b: [6.4, 0.2, 0.008], theme: 'expo',
      towers: A1, powers: ['barrage', 'barricade', 'surtension'], pool: [['rat', 1, 0.7], ['automate', 1, 0.8], ['vespere', 2, 0.7], ['scaph', 3, 0.8], ['spectre', 4, 0.7], ['rodeur', 5, 0.6], ['araignee', 6, 0.7], ['forgeron', 7, 0.6], ['goudron', 8, 0.6], ['dirigeable', 9, 0.5]],
      extra: { 12: [['colosse', 1]], 20: [['leviathan', 1]] },
      paths: [[[-2, 9], [9, 9], [16, 9], [16, 5], [24, 5], [24, 12], [31, 12]], [[9, -2], [9, 9], [16, 9], [16, 5], [24, 5], [24, 12], [31, 12]], [[9, 20], [9, 9], [16, 9], [16, 5], [24, 5], [24, 12], [31, 12]]], socles: 14,
      intro: 'L’Exposition universelle et sa tour de fer. Trois entrées qui se rejoignent, toute la Brume, le Colosse à mi-nuit et le Léviathan au petit matin.',
      defi: { id: 'expo', text: 'Gagner en mode Insomniaque.' } },
    // ===== Acte II · Les Profondeurs =====
    { id: 'egouts', act: 2, name: 'Les Égouts', of: 'des Égouts', n: 16, scrap: 420, hp: 0.85, b: [6, 0.21, 0.008], theme: 'egouts', newTower: 'caserne',
      powers: ['barrage', 'barricade', 'surtension'], pool: [['rat', 1, 1.2], ['automate', 1, 0.9], ['taupe', 2, 1.1], ['scaph', 3, 0.8], ['spectre', 5, 0.6], ['egoutier', 6, 0.7], ['araignee', 8, 0.6], ['goudron', 9, 0.6]],
      paths: [[[-2, 3], [6, 3], [6, 9], [12, 9], [12, 4], [20, 4], [20, 13], [26, 13], [26, 7], [31, 7]]], socles: 13,
      intro: 'La Brume est descendue sous la ville. Nouvelle machine : la Caserne, dont les sergents barrent la rue. Les taupes-foreuses passent sous les pavés : garde la sortie de leur tunnel.',
      defi: { id: 'egouts', text: 'Gagner avec au moins 2 casernes.' } },
    { id: 'catacombes', act: 2, name: 'Les Catacombes', of: 'des Catacombes', n: 17, scrap: 440, hp: 0.6, b: [6.2, 0.21, 0.008], theme: 'catacombes',
      powers: ['barrage', 'barricade', 'surtension'], pool: [['automate', 1, 0.8], ['spectre', 1, 1.2], ['rat', 1, 0.7], ['rodeur', 3, 0.9], ['golem', 4, 0.8], ['scaph', 5, 0.6], ['bouclier', 7, 0.8], ['forgeron', 9, 0.6], ['vespere', 10, 0.6]],
      paths: [[[-2, 5], [5, 5], [5, 10], [11, 10], [11, 6], [18, 6], [18, 12], [26, 12], [26, 5], [31, 5]], [[-2, 15], [11, 15], [11, 10], [11, 6], [18, 6], [18, 12], [26, 12], [26, 5], [31, 5]]], socles: 14,
      intro: 'Des kilomètres d’ossements. Les feux follets y sont chez eux, les golems de charbon s’y brisent en braises, et les porte-boucliers protègent leurs voisins de bulles.',
      defi: { id: 'catacombes', text: 'Aucun feu follet ne passe.' } },
    { id: 'metro', act: 2, name: 'Le Chantier du Métropolitain', of: 'du Métropolitain', n: 18, scrap: 460, hp: 0.45, b: [6.4, 0.21, 0.008], theme: 'metro', newTower: 'alambic', rails: true,
      powers: ['barrage', 'barricade', 'surtension'], pool: [['automate', 1, 0.9], ['taupe', 1, 1.1], ['rat', 1, 0.7], ['scaph', 2, 0.8], ['cuirassier', 4, 0.9], ['golem', 6, 0.7], ['araignee', 7, 0.6], ['bouclier', 8, 0.6], ['spectre', 9, 0.5]],
      extra: { 18: [['foreuse', 1]] },
      paths: [[[-2, 8], [5, 8], [5, 3], [13, 3], [13, 13], [19, 13], [19, 5], [25, 5], [25, 11], [31, 11]]], socles: 14,
      intro: 'On creuse le Métropolitain, et la Brume creuse avec. Nouvelle machine : l’Alambic, dont l’acide ronge les résistances. Les cuirassés ignorent presque les balles. La Foreuse attend au fond du tunnel.',
      defi: { id: 'metro', text: 'La Foreuse n’éteint aucune lumière.' } },
    { id: 'carrieres', act: 2, name: 'Les Carrières', of: 'des Carrières', n: 18, scrap: 480, hp: 0.65, b: [6.6, 0.21, 0.008], theme: 'carrieres',
      powers: ['barrage', 'barricade', 'surtension'], pool: [['automate', 1, 0.8], ['cuirassier', 1, 0.8], ['vespere', 2, 0.7], ['bouclier', 3, 0.9], ['golem', 4, 0.8], ['spectre', 5, 0.6], ['forgeron', 6, 0.7], ['egoutier', 8, 0.5], ['dirigeable', 10, 0.5], ['goudron', 11, 0.6]],
      extra: { 12: [['colosse', 1]] },
      paths: [[[-2, 12], [7, 12], [7, 6], [15, 6], [15, 11], [23, 11], [23, 4], [29, 4], [29, 9], [31, 9]], [[15, -2], [15, 6], [15, 11], [23, 11], [23, 4], [29, 4], [29, 9], [31, 9]]], socles: 14,
      intro: 'Les carrières de pierre sous la ville : des puits, des grues, et deux galeries qui se rejoignent. Les cuirassés y marchent en rangs serrés, protégés par les bulles.',
      defi: { id: 'carrieres', text: 'Gagner avec au moins 5 familles de machines différentes.' } },
    { id: 'usine', act: 2, name: 'L’Usine à gaz', of: 'de l’Usine à gaz', n: 20, scrap: 500, hp: 0.62, b: [6.8, 0.21, 0.008], theme: 'usine',
      powers: ['barrage', 'barricade', 'surtension'], pool: [['automate', 1, 0.8], ['golem', 1, 0.8], ['escarbille', 1, 0.5], ['cuirassier', 3, 0.7], ['goudron', 4, 0.8], ['spectre', 5, 0.6], ['bouclier', 6, 0.7], ['egoutier', 7, 0.6], ['dirigeable', 8, 0.5], ['araignee', 9, 0.6]],
      extra: { 10: [['loco', 1]], 20: [['loco', 1], ['colosse', 1]] },
      paths: [[[-2, 4], [8, 4], [8, 13], [16, 13], [16, 4], [24, 4], [24, 13], [31, 13]]], socles: 14,
      intro: 'Gazomètres, conduites et charbon : la rue serpente entre les cuves. Ici, l’acide et le feu font des étincelles. Deux locomotives et le Colosse en clôture.',
      defi: { id: 'usine', text: 'Aucun monstre n’éteint de lumière.' } },
    { id: 'source', act: 2, name: 'La Source', of: 'de la Source', n: 22, scrap: 540, hp: 0.4, b: [7, 0.2, 0.008], theme: 'source',
      powers: ['barrage', 'barricade', 'surtension'], pool: [['automate', 1, 0.7], ['spectre', 1, 0.8], ['taupe', 1, 0.7], ['golem', 2, 0.7], ['cuirassier', 3, 0.7], ['bouclier', 4, 0.7], ['rodeur', 5, 0.6], ['egoutier', 6, 0.5], ['goudron', 7, 0.5], ['vespere', 8, 0.6], ['forgeron', 9, 0.5]],
      extra: { 13: [['foreuse', 1]], 22: [['hydre', 1]] },
      paths: [[[-2, 3], [10, 3], [10, 9], [18, 9], [18, 5], [26, 5], [26, 12], [31, 12]], [[-2, 15], [10, 15], [10, 9], [18, 9], [18, 5], [26, 5], [26, 12], [31, 12]], [[18, 20], [18, 9], [18, 5], [26, 5], [26, 12], [31, 12]]], socles: 15,
      intro: 'Au fond des profondeurs, une source violette bouillonne : c’est d’ici que la Brume monte. Trois galeries, la Foreuse, puis l’Hydre de vapeur.',
      defi: { id: 'source', text: 'Gagner sans utiliser de pouvoir.' } },
    // ===== Acte III · Les Hauteurs =====
    { id: 'toits', act: 3, name: 'Les Toits', of: 'des Toits', n: 18, scrap: 520, hp: 0.5, b: [6.6, 0.21, 0.008], theme: 'toits',
      powers: ['barrage', 'barricade', 'surtension'], pool: [['vespere', 1, 1], ['automate', 1, 0.8], ['gargouille', 1, 0.9], ['rat', 1, 0.6], ['nuee', 3, 0.8], ['saboteur', 5, 0.8], ['cuirassier', 6, 0.6], ['spectre', 7, 0.6], ['bouclier', 8, 0.6], ['dirigeable', 10, 0.5]],
      paths: [[[-2, 10], [6, 10], [6, 4], [14, 4], [14, 12], [22, 12], [22, 6], [31, 6]]], socles: 13,
      intro: 'La Brume a gagné les toits de zinc. Les gargouilles s’arrachent aux gouttières, les nuées de phalènes cherchent la Lanterne, et les saboteurs dévissent les machines.',
      defi: { id: 'toits', text: 'Gagner sans aucune mitrailleuse.' } },
    { id: 'observatoire', act: 3, name: 'L’Observatoire', of: 'de l’Observatoire', n: 19, scrap: 540, hp: 0.42, b: [6.8, 0.21, 0.008], theme: 'observatoire',
      powers: ['barrage', 'barricade', 'surtension'], pool: [['automate', 1, 0.7], ['corsaire', 1, 0.9], ['ingenieur', 2, 0.8], ['gargouille', 3, 0.7], ['cuirassier', 4, 0.7], ['nuee', 5, 0.7], ['spectre', 6, 0.6], ['saboteur', 7, 0.6], ['golem', 8, 0.6], ['rodeur', 9, 0.6]],
      paths: [[[-2, 4], [9, 4], [9, 13], [17, 13], [17, 7], [31, 7]], [[17, -2], [17, 7], [31, 7]]], socles: 14,
      intro: 'Les coupoles de l’Observatoire. Les corsaires du ciel esquivent les projectiles, et les ingénieurs de la Brume réparent et cuirassent leurs troupes.',
      defi: { id: 'observatoire', text: 'Aucun corsaire ne passe.' } },
    { id: 'tour', act: 3, name: 'Le Chantier de la Tour', of: 'de la Tour', n: 20, scrap: 560, hp: 0.58, b: [7, 0.21, 0.008], theme: 'tour',
      powers: ['barrage', 'barricade', 'surtension'], pool: [['automate', 1, 0.7], ['cuirassier', 1, 0.7], ['saboteur', 2, 0.7], ['gargouille', 2, 0.7], ['golem', 3, 0.7], ['titan', 6, 0.4], ['ingenieur', 7, 0.6], ['corsaire', 8, 0.6], ['bouclier', 9, 0.6], ['spectre', 10, 0.5]],
      extra: { 14: [['colosse', 1]] },
      paths: [[[-2, 14], [5, 14], [5, 5], [12, 5], [12, 12], [19, 12], [19, 3], [26, 3], [26, 10], [31, 10]]], socles: 15,
      intro: 'On rivète une tour de fer de trois cents mètres. Poutrelles, grues, et les premiers titans de fonte, que rien n’arrête.',
      defi: { id: 'tour', text: 'Gagner sans vendre aucune machine.' } },
    { id: 'aerodrome', act: 3, name: 'L’Aérodrome', of: 'de l’Aérodrome', n: 22, scrap: 600, hp: 0.64, b: [7.2, 0.21, 0.008], theme: 'aerodrome',
      powers: ['barrage', 'barricade', 'surtension'], pool: [['vespere', 1, 0.8], ['corsaire', 1, 0.8], ['nuee', 1, 0.7], ['automate', 1, 0.6], ['gargouille', 2, 0.8], ['dirigeable', 4, 0.6], ['ingenieur', 5, 0.6], ['titan', 7, 0.4], ['saboteur', 8, 0.6], ['cuirassier', 9, 0.5]],
      extra: { 11: [['leviathan', 1]], 22: [['amiral', 1]] },
      paths: [[[-2, 7], [8, 7], [8, 12], [15, 12], [15, 7], [22, 7], [22, 13], [31, 13]], [[8, -2], [8, 7], [8, 12], [15, 12], [15, 7], [22, 7], [22, 13], [31, 13]]], socles: 15,
      intro: 'Hangars, mâts d’amarrage et ballons captifs. Presque tout ce qui vient vole : le mortier et la caserne y seront de peu d’aide. L’Amiral clôt la nuit.',
      defi: { id: 'aerodrome', text: 'L’Amiral n’éteint aucune lumière.' } },
    { id: 'flotte', act: 3, name: 'La Flotte', of: 'de la Flotte', n: 24, scrap: 640, hp: 0.58, b: [7.4, 0.2, 0.008], theme: 'flotte',
      powers: ['barrage', 'barricade', 'surtension'], pool: [['automate', 1, 0.6], ['corsaire', 1, 0.8], ['gargouille', 1, 0.7], ['cuirassier', 2, 0.6], ['nuee', 3, 0.6], ['dirigeable', 4, 0.5], ['titan', 5, 0.4], ['ingenieur', 6, 0.6], ['bouclier', 7, 0.6], ['saboteur', 8, 0.5], ['spectre', 9, 0.5], ['golem', 10, 0.5]],
      extra: { 12: [['leviathan', 1]], 18: [['loco', 1], ['hydre', 1]], 24: [['amiral', 1]] },
      paths: [[[-2, 5], [7, 5], [7, 10], [14, 10], [14, 5], [21, 5], [21, 13], [28, 13], [28, 8], [31, 8]], [[-2, 15], [14, 15], [14, 10], [14, 5], [21, 5], [21, 13], [28, 13], [28, 8], [31, 8]]], socles: 15,
      intro: 'On se bat sur les ponts de la flotte de Brume, reliés par des passerelles au-dessus des nuages. Le Léviathan, l’Hydre, puis l’Amiral.',
      defi: { id: 'flotte', text: 'Gagner avec 20 lumières.' } },
    { id: 'coeur', act: 3, name: 'Le Cœur de la Brume', of: 'du Cœur de la Brume', n: 25, scrap: 700, hp: 0.68, b: [7.6, 0.2, 0.008], theme: 'coeur',
      powers: ['barrage', 'barricade', 'surtension'], pool: [['automate', 1, 0.5], ['spectre', 1, 0.7], ['corsaire', 1, 0.6], ['cuirassier', 2, 0.6], ['gargouille', 2, 0.6], ['golem', 3, 0.6], ['bouclier', 4, 0.6], ['ingenieur', 5, 0.6], ['saboteur', 6, 0.5], ['titan', 7, 0.4], ['nuee', 8, 0.5], ['taupe', 9, 0.5], ['rodeur', 10, 0.5]],
      extra: { 8: [['colosse', 1]], 15: [['foreuse', 1], ['leviathan', 1]], 25: [['reine', 1]] },
      paths: [[[-2, 3], [8, 3], [8, 9], [16, 9], [16, 6], [22, 6], [22, 10], [28, 10]], [[-2, 15], [8, 15], [8, 9], [16, 9], [16, 6], [22, 6], [22, 10], [28, 10]]], socles: 16,
      intro: 'Au-dessus des nuages, la Brume se condense en une reine de vapeur et de verre. C’est la dernière nuit : tout ce que tu as appris, tout ce que l’Atelier t’a donné.',
      defi: { id: 'coeur', text: 'Gagner en mode Insomniaque.' } },
  ];
  LEVELS.forEach((L, i) => { L.index = i; });

  // carte du mode sans fin : 2400 × 1520, quatre entrées, Lanterne au centre-est
  const ENDLESS_MAP = {
    id: 'grande', act: 0, name: 'La Grande Brume', of: 'de la Grande Brume', n: 0, scrap: 1500, hp: 1, b: [7, 0.22, 0.009], theme: 'grande', W: 2400, H: 1520,
    powers: ['barrage', 'barricade', 'surtension'],
    paths: [
      [[-2, 6], [10, 6], [10, 14], [20, 14], [20, 8], [30, 8], [30, 19], [40, 19], [40, 24], [46, 24], [46, 19], [50, 19]],
      [[-2, 32], [8, 32], [8, 24], [18, 24], [18, 30], [30, 30], [30, 19], [40, 19], [40, 24], [46, 24], [46, 19], [50, 19]],
      [[24, -2], [24, 4], [36, 4], [36, 12], [44, 12], [44, 19], [50, 19]],
      [[62, 34], [54, 34], [54, 28], [46, 28], [46, 24], [46, 19], [50, 19]],
    ], socles: 52,
  };

  /* ------------------------------------------------------------------------
     Mode sans fin : événements et mutations
     ------------------------------------------------------------------------ */
  const EVENTS = [
    { id: 'maree', name: 'Marée de Brume', desc: 'Toutes les entrées s’ouvrent et la vague compte 50 % d’ennemis en plus.' },
    { id: 'nuit', name: 'Nuit sans lune', desc: 'Les lumières perdent 40 % de rayon et des rôdeurs se mêlent à la vague.' },
    { id: 'orage', name: 'Orage', desc: 'Il pleut : tous les ennemis sont mouillés (Tesla +40 %, le feu ne prend plus).' },
    { id: 'froid', name: 'Grand froid', desc: 'Les ennemis avancent 15 % moins vite mais le feu fait 30 % de moins.' },
    { id: 'cortege', name: 'Cortège', desc: 'Un monstre ouvre la vague, escorté.' },
    { id: 'ruee', name: 'Ruée', desc: 'Les ennemis vont 30 % plus vite pendant cette vague.' },
    { id: 'epaisse', name: 'Brume épaisse', desc: 'Chaque ennemi porte une bulle de brume qui absorbe des dégâts.' },
  ];
  const MUTATIONS = [
    { id: 'blindage', name: 'Blindage', desc: '+12 points de résistance balistique.' },
    { id: 'isolation', name: 'Isolation', desc: '+12 points de résistance électrique.' },
    { id: 'ignifuge', name: 'Ignifuge', desc: '+12 points de résistance thermique.' },
    { id: 'regen', name: 'Régénération', desc: 'Les ennemis récupèrent 1 % de vie par seconde.' },
    { id: 'vitesse', name: 'Vélocité', desc: '+8 % de vitesse.' },
    { id: 'scission', name: 'Scission', desc: '15 % des ennemis se dédoublent en mourant.' },
    { id: 'ombre', name: 'Ombre', desc: '10 % des ennemis deviennent furtifs.' },
    { id: 'etanche', name: 'Étanchéité', desc: '+12 points de résistance chimique.' },
  ];

  const DIFFS = {
    flaneur: { name: 'Flâneur', hp: 0.72, scrap: 1.15, desc: 'Ennemis −28 % de vie, +15 % de ferraille.' },
    veilleur: { name: 'Veilleur', hp: 1, scrap: 1, desc: 'La nuit prévue.' },
    insomniaque: { name: 'Insomniaque', hp: 1.35, scrap: 0.9, desc: 'Ennemis +35 % de vie, −10 % de ferraille.' },
  };

  const ACTS = [
    { n: 1, name: 'Lutèce', sub: 'Acte I', desc: 'La Brume sort de la Seine et envahit la ville.' },
    { n: 2, name: 'Les Profondeurs', sub: 'Acte II', desc: 'Égouts, catacombes et carrières : on descend chercher sa source.' },
    { n: 3, name: 'Les Hauteurs', sub: 'Acte III', desc: 'Des toits jusqu’à la flotte de Brume, au-dessus des nuages.' },
  ];

  return { RT, RT_NAMES, DIST, DIST_NAMES, DMG, TOWERS, TOWER_ORDER, MODE_NAMES, ENEMIES, ENEMY_ORDER, TP, SPACING, POWERS, PATENTS, PATENT_COLS, LEVELS, ENDLESS_MAP, EVENTS, MUTATIONS, DIFFS, ACTS };
})();
if (typeof module !== 'undefined') module.exports = VDATA;
