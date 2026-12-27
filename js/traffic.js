// Trafik: binek araclar, taksiler, dolmus, otobus ve Konak tramvayi
(function () {
  const G = window.G, T = THREE, { clamp, lerp, smooth, GB, Shell } = G, P = G.path;

  const SEDAN = {
    wb: 1.32, wheels: [1.32, -1.32], wr0: .315, inset: .018, flare: .012, xr: -2.02, xf: 1.88,
    w: [[-2.02, .84], [-1.6, .885], [0, .89], [1.4, .885], [1.88, .84]], yb: [[-2.02, .27], [-1.3, .21], [1.3, .20], [1.88, .22]],
    yBelt: [[-2.02, .95], [-1.3, .945], [0, .915], [1, .89], [1.5, .83], [1.88, .755]], wB: [[-2.02, .74], [-1.3, .785], [0, .785], [1.3, .775], [1.88, .72]],
    yTop: [[-2.02, 1.055], [-1.6, 1.065], [-1.3, .98], [.7, .92], [.95, .975], [1.3, .94], [1.6, .885], [1.88, .815]],
    yG: [[-1.72, 1.05], [-1.3, 1.27], [-.85, 1.42], [-.3, 1.485], [.1, 1.475], [.4, 1.40], [.75, 1.18], [1.08, .965]], wr: [[-1.72, .50], [-.6, .545], [.2, .55], [1.08, .62]], gB: [[-1.72, .62], [-1, .73], [.4, .74], [1.08, .69]],
    Bf: .37, nf: 2.7, mf: .55, offF: [[.22, -.08], [.34, 0], [.55, -.01], [.68, -.06], [.75, -.16], [.80, -.30], [.815, -.37]], Br: .19, nr: 3.6, mr: .5, offR: [[.27, -.08], [.40, 0], [.62, -.005], [.85, -.05], [1.0, -.07], [1.04, -.09], [1.055, -.19]]
  };
  const SUV = Object.assign({}, SEDAN, {
    wr0: .345, yb: [[-2.02, .33], [-1.3, .26], [1.3, .25], [1.88, .28]], yBelt: [[-2.02, 1.07], [0, 1.03], [1, 1.0], [1.5, .945], [1.88, .86]],
    yTop: [[-2.02, 1.12], [-1.6, 1.08], [.6, 1.0], [.95, 1.075], [1.3, 1.045], [1.6, .99], [1.88, .915]], yG: [[-2.12, 1.10], [-1.98, 1.32], [-1.75, 1.52], [-1.3, 1.625], [-.4, 1.66], [.05, 1.64], [.4, 1.54], [.75, 1.30], [1.05, 1.07]], wr: [[-2.12, .56], [-1, .58], [.2, .57], [1.05, .63]], gB: [[-2.12, .70], [-1, .75], [.4, .75], [1.05, .70]],
    offF: [[.28, -.08], [.40, 0], [.65, -.01], [.78, -.05], [.86, -.14], [.90, -.28], [.915, -.37]], offR: [[.33, -.08], [.46, 0], [.72, -.005], [.95, -.04], [1.08, -.07], [1.11, -.10], [1.12, -.19]]
  });

  function masks(d, suv) {
    const { poly } = G, y = suv ? .115 : 0;
    const side = G.maskTex(true, c => {
      const dlo = suv ? [[.74, 1.08], [-1.60, 1.12], [-1.86, 1.20], [-1.70, 1.44], [-1.3, 1.535], [-.3, 1.565, .05, 1.55], [.38, 1.46, .74, 1.09]] : [[.74, .965], [-1.12, .985], [-1.42, 1.06], [-1.22, 1.19], [-.85, 1.335], [-.35, 1.405, .05, 1.39], [.36, 1.32, .74, .975]];
      c.strokeStyle = '#00ff70'; c.lineWidth = .03; poly(c, dlo); c.stroke(); c.fillStyle = '#ff00ff'; c.fill(); c.fillStyle = '#00ff70'; c.fillRect(-.30, .92 + y, .06, .62); c.fillRect(-1.06, .92 + y, .05, .62);
      c.strokeStyle = '#000020'; c.lineWidth = .008; for (const x of [.80, -.27]) { poly(c, [[x, .95 + y], [x + .02, .30]], false); c.stroke(); } poly(c, [[-1.05, .95 + y], [-1.0, .70], [-.88, .55], [-.86, .30]], false); c.stroke(); c.fillStyle = '#00ffff'; c.fillRect(-1, .1, 2, suv ? .24 : .13); c.fillStyle = '#000030'; for (const x of [-.12, -.92]) c.fillRect(x - .09, .815 + y, .18, .022);
    }, 1024);
    const top = G.maskTex(false, c => {
      const a = suv ? [[1.08, 0], [1.04, .66], [.34, .52], [.32, 0]] : [[1.12, 0], [1.06, .62], [.33, .50], [.31, 0]]; c.fillStyle = '#ff00ff'; poly(c, a); c.fill(); if (suv) { poly(c, [[-1.74, 0], [-1.76, .52], [-2.09, .56], [-2.10, 0]]); } else poly(c, [[-.90, 0], [-.93, .47], [-1.66, .50], [-1.68, 0]]); c.fill(); c.strokeStyle = '#000020'; c.lineWidth = .008; poly(c, [[1.1, .70], [1.88, .62]], false); c.stroke();
    }, 1024); return [side, top];
  }
  const merge = (a, b) => { const g = new T.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['aT', 1]]) { const A = a.attributes[k].array, B = b.attributes[k].array, C = new Float32Array(A.length + B.length); C.set(A); C.set(B, A.length); g.setAttribute(k, new T.BufferAttribute(C, n)); } const o = a.attributes.position.count; g.setIndex([...a.index.array, ...Array.from(b.index.array, i => i + o)]); return g; };
  const Z = [0, 0, 0, 0, 0, 0, 0, 0], gl = k => [k, 0, k, 0, k, 0, k, 0], dk = [.012, .012, .013], tire = [.012, .012, .012], rim = [.33, .34, .35];
  function wheels(b, xs, z, r, w) { for (const x of xs) for (const s of [1, -1]) { const N = 18, f = (a, q, o) => [x + Math.cos(a) * q, r + Math.sin(a) * q, z * s + o * s]; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, c = (i + 1) / N * 6.2832; b.quad(f(a, r, 0), f(c, r, 0), f(c, r, -w), f(a, r, -w), tire, Z); b.quad(f(a, r, 0), f(c, r, 0), f(c, r * .66, .005), f(a, r * .66, .005), tire, Z); const sp = i % 3 ? rim : [.05, .05, .055]; b.quad(f(a, r * .66, .004), f(c, r * .66, .004), f(c, .03, -.02), f(a, .03, -.02), sp, Z); } } }

  function details(sh, d, suv, taxi) {
    const b = new GB(), y = suv ? .10 : 0, r = d.wr0; wheels(b, d.wheels, .875, r, .2);
    b.box(0, .17, 0, 3.7, .12, 1.3, null, dk, null, false); for (const wx of d.wheels) b.box(wx, .2, 0, .8, .5, 1.02, null, dk, null, false);
    for (const wx of d.wheels) for (const s of [1, -1]) for (let i = 0; i < 12; i++) { const a = -.3 + i / 12 * 3.74, c = -.3 + (i + 1) / 12 * 3.74, q = r + .035, f = (t, z) => [wx + Math.cos(t) * q, r + Math.sin(t) * q, z * s]; b.quad(f(a, .5), f(c, .5), f(c, .865), f(a, .865), dk, Z); }
    const F = (z, h, o = .012) => [sh.frontX(z, h) + o, h, z], Rr = (z, h, o = .012) => [sh.rearX(z, h) - o, h, z];
    const patch = (fn, z0, z1, y0, y1, col, g, n = 5) => { for (let i = 0; i < n; i++) { const a = lerp(z0, z1, i / n), c = lerp(z0, z1, (i + 1) / n); b.quad(fn(a, y0), fn(c, y0), fn(c, y1), fn(a, y1), col, g ? gl(g) : Z); } };
    for (const s of [1, -1]) { patch(F, .50 * s, .80 * s, .60 + y, .70 + y, [.75, .78, .82], .35); patch(Rr, .48 * s, .82 * s, .78 + y, .92 + y, [.45, .015, .012], .55); patch(F, .52 * s, .76 * s, .30 + y, .40 + y, dk); }
    patch(F, -.44, .44, .57 + y, .68 + y, dk, 0, 8); patch(F, -.50, .50, .28 + y, .42 + y, dk, 0, 8); patch(Rr, -.62, .62, .30 + y, .42 + y, dk, 0, 8); const wt = [.68, .68, .66]; patch((z, h) => F(z, h, .02), -.25, .25, .46 + y, .56 + y, wt, 0, 2); patch((z, h) => Rr(z, h, .02), -.25, .25, .62 + y, .72 + y, wt, 0, 2);
    for (const s of [1, -1]) b.box(.62, .96 + y, .93 * s, .12, .13, .19, null, dk, null, false);
    if (taxi) { b.box(0, 1.48, 0, .16, .13, .42, null, [.95, .70, .05], null, false); for (let i = b.u.length - 48; i < b.u.length; i += 2) b.u[i] = .25; }
    return b.build();
  }
  // otobus / dolmus / tramvay: yuvarlatilmis kutu
  function boxy(o) {
    const b = new GB(), { L, W, H, y0 } = o, h = L / 2, w = W / 2, c = .16; const sec = [[-w + .05, y0], [-w, y0 + .25], [-w, H - c * 1.6], [-w + c, H - .02], [0, H + .03], [w - c, H - .02], [w, H - c * 1.6], [w, y0 + .25], [w - .05, y0]];
    for (let i = 0; i < sec.length - 1; i++) { const p = sec[i], q = sec[i + 1], col = i > 1 && i < 6 ? o.top || o.col : (p[1] < y0 + .1 || q[1] < y0 + .1) ? o.low || o.col : o.col; b.quad([h, p[1], p[0]], [-h, p[1], p[0]], [-h, q[1], q[0]], [h, q[1], q[0]], col, Z); }
    for (const e of [1, -1]) for (let i = 0; i < 4; i++) { const p = sec[i], q = sec[i + 1], x = h * e; b.quad([x, p[1], p[0]], [x, q[1], q[0]], [x, q[1], -q[0]], [x, p[1], -p[0]], o.col, Z); }
    const gls = [.02, .026, .032]; for (const s of [1, -1]) { const n = o.nw, a = -h + .35, e = h - .35; for (let i = 0; i < n; i++) { const x0 = lerp(a, e, i / n) + .05, x1 = lerp(a, e, (i + 1) / n) - .05; b.quad([x0, o.wy0, (w + .006) * s], [x1, o.wy0, (w + .006) * s], [x1, o.wy1, (w + .006) * s], [x0, o.wy1, (w + .006) * s], [.09, .085, .07], gl(o.lit ? 1.1 : 0)); } if (o.stripe) b.quad([-h, y0 + .45, (w + .004) * s], [h, y0 + .45, (w + .004) * s], [h, y0 + .8, (w + .004) * s], [-h, y0 + .8, (w + .004) * s], o.stripe, Z); }
    if (o.front) for (const e of [1, -1]) { const x = (h + .008) * e; b.quad([x, o.wy0 - .15, -w + .14], [x, o.wy0 - .15, w - .14], [x, H - .42, w - .2], [x, H - .42, -w + .2], gls, Z); for (const s of [1, -1]) b.quad([x, y0 + .35, s * (w - .15)], [x, y0 + .35, s * (w - .5)], [x, y0 + .55, s * (w - .5)], [x, y0 + .55, s * (w - .15)], e > 0 ? [.8, .82, .85] : [.45, .015, .012], gl(.5)); if (o.led) b.quad([x, H - .38, -w + .35], [x, H - .38, w - .35], [x, H - .12, w - .35], [x, H - .12, -w + .35], [.95, .45, .05], gl(.12)); }
    if (o.wheels) wheels(b, o.wheels, w - .02, o.wr, .28); else b.box(0, .12, 0, L * .7, .3, W * .8, null, dk, null, false); return b.build();
  }

  const COL = [[.60, .60, .58], [.60, .60, .58], [.62, .61, .59], [.30, .31, .32], [.30, .31, .32], [.09, .095, .10], [.012, .013, .015], [.33, .02, .02], [.03, .07, .20], [.16, .15, .13], [.05, .10, .09]];

  G.buildTraffic = scene => {
    const TR = G.traffic = { cars: [], types: [], r: G.rng(2024) }; const col0 = new T.Color();
    const shellType = (def, suv, taxi, max) => {
      const sh = new Shell(def, 2), [ms, mt] = masks(def, suv), arch = def.wr0 + .03; const mat = G.paintMat(new T.MeshStandardMaterial({ color: 0xffffff, metalness: .25, roughness: .28 }), ms, mt, [def.wheels[0], def.wheels[1], arch, def.wr0], 'trafik');
      const a = new T.InstancedMesh(merge(sh.build(34, 10), sh.buildGreen(20)), mat, max), b = new T.InstancedMesh(details(sh, def, suv, taxi), G.mats.misc, max); return { ms: [a, b], paint: a, half: [2.24, .90], max, m: 1450 };
    };
    TR.types.push(shellType(SEDAN, false, false, 14), shellType(SUV, true, false, 10), shellType(SEDAN, false, true, 5));
    const bx = (o, max, half, m) => { const a = new T.InstancedMesh(boxy(o), G.mats.misc, max); return { ms: [a], half, max, m }; };
    TR.types.push(bx({ L: 5.9, W: 2.0, H: 2.55, y0: .32, col: [.60, .60, .57], stripe: [.03, .12, .35], nw: 5, wy0: 1.35, wy1: 2.05, front: true, wheels: [1.85, -1.75], wr: .35 }, 3, [2.95, 1.0], 2800));
    TR.types.push(bx({ L: 12, W: 2.55, H: 3.1, y0: .32, col: [.05, .27, .36], top: [.55, .56, .55], low: [.03, .16, .22], nw: 8, wy0: 1.25, wy1: 2.45, front: true, led: true, lit: true, wheels: [3.4, -2.6], wr: .48 }, 3, [6, 1.28], 11000));
    const tram = bx({ L: 6.3, W: 2.65, H: 3.5, y0: .3, col: [.60, .61, .60], top: [.35, .37, .38], low: [.02, .22, .30], stripe: [.02, .30, .38], nw: 4, wy0: 1.3, wy1: 2.65, front: true, led: false, lit: true }, 10, [3.2, 1.33], 40000); TR.tram = tram;
    TR.ao = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, blending: T.MultiplyBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 40); TR.ao.frustumCulled = false; TR.ao.renderOrder = 2; scene.add(TR.ao);
    for (const t of [...TR.types, tram]) for (const m of t.ms) { m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(m); }
    TR.types.forEach((t, k) => { for (let i = 0; i < t.max; i++) { const c = { t: k, i, s: 0, lane: 0, dir: 1, v: 0, vt: 15, off: 0, x: 0, z: 0, psi: 0, free: 0, sx: 0, sz: 0, w: 0, active: false }; TR.cars.push(c); if (t.paint) { const q = COL[TR.r() * COL.length | 0]; c.col = new T.Color(...(k === 2 ? [.80, .47, .015] : q)); t.paint.setColorAt(i, c.col); } } });
    TR.trams = [{ s: P.sUckuyular + 500, dir: 1, v: 9, stop: 0 }, { s: P.sKonak - 900, dir: -1, v: 9, stop: 0 }, { s: P.sKonak - 3600, dir: 1, v: 9, stop: 0 }]; tram.n = 3; tram.boxes = [];
  };

  G.resetTraffic = (v, dens) => { const TR = G.traffic, n = TR.cars.length; TR.cars.forEach((c, i) => { c.active = TR.r() < dens; c.free = 0; spawn(c, v, true); }); };
  function spawn(c, v, any) {
    const TR = G.traffic, r = TR.r; c.dir = r() < .5 ? 1 : -1; c.lane = c.t === 4 ? 2 : c.t === 3 ? 1 + (r() < .7 ? 1 : 0) : r() * 3 | 0; c.vt = (c.t > 2 ? 11.5 : [19.5, 16.5, 13.5][c.lane]) * (.88 + r() * .26); c.free = 0; c.off = 0;
    for (let k = 0; k < 14; k++) { let o = any ? (r() * 2 - 1) * 620 : (r() < .72 ? Math.sign(v.vx * (Math.cos(v.psi) * (v.pt ? v.pt.tx : 1) + Math.sin(v.psi) * (v.pt ? v.pt.tz : 0)) || 1) : (r() < .5 ? 1 : -1)) * (430 + r() * 230); c.s = v.s + o; if (Math.abs(o) < 45 || c.s < P.S0 + 90 || c.s > P.S1 - 90) continue; if (!TR.cars.some(q => q !== c && q.active && q.dir === c.dir && q.lane === c.lane && Math.abs(q.s - c.s) < 20)) { c.v = c.vt; c.hide = false; place(c); return; } } c.hide = true; c.s = -9999;
  }
  const o = {};
  function place(c) { P.at(c.s, o); const d = P.lane(c.lane, c.dir) + c.off; c.x = o.x - o.tz * d; c.z = o.z + o.tx * d; c.psi = Math.atan2(o.tz, o.tx) + (c.dir < 0 ? Math.PI : 0) - Math.atan2(c.offv || 0, Math.max(c.v, 4)) * -c.dir * -1; }

  // iki yonlu kutu arasinda ayirici eksen testi
  function sat(A, B) {
    let best = 1e9, n = null; const dx = A.x - B.x, dz = A.z - B.z; const ax = [[Math.cos(A.p), Math.sin(A.p)], [-Math.sin(A.p), Math.cos(A.p)]], bx = [[Math.cos(B.p), Math.sin(B.p)], [-Math.sin(B.p), Math.cos(B.p)]];
    for (const e of [...ax, ...bx]) { const pr = (X, h) => Math.abs(X[0][0] * e[0] + X[0][1] * e[1]) * h[0] + Math.abs(X[1][0] * e[0] + X[1][1] * e[1]) * h[1]; const d = dx * e[0] + dz * e[1], pen = pr(ax, A.h) + pr(bx, B.h) - Math.abs(d); if (pen <= 0) return null; if (pen < best) { best = pen; n = d > 0 ? e : [-e[0], -e[1]]; } }
    let px = 0, pz = 0, k = 0; const add = (X, xa, Y, ya) => { for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = X.x + xa[0][0] * i * X.h[0] + xa[1][0] * j * X.h[1], z = X.z + xa[0][1] * i * X.h[0] + xa[1][1] * j * X.h[1], ux = x - Y.x, uz = z - Y.z; if (Math.abs(ux * ya[0][0] + uz * ya[0][1]) <= Y.h[0] + .02 && Math.abs(ux * ya[1][0] + uz * ya[1][1]) <= Y.h[1] + .02) { px += x; pz += z; k++; } } }; add(A, ax, B, bx); add(B, bx, A, ax);
    if (!k) { px = (A.x + B.x) / 2; pz = (A.z + B.z) / 2; k = 1; } return { pen: best, nx: n[0], nz: n[1], x: px / k, z: pz / k };
  }

  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), up = new T.Vector3(0, 1, 0), v3 = new T.Vector3(), sc = new T.Vector3(1, 1, 1);
  G.updateTraffic = (v, dt) => {
    const TR = G.traffic, cars = TR.cars, pdir = Math.cos(v.psi) * (v.pt ? v.pt.tx : 1) + Math.sin(v.psi) * (v.pt ? v.pt.tz : 0), pv = v.vx * pdir; let ao = 0; const PB = { x: v.x + Math.cos(v.psi) * G.CX, z: v.z + Math.sin(v.psi) * G.CX, p: v.psi, h: G.HALF }; TR.near = 1e9; const cam = G.cam.position, fx = -G.cam.matrixWorld.elements[8], fz = -G.cam.matrixWorld.elements[10]; for (const t of TR.types) t.n = 0;
    for (const c of cars) {
      const ty = TR.types[c.t]; if (!c.active) continue;
      if (c.hide || Math.abs(c.s - v.s) > 700 || (c.free && c.free > 9 && Math.abs(c.s - v.s) > 90)) { spawn(c, v, false); }
      if (c.hide) continue;
      if (c.free) { // carpisma sonrasi serbest kayma
        c.free += dt; const sp = Math.hypot(c.sx, c.sz), f = Math.max(0, sp - 6.5 * dt) / (sp || 1); c.sx *= f; c.sz *= f; c.w *= Math.max(0, 1 - 2.2 * dt); c.x += c.sx * dt; c.z += c.sz * dt; c.psi += c.w * dt; const p = P.project(c.x, c.z, c.s); c.s = p.s; const hi = 17.2, lo = -(P.shore(p.s) - 2); if (p.d > hi || p.d < lo) { const e = p.d > hi ? hi - p.d : lo - p.d; c.x += -p.tz * e; c.z += p.tx * e; const vn = -c.sx * p.tz + c.sz * p.tx; c.sx += p.tz * vn; c.sz -= p.tx * vn; }
      } else {
        // IDM takip + serit degistirme
        let gap = 1e9, lv = 0; const see = (s, vs, lane, hl) => { const g = (s - c.s) * c.dir - hl - ty.half[0]; if (g > -3 && g < gap) { gap = g; lv = vs; } return g; };
        for (const q of cars) if (q !== c && q.active && !q.hide && q.dir === c.dir && (q.lane === c.lane || q.free) && Math.abs(q.s - c.s) < 90) { if (q.free) { const dq = P.project(q.x, q.z, q.s).d; if (Math.abs(dq - P.lane(c.lane, c.dir)) > 2.2) continue; see(q.s, 0, 0, 2.4); } else see(q.s, q.v, 0, TR.types[q.t].half[0]); }
        const inLane = Math.abs(v.d - P.lane(c.lane, c.dir)) < 1.95; if (inLane) see(v.s, pv * c.dir, 0, 2.6);
        const g = Math.max(gap, .5), ds = 2.5 + c.v * 1.15 + c.v * (c.v - lv) / (2 * 2.2), a = 1.7 * (1 - Math.pow(c.v / c.vt, 4) - (gap < 200 ? (Math.max(ds, 2) / g) ** 2 : 0)); c.v = Math.max(0, c.v + clamp(a, -8.5, 1.7) * dt); c.s += c.v * c.dir * dt; c.brk = a < -1;
        c.tl = (c.tl || TR.r() * 6) - dt; if (c.tl < 0 && c.t < 4) { c.tl = 3 + TR.r() * 5; if (gap < 34 && c.v < c.vt * .85 || TR.r() < .06) { const n = c.lane + (TR.r() < .5 ? 1 : -1); if (n >= 0 && n < 3 && !cars.some(q => q !== c && q.active && q.dir === c.dir && q.lane === n && Math.abs(q.s - c.s) < 16) && !(Math.abs(v.d - P.lane(n, c.dir)) < 2.4 && Math.abs(v.s - c.s) < 28)) { c.off += P.lane(c.lane, c.dir) - P.lane(n, c.dir); c.lane = n; } } }
        const of0 = c.off; c.off -= clamp(c.off, -1, 1) * Math.min(1, dt * 1.5) * Math.min(1, c.v / 6); c.offv = (c.off - of0) / Math.max(dt, 1e-3) * 1; const th = Math.atan2(c.offv, Math.max(c.v, 5)); place(Object.assign(c, { offv: 0 })); c.psi += th * c.dir * 1;
        if (c.s < P.S0 + 60 || c.s > P.S1 - 60) { c.hide = true; continue; }
      }
      // oyuncuyla carpisma
      const dd = Math.hypot(c.x - PB.x, c.z - PB.z); TR.near = Math.min(TR.near, dd);
      if (dd < 9.5) { const h = sat(PB, { x: c.x, z: c.z, p: c.psi, h: ty.half }); if (h) { const ux = c.free ? c.sx : Math.cos(c.psi) * c.v, uz = c.free ? c.sz : Math.sin(c.psi) * c.v; const J = v.collide(h.x, h.z, h.nx, h.nz, h.pen, .2, .3, ux, uz, 1 / ty.m); if (J > 600) { if (!c.free) { c.free = .01; c.sx = ux; c.sz = uz; c.w = 0; } c.sx -= h.nx * J / ty.m; c.sz -= h.nz * J / ty.m; const rx = h.x - c.x, rz = h.z - c.z; c.w += clamp((rx * -h.nz - rz * -h.nx) * J / (ty.m * 2.6), -4, 4); } if (!c.free) c.v *= .9; else { c.x -= h.nx * h.pen * .5; c.z -= h.nz * h.pen * .5; } } }
      const ex = c.x - cam.x, ez = c.z - cam.z; if (dd > 45 && (ex * fx + ez * fz < -8 || dd > 560)) continue; q4.setFromAxisAngle(up, -c.psi); m4.compose(v3.set(c.x, 0, c.z), q4, sc); for (const m of ty.ms) m.setMatrixAt(ty.n, m4); if (ty.paint) ty.paint.setColorAt(ty.n, c.col); ty.n++;
      if (ao < 40 && dd < 160) { m4.compose(v3.set(c.x, .017, c.z), q4, sc.set(ty.half[0] * 2.24, 1, ty.half[1] * 2.6)); sc.set(1, 1, 1); TR.ao.setMatrixAt(ao++, m4); }
    }
    // tramvaylar: 5 moduller, ray uzerinde
    let k = 0; const tm = TR.tram.ms[0]; for (const t of TR.trams) {
      const near = Math.abs(t.s - v.s) < 1400; if (t.stop > 0) t.stop -= dt; let tv = t.stop > 0 ? 0 : 11.5; const ph = ((t.s - P.S0) % 610 + 610) % 610, ds = t.dir > 0 ? 330 - ph : ph - 330; if (ds > 0 && ds < 60 && !t.did) tv = Math.min(tv, Math.sqrt(2 * .9 * ds)); if (Math.abs(ds) < 1.2 && !t.did) { t.stop = 9; t.did = true; } if (Math.abs(ds) > 80) t.did = false; t.v += clamp(tv - t.v, -1.2 * dt, .9 * dt); t.s += t.v * t.dir * dt; if (t.s > P.S1 - 60) t.dir = -1; if (t.s < P.S0 + 60) t.dir = 1;
      const d = t.dir > 0 ? -17.15 : -20.85; if (near && k < 10) for (let i = -2; i <= 2 && k < 10; i++) { P.at(t.s + i * 6.42, o); const x = o.x - o.tz * d, z = o.z + o.tx * d, p = Math.atan2(o.tz, o.tx); m4.compose(v3.set(x, .14, z), q4.setFromAxisAngle(up, -p), sc); tm.setMatrixAt(k++, m4); if (Math.hypot(x - PB.x, z - PB.z) < 8) { const h = sat(PB, { x, z, p, h: TR.tram.half }); if (h) v.collide(h.x, h.z, h.nx, h.nz, h.pen, .15, .3, o.tx * t.v * t.dir, o.tz * t.v * t.dir, 1e-5); } }
    }
    tm.count = k; TR.ao.count = ao; tm.instanceMatrix.needsUpdate = TR.ao.instanceMatrix.needsUpdate = true; for (const t of TR.types) { for (const m of t.ms) { m.count = t.n; m.instanceMatrix.needsUpdate = true; } if (t.paint) t.paint.instanceColor.needsUpdate = true; }
  };
})();
