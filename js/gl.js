/* ==========================================================================
   VEILLEURS III · moteur d'image (WebGL2)
   Les images viennent de Blender avec, pour chaque pixel, sa couleur, sa matière,
   son orientation et sa hauteur. Le jeu peut donc éclairer la scène en direct
   (tirs, explosions, lampes, éclairs) et cacher correctement ce qui est derrière.
   Repère : X, Y en pixels logiques (Y vers le bas), Z en unités de 32 px.
   Écran : sx = X ; sy = 0,75·Y − 0,6614·32·Z.
   ========================================================================== */
var GL3 = (function () {
  'use strict';
  const SE = 0.75, CE = Math.sqrt(1 - SE * SE), U = 32, KZ = CE * U;
  const G = { SE, CE, U, KZ, q: 1, tex: {}, meta: {}, ok: false };
  let gl, cv, HDR, W = 0, H = 0, T = {}, P = {}, vaoQuad, inst, instFx, instL;

  const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
const float SE=${SE.toFixed(6)}, CE=${CE.toFixed(6)}, KZ=${KZ.toFixed(6)};
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}
vec3 lin(vec3 c){return pow(c,vec3(2.2))*2.;}
`;
  const VQ = HEAD + `layout(location=0) in vec2 q; out vec2 uv; void main(){uv=q; gl_Position=vec4(q*2.-1.,0.,1.);}`;

  // ------------------------------------------------ terrain
  const FMAP = HEAD + `in vec2 uv; uniform sampler2D C,M,B,A; uniform vec4 uV; uniform vec4 uR; uniform vec3 uMoon; uniform float uBec,uAube,uT,uPluie; uniform vec2 uRes;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
vec2 ronds(vec2 p){vec2 n=vec2(0.);for(int k=0;k<2;k++){vec2 g=p*(k==0?.052:.081)+float(k)*7.3,i=floor(g),f=fract(g)-.5;float r=h21(i+float(k)*3.1),t=fract(uT*(.75+r*.5)+r*9.);vec2 c=f-(vec2(h21(i+5.),h21(i+9.))-.5)*.5;float d=length(c),w=(d-t*.42);n+=normalize(c+1e-4)*sin(w*62.)*smoothstep(.07,.0,abs(w))*(1.-t);}return n;}
void main(){
  vec2 px=vec2(uv.x,1.-uv.y)*uRes; vec2 s=(px-uV.xy)/uV.z; vec2 t=(s-uR.xy)/uR.zw;
  if(t.x<0.||t.y<0.||t.x>1.||t.y>1.){o0=vec4(.002,.002,.003,1);o1=vec4(0);o2=vec4(.5,.5,0,1);gl_FragDepth=.999;return;}
  vec3 c=lin(texture(C,t).rgb), al=pow(texture(M,vec2(t.x,t.y/3.)).rgb,vec3(2.2)); vec3 n=texture(M,vec2(t.x,(t.y+1.)/3.)).rgb*2.-1.; float z=texture(M,vec2(t.x,(t.y+2.)/3.)).r*8.; n=normalize(vec3(n.x,-n.y,max(n.z,.05)));
  vec3 bec=pow(texture(B,t).rgb,vec3(2.2)); bec=min(bec,vec3(.12))*vec3(1.18,.84,.52); vec3 au=lin(texture(A,t).rgb); float em=smoothstep(.55,1.3,max(c.r,c.g));
  if(z<.07&&uPluie>.01){vec2 w=vec2(s.x,(s.y+z*KZ)/SE); vec2 r=ronds(w)*uPluie*smoothstep(.90,.99,n.z); n=normalize(n+vec3(r*.55,0.)); c*=1.+dot(r,vec2(.5,-.7))*.35;}
  c=c*mix(uMoon,vec3(1.),em)+bec*uBec*(1.-uAube); c=mix(c,min(au*vec3(4.5,4.05,3.8),vec3(1.5)),uAube);
  float bd=smoothstep(0.,.045,t.x)*smoothstep(0.,.045,1.-t.x)*smoothstep(0.,.075,t.y)*smoothstep(0.,.05,1.-t.y); bd*=bd; c*=bd; al*=bd; o0=vec4(c,1.); o1=vec4(al,0.); o2=vec4(n.xy*.5+.5,z/8.,1.); gl_FragDepth=1.-(z+.5)/12.;}`;

  // ------------------------------------------------ sprites
  const VSPR = HEAD + `layout(location=0) in vec2 q; layout(location=1) in vec4 aP; layout(location=2) in vec4 aC; layout(location=3) in vec4 aS; layout(location=4) in vec4 aF; layout(location=5) in vec4 aT;
uniform vec4 uV; uniform vec2 uRes; out vec2 uv; out vec2 loc; flat out vec4 fx; flat out vec4 tint; flat out float z0;
void main(){vec2 d=(vec2(q.x,1.-q.y)*aS.xy-aS.zw)*.5*aP.w; vec2 s=vec2(aP.x,aP.y*SE-aP.z*KZ)+d; vec2 px=s*uV.z+uV.xy; uv=mix(aC.xy,aC.zw,vec2(q.x,1.-q.y)); loc=d; fx=aF; tint=aT; z0=aP.z; gl_Position=vec4(px.x/uRes.x*2.-1.,1.-px.y/uRes.y*2.,0.,1.);}`;
  const FSPR = HEAD + `in vec2 uv; in vec2 loc; flat in vec4 fx; flat in vec4 tint; flat in float z0; uniform sampler2D C,M; uniform vec3 uMoon; uniform float uAube,uT; uniform vec3 uAubeC;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
void main(){
  vec4 c=texture(C,uv); vec3 al=pow(texture(M,vec2(uv.x,uv.y/3.)).rgb,vec3(2.2)); vec3 n=texture(M,vec2(uv.x,(uv.y+1.)/3.)).rgb*2.-1.; float zl=texture(M,vec2(uv.x,(uv.y+2.)/3.)).r*8., z=zl+z0; n=normalize(vec3(n.x,-n.y,max(n.z,.05)));
  float a=c.a*tint.a; if(a<.02)discard; vec3 col=lin(c.rgb);
  float em=smoothstep(.55,1.2,max(max(col.r,col.g),col.b)); col*=mix(mix(uMoon,uAubeC,uAube),vec3(1.),em); int m=int(fx.x+.5); vec3 add=vec3(0.);
  if(m==1){ // construction : la forme sort de terre, de bas en haut
    float k=fx.y*fx.z+(fbm(loc*.13)-.5)*.35; if(zl>k)discard; float b=smoothstep(.34,0.,k-zl); add=vec3(1.,.50,.15)*b*b*2.0*(1.-fx.y*.6); }
  else if(m==2){ // mort : la Brume ronge le corps
    float k=fbm(loc*.16+fx.w)*.8+.2*clamp(1.-zl*.5,0.,1.); if(k<fx.y*1.05)discard; float b=smoothstep(.13,0.,k-fx.y*1.05); add=vec3(.42,.12,1.)*b*2.6; col*=1.-fx.y*.6; }
  else if(m==3){ // fantôme de pose
    float s=.5+.5*sin((loc.y+uT*22.)*.55); col=mix(col,tint.rgb*(.25+.5*max(max(col.r,col.g),col.b)),.55)+tint.rgb*s*.07; }
  else if(m==5){ // cloche de verre : la Brume monte dedans
    float t=clamp(zl/max(fx.z,.01),0.,1.), f=fbm(loc*.07+vec2(uT*.22,-uT*.35))*.7+fbm(loc*.16-vec2(uT*.3,uT*.2))*.5; float in_=smoothstep(fx.y+.05,fx.y-.05,t+(f-.6)*.12); float rim=pow(1.-clamp(n.y*CE+n.z*SE,0.,1.),2.); col=vec3(.045,.05,.07)*(.6+rim*5.)+in_*mix(vec3(.12,.03,.30),vec3(.62,.30,1.35),f)*(.55+.45*sin(uT*2.+f*6.)*.3+.4); a*=.42+.40*in_+.5*rim; col+=pow(max(dot(n,normalize(vec3(-.5,-.35,.8))),0.),12.)*vec3(.16,.18,.25); al*=.4; }
  if(m==4){float s=fx.y; col=mix(col,vec3(dot(col,vec3(.33)))*vec3(.5,.45,.6),s);}
  col*=m==3?vec3(1.):tint.rgb; col+=add+vec3(1.,.82,.6)*(m==0?fx.w:0.)*(.12+al); if(m==0&&fx.y>0.) col+=fx.y*pow(1.-clamp(n.y*CE+n.z*SE,0.,1.),1.5)*vec3(.46,.24,1.);
  a=clamp(a,0.,1.); o0=vec4(col*a,a); o1=vec4(al*a,a); o2=vec4((n.xy*.5+.5)*a,clamp(z/8.,0.,1.)*a,a); gl_FragDepth=1.-(z+.52)/12.;}`;

  // ------------------------------------------------ lumières (différées)
  const VLUM = HEAD + `layout(location=0) in vec2 q; layout(location=1) in vec4 aP; layout(location=2) in vec4 aC; layout(location=3) in vec4 aD; uniform vec4 uV; uniform vec2 uRes; flat out vec4 p,c,d; out vec2 uv;
void main(){vec2 s=vec2(aP.x,aP.y*SE-aP.z*KZ)+(q*2.-1.)*aP.w; vec2 px=s*uV.z+uV.xy; p=aP;c=aC;d=aD; vec2 n=vec2(px.x/uRes.x,1.-px.y/uRes.y); uv=n; gl_Position=vec4(n*2.-1.,0.,1.);}`;
  const FLUM = HEAD + `flat in vec4 p,c,d; in vec2 uv; uniform sampler2D A,N; uniform vec4 uV; uniform vec2 uRes; uniform float uPluie; out vec4 o;
void main(){vec4 al=texture(A,uv), g=texture(N,uv); vec2 s=(vec2(uv.x,1.-uv.y)*uRes-uV.xy)/uV.z; float z=g.b*8.; vec3 P=vec3(s.x,(s.y+z*KZ)/SE,z*32.); vec3 L=vec3(p.xy,p.z*32.)-P; float r=length(L); if(r>p.w)discard; L/=max(r,.01);
  vec3 n; n.xy=g.rg*2.-1.; n.z=sqrt(max(0.,1.-dot(n.xy,n.xy))); float k=1.-r/p.w; float at=k*k*(1.+2.2*k)/(1.+r*r*.0009); float nl=dot(n,L); nl=al.a>.5?max(0.,nl*.66+.34):max(0.,nl); if(d.w>0.){float ca=dot(normalize(-L.xy+1e-4),d.xy); at*=smoothstep(d.z,mix(d.z,1.,.7),ca)*2.; at*=mix(1.,3.,k)*smoothstep(20.,74.,length(p.xy-P.xy));}
  vec3 V=vec3(0.,CE,SE), h=normalize(L+V); float wet=mix(.10,1.,smoothstep(.93,.995,n.z)*smoothstep(.12,.02,z)*uPluie+(al.a>.5?.10:0.)); float sp=pow(max(0.,dot(n,h)),z<.07?90.:28.)*wet*(z<.07?2.6:1.2);
  float sol=mix(abs(c.a),1.,al.a); o=vec4(c.rgb*at*sol*(al.rgb*(nl*.86+.14)*1.6+sp*.35),0.);}`;
  const FSUN = HEAD + `in vec2 uv; uniform sampler2D A,N; uniform vec3 uD,uC; uniform float uSol; out vec4 o; void main(){vec4 al=texture(A,uv),g=texture(N,uv); vec3 n; n.xy=g.rg*2.-1.; n.z=sqrt(max(0.,1.-dot(n.xy,n.xy))); float l=max(0.,dot(n,uD)); vec3 h=normalize(uD+vec3(0.,CE,SE)); o=vec4(uC*(al.rgb*l+pow(max(0.,dot(n,h)),40.)*.10)*mix(uSol,1.,al.a),0.);}`;

  // ------------------------------------------------ particules, traits, halos
  const VFX = HEAD + `layout(location=0) in vec2 q; layout(location=1) in vec4 aP; layout(location=2) in vec4 aS; layout(location=3) in vec4 aC; layout(location=4) in vec4 aM; uniform vec4 uV; uniform vec2 uRes; out vec2 uv,pq; flat out vec4 c,m; out float z; 
void main(){vec2 l=(q-.5)*aS.xy; float cs=cos(aS.z),sn=sin(aS.z); vec2 r=vec2(l.x*cs-l.y*sn,l.x*sn+l.y*cs); vec2 s=vec2(aP.x,aP.y*SE-aP.z*KZ)+r; vec2 px=s*uV.z+uV.xy; float i=aM.x; vec2 ce=vec2(mod(i,4.),floor(i/4.)); uv=(ce+.004+q*.992)*.25; pq=q; c=aC; m=aM; z=m.z>1.5?1e3:(m.z>.5?mix(aP.z,aP.w,q.x):aP.z-r.y/KZ); vec2 n=vec2(px.x/uRes.x,1.-px.y/uRes.y); gl_Position=vec4(n*2.-1.,0.,1.);}`;
  const FFX = HEAD + `in vec2 uv,pq; flat in vec4 c,m; in float z; uniform sampler2D X,N; uniform vec2 uRes; out vec4 o; void main(){float t=texture(X,uv).r; float a=t*c.a; if(a<.003)discard; if(z<900.){float h=textureLod(N,gl_FragCoord.xy/uRes,0.).b*8.; a*=smoothstep(-.42,-.05,z-h+m.w);} o=vec4(c.rgb*a,a*m.y);}`;

  // ------------------------------------------------ halo et image finale
  const FBR = HEAD + `in vec2 uv; uniform sampler2D S; uniform vec2 uP; uniform float uS; out vec4 o; void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=min(texture(S,uv+d*uP).rgb,vec3(12.));}c*=.25;float l=max(max(c.r,c.g),c.b);c*=uS>0.?smoothstep(uS,uS+.9,l):1.;o=vec4(c,1.);}`;
  const FFL = HEAD + `in vec2 uv; uniform sampler2D S; uniform vec2 uP; out vec4 o; void main(){vec3 c=texture(S,uv).rgb*.2270;c+=(texture(S,uv+uP*1.3846).rgb+texture(S,uv-uP*1.3846).rgb)*.3162;c+=(texture(S,uv+uP*3.2308).rgb+texture(S,uv-uP*3.2308).rgb)*.0703;o=vec4(c,1.);}`;
  const FFIN = HEAD + `in vec2 uv; uniform sampler2D S,B1,B2,N; uniform vec4 uV; uniform vec2 uRes; uniform float uT,uPluie,uAube,uBrume,uExpo,uRouge,uGris; uniform vec4 uPorte; out vec4 o;
