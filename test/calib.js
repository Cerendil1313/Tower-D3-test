// Trois joueurs types dans les trois difficultés, pour choisir NUIT.hp
const {run}=require('./cherche.js'),fs=require('fs');
const P={ fort:JSON.parse(fs.readFileSync(__dirname+'/plan_insomniaque.json')),
  correct:['gA','rA','t2','t3','eF','rF','rS','gG','t1','t6','eE','rE','gQ','eB','fB','rB','t4','gT','oC','eC','rC','t0','mD','k','u1','t11','t5','u2','u7','u3','t7','t9','t10','u5','u6','t8'],
  apprenti:['gA','rA','t2','t3','t1','eF','rF','t4','t6','t0','eB','fB','rB','gG','rG','t5','t7','t9','t10','t11'], rien:['t2','t3','t1','t4','t6'] };
const hs=(process.argv[2]||'0.5,0.6,0.7').split(',').map(Number),D=(process.argv[3]||'flaneur,veilleur,insomniaque').split(',');
for(const d of D)for(const l in P){const react={fort:1.5,correct:2.5,apprenti:4,rien:4}[l];console.log(d.padEnd(12),l.padEnd(9),hs.map(hp=>{const {w}=run(P[l],d,hp,{react,push:process.argv[4]==='push'});return hp+': '+(w.s.status==='won'?'GAGNE '+w.s.lives:'v'+w.s.wave)+' r'+w.force()+' ép'+Math.round(100*w.h.got/(w.h.got+w.h.lost+1))+'%';}).join(' | '));}
