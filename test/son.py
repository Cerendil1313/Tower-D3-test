# les sons ne plantent pas : on les joue tous et on mesure le niveau de sortie
import sys; sys.path.insert(0,'/home/claude/v3/test')
from nav import *
import nav
nav.ARGS.append('--autoplay-policy=no-user-gesture-required')
g=G('http://127.0.0.1:8123/test/son.html',400,300)
print(g.ev("""async()=>{ SND.init(); await new Promise(r=>setTimeout(r,600)); const L=['gun','snipe','gauss','mortar','boom','tesla','foudre','phare','kill','build','upgrade','sell','wave','boss','leak','win','lose','click','error','coin','rail','vapeur','power','web','stomp','tonnerre']; const o={}; const O=window.__ac; for(const n of L){ let m=0; SND.sfx(n,n==='power'?'barrage':n==='tonnerre'?0.05:4); const a=window.__an, d=new Float32Array(a.fftSize); const t=performance.now(); while(performance.now()-t<450){ a.getFloatTimeDomainData(d); for(const v of d) m=Math.max(m,Math.abs(v)); await new Promise(r=>setTimeout(r,20)); } o[n]=+m.toFixed(2); } return o; }""")); print(g.log); g.fin()
