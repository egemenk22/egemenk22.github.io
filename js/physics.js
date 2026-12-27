// Arac dinamigi. Araca ozel degerler specs.js icindedir (S).
// Eksenler: ileri = (cos psi, sin psi), sag = (-sin psi, cos psi) (x dogu, z guney). r>0 saga donus.
(function () {
  const G = window.G, { clamp, lerp, smooth } = G;
  const g = 9.81, DT = 1 / 480;

  const MODES = G.MODES = [
    { ad: 'Comfort', kf: 34000, kr: 37000, c: 3300, up: .72, dn: .8, shift: .24, thr: 1.35, tc: .09 },
    { ad: 'Sport', kf: 45000, kr: 48000, c: 4100, up: .92, dn: 1.15, shift: .17, thr: 1.0, tc: .12 },
    { ad: 'Sport+', kf: 58000, kr: 62000, c: 4900, up: 1.0, dn: 1.5, shift: .11, thr: .8, tc: .15 }
  ];

  G.Vehicle = class {
    constructor(id = 'zeybek') {
      this.mode = 1; this.esp = 0; this.auto = true; this.assist = true;
      this.in = { thr: 0, brk: 0, steer: 0, hand: 0 }; this.sf = {}; this.acc = 0; this.setCar(id);
    }
    // arac degistir; konum sifirlanir, cagiran yeniden yerlestirir
    setCar(id) {
      const S = this.S = G.CARS[id]; G.HALF = [S.boy / 2, S.hw]; G.CGX = S.cgx; G.CX = S.cx - S.cgx;
      this.w = [[S.a, -S.tf, 1], [S.a, S.tf, 1], [-S.b, -S.tr, 0], [-S.b, S.tr, 0]].map(([x, y, f]) => ({ x, y, front: !!f, om: 0, k: 0, ta: 0, Fz: S.m * g / 4, Fx: 0, Fy: 0, comp: 0, gh: 0, gf: 0, abs: 1, rot: 0, mu: 1, type: 0, slip: 0, vs: 0, steer: 0 }));
      this.acc = 0; this.reset(0, 0, 0);
    }
    reset(x, z, psi, v = 0) {
      Object.assign(this, { x, z, psi, vx: v, vy: 0, r: 0, y: 0, vyh: 0, th: 0, dth: 0, ph: 0, dph: 0, we: this.S.idle / 9.5493, gear: 1, boost: 0, shiftT: 0, next: 0, st: 0, delta: 0, dr: 0, thr: 0, ax: 0, ay: 0, tcf: 1, espOn: 0, absOn: 0, tcOn: 0, s: undefined, hit: 0, popT: 0, holdT: 0, hintGear: 0 });
      for (const w of this.w) { w.om = v / this.S.R; w.k = w.ta = 0; w.gf = 0; w.abs = 1; }
      const p = this.pt = G.path.project(x, z); this.s = p.s; this.d = p.d;
    }
    get kmh() { return Math.hypot(this.vx, this.vy) * 3.6; }
    get rpm() { return this.we * 9.5493; }
    ratio(gr) { const S = this.S; return gr < 0 ? S.rev * S.fin : gr === 0 ? 0 : S.gears[gr - 1] * S.fin; }
    shift(to) { if (this.shiftT > 0 || to === this.gear || to > this.S.gears.length) return false; if (to > 0 && this.gear > 0) { const r = Math.abs(this.vx) / this.S.R * this.ratio(to) * 9.5493; if (r > this.S.red + 50) return false; } this.next = to; this.shiftT = MODES[this.mode].shift * this.S.vites; this.shiftUp = to > this.gear; this.shiftEvt = true; return true; }

    update(dt) {
      this.acc = Math.min(this.acc + dt, .1);
      while (this.acc >= DT) { this.step(DT); this.acc -= DT; }
      const p = G.path.project(this.x, this.z, this.s); this.s = p.s; this.d = p.d; this.pt = p;
    }

    step(dt) {
      const S = this.S, rq = S.red / 6650, M = MODES[this.mode], I = this.in, W = this.w, vx = this.vx, vy = this.vy, av = Math.abs(vx);
      const cp = Math.cos(this.psi), sp = Math.sin(this.psi);

      // ---- gaz/fren anlami ve otomatik vites ----
      let thrIn = I.thr, brk = I.brk;
      if (this.auto) {
        if (this.gear === -1) { const t = thrIn; thrIn = brk; brk = t; if (t > .1 && av < .8) { this.gear = 1; this.shiftT = 0; } }
        else if (brk > .1 && vx < .6 && I.thr < .1) { this.holdT += dt; if (this.holdT > .18) { this.gear = -1; this.shiftT = 0; this.holdT = 0; } } else this.holdT = 0;
      }
      this.thr += clamp(Math.pow(thrIn, M.thr) - this.thr, -7 * dt, 4.5 * dt);
      let thr = this.thr; this.brkLight = brk > .02;

      // ---- direksiyon ----
      const rate = this.analog ? 9 : (Math.abs(I.steer) > .01 && I.steer * this.st >= 0 ? lerp(3.4, 2.1, smooth(15, 50, av)) : 5.2);
      this.st += clamp(I.steer - this.st, -rate * dt, rate * dt);
      const vAng = av > 2 && vx > 0 ? Math.atan2(vy + S.a * this.r, vx) : 0, beta = vx > 3 ? Math.atan2(vy, vx) : 0; this.beta = beta;
      const hs = smooth(4, 15, vx), slide = smooth(.07, .22, Math.abs(beta - S.b * this.r / Math.max(vx, 6) * 1)), kc = this.assist ? lerp(.48, .88, slide) : .3;
      const cmd = lerp(.60 * this.st, this.st * lerp(.150, .088, smooth(18, 62, vx)) * lerp(1, .5, smooth(72, 118, vx)) * (1 + .25 * (1 - smooth(8, 20, vx))) + kc * vAng, hs);
      this.delta += clamp(clamp(cmd, -.62, .62) - this.delta, -5.5 * dt, 5.5 * dt);
      this.dr = S.rs ? this.delta * lerp(-.085, .045, smooth(16, 32, av)) : 0; // arka aks yonlendirme

      // ---- ESP ----
      let espB = [0, 0, 0, 0]; const lim = 1.02 * g * Math.max(1, S.muF / 1.11) * Math.min(1, W[2].mu + .05) / Math.max(av, 4);
      if (this.esp < 2 && vx > 7) {
        const ref = clamp(vx * this.delta / (S.L + .0022 * vx * vx), -lim, lim), tol = (this.esp ? .26 : .10) + .5 / vx, e = this.r - ref;
        const over = (Math.abs(e) - tol) * (e * this.r > 0 ? 1 : 0), bt = this.esp ? .24 : .11, bo = Math.abs(beta) - bt;
        let q = Math.max(over * 7000, bo * 14000);
        if (q > 0) { q = Math.min(q, 2800); const outer = (Math.abs(this.r) > .05 ? this.r : -beta) > 0 ? 0 : 1; espB[outer] += q * S.tb; thr *= clamp(1 - q / 1800, this.esp ? .45 : .1, 1); this.espOn = .25; }
      }
      this.espOn = Math.max(0, this.espOn - dt);

      // ---- motor ----
      const rpm = this.rpm, red = S.red;
      const bt = thr * smooth(1000, 2300, rpm); this.boost += (bt - this.boost) * dt / (bt > this.boost ? S.lag : .12);
      const full = S.tq(rpm), elec = Math.min(S.elec, full * .25) * (1 - this.boost) * thr * smooth(5200, 3500, rpm); // EQ Boost
      let Te = full * thr * (S.tbase + (1 - S.tbase) * this.boost) + elec; Te = Math.min(Te, full);
      if (rpm > red) { this.cut = .035; } if (this.cut > 0) { this.cut -= dt; Te = 0; }
      if (av > S.vmax) Te *= clamp(1 - (av - S.vmax) * 1.2, 0, 1);
      if (this.esp < 2) {
        const k = Math.max(W[0].k, W[1].k, W[2].k, W[3].k) * (this.gear < 0 ? -1 : 1), lim = M.tc * (this.esp ? 1.7 : 1);
        this.tcf = clamp(this.tcf + (k > lim && av > .5 ? -14 * (k - lim) / lim : 5) * dt, S.kal ? .5 : .12, 1); if (this.tcf < .93 && thr > .2) this.tcOn = .2;
      } else this.tcf = 1;
      this.tcOn = Math.max(0, this.tcOn - dt); Te *= this.tcf; if (S.kal && this.esp < 2 && this.gear > 0) Te = Math.min(Te, S.muF * W[2].mu * (S.m * g + S.bas * av * av) * S.R / this.ratio(this.gear)); // kalkis kontrolu: tork tutunmayi asmaz
      Te -= ((28 + rpm * .0095) * (1 - thr) * smooth(500, 1000, rpm) + 6) * (.12 + .88 * S.disp / 3);
      if (rpm < S.idle) Te += (S.idle - rpm) * .9 * Math.max(S.kt, .45);

      // ---- sanziman ----
      let shiftCut = 1; const rT = this.ratio(this.shiftT > 0 ? this.next : this.gear);
      if (this.shiftT > 0) {
        const half = M.shift * S.vites * .45; this.shiftT -= dt; shiftCut = 0;
        const tgt = Math.abs((W[2].om + W[3].om) * .5 * rT); this.we += (tgt - this.we) * Math.min(1, dt / .03); // devir esitleme
        if (this.shiftT < half) this.gear = this.next; if (this.shiftT <= 0) { this.shiftT = 0; }
        Te *= .15;
      }
      const Gr = this.ratio(this.gear), kd = S.awd ? Math.max(W[2].k, W[3].k) : Math.max(W[0].k, W[1].k), slipR = Math.max(0, (W[2].k + W[3].k) * .5), fb = this.esp === 2 ? .10 : this.esp ? .20 : S.fb || .34, fs = !S.awd ? 1 : clamp(fb + slipR * (this.esp === 2 ? .35 : 1.6), fb, this.esp === 2 ? .3 : .5), rs = 1 - fs;
      const win = Gr * (fs * (W[0].om + W[1].om) + rs * (W[2].om + W[3].om)) * .5, rin = win * 9.5493;
      const kal = (S.kal || 0) * Math.max(this.gear === 1 ? .4 : 0, smooth(.6, .95, thr)), lock = smooth(900 + kal, 1700 + kal, rin), launch = clamp((rpm - 850 - kal) / 2300, 0, 1) * (thr > .03 ? 1 : 0) + .035;
      const cap = 980 * S.kt * Math.max(lock, launch) * shiftCut;
      const kC = 70 * S.kt; let Tc = kC * (this.we - win) / (1 + kC * dt * (1 / S.Ie + Gr * Gr / (S.Iw * 4 + 1e-3))); Tc = clamp(Tc, -cap, cap);
      if (this.gear === 0) Tc = 0;
      this.we = Math.max(this.we + (Te - Tc) / S.Ie * dt, 40); this.load = clamp(Te / S.tmax, -.2, 1);
      const Tax = Tc * Gr * S.eff;
      // otomatik vites karari
      if (this.auto && this.gear > 0 && this.shiftT <= 0) {
        this.shT = (this.shT || 0) - dt; const real = Math.max(vx, 0) / S.R * Gr * 9.5493, th = this.thr;
        const up = lerp(this.mode === 2 ? 3300 : this.mode ? 2300 : 1750, S.red - 400, Math.pow(th, 1.25)) * (th > .9 ? 1 : M.up), dn = lerp(1150, 3300 * rq, th * th) * M.dn;
        const airOK = kd < .25;
        if ((real > up || rpm > S.red - 170) && this.gear < S.gears.length && this.shT <= 0 && (airOK || real > up) && !(brk > .1)) { this.shift(this.gear + 1); this.shT = .35; }
        else if (this.gear > 1 && this.shT <= 0) { const rl = Math.max(vx, 0) / S.R * this.ratio(this.gear - 1) * 9.5493; if ((real < dn || (brk > .5 && this.mode && rl < 4300)) && rl < up * .9) { this.shift(this.gear - 1); this.shT = .22; } }
      }

      // ---- tekerlekler ----
      const Tbf = 4100 * S.tb * (S.fren || 1), Tbr = 2050 * S.tb * (S.fren || 1), sq = S.q * S.sert; let Fx = 0, Fy = 0, Mz = 0, sumFz = 0, Mp = 0, Mr = 0; this.absOn = Math.max(0, this.absOn - dt);
      const axf = [0, 0], axy = [0, 0]; // onceki adimin kuvvetleri ile geometrik yuk transferi
      axf[0] = W[0].FX + W[1].FX || 0; axf[1] = W[2].FX + W[3].FX || 0; axy[0] = W[0].FY + W[1].FY || 0; axy[1] = W[2].FY + W[3].FY || 0;
      const geoP = .35 * (axf[0] + axf[1]) * S.h / S.L * .5;
      for (let i = 0; i < 4; i++) {
        const w = W[i], o = W[i ^ 1], dl = w.front ? this.delta * (1 + (this.delta * w.y > 0 ? .06 : -.06)) : this.dr; w.steer = dl;
        // zemin
        {
          const wx = this.x + cp * w.x - sp * w.y, wz = this.z + sp * w.x + cp * w.y;
          const s = this.s + ((wx - this.x) * (this.pt ? this.pt.tx : cp) + (wz - this.z) * (this.pt ? this.pt.tz : sp)), d = this.d + (-(wx - this.x) * (this.pt ? this.pt.tz : sp) + (wz - this.z) * (this.pt ? this.pt.tx : cp));
          G.path.surface(s, d, this.sf); w.mu = this.sf.mu; w.type = this.sf.type;
          const rough = this.sf.type === 2 ? .022 : this.sf.type === 3 ? .006 : .0042;
          w.gh = this.sf.h + rough * (Math.sin(s * 1.9 + d * 1.3) * .4 + Math.sin(s * .73 + d * .9 + 2) * .8 + Math.sin(s * 5.3 - d * 3.1) * .25);
        }
        const gf0 = w.gf; w.gf += (w.gh - w.gf) * Math.min(1, dt / .022);
        // suspansiyon
        const hc = this.y + w.x * this.th - w.y * this.ph, vh = this.vyh + w.x * this.dth - w.y * this.dph;
        w.comp = w.gf - hc; const vc = (w.gf - gf0) / dt - vh, stat = S.m * g * (w.front ? S.b : S.a) / S.L * .5;
        const oc = o.gf - (this.y + o.x * this.th - o.y * this.ph);
        let Fs = stat + ((w.front ? M.kf : M.kr) * w.comp + M.c * (vc > 0 ? .8 : 1.25) * vc + (w.front ? 27000 : 15000) * (w.comp - oc)) * sq;
        if (w.comp > .075) Fs += (w.comp - .075) * 260000 * S.q; // takoz
        Fs = clamp(Fs, 0, stat * 4); sumFz += Fs; Mp += Fs * w.x; Mr -= Fs * w.y;
        const ax = w.front ? 0 : 1, geoR = .25 * axy[ax] * S.h / (2 * Math.abs(w.y)) * (w.y > 0 ? -1 : 1);
        const Fz = Math.max(0, Fs + (w.front ? -geoP : geoP) + geoR); w.Fz = Fz;

        // lastik: gecici kayma + normalize Pacejka, birlesik kayma
        const cx = vx - this.r * w.y, cy = vy + this.r * w.x, cd = Math.cos(dl), sd = Math.sin(dl);
        const vl = cx * cd + cy * sd, vt = -cx * sd + cy * cd, al = Math.abs(vl);
        w.k = clamp((w.k + dt * (w.om * S.R - vl) / .09) / (1 + dt * al / .09), -3, 3);
        w.ta = clamp((w.ta + dt * vt / .32) / (1 + dt * al / .32), -2, 2);
        const mu = w.mu * (w.front ? S.muF : S.muR) * (1 - .055 * (Fz / S.N - 1));
        const soft = w.type === 2 ? 1.8 : 1, sx = w.k / (.085 * soft), sy = w.ta / ((w.front ? .132 : .118) * soft), rho = Math.hypot(sx, sy) + 1e-6;
        const f = mu * Fz * Math.sin(1.5 * Math.atan(1.732 * rho)) / rho;
        const low = smooth(5, .5, al) * Fz / S.N * S.q;
        let fx = f * sx + 3500 * low * (w.om * S.R - vl), fy = -f * sy - 5200 * low * vt; const mx = mu * Fz, l = Math.hypot(fx, fy); if (l > mx) { fx *= mx / l; fy *= mx / l; }
        w.slip = rho; w.Fx = fx; w.Fy = fy; w.vs = Math.hypot(w.om * S.R - vl, vt);

        // tekerlek donusu
        let T = Tax * (w.front ? fs : rs) * .5 + (o.om - w.om) * (w.front ? 30 : S.awd ? 95 : 0) * S.q;
        w.om += (T - fx * S.R) / (S.Iw) * dt;
        let B = (w.front ? Tbf : Tbr) * brk;
        if (brk > 0 && av > 2.2 && !I.hand) { const cap = Math.max(0, S.R * Math.abs(fx) + 11000 * S.tb * (w.k + .10)); if (B > cap) { B = cap; if (brk > .3) this.absOn = .15; } } // ABS
        B += espB[i] + (!w.front ? I.hand * 2700 * S.tb : 0) + .012 * Fz * S.R;
        const db = B * dt / S.Iw; if (Math.abs(w.om) <= db) w.om = 0; else w.om -= Math.sign(w.om) * db;
        w.rot += w.om * dt;

        const X = fx * cd - fy * sd, Y = fx * sd + fy * cd; w.FX = X; w.FY = Y;
        Fx += X; Fy += Y; Mz += w.x * Y - w.y * X;
      }
      // ---- govde ----
      const drag = .5 * 1.22 * S.CdA * vx * av; Fx -= drag; Fy -= 1.4 * vy * Math.abs(vy) + 0; Mz -= 900 * S.q * this.r * smooth(0, 30, av);
      const ax = Fx / S.m, ay = Fy / S.m;
      this.vx += (ax + this.r * vy) * dt; this.vy += (ay - this.r * vx) * dt; this.r += Mz / S.Iz * dt;
      this.ax += (ax - this.ax) * dt / .06; this.ay += (ay - this.ay) * dt / .06;
      const lift = -(S.bas || .06) * vx * vx;
      this.vyh += ((sumFz + lift) / S.m - g) * dt; this.dth += (Mp + .65 * (Fx + drag) * S.h) / S.Iy * dt; this.dph += (Mr - .75 * Fy * S.h) / S.Ix * dt;
      this.dth *= 1 - .8 * dt; this.dph *= 1 - .8 * dt;
      this.y += this.vyh * dt; this.th += this.dth * dt; this.ph += this.dph * dt;
      if (this.y > .6) { this.y = .6; this.vyh = 0; }
      this.psi += this.r * dt; const c2 = Math.cos(this.psi), s2 = Math.sin(this.psi);
      this.x += (c2 * this.vx - s2 * this.vy) * dt; this.z += (s2 * this.vx + c2 * this.vy) * dt;
      if (av < .15 && this.thr < .02 && (brk > .05 || I.hand)) { this.vx *= .9; this.vy *= .9; this.r *= .9; }
    }

    // dunya noktasinda, n normali yonunde carpisma cevabi (e: sekme, invM2: karsi cismin 1/kutle)
    collide(px, pz, nx, nz, pen, e = .15, mu = .35, ovx = 0, ovz = 0, invM2 = 0) {
      const S = this.S, c = Math.cos(this.psi), s = Math.sin(this.psi), rx = px - this.x, rz = pz - this.z;
      const share = invM2 ? .5 : 1; this.x += nx * pen * share; this.z += nz * pen * share;
      let wx = c * this.vx - s * this.vy, wz = s * this.vx + c * this.vy;
      const ux = wx - this.r * rz - ovx, uz = wz + this.r * rx - ovz, vn = ux * nx + uz * nz; if (vn >= 0) return 0;
      const rn = rx * nz - rz * nx, inv = 1 / S.m + invM2, J = -(1 + e) * vn / (inv + rn * rn / S.Iz);
      const tx = -nz, tz = nx, vt = ux * tx + uz * tz, rt = rx * tz - rz * tx, Jt = clamp(-vt / (inv + rt * rt / S.Iz), -mu * J, mu * J);
      const Ix = nx * J + tx * Jt, Iz = nz * J + tz * Jt; wx += Ix / S.m; wz += Iz / S.m; this.r += (rx * Iz - rz * Ix) / S.Iz;
      this.vx = c * wx + s * wz; this.vy = -s * wx + c * wz; this.hit = Math.max(this.hit, -vn); this.dth += clamp(-vn * .02, -.2, 0); return J;
    }
  };

  // sinirlar ve sabit engeller
  // G.HALF: govde yari olculeri, G.CGX: agirlik merkezi dingil ortasindan ne kadar onde, G.CX: govde merkezi agirlik merkezine gore (setCar ayarlar)
  G.corners = v => { const c = Math.cos(v.psi), s = Math.sin(v.psi), o = []; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [0, -1]]) { const x = G.CX + a * G.HALF[0], y = b * G.HALF[1]; o.push([v.x + c * x - s * y, v.z + s * x + c * y]); } return o; };
  G.collideWorld = v => {
    const P = G.path, R = G.R, p = P.project(v.x, v.z, v.s), rx = -p.tz, rz = p.tx, lo = -(P.shore(v.s) - 1.3), hi = R.build - .7;
    for (const [x, z] of G.corners(v)) {
      const ddx = x - p.x, ddz = z - p.z, d = ddx * rx + ddz * rz, s = p.s + ddx * p.tx + ddz * p.tz;
      if (d > hi) v.collide(x, z, -rx, -rz, d - hi); else if (d < lo) v.collide(x, z, rx, rz, lo - d);
      if (s < P.S0) v.collide(x, z, p.tx, p.tz, P.S0 - s); else if (s > P.S1) v.collide(x, z, -p.tx, -p.tz, s - P.S1);
    }
    // direk ve agaclar
    const list = G.obstacles && G.obstacles[Math.floor(v.s / 40)], c = Math.cos(v.psi), s = Math.sin(v.psi);
    for (let q = -1; q <= 1; q++) { const L = G.obstacles && G.obstacles[Math.floor(v.s / 40) + q]; if (!L) continue;
      for (const o of L) {
        const dx = o[0] - v.x, dz = o[1] - v.z; if (dx * dx + dz * dz > 12) continue;
        const lx = dx * c + dz * s - G.CX, ly = -dx * s + dz * c, qx = clamp(lx, -G.HALF[0], G.HALF[0]), qy = clamp(ly, -G.HALF[1], G.HALF[1]); let ex = qx - lx, ey = qy - ly, l = Math.hypot(ex, ey);
        if (l > o[2]) continue; if (l < 1e-4) { ex = lx > 0 ? -1 : 1; ey = 0; l = 1; }
        ex /= l; ey /= l; v.collide(o[0], o[1], ex * c - ey * s, ex * s + ey * c, o[2] - Math.min(l, o[2]) + .002, .1, .3);
      } }
  };
})();