float pluie(vec2 p,float k,float v){p.x+=p.y*.13;p*=vec2(k,k*.055);p.y-=uT*v;vec2 i=floor(p);float r=h21(i);p.y+=r*5.;i=floor(p);vec2 f=fract(p);r=h21(i+3.);return smoothstep(.5-.05-.1*r,.5,f.x)*smoothstep(.5+.05+.1*r,.5,f.x)*smoothstep(0.,.3,f.y)*smoothstep(1.,.55,f.y)*step(.72,r);}
void main(){
  vec3 c=texture(S,uv).rgb; vec3 b1=texture(B1,uv).rgb,b2=texture(B2,uv).rgb; float z=texture(N,uv).b*8.; vec2 s=(vec2(uv.x,1.-uv.y)*uRes-uV.xy)/uV.z; vec2 w=vec2(s.x,(s.y+z*KZ)/SE);
  float f1=fbm(w*.0045+vec2(uT*.018,uT*.006)), f2=fbm(w*.013-vec2(uT*.045,-uT*.012)); float nappe=smoothstep(.34,.86,f1*.72+f2*.42)*exp(-z*1.15);
  float dp=length((w-uPorte.xy)*vec2(1.,1.35)); float por=exp(-dp*dp/(uPorte.z*uPorte.z))*(.55+.75*f2)*exp(-z*.42);
  float br=clamp(nappe*uBrume+por*uPorte.w,0.,.93)*(1.-uAube*.85);
  vec3 fc=mix(vec3(.030,.034,.052),vec3(.105,.045,.215),clamp(por*1.5+.10+.25*uBrume*f2,0.,1.)); fc=mix(fc,vec3(.42,.34,.34),uAube); c=mix(c,fc*(.8+.5*f2)+b2*1.15,br*.82);
  c+=b1*.34+b2*.42; float r=(pluie(uv*uRes/uRes.y*vec2(1.,-1.),58.,1.55)*.5+pluie(uv*uRes/uRes.y*vec2(1.,-1.)+3.1,34.,1.25)*.75)*uPluie; c+=r*(vec3(.030,.036,.050)+b2*.55+c*.10);
  c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.62,.70,.95),uGris*.6); c*=uExpo; vec2 v=uv-.5; c*=1.-dot(v,v)*.95; c.r+=uRouge*dot(v,v)*.55;
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.22); c+=(h21(uv*uRes+fract(uT)*91.)-.5)*.022; o=vec4(c,1.);}`;

  function prog(vs, fs, name) {
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(name + ' : ' + gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ' : ' + gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u };
  }
  function cible(w, h, f, filt) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); const F = f === 'hdr' && HDR ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE]; gl.texImage2D(gl.TEXTURE_2D, 0, F[0], w, h, 0, F[1], F[2], null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filt || gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; }
  const fbo = (ts, depth) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); ts.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); if (depth) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth); gl.drawBuffers(ts.map((t, i) => gl.COLOR_ATTACHMENT0 + i)); return f; };
  function lots(nf, sizes) {   // tampon d'instances : nf flottants par instance
    const vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vaoQuad.b); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b); const o = { vao, b, nf, cap: 0, a: new Float32Array(0), n: 0, off: null, sizes }; let k = 0; sizes.forEach((s, i) => { gl.enableVertexAttribArray(i + 1); gl.vertexAttribDivisor(i + 1, 1); }); gl.bindVertexArray(null); return o;
  }
  function reserve(o, n) { if (n * o.nf > o.a.length) { const a = new Float32Array(Math.max(256, n * 2) * o.nf); a.set(o.a); o.a = a; } }
  function envoie(o) { gl.bindBuffer(gl.ARRAY_BUFFER, o.b); if (o.cap < o.a.length) { gl.bufferData(gl.ARRAY_BUFFER, o.a.byteLength, gl.DYNAMIC_DRAW); o.cap = o.a.length; } gl.bufferSubData(gl.ARRAY_BUFFER, 0, o.a.subarray(0, o.n * o.nf)); }
  function attrs(o, first) { let k = first * o.nf * 4; o.sizes.forEach((s, i) => { gl.vertexAttribPointer(i + 1, s, gl.FLOAT, false, o.nf * 4, k); k += s * 4; }); }
  function use(p) { gl.useProgram(p.p); return p.u; }
  function bind(u, i, t) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, i); }
  function plein() { gl.bindVertexArray(vaoQuad.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

  G.init = canvas => {
    cv = canvas; gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); if (!gl) return false; G.gl = gl;
    HDR = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear'); G.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const b = gl.createBuffer(), v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); vaoQuad = { v, b };
    P.map = prog(VQ, FMAP, 'terrain'); P.spr = prog(VSPR, FSPR, 'sprites'); P.lum = prog(VLUM, FLUM, 'lumières'); P.sun = prog(VQ, FSUN, 'soleil'); P.fx = prog(VFX, FFX, 'effets'); P.br = prog(VQ, FBR, 'halo'); P.fl = prog(VQ, FFL, 'flou'); P.fin = prog(VQ, FFIN, 'final');
    inst = lots(20, [4, 4, 4, 4, 4]); instL = lots(12, [4, 4, 4]); instFx = lots(16, [4, 4, 4, 4]); G.tex.fx = atlas(); G.tex.ombre = ombre(); G.ok = true; return true;
  };
  G.resize = (w, h) => {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (w === W && h === H) return; W = w; H = h; cv.width = w; cv.height = h; for (const k in T) if (k[0] === 't') gl.deleteTexture(T[k]); else if (k[0] === 'f') gl.deleteFramebuffer(T[k]); if (T.d) gl.deleteRenderbuffer(T.d); T = {};
    T.t0 = cible(w, h, 'hdr'); T.t1 = cible(w, h); T.t2 = cible(w, h, 0, gl.NEAREST); T.d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, T.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); T.f0 = fbo([T.t0, T.t1, T.t2], T.d); T.f1 = fbo([T.t0]);
    [2, 4, 8, 16].forEach((k, i) => { const a = Math.max(1, w / k | 0), b = Math.max(1, h / k | 0); T['tb' + i] = cible(a, b, 'hdr'); T['fb' + i] = fbo([T['tb' + i]]); T['tc' + i] = cible(a, b, 'hdr'); T['fc' + i] = fbo([T['tc' + i]]); T['s' + i] = [a, b]; });
  };
  // ------------------------------------------------ textures
  G.texture = (img, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 2); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return t; };
  function atlas() {   // 16 formes d'effets, en niveaux de gris
    const S = 192, c = document.createElement('canvas'); c.width = c.height = S * 4; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, S * 4, S * 4); const im = g.createImageData(S * 4, S * 4), D = im.data; for (let i = 3; i < D.length; i += 4) D[i] = 255;
    const h = (x, y, s) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }, vn = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, k = y - j; f = f * f * (3 - 2 * f); k = k * k * (3 - 2 * k); return (h(i, j, s) * (1 - f) + h(i + 1, j, s) * f) * (1 - k) + (h(i, j + 1, s) * (1 - f) + h(i + 1, j + 1, s) * f) * k; }, fb = (x, y, s) => { let a = 0.5, r = 0; for (let o = 0; o < 5; o++) { r += a * vn(x, y, s + o); x = x * 2.03 + 5.1; y = y * 2.03 + 1.7; a *= 0.5; } return r; };
    const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    const F = [(x, y, r) => Math.pow(ss(1, 0, r), 2.2), // 0 halo
      ...[1, 2, 3].map(s => (x, y, r) => ss(1, 0.25, r + (fb(x * 2.6 + s * 9, y * 2.6, s) - 0.5) * 1.25) * (0.35 + 0.9 * fb(x * 3.4 + 4, y * 3.4 + s, s + 9))), // 1-3 fumées
      (x, y, r) => Math.pow(ss(1, 0, Math.abs(y) * (1.2 + 1.6 * (x + 1) / 2)), 3) * ss(1, 0.7, Math.abs(x)) * (0.25 + 0.75 * (x + 1) / 2), // 4 traînée
      (x, y, r) => Math.pow(ss(0.16, 0, Math.abs(r - 0.82)), 1.6), // 5 anneau
      (x, y, r) => { const a = Math.atan2(y, x); return Math.min(1, Math.pow(ss(0.55, 0, r), 1.5) + ss(1, 0, r) * Math.pow(Math.abs(Math.cos(a * 2)), 26) * 0.9 + ss(0.75, 0, r) * Math.pow(Math.abs(Math.sin(a * 2)), 40) * 0.6); }, // 6 éclat
      ...[4, 5].map(s => (x, y, r) => { const n = fb(x * 2.4 + s * 5, y * 2.4 + 1, s); return ss(0.95, 0.1, r + (n - 0.5) * 1.6) * Math.pow(Math.min(1, n * 1.7), 2.4) * 1.5; }), // 7-8 feu
      (x, y, r) => ss(1, 0.1, Math.abs(y)) * 1, // 9 faisceau
      (x, y, r) => r < 0.86 ? 1 : ss(1, 0.86, r), // 10 disque
      (x, y, r) => { const n = fb(x * 4 + 3, y * 4, 7); return ss(0.55, 0.5, r * (0.72 + n)); }, // 11 éclaboussure
      (x, y, r) => ss(1, 0.6, Math.abs(y)) * ss(1, 0.86, Math.abs(x)), // 12 trait plein
      (x, y, r) => { const n = fb(x * 1.5 + 8, y * 1.5 + 3, 11); return ss(1, 0, r) * ss(0.35, 0.75, n); }, // 13 brume
      (x, y, r) => ss(1, 0.05, Math.abs(y)) * ss(1, 0.6, Math.abs(x)), // 14 faisceau aux bouts fondus
      (x, y, r) => { const a = Math.atan2(y, x), n = fb(a * 2.2 + 9, r * 2, 5); return ss(1, 0.55, r + (n - 0.5) * 0.8) * ss(0.1, 0.5, r); }]; // 15 onde de poussière
    F.forEach((f, k) => { const ox = (k % 4) * S, oy = (k >> 2) * S; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = (i + 0.5) / S * 2 - 1, y = (j + 0.5) / S * 2 - 1, r = Math.hypot(x, y); let v = f(x, y, r); if (k !== 9 && k !== 12 && k !== 4 && k !== 14) v *= ss(1, 0.94, r); D[((oy + j) * S * 4 + ox + i) * 4] = Math.max(0, Math.min(1, v)) * 255; } }); g.putImageData(im, 0, 0); return G.texture(c, true);
  }
  function ombre() { const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = f((i % w + 0.5) / w, (Math.floor(i / w) + 0.5) / h); im.data.set(v, i * 4); } return G.texture(im); }; const c = mk(64, 64, (x, y) => { const r = Math.hypot(x * 2 - 1, y * 2 - 1), a = Math.max(0, 1 - r); return [0, 0, 0, 255 * Math.min(1, a * a * 2.4)]; }), m = mk(8, 24, (x, y) => y < 1 / 3 ? [0, 0, 0, 255] : y < 2 / 3 ? [128, 128, 255, 255] : [0, 0, 0, 255]); return { c, g: m }; }

  // ------------------------------------------------ une image
  /** S : { map:{c,g,becs,aube}, vue:[ox,oy,s], sprites:[…trié], lights:[…], fx:[…], …uniformes } */
  G.frame = S => {
    const V = [S.ox, S.oy, S.s, 0], A = S.aube || 0; gl.viewport(0, 0, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, T.f0); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.ALWAYS); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    let u = use(P.map); bind(u.C, 0, S.map.c); bind(u.M, 1, S.map.g); bind(u.B, 2, S.map.becs); bind(u.A, 3, S.map.aube); gl.uniform4f(u.uV, ...V); gl.uniform4f(u.uR, S.map.x0, S.map.y0, S.map.w, S.map.h); gl.uniform2f(u.uRes, W, H); gl.uniform3f(u.uMoon, ...S.lune); gl.uniform1f(u.uBec, S.bec); gl.uniform1f(u.uAube, A); gl.uniform1f(u.uT, S.t); gl.uniform1f(u.uPluie, S.pluie); plein();
    // sprites
    gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const L = S.sprites, n = L.length; inst.n = n; reserve(inst, n); const a = inst.a; for (let i = 0, k = 0; i < n; i++) { const q = L[i]; a[k++] = q.x; a[k++] = q.y; a[k++] = q.z; a[k++] = q.k; a[k++] = q.u0; a[k++] = q.v0; a[k++] = q.u1; a[k++] = q.v1; a[k++] = q.w; a[k++] = q.h; a[k++] = q.ax; a[k++] = q.ay; a[k++] = q.m; a[k++] = q.f1; a[k++] = q.f2; a[k++] = q.f3; a[k++] = q.r; a[k++] = q.g; a[k++] = q.b; a[k++] = q.a; }
    if (n) { u = use(P.spr); gl.uniform4f(u.uV, ...V); gl.uniform2f(u.uRes, W, H); gl.uniform3f(u.uMoon, ...S.lune); gl.uniform1f(u.uAube, A); gl.uniform3f(u.uAubeC, 1.75, 1.6, 1.6); gl.uniform1f(u.uT, S.t); gl.bindVertexArray(inst.vao); envoie(inst); for (let i = 0; i < n;) { let j = i + 1; const t = L[i].t; while (j < n && L[j].t === t) j++; bind(u.C, 0, t.c); bind(u.M, 1, t.g); attrs(inst, i); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, j - i); i = j; } }
    // lumières
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.f1); gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE); const Li = S.lights; instL.n = Li.length; reserve(instL, Li.length); { const b = instL.a; let k = 0; for (const l of Li) { b[k++] = l.x; b[k++] = l.y; b[k++] = l.z; b[k++] = l.r; b[k++] = l.c[0] * l.e; b[k++] = l.c[1] * l.e; b[k++] = l.c[2] * l.e; b[k++] = l.sol == null ? 1 : l.sol; b[k++] = l.dx || 0; b[k++] = l.dy || 0; b[k++] = l.co || 0; b[k++] = l.dx != null ? 1 : 0; } }
    if (instL.n) { u = use(P.lum); bind(u.A, 0, T.t1); bind(u.N, 1, T.t2); gl.uniform4f(u.uV, ...V); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uPluie, S.pluie); gl.bindVertexArray(instL.vao); envoie(instL); attrs(instL, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, instL.n); }
    for (const l of S.suns || []) { u = use(P.sun); bind(u.A, 0, T.t1); bind(u.N, 1, T.t2); gl.uniform3f(u.uD, ...l.d); gl.uniform3f(u.uC, ...l.c); gl.uniform1f(u.uSol, l.sol); plein(); }
    // particules
    const F = S.fx; instFx.n = F.length; reserve(instFx, F.length); { const b = instFx.a; let k = 0; for (const p of F) { b[k++] = p.x; b[k++] = p.y; b[k++] = p.z; b[k++] = p.z2 || 0; b[k++] = p.w; b[k++] = p.h; b[k++] = p.o || 0; b[k++] = 0; b[k++] = p.c[0]; b[k++] = p.c[1]; b[k++] = p.c[2]; b[k++] = p.a; b[k++] = p.i; b[k++] = p.m; b[k++] = p.l || 0; b[k++] = p.bi || 0; } }
    if (instFx.n) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); u = use(P.fx); bind(u.X, 0, G.tex.fx); bind(u.N, 1, T.t2); gl.uniform4f(u.uV, ...V); gl.uniform2f(u.uRes, W, H); gl.bindVertexArray(instFx.vao); envoie(instFx); attrs(instFx, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, instFx.n); }
    // halo
    gl.disable(gl.BLEND); u = use(P.br); let src = T.t0, sw = W, sh = H; for (let i = 0; i < 4; i++) { const [w, h] = T['s' + i]; gl.bindFramebuffer(gl.FRAMEBUFFER, T['fb' + i]); gl.viewport(0, 0, w, h); bind(u.S, 0, src); gl.uniform2f(u.uP, 0.5 / sw, 0.5 / sh); gl.uniform1f(u.uS, i ? 0 : 0.85); plein(); src = T['tb' + i]; sw = w; sh = h; }
    u = use(P.fl); for (const i of [1, 3]) { const [w, h] = T['s' + i]; gl.viewport(0, 0, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, T['fc' + i]); bind(u.S, 0, T['tb' + i]); gl.uniform2f(u.uP, 1 / w, 0); plein(); gl.bindFramebuffer(gl.FRAMEBUFFER, T['fb' + i]); bind(u.S, 0, T['tc' + i]); gl.uniform2f(u.uP, 0, 1 / h); plein(); }
    // image finale
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); u = use(P.fin); bind(u.S, 0, T.t0); bind(u.B1, 1, T.tb1); bind(u.B2, 2, T.tb3); bind(u.N, 3, T.t2); gl.uniform4f(u.uV, ...V); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uT, S.t); gl.uniform1f(u.uPluie, S.pluie); gl.uniform1f(u.uAube, A); gl.uniform1f(u.uBrume, S.brume); gl.uniform1f(u.uExpo, S.expo); gl.uniform1f(u.uRouge, S.rouge || 0); gl.uniform1f(u.uGris, S.gris || 0); gl.uniform4f(u.uPorte, ...S.porte); plein(); gl.bindVertexArray(null);
  };
  G.size = () => [W, H];
  return G;
})();
