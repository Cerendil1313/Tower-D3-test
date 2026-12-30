const {run}=require('./cherche.js'),fs=require('fs');const F=['gun','mortar','tesla','phare'];
const plan=JSON.parse(fs.readFileSync(__dirname+'/plan_fort.json'));
const all=v=>Object.fromEntries(F.map(f=>[f,v])); const T=[['tout A',all('A')],['tout S',all('S')],['tout I',all('I')]]; F.forEach(f=>{for(const v of ['S','I'])T.push([f+' '+v,Object.assign(all('A'),{[f]:v})]);});
const hs=[0.65]; for(const [n,doc] of T){const o=hs.map(hp=>{const {w}=run(plan,'veilleur',hp,{doc});const D={};w.s.towers.forEach(t=>{if(t)D[t.type]=(D[t.type]||0)+t.dmg;});return (w.s.status==='won'?'GAGNE '+w.s.lives:'v'+w.s.wave)+' r'+w.force()+' ép'+Math.round(100*w.h.got/(w.h.got+w.h.lost+1))+'% '+Math.round(100*w.rendement())+'% acier'+Math.round(w.h.made.a);});console.log(n.padEnd(12),o.join(' | '));}
