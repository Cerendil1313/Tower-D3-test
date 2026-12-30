# petit serveur : la racine est /home/claude/v3 ; /test/assets/ sert les cartes provisoires tant que les vraies manquent
import http.server,os,sys
R='/home/claude/v3'
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=R,**k)
    def translate_path(s,p):
        q=p.split('?')[0]
        if '/assets/' in q:
            n=q.split('/assets/')[1]; f=f'{R}/assets/{n}'
            if n=='meta.json':
                import json; m=json.load(open(R+'/assets/meta.json')); b=json.load(open(R+'/test/tmp/meta.json')); m.setdefault('carte',b['carte']); json.dump(m,open(R+'/test/tmp/meta2.json','w')); return R+'/test/tmp/meta2.json'
            return f if os.path.exists(f) else f'{R}/test/tmp/{n}'
        return super().translate_path(p)
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1]) if len(sys.argv)>1 else 8123),H).serve_forever()
