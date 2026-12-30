# coût en JavaScript d'une image (sans la carte graphique) et d'un pas de jeu
import sys; sys.path.insert(0,'/home/claude/v3/test')
from p1 import *
g.ev("()=>{__v3.P.guide=false; __v3.start();}")
print(g.ev("""()=>{const w=__v3.w; const b=(si,t,l,z)=>{w.s.scrap=1e6; w.build(si,t); for(let i=1;i<l;i++) w.raise(si,i>=3?z:undefined);}; [[0,'gun',6,'A'],[1,'mortar',6,'B'],[2,'tesla',6,'A'],[3,'gun',6,'B'],[4,'mortar',6,'A'],[5,'tesla',6,'B'],[6,'phare',6,'A'],[7,'gun',6,'A'],[8,'mortar',6,'A'],[9,'phare',6,'B'],[10,'tesla',6,'B'],[11,'gun',6,'A']].forEach(q=>b(...q)); w.hpK=60; w.s.wave=14; __v3.act('call'); w.s.next=.1; for(let i=0;i<60*30;i++) w.step(1/60); w.fx.length=0; __v3.image(1/60,3); const f=GL3.frame; GL3.frame=()=>{}; let t=performance.now(); for(let i=0;i<120;i++) __v3.image(1/60,1); const a=(performance.now()-t)/120; GL3.frame=f; t=performance.now(); for(let i=0;i<600;i++) w.step(1/60); return {image_js_ms:a.toFixed(2), pas_ms:((performance.now()-t)/600).toFixed(3), ennemis:w.s.enemies.length, stats:R3.stats}; }"""))
g.fin()
