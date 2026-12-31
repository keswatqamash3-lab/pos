// لوحة الدخول: نفس قماش الحرير وكتابة الشعار في صفحة روابط كسوة قماش (WebGL)، مع رجوع هادئ للصورة لو الجهاز ما يدعمه
(function () {
  const FS = `precision highp float;uniform vec2 R;uniform float T;uniform vec3 M;uniform vec2 K;uniform float O;uniform float S;uniform vec3 CD;uniform vec3 CM;uniform vec3 CH;
float h(vec2 p){
 float t=T*.32;
 float d=distance(p,M.xy);
 p.x+=(p.x-M.x)*-.55*M.z*exp(-d*d*7.);
 p.y-=S;
 float q=p.x+.20*sin(p.y*1.25+t*.8)+.075*sin(p.y*2.7-t*.9+p.x*2.2)+p.y*.16;
 float a=sin(q*6.4+.7*sin(p.y*.9+t*.55));
 float b=sin(q*13.1+p.y*1.1+1.3*sin(p.y*.7-t*.4));
 float e=sin(q*24.+p.y*2.3+t*.5);
 float s=(.5+.5*a);s=s*s*(3.-2.*s);
 return s*.155+b*.040+e*.0115+K.x*.05*sin(d*17.-K.y*7.)*exp(-d*3.2);
}
void main(){
 vec2 p=(gl_FragCoord.xy-.5*R)/min(R.x,R.y*.62);
 float e=.006;float a=h(p),x=h(p+vec2(e,0.))-a,y=h(p+vec2(0.,e))-a;
 float calm=.82-.5*exp(-pow(p.x/.6,2.)-pow((gl_FragCoord.y/R.y-.76)/.15,2.))-.3*exp(-pow(p.x/.5,2.)-pow((gl_FragCoord.y/R.y-.15)/.07,2.));
 vec3 n=normalize(vec3(-x/e*calm,-y/e*calm,1.));
 vec3 l=normalize(vec3(-.55+M.x*.5*M.z,.5+M.y*.25*M.z,.85));
 float df=max(dot(n,l),0.);
 vec3 hv=normalize(l+vec3(0.,0.,1.));float sp=dot(n,hv);
 float sh=pow(max(sp,0.),9.)*.34+pow(max(sp,0.),46.)*.30;
 float rim=pow(1.-n.z,1.6);
 vec3 deep=CD,mid=CM,hi=CH;
 vec3 col=mix(deep,mid,smoothstep(.0,.9,df));
 col=mix(col,hi,sh);
 col+=vec3(.10,.072,.060)*rim*.45;
 col*=.90+.55*clamp(a+.05,0.,.25);
 vec2 w=gl_FragCoord.xy;col*=1.+.012*sin(w.x*1.9+w.y*.9)*sin(w.y*2.1);
 float dg=(1.-gl_FragCoord.x/R.x)*.55+(1.-gl_FragCoord.y/R.y)*.45;
 float fr=O*1.9-.35;
 col*=mix(.42,1.,smoothstep(dg,dg+.35,fr));
 col+=vec3(1.,.95,.89)*.26*exp(-pow((fr-dg-.12)/.11,2.))*(.35+sh*1.6);
 gl_FragColor=vec4(col,1.);
}`;
  // حرير ساتان واقعي (للجوال): طيّات بأحجام مختلفة، ظل في عمق الطيّة، لمعة ساتان حادة + ناعمة، حافة فرينل، وحبيبات خفيفة
  const FSR = `precision highp float;uniform vec2 R;uniform float T;uniform vec3 M;uniform vec2 K;uniform float O;uniform float S;uniform vec3 CD;uniform vec3 CM;uniform vec3 CH;
float hg(vec2 p){
 float t=T*.16;
 float d=distance(p,M.xy);
 vec2 q=p;
 q.x+=.05*sin(p.y*1.7+t)+.02*sin(p.y*4.3-t*1.2+p.x*5.);
 q.x+=(q.x-M.x)*-.35*M.z*exp(-d*d*20.);
 float f=.50*sin(q.x*10.5+1.1*sin(q.y*1.1+t*.6));
 f+=.27*sin(q.x*23.+q.y*1.3+1.6*sin(q.y*.9-t*.45));
 f+=.11*sin(q.x*44.+q.y*2.4+t*.55);
 f+=.035*sin(q.x*86.+q.y*4.-t*.8);
 f+=K.x*.22*sin(d*40.-K.y*6.5)*exp(-d*7.);
 return f;
}
void main(){
 vec2 p=(gl_FragCoord.xy-.5*R)/R.x;
 float e=1./R.x;
 float h=hg(p),hx=hg(p+vec2(e,0.))-h,hy=hg(p+vec2(0.,e))-h;
 vec3 n=normalize(vec3(-hx/e*.075,-hy/e*.075,1.));
 vec3 L=normalize(vec3(-.42+M.x*.35*M.z,.55+M.y*.2*M.z,.72)),V=vec3(0.,0.,1.),H=normalize(L+V);
 float df=max(dot(n,L),0.),nh=max(dot(n,H),0.);
 float ao=smoothstep(-.9,.7,h);
 float sp=pow(nh,70.)*1.45+pow(nh,18.)*.38+pow(nh,5.)*.08;
 float fr=pow(1.-n.z,2.2);
 vec3 col=CD+CM*pow(df,1.5)*1.05;
 col*=.40+.60*ao;
 col+=CH*sp*(.30+.70*ao);
 col+=CM*fr*.7;
 vec2 uv=gl_FragCoord.xy/R;
 col*=.55+.6*smoothstep(-.1,1.,uv.y)*(1.-.28*uv.x)+.12*smoothstep(.6,0.,distance(uv,vec2(.35,.8)));
 float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);col+=(g-.5)*.014;
 col*=O;
 gl_FragColor=vec4(col,1.);
}`;
  const INK = `precision highp float;uniform sampler2D L;uniform vec2 R;uniform float T,O,G,K,X;uniform vec3 CI,CG;
float lg(vec2 u){return(u.x<0.||u.x>1.||u.y<0.||u.y>1.)?0.:texture2D(L,u).r;}
void main(){vec2 s=gl_FragCoord.xy/R;s.y=1.-s.y;
 vec2 u=vec2((s.x-.069)/.862,(s.y-.2368)/.5264);
 float a=u.x*5.2-T*.62,b=u.x*10.5+T*.47+u.y*1.4,d=u.x*3.1+u.y*2.+T*.38;
 float rp=K*sin(abs(u.x-X)*26.-(1.-K)*16.)*exp(-abs(u.x-X)*4.);
 vec2 w=vec2(.0052*sin(d)+.0022*sin(b),.052*sin(a)+.019*sin(b)+rp*.07);
 float slope=cos(a)*.75+cos(b)*.25;
 vec2 p=u+w;float m=lg(p);
 float sh=(lg(p+vec2(-.004,-.030))+lg(p+vec2(-.007,-.052))+lg(p+vec2(-.002,-.045)))/3.;
 float wipe=smoothstep(1.-O*1.25,1.-O*1.25+.16,u.x);
 float bx=u.x+(u.y-.5)*.10;float gl=exp(-pow((bx-G)/.075,2.));
 vec3 c=CI+(CI*.6+vec3(.05,.035,.03))*max(slope,0.)*.55+CG*gl*.92;
 float al=m*wipe,sa=sh*.17*(1.-m)*wipe;
 gl_FragColor=vec4(c*al+CI*2.6*sa,al+sa);}`;
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  function prog(g, f) {
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; };
    const P = g.createProgram(); g.attachShader(P, sh(g.VERTEX_SHADER, VS)); g.attachShader(P, sh(g.FRAGMENT_SHADER, f)); g.linkProgram(P);
    if (!g.getProgramParameter(P, g.LINK_STATUS)) return null;
    g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const l = g.getAttribLocation(P, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
    return P;
  }
  window.KSilk = function (box) {
    const c = box.querySelector('.silkc'), head = box.querySelector('.lh1');
    const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    if (!c) return;
    const g = c.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!g) return; const real = (getComputedStyle(box).getPropertyValue('--sk-real') || '').trim() === '1'; const P = prog(g, real ? FSR : FS); if (!P) return;
    const cs = getComputedStyle(box), col = (n, d) => { const v = (cs.getPropertyValue(n) || '').split(',').map(Number); return v.length === 3 && v.every(isFinite) ? v : d; };
    const CD = col('--sk-d', [.585, .48, .425]), CM = col('--sk-m', [.845, .755, .695]), CH = col('--sk-h', [1, .968, .935]), CI = col('--sk-i', [.085, .055, .045]), CG = col('--sk-g', [.47, .375, .325]);
    g.uniform3f(g.getUniformLocation(P, 'CD'), ...CD); g.uniform3f(g.getUniformLocation(P, 'CM'), ...CM); g.uniform3f(g.getUniformLocation(P, 'CH'), ...CH);
    const u = n => g.getUniformLocation(P, n), uR = u('R'), uT = u('T'), uM = u('M'), uK = u('K'), uO = u('O'), uS = u('S');
    let o = still ? 1 : 0, W = 1, H = 1, raf = 0, last = 0, t = 3, mx = 0, my = 0, tx = 0, ty = 0, z = 0, tz = 0, k = 0, kt = 0, dpr = Math.min(devicePixelRatio || 1, 1.3), slow = 0;
    // كتابة الشعار
    let ink = null;
    if (!still && head) (function () {
      const e = head.querySelector('.ink'), q = e.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!q) return;
      const p = prog(q, INK); if (!p) return;
      const U = {}; ['R', 'T', 'O', 'G', 'K', 'X'].forEach(n => U[n] = q.getUniformLocation(p, n));
      q.uniform3f(q.getUniformLocation(p, 'CI'), ...CI); q.uniform3f(q.getUniformLocation(p, 'CG'), ...CG);
      let ok = false, t0 = 0, kk = 0, xx = .5, lt = 0; const G0 = performance.now();
      const off = () => { ok = false; head.classList.remove('live'); };
      const im = new Image(); im.onload = () => {
        q.bindTexture(q.TEXTURE_2D, q.createTexture()); q.texImage2D(q.TEXTURE_2D, 0, q.LUMINANCE, q.LUMINANCE, q.UNSIGNED_BYTE, im);
        [[q.TEXTURE_WRAP_S, q.CLAMP_TO_EDGE], [q.TEXTURE_WRAP_T, q.CLAMP_TO_EDGE], [q.TEXTURE_MIN_FILTER, q.LINEAR], [q.TEXTURE_MAG_FILTER, q.LINEAR]].forEach(v => q.texParameteri(q.TEXTURE_2D, v[0], v[1]));
        ok = true; t0 = performance.now(); head.classList.add('live'); fit();
      }; im.onerror = off; im.src = 'img/silk-logo-mask.webp';
      e.addEventListener('webglcontextlost', off);
      const fit = () => { const r = Math.min(devicePixelRatio || 1, 3); e.width = Math.round(e.clientWidth * r); e.height = Math.round(e.clientHeight * r); q.viewport(0, 0, e.width, e.height); };
      if (window.ResizeObserver) new ResizeObserver(fit).observe(e);
      box.addEventListener('pointerdown', v => { const r = head.getBoundingClientRect(); if (v.clientY < r.bottom + 90 && v.clientY > r.top - 90) { xx = (v.clientX - r.left) / r.width; kk = 1; } }, { passive: true });
      ink = { draw(tt) {
        if (!ok || !e.width) return; const n = performance.now();
        const s = (n - t0) / 1000, dt = Math.min(.1, (n - lt) / 1000); lt = n; kk *= Math.exp(-dt * 1.5);
        const oo0 = Math.min(1, Math.max(0, (s - .2) / 2)), oo = oo0 < .5 ? 2 * oo0 * oo0 : 1 - Math.pow(-2 * oo0 + 2, 2) / 2;
        const gs = (n - G0) / 1000, cy = ((gs - 3.4) % 7.5 + 7.5) % 7.5, gq = gs < 3.4 || s < 1.9 ? 2 : cy / 3.4;
        q.uniform2f(U.R, e.width, e.height); q.uniform1f(U.T, tt); q.uniform1f(U.O, oo); q.uniform1f(U.G, 1.3 - gq * 1.6); q.uniform1f(U.K, kk); q.uniform1f(U.X, xx); q.drawArrays(q.TRIANGLES, 0, 3);
      } };
    })();
    const draw = () => { g.uniform2f(uR, W, H); g.uniform1f(uT, t); g.uniform3f(uM, mx, my, z); g.uniform2f(uK, k, kt); g.uniform1f(uS, 0); g.uniform1f(uO, o < 1 ? 1 - Math.pow(1 - o, 2) : 1); g.drawArrays(g.TRIANGLES, 0, 3); if (ink) ink.draw(t * 1.35); };
    const size = () => { W = Math.max(1, Math.round(c.clientWidth * dpr)); H = Math.max(1, Math.round(c.clientHeight * dpr)); if (W * H > 1.1e6) { const s = Math.sqrt(1.1e6 / (W * H)); W = Math.round(W * s); H = Math.round(H * s); } c.width = W; c.height = H; g.viewport(0, 0, W, H); draw(); };
    const loop = now => {
      raf = 0; if (!document.body.contains(c)) return; if (document.hidden) return;
      const dt = now - last;
      if (dt >= 30) { last = now; const s = Math.min(dt, 60) / 1000; t += s; kt += s; o = Math.min(1, o + s / 2.6); k *= Math.exp(-s * 1.5); mx += (tx - mx) * .09; my += (ty - my) * .09; z += (tz - z) * .06; draw();
        if (dt > 70 && dt < 400) { if (++slow > 12 && dpr > .6) { dpr *= .7; slow = 0; size(); } } else slow = Math.max(0, slow - 1); }
      raf = requestAnimationFrame(loop);
    };
    const go = () => { if (!raf && !still) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    const at = e => { const r = c.getBoundingClientRect(), m = Math.min(r.width, r.height * .62); tx = (e.clientX - r.left - r.width / 2) / m; ty = (r.height / 2 - (e.clientY - r.top)) / m; };
    box.addEventListener('pointermove', e => { at(e); tz = 1; }, { passive: true });
    box.addEventListener('pointerdown', e => { at(e); mx = tx; my = ty; k = 1; kt = 0; tz = 1; }, { passive: true });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(v => box.addEventListener(v, () => tz = 0, { passive: true }));
    size(); if (window.ResizeObserver) new ResizeObserver(size).observe(c);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); });
    box.classList.add('gl'); go();
  };
})();
