// Prosedurel arac modeli. Yerel eksen: +x ileri, +y yukari, +z sag. Orijin: dingil ortasi, zemin.
(function () {
  const G = window.G, T = THREE, { clamp, lerp, smooth, curve } = G;

  // ---------- kesit tabanli kabuk ----------
  const catmull = (P, S) => { // uniform Catmull-Rom, segment basina S ornek
    const out = []; const n = P.length;
    for (let i = 0; i < n - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n - 1, i + 2)];
      for (let k = 0; k < S; k++) { const t = k / S, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); } }
    out.push(P[n - 1].slice()); return out;
  };

  class Shell {
    constructor(def, S = 5) { this.d = def; this.S = S; for (const k of ['w', 'yb', 'yBelt', 'wB', 'yTop', 'yG', 'wr', 'gB']) this[k] = curve(def[k]); this.offF = curve(def.offF); this.offR = curve(def.offR); }
    section(x) {
      const w = this.w(x), yb = this.yb(x), yB = this.yBelt(x), wB = this.wB(x), yT = this.yTop(x), H = yB - yb, d = this.d;
      const mid = d.inset * smooth(d.wb * .98, d.wb * .55, Math.abs(x));
      const P = [[0, yb], [w * .78, yb], [w * .955, yb + .025], [w * .975 + mid * .25, yb + H * .17], [w * .988 - mid, yb + H * .40], [w, yb + H * .66], [w * .985, yb + H * .85], [wB, yB], [wB - .13, yB + (yT - yB) * .42 + .012], [wB * .45, yT - (yT - yB) * .10], [0, yT]];
      const c = catmull(P, this.S);
      for (const p of c) for (const wx of d.wheels) { // camurluk sismesi
        const r = Math.hypot(x - wx, p[1] - d.wr0); if (p[0] > .5 && p[1] < yB + .02) p[0] += d.flare * smooth(.60, .41, r);
      }
      return c;
    }
    halfAt(sec, y) { // y yuksekliginde yari genislik
      const a = 2 * this.S, b = 8 * this.S; if (y <= sec[a][1]) return sec[a][0] * .97; for (let i = a; i < b; i++) if (sec[i + 1][1] >= y) { const t = (y - sec[i][1]) / Math.max(1e-5, sec[i + 1][1] - sec[i][1]); return lerp(sec[i][0], sec[i + 1][0], clamp(t, 0, 1)); } return sec[b][0];
    }
    capX(front, y, q) { const d = this.d, e = Math.max(0, 1 - Math.pow(Math.abs(q), front ? d.nf : d.nr)); const k = Math.pow(e, front ? d.mf : d.mr); return front ? d.xf + Math.max(0, d.Bf + this.offF(y)) * k : d.xr - Math.max(0, d.Br + this.offR(y)) * k; }
    build(nx, nc) {
      const d = this.d, S = this.S, M = 10 * S, pos = [], at = [], idx = []; const ring = 2 * M + 1;
      for (let i = 0; i <= nx; i++) { const x = lerp(d.xr, d.xf, i / nx), s = this.section(x); for (let j = 0; j < ring; j++) { const k = j <= M ? j : 2 * M - j, sg = j <= M ? 1 : -1; pos.push(x, s[k][1], s[k][0] * sg); at.push(k > 7 * S ? 1 : 0); } }
      for (let i = 0; i < nx; i++) for (let j = 0; j < ring - 1; j++) { const a = i * ring + j, b = a + ring; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      for (const front of [false, true]) {
        const s = this.section(front ? d.xf : d.xr), st = pos.length / 3;
        for (let j = 0; j <= M; j++) for (let k = 0; k <= nc; k++) { const q = Math.sin((k / nc - .5) * Math.PI), y = s[j][1]; pos.push(this.capX(front, y, q), y, s[j][0] * q); at.push(2); }
        for (let j = 0; j < M; j++) for (let k = 0; k < nc; k++) { const a = st + j * (nc + 1) + k, b = a + nc + 1; if (front) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, a + 1, b + 1, b); }
      }
      return finish(pos, at, idx);
    }
    gsec(x) { const S = this.S, yG = this.yG(x), wr = this.wr(x), wb = this.gB(x), y0 = Math.min(this.yBelt(x) - .03, yG - .03), H = yG - y0, cr = Math.min(.055, H * .3);
      return catmull([[wb + .012, y0 - .04], [wb, y0], [lerp(wb, wr, .5) + .022 * Math.min(1, H * 3), y0 + H * .46], [wr + .035, y0 + (H - cr) * .87], [wr - .055, yG - cr * .82], [wr * .52, yG - cr * .22], [0, yG]], S); }
    buildGreen(nx, ease) {
      const d = this.d, S = this.S, M = 6 * S, ring = 2 * M + 1, pos = [], at = [], idx = [], a0 = d.yG[0][0], a1 = d.yG[d.yG.length - 1][0];
      for (let i = 0; i <= nx; i++) { const tt = i / nx, x = lerp(a0, a1, ease ? lerp(tt, tt * tt, .75) : tt), s = this.gsec(x); for (let j = 0; j < ring; j++) { const k = j <= M ? j : 2 * M - j; pos.push(x, s[k][1], s[k][0] * (j <= M ? 1 : -1)); at.push(k > 3.45 * S ? 1 : 0); } }
      for (let i = 0; i < nx; i++) for (let j = 0; j < ring - 1; j++) { const a = i * ring + j, b = a + ring; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      return finish(pos, at, idx);
    }
    // on/arka yuze oturan ince kaplama (izgara, farlar, stoplar)
    drape(front, off, y0, y1, ny, nz) {
      const s = this.section(front ? this.d.xf : this.d.xr), pos = [], uv = [], idx = [];
      for (let j = 0; j <= ny; j++) { const y = lerp(y0, y1, j / ny), zr = this.halfAt(s, y); for (let k = 0; k <= nz; k++) { const q = Math.sin((k / nz - .5) * Math.PI), z = zr * q * 1.003; const n = Math.sqrt(Math.max(0, 1 - q * q)); pos.push(this.capX(front, y, q) + (front ? off : -off) * (.35 + n * .65), y, z + Math.sign(q) * off * (1 - n)); uv.push(z / 2 + .5, (y - y0) / (y1 - y0)); } }
      for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) { const a = j * (nz + 1) + k, b = a + nz + 1; if (front) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, a + 1, b + 1, b); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
    }
    frontX(z, y) { const s = this.sf || (this.sf = this.section(this.d.xf)); return this.capX(true, y, clamp(z / this.halfAt(s, y), -1, 1)); }
    rearX(z, y) { const s = this.sr || (this.sr = this.section(this.d.xr)); return this.capX(false, y, clamp(z / this.halfAt(s, y), -1, 1)); }
  }
  function finish(pos, at, idx) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aT', new T.Float32BufferAttribute(at, 1)); g.setIndex(idx); g.computeVertexNormals();
    // cakisik kose normallerini birlestir
    const n = g.attributes.normal, m = new Map(); for (let i = 0; i < at.length; i++) { const k = Math.round(pos[i * 3] * 2000) + '_' + Math.round(pos[i * 3 + 1] * 2000) + '_' + Math.round(pos[i * 3 + 2] * 2000); let e = m.get(k); if (!e) m.set(k, e = [0, 0, 0, []]); e[0] += n.getX(i); e[1] += n.getY(i); e[2] += n.getZ(i); e[3].push(i); }
    for (const e of m.values()) { const l = Math.hypot(e[0], e[1], e[2]) || 1; for (const i of e[3]) n.setXYZ(i, e[0] / l, e[1] / l, e[2] / l); } return g;
  }
  G.Shell = Shell;

  // maske dokusu: R cam, G siyah plastik, B derz golgesi. yan: (x,y), ust: (x,|z|)
  const MX0 = -2.8, MW = 5.6, MY0 = .1, MH = 1.45;
  G.maskTex = (side, draw, W = 2048) => { const H = side ? W * 3 / 8 | 0 : W / 4; const t = G.canvasTex(W, H, c => { c.fillStyle = '#0000ff'; c.fillRect(0, 0, W, H); c.translate(0, H); c.scale(W / MW, -H / (side ? MH : 1)); c.translate(-MX0, side ? -MY0 : 0); c.lineJoin = 'round'; c.lineCap = 'round'; draw(c); }, false); return t; };
  G.poly = (c, p, close = true) => { c.beginPath(); p.forEach((q, i) => q.length === 2 ? (i ? c.lineTo(...q) : c.moveTo(...q)) : q.length === 4 ? c.quadraticCurveTo(...q) : c.bezierCurveTo(...q)); if (close) c.closePath(); };

  G.kesim = { value: 0 }; // kokpit kamerasinda govdenin ic ustu acilir
  // hat: govde cizgileri. yan: [a,b,c,siddet,genislik,x0,x1] (y=a+bx+cx2), kaput: [a,b,siddet,genislik,x0,x1] (|z|=a+bx), arka/on: [y,siddet,genislik]
  // ic: [on koltuk x, arka koltuk x, koltuk omuz y] camdan gorunen ic mekan
  G.paintMat = (mat, side, top, arches, key, cut, hat = {}) => {
    const f = v => (+v).toFixed(4), ic = hat.ic || [-.12, -.95, .98], cr = [];
    for (const [a, b, c, k, w, x0, x1] of hat.yan || []) cr.push(`if(vT<0.5) dn.y+=ks(vL.y-(${f(a)}+vL.x*(${f(b)}+vL.x*${f(c)})),${f(k)},${f(w)})*smoothstep(${f(x0)},${f(x0 + .25)},vL.x)*smoothstep(${f(x1)},${f(x1 - .25)},vL.x);`);
    for (const [a, b, k, w, x0, x1] of hat.kaput || []) cr.push(`if(vT>0.5&&vT<1.5) dn.z+=sign(vL.z)*ks(abs(vL.z)-(${f(a)}+vL.x*${f(b)}),${f(k)},${f(w)})*smoothstep(${f(x0)},${f(x0 + .15)},vL.x)*smoothstep(${f(x1)},${f(x1 - .15)},vL.x);`);
    for (const [y, k, w] of hat.arka || []) cr.push(`if(vT>1.5&&vL.x<0.0) dn.y+=ks(vL.y-${f(y)},${f(k)},${f(w)});`);
    for (const [y, k, w] of hat.on || []) cr.push(`if(vT>1.5&&vL.x>0.0) dn.y+=ks(vL.y-${f(y)},${f(k)},${f(w)});`);
    return G.patch(mat, {
      key: 'boya' + key, uniforms: { tSide: { value: side }, tTop: { value: top }, uArch: { value: new T.Vector4(...arches) }, uKesim: G.kesim },
      vPars: 'attribute float aT; varying float vT; varying vec3 vL,vBak;\n', vMain: 'vT=aT; vL=position; vBak=position-transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz);',
      fPars: `varying float vT; varying vec3 vL,vBak; uniform sampler2D tSide,tTop; uniform vec4 uArch; uniform float uKesim; uniform mat3 normalMatrix; vec3 mk_,ic_;
      vec3 maskAt(vec3 q){ if(vT>1.5) return vec3(0.0,0.0,1.0); vec2 u=vT<0.5?vec2((q.x-(${MX0.toFixed(2)}))/${MW.toFixed(2)},(q.y-${MY0.toFixed(2)})/${MH.toFixed(2)}):vec2((q.x-(${MX0.toFixed(2)}))/${MW.toFixed(2)},abs(q.z)); if(vT<0.5) return texture2D(tSide,u).rgb; return texture2D(tTop,u).rgb; }
      float ks(float d,float k,float w){ return k*clamp(d/0.005,-1.0,1.0)*exp(-abs(d)/w); }
      float kut(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return 1.0-smoothstep(-0.006,0.006,length(max(q,0.0))+min(max(q.x,q.y),0.0)-r); }
      float yanK(vec2 p,float x){ p-=vec2(x,${f(ic[2])}); p.x+=p.y*0.30; return max(kut(p-vec2(0.0,-0.28),vec2(0.075,0.32),0.06),kut(p-vec2(0.0,0.135),vec2(0.050,0.085),0.045)); }
      float onK(vec3 p){ vec2 q=vec2(abs(p.z)-0.37,p.y-${f(ic[2])}); return max(kut(q-vec2(0.0,-0.28),vec2(0.235,0.32),0.09),kut(q-vec2(0.0,0.135),vec2(0.125,0.085),0.05)); }\n`,
      map: `{ // tekerlek yuvalari piksel hassasiyetinde kesilir
        float yy=max(vL.y-uArch.w,0.0); float r1=length(vec2(vL.x-uArch.x,yy)), r2=length(vec2(vL.x-uArch.y,yy));
        if(abs(vL.z)>0.52 && min(r1,r2)<uArch.z) discard;
        ${cut ? `if(uKesim>0.5&&vT>0.9&&vT<1.1&&vL.y<${cut[2].toFixed(2)}&&vL.x<${cut[1].toFixed(2)}&&vL.x>${cut[0].toFixed(2)}&&abs(vL.z)<0.90) discard;` : ''} mk_=maskAt(vL); float ed=smoothstep(uArch.z+0.012,uArch.z+0.004,min(r1,r2))*step(0.52,abs(vL.z));
        diffuseColor.rgb*=mix(0.45,1.0,smoothstep(0.12,0.46,vL.y)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.006,0.007,0.008),mk_.r); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.014),max(mk_.g,ed*0.7)); diffuseColor.rgb*=mk_.b*0.93+0.07;
        ic_=vec3(0.0);
        #if KAL>0
        if(mk_.r>0.3){ // koyu camin ardinda koltuklar ve karsi camlar
          vec3 rd=normalize(vBak); float kol=0.0, t; vec3 p; float gec=0.0;
          if(abs(rd.z)>0.04){ float s=sign(rd.z); t=(0.72*s-vL.z)/rd.z; p=vL+rd*max(t,0.0); gec=smoothstep(${f(ic[2] - .06)},${f(ic[2] + .02)},p.y)*smoothstep(${f(ic[2] + .42)},${f(ic[2] + .30)},p.y)*smoothstep(-1.55,-1.35,p.x)*smoothstep(0.85,0.55,p.x);
            for(int i=0;i<2;i++){ t=((i==0?-0.37:0.37)-vL.z)/rd.z; if(t>0.0){ p=vL+rd*t; kol=max(kol,max(yanK(p.xy,${f(ic[0])}),yanK(p.xy,${f(ic[1])}))); } } }
          if(abs(rd.x)>0.12) for(int i=0;i<2;i++){ t=((i==0?${f(ic[0])}:${f(ic[1])})-vL.x)/rd.x; if(t>0.0){ p=vL+rd*t; kol=max(kol,onK(p)); } }
          float ark=smoothstep(0.55,0.95,abs(rd.x))*smoothstep(${f(ic[2] - .10)},${f(ic[2] + .30)},vL.y+rd.y*1.6)*0.8;
          ic_=mk_.r*mix(vec3(0.006)+vec3(0.105,0.115,0.120)*max(gec,ark),vec3(0.012,0.011,0.010),kol); }
        #endif
      }`,
      normal: `{ vec3 dn=vec3(0.0); ${cr.join('\n        ')} dn*=(1.0-mk_.r);
        #if KAL>0
        if(vT<1.5){ float e=0.0045; float dx=maskAt(vL+vec3(e,0.0,0.0)).b-mk_.b, dy=vT<0.5?maskAt(vL+vec3(0.0,e,0.0)).b-mk_.b:maskAt(vL+vec3(0.0,0.0,e)).b-mk_.b; dn.x-=dx*0.55; if(vT<0.5) dn.y-=dy*0.55; else dn.z-=dy*0.55; }
        #endif
        normal=normalize(normal+normalMatrix*dn); nonPerturbedNormal=normal; }`,
      emis: 'totalEmissiveRadiance+=ic_*uAmbS*0.55;',
      rough: 'roughnessFactor=mix(mix(roughnessFactor,0.03,mk_.r),0.45,mk_.g);', metal: 'metalnessFactor*=(1.0-mk_.r)*(1.0-mk_.g);'
    });
  };

  // ---- ortak govde parcalari ----
  // duzgun normalli parametrik yuzey
  G.yuzey = (b, nu, nv, f, col) => {
    const st = b.p.length / 3, e = 1e-3, nr = (u, v) => { const q = f(Math.min(1, u + e), v), q0 = f(Math.max(0, u - e), v), r = f(u, Math.min(1, v + e)), r0 = f(u, Math.max(0, v - e)), a = q.map((x, k) => x - q0[k]), d = r.map((x, k) => x - r0[k]); return [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]]; };
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = f(u, v); let n = nr(u, v), l = Math.hypot(...n); if (l < 1e-9) { n = nr(u < .5 ? u + .03 : u - .03, v); l = Math.hypot(...n) || 1; } // tepe noktasinda komsu normal
      b.v(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, typeof col === 'function' ? col(u, v) : col); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = st + i * (nv + 1) + j, c = a + nv + 1; b.i.push(a, c, c + 1, a, c + 1, a + 1); }
  };
  // camurluk agzi dudagi: govdeden hafifce cikan kivrim
  G.dudak = (b, sh, wx, wr, ar, col, cik = .010, en = .034) => { for (const s of [1, -1]) { const N = 30, sec = {}; G.yuzey(b, N, 4, (u, v) => { const t = lerp(-.30, Math.PI + .30, u), rr = ar - .006 + en * v, x = wx + Math.cos(t) * rr, y = Math.max(wr + Math.sin(t) * rr, sh.yb(x) + .02), k = x.toFixed(3), z = sh.halfAt(sec[k] || (sec[k] = sh.section(x)), y), bmb = Math.sin(Math.min(1, v * 1.15 + .12) * Math.PI) * cik * smooth(-.30, .10, Math.sin(t)); return [x, y, (z + bmb - (v < .05 ? .035 : 0) - (v > .98 ? .004 : 0)) * s]; }, col); } };
  // far mercegi: cam kubbe
  G.kubbe = (b, sh, z, y, r, col = [.20, .23, .27]) => { for (const s of [1, -1]) { const x0 = sh.frontX(z * s, y); G.yuzey(b, 5, 14, (u, v) => { const a = u * Math.PI / 2, t = v * Math.PI * 2; return [x0 + Math.cos(a) * r * .55 - .002, y + Math.sin(a) * Math.cos(t) * r, z * s + Math.sin(a) * Math.sin(t) * r]; }, u => u > .8 ? [.03, .032, .035] : col); } };
  // egri nokta listesini duz parcalara boler (2: nokta, 4: kuadratik, 6: kubik)
  G.ornek = (p, n = 8) => { const o = []; let c; for (const q of p) { if (q.length === 2) o.push(q); else for (let i = 1; i <= n; i++) { const t = i / n, m = 1 - t; o.push(q.length === 4 ? [m * m * c[0] + 2 * m * t * q[0] + t * t * q[2], m * m * c[1] + 2 * m * t * q[1] + t * t * q[3]] : [m ** 3 * c[0] + 3 * m * m * t * q[0] + 3 * m * t * t * q[2] + t ** 3 * q[4], m ** 3 * c[1] + 3 * m * m * t * q[1] + 3 * m * t * t * q[3] + t ** 3 * q[5]]); } c = o[o.length - 1]; } return o; };
  // on/arka yuzde kabartma cita (iki yana aynali)
  G.cita = (b, sh, p, r, col, front = true, off = .006) => { const q = G.ornek(p); for (const s of [1, -1]) for (let i = 0; i < q.length - 1; i++) { const P = a => [front ? sh.frontX(a[0] * s, a[1]) + off : sh.rearX(a[0] * s, a[1]) - off, a[1], a[0] * s]; b.bar(P(q[i]), P(q[i + 1]), r, col, 6); } };
  // yan yuzde z: kemerin alti govde, ustu cam kafesi
  G.yanZ = (sh, x, y) => { if (y < sh.yBelt(x) - .012) return sh.halfAt(sh.section(x), y); const s = sh.gsec(x); for (let i = 0; i < s.length - 1; i++) if (s[i + 1][1] >= y && s[i][1] <= y) return lerp(s[i][0], s[i + 1][0], (y - s[i][1]) / Math.max(1e-5, s[i + 1][1] - s[i][1])); return s[s.length - 8][0]; };
  // on camin ustunde y
  const camY = (sh, x, z) => { const s = sh.gsec(x); for (let i = s.length - 1; i > 0; i--) if (s[i - 1][0] >= z) return lerp(s[i][1], s[i - 1][1], (z - s[i][0]) / Math.max(1e-5, s[i - 1][0] - s[i][0])); return s[s.length - 1][1]; };
  // ayna cami: koseleri yuvarlak, -x'e bakar. Yuksek ve ustunde G.aynaRT'deki canli arka goruntuyu, altinda cevre yansimasini gosterir
  G.aynaMat = new T.MeshBasicMaterial({ color: 0xcfd6da }); G.aynaCam = (hy, hz, u0, u1, std) => {
    const p = [0, 0, 0], n = [-1, 0, 0], w = [lerp(u0, u1, .5), .5], ix = [], N = 32, e = q => Math.sign(q) * Math.pow(Math.abs(q), .42); for (let i = 0; i <= N; i++) { const a = i / N * 6.2832, y = e(Math.sin(a)), z = e(Math.cos(a)); p.push(0, y * hy, z * hz); n.push(-1, 0, 0); w.push(lerp(u0, u1, z * .5 + .5), y * .5 + .5); if (i < N) ix.push(0, i + 1, i + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(w, 2)); g.setIndex(ix);
    const m = new T.Mesh(g, std({ color: 0xc8ccd2, metalness: 1, roughness: .05, side: T.DoubleSide })); m.userData.sabit = m.material; return m;
  };
  G.aynaMat.side = T.DoubleSide;
  // ayna govdesinde sinyal seridi
  G.sinyal = (b, x, y, z, rx, rz, s) => { for (let i = 0; i < 6; i++) { const P = t => { const a = lerp(-.15, 1.25, t); return [x + Math.cos(a) * rx * .97 + .002, y - .014, (z + Math.sin(a) * rz * .97) * s]; }; b.bar(P(i / 6), P((i + 1) / 6), .0045, [.42, .16, .01], 6); } };
  G.silecek = (b, sh, x0) => { const k = [.010, .010, .011]; for (const [a, c] of [[[x0 - .035, .02], [x0 - .17, .52]], [[x0 - .04, -.50], [x0 - .15, .02]]]) { const P = t => { const x = lerp(a[0], c[0], t), z = lerp(a[1], c[1], t); return [x + .006, camY(sh, x, Math.abs(z)) + .014, -z]; }; for (let i = 0; i < 6; i++) b.bar(P(i / 6), P((i + 1) / 6), .0065, k, 5); } };
  // uydurma amblem: altigen icinde korfezde gun batimi
  G.amblem = (c, y, r) => {
    const H = k => Array.from({ length: 6 }, (_, i) => [Math.cos(i * 1.0472) * r * 1.18 * k, y + Math.sin(i * 1.0472) * r * 1.08 * k]);
    c.save(); c.lineJoin = c.lineCap = 'round'; c.fillStyle = '#0e151b'; G.poly(c, H(1)); c.fill(); c.strokeStyle = '#dfe3e6'; c.lineWidth = r * .16; G.poly(c, H(.96)); c.stroke();
    c.fillStyle = '#ffb347'; c.beginPath(); c.arc(0, y - r * .02, r * .48, 0, Math.PI); c.fill();
    c.lineWidth = r * .15; for (const [k, w] of [[-.24, .66], [-.54, .36]]) { G.poly(c, [[-r * w, y + r * k], [r * w, y + r * k]], false); c.stroke(); } c.restore();
  };
  // ================= Zeybek GT =================
  const GT = {
    wb: 1.4755, wheels: [1.4755, -1.4755], wr0: .36, inset: .030, flare: .020, xr: -2.44, xf: 1.96,
    w: [[-2.44, .905], [-2.2, .945], [-1.9, .962], [-1.475, .966], [-1, .945], [-.5, .936], [0, .934], [.5, .936], [1, .946], [1.475, .956], [1.8, .944], [1.96, .925]],
    yb: [[-2.44, .235], [-2.1, .19], [-1.475, .165], [-.8, .145], [.8, .14], [1.475, .155], [1.96, .17]],
    yBelt: [[-2.44, .955], [-2.2, .975], [-1.9, .985], [-1.475, .982], [-1, .958], [-.5, .944], [0, .934], [.5, .922], [1, .902], [1.475, .858], [1.8, .795], [1.96, .748]],
    wB: [[-2.44, .80], [-2.2, .835], [-1.9, .85], [-1.475, .852], [-1, .83], [-.5, .825], [0, .825], [.5, .83], [1, .835], [1.475, .84], [1.8, .825], [1.96, .80]],
    yTop: [[-2.44, 1.062], [-2.25, 1.075], [-2.05, 1.03], [-1.7, .97], [.6, .93], [.85, .955], [1.02, .972], [1.25, .957], [1.475, .925], [1.75, .864], [1.96, .803]],
    yG: [[-2.34, 1.066], [-2.1, 1.135], [-1.8, 1.212], [-1.4, 1.300], [-1, 1.370], [-.6, 1.418], [-.2, 1.441], [.1, 1.440], [.32, 1.408], [.5, 1.345], [.7, 1.235], [.9, 1.110], [1.09, .978]],
    wr: [[-2.34, .47], [-1.8, .515], [-1.2, .555], [-.5, .59], [.2, .60], [.6, .625], [1.09, .66]],
    gB: [[-2.34, .57], [-1.9, .665], [-1.5, .735], [-1, .785], [-.5, .802], [.3, .802], [.8, .785], [1.09, .745]],
    Bf: .435, nf: 2.5, mf: .56, offF: [[.17, -.12], [.24, -.045], [.34, -.005], [.46, 0], [.58, -.012], [.66, -.045], [.70, -.085], [.735, -.15], [.765, -.24], [.79, -.35], [.803, -.435]],
    Br: .215, nr: 3.6, mr: .5, offR: [[.235, -.13], [.33, -.05], [.45, -.005], [.60, 0], [.74, -.02], [.86, -.065], [.95, -.10], [1.01, -.105], [1.045, -.085], [1.055, -.11], [1.062, -.215]]
  };

  G.COLORS = [['Gri', 0x6a7076, .72], ['Kırmızı', 0xa40612, .25], ['Siyah', 0x060709, .5], ['Beyaz', 0xc9ccc8, .1], ['Mavi', 0x0a2c78, .6], ['Yeşil', 0x3b5a07, .5], ['Açık mavi', 0x0f5fc0, .45]];

  function gtMasks() {
    const { poly } = G;
    const side = G.maskTex(true, c => {
      // yan camlar
      const dlo = [[.80, .952], [-.3, .972], [-1.2, 1.000], [-1.70, 1.045], [-1.79, 1.062, -1.70, 1.10], [-1.42, 1.215], [-1.0, 1.318, -.35, 1.338], [.02, 1.347, .20, 1.318], [.42, 1.25, .80, .966]];
      c.strokeStyle = '#00ff80'; c.lineWidth = .032; poly(c, dlo); c.stroke(); c.fillStyle = '#ff00ff'; c.fill();
      c.fillStyle = '#00ff70'; poly(c, [[-.245, .93], [-.315, .93], [-.335, 1.40], [-.275, 1.40]]); c.fill(); poly(c, [[-1.20, .95], [-1.225, .95], [-1.27, 1.40], [-1.245, 1.40]]); c.fill();
      // kapi derzleri
      c.strokeStyle = '#000018'; c.lineWidth = .0065; c.lineCap = 'butt';
      poly(c, [[.86, .955], [.90, .80], [.915, .55, .86, .235], [-.93, .235], [-.99, .42, -1.03, .55], [-1.10, .74, -1.33, .86], [-1.36, .93, -1.335, 1.0]], false); c.stroke();
      poly(c, [[-.28, .95], [-.30, .70, -.275, .235]], false); c.stroke();
      poly(c, [[2.0, .30], [1.94, .50], [1.90, .72]], false); c.stroke(); poly(c, [[-2.40, .80], [-2.08, .74], [-1.90, .60]], false); c.stroke();
      // yakit kapagi
      poly(c, [[-1.92, .80], [-2.08, .80], [-2.08, .92], [-1.92, .92]]); c.lineWidth = .004; c.stroke();
      // on camurluk izgarasi
      c.fillStyle = '#00ffb0'; poly(c, [[1.045, .555], [.955, .57], [.925, .74], [1.03, .725]]); c.fill();
      // marspiyel
      c.fillStyle = '#00ffff'; c.fillRect(-1.1, .1, 2.2, .092);
      // kapi kolu yuvalari
      for (const x of [-.12, -1.02]) { c.fillStyle = '#00003c'; c.beginPath(); c.ellipse(x, .802, .115, .019, .02, 0, 7); c.fill(); }
    });
    const top = G.maskTex(false, c => {
      const L = (p, w = .007, s = '#000018') => { c.strokeStyle = s; c.lineWidth = w; poly(c, p, false); c.stroke(); };
      // on cam
      c.fillStyle = '#00ff70'; poly(c, [[1.12, 0], [1.12, .72], [.98, .735], [.36, .572], [.33, 0]]); c.fill();
      c.fillStyle = '#ff00ff'; poly(c, [[1.0, 0], [.965, .66], [.375, .545], [.345, 0]]); c.fill();
      // panoramik tavan
      c.fillStyle = '#ff00ff'; poly(c, [[.27, 0], [.24, .50], [-.72, .47], [-.74, 0]]); c.fill();
      // arka cam
      c.fillStyle = '#00ff70'; poly(c, [[-.90, 0], [-.94, .475], [-2.16, .425], [-2.20, 0]]); c.fill(); c.fillStyle = '#ff00ff'; poly(c, [[-.95, 0], [-.985, .445], [-2.10, .395], [-2.14, 0]]); c.fill();
      // kaput
      L([[1.10, .775], [1.5, .775], [1.80, .73], [2.0, .655]]); L([[1.05, 0], [1.05, .70], [1.10, .775]]);
      L([[1.12, .40], [1.6, .37], [2.0, .30]], .03, 'rgba(0,0,190,.35)'); L([[1.12, .43], [1.6, .40], [2.0, .33]], .012, 'rgba(0,0,120,.25)');
      // bagaj
      L([[-2.18, .56], [-2.30, .66], [-2.5, .70]]);
      c.fillStyle = '#00ff50'; c.fillRect(-2.235, 0, .02, .46);
    });
    return [side, top];
  }

  // ---- on yuz: izgara, farlar, hava girisleri ----
  const FY = [.17, .765], RY = [.24, 1.02];
  function face(yr, W, draw, bg) { const H = Math.round(W * (yr[1] - yr[0]) / 2); return G.canvas(W, H, c => { if (bg) { c.fillStyle = bg; c.fillRect(0, 0, W, H); } c.translate(W / 2, H); c.scale(W / 2, -W / 2); c.translate(0, -yr[0]); c.lineJoin = 'round'; c.lineCap = 'round'; draw(c); }); }
  const mir = (c, fn) => { fn(1); c.save(); c.scale(-1, 1); fn(-1); c.restore(); };
  const GRILLE = [[0, .575], [.36, .570], [.47, .562, .510, .505], [.525, .440, .475, .380], [.44, .338, .38, .335], [0, .327]];
  const HL = [[.475, .592], [.60, .592], [.76, .600, .875, .655], [.905, .690, .89, .722], [.80, .722, .66, .690], [.54, .660, .475, .592]];
  function frontTex() {
    const { poly } = G;
    const col = face(FY, 2048, c => {
      mir(c, () => {
        // izgara
        c.fillStyle = '#050607'; poly(c, GRILLE); c.fill(); c.strokeStyle = '#a9adb0'; c.lineWidth = .009; poly(c, GRILLE, false); c.stroke();
        // yan hava girisleri
        const I = [[.60, .47], [.86, .50], [.895, .40, .86, .27], [.72, .235], [.60, .255], [.565, .36, .60, .47]]; c.fillStyle = '#07080a'; poly(c, I); c.fill();
        c.strokeStyle = '#23272b'; c.lineWidth = .010; for (const y of [.335, .405]) { poly(c, [[.59, y], [.87, y + .018]], false); c.stroke(); }
        // orta alt giris + lip
        c.fillStyle = '#07080a'; poly(c, [[0, .292], [.50, .292], [.545, .235], [.5, .215], [0, .215]]); c.fill(); c.fillStyle = '#0d0f11'; c.fillRect(0, .16, .95, .038);
        c.strokeStyle = '#1a1d20'; c.lineWidth = .006; for (let i = 0; i < 9; i++) { poly(c, [[i * .06, .292], [i * .06, .215]], false); c.stroke(); }
        // kaput agzi derzi
        c.strokeStyle = 'rgba(0,0,0,.75)'; c.lineWidth = .006; poly(c, [[0, .682], [.40, .676], [.56, .690], [.70, .726], [.86, .745]], false); c.stroke();
        // far
        poly(c, HL); c.fillStyle = '#0a0c0f'; c.fill(); c.save(); c.clip();
        const g = c.createLinearGradient(.47, 0, .9, 0); g.addColorStop(0, '#1b2026'); g.addColorStop(.5, '#2c333b'); g.addColorStop(1, '#14181d'); c.fillStyle = g; poly(c, [[.5, .597], [.86, .648], [.88, .70], [.66, .672]]); c.fill();
        for (const [x, y, r] of [[.625, .627, .021], [.705, .648, .024], [.79, .671, .022]]) { c.fillStyle = '#050607'; c.beginPath(); c.arc(x, y, r * 1.2, 0, 7); c.fill(); const q = c.createRadialGradient(x - r * .3, y + r * .3, 0, x, y, r); q.addColorStop(0, '#dfe8f0'); q.addColorStop(.45, '#6f7c88'); q.addColorStop(1, '#1e252c'); c.fillStyle = q; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
        c.restore(); c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = .004; poly(c, HL); c.stroke();
      });
      G.amblem(c, .627, .033);
      // plaka
      c.save(); c.scale(-1, 1); plate(c, 0, .262, .50, .108); c.restore();
    });
    const em = face(FY, 1024, c => { mir(c, () => { c.strokeStyle = '#fff'; c.lineWidth = .009; poly(c, [[.525, .612], [.56, .650, .68, .688], [.80, .712, .872, .712]], false); c.stroke(); c.lineWidth = .007; poly(c, [[.86, .705], [.872, .69, .855, .668]], false); c.stroke(); for (const [x, y, r] of [[.625, .627, .015], [.705, .648, .017], [.79, .671, .015]]) { c.fillStyle = 'rgb(70,75,85)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }); }, '#000');
    return [col, em];
  }
  function plate(c, x, y, w, h, txt = G.CARS.zeybek.plaka) {
    c.save(); c.translate(x, y); c.fillStyle = '#0a0a0a'; c.fillRect(-w / 2 - .006, -h / 2 - .006, w + .012, h + .012); c.fillStyle = '#e9e9e4'; c.fillRect(-w / 2, -h / 2, w, h); c.fillStyle = '#1646a8'; c.fillRect(-w / 2, -h / 2, .042, h);
    c.scale(.001, -.001); c.fillStyle = '#fff'; c.font = '700 24px Arial'; c.textAlign = 'center'; c.fillText('TR', (-w / 2 + .021) * 1000, h * 420); c.fillStyle = '#0b0b0b'; c.font = `700 ${h * 860}px "Arial Narrow",Arial`; c.textBaseline = 'middle'; c.fillText(txt, 20, 4, w * 860); c.restore();
  }
  const TL = [[.335, .846], [.42, .835], [.80, .812], [.93, .808], [.93, .892], [.80, .900], [.50, .884], [.345, .872]];
  function rearTex() {
    const { poly } = G;
    const col = face(RY, 2048, c => {
      mir(c, () => {
        // difuzor
        c.fillStyle = '#0a0b0d'; poly(c, [[0, .455], [.40, .455], [.50, .43], [.86, .43], [.90, .36], [.86, .22], [0, .22]]); c.fill();
        // arka tampon hava cikislari
        c.fillStyle = '#0a0b0d'; poly(c, [[.80, .63], [.875, .66], [.895, .50], [.845, .47]]); c.fill();
        // plaka yuvasi
        c.fillStyle = 'rgba(0,0,0,.30)'; poly(c, [[0, .66], [.31, .66], [.335, .515], [0, .515]]); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = .006; poly(c, [[0, .725], [.60, .725], [.68, .80], [.70, .82]], false); c.stroke(); poly(c, [[.70, .90], [.72, .96], [.70, 1.0]], false); c.stroke();
        // stop
        poly(c, TL); c.fillStyle = '#16060a'; c.fill(); c.save(); c.clip(); const g = c.createLinearGradient(0, .80, 0, .90); g.addColorStop(0, '#3a0408'); g.addColorStop(.6, '#7d0a12'); g.addColorStop(1, '#2a0306'); c.fillStyle = g; poly(c, [[.35, .852], [.93, .818], [.93, .886], [.36, .868]]); c.fill();
        c.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 0; i < 7; i++) c.fillRect(.42 + i * .075, .79, .007, .13); c.restore(); c.strokeStyle = 'rgba(0,0,0,.85)'; c.lineWidth = .005; poly(c, TL); c.stroke();
        c.fillStyle = '#5d0a10'; c.fillRect(.60, .468, .20, .016);
      });
      plate(c, 0, .588, .52, .112);
      // yazilar (arkadan bakista sol = -z)
      const txt = (s, z, y, h, al) => { c.save(); c.translate(z, y); c.scale(.001, -.001); c.font = `italic 700 ${h * 1000}px Arial`; c.textAlign = al; c.lineWidth = 5; c.strokeStyle = '#15181a'; c.strokeText(s, 0, 0); c.fillStyle = '#d9dde0'; c.fillText(s, 0, 0); c.restore(); };
      txt('ZEYBEK', -.62, .755, .040, 'center'); txt('GT', .62, .755, .040, 'center');
      c.fillStyle = '#16060a'; c.fillRect(-.36, .834, .72, .017); G.amblem(c, .902, .036);
    });
    const em = face(RY, 1024, c => { mir(c, () => { c.fillStyle = '#ff1408'; c.fillRect(0, .838, .36, .009); for (let i = 0; i < 7; i++) c.fillRect(.43 + i * .075, .836 - i * .0022, .064, .034 + i * .0016); c.fillStyle = '#900803'; c.fillRect(.36, .846, .065, .018); }); }, '#000');
    return [col, em];
  }

  // ---- jant + lastik ----
  function wheelGeo(R, rim, wid, st = {}) {
    const tire = new T.LatheGeometry((() => { const h = wid / 2, y = [[rim - .004, h - .018], [rim + .010, h - .001], [rim + .020, h + .001], [rim + .024, h - .003], [R - .046, h + .006], [R - .030, h + .005], [R - .012, h - .008], [R - .003, h - .026], [R, h * .62], [R - .008, h * .60], [R - .008, h * .52], [R, h * .50], [R, h * .16], [R - .008, h * .14], [R - .008, h * .02]], o = y.map(p => [p[0], -p[1]]); return [...o, ...y.reverse()]; })().map(p => new T.Vector2(p[0], p[1])), 56); tire.rotateX(Math.PI / 2);
    const b = new G.GB(), dark = st.dark || [.035, .037, .04], lite = (st.lite || [.40, .41, .43]).map(v => v * .85), zo = wid / 2 - .012, em = st.em || [.05, .05, .055];
    // jant yanagi ve ic silindir
    const lat = (prof, col) => { const st = b.p.length / 3, N = 48; prof.forEach(p => { for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; b.v(Math.cos(a) * p[0], Math.sin(a) * p[0], p[1], -Math.cos(a) * p[2], -Math.sin(a) * p[2], p[3], col); } }); for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < N; i++) { const q = st + j * (N + 1) + i; b.i.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); } };
    lat([[rim + .003, zo + .004, 0, 1], [rim - .013, zo + .002, .2, .98]], lite); lat([[rim - .013, zo + .002, .9, .4], [rim - .03, zo - .05, 1, .1], [rim - .03, -wid / 2 + .02, 1, 0]], [.012, .012, .013]);
    // 5 cift kol
    const tw = st.tw || [.145, .285], nS = st.n || 5, one = !!st.one, sw = st.sw || 1;
    for (let i = 0; i < (one ? nS : nS * 2); i++) {
      const pair = (one ? i : Math.floor(i / 2)) * Math.PI * 2 / nS, off = one ? 0 : (i % 2 ? 1 : -1), a0 = pair + off * tw[0], a1 = pair + off * tw[1], r0 = .052, r1 = rim - .008, n = 9;
      let prev; for (let k = 0; k <= n; k++) { const t = k / n, a = lerp(a0, a1, t), r = lerp(r0, r1, t), w = (lerp(.021, .0125, t) + .006 * smooth(.8, 1, t)) * sw, z = zo - .004 - .022 * Math.sin(Math.min(1, t * 1.1) * Math.PI) * .6 - .018 * (1 - t), dp = lerp(.035, .05, t), cx = Math.cos(a) * r, cy = Math.sin(a) * r, px = -Math.sin(a) * w, py = Math.cos(a) * w; const cur = { L: [cx - px, cy - py, z - .004], R: [cx + px, cy + py, z - .004], M: [cx, cy, z], l: [cx - px * 1.2, cy - py * 1.2, z - dp], r: [cx + px * 1.2, cy + py * 1.2, z - dp] };
        if (prev) { b.quad(prev.L, cur.L, cur.M, prev.M, lite); b.quad(prev.M, cur.M, cur.R, prev.R, lite); b.quad(prev.R, cur.R, cur.r, prev.r, dark); b.quad(prev.l, cur.l, cur.L, prev.L, dark); } prev = cur; }
    }
    // gobek
    const hub = (r, z0, z1, col) => { const N = 24, st = b.v(0, 0, z1, 0, 0, 1, col); for (let i = 0; i <= N; i++) { const a = i / N * 6.2832; b.v(Math.cos(a) * r, Math.sin(a) * r, z1, 0, 0, 1, col); } for (let i = 0; i < N; i++) b.i.push(st, st + 1 + i, st + 2 + i); const s2 = b.p.length / 3; for (let i = 0; i <= N; i++) { const a = i / N * 6.2832, c = Math.cos(a), s = Math.sin(a); b.v(c * r, s * r, z1, c, s, 0, col); b.v(c * r * 1.25, s * r * 1.25, z0, c, s, 0, col); } for (let i = 0; i < N; i++) { const q = s2 + i * 2; b.i.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } };
    hub(.062, zo - .09, zo - .020, dark); hub(.034, zo - .03, zo - .011, lite); hub(.027, zo - .012, zo - .009, em);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832 + .31, x = Math.cos(a) * .049, y = Math.sin(a) * .049; for (let k = 0; k < 6; k++) { const p = k / 6 * 6.2832, q = (k + 1) / 6 * 6.2832, P = (t, r, z) => [x + Math.cos(t) * r, y + Math.sin(t) * r, z]; b.quad(P(p, .0075, zo - .030), P(q, .0075, zo - .030), P(q, .0065, zo - .014), P(p, .0065, zo - .014), lite); b.quad(P(p, .0065, zo - .014), P(q, .0065, zo - .014), [x, y, zo - .014], [x, y, zo - .014], dark); } }
    const disc = new T.RingGeometry(.085, rim - .038, 48, 1); disc.translate(0, 0, .02);
    return { tire, rim: b.build(), disc };
  }
  G.wheelGeo = wheelGeo; G.kit = { face, mir, plate, catmull };

  // ---- butun arabalarin paylastigi parcalar ----
  G.addWheels = (root, std, o) => {
    // ---- tekerlekler ----
    const wheels = [], wg = [wheelGeo(o.R, o.rim, o.wf, o.st), wheelGeo(o.R, o.rim, o.wr, o.st)], kr = o.rim / .268;
    const tireT = G.canvasTex(2048, 128, (c, W, H) => { // u cevre, v profil: dis yanakta silik yazi
      c.fillStyle = '#7a7a7c'; c.fillRect(0, 0, W, H); const V = i => H * (1 - i / 29); for (const [a, b] of [[4, 5], [24, 25]]) { c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(0, V(b), W, V(a) - V(b)); }
      c.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 0; i < 90; i++) { c.fillRect(i * W / 90, V(22), 5, V(20) - V(22)); c.fillRect(i * W / 90 + 9, V(9), 5, V(7) - V(9)); }
    });
    const mTire = std({ color: 0x434345, map: tireT, roughness: .88, metalness: 0 }), mRim = std({ vertexColors: true, metalness: .85, roughness: .24, side: T.DoubleSide }), discT = G.canvasTex(256, 256, c => { c.fillStyle = '#8d8b88'; c.fillRect(0, 0, 256, 256); c.translate(128, 128); for (let r = 40; r < 128; r += 2) { c.strokeStyle = 'rgba(' + (r % 4 ? '255,255,255' : '0,0,0') + ',.10)'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); } c.fillStyle = '#1b1b1c'; for (let i = 0; i < 24; i++) for (let k = 0; k < 4; k++) { const a = i / 24 * 6.2832 + k * .075, r = 66 + k * 15; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 2.6, 0, 7); c.fill(); } c.fillStyle = '#2a2a2b'; c.beginPath(); c.arc(0, 0, 50, 0, 7); c.fill(); }), mDisc = std({ map: discT, metalness: .7, roughness: .34, side: T.DoubleSide }), mCal = std({ color: o.cal, roughness: .35, metalness: .2 });
    const blurT = G.canvasTex(256, 256, c => { const r = 128; c.translate(r, r); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); const S = (p, v, a) => g.addColorStop(p, `rgba(${v},${v},${v + 3},${a})`); S(0, 120, 1); S(.2, 60, .95); S(.3, 70, .75); S(.6, 85, .55); S(.9, 120, .6); S(.95, 190, .9); S(1, 190, .0); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); });
    const mBlur = std({ map: blurT, transparent: true, metalness: .8, roughness: .32, depthWrite: false });
    [[o.wb, -o.tf, 0], [o.wb, o.tf, 0], [-o.wb, -o.tr, 1], [-o.wb, o.tr, 1]].forEach(([x, z, r]) => {
      const st = new T.Group(), spin = new T.Group(); st.position.set(x, o.R, z); const sd = z > 0 ? 1 : -1; const flip = new T.Group(); flip.rotation.y = sd > 0 ? 0 : Math.PI; st.add(flip); flip.add(spin);
      const g = wg[r]; const t = new T.Mesh(g.tire, mTire); t.castShadow = true; const rim = new T.Mesh(g.rim, mRim), disc = new T.Mesh(g.disc, mDisc); spin.add(t, rim, disc);
      const bl = new T.Mesh(new T.CircleGeometry(o.rim - .006, 40), mBlur.clone()); G.patch(bl.material, { key: 'stdm' }); bl.position.z = (r ? o.wr : o.wf) / 2 - .020; flip.add(bl); bl.visible = false;
      const cb = new G.GB(), rk = (o.rim - .022), ri = rk - .078 * o.cs, ya = .46 * o.cs, yon = (r ? 0 : Math.PI) + (sd > 0 ? 0 : Math.PI); for (const [a0, a1, b0, b1] of [[rk, rk, .012, .075], [ri, rk, .075, .075], [ri, ri, .075, .012]]) G.yuzey(cb, 10, 2, (p, q) => { const a = yon + lerp(ya, -ya, p), rr = lerp(a0, a1, q); return [Math.cos(a) * rr, Math.sin(a) * rr + .02, lerp(b0, b1, q)]; }, [1, 1, 1]);
      for (const e of [1, -1]) { const a = yon + ya * e, P = (q, z) => [Math.cos(a) * q, Math.sin(a) * q + .02, z]; cb.quad(P(ri, .012), P(rk, .012), P(rk, .075), P(ri, .075), [1, 1, 1]); } mCal.side = T.DoubleSide; const cal = new T.Mesh(cb.build(), mCal); flip.add(cal);
      root.add(st); wheels.push({ st, spin, sd, bl, rim, z, x });
    });

    return wheels;
  };
  G.addCabin = (root, body, std, add, o) => {
    // ---- ic mekan (kokpit kamerasi) ----
    const cab = new T.Group(); cab.visible = false; body.add(cab); {
      const c = new G.GB(), M = new G.GB(), k = [.011, .011, .012], lea = o.deri || [.024, .023, .023], alt = o.alt || [.017, .016, .016], bez = [.115, .112, .106], al = [.34, .34, .36], pi = [.004, .004, .005], dik = o.dikis || [.16, .16, .17], E = Math.exp, Y = G.yuzey;
      // on panel: kesit boyunca yumusak yuzey, surucu onunde kaputcuk
      const dash = catmull([[1.0, .952], [.82, .972], [.64, .984], [.53, .978], [.482, .950], [.468, .905], [.470, .866], [.452, .838], [.449, .775], [.468, .722], [.56, .62]], 4), DN = dash.length - 1, at = u => { const q = u * DN, i = Math.min(DN - 1, q | 0), f = q - i; return [lerp(dash[i][0], dash[i + 1][0], f), lerp(dash[i][1], dash[i + 1][1], f)]; };
      Y(c, DN, 30, (u, v) => { const p = at(u), z = lerp(-.80, .80, v), ust = smooth(.50, .30, u); return [p[0] + .05 * Math.abs(z / .8) ** 5 * smooth(.2, .4, u), p[1] + .026 * E(-(((z + .36) / .235) ** 4)) * ust - .012 * Math.abs(z / .8) ** 4 * ust, z]; }, u => u < .40 ? k : u < .62 ? alt : lea);
      for (let i = 0; i < 26; i++) { const z = lerp(-.74, .74, i / 26); c.bar([.4465, .8335, z], [.4465, .8335, z + .034], .0022, dik, 4); } // dikis
      c.box(.450, .846, 0, .012, .010, 1.44, null, al, null, false); // parlak serit
      // ekran cercevesi
      Y(c, 4, 24, (u, v) => { const a = v * 6.2832, e = q => Math.sign(q) * Math.pow(Math.abs(q), .16), g = lerp(1, .985, u); return [.452 - .010 * Math.sin(u * Math.PI / 2), .943 + e(Math.sin(a)) * .070 * g, -.215 + e(Math.cos(a)) * .402 * g]; }, pi); c.box(.458, .877, -.215, .010, .132, .79, null, pi, null, false);
      // yuvarlak havalandirmalar
      for (const z of [-.70, -.02, .12, .70]) { const y = .795, r = .037; for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, b = (i + 1) / 20 * 6.2832, P = (t, q, x) => [x, y + Math.sin(t) * q, z + Math.cos(t) * q]; M.bar(P(a, r, .444), P(b, r, .444), .0042, al, 6); c.quad(P(a, r, .4475), P(b, r, .4475), [.4475, y, z], [.4475, y, z], pi); } for (let i = -2; i <= 2; i++) { const w = Math.sqrt(1 - (i / 3) ** 2) * r; c.box(.4455, y + i * .0125 - .001, z, .006, .002, w * 2, null, [.05, .05, .052], null, false); } M.bar([.443, y - .012, z], [.443, y + .012, z], .003, al, 5); }
      // klima satiri ve orta konsol
      c.box(.452, .742, .05, .014, .022, .20, null, pi, null, false); for (let i = 0; i < 6; i++) M.box(.4435, .747, -.03 + i * .032, .004, .010, .022, null, [.10, .10, .105], null, false);
      const kon = u => lerp(.735, .640, smooth(0, .45, u)) + .055 * smooth(.62, .74, u); Y(c, 24, 10, (u, v) => { const x = lerp(.47, -.62, u), q = v * 2 - 1, y = kon(u); return [x, y - .16 * Math.pow(Math.abs(q), 9) - .004 * q * q, q * .142]; }, (u, v) => u > .66 ? lea : Math.abs(v - .5) < .33 ? pi : alt);
      for (const s of [1, -1]) for (let i = 0; i < 12; i++) { const a = i / 18, b = (i + 1) / 18; M.bar([lerp(.47, -.62, a), kon(a) + .001, .098 * s], [lerp(.47, -.62, b), kon(b) + .001, .098 * s], .0032, al, 5); }
      { const x = .06, y = .648; Y(c, 6, 14, (u, v) => { const a = v * 6.2832, r = lerp(.044, .012, Math.pow(u, .6)); return [x + Math.cos(a) * r * 1.25 + u * .01, y + u * .055, Math.sin(a) * r]; }, lea); M.bar([x + .01, y + .04, 0], [x + .02, y + .082, 0], .008, al, 8); Y(c, 8, 14, (u, v) => { const a = u * Math.PI, t = v * 6.2832; return [x + .018 + Math.sin(a) * Math.cos(t) * .030, y + .102 - Math.cos(a) * .026, Math.sin(a) * Math.sin(t) * .021]; }, k); }
      for (const [x, r] of [[.24, .038], [.155, .038]]) for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832, b = (i + 1) / 18 * 6.2832, y = kon((.47 - x) / 1.09) + .002; M.bar([x + Math.cos(a) * r, y, Math.sin(a) * r], [x + Math.cos(b) * r, y, Math.sin(b) * r], .0028, al, 5); }
      // kapilar: ust fitil, deri dolgu, kolcak, kol, dikis
      for (const s of [1, -1]) {
        Y(c, 16, 18, (u, v) => { const x = lerp(1.0, -1.0, s > 0 ? u : 1 - u), y = lerp(.985, .50, v) + .012 * smooth(.2, -.6, x), g = .030 * (1 - Math.min(1, v * 9)) ** 2 + .062 * E(-(((v - .56) / .11) ** 2)) * smooth(.75, .45, x) + .012 * smooth(.62, .75, v); return [x, y - (v < .01 ? .004 : 0), (v < .01 ? .845 : .768 - .020 * smooth(0, .15, v) - g + .030 * (1 - Math.min(1, v * 9)) ** 2 * 1.2) * s]; }, (u, v) => v < .14 ? k : v < .42 ? alt : v < .66 ? lea : k);
        for (let i = 0; i < 20; i++) { const x = lerp(.72, -.85, i / 20); c.bar([x, .905, .7475 * s], [x - .045, .905, .7475 * s], .0022, dik, 4); }
        M.bar([.60, .862, .744 * s], [-.80, .872, .744 * s], .0045, al, 6); M.bar([.30, .845, .728 * s], [.18, .845, .722 * s], .009, al, 8); for (let i = 0; i < 4; i++) c.box(.33 - i * .045, .742, .683 * s, .030, .010, .016, null, [.05, .05, .053], null, false);
        // on direk, tavan kenari
        for (const [a, b, r, q] of [[[1.02, .965, .735 * s], [.33, 1.385, .575 * s], .030, bez], [[.33, 1.385, .575 * s], [-.9, 1.36, .56 * s], .045, bez]]) c.bar(a, b, r, q.map(v => v * .55), 10);
        c.box(.20, 1.380, .35 * s, .15, .003, .36, null, [.020, .020, .019], null, false); // guneslik
      }
      c.quad([.34, 1.395, -.58], [.34, 1.395, .58], [-1, 1.38, .58], [-1, 1.38, -.58], bez); c.box(.30, 1.380, 0, .10, .006, .13, null, [.020, .020, .019], null, false);
      // dikiz aynasi
      Y(c, 8, 24, (u, v) => { const a = u * Math.PI / 2, t = v * 6.2832, e = q => Math.sign(q) * Math.pow(Math.abs(q), .45); return [.402 + Math.cos(a) * .026, 1.335 + Math.sin(a) * e(Math.sin(t)) * .034, Math.sin(a) * e(Math.cos(t)) * .122]; }, k); c.bar([.42, 1.355, 0], [.36, 1.395, 0], .009, k, 8);
      { const m = G.aynaCam(.030, .117, .80, .20, std); m.position.set(.4005, 1.335, 0); m.rotation.y = .10; cab.add(m); (root.userData.aynalar = root.userData.aynalar || []).push(m); }
      if (o.perde) c.box(o.perde[0], o.perde[1], 0, .05, o.perde[2], 1.5, null, [.008, .008, .009], null, false); // on panel ile kaput arasi
      const doku = m => G.patch(m, { key: 'kokpit', vPars: 'varying vec3 vLo;\n', vMain: 'vLo=position;', fPars: 'varying vec3 vLo;', map: '{ float g=texture2D(uNoise,vLo.zx*7.0+vLo.yy*5.0).a*0.6+texture2D(uNoise,vLo.zy*17.0+vLo.xx*13.0).a*0.4; diffuseColor.rgb*=(0.62+0.76*g)*mix(0.45,1.0,smoothstep(0.55,0.95,vLo.y)); }' });
      add(c.build(), doku(new T.MeshStandardMaterial({ vertexColors: true, metalness: .02, roughness: .66, side: T.DoubleSide })), cab, false); add(M.build(), std({ vertexColors: true, metalness: .85, roughness: .32, side: T.DoubleSide }), cab, false);
      const scr = document.createElement('canvas'); scr.width = 1024; scr.height = 176; const tx = new T.CanvasTexture(scr); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; const pm = new T.MeshBasicMaterial({ map: tx, color: 0x9a9a9a }); const pl = new T.Mesh(new T.PlaneGeometry(.78, .124), pm); pl.position.set(.4405, .943, -.215); pl.rotation.y = -Math.PI / 2; cab.add(pl); root.userData.screen = { cv: scr, tx, mat: pm };
      // direksiyon: altta duz simit, yastik, uc kol, vites kulakciklari
      const wh = new T.Group(), wb = new G.GB(), wm = new G.GB(); const R = .178; Y(wb, 72, 12, (u, v) => { const a = u * 6.2832, t = v * 6.2832, kal = .0165 + .0022 * smooth(.55, .85, Math.abs(Math.sin(a * .5 + .785)) ** 8), x = Math.cos(a) * R, y = Math.max(Math.sin(a) * R, -.146); const l = Math.hypot(x, y) || 1; return [x + x / l * Math.cos(t) * kal, y + y / l * Math.cos(t) * kal, Math.sin(t) * kal]; }, lea);
      if (o.mark) { wb.bar([-.006, .178, .017], [.006, .178, .017], .006, [.5, .45, .02], 6); }
      Y(wb, 10, 28, (u, v) => { const a = u * Math.PI / 2, t = v * 6.2832, e = q => Math.sign(q) * Math.pow(Math.abs(q), .62); return [Math.sin(a) * e(Math.cos(t)) * .070, Math.sin(a) * e(Math.sin(t)) * .058 + .002, .006 + Math.pow(Math.cos(a), .55) * .030]; }, alt);
      for (const s of [1, -1]) { // yan kollar + tus takimi, alt catal
        Y(wb, 8, 6, (u, v) => { const x = lerp(.050, .168, u), h = lerp(.034, .020, u), q = v * 2 - 1; return [x * s, .010 + q * h, .004 + .012 * Math.sqrt(Math.max(0, 1 - q * q)) - .004 * u]; }, k);
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) wb.box(s * (.092 + i * .026), .012 + (j ? .003 : -.013), .0165, .020, .010, .003, null, [.055, .055, .058], null, false);
        wm.bar([s * .062, .036, .012], [s * .158, .028, .004], .0030, al, 6); wm.bar([s * .062, -.020, .012], [s * .158, -.010, .004], .0030, al, 6);
        for (const d of [-.012, .012]) wm.bar([s * (.030 + d * .5), -.050, .008], [s * (.052 + d), -.142, 0], .0050, al, 6);
        Y(wm, 4, 6, (u, v) => [s * (.098 + u * .040), .078 - v * .072 + (u - .5) * .008, -.032 - .004 * u], [.09, .09, .095]);
      }
      Y(wm, 3, 20, (u, v) => { const t = v * 6.2832; return [Math.cos(t) * .019 * u, .004 + Math.sin(t) * .019 * u, .0385 - u * .0012]; }, u => u > .7 ? al : [.05, .05, .055]);
      const tilt = new T.Group(); tilt.rotation.order = 'YXZ'; tilt.rotation.y = -Math.PI / 2; tilt.rotation.x = -.40; wh.position.set(.235, .895, -.36); wh.add(tilt); const sw = new T.Group(); tilt.add(sw);
      sw.add(add(wb.build(), std({ vertexColors: true, metalness: .05, roughness: .52, side: T.DoubleSide }), sw, false)); sw.add(add(wm.build(), std({ vertexColors: true, metalness: .85, roughness: .30, side: T.DoubleSide }), sw, false)); cab.add(wh); root.userData.steer = sw;
      { const kol = new G.GB(); kol.cyl(.30, .84, -.36, .034, .030, .06, 12, k); for (const s of [1, -1]) kol.bar([.262, .905, -.36 + s * .04], [.248, .915, -.36 + s * .150], .0065, k, 6); add(kol.build(), std({ vertexColors: true, metalness: .02, roughness: .6, side: T.DoubleSide }), cab, false); }
    }
    cab.position.set(o.dx || 0, o.dy || 0, 0); cab.scale.z = o.sz || 1; return cab;
  };
  G.addAO = (root, len, hw, cx) => {
    // yere temas golgesi
    const aoT = G.canvasTex(256, 128, (c, W, H) => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.filter = 'blur(9px)'; c.fillStyle = 'rgba(0,0,0,.93)'; c.fillRect(24, 25, W - 48, H - 50); }, false);
    const ao = new T.Mesh(new T.PlaneGeometry(len + .65, hw * 2.63), new T.MeshBasicMaterial({ map: aoT, toneMapped: false, transparent: true, blending: T.MultiplyBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); ao.rotation.x = -Math.PI / 2; ao.position.set(cx, .016, 0); ao.renderOrder = 2; root.add(ao); G.aoTex = aoT;

    return ao;
  };

  G.buildGT = () => {
    const root = new T.Group(), body = new T.Group(); root.add(body); const sh = new Shell(GT, 5); G.gtShell = sh;
    const std = o => { const k = 'std' + (o.vertexColors ? 'v' : '') + (o.map ? 'm' : '') + (o.emissiveMap ? 'e' : ''); return G.patch(new T.MeshStandardMaterial(o), { key: k }); };
    const [ms, mt] = gtMasks();
    const paint = G.paintMat(new T.MeshPhysicalMaterial({ color: 0x2b2f33, metalness: .6, roughness: .38, clearcoat: 1, clearcoatRoughness: .035 }), ms, mt, [1.4755, -1.4755, .394, .36], 'gt', [-1.95, .92, 1.05], {
      yan: [[.842, -.004, -.006, .30, .070, -2.45, 1.75], [.400, -.020, .010, -.26, .060, -1.05, 1.05], [.300, 0, 0, .16, .05, -1.0, 1.0]], kaput: [[.565, -.115, .20, .055, .95, 2.4], [.235, -.030, .15, .040, .95, 2.4]], arka: [[.790, .16, .05], [.690, -.14, .04]], ic: [-.10, -1.00, .98] });
    const add = (g, m, p = body, cs = true) => { const o = new T.Mesh(g, m); o.castShadow = cs; p.add(o); return o; };
    add(sh.build(120, 40), paint); const green = add(sh.buildGreen(80), paint);
    // on ve arka kaplamalar
    const mk = ([c, e], o) => { const t = new T.CanvasTexture(c), te = new T.CanvasTexture(e); t.colorSpace = te.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = std(Object.assign({ map: t, emissiveMap: te, emissive: 0xffffff, emissiveIntensity: 2, transparent: true, roughness: .18, metalness: .1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, o)); return m; };
    const fm = mk(frontTex(), {}), rm = mk(rearTex(), {});
    const fd = add(sh.drape(true, .004, FY[0], FY[1], 40, 72), fm, body, false), rd = add(sh.drape(false, .004, RY[0], RY[1], 44, 72), rm, body, false); fd.renderOrder = rd.renderOrder = 1;

    // ---- detay geometrileri ----
    const D = new G.GB(), LP = new G.GB(), GL = new G.GB(), SI = new G.GB(), bl = [.012, .013, .014], ch = [.62, .64, .66];
    // yatay izgara cubuklari
    for (const [y, w] of [[.378, .455], [.426, .492], [.474, .497], [.522, .480]]) for (let k = 0, n = 18; k < n; k++) { const a = lerp(-w, w, k / n), b = lerp(-w, w, (k + 1) / n); D.bar([sh.frontX(a, y) + .008, y, a], [sh.frontX(b, y) + .008, y, b], .0058, [.36, .37, .38], 6); }
    // on splitter, yan etekler
    { const n = 24; for (let i = 0; i < n; i++) { const q0 = Math.sin((i / n - .5) * 2.9), q1 = Math.sin(((i + 1) / n - .5) * 2.9), z0 = q0 * .93, z1 = q1 * .93, x0 = sh.frontX(z0, .22) + .035, x1 = sh.frontX(z1, .22) + .035; D.quad([x0, .158, z0], [x0 - .2, .160, z0], [x1 - .2, .160, z1], [x1, .158, z1], bl); D.quad([x0, .158, z0], [x1, .158, z1], [x1, .172, z1], [x0, .172, z0], bl); D.quad([x0, .172, z0], [x1, .172, z1], [x1 - .12, .176, z1], [x0 - .12, .176, z0], bl); } }
    for (const s of [1, -1]) { const e = .952 * s; const q = [[1.04, .140, e - .10 * s], [-1.04, .140, e - .10 * s], [-1.04, .150, e + .012 * s], [1.04, .150, e + .012 * s]]; s > 0 ? D.quad(q[0], q[1], q[2], q[3], bl) : D.quad(q[3], q[2], q[1], q[0], bl); const r = [[1.04, .150, e + .012 * s], [-1.04, .150, e + .012 * s], [-1.04, .185, e - .015 * s], [1.04, .185, e - .015 * s]]; s > 0 ? D.quad(r[3], r[2], r[1], r[0], bl) : D.quad(r[0], r[1], r[2], r[3], bl); }
    for (const wx of [1.4755, -1.4755]) G.dudak(LP, sh, wx, .36, .394, [1, 1, 1], .009);
    for (const [z, y, q] of [[.625, .627, .021], [.705, .648, .024], [.79, .671, .022]]) G.kubbe(GL, sh, z, y, q);
    G.cita(D, sh, [[.60, .47], [.86, .50], [.895, .40, .86, .27], [.72, .235], [.60, .255], [.565, .36, .60, .47]], .005, bl); G.silecek(SI, sh, 1.0);
    // difuzor kanatlari + egzozlar
    for (const z of [-.30, -.12, .12, .30]) D.box(-2.56, .235, z, .20, .16, .014, null, bl, null, false);
    for (const s of [1, -1]) for (const o of [.545, .690]) {
      const z = o * s, y = .350, xe = sh.rearX(z, y) - .035, N = 28, ring = (r0, r1, x0, x1, col, inn) => { for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832, p = (t, r, x) => [x, y + Math.sin(t) * r, z + Math.cos(t) * r]; inn ? D.quad(p(a, r0, x0), p(a, r1, x1), p(b, r1, x1), p(b, r0, x0), col) : D.quad(p(a, r0, x0), p(b, r0, x0), p(b, r1, x1), p(a, r1, x1), col); } };
      ring(.056, .056, xe + .16, xe, ch, true); ring(.056, .049, xe, xe - .003, ch, true); ring(.049, .046, xe - .003, xe + .15, [.02, .02, .02], true); { const c = [xe + .13, y, z]; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832; D.quad(c, [c[0], y + Math.sin(a) * .049, z + Math.cos(a) * .049], [c[0], y + Math.sin(b) * .049, z + Math.cos(b) * .049], c, [.004, .004, .004]); } } }
    // alt sase ve teker yuvasi karanligi
    D.box(0, .150, 0, 4.5, .10, 1.36, null, [.008, .008, .008], null, false); D.box(1.4755, .20, 0, .95, .60, 1.02, null, [.006, .006, .006], null, false); D.box(-1.4755, .20, 0, .95, .62, 1.0, null, [.006, .006, .006], null, false);
    for (const wx of [1.4755, -1.4755]) for (const s of [1, -1]) { const N = 18; for (let i = 0; i < N; i++) { const a = -.35 + i / N * 3.84, b = -.35 + (i + 1) / N * 3.84, r = .400, p = (t, z) => [wx + Math.cos(t) * r, .36 + Math.sin(t) * r, z * s], q = [p(a, .50), p(b, .50), p(b, .945), p(a, .945)]; s > 0 ? D.quad(q[0], q[1], q[2], q[3], [.009, .009, .01]) : D.quad(q[3], q[2], q[1], q[0], [.009, .009, .01]); } }
    // camurluk izgarasi kanatciklari
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const y = .605 + i * .042; D.bar([1.035 - i * .008, y, .955 * s], [.945 - i * .01, y + .006, .952 * s], .006, ch, 5); }
    add(D.build(), std({ vertexColors: true, metalness: .55, roughness: .3, side: T.DoubleSide })); add(GL.build(), std({ vertexColors: true, metalness: .9, roughness: .05, side: T.DoubleSide }), body, false); add(SI.build(), std({ vertexColors: true, metalness: .1, roughness: .6, side: T.DoubleSide }), green, false);

    // aynalar ve kapi kollari (govde rengi)
    const plain = G.patch(paint.clone(), { key: 'boyaduz' }); const mg = new T.SphereGeometry(1, 20, 14); { const p = mg.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e); x = f(x, .8); y = f(y, .75); z = f(z, .75); if (x < 0) x *= .45; p.setXYZ(i, x * .105, y * .066 * (1 - z * .12), z * .105); } mg.computeVertexNormals(); }
    for (const s of [1, -1]) { const m = add(mg, plain); m.position.set(.655, 1.018, .985 * s); m.scale.z = s; if (s < 0) m.material = plain; const st = new G.GB(); st.bar([.68, .955, .80 * s], [.655, .985, .935 * s], .018, bl, 6); { const a = G.aynaCam(.050, .082, s < 0 ? 1.0 : .30, s < 0 ? .70 : 0, std); a.position.set(.606, 1.018, .985 * s); body.add(a); (root.userData.aynalar = root.userData.aynalar || []).push(a); } G.sinyal(st, .655, 1.018, .985, .105, .105, s); add(st.build(), std({ vertexColors: true, metalness: .9, roughness: .06, side: T.DoubleSide }), body, false);
      for (const x of [-.12, -1.02]) { const h = add(mg, plain, body, false); h.scale.set(1.05, .19, .22); h.position.set(x, .803, (x < -1 ? .938 : .930) * s); } }
    // acilir arka kanat
    const sp = new G.GB(); { const n = 20; for (let i = 0; i < n; i++) { const z0 = lerp(-.62, .62, i / n), z1 = lerp(-.62, .62, (i + 1) / n), f = z => .035 * (z / .62) ** 2; const a = f(z0), b = f(z1); sp.quad([-2.56 + a, .012, z0], [-2.56 + b, .012, z1], [-2.36 + b, .004, z1], [-2.36 + a, .004, z0], [1, 1, 1]); sp.quad([-2.56 + a, -.006, z0], [-2.56 + b, -.006, z1], [-2.56 + b, .012, z1], [-2.56 + a, .012, z0], [1, 1, 1]); sp.quad([-2.36 + a, -.012, z0], [-2.36 + b, -.012, z1], [-2.56 + b, -.006, z1], [-2.56 + a, -.006, z0], [1, 1, 1]); } }
    const sm = plain.clone(); sm.side = T.DoubleSide; G.patch(sm, { key: 'boyaduz' }); add(LP.build(), sm); const spoiler = add(sp.build(), sm); spoiler.position.y = 1.056;

    const wheels = G.addWheels(root, std, { wb: 1.4755, R: .36, rim: .268, wf: .275, wr: .305, tf: .815, tr: .805, cal: 0x8c0a0a, cs: 1, st: { em: [.06, .06, .065] } }), cab = G.addCabin(root, body, std, add, { mark: true, dikis: [.34, .03, .03] }), ao = G.addAO(root, 5.05, .97, -.13);

    Object.assign(root.userData, { R: .36, body, wheels, paint: [paint, plain, sm], front: fm, rear: rm, green, cab, spoiler, ao, sp: 0 });
    root.userData.setColor = i => { const [, c, m] = G.COLORS[i]; for (const p of root.userData.paint) { p.color.setHex(c); p.metalness = m; } };
    root.traverse(o => { if (o.material && o.material.isMeshStandardMaterial) o.material.envMapIntensity = 1.25; }); root.userData.setColor(0); return root;
  };

  // fizik durumunu modele uygula
  G.poseGT = (root, v, dt) => {
    const u = root.userData, c = Math.cos(v.psi), s = Math.sin(v.psi), ox = -G.CGX;
    root.position.set(v.x + c * ox, 0, v.z + s * ox); root.rotation.y = -v.psi;
    u.body.position.y = v.y; u.body.rotation.z = v.th; u.body.rotation.x = v.ph;
    u.wheels.forEach((w, i) => {
      const p = v.w[i]; w.st.position.y = u.R + clamp(p.gf, v.y - .09, v.y + .075); w.st.rotation.y = -p.steer; w.spin.rotation.z = -p.rot * w.sd;
      const b = smooth(28, 60, Math.abs(p.om)); w.bl.visible = b > .02; w.bl.material.opacity = b; w.rim.visible = b < .97;
    });
    const kan = u.kanat || [1.056, .075, .05, 120, 80], tgt = v.kmh > kan[3] ? 1 : v.kmh < kan[4] ? 0 : u.spT || 0; u.spT = tgt; if (u.spoiler) { u.sp += clamp(tgt - u.sp, -dt * .7, dt * .7); u.spoiler.position.y = kan[0] + u.sp * kan[1]; u.spoiler.rotation.z = u.sp * kan[2]; }
    const n = G.U.uNight.value; u.rear.emissiveIntensity = v.brkLight ? 5.5 : .35 + n * .9; u.front.emissiveIntensity = 2.2 + n * 2;
    u.steer.rotation.z = -v.delta * 5.2; u.screen.mat.color.setScalar(n ? .35 : .9);
  };
})();
