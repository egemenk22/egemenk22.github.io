// Dokunmatik kontroller: yalnizca telefon ve tablette gorunur. Sol yari direksiyon, sag alt pedallar, ust orta dugmeler.
(function () {
  const G = window.G, { clamp } = G;
  const ua = navigator.userAgent, parmak = navigator.maxTouchPoints || 0;
  // ana isaretcisi parmak olan aygitlar; iPad kendini Mac olarak tanitir. Dokunmatik ekranli dizustu bilgisayar bunlara girmez
  G.telefon = parmak > 0 && (/Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && parmak > 1) || (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches));

  // act: { KeyC, KeyR, Escape }
  G.Dokunmatik = class {
    constructor(act) {
      this.st = null; this.th = this.br = this.hb = 0; document.body.classList.add('dokun');
      const el = (cls, txt, ust) => { const e = document.createElement('div'); e.className = cls; if (txt) e.textContent = txt; ust.append(e); return e; }, b = document.body;
      // direksiyon: parmagin degdigi yer orta kabul edilir, saga sola kaydirilir
      const D = el('dk hud', '', b); D.id = 'dDir'; const H = el('halka', '', D), T = el('topuz', '', H); let kim = null, x0 = 0; const R = () => clamp(innerWidth * .105, 56, 110);
      const ciz = () => { T.style.transform = 'translate(-50%,-50%) translateX(' + (this.st || 0) * 58 + '%)'; H.classList.toggle('on', kim !== null); };
      const don = e => { const r = R(); let d = e.clientX - x0; if (Math.abs(d) > r) { x0 = e.clientX - Math.sign(d) * r; d = Math.sign(d) * r; } const x = d / r, a = Math.max(0, Math.abs(x) - .05) / .95; this.st = Math.sign(x) * Math.pow(a, 1.45); ciz(); };
      const tut = (e, k) => { try { k.setPointerCapture(e.pointerId); } catch (h) { } e.preventDefault(); };
      D.addEventListener('pointerdown', e => { if (kim !== null) return; kim = e.pointerId; x0 = e.clientX; tut(e, D); don(e); }); D.addEventListener('pointermove', e => { if (e.pointerId === kim) don(e); });
      const birak = e => { if (e.pointerId === kim) { kim = null; this.st = null; ciz(); } }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) D.addEventListener(t, birak);
      // pedallar: parmak kaldirilmadan birinden otekine kayabilir
      const S = el('dk hud', '', b); S.id = 'dPed'; const P = { hb: el('pedal el', 'EL', S), br: el('pedal fren', 'FREN', S), th: el('pedal gaz', 'GAZ', S) }, bas = new Map();
      const topla = () => { for (const k in P) { const v = [...bas.values()].includes(k); this[k] = v ? 1 : 0; P[k].classList.toggle('on', v); } };
      const hangi = e => { let en = 1e9, r = null; for (const k in P) { const q = P[k].getBoundingClientRect(), d = Math.hypot(Math.max(q.left - e.clientX, 0, e.clientX - q.right), Math.max(q.top - e.clientY, 0, e.clientY - q.bottom)); if (d < en) { en = d; r = k; } } return en < 46 ? r : null; };
      S.addEventListener('pointerdown', e => { tut(e, S); bas.set(e.pointerId, hangi(e)); topla(); }); S.addEventListener('pointermove', e => { if (bas.has(e.pointerId)) { bas.set(e.pointerId, hangi(e)); topla(); } });
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) S.addEventListener(t, e => { bas.delete(e.pointerId); topla(); });
      // ust dugmeler
      const U = el('dk hud', '', b); U.id = 'dUst'; for (const [ad, k] of [['Menü', 'Escape'], ['Kamera', 'KeyC'], ['Yola dön', 'KeyR']]) { const d = document.createElement('button'); d.type = 'button'; d.textContent = ad; d.onclick = () => { act[k](); d.blur(); }; U.append(d); }
      this.sifirla = () => { kim = null; this.st = null; bas.clear(); topla(); ciz(); };
      const C = el('', '', b); C.id = 'cevir'; el('', 'Telefonunu yan çevir', C); el('kucuk', 'Dönmüyorsa telefonun ekran döndürme kilidini kapat.', C); const t = document.createElement('button'); t.type = 'button'; t.textContent = 'Tam ekran yap'; t.onclick = () => this.tam(); C.append(t); if (!document.documentElement.requestFullscreen) t.hidden = true;
      for (const e of [D, S, U, C]) e.addEventListener('contextmenu', h => h.preventDefault());
      ciz();
    }
    // tam ekran ve yatay kilit; desteklemeyen telefonlarda (iPhone) sessizce gecilir
    async tam() { try { if (matchMedia('(display-mode: fullscreen)').matches) return; if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch (e) { } }
  };
})();
