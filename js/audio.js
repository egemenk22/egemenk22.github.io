// Motor, lastik, ruzgar sesleri: tamami sentezlenir.
// Motor sesi: silindirler gercek atesleme sirasiyla egzoz darbesi uretir; darbeler iki manifolddan (kol) gecip
// egzoz borusunda yankilanir, sonra govde tinisi eklenir. Her devir noktasi icin gazda ve gaz kesik iki dongu cizilir.
(function () {
  const G = window.G, { clamp, lerp, smooth } = G;
  const DEVIR = [700, 1100, 1700, 2500, 3500, 4800, 6400];

  const biquad = (sr, f, Q, dB) => { const A = Math.pow(10, dB / 40), w = 6.2832 * f / sr, al = Math.sin(w) / (2 * Q), c = Math.cos(w), a0 = 1 + al / A; return { b0: (1 + al * A) / a0, b1: -2 * c / a0, b2: (1 - al * A) / a0, a1: -2 * c / a0, a2: (1 - al / A) / a0, x1: 0, x2: 0, y1: 0, y2: 0 }; };

  // bir devirde dongu ciz (Float32Array); sr ornekleme hizi
  G.motorCiz = (M, rpm, yuk, sr, tohum) => {
    const N = M.sira.length, T = 120 / rpm, cyc = Math.max(3, Math.ceil(.5 / T)), n = Math.round(T * cyc * sr), r = G.rng(tohum), x = [new Float32Array(n), new Float32Array(n)], e = new Float32Array(n);
    const sil = {}, rs = G.rng(77); for (const c of M.sira) sil[c] = [1 + (rs() - .5) * 2 * M.fark, (rs() - .5) * .0006 * (M.fark / .1)]; // silindirler arasi guc ve boru boyu farki
    const tau = (T * .022 + .00028) * (yuk ? 1 : 1.35), len = Math.min(n, Math.ceil(tau * 9 * sr)), p = new Float32Array(len); for (let i = 0; i < len; i++) { const q = i / sr / tau; p[i] = q * Math.exp(1 - q) - .16 * (q / 3) * Math.exp(1 - q / 3); }
    const oyn = yuk ? .05 : .16;
    for (let c = 0; c < cyc; c++) for (let k = 0; k < N; k++) { const s = M.sira[k], b = s > M.kol ? 1 : 0, a = sil[s][0] * (b ? 1 - M.ayri : 1) * (1 + (r() - .5) * 2 * oyn), i0 = Math.round(((c + k / N) * T + sil[s][1] + .004 + (r() - .5) * T * (yuk ? .0015 : .004)) * sr), X = x[b]; for (let i = 0; i < len; i++) { const j = (i0 + i) % n; X[j] += p[i] * a; e[j] += Math.max(0, p[i]) * a; } }
    const nz = new Float32Array(n); let l1 = 0, l2 = 0; for (let i = 0; i < n; i++) { const w = r() * 2 - 1; l1 += (w - l1) * .34; l2 += (l1 - l2) * .07; nz[i] = l1 - l2; }
    // boru yankisi + tini; dongu dikissiz olsun diye iki tur, ikincisi yazilir
    const D = M.boru.map(L => Math.round(2 * L / 480 * sr)), dl = D.map(k => new Float32Array(k)), lp = [0, 0], ix = [0, 0], F = M.form.map(f => biquad(sr, f[0], f[1], f[2])), hk = 1 - Math.exp(-6.2832 * 48 / sr), R = yuk ? -.42 : -.55, ng = M.hisir * (yuk ? .85 : .5) * (.55 + rpm / 6500) * 1.5 / Math.sqrt(N / 4), out = new Float32Array(n); let h = 0, em = 0; for (let i = 0; i < n; i++) em += e[i]; em /= n;
    for (let t = 0; t < 2; t++) for (let i = 0; i < n; i++) {
      let y = 0; for (let b = 0; b < 2; b++) { const d = dl[b], z = d[ix[b]]; lp[b] += (z - lp[b]) * .30; const o = x[b][i] + R * lp[b]; d[ix[b]] = o; ix[b] = (ix[b] + 1) % D[b]; y += o; }
      h += (y - h) * hk; y -= h; for (const f of F) { const v = f.b0 * y + f.b1 * f.x1 + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2; f.x2 = f.x1; f.x1 = y; f.y2 = f.y1; f.y1 = v; y = v; }
      if (t) out[i] = y + nz[i] * (e[i] * .8 + em * .2) * ng;
    }
    let s = 0; for (let i = 0; i < n; i++) s += out[i] * out[i]; s = 1 / Math.sqrt(s / n + 1e-12); const dr = (yuk ? M.sert : 1) * .62; let s2 = 0; for (let i = 0; i < n; i++) { const v = Math.tanh(out[i] * s * dr + .10 * dr) - Math.tanh(.10 * dr); out[i] = v; s2 += v * v; } s2 = .24 / Math.sqrt(s2 / n); for (let i = 0; i < n; i++) out[i] *= s2; return out;
  };

  G.Audio = class {
    constructor() { this.on = false; this.vol = .8; this.sets = {}; }
    start() {
      if (this.on) { this.ctx.resume(); return; } const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.on = true; const sr = c.sampleRate;
      this.master = c.createGain(); this.master.gain.value = 0; const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; this.cab = c.createBiquadFilter(); this.cab.type = 'lowpass'; this.cab.frequency.value = 18000; this.master.connect(this.cab); this.cab.connect(comp); comp.connect(c.destination);
      this.eng = c.createGain(); this.eng.gain.value = 1.3; this.engLP = c.createBiquadFilter(); this.engLP.type = 'lowpass'; this.engLP.Q.value = .5; this.engLP.connect(this.eng); this.eng.connect(this.master); this.setCar(this.S);
      // gurultu kaynaklari
      const nb = c.createBuffer(1, sr * 3, sr), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.nb = nb;
      const noise = (type, f, q) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(this.master); s.start(0, Math.random() * 2); return { b, g }; };
      this.wind = noise('bandpass', 500, .5); this.roll = noise('lowpass', 260, .7); this.sq1 = noise('bandpass', 1050, 7); this.sq2 = noise('bandpass', 1650, 9); this.turbo = noise('bandpass', 4000, 3); this.grass = noise('lowpass', 520, .8); this.sea = noise('lowpass', 420, .3);
      const o = c.createOscillator(); o.type = 'sine'; this.whG = c.createGain(); this.whG.gain.value = 0; o.connect(this.whG); this.whG.connect(this.master); o.start(); this.wh = o;
      this.t0 = c.currentTime; this.pt = 0;
    }
    // motor sesi araca gore; dongu tamponlari bir kez uretilir, kaynaklar arac degisince yeniden baslar
    setCar(S) {
      this.S = S; this.M = S.motor; if (!this.on) return; const c = this.ctx, t = c.currentTime;
      const buf = this.sets[S.id] || (this.sets[S.id] = DEVIR.map((r, i) => [true, false].map(y => { const d = G.motorCiz(S.motor, r, y, c.sampleRate, i * 2 + (y ? 1 : 2)), b = c.createBuffer(1, d.length, c.sampleRate); b.copyToChannel(d, 0); return b; })));
      if (this.hi) for (const L of [this.hi, this.lo]) for (const p of L) { p.g.gain.setTargetAtTime(0, t, .03); p.s.stop(t + .25); }
      // butun donguler ayni anda ve ayni oranla baslar: devir noktalari arasinda faz kaymaz
      const play = (b, r) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.playbackRate.value = 900 / r; g.gain.value = 0; s.connect(g); g.connect(this.engLP); s.start(t + .02); return { s, g }; };
      this.hi = buf.map((b, i) => play(b[0], DEVIR[i])); this.lo = buf.map((b, i) => play(b[1], DEVIR[i])); this.pops = 0; this.pb = 0;
    }
    burst(f, g, dur, type = 'lowpass', q = 1, rate = 1) { if (!this.on) return; const c = this.ctx, s = c.createBufferSource(); s.buffer = this.nb; s.playbackRate.value = rate; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const a = c.createGain(); a.gain.setValueAtTime(g, c.currentTime); a.gain.exponentialRampToValueAtTime(.0008, c.currentTime + dur); s.connect(b); b.connect(a); a.connect(this.master); s.start(0, Math.random() * 2, dur + .05); }
    // yaris geri sayimi
    bip(f, d) { if (!this.on) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.16, t); g.gain.setValueAtTime(.16, t + d * .6); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + d + .02); }
    horn(on) { if (!this.on) return; const c = this.ctx; if (on && !this.h) { this.h = [415, 523].map(f => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 2200; const g = c.createGain(); g.gain.value = .11; o.connect(l); l.connect(g); g.connect(this.master); o.start(); return o; }); } else if (!on && this.h) { this.h.forEach(o => o.stop()); this.h = null; } }
    update(v, dt, inside, paused) {
      if (!this.on) return; const c = this.ctx, t = c.currentTime, M = this.M, S = (p, x, k = .03) => p.setTargetAtTime(x, t, k);
      S(this.master.gain, paused ? 0 : this.vol, .08); if (paused) return;
      const rpm = clamp(v.rpm, 600, 7000), ld = clamp(v.load, 0, 1), sp = v.kmh; let i = 0; while (i < DEVIR.length - 2 && rpm > DEVIR[i + 1]) i++;
      const f = clamp((rpm - DEVIR[i]) / (DEVIR[i + 1] - DEVIR[i]), 0, 1), mod = v.mode === 2 ? 1.18 : v.mode ? 1 : .78, amp = (.26 + .74 * smooth(700, 6000, rpm)) * M.ses * mod;
      for (let k = 0; k < DEVIR.length; k++) { const w = k === i ? 1 - f : k === i + 1 ? f : 0; for (const [L, g] of [[this.hi, .16 + .84 * ld], [this.lo, (1 - ld) * .55]]) { S(L[k].g.gain, w * g * amp, .025); L[k].s.playbackRate.setTargetAtTime(rpm / DEVIR[k], t, .012); } }
      S(this.engLP.frequency, clamp((520 + rpm * .32 + ld * (900 + rpm * .95)) * M.tiz * (v.mode === 2 ? 1.15 : 1), 200, 16000)); S(this.cab.frequency, inside ? 1500 : 17000, .1);
      const b = v.boost, bs = b * smooth(1100, 4200, rpm); S(this.turbo.b.frequency, 1500 + bs * 3600); S(this.turbo.g.gain, bs * .030 * M.tur * (inside ? 1.4 : 1)); this.wh.frequency.setTargetAtTime(1800 + bs * 5600, t, .06); S(this.whG.gain, bs * bs * .006 * M.isl);
      if (this.pb > .5 && b < this.pb - .10 && t - this.pt > .8) { this.burst(M.bov > 2 ? 1500 : 2600, .10 * M.bov, M.bov > 2 ? .55 : .28, 'bandpass', .9); this.pt = t; } this.pb = b;
      S(this.wind.g.gain, Math.pow(Math.min(sp, 340) / 285, 2) * (inside ? .16 : .34)); S(this.wind.b.frequency, 350 + sp * 3); S(this.roll.g.gain, smooth(3, 160, sp) * .17); S(this.roll.b.frequency, 150 + sp * 1.6);
      let sk = 0, gr = 0; for (const w of v.w) { const q = smooth(.95, 2.2, w.slip) * clamp(w.vs / 5, 0, 1) * clamp(w.Fz / 6000, 0, 1.2); if (w.type === 2) gr += clamp(Math.abs(v.vx) / 14, 0, 1) * .25; else sk = Math.max(sk, q); }
      S(this.sq1.g.gain, sk * .42, .05); S(this.sq2.g.gain, sk * sk * .26, .05); S(this.sq1.b.frequency, 880 + sk * 260 + sp * .9, .08); S(this.grass.g.gain, gr * .5, .05); S(this.sea.g.gain, .030 + .018 * Math.sin(t * .55), .3);
      // cift kavramali kutunun vites gecis sesi ve gaz kesince egzoz patlamalari (yalnizca yapan araclarda)
      if (v.shiftEvt) { v.shiftEvt = false; if (v.shiftUp && v.thr > .6 && v.mode) this.burst(M.sira.length > 8 ? 120 : 170, (this.S.pops ? .5 : .14) * M.ses * mod, .13); }
      if (this.S.pops && v.mode === 2 && v.thr < .08 && this.pthr > .4 && rpm > 3000) this.pops = Math.round((3 + Math.random() * 5) * this.S.pops); this.pthr = Math.max(v.thr, (this.pthr || 0) - dt * 3); if (this.pops > 0 && Math.random() < dt * 16) { this.pops--; const q = M.sira.length > 8 ? .55 : 1; this.burst((420 + Math.random() * 500) * q, .28 + Math.random() * .25, .07 / q); }
      if (v.hit > .6) { const h = clamp(v.hit / 9, .08, 1); this.burst(180, h * 1.3, .28); this.burst(2400, h * .5, .20, 'bandpass', .8); } v.hit = 0;
      const kb = v.w.some(w => w.type === 1) && sp > 8; if (kb && t - (this.kt || 0) > .11) { this.kt = t; this.burst(110, clamp(sp / 70, .15, .8), .12); }
    }
  };
})();
