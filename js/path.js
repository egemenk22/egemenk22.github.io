// Guzergah: Uckuyular -> Guzelyali -> Goztepe -> Karantina -> Karatas -> Konak
// Koordinatlar Saat Kulesi'ne gore yaklasik metredir (x dogu, z guney).
(function () {
  const G = window.G;
  const pts = [[-7000, 1050], [-6100, 1330], [-5293, 1598], [-4750, 1985], [-4247, 2153], [-3375, 1931], [-2633, 1543], [-1936, 1210], [-1400, 1090], [-1020, 960], [-560, 640], [-330, 250], [-150, -160], [40, -560], [230, -1050]];
  const cr = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal');
  const L0 = cr.getLength(), DS = 2, raw = cr.getSpacedPoints(Math.round(L0 / DS)); // kaba ornekleme
  // yumusat
  let X = raw.map(p => p.x), Z = raw.map(p => p.z);
  const sm = (A, r) => { const n = A.length, P = [0]; for (let i = 0; i < n; i++) P.push(P[i] + A[i]); return A.map((_, i) => { const k = Math.min(r, i, n - 1 - i); return (P[i + k + 1] - P[i - k]) / (2 * k + 1); }); };
  for (let k = 0; k < 3; k++) { X = sm(X, 45); Z = sm(Z, 45); }
  // esit aralikla yeniden ornekle
  const px = [X[0]], pz = [Z[0]]; let need = DS;
  for (let i = 1; i < X.length; i++) { let ax = X[i - 1], az = Z[i - 1], d = Math.hypot(X[i] - ax, Z[i] - az); while (d >= need) { const t = need / d; ax += (X[i] - ax) * t; az += (Z[i] - az) * t; px.push(ax); pz.push(az); d = Math.hypot(X[i] - ax, Z[i] - az); need = DS; } need -= d; }
  const N = px.length, tx = [], tz = [];
  for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), dx = px[b] - px[a], dz = pz[b] - pz[a], l = Math.hypot(dx, dz); tx.push(dx / l); tz.push(dz / l); }
  const P = G.path = { N, DS, L: (N - 1) * DS };
  P.at = (s, o = {}) => { const f = G.clamp(s / DS, 0, N - 1.001), i = f | 0, t = f - i; o.x = px[i] + (px[i + 1] - px[i]) * t; o.z = pz[i] + (pz[i + 1] - pz[i]) * t; let a = tx[i] + (tx[i + 1] - tx[i]) * t, b = tz[i] + (tz[i + 1] - tz[i]) * t; const l = Math.hypot(a, b); o.tx = a / l; o.tz = b / l; return o; };
  // d>0 kara tarafi (guney), d<0 deniz tarafi
  const tmp = {};
  P.pos = (s, d) => { P.at(s, tmp); return [tmp.x - tmp.tz * d, tmp.z + tmp.tx * d]; };
  P.project = (x, z, hint) => {
    let i;
    if (hint === undefined) { let b = 1e18; for (let k = 0; k < N; k += 8) { const q = (px[k] - x) ** 2 + (pz[k] - z) ** 2; if (q < b) { b = q; i = k; } } } else i = G.clamp(Math.round(hint / DS), 0, N - 1);
    for (let k = 0; k < 60; k++) { const f = (x - px[i]) * tx[i] + (z - pz[i]) * tz[i]; const st = Math.round(f / DS); if (!st) break; i = G.clamp(i + st, 0, N - 1); }
    const f = (x - px[i]) * tx[i] + (z - pz[i]) * tz[i]; const s = i * DS + f; const o = P.at(s, {}); o.s = s; o.d = -(x - o.x) * o.tz + (z - o.z) * o.tx; return o;
  };
  // semtler
  const find = (x, z) => P.project(x, z).s;
  P.sUckuyular = find(-5293, 1598); P.sKonak = find(-120, -60);
  P.places = [['Üçkuyular', -5293, 1598], ['Güzelyalı', -4247, 2153], ['Göztepe', -3375, 1931], ['Köprü', -2633, 1543], ['Karantina', -1936, 1210], ['Karataş', -1020, 960], ['Bahribaba', -480, 520], ['Konak', -120, -60]].map(p => ({ ad: p[0], s: find(p[1], p[2]) }));
  P.S0 = P.sUckuyular - 150; P.S1 = P.sKonak + 230; // surulebilir aralik
  P.placeAt = s => { let b = P.places[0]; for (const p of P.places) if (Math.abs(p.s - s) < Math.abs(b.s - s)) b = p; return b.ad; };

  // ---------- yol kesiti (metre) ----------
  const R = G.R = { med: 1.7, lane: 3.4, l0: 2.05, edge: 12.7, kerb: .14, walk: 17.6, build: 19, tramA: -15.2, tramB: -22.8, bikeA: -23.6, bikeB: -26.2, seaY: -2.1 };
  // orta refujun acildigi yerler (U donusu) ve uclar
  P.gap = s => { if (s < P.S0 + 75 || s > P.S1 - 75) return true; const k = (s - P.S0) % 900; return k > 430 && k < 456; };
  // sahil genisligi: rihtim duvarinin merkezden uzakligi
  P.shore = s => { const w = 41 + 5 * Math.sin(s * .0031) + 4 * Math.sin(s * .0077 + 1.3); return w + 34 * G.smooth(P.sKonak - 230, P.sKonak - 60, s) * (1 - .6 * G.smooth(P.sKonak + 150, P.sKonak + 420, s)); };
  P.lane = (i, dir) => dir > 0 ? R.l0 + R.lane * (i + .5) : -(R.l0 + R.lane * (i + .5)); // 0 = sol serit

  // zemin: yukseklik ve tutunma
  P.surface = (s, d, o) => {
    const a = Math.abs(d); let h = 0, mu = 1, t = 0;
    const ramp = x => G.clamp(x / .16 + .5, 0, 1);
    if (a < R.med + .1 && !P.gap(s)) { h = R.kerb * ramp(R.med - a); if (h > .1) { mu = .55; t = 2; } else if (h > 0) t = 1; }
    else if (a > R.edge - .1) {
      h = R.kerb * ramp(a - R.edge); if (h > 0 && h < R.kerb) t = 1;
      if (d < 0) { const e = -d; if (e > 15.2 && e < 22.8) { mu = .6; t = 2; } else if (e > 26.2 && e < P.shore(s) - 8) { mu = .5; t = 2; } else if (h >= R.kerb) { mu = .92; t = 3; } }
      else if (h >= R.kerb) { mu = .92; t = 3; }
    } else h = .035 * (1 - ((a - 7.2) / 5.5) ** 2) - .012; // yol bombesi
    o.h = h; o.mu = mu; o.type = t; return o;
  };
})();
