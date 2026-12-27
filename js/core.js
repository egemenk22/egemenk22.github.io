// Cekirdek: ortak uniform'lar, atmosfer, prosedurel dokular, geometri kurucu
(function () {
  const G = window.G = window.G || {};
  const T = THREE;

  // 17 ornekli PCF yerine 2x2 ara degerli golge (butunlesik ekran kartlari icin belirgin kazanc)
  {
    const C = T.ShaderChunk, k = 'shadowmap_pars_fragment', a = C[k].indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = C[k].indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', a);
    if (a > 0 && b > a) C[k] = C[k].slice(0, a) + `#if defined( SHADOWMAP_TYPE_PCF )
      
      #ifdef KAL_U
      { float a_=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(0.06711,0.00584))))*6.2832; shadow=0.0; for(int i=0;i<14;i++){ float r_=sqrt((float(i)+0.5)/14.0)*shadowRadius, f_=float(i)*2.39996+a_; shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(f_),sin(f_))*r_/shadowMapSize,shadowCoord.z); } shadow/=14.0; }
      #else
      { vec2 st_=shadowCoord.xy*shadowMapSize-0.5; vec2 ff_=fract(st_), b_=(floor(st_)+0.5)/shadowMapSize, e_=1.0/shadowMapSize; ff_=smoothstep(0.0,1.0,ff_);
        shadow=mix(mix(texture2DCompare(shadowMap,b_,shadowCoord.z),texture2DCompare(shadowMap,b_+vec2(e_.x,0.0),shadowCoord.z),ff_.x),mix(texture2DCompare(shadowMap,b_+vec2(0.0,e_.y),shadowCoord.z),texture2DCompare(shadowMap,b_+e_,shadowCoord.z),ff_.x),ff_.y); }
      #endif
      ` + C[k].slice(b);
    else console.warn('golge yamasi uygulanamadi');
  }

  // ---------- kucuk yardimcilar ----------
  G.clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.smooth = (a, b, x) => { x = G.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  G.rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // tablo interpolasyonu (monoton kubik)
  G.curve = pts => {
    const n = pts.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d[i] = (pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]);
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    return x => {
      if (x <= pts[0][0]) return pts[0][1];
      if (x >= pts[n - 1][0]) return pts[n - 1][1];
      let i = 0; while (x > pts[i + 1][0]) i++;
      const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
    };
  };

  // ---------- ortak uniform'lar ----------
  const U = G.U = {
    uSunDir: { value: new T.Vector3(0, 1, 0) }, uSunCol: { value: new T.Color() },
    uZen: { value: new T.Color() }, uHor: { value: new T.Color() }, uHorSun: { value: new T.Color() },
    uAmbS: { value: new T.Color() }, uAmbG: { value: new T.Color() },
    uFogDen: { value: 0.0002 }, uTime: { value: 0 }, uNight: { value: 0 }, uNoise: { value: null },
    uCarPos: { value: new T.Vector3() }, uCarDir: { value: new T.Vector3(1, 0, 0) }, uHead: { value: 0 },
    uIslak: { value: 0 }, tGok: { value: null }, uGok: { value: 0 }, uGokU: { value: 0 }, uGokT: { value: new T.Color(1, 1, 1) }, tYan: { value: null }, uRes: { value: new T.Vector2(1, 1) }
  };

  // Gokyuzu rengi: gokkubbe, sis, su ve cam yansimalari ayni fonksiyonu kullanir
  G.SKY = `
  uniform vec3 uSunDir,uSunCol,uZen,uHor,uHorSun,uAmbS,uAmbG,uCarPos,uCarDir;
  uniform float uFogDen,uTime,uNight,uHead; uniform sampler2D uNoise;
  vec3 skyBase(vec3 d){
    float h=max(d.y,0.0), s=max(dot(d,uSunDir),0.0);
    vec2 a=normalize(d.xz+1e-5), b=normalize(uSunDir.xz+1e-5);
    float az=dot(a,b)*0.5+0.5;
    vec3 hor=mix(uHor,uHorSun,az*az*az);
    vec3 c=mix(hor,uZen,1.0-exp(-h*4.2));
    c+=uSunCol*(0.07*pow(s,6.0)*exp(-h*2.5)+0.16*pow(s,48.0));
    return c;
  }
  vec3 applyFog(vec3 c, vec3 wp){
    vec3 d=wp-cameraPosition; float L=length(d); d/=L;
    float f=1.0-exp(-L*uFogDen);
    d.y=0.015; return mix(c,skyBase(normalize(d)),f);
  }
  // farlarin yola dusurdugu isik (ucuz analitik koni)
  vec3 headLight(vec3 wp){
    vec3 v=wp-uCarPos; float f=dot(v,uCarDir); if(f<0.5||uHead<0.01) return vec3(0.0);
    vec3 r=vec3(-uCarDir.z,0.0,uCarDir.x); float l=dot(v,r);
    float w=1.1+f*0.30; float k=exp(-l*l/(w*w));
    float cut=smoothstep(0.75,0.15,wp.y-0.012*f);
    return vec3(1.0,0.97,0.92)*uHead*k*cut*22.0/(5.0+f*0.55+f*f*0.022)*smoothstep(0.5,4.0,f);
  }`;

  // Fotograf gokyuzu (ust yarim kure). Ufka yakin yerde sisle ayni renge erir.
  G.GOK = `
  uniform sampler2D tGok; uniform float uGok,uGokU; uniform vec3 uGokT;
  vec3 gokFoto(vec3 d,float lod){
    vec3 c=pow(textureLod(tGok,vec2(atan(d.z,d.x)*0.1591549+0.5+uGokU,asin(clamp(d.y,0.0,1.0))*0.6366198),lod).rgb,vec3(2.2))*2.0;
    float l=dot(c,vec3(0.2126,0.7152,0.0722)); c=max(mix(vec3(l),c,1.22),0.0)*uGokT;
    return mix(skyBase(d),c,smoothstep(0.005,0.13,d.y));
  }
  vec3 gokYan(vec3 d,float lod){ return uGok>0.5?gokFoto(d,lod):skyBase(d); }`;

  // Tum malzemelere atmosferi ve ortam isigini ekleyen yama
  // KAL: 0 dusuk, 1 orta, 2 yuksek, 3 ultra. Ayar degisince golgelendiriciler yeniden derlenir.
  G.KAL = 1; G.kalTanim = () => '#define KAL ' + G.KAL + '\n' + (G.KAL > 2 ? '#define KAL_U\n' : ''); const yamali = [];
  G.setKal = k => { if (k === G.KAL) return; G.KAL = k; for (const m of yamali) m.needsUpdate = true; if (G.mats && G.mats.sea) { const m = G.mats.sea; m.defines = { KAL: k }; m.needsUpdate = true; } };
  G.patch = (mat, o = {}) => {
    yamali.push(mat);
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U, o.uniforms || {});
      sh.vertexShader = 'varying vec3 vWPos;\n' + (o.vPars || '') + sh.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vBegin || ''))
        .replace('#include <project_vertex>', `#include <project_vertex>
          { vec4 wp_=vec4(transformed,1.0);
          #ifdef USE_INSTANCING
            wp_=instanceMatrix*wp_;
          #endif
          vWPos=(modelMatrix*wp_).xyz; }
          ${o.vMain || ''}`);
      let f = sh.fragmentShader;
      if (o.map) f = f.replace('#include <map_fragment>', o.map);
      if (o.normal) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + o.normal);
      if (o.rough) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + o.rough);
      if (o.metal) f = f.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + o.metal);
      if (o.emis) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.emis);
      if (mat.isMeshLambertMaterial) f = f.replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
          { vec3 wn_=inverseTransformDirection(normal,viewMatrix); irradiance+=mix(uAmbG,uAmbS,wn_.y*0.5+0.5)*${o.ao || '1.0'}+headLight(vWPos); }`);
      f = f.replace('#include <fog_fragment>', (o.post || '') + '\n gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vWPos);');
      sh.fragmentShader = G.kalTanim() + 'varying vec3 vWPos;\n' + G.SKY + '\n' + (o.fPars || '') + '\n' + f;
    };
    mat.customProgramCacheKey = () => (o.key || 'temel') + G.KAL;
    return mat;
  };

  // ---------- dosenebilir gurultu ----------
  function valueNoise(size, cells, oct, seed, ridged) {
    const r = G.rng(seed), out = new Float32Array(size * size); let amp = 1, tot = 0;
    for (let o = 0; o < oct; o++) {
      const c = cells << o, g = new Float32Array(c * c); for (let i = 0; i < g.length; i++) g[i] = r();
      for (let y = 0; y < size; y++) {
        const fy = y / size * c, iy = fy | 0; let ty = fy - iy; ty = ty * ty * (3 - 2 * ty); const y0 = iy % c * c, y1 = (iy + 1) % c * c;
        for (let x = 0; x < size; x++) {
          const fx = x / size * c, ix = fx | 0; let tx = fx - ix; tx = tx * tx * (3 - 2 * tx); const x1 = (ix + 1) % c;
          const a = g[y0 + ix], b = g[y0 + x1], cc = g[y1 + ix], d = g[y1 + x1];
          let v = a + (b - a) * tx + (cc - a) * ty + (a - b - cc + d) * tx * ty;
          if (ridged) v = 1 - Math.abs(v * 2 - 1);
          out[y * size + x] += v * amp;
        }
      }
      tot += amp; amp *= 0.5;
    }
    for (let i = 0; i < out.length; i++) out[i] /= tot;
    return out;
  }
  G.valueNoise = valueNoise;

  function dataTex(size, fn, srgb) {
    const d = new Uint8Array(size * size * 4);
    for (let i = 0; i < size * size; i++) { const c = fn(i, i % size, i / size | 0); d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = c[3] === undefined ? 255 : c[3]; }
    const t = new T.DataTexture(d, size, size); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t;
  }
  function normalFrom(h, size, k) {
    return dataTex(size, (i, x, y) => {
      const dx = (h[y * size + (x + 1) % size] - h[y * size + (x + size - 1) % size]) * k, dy = (h[((y + 1) % size) * size + x] - h[((y + size - 1) % size) * size + x]) * k;
      const l = 1 / Math.hypot(dx, dy, 1); return [(-dx * l * .5 + .5) * 255, (-dy * l * .5 + .5) * 255, (l * .5 + .5) * 255, h[i] * 255];
    });
  }
  G.canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  G.canvasTex = (w, h, draw, srgb = true) => { const t = new T.CanvasTexture(G.canvas(w, h, draw)); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

  G.makeTextures = () => {
    const X = G.tex = {};
    const n1 = valueNoise(256, 4, 6, 11), n2 = valueNoise(256, 8, 5, 22), n3 = valueNoise(256, 3, 6, 33, true), n4 = valueNoise(256, 32, 3, 44);
    X.noise = dataTex(256, i => [n1[i] * 255, n2[i] * 255, n3[i] * 255, n4[i] * 255]);
    U.uNoise.value = X.noise;
    // su dalgasi
    const w = valueNoise(256, 6, 5, 77), w2 = valueNoise(256, 5, 4, 78, true); for (let i = 0; i < w.length; i++) w[i] = w[i] * .6 + w2[i] * .4;
    X.water = normalFrom(w, 256, 9);
  };

  // Fotograf dokulari (js/doku.js, Poly Haven CC0). Gri duzlemler alt alta dizili; burada RGBA kanallarina paketlenir.
  G.loadTextures = async () => {
    const X = G.tex, img = k => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('doku açılamadı: ' + k)); i.src = G.IMG[k]; });
    const pack = (i, n) => { // kanal k = k. duzlem; satirlar ters cevrilir (v yukari)
      const d = new Uint8Array(n * n * 4).fill(255), L = i.height / n, c = document.createElement('canvas'); c.width = n; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0);
      for (let k = 0; k < Math.min(4, L); k++) { const s = x.getImageData(0, k * n, n, n).data; for (let y = 0; y < n; y++) for (let q = 0, a = y * n * 4, b = (n - 1 - y) * n * 4 + k; q < n; q++, a += 4, b += 4) d[b] = s[a]; }
      return [d, x];
    };
    const tex = (d, n) => { const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
    const [as, pa, si, ci, ka, g1, g2] = await Promise.all(['asfalt', 'parke', 'siva', 'cim', 'kabuk', 'gok_gunduz', 'gok_gunbatimi'].map(img));
    { // asfalt: parlaklik, puruz, normal x, normal y; havadan cekim ayri
      const n = 1024, [d, x] = pack(as, n), hv = x.getImageData(0, 2 * n, n, n).data, nx = x.getImageData(0, 3 * n, n, n).data, ny = x.getImageData(0, 4 * n, n, n).data, h = new Uint8Array(n * n * 4);
      for (let y = 0; y < n; y++) for (let q = 0; q < n; q++) { const a = (y * n + q) * 4, b = ((n - 1 - y) * n + q) * 4; d[b + 2] = nx[a]; d[b + 3] = ny[a]; h[b] = h[b + 1] = h[b + 2] = hv[a]; h[b + 3] = 255; }
      X.asfalt = tex(d, n); X.hava = tex(h, n);
    }
    X.parke = tex(pack(pa, 1024)[0], 1024); X.siva = tex(pack(si, 512)[0], 512); X.kabuk = ka;
    X.cim = new T.Texture(ci); X.cim.colorSpace = T.SRGBColorSpace; X.cim.wrapS = X.cim.wrapT = T.RepeatWrapping; X.cim.needsUpdate = true;
    G.goks = {}; for (const [k, i] of [['gunduz', g1], ['gunbatimi', g2]]) { const t = G.goks[k] = new T.Texture(i); t.wrapS = T.RepeatWrapping; t.wrapT = T.ClampToEdgeWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.needsUpdate = true; }
    G.IMG = null;
  };
  G.setAniso = n => { for (const k of ['asfalt', 'hava', 'parke', 'siva', 'cim']) { const t = G.tex[k], a = k === 'siva' && n < 4 ? 1 : n; if (t.anisotropy !== a) { t.anisotropy = a; t.needsUpdate = true; } } };
  // ---------- geometri kurucu ----------
  G.GB = class {
    constructor(extra) { this.p = []; this.n = []; this.c = []; this.u = []; this.e = extra ? [] : null; this.i = []; this.ex = [0, 0, 0, 0]; }
    v(x, y, z, nx, ny, nz, c, u, w) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c[0], c[1], c[2]); this.u.push(u || 0, w || 0); if (this.e) this.e.push(...this.ex); return this.p.length / 3 - 1; }
    // a,b,c,d saat yonunun tersine
    quad(a, b, c, d, col, uv) {
      const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2]; // kosegenler: ucgene inen dortgenlerde de gecerli
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      uv = uv || [0, 0, 1, 0, 1, 1, 0, 1];
      const i0 = this.v(...a, nx, ny, nz, col, uv[0], uv[1]); this.v(...b, nx, ny, nz, col, uv[2], uv[3]); this.v(...c, nx, ny, nz, col, uv[4], uv[5]); this.v(...d, nx, ny, nz, col, uv[6], uv[7]);
      this.i.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
    }
    // merkez taban (x,y,z), ax: yerel x ekseni yonu (birim, xz). uvf: yan yuzler icin [bay,kat] olcusu
    box(x, y, z, sx, sy, sz, ax, col, uvf, noBottom = true, topCol) {
      const [c, s] = ax || [1, 0], hx = sx / 2, hz = sz / 2;
      const P = (a, b, h) => [x + a * c - b * s, y + h, z + a * s + b * c];
      const A = P(-hx, -hz, 0), B = P(hx, -hz, 0), C = P(hx, hz, 0), D = P(-hx, hz, 0), E = P(-hx, -hz, sy), F = P(hx, -hz, sy), g = P(hx, hz, sy), H = P(-hx, hz, sy);
      const ux = uvf ? uvf[0] : 0, uz = uvf ? uvf[1] : 0, uy = uvf ? uvf[2] : 0;
      this.quad(D, C, g, H, col, [0, 0, ux, 0, ux, uy, 0, uy]); this.quad(B, A, E, F, col, [0, 0, ux, 0, ux, uy, 0, uy]);
      this.quad(C, B, F, g, col, [0, 0, uz, 0, uz, uy, 0, uy]); this.quad(A, D, H, E, col, [0, 0, uz, 0, uz, uy, 0, uy]);
      const ex = this.ex; if (this.e) this.ex = [0, 0, 0, 0];
      this.quad(H, g, F, E, topCol || col, [0, 0, 0, 0, 0, 0, 0, 0]); if (!noBottom) this.quad(A, B, C, D, col, [0, 0, 0, 0, 0, 0, 0, 0]);
      this.ex = ex;
    }
    cyl(x, y, z, r0, r1, h, seg, col, cap) {
      const st = this.p.length / 3, k = (r0 - r1) / h;
      for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), l = 1 / Math.hypot(1, k); this.v(x + c * r0, y, z + s * r0, c * l, k * l, s * l, col); this.v(x + c * r1, y + h, z + s * r1, c * l, k * l, s * l, col); }
      for (let i = 0; i < seg; i++) { const a = st + i * 2; this.i.push(a, a + 1, a + 3, a, a + 3, a + 2); }
      if (cap) { const c0 = this.v(x, y + h, z, 0, 1, 0, col); for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; this.v(x + Math.cos(a) * r1, y + h, z + Math.sin(a) * r1, 0, 1, 0, col); } for (let i = 0; i < seg; i++) this.i.push(c0, c0 + i + 2, c0 + i + 1); }
    }
    // iki nokta arasi ince cubuk
    bar(a, b, r, col, seg = 5) {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); d[0] /= L; d[1] /= L; d[2] /= L;
      const up = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let e = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]; const l = Math.hypot(...e); e = e.map(q => q / l);
      const f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], st = this.p.length / 3;
      for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), n = [e[0] * c + f[0] * s, e[1] * c + f[1] * s, e[2] * c + f[2] * s]; for (const q of [a, b]) this.v(q[0] + n[0] * r, q[1] + n[1] * r, q[2] + n[2] * r, ...n, col); }
      for (let i = 0; i < seg; i++) { const q = st + i * 2; this.i.push(q, q + 3, q + 1, q, q + 2, q + 3); }
    }
    get empty() { return !this.i.length; }
    build() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
      if (this.e) g.setAttribute('aEx', new T.Float32BufferAttribute(this.e, 4));
      g.setIndex(this.i); g.computeBoundingSphere(); return g;
    }
  };
  G.hex = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };

  // ---------- gok kubbe ----------
  G.makeSky = scene => {
    const mat = new T.ShaderMaterial({
      uniforms: U, side: T.BackSide, depthWrite: false, depthTest: true,
      vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.0); gl_Position=p.xyww; }`,
      fragmentShader: `varying vec3 vD; ${G.SKY}${G.GOK}
      float cl(vec2 p){ return texture2D(uNoise,p).r*0.62+texture2D(uNoise,p*2.7+0.3).g*0.26+texture2D(uNoise,p*7.1).b*0.12; }
      void main(){
        vec3 d=normalize(vD); vec3 c=skyBase(d);
        float s=max(dot(d,uSunDir),0.0);
        if(uGok>0.5&&d.y>0.0){
          c=gokFoto(d,0.0); c*=mix(vec3(1.0),vec3(1.22,0.93,0.66),pow(s,3.0)*(1.0-smoothstep(0.1,0.4,uSunDir.y)));
          c+=uSunCol*smoothstep(0.99990,0.99997,s)*22.0;
        } else if(d.y>0.0){
          // yuksek ince bulutlar + alcak kumeler
          vec2 p=d.xz/(d.y+0.12); vec2 q=p*vec2(0.045,0.085)+uTime*0.0004;
          float n=cl(q); float dens=smoothstep(0.50,0.74,n)*smoothstep(0.02,0.16,d.y);
          float n2=cl(q+uSunDir.xz*0.018); float lit=clamp((n-n2)*7.0+0.55,0.0,1.0);
          vec3 shade=mix(uHor,uZen,0.45)*0.75;
          vec3 light=(uHorSun*0.55+uHor*0.35)*(0.75+0.9*pow(s,3.0))+uSunCol*0.18*pow(s,10.0);
          light=mix(light,uHor*1.25,0.35*(1.0-uNight)*smoothstep(0.35,0.75,uSunDir.y));
          c=mix(c,mix(shade,light,lit),dens*0.78);
          // gunes / ay
          c+=uSunCol*(uNight>0.5?smoothstep(0.99985,0.9999,s)*14.0:smoothstep(0.99990,0.99997,s)*30.0)*(1.0-dens*0.8);
          if(uNight>0.5){ vec2 g=vec2(atan(d.z,d.x)*70.0,asin(d.y)*70.0); vec2 id=floor(g); vec2 r=fract(sin(vec2(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3))))*43758.5);
            float st=smoothstep(0.09,0.0,length(fract(g)-0.2-r*0.6))*step(0.86,r.x)*r.y; c+=vec3(0.5,0.55,0.65)*st*(1.0-dens)*smoothstep(0.05,0.35,d.y); }
        } else { c=mix(c,uAmbG*0.35,smoothstep(0.0,-0.12,d.y)); }
        gl_FragColor=vec4(c,1.0);
      }`
    });
    const m = new T.Mesh(new T.SphereGeometry(1, 48, 32), mat); m.frustumCulled = false; m.renderOrder = 200; scene.add(m); G.skyMesh = m; return m;
  };

  // gunun saatleri. azimut: +x dogu, +z guney
  const deg = Math.PI / 180;
  G.TIMES = {
    gunbatimi: { ad: 'Gün batımı', az: 208, el: 7.6, gokU: .6383, gokT: [1.0, .97, .95], sun: [1.0, .66, .39], I: 12, zen: [.085, .17, .36], hor: [.52, .42, .42], horSun: [1.35, .66, .27], amb: [1.22, 1.18, 1.42], ambG: [.52, .42, .35], islak: .55, fog: .00020, night: 0, exp: 1.05 },
    gunduz: { ad: 'Gündüz', az: 214, el: 47.8, gokU: .5952, gokT: [.88, 1.0, 1.10], sun: [1.0, .94, .84], I: 11, zen: [.09, .235, .62], hor: [.60, .76, .95], horSun: [.86, .90, .95], amb: [1.55, 1.95, 2.55], ambG: [.75, .72, .64], islak: .30, fog: .00013, night: 0, exp: .88 },
    gece: { ad: 'Gece', az: 235, el: 32, sun: [.55, .68, 1.0], I: .22, zen: [.004, .0075, .021], hor: [.060, .042, .036], horSun: [.040, .037, .046], amb: [.085, .10, .15], ambG: [.10, .075, .05], islak: .70, fog: .00026, night: 1, exp: 1.75 }
  };
  G.setTime = (key, sunLight) => {
    const t = G.TIMES[key]; G.time = key;
    const a = t.az * deg, e = t.el * deg; U.uSunDir.value.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e));
    U.uSunCol.value.setRGB(...t.sun).multiplyScalar(t.night ? .12 : 3); U.uZen.value.setRGB(...t.zen); U.uHor.value.setRGB(...t.hor); U.uHorSun.value.setRGB(...t.horSun);
    U.uAmbS.value.setRGB(...t.amb); U.uAmbG.value.setRGB(...t.ambG); U.uFogDen.value = t.fog; U.uNight.value = t.night; G.exposure = t.exp;
    U.uGok.value = t.gokU ? 1 : 0; if (t.gokU) { U.tGok.value = G.goks[key]; U.uGokU.value = t.gokU - (t.az / 360 + .5); U.uGokT.value.setRGB(...t.gokT); } U.uIslak.value = t.islak;
    sunLight.color.setRGB(...t.sun); sunLight.intensity = t.I;
  };
  // araba yansimalari icin cevre haritasi
  G.makeEnv = renderer => {
    const s = new T.Scene(); const sky = G.makeSky(s); const t = G.TIMES[G.time], n = t.night;
    const flat = (c) => new T.MeshBasicMaterial({ color: new T.Color(...c), side: T.DoubleSide });
    const gr = new T.Mesh(new T.CircleGeometry(60, 40), flat(n ? [.035, .03, .024] : [.11, .10, .095])); gr.rotation.x = -Math.PI / 2; gr.position.y = -1; s.add(gr);
    const sea = new T.Mesh(new T.PlaneGeometry(400, 120), flat(n ? [.01, .012, .018] : G.time === 'gunduz' ? [.10, .19, .27] : [.34, .24, .2])); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -.98, -90); s.add(sea);
    const q = G.rng(4); for (let i = 0; i < 26; i++) { const h = 10 + q() * 12, k = (.55 + q() * .4) * (n ? .03 : G.time === 'gunduz' ? .55 : .42); const b = new T.Mesh(new T.BoxGeometry(9, h, 8), flat([k, k * .9, k * .78])); b.position.set(-120 + i * 9.6, h / 2 - 1, 26); s.add(b); }
    if (n) for (let i = 0; i < 12; i++) { const b = new T.Mesh(new T.BoxGeometry(2.4, .4, 1), flat([26, 17, 8])); b.position.set(-66 + i * 12, 9, i % 2 ? 5 : -5); s.add(b); }
    const pm = new T.PMREMGenerator(renderer); const rt = pm.fromScene(s, 0.012, .1, 500); pm.dispose();
    s.traverse(o => { if (o.geometry && o !== sky) { o.geometry.dispose(); o.material.dispose(); } }); return rt.texture;
  };
})();
