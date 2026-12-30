// Cherche tout seul un bon ordre de construction (montée de colline), pour régler la difficulté sur un joueur solide.
const V3=require('../js/recolte.js'),{line}=require('./bot.js'),fs=require('fs');
// atomes : tout ce qu'un joueur peut poser. Un « groupe » = machine + son rail.
const A={
  t0:['T',0,'gun'],t1:['T',1,'gun'],t2:['T',2,'gun'],t3:['T',3,'mortar'],t4:['T',4,'tesla'],t5:['T',5,'phare'],t6:['T',6,'phare'],t7:['T',7,'mortar'],t8:['T',8,'gun'],t9:['T',9,'gun'],t10:['T',10,'tesla'],t11:['T',11,'mortar'],
  m0:['T',0,'mortar'],g7:['T',7,'gun'],x6:['T',6,'tesla'],x0:['T',0,'tesla'],x7:['T',7,'tesla'],m9:['T',9,'mortar'],g4:['T',4,'gun'],
  gQ:['P','glan',16,6],
  gA:['P','glan',10,14],rA:['R',line([11,16],[11,18],[22,18])],
  eF:['P','ext',30,19],rF:['R',line([29,20],[24,20],[24,19])],
  gG:['P','glan',19,13],rG:['R',[[20,15],[20,16]]],rS:['R',line([23,16],[20,16],[20,15],[15,15],[15,11],[12,11])],
  eB:['P','ext',23,9],fB:['P','forge',22,14],rB:['R',line([24,11],[24,16])],
  oC:['P','fond',18,19],eC:['P','ext',3,13],rC:['R',line([5,14],[5,21],[23,21],[23,19])],
  eE:['P','ext',13,1],rE:['R',line([13,3],[13,5],[17,5],[17,3],[21,3],[21,8],[22,8],[22,11],[21,11],[21,17],[22,17])],
  mD:['P','manu',19,11],gT:['P','glan',11,5],k:['P','capt',22,6],
  u1:['M','forge',0],u2:['M','forge',1],u3:['M','fond',0],u4:['M','manu',0],u5:['M','glan',0],u6:['M','glan',1],u7:['M','depot',0],u8:['M','ext',0],u9:['M','ext',1],
};
const SPEC={gun:'A',mortar:'B',tesla:'B',phare:'B'};
function mk(w,plan,o){ // rend une fonction « réfléchir », à appeler toutes les o.react secondes
  o=o||{}; const h=w.h; let k=0; w._skip=[];
  const no=(a,r)=>{ if(!r.ok&&r.reason&&!/manque/.test(r.reason)){w._skip.push(a+' '+r.reason);return true;}return r.ok; };
  const act=a=>{ const q=A[a]; if(q[0]==='T')return w.s.towers[q[1]]?true:w.build(q[1],q[2]).ok; if(q[0]==='P')return no(a,w.put(q[1],q[2],q[3])); if(q[0]==='R')return no(a,w.lay(q[1])); const m=h.mach.filter(z=>z.type===q[1])[q[2]];if(m)w.order({kind:'hup',m});return true; };
  const cost=a=>{ const q=A[a]; return q[0]==='T'?V3.towerCost(q[2],1).f:q[0]==='P'?V3.MT[q[1]].cost.f:q[0]==='R'?w.railCost(q[1]):0; };
  const think=()=>{
    const f=w.s.scrap;
    const empty=h.lines.find(L=>!L.wg.length); if(empty){ if(w.idle()>0||w.buyWagon().ok)w.wagon(empty,1); }
    else if(o.wag!==false){ const over=h.lines.filter(L=>L.wg.length<4&&L.st.some(q=>q.m&&q.m.state==='plein'&&Object.keys(q.m.out).some(x=>q.m.out[x]>5&&w.want(L,x,q.m)[0]>4))).sort((p,q)=>p.wg.length-q.wg.length)[0]; if(over&&(w.idle()>0||(f>=55&&w.buyWagon().ok)))w.wagon(over,1); }
    h.keep=k<plan.length?Math.max(40,Math.min(w.cap('f')*.8,cost(plan[k])+20)):60;
    if(h.v>=2||(h.v>=1&&w.s.lives<8)){ const e=w.s.enemies.filter(e=>!e.fly&&!e.dead).sort((p,q)=>w.remain(p)-w.remain(q))[0]; if(e&&w.remain(e)<700)w.barrage(e.x,e.y); }
    for(const m of h.mach)if(m.panne>3&&f>40)w.repair(m);
    if(o.push)for(const m of h.mach)if(['forge','fond'].includes(m.type)&&m.state==='marche'&&m.push<=0&&m.cool<=0&&(m.inp.c||0)>12)w.pushM(m);
    if(k<plan.length&&act(plan[k]))k++;
    const q=h.orders.filter(x=>x.kind==='up').length;
    if(q<2&&(o.up!==false)){ const c=w.s.towers.map((tw,si)=>tw?{si,tw}:null).filter(x=>x&&!x.tw.pend&&x.tw.lvl<6&&!h.orders.some(z=>z.si===x.si)&&!(x.tw.lvl>=3&&w.linkWhy(x.si))); const G=o.focus||0; c.forEach(x=>{x.v=x.tw.lvl-(x.tw.lvl>=3?G:0);}); c.sort((p,q)=>p.v-q.v||q.tw.dmg-p.tw.dmg); if(c[0]&&(c[0].tw.lvl<2||h.a>5||h.made.a>0))w.order({kind:'up',si:c[0].si,spec:SPEC[c[0].tw.type]}); }
    for(const m of h.mach.filter(m=>m.type==='ext'&&m.state==='epuise'))w.remove(m);
    if(h.lines.some(L=>L.st.length===1)){ const L=h.lines.find(L=>L.st.length===1&&L.wg.length); if(L)w.wagon(L,-1); }
  };
  think.first=()=>{ let g=0; while(k<plan.length&&g++<40&&act(plan[k]))k++; }; think.k=()=>k; return think;
}
function run(plan,diff,hp,o){
  o=o||{}; const w=new V3.World3(diff,o.doc||{},{headless:true}),dt=o.dt||1/30; w.hpK=hp/V3.NUIT.hp; const th=mk(w,plan,o); let next=0; th.first(); w.start();
  while(w.s.status==='run'&&w.s.t<1500){ w.step(dt); if(w.s.t<next)continue; next=w.s.t+(o.react||1.5); th(); }
  return {w,k:th.k(),n:plan.length};
}
const score=(plan,hp,o)=>{const {w}=run(plan,process.env.DIFF||'veilleur',hp,o);return (w.s.status==='won'?1000+w.s.lives*20:w.s.wave*20)+w.h.defense/w.h.defN*10;};
module.exports={run,mk,A,score};
if(require.main===module){
  const [,,hp='0.7',sec='200',seed='1',from]=process.argv; let r=+seed*7919; const rnd=()=>{r=(r*16807)%2147483647;return r/2147483647;};
  let best=from?JSON.parse(fs.readFileSync(from)):['gA','rA','t2','t3','eF','rF','rS','gG','t1','t6','eE','rE','gQ','eB','fB','rB','t4','gT','oC','eC','rC','t0','mD','k','u1','t11','t5','u2','u7','u3','t7','t9','t10','u5','u6','t8'],O={focus:+(process.argv[6]||0)},bs=score(best,+hp,O); const all=Object.keys(A),t0=Date.now(); let n=0;
  while(Date.now()-t0<sec*1000){ const p=best.slice(),m=1+Math.floor(rnd()*3); for(let q=0;q<m;q++){ const z=rnd(),i=Math.floor(rnd()*p.length),j=Math.floor(rnd()*p.length); if(z<.6){const [x]=p.splice(i,1);p.splice(j,0,x);}else if(z<.8){const c=all.filter(a=>!p.includes(a));if(c.length)p.splice(i,0,c[Math.floor(rnd()*c.length)]);}else p.splice(i,1);} const s=score(p,+hp,O);n++; if(s>=bs){ if(s>bs)console.log(Math.round((Date.now()-t0)/1000)+'s',s.toFixed(1)); best=p;bs=s; } }
  console.log(n,'essais',bs.toFixed(1)); fs.writeFileSync('/tmp/best'+seed+'.json',JSON.stringify(best)); console.log(best.join(' '));
}
