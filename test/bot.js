// Joueur automatique : suit un plan raisonnable, étape par étape.
const V3=require('../js/recolte.js');
const line=(...p)=>{const c=[p[0].slice()];for(let n=1;n<p.length;n++){let [i,j]=c[c.length-1];const [a,b]=p[n];while(i!==a||j!==b){i+=Math.sign(a-i);if(i===c[c.length-1][0])j+=Math.sign(b-j);c.push([i,j]);}}return c;};
function plan(o){ // étapes : [nom, fonction(w) -> vrai quand c'est fait]
  const T=(si,t)=>['tour '+t+'@'+si,w=>w.s.towers[si]?true:w.build(si,t).ok];
  const P=(t,i,j)=>['place '+t,w=>w.put(t,i,j).ok];
  const R=(n,cells,wg)=>['rail '+n,w=>{const r=w.lay(cells);if(!r.ok)return r.reason&&!/manque/.test(r.reason)?(w._err=(w._err||[]).concat(n+': '+r.reason),true):false;r.L.tag=n;for(let k=1;k<wg;k++)w.wagon(r.L,1);return true;}];
  const W=(tag)=>['wagon',w=>{if(w.idle()<=0&&!w.buyWagon().ok)return false;const L=w.h.lines.find(l=>l.tag===tag);if(L)w.wagon(L,1);return true;}];
  const M=(t,k,spec)=>['niveau '+t,w=>{const m=w.h.mach.filter(q=>q.type===t)[k||0];if(m)w.order({kind:'hup',m,spec});return true;}];
  const S=['depart',w=>{w.start();return true;}];
  const U=(si,spec)=>['evolue '+si,w=>{w.order({kind:'up',si,spec});return true;}];
  const full=[P('glan',10,14),R('A',line([11,16],[11,18],[22,18]),2),T(3,'gun'),T(4,'mortar'),P('ext',30,19),R('F',line([29,20],[24,20],[24,19]),1),S,W('A'),U(3),T(2,'gun'),U(4),
    P('glan',16,14),R('G',[[16,16],[17,16]],1),T(8,'cryo'),P('ext',23,9),P('forge',22,14),R('B',line([24,11],[24,16]),1),U(3),T(5,'tesla'),U(4),U(2),T(0,'gun'),
    P('fond',18,19),P('ext',3,13),R('C',line([5,14],[5,21],[23,21],[23,19]),2),T(10,'mortar'),P('ext',13,1),R('E',line([15,2],[17,2],[17,3],[21,3],[21,8],[22,8],[22,11],[21,11],[21,15],[22,16]),2),M('forge',0),M('depot'),
    P('manu',20,12),R('D',line([19,12],[19,8],[20,8]),1),T(7,'phare'),P('capt',19,14),T(12,'gun'),P('glan',25,6),
    T(13,'tesla'),M('fond'),T(14,'gun'),M('forge',1),M('manu'),T(16,'mortar'),M('glan',0),M('glan',1),M('depot')];
  const light=[P('glan',10,14),R('A',line([11,16],[11,18],[22,18]),2),T(3,'gun'),S,T(4,'mortar'),U(3),U(4),T(2,'gun'),T(5,'gun'),T(8,'cryo'),T(0,'gun'),T(7,'mortar'),T(10,'gun'),T(12,'gun')];
  const none=[T(3,'gun'),T(4,'mortar'),S,T(2,'gun'),T(5,'gun'),T(8,'gun')];
  return o==='plein'?full:o==='leger'?light:none;
}
const PRI={plein:[3,4,2,8,10,5,0,12,13,7,14,16],leger:[3,4,2,8,5,0,7,10,12],rien:[]};
const SPEC={gun:'A',mortar:'B',tesla:'B',cryo:'A',phare:'B',caserne:'A',alambic:'A'};
function play(diff,level,opt){
  opt=opt||{}; const w=new V3.World3(diff,opt.doc||{},{headless:true}),steps=plan(level),react=opt.react||1.5; let k=0,next=0,h=w.h; const dt=1/60; let prep=0;
  w.hpK=(opt.hp||V3.NUIT.hp)/V3.NUIT.hp;
  while(w.s.status==='prep'&&prep++<60){ if(k<steps.length&&steps[k][1](w))k++; else if(w.s.status==='prep'&&prep>40)w.start(); }
  const smart=level==='plein';
  while(w.s.status==='run'&&w.s.t<2400){
    w.step(dt); if(w.s.t<next)continue; next=w.s.t+react; const f=w.s.scrap;
    if(smart){ // tenir la logistique : un wagon par ligne, puis renfort là où ça déborde
      const empty=h.lines.find(L=>!L.wg.length); if(empty){ if(w.idle()>0||w.buyWagon().ok)w.wagon(empty,1); }
      else { const over=h.lines.filter(L=>L.wg.length<4&&L.st.some(q=>q.m&&q.m.state==='plein'&&Object.keys(q.m.out).some(x=>q.m.out[x]>5&&w.want(L,x,q.m)[0]>4))).sort((p,q)=>p.wg.length-q.wg.length)[0]; if(over&&(w.idle()>0||(f>=55&&w.buyWagon().ok)))w.wagon(over,1); }
      { const st=steps[k]&&steps[k][0]||'',nm=st.split(/[ @]/),c=nm[0]==='tour'?V3.towerCost(nm[1],1).f:nm[0]==='place'?(V3.MT[nm[1]].cost.f):nm[0]==='rail'?60:0; h.keep=Math.max(40,Math.min(w.cap('f')*.8,c+30)); }
      if(f>w.cap('f')*.85&&h.a<40){ const m=h.mach.filter(q=>q.type==='forge').sort((p,q)=>p.lvl-q.lvl)[0]; if(m&&m.lvl<3)w.order({kind:'hup',m}); }
      if(h.v>=2){ const e=w.s.enemies.filter(e=>!e.fly&&!e.dead).sort((p,q)=>w.remain(p)-w.remain(q))[0]; if(e&&w.remain(e)<900)w.barrage(e.x,e.y); }
      for(const m of h.mach)if(m.panne>3&&f>60)w.repair(m);
      if(opt.push)for(const m of h.mach)if(['forge','fond'].includes(m.type)&&m.state==='marche'&&m.push<=0&&m.cool<=0&&(m.inp.c||0)>8)w.pushM(m);
    }
    const q=h.orders.filter(o=>o.kind==='up').length;
    if(q<2&&(k>=steps.length||w.s.t>150)){ const c=PRI[level].map(si=>w.s.towers[si]?{si,tw:w.s.towers[si]}:null).filter(x=>x&&!x.tw.pend&&x.tw.lvl<6&&!h.orders.some(o=>o.si===x.si)); c.sort((p,q)=>p.tw.lvl-q.tw.lvl); let n=2-q; for(const x of c){ if(n<=0)break; if(x.tw.lvl>=3&&w.linkWhy(x.si))continue; w.order({kind:'up',si:x.si,spec:SPEC[x.tw.type]}); n--; } }
    if(k<steps.length&&steps[k][1](w))k++;
    for(const m of h.mach.filter(m=>m.type==='ext'&&m.state==='epuise'))w.remove(m);
  }
  return {w,k,n:steps.length};
}
module.exports={play,line,plan};
if(require.main===module){
  const [,,diff='veilleur',level='plein',hp]=process.argv; const t=Date.now(); const {w,k,n}=play(diff,level,{hp:hp?+hp:0});
  console.log(w.report()); console.log('etapes',k+'/'+n,'err',w._err||'','calcul',Date.now()-t,'ms');
  console.log('commandes en attente',w.h.orders.map(o=>o.label+(o.why?' ('+o.why+')':'')).join(' ; '));
}
