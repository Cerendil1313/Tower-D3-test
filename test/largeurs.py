import sys; sys.path.insert(0,'/home/claude/v3/test')
from nav import *
g=G('http://127.0.0.1:8123/index.html',1600,900)
for i in range(80):
    if g.ev('()=>!!(window.__v3&&window.__v3.pret)'): break
    time.sleep(.5)
time.sleep(1.2); g.ev("()=>{__v3.stop=true;__v3.start();const w=__v3.w;w.s.scrap=1388;w.h.a=380;w.h.b=340;w.h.v=28;__v3.w.s.wave=12;w.h.mach[0].lvl=3;w.inflow}")
for W,H in((1920,1000),(1700,900),(1600,900),(1500,850),(1440,800),(1366,680),(1280,640),(1200,700),(1100,700),(1024,700),(990,640)):
    g.p.set_viewport_size({'width':W,'height':H}); time.sleep(.15); g.ev("()=>{__v3.act('call');__v3.layout();__v3.refresh()}"); print(W,H,g.ev("()=>{const t=document.querySelector('#top'),k=document.querySelector('#tools'),s=document.querySelector('#side');return {top:[t.scrollWidth,t.clientWidth],outils:[k.scrollWidth,k.clientWidth],cote:s.clientWidth,s:+R3.s.toFixed(2),pad:Object.values(R3.pad).map(Math.round)}}"))
g.fin()
