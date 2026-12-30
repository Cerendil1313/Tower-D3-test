import sys,time,json
from playwright.sync_api import sync_playwright
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-features=HttpsUpgrades']
class G:
    def __init__(s,url='http://127.0.0.1:8123/test/essai.html',w=1600,h=900,dpr=1):
        s.pw=sync_playwright().start(); s.b=s.pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); s.c=s.b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr); s.p=s.c.new_page(); s.p.set_default_timeout(120000); s.log=[]
        s.p.on('console',lambda m: s.log.append(m.type+' '+m.text) if m.type in('error','warning') else None); s.p.on('response',lambda r: s.log.append(f'{r.status} {r.url}') if r.status>=400 else None); s.p.on('pageerror',lambda e: s.log.append('page '+str(e))); s.p.goto(url)
    def ev(s,js,a=None): return s.p.evaluate(js,a) if a is not None else s.p.evaluate(js)
    def shot(s,f,clip=None,q=None): s.p.screenshot(path=f,clip=clip) if not q else s.p.screenshot(path=f,clip=clip,type='jpeg',quality=q)
    def fin(s): s.b.close(); s.pw.stop()
