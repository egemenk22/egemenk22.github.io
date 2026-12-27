// Zamana karsi yaris: Konak -> Uckuyular. Sure, yakin gecis puani, araba basina rekor, baslangic/bitis kapilari.
// Fizige dokunmaz; yalnizca girdiyi (geri sayim ve bitiste) ve gostergeleri yonetir.
(function () {
  const G = window.G, T = THREE, { clamp } = G, P = G.path, $ = id => document.getElementById(id);
  const DIR = -1, BAS = P.sKonak - 38, BIT = P.S0 + 420, KM = (BAS - BIT) / 1000, TRAFIK = .8, ANAHTAR = 'sahilyolu-rekor';
  const ARA = P.places.filter(p => p.s < BAS - 100 && p.s > BIT + 100).sort((a, b) => b.s - a.s); // ara sure noktalari, gidis sirasiyla
  const sayi = n => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, '.');
  const sure = t => { const d = Math.floor(t * 10 + 1e-6); return (d / 600 | 0) + ':' + String((d / 10 | 0) % 60).padStart(2, '0') + ',' + d % 10; };
  const fark = d => (d < 0 ? '−' : '+') + Math.abs(d).toFixed(1).replace('.', ',') + ' sn';
  G.sure = sure;

  let rek = {}; try { rek = JSON.parse(localStorage.getItem(ANAHTAR)) || {}; } catch (e) { } if (typeof rek !== 'object' || Array.isArray(rek)) rek = {};
  const sakla = () => { try { localStorage.setItem(ANAHTAR, JSON.stringify(rek)); } catch (e) { } };

  // ---------- kapilar: yalnizca yarista gorunur ----------
  const kapi = (s, yazi, renk) => {
    const g = new T.Group(), p = P.at(s), b = new G.GB(), gri = [.30, .31, .33], koyu = [.03, .032, .036], X = 14.1, y0 = 5.9, y1 = 7.3;
    for (const k of [1, -1]) {
      b.box(X * k, .14, 0, .9, .22, 1.3, null, koyu); for (const [dx, dz] of [[.22, .22], [.22, -.22], [-.22, .22], [-.22, -.22]]) b.bar([X * k + dx, .2, dz], [X * k + dx, y1, dz], .035, gri, 6);
      for (let i = 0; i < 9; i++) { const a = .3 + i * .77, c = a + .77, q = i % 2 ? .22 : -.22; for (const z of [.22, -.22]) b.bar([X * k + q, a, z], [X * k - q, c, z], .018, gri, 4); for (const x of [.22, -.22]) b.bar([X * k + x, a, q], [X * k + x, c, -q], .018, gri, 4); }
    }
    for (const y of [y0, y1]) for (const z of [.22, -.22]) b.bar([-X - .22, y, z], [X + .22, y, z], .035, gri, 6);
    for (let i = 0; i < 20; i++) { const a = -X + i * X / 10, c = a + X / 10; for (const z of [.22, -.22]) b.bar([a, i % 2 ? y0 : y1, z], [c, i % 2 ? y1 : y0, z], .018, gri, 4); }
    const m = new T.Mesh(b.build(), G.mats.misc); m.castShadow = true; g.add(m);
    const dama = (c, x, y, w, h, k) => { for (let i = 0; i * k < w; i++) for (let j = 0; j * k < h; j++) { c.fillStyle = (i + j) % 2 ? '#0c0d0f' : '#e9e9e6'; c.fillRect(x + i * k, y + j * k, k, k); } };
    const bt = G.canvasTex(1024, 128, (c, w, h) => { c.fillStyle = renk; c.fillRect(0, 0, w, h); dama(c, 0, 0, 128, h, 32); dama(c, w - 128, 0, 128, h, 32); c.fillStyle = '#fff'; c.font = '700 84px Bahnschrift, "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(yazi, w / 2, h / 2 + 6); });
    const bm = G.patch(new T.MeshLambertMaterial({ map: bt }), { key: 'tabela', emis: 'totalEmissiveRadiance+=diffuseColor.rgb*(uNight*1.1+0.04);' }), bg = new T.PlaneGeometry(11.6, 1.45);
    for (const k of [1, -1]) { const q = new T.Mesh(bg, bm); q.position.set(7.2, (y0 + y1) / 2, .30 * k); if (k < 0) q.rotation.y = Math.PI; g.add(q); }
    const yt = G.canvasTex(1024, 64, (c, w, h) => dama(c, 0, 0, w, h, 16)), yg = new T.PlaneGeometry(10.3, .65).rotateX(-Math.PI / 2), ym = G.patch(new T.MeshStandardMaterial({ map: yt, roughness: .85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { key: 'kapiyer' });
    for (const k of [1, -1]) { const y = new T.Mesh(yg, ym); y.position.set(7.2 * k, .030, 0); y.receiveShadow = true; g.add(y); }
    g.position.set(p.x, 0, p.z); g.rotation.y = Math.atan2(p.tx, p.tz); return g;
  };

  // ---------- hayalet: rekor turu 0,1 sn araliklarla [s*10, d*100, yola gore aci*1000] olarak saklanir ----------
  const ADIM = .1, sar = a => Math.atan2(Math.sin(a), Math.cos(a)), aci = v => sar(v.psi - Math.atan2(v.pt.tz, v.pt.tx));
  const hayMat = new T.ShaderMaterial({ transparent: true, uniforms: { a: { value: 0 }, uNight: G.U.uNight },
    vertexShader: "varying vec3 vN,vP; void main(){ vec4 m=modelViewMatrix*vec4(position,1.0); vP=m.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*m; }",
    fragmentShader: "uniform float a,uNight; varying vec3 vN,vP; void main(){ float f=1.0-abs(dot(normalize(vN),normalize(vP))); gl_FragColor=vec4(vec3(0.16,0.62,1.0)*(0.35+1.5*f*f)*mix(1.0,0.45,uNight),a*(0.30+0.60*f)); }" });
  // oyuncunun arabasindan tek parcalik sade kabuk (kokpit ve yer golgesi haric)
  const kabuk = car => {
    car.updateMatrixWorld(true); const ters = car.matrixWorld.clone().invert(), m = new T.Matrix4(), nm = new T.Matrix3(), p = [], n = [], ix = [], w = new T.Vector3();
    const gez = o => { if (o === car.userData.cab) return; const g = o.geometry; if (o.isMesh && !o.isInstancedMesh && g.attributes.normal && o.material.blending !== T.MultiplyBlending) { m.multiplyMatrices(ters, o.matrixWorld); nm.getNormalMatrix(m); const A = g.attributes.position, B = g.attributes.normal, k = p.length / 3; for (let i = 0; i < A.count; i++) { w.fromBufferAttribute(A, i).applyMatrix4(m); p.push(w.x, w.y, w.z); w.fromBufferAttribute(B, i).applyMatrix3(nm).normalize(); n.push(w.x, w.y, w.z); } if (g.index) for (let i = 0; i < g.index.count; i++) ix.push(g.index.getX(i) + k); else for (let i = 0; i < A.count; i++) ix.push(i + k); } o.children.forEach(gez); };
    gez(car); const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g;
  };

  // o: { v, scene, au, toast, menu, yaw, trafik }
  G.Yaris = class {
    constructor(o) {
      Object.assign(this, o); this.on = false; this.faz = ''; this.sonuc = false; this.pop = [];
      this.kapilar = new T.Group(); this.kapilar.add(kapi(BAS, 'BAŞLANGIÇ', '#16181c'), kapi(BIT, 'BİTİŞ', '#c41d15')); this.kapilar.visible = false; this.scene.add(this.kapilar);
      this.hay = new T.Mesh(new T.BufferGeometry(), hayMat); this.hay.visible = false; this.hay.frustumCulled = false; this.hay.renderOrder = 4; this.scene.add(this.hay); this.kabuklar = {};
      $('sTekrar').onclick = () => this.basla(); $('sMenu').onclick = () => { this.birak(); this.menu(true); }; $('sKopya').onclick = () => this.kopyala();
    }
    rekor(id) { const r = rek[id]; return r && r.t > 0 ? r : null; }
    basla() {
      const v = this.v, s = BAS + 8, p = P.at(s), q = P.pos(s, P.lane(1, DIR)); v.reset(q[0], q[1], Math.atan2(p.tz, p.tx) + Math.PI); G.resetTraffic(v, TRAFIK);
      Object.assign(this, { on: true, faz: 'sayim', sonuc: false, geri: 3.6, son: 4, t: 0, puan: 0, seri: 0, seriT: 0, enSeri: 0, gecis: 0, carpma: 0, carpT: 0, bekle: [], hiz: 0, yd: 0, ters: 0, takil: 0, os: v.s, en: v.s, ara: [], ref: rek[v.S.id] ? { ...rek[v.S.id] } : {}, bitT: 0 });
      for (const c of G.traffic.cars) c.rs = undefined; v.hit = 0; this.iz = []; this.izT = 0; this.o0 = null; this.hs = null; this.hay.visible = false;
      if (this.ref.iz) { const id = v.S.id; this.hay.geometry = this.kabuklar[id] || (this.kabuklar[id] = kabuk(this.araba())); }
      this.kapilar.visible = true; document.body.classList.remove('sonuc'); document.body.classList.add('yaris'); $('rFark').textContent = ''; $('rPop').textContent = ''; this.ciz(true); this.yaw(); this.menu(false);
    }
    birak() { if (!this.on) return; this.on = this.sonuc = false; this.faz = ''; this.kapilar.visible = this.hay.visible = false; document.body.classList.remove('yaris', 'sonuc'); $('sayac').textContent = ''; this.trafik(); }
    // oyuncu girdisinden sonra cagrilir
    girdi(I) {
      if (!this.on) return; if (this.faz === 'sayim') { I.thr = I.brk = 0; I.hand = 1; } else if (this.faz === 'bitis') { const k = this.v.vx > 2; I.thr = 0; I.brk = k ? .8 : 0; I.hand = k ? 0 : 1; }
    }
    // [s, d, aci] ornegini sabit araliklarla kaydeder; kare hizi ne olursa olsun ayni tur ayni izi verir
    kayit() {
      const v = this.v, b = [this.t, v.s, v.d, aci(v)], a = this.o0 || b; while (this.izT <= this.t + 1e-9) { const k = b[0] > a[0] ? clamp((this.izT - a[0]) / (b[0] - a[0]), 0, 1) : 1; this.iz.push(Math.round((a[1] + (b[1] - a[1]) * k) * 10), Math.round((a[2] + (b[2] - a[2]) * k) * 100), Math.round(sar(a[3] + sar(b[3] - a[3]) * k) * 1000)); this.izT = this.iz.length / 3 * ADIM; } this.o0 = b;
    }
    hayalet() {
      const z = this.ref.iz, v = this.v, h = this.hay; this.hs = null; if (!z || !this.hayAcik() || this.faz !== 'kos') { h.visible = false; return; }
      const n = z.length / 3, f = Math.min(this.t / ADIM, n - 1.001), i = f | 0, k = f - i, q = j => z[i * 3 + j] + (z[i * 3 + 3 + j] - z[i * 3 + j]) * k, s = q(0) / 10, d = q(1) / 100, a = z[i * 3 + 2] / 1000 + sar((z[i * 3 + 5] - z[i * 3 + 2]) / 1000) * k, p = P.at(s), c = P.pos(s, d), u = G.cam.position, m = Math.min(Math.hypot(c[0] - v.x, c[1] - v.z), Math.hypot(c[0] - u.x, c[1] - u.z)); this.hs = s;
      h.position.set(c[0], .01, c[1]); h.rotation.y = -(Math.atan2(p.tz, p.tx) + a); hayMat.uniforms.a.value = .85 * G.smooth(3, 9, m); h.visible = m > 3.05 && m < 500;
    }
    yaz(txt, iyi) { const e = $('rPop'); e.textContent = txt; e.className = 'hud ' + (iyi ? 'iyi' : 'kotu'); void e.offsetWidth; e.classList.add('on'); }
    // trafik guncellendikten sonra, sesten once (v.hit silinmeden) cagrilir
    adim(dt) {
      if (!this.on) return; const v = this.v;
      if (this.faz === 'sayim') {
        this.geri -= dt; v.hit = 0; const k = Math.ceil(this.geri); if (k < this.son && k >= 0) { this.son = k; const e = $('sayac'); e.textContent = k || 'BAŞLA'; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); this.au.bip(k ? 520 : 1040, k ? .16 : .5); }
        if (this.geri <= 0) { this.faz = 'kos'; this.os = this.en = v.s; } return;
      }
      if (this.faz === 'bitis') { this.hay.visible = false; this.bitT += dt; if (this.bitT > 2.2) this.bitir(); return; }
      if (this.faz !== 'kos') return;
      const disi = Math.abs(v.d) > G.R.edge + 1.2, t0 = this.t; this.yd = disi ? this.yd + dt : 0; const ceza = this.yd > 1.5; this.t += dt * (ceza ? 2 : 1); this.ceza = ceza; this.hiz = Math.max(this.hiz, v.kmh);
      const yon = (Math.cos(v.psi) * v.pt.tx + Math.sin(v.psi) * v.pt.tz) * DIR; this.ters = yon < -.3 && v.kmh > 10 ? this.ters + dt : 0; if (this.ters > 1.5) { this.ters = -3; this.toast('Ters yöndesin, Üçkuyular arkanda'); }
      this.takil = v.kmh < 4 && v.in.thr > .5 ? this.takil + dt : 0; if (this.takil > 2) { this.takil = -4; this.toast(G.telefon ? 'Takıldın mı? Yola dön düğmesine bas' : 'Takıldın mı? R ile yola dön', 2.5); }
      // carpma: puan gider, seri biter
      this.carpT -= dt; if (v.hit > 1 && this.carpT <= 0) { this.carpT = 1; this.carpma++; this.puan = Math.max(0, this.puan - 250); this.seri = 0; this.bekle.length = 0; this.yaz('Çarpma −250', false); } else if (v.hit > 1) { this.carpT = 1; this.bekle.length = 0; } // suren temas ayni carpmadir
      // yakin gecis: ileri giderken yanindan gectigimiz araca yan bosluk
      const ileri = (v.s - this.en) * DIR > -4;
      for (const c of G.traffic.cars) {
        if (!c.active || c.hide || c.free) { c.rs = undefined; continue; } const r = (c.s - v.s) * DIR, o = c.rs; c.rs = r; if (o === undefined || o <= 0 || r > 0 || o - r > 9 || v.kmh < 50 || disi || !ileri) continue;
        const b = Math.abs(P.lane(c.lane, c.dir) + c.off - v.d) - G.traffic.types[c.t].half[1] - G.HALF[1]; if (b < 1.1) this.bekle.push({ t: .35, b, k: c.dir !== DIR });
      }
      for (const e of this.bekle) if ((e.t -= dt) <= 0) { this.seri++; this.seriT = 6; this.gecis++; this.enSeri = Math.max(this.enSeri, this.seri); const x = Math.min(5, this.seri), n = (e.b < .35 ? 150 : e.b < .7 ? 100 : 50) * (e.k ? 2 : 1) * x; this.puan += n; this.yaz((e.k ? 'Karşıdan gelene ' : '') + (e.b < .35 ? (e.k ? 'kıl payı' : 'Kıl payı') : e.k ? 'yakın geçiş' : 'Yakın geçiş') + ' +' + sayi(n), true); }
      this.bekle = this.bekle.filter(e => e.t > 0); if (this.seri && (this.seriT -= dt) <= 0) this.seri = 0;
      this.kayit(); this.hayalet();
      // ara sureler ve bitis; cizgi iki kare arasinda gecilir, an oranlanir
      const gec = s => { const d = this.os - v.s; return t0 + (this.t - t0) * (d > 1e-6 ? clamp((this.os - s) / d, 0, 1) : 1); };
      while (this.ara.length < ARA.length && v.s <= ARA[this.ara.length].s) { const i = this.ara.length, z = gec(ARA[i].s), e = $('rFark'), r = this.ref.ara && this.ref.ara[i]; this.ara.push(+z.toFixed(3)); e.textContent = ARA[i].ad + ' ' + (r ? fark(z - r) : sure(z)); e.className = r ? (z < r ? 'iyi' : 'kotu') : ''; }
      if (v.s <= BIT) { this.t = gec(BIT); this.faz = 'bitis'; $('sayac').textContent = 'BİTİŞ'; $('sayac').classList.remove('on'); void $('sayac').offsetWidth; $('sayac').classList.add('on'); this.au.bip(1040, .7); this.kaydet(); }
      this.os = v.s; if ((v.s - this.en) * DIR > 0) this.en = v.s;
    }
    // eski rekorda iz yoksa kaydi olan en iyi tur hayalet olur
    kaydet() {
      const id = this.v.S.id, r = rek[id] || {}; this.yeniT = !(r.t > 0) || this.t < r.t; this.yeniP = this.puan > (r.p || 0); if (this.yeniT) { r.t = +this.t.toFixed(3); r.ara = this.ara; } if (this.yeniT || !r.iz || this.t < r.izT) { r.iz = this.iz; r.izT = +this.t.toFixed(3); } if (this.yeniP) r.p = this.puan; rek[id] = r; sakla();
    }
    ciz(hemen) {
      if (!this.on || this.faz === 'sonuc') return; $('rSure').textContent = sure(this.t); $('rSure').classList.toggle('ceza', !!this.ceza && this.faz === 'kos'); $('rPuan').textContent = sayi(this.puan) + ' puan'; const x = Math.min(5, this.seri); $('rSeri').textContent = x > 1 ? '×' + x : ''; const k = Math.max(0, this.v.s - BIT) / 1000;
      $('rYol').textContent = this.ceza && this.faz === 'kos' ? 'Yol dışı, süre iki kat akıyor' : k.toFixed(1).replace('.', ',') + ' km kaldı'; $('rRek').textContent = this.ref.t ? 'Rekor ' + sure(this.ref.t) : 'İlk yarış, rekor yok';
      const f = this.hs === null || this.faz !== 'kos' ? null : Math.round((this.v.s - this.hs) * DIR), e = $('rHay'); e.textContent = f === null ? '' : f === 0 ? 'Hayaletle yan yana' : 'Hayalet ' + Math.abs(f) + ' m ' + (f > 0 ? 'arkanda' : 'önünde'); e.className = f > 0 ? 'iyi' : f < 0 ? 'kotu' : '';
    }
    bitir() {
      this.faz = 'sonuc'; this.sonuc = true; const S = this.v.S, r = this.ref; $('sBas').firstChild.data = this.yeniT && r.t ? 'Yeni rekor' : 'Üçkuyular\'a vardın'; $('sAraba').textContent = S.tam + ', ' + S.plaka; $('sSure').textContent = sure(this.t);
      $('sFark').textContent = r.t ? (this.yeniT ? 'Eski rekor ' + sure(r.t) + ', ' + fark(this.t - r.t) : 'Rekorun ' + sure(r.t) + ', ' + fark(this.t - r.t)) : 'Bu arabayla ilk süren, artık rekorun bu';
      const L = [['Puan', sayi(this.puan) + (this.yeniP && r.p ? ' (rekor)' : r.p ? ' (rekor ' + sayi(r.p) + ')' : '')], ['Yakın geçiş', this.gecis], ['En uzun seri', this.enSeri], ['Çarpma', this.carpma], ['En yüksek hız', Math.round(this.hiz) + ' km/h'], ['Ortalama hız', Math.round(KM * 3600 / this.t) + ' km/h']], d = $('sListe'); d.textContent = ''; for (const [a, b] of L) { const x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; d.append(x, y); }
      this.metin = 'İzmir Sahil Yolu, Konak–Üçkuyular\n' + S.tam + ': ' + sure(this.t) + ', ' + sayi(this.puan) + ' puan'; $('sKopya').textContent = 'Sonucu kopyala'; $('sayac').textContent = ''; document.body.classList.add('sonuc'); this.menu(true);
    }
    async kopyala() {
      let ok = false; try { await navigator.clipboard.writeText(this.metin); ok = true; } catch (e) { const a = document.createElement('textarea'); a.value = this.metin; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch (h) { } a.remove(); }
      $('sKopya').textContent = ok ? 'Kopyalandı' : 'Kopyalanamadı';
    }
  };
  G.Yaris.KM = KM;
})();
