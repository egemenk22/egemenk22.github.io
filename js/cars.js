// Meltem Sedan, Kordon Coupe, Kumru Cross, Poyraz X: govde kesitleri, cam/derz maskeleri, on-arka yuzler
(function () {
  const G = window.G, T = THREE, { lerp, poly } = G, { face, mir, plate, catmull } = G.kit;
  const F = (c, col, p) => { c.fillStyle = col; poly(c, p); c.fill(); }, L = (c, col, w, p, close = false) => { c.strokeStyle = col; c.lineWidth = w; poly(c, p, close); c.stroke(); };
  const BK = '#07080a', GAP = 'rgba(0,0,0,.75)', CR = '#b4b9bd';
  const clip = (c, p, fn) => { c.save(); poly(c, p); c.clip(); fn(); c.restore(); };
  let mercek = []; // yuz cizilirken far merceklerinin yerini toplar; sonra cam kubbe konur
  const lens = (c, x, y, r) => { mercek.push([x, y, r]); c.fillStyle = '#050607'; c.beginPath(); c.arc(x, y, r * 1.2, 0, 7); c.fill(); const q = c.createRadialGradient(x - r * .3, y + r * .3, 0, x, y, r); q.addColorStop(0, '#dfe8f0'); q.addColorStop(.45, '#6f7c88'); q.addColorStop(1, '#1e252c'); c.fillStyle = q; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const lamp = (c, p) => { F(c, '#0c0f12', p); clip(c, p, () => { const g = c.createLinearGradient(.4, 0, .92, 0); g.addColorStop(0, '#20262c'); g.addColorStop(.5, '#38414a'); g.addColorStop(1, '#161a1f'); c.fillStyle = g; c.globalAlpha = .8; c.fillRect(.3, .5, .7, .5); c.globalAlpha = 1; }); L(c, 'rgba(0,0,0,.85)', .005, p, true); };
  const mesh = (c, p, dy, dx, col = '#1c2024') => clip(c, p, () => { c.strokeStyle = col; c.lineWidth = .006; for (let y = .2; y < 1.1; y += dy) { c.beginPath(); c.moveTo(-1, y); c.lineTo(1, y); c.stroke(); } if (dx) for (let x = 0; x < 1; x += dx) { c.beginPath(); c.moveTo(x, .2); c.lineTo(x, 1.1); c.stroke(); } });
  const tail = (c, p) => { F(c, '#16060a', p); clip(c, p, () => { const g = c.createLinearGradient(0, .75, 0, 1.05); g.addColorStop(0, '#4a060b'); g.addColorStop(.5, '#8b0c14'); g.addColorStop(1, '#3a0408'); c.fillStyle = g; c.globalAlpha = .85; c.fillRect(0, .6, 1, .6); c.globalAlpha = 1; }); L(c, 'rgba(0,0,0,.85)', .005, p, true); };
  const text = (c, s, z, y, h, flip) => { c.save(); c.translate(z, y); c.scale(flip ? -.001 : .001, -.001); c.font = `700 ${h * 1000}px Arial`; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = '#15181a'; c.strokeText(s, 0, 0); c.fillStyle = '#d9dde0'; c.fillText(s, 0, 0); c.restore(); };
  const frontPlate = (c, y, t) => { c.save(); c.scale(-1, 1); plate(c, 0, y, .50, .108, t); c.restore(); };

  // Poyraz X: yandaki yukselen cizgi (x, y), orta hava girisi (z, y); yuzZ: govdenin yan yuzeyi
  const CLINE = [[.86, .455], [.50, .485], [.10, .545], [-.22, .635], [-.46, .745], [-.66, .800]], HORSE = [[0, .462], [.150, .460], [.218, .430], [.212, .345], [.160, .292], [0, .286]];
  const yuzZ = G.yanZ, KROM = [.52, .54, .56], KOYU = [.012, .013, .014];
  // cam cevresi citasi (dlo hatti)
  const camCita = (b, sh, dlo, r, col) => { const p = G.ornek([...dlo, dlo[0]], 7); for (const s of [1, -1]) for (let i = 0; i < p.length - 1; i++) { const q = a => [a[0], a[1], (yuzZ(sh, a[0], a[1]) + .003) * s]; b.bar(q(p[i]), q(p[i + 1]), r, col, 6); } };
  // ---- araclar ----
  const DEF = {
    meltem: {
      shell: {
        wb: 1.318, wheels: [1.318, -1.318], wr0: .318, inset: .020, flare: .012, xr: -2.10, xf: 1.80,
        w: [[-2.10, .862], [-1.7, .892], [-1.318, .898], [0, .890], [1.318, .898], [1.6, .885], [1.80, .855]], yb: [[-2.10, .26], [-1.318, .19], [1.318, .18], [1.80, .20]],
        yBelt: [[-2.10, .985], [-1.318, .985], [-.5, .962], [.3, .938], [1, .912], [1.318, .878], [1.6, .822], [1.80, .762]], wB: [[-2.10, .755], [-1.318, .80], [0, .795], [1.318, .795], [1.6, .78], [1.80, .745]],
        yTop: [[-2.10, 1.095], [-1.80, 1.105], [-1.55, 1.03], [.6, .93], [.86, .975], [1.1, .970], [1.4, .925], [1.65, .867], [1.80, .82]],
        yG: [[-1.82, 1.095], [-1.5, 1.225], [-1.1, 1.340], [-.7, 1.402], [-.2, 1.425], [.1, 1.414], [.35, 1.350], [.65, 1.205], [1.05, .978]], wr: [[-1.82, .49], [-.9, .55], [.2, .56], [1.05, .64]], gB: [[-1.82, .60], [-1.1, .735], [-.2, .765], [.5, .765], [1.05, .705]],
        Bf: .39, nf: 2.7, mf: .55, offF: [[.20, -.07], [.32, -.01], [.50, 0], [.62, -.012], [.70, -.045], [.755, -.11], [.79, -.21], [.812, -.32], [.82, -.39]],
        Br: .205, nr: 3.6, mr: .5, offR: [[.26, -.09], [.38, -.01], [.60, 0], [.80, -.02], [.95, -.05], [1.04, -.06], [1.075, -.075], [1.088, -.12], [1.095, -.205]]
      },
      dlo: [[.80, .965], [-.25, .985], [-1.02, 1.003], [-1.37, 1.050], [-1.33, 1.10, -1.12, 1.205], [-.80, 1.312, -.28, 1.322], [0, 1.322, .16, 1.287], [.38, 1.222, .80, .975]], trim: CR, pil: [-.235, -1.02], dy: .955, door: .815,
      wind: [1.02, .345, .64, .53], rear: [[-.97, 0], [-1.0, .46], [-1.75, .47], [-1.78, 0]], hood: [1.09, 1.80], cut: [-1.55, .88, 1.04],
      FY: [.20, .79], RY: [.26, 1.06], wheel: { rim: .232, wf: .225, wr: .225, st: { n: 5, tw: [.12, .25], sw: 1.15, dark: [.05, .052, .055] } }, mir: [.62, 1.005, .915], cab: { sz: .96 },
      front(c, t) {
        mir(c, () => {
          F(c, BK, [[0, .650], [.485, .640], [.500, .622], [0, .630]]); const g = [[0, .520], [.45, .512], [.495, .470], [.465, .345], [.40, .318], [0, .314]]; F(c, BK, g); mesh(c, g, .026, .040); L(c, '#8d9499', .010, g);
          const q = [[.58, .485], [.86, .54], [.89, .42], [.83, .295], [.64, .275], [.555, .36]]; F(c, BK, q); L(c, '#7d8489', .010, [[.60, .455], [.70, .40], [.86, .395]]); L(c, '#23272b', .010, [[.60, .34], [.85, .35]]);
          F(c, '#0b0d0f', [[0, .262], [.80, .262], [.84, .225], [0, .205]]); L(c, GAP, .006, [[0, .702], [.46, .694], [.62, .716], [.80, .755]]);
          const h = [[.505, .628], [.70, .606], [.875, .624], [.905, .665], [.885, .703], [.74, .702], [.545, .676]]; lamp(c, h); lens(c, .655, .650, .020); lens(c, .755, .655, .022);
        });
        G.amblem(c, .574, .035); frontPlate(c, .398, t);
      },
      fem(c) { mir(c, () => { L(c, '#fff', .009, [[.53, .630], [.70, .614], [.862, .630], [.888, .664]]); for (let i = 0; i < 5; i++) L(c, '#dfe6ff', .007, [[.80 + i * .018, .642], [.80 + i * .018, .672]]); c.fillStyle = 'rgb(70,75,85)'; for (const x of [.655, .755]) { c.beginPath(); c.arc(x, .652, .014, 0, 7); c.fill(); } }); },
      rearTex(c, t) {
        mir(c, () => {
          F(c, '#0a0b0d', [[0, .455], [.52, .455], [.66, .41], [.87, .41], [.85, .24], [0, .24]]); L(c, '#90979c', .010, [[.52, .385], [.76, .378], [.74, .325], [.54, .325]], true);
          F(c, 'rgba(0,0,0,.28)', [[0, .865], [.30, .865], [.325, .72], [0, .72]]); L(c, GAP, .006, [[0, .655], [.62, .655], [.72, .74], [.73, .87]]); L(c, GAP, .006, [[.73, .965], [.74, 1.03]]);
          tail(c, [[.40, .905], [.58, .886], [.93, .862], [.93, .955], [.70, .968], [.44, .948]]); c.fillStyle = '#6a0b12'; c.fillRect(.60, .505, .22, .016);
        });
        plate(c, 0, .792, .52, .112, t); G.amblem(c, .925, .036); text(c, 'MELTEM', -.58, .815, .038); text(c, '1.5 T', .58, .815, .036);
      },
      rem(c) { mir(c, () => { L(c, '#ff1408', .013, [[.44, .914], [.60, .900], [.92, .880]]); for (let i = 0; i < 6; i++) L(c, '#ff1408', .022, [[.50 + i * .072, .926], [.53 + i * .072, .940]]); }); },
      hat: { yan: [[.846, .010, -.010, .34, .065, -2.1, 1.72], [.402, -.030, .012, -.30, .055, -.92, .95]], kaput: [[.560, -.110, .24, .050, 1.0, 2.2], [.330, -.080, .16, .040, 1.0, 2.2]], arka: [[1.010, .20, .05], [.690, -.16, .04]], ic: [-.12, -.92, .99] },
      cizgi(D, sh) { camCita(D, sh, this.dlo, .0065, KROM); },
      extra(D, sh) { fin(D, -1.02, 1.352); const g = [[0, .520], [.45, .512], [.495, .470], [.465, .345], [.40, .318], [0, .314]]; G.cita(D, sh, g, .0075, KROM); G.cita(D, sh, [[.60, .455], [.70, .40], [.86, .395]], .006, KROM); G.cita(D, sh, [[0, .222], [.80, .235]], .012, KOYU, true, .016); G.cita(D, sh, [[.52, .385], [.76, .378], [.74, .325], [.54, .325], [.52, .385]], .0065, KROM, false); }
    },

    kordon: {
      shell: {
        wb: 1.382, wheels: [1.382, -1.382], wr0: .33, inset: .024, flare: .016, xr: -2.19, xf: 1.86,
        w: [[-2.19, .868], [-1.8, .905], [-1.382, .918], [0, .900], [1.382, .915], [1.66, .900], [1.86, .868]], yb: [[-2.19, .25], [-1.382, .18], [1.382, .165], [1.86, .19]],
        yBelt: [[-2.19, .960], [-1.382, .972], [-.5, .942], [.3, .918], [1, .895], [1.382, .860], [1.66, .805], [1.86, .742]], wB: [[-2.19, .765], [-1.382, .818], [0, .805], [1.382, .810], [1.66, .79], [1.86, .755]],
        yTop: [[-2.19, 1.045], [-1.92, 1.055], [-1.6, .995], [.6, .912], [.90, .953], [1.15, .948], [1.45, .904], [1.70, .848], [1.86, .800]],
        yG: [[-1.98, 1.048], [-1.6, 1.158], [-1.2, 1.264], [-.75, 1.340], [-.3, 1.371], [.05, 1.366], [.32, 1.306], [.65, 1.152], [1.08, .958]], wr: [[-1.98, .47], [-1.0, .545], [.2, .56], [1.08, .64]], gB: [[-1.98, .58], [-1.2, .725], [-.2, .77], [.5, .77], [1.08, .71]],
        Bf: .40, nf: 2.8, mf: .55, offF: [[.19, -.07], [.31, -.01], [.48, 0], [.60, -.012], [.68, -.045], [.735, -.11], [.77, -.21], [.792, -.33], [.800, -.40]],
        Br: .21, nr: 3.6, mr: .5, offR: [[.25, -.09], [.37, -.01], [.58, 0], [.77, -.02], [.91, -.05], [.99, -.06], [1.025, -.075], [1.038, -.12], [1.045, -.21]]
      },
      coupe: true, dlo: [[.82, .946], [-.3, .966], [-1.10, .986], [-1.46, 1.030], [-1.42, 1.08, -1.20, 1.168], [-.85, 1.264, -.32, 1.280], [0, 1.280, .16, 1.246], [.40, 1.176, .82, .956]], trim: CR, pil: [-.46], kol: [-.30], dy: .938, door: .795,
      wind: [1.05, .32, .635, .525], rear: [[-1.02, 0], [-1.05, .455], [-1.88, .46], [-1.91, 0]], hood: [1.12, 1.86], cut: [-1.6, .91, 1.02],
      FY: [.19, .768], RY: [.25, 1.01], wheel: { rim: .247, wf: .245, wr: .245, cs: .95, st: { n: 5, tw: [.09, .30], sw: 1.0, dark: [.035, .036, .04], lite: [.55, .56, .58] } }, mir: [.66, .990, .930], cab: { sz: .97, dy: -.03, perde: [.90, .93, .055], dikis: [.30, .03, .03] },
      front(c, t) {
        mir(c, () => {
          const g = [[0, .485], [.40, .495], [.53, .520], [.545, .490], [.47, .318], [.40, .296], [0, .292]]; F(c, BK, g); clip(c, g, () => { c.strokeStyle = '#23282d'; c.lineWidth = .005; for (let r = 0; r < 12; r++) for (let i = 0; i < 12; i++) { const x = i * .046 + (r % 2) * .023, y = .30 + r * .030; c.beginPath(); for (let k = 0; k <= 6; k++) { const a = k * 1.0472 + .5236; c.lineTo(x + Math.cos(a) * .0225, y + Math.sin(a) * .0165); } c.stroke(); } }); L(c, '#8d9499', .010, g);
          const q = [[.60, .450], [.87, .510], [.905, .400], [.85, .270], [.66, .250], [.575, .330]]; F(c, BK, q); mesh(c, q, .028); L(c, '#7d8489', .011, [[.61, .425], [.72, .330], [.88, .322]]);
          F(c, '#0b0d0f', [[0, .250], [.82, .250], [.86, .205], [0, .19]]); L(c, GAP, .006, [[0, .672], [.48, .664], [.64, .690], [.82, .730]]);
          L(c, '#050607', .010, [[.10, .656], [.13, .656]]); L(c, '#050607', .010, [[.17, .656], [.20, .656]]);
          const h = [[.530, .588], [.70, .572], [.860, .592], [.918, .630], [.900, .672], [.76, .672], [.565, .640]]; lamp(c, h); lens(c, .675, .612, .020); lens(c, .775, .622, .022);
        });
        G.amblem(c, .572, .036); frontPlate(c, .372, t);
      },
      fem(c) { mir(c, () => { L(c, '#fff', .009, [[.555, .594], [.70, .580], [.848, .598], [.900, .632]]); L(c, '#fff', .007, [[.585, .636], [.76, .664], [.890, .664]]); for (let i = 0; i < 4; i++) L(c, '#dfe6ff', .008, [[.825 + i * .018, .612], [.832 + i * .018, .646]]); c.fillStyle = 'rgb(70,75,85)'; for (const [x, y] of [[.675, .612], [.775, .622]]) { c.beginPath(); c.arc(x, y, .014, 0, 7); c.fill(); } }); },
      rearTex(c, t) {
        mir(c, () => {
          F(c, '#0a0b0d', [[0, .430], [.50, .430], [.64, .400], [.88, .400], [.86, .23], [0, .23]]); F(c, '#050506', [[.50, .372], [.78, .364], [.75, .288], [.53, .288]]); L(c, '#a4abb0', .014, [[.50, .372], [.78, .364], [.75, .288], [.53, .288]], true);
          F(c, 'rgba(0,0,0,.28)', [[0, .655], [.30, .655], [.325, .515], [0, .515]]); L(c, GAP, .006, [[0, .700], [.62, .700], [.73, .770], [.74, .830]]); L(c, GAP, .006, [[.74, .925], [.75, .985]]);
          tail(c, [[.36, .862], [.60, .838], [.94, .812], [.94, .905], [.72, .928], [.385, .905]]); c.fillStyle = '#6a0b12'; c.fillRect(.62, .472, .22, .016);
        });
        plate(c, 0, .586, .52, .112, t); G.amblem(c, .868, .036); text(c, 'KORDON', -.58, .755, .038); text(c, '2.0 T', .58, .755, .038);
      },
      rem(c) { mir(c, () => { L(c, '#ff1408', .012, [[.40, .874], [.62, .852], [.925, .828], [.925, .893], [.72, .912], [.42, .894]]); for (let i = 0; i < 7; i++) L(c, '#ff1408', .016, [[.52 + i * .056, .872 - i * .003], [.545 + i * .056, .886 - i * .003]]); }); },
      hat: { yan: [[.838, .012, -.014, .40, .060, -2.2, 1.80], [.385, -.030, .012, -.32, .055, -.98, 1.02]], kaput: [[.570, -.112, .28, .050, 1.02, 2.3], [.300, -.060, .20, .040, 1.02, 2.3]], arka: [[.965, .22, .05], [.715, -.16, .04]], ic: [-.14, -.95, .96] },
      cizgi(D, sh) { camCita(D, sh, this.dlo, .0065, KROM); },
      extra(D, sh) { fin(D, -1.05, 1.290); const g = [[0, .485], [.40, .495], [.53, .520], [.545, .490], [.47, .318], [.40, .296], [0, .292]]; G.cita(D, sh, g, .0075, KROM); G.cita(D, sh, [[.61, .425], [.72, .330], [.88, .322]], .0065, KROM); G.cita(D, sh, [[0, .206], [.83, .222]], .013, KOYU, true, .018); G.cita(D, sh, [[.50, .372], [.78, .364], [.75, .288], [.53, .288], [.50, .372]], .0075, KROM, false); }
    },

    kumru: {
      shell: {
        wb: 1.2755, wheels: [1.2755, -1.2755], wr0: .329, inset: .016, flare: .012, xr: -1.86, xf: 1.755,
        w: [[-1.86, .845], [-1.55, .868], [-1.27, .872], [0, .866], [1.27, .872], [1.55, .860], [1.755, .835]], yb: [[-1.86, .33], [-1.27, .255], [1.27, .245], [1.755, .27]],
        yBelt: [[-1.86, 1.085], [-1.27, 1.075], [0, 1.045], [.9, 1.022], [1.27, .985], [1.55, .940], [1.755, .885]], wB: [[-1.86, .755], [-1.27, .775], [0, .775], [1.27, .775], [1.55, .765], [1.755, .735]],
        yTop: [[-1.86, 1.125], [-1.6, 1.09], [.6, 1.03], [.90, 1.078], [1.12, 1.076], [1.4, 1.045], [1.6, 1.002], [1.755, .950]],
        yG: [[-1.985, 1.12], [-1.94, 1.27], [-1.87, 1.405], [-1.76, 1.490], [-1.3, 1.545], [-.5, 1.572], [0, 1.566], [.27, 1.515], [.57, 1.365], [1.05, 1.080]], wr: [[-1.985, .59], [-1, .58], [.2, .575], [1.05, .64]], gB: [[-1.985, .69], [-1.3, .745], [.4, .75], [1.05, .70]],
        Bf: .36, nf: 3.0, mf: .53, offF: [[.27, -.06], [.40, 0], [.66, -.004], [.78, -.02], [.86, -.055], [.91, -.13], [.94, -.25], [.95, -.36]],
        Br: .16, nr: 3.8, mr: .5, offR: [[.33, -.07], [.47, 0], [.76, -.005], [.95, -.022], [1.06, -.036], [1.10, -.045], [1.117, -.075], [1.125, -.16]]
      },
      ease: true, dlo: [[.80, 1.070], [-.25, 1.090], [-.95, 1.105], [-1.52, 1.145], [-1.56, 1.24, -1.44, 1.370], [-1.24, 1.452, -.6, 1.470], [-.08, 1.474, .10, 1.440], [.35, 1.352, .80, 1.080]], trim: '#0d0f11', pil: [-.225, -.98], dy: 1.065, door: .925, clad: true,
      wind: [1.03, .295, .64, .545], rear: [[-1.80, 0], [-1.815, .51], [-1.965, .57], [-1.975, 0]], hood: [1.10, 1.755], cut: [-1.50, .90, 1.16],
      FY: [.27, .92], RY: [.33, 1.10], wheel: { rim: .226, wf: .205, wr: .205, st: { n: 5, one: true, sw: 2.3, dark: [.03, .031, .033] } }, mir: [.61, 1.120, .890], cab: { dx: .01, dy: .125, sz: .945 },
      front(c, t) {
        mir(c, () => {
          const g = [[0, .838], [.47, .838], [.53, .820], [.53, .745], [.45, .708], [0, .698]]; F(c, BK, g); mesh(c, g, .020, .034);
          const h = [[.515, .838], [.70, .855], [.87, .858], [.912, .835], [.905, .768], [.80, .735], [.58, .724], [.515, .745]]; lamp(c, h); lens(c, .625, .792, .027); lens(c, .745, .798, .029);
          const f = [[.58, .610], [.86, .635], [.90, .520], [.82, .445], [.60, .455]]; F(c, BK, f); L(c, CR, .010, [[.60, .590], [.84, .610], [.872, .520], [.80, .470]]); lens(c, .74, .535, .026);
          const w = [[0, .565], [.48, .565], [.55, .525], [.53, .425], [0, .410]]; F(c, BK, w); mesh(c, w, .026, .06); F(c, '#0d0f11', [[0, .405], [.92, .440], [.92, .24], [0, .24]]); F(c, '#8d9398', [[0, .365], [.44, .365], [.40, .295], [0, .285]]); mesh(c, [[0, .365], [.44, .365], [.40, .295], [0, .285]], .024, 0, '#6c7276');
          L(c, GAP, .006, [[0, .868], [.52, .866], [.70, .878], [.84, .895]]);
        });
        G.amblem(c, .770, .052); frontPlate(c, .635, t);
      },
      fem(c) { mir(c, () => { L(c, '#fff', .011, [[.55, .745], [.62, .738], [.80, .750], [.888, .780], [.890, .830]]); c.fillStyle = 'rgb(70,75,85)'; for (const [x, y, r] of [[.625, .792, .018], [.745, .798, .019]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }); },
      rearTex(c, t) {
        mir(c, () => {
          F(c, '#0c0e10', [[0, .530], [.60, .530], [.72, .570], [.92, .585], [.92, .30], [0, .30]]); F(c, '#8d9398', [[0, .425], [.46, .425], [.42, .355], [0, .350]]); L(c, GAP, .006, [[0, .600], [.62, .600], [.70, .68], [.71, .86]]); F(c, 'rgba(0,0,0,.26)', [[0, .800], [.30, .800], [.32, .665], [0, .665]]);
          tail(c, [[0, .998], [.50, 1.005], [.70, 1.038], [.93, 1.035], [.93, .885], [.80, .862], [.62, .892], [.50, .918], [0, .922]]); L(c, '#0c0d0f', .010, [[0, .960], [.52, .960]]); c.fillStyle = '#6a0b12'; c.fillRect(.64, .490, .20, .018);
        });
        plate(c, 0, .732, .52, .112, t); G.amblem(c, .962, .044); text(c, 'K U M R U', 0, .858, .038); text(c, 'CROSS', .55, .740, .032);
      },
      rem(c) { mir(c, () => { L(c, '#ff1408', .016, [[.56, .988], [.74, 1.012], [.905, 1.008], [.905, .905], [.80, .890], [.62, .918]]); L(c, '#a00a05', .010, [[.02, .980], [.52, .984]]); }); },
      hat: { yan: [[.955, .004, -.008, .34, .060, -1.86, 1.66], [.520, -.010, .008, -.30, .060, -.85, .88]], kaput: [[.560, -.090, .24, .050, 1.0, 2.2], [.300, -.040, .16, .040, 1.0, 2.2]], arka: [[.835, -.18, .05], [1.070, .16, .04]], ic: [-.10, -.90, 1.12] }, lipK: true,
      cizgi(D, sh) { camCita(D, sh, this.dlo, .006, KOYU); },
      extra(D, sh, S) { fin(D, -1.42, 1.532); G.cita(D, sh, [[0, .700], [.45, .710], [.53, .745]], .0065, KROM); G.cita(D, sh, [[.60, .590], [.84, .610], [.872, .520], [.80, .470]], .006, KROM); G.cita(D, sh, [[0, .365], [.44, .365], [.40, .295], [0, .285]], .007, [.30, .31, .32]); for (const s of [1, -1]) { const p = [[.12, 1.522], [-.02, 1.578], [-.5, 1.602], [-1.0, 1.594], [-1.42, 1.566], [-1.58, 1.512]]; for (let i = 0; i < p.length - 1; i++) D.bar([p[i][0], p[i][1], .545 * s], [p[i + 1][0], p[i + 1][1], .545 * s], .016, [.40, .41, .42], 7); } slab(S, -1.68, 1.500, -1.95, 1.468, .56); }
    },

    poyraz: {
      shell: {
        wb: 1.3555, wheels: [1.3555, -1.3555], wr0: .35, inset: .030, flare: .016, xr: -2.05, xf: 1.88,
        w: [[-2.05, .955], [-1.7, .996], [-1.3555, 1.010], [-.8, .992], [0, .970], [.7, .972], [1.3555, .998], [1.65, .975], [1.88, .925]], yb: [[-2.05, .25], [-1.3555, .145], [1.3555, .125], [1.88, .14]],
        yBelt: [[-2.05, .862], [-1.3555, .888], [-.5, .845], [.3, .802], [.9, .790], [1.3555, .765], [1.65, .700], [1.88, .615]], wB: [[-2.05, .82], [-1.3555, .865], [-.5, .83], [.5, .82], [1.3555, .86], [1.65, .83], [1.88, .77]],
        yTop: [[-2.05, .925], [-1.7, .945], [-1.2, .905], [.6, .815], [.9, .846], [1.1, .840], [1.3555, .812], [1.65, .745], [1.88, .660]],
        yG: [[-1.95, .930], [-1.5, 1.010], [-1.0, 1.100], [-.5, 1.176], [-.05, 1.212], [.2, 1.204], [.45, 1.138], [.75, .996], [1.09, .832]], wr: [[-1.95, .30], [-1.2, .42], [-.4, .52], [.2, .53], [1.09, .62]], gB: [[-1.95, .42], [-1.2, .62], [-.5, .745], [.4, .75], [1.09, .69]],
        Bf: .45, nf: 2.3, mf: .56, offF: [[.14, -.10], [.22, -.02], [.36, 0], [.48, -.02], [.55, -.07], [.60, -.16], [.64, -.30], [.660, -.45]],
        Br: .165, nr: 3.2, mr: .5, offR: [[.25, -.12], [.36, -.03], [.50, 0], [.70, 0], [.82, -.02], [.88, -.045], [.912, -.08], [.925, -.165]]
      },
      hat: { yan: [[.700, -.010, -.010, .22, .055, .35, 1.75], [.300, 0, .010, -.22, .050, -.6, 1.0]], kaput: [[.600, -.140, .26, .050, 1.0, 2.3], [.170, .010, .18, .030, 1.02, 2.3]], arka: [[.800, .18, .03]], ic: [-.06, -.90, .82] },
      wind: [1.04, .37, .60, .49], cut: [-1.2, 1.05, .93], kol: [], kutu: .40, FY: [.14, .652], RY: [.25, .918],
      wheel: { rim: .266, wf: .285, wr: .345, cal: 0x0f4fa8, cs: 1.05, st: { em: [.02, .06, .22], n: 5, tw: [.10, .22], sw: 1.0, dark: [.03, .031, .034], lite: [.42, .43, .45] } }, mir: [.66, .925, 1.000], cab: { dx: .05, dy: -.19, sz: .98, perde: [1.01, .93, .106], deri: [.022, .036, .070], dikis: [.10, .20, .42] },
      mask(d) {

        const side = G.maskTex(true, c => {
          // arka tekerin onunde egik hava girisi
          F(c, '#00ff00', [[-.50, .735], [-.70, .775], [-.90, .560], [-.88, .400], [-.80, .400]]);
          L(c, '#000018', .007, [[-.30, .23], [-.42, .40], [-.47, .70], [-.40, .85]]);
          const w = [[.74, .838], [-.30, .872], [-.64, .895], [-.30, 1.090, .02, 1.140], [.22, 1.148, .38, 1.085], [.56, 1.00, .76, .850]]; c.strokeStyle = '#00ff80'; c.lineWidth = .026; poly(c, w); c.stroke(); F(c, '#ff00ff', w);
          c.lineCap = 'butt'; L(c, '#000018', .007, [[.78, .82], [.84, .66], [.82, .34, .74, .23], [-.30, .23]]); F(c, '#00003c', [[-.40, .800], [-.16, .806], [-.16, .776], [-.39, .770]]);
          L(c, '#000018', .006, [[1.92, .30], [1.86, .46], [1.80, .60]]); F(c, '#00ff80', [[.96, .52], [.88, .50], [.87, .66], [.93, .68]]); c.fillStyle = '#00ffff'; c.fillRect(-1.0, .1, 1.98, .095);
        });
        const top = G.maskTex(false, c => {
          c.fillStyle = '#000000'; c.fillRect(-2.8, 0, 2.52, 1.2); const [a, h, wa, wh] = d.wind; F(c, '#00ff70', [[a + .08, 0], [a + .06, wa + .06], [a - .05, wa + .07], [h - .01, wh + .025], [h - .035, 0]]); F(c, '#ff00ff', [[a, 0], [a - .035, wa], [h, wh], [h - .02, 0]]);
          // motor kapagi: iki yanda acik menfez, ortada omurga
          for (let i = 0; i < 9; i++) F(c, '#00ff00', [[-.62 - i * .13, .07], [-.70 - i * .13, .07], [-.76 - i * .13, .36 - i * .014], [-.68 - i * .13, .36 - i * .014]]);
          L(c, '#000018', .007, [[1.08, .70], [1.45, .70], [1.75, .62], [1.95, .50]]); L(c, 'rgba(0,0,150,.45)', .020, [[1.10, .16], [1.60, .19], [2.0, .20]]);
        });
        return [side, top];
      },
      front(c, t) {
        mir(c, () => {
          const w = [[.27, .425], [.56, .452], [.84, .455], [.885, .385], [.83, .215], [.36, .185], [.27, .27]]; F(c, BK, w); mesh(c, w, .026, .045, '#191d21'); L(c, '#2b3035', .012, [[.30, .315], [.86, .325]]);
          const h = [[.345, .548], [.60, .566], [.865, .588], [.892, .545], [.86, .497], [.60, .478], [.355, .472]]; lamp(c, h);
          for (let i = 0; i < 3; i++) { const x = .450 + i * .160, y = .508 + i * .014; c.fillStyle = '#050607'; c.fillRect(x - .044, y - .030, .088, .060); const g = c.createLinearGradient(x - .03, y + .02, x + .03, y - .02); g.addColorStop(0, '#c9d4de'); g.addColorStop(.5, '#5d6a76'); g.addColorStop(1, '#1b2228'); c.fillStyle = g; c.fillRect(x - .032, y - .020, .064, .040); }
          F(c, '#0a0b0d', [[0, .170], [.88, .178], [.88, .14], [0, .14]]);
          F(c, '#060709', HORSE);
        });
        c.save(); poly(c, [...HORSE, ...HORSE.slice().reverse().map(p => [-p[0], p[1]])]); c.clip(); c.strokeStyle = '#30353a'; c.lineWidth = .0045; for (let i = -30; i < 30; i++) for (const s of [1, -1]) { c.beginPath(); c.moveTo(i * .026, .2); c.lineTo(i * .026 + s * .45, .65); c.stroke(); } c.restore();
        G.amblem(c, .540, .032);
        frontPlate(c, .212, t);
      },
      fem(c) { mir(c, () => { L(c, '#fff', .010, [[.362, .542], [.60, .558], [.856, .578]]); for (let i = 0; i < 3; i++) { const x = .450 + i * .160, y = .508 + i * .014; c.fillStyle = 'rgb(150,158,172)'; c.fillRect(x - .027, y - .016, .054, .032); } }); },
      rearTex(c, t) {
        c.fillStyle = '#08090a'; c.fillRect(-1, .25, 2, .67);
        mir(c, () => {
          const g = [[0, .735], [.74, .735], [.84, .70], [.86, .50], [.74, .43], [0, .43]]; F(c, '#030404', g); mesh(c, g, .022, .030, '#1d2125'); F(c, '#121417', [[0, .80], [.95, .80], [.95, .92], [0, .92]]); L(c, '#24282c', .006, [[0, .800], [.90, .800]]);
          L(c, '#3a0508', .034, [[.32, .768], [.80, .768], [.868, .745], [.878, .690]]); F(c, '#0c0e10', [[0, .40], [.88, .42], [.88, .25], [0, .25]]);
        });
        plate(c, 0, .600, .52, .112, t); text(c, 'P O Y R A Z', 0, .845, .040); G.amblem(c, .768, .030); F(c, '#101214', [[-.24, .445], [.24, .445], [.20, .275], [-.20, .275]]);
      },
      rem(c) { mir(c, () => { L(c, '#ff1408', .014, [[.32, .768], [.80, .768], [.866, .745], [.876, .695]]); L(c, '#ff1408', .010, [[.40, .735], [.78, .735]]); }); },
      kanat(add) {
        const b = new G.GB(), k = [.022, .023, .026], w = .80, n = 20, f = z => .05 * (z / w) ** 2; for (let i = 0; i < n; i++) { const a = lerp(-w, w, i / n), e = lerp(-w, w, (i + 1) / n), A = f(a), E = f(e); b.quad([-2.17 + A, .014, a], [-2.17 + E, .014, e], [-1.86 + E, .004, e], [-1.86 + A, .004, a], k); b.quad([-2.17 + A, -.014, a], [-2.17 + E, -.014, e], [-2.17 + E, .014, e], [-2.17 + A, .014, a], k); b.quad([-1.86 + A, -.016, a], [-1.86 + E, -.016, e], [-2.17 + E, -.014, e], [-2.17 + A, -.014, a], k); }
        for (const s of [1, -1]) b.box(-1.98, -.24, .42 * s, .10, .24, .022, null, k, null, false); // direkler: kapaliyken govdenin icinde
        const m = G.patch(new T.MeshStandardMaterial({ vertexColors: true, metalness: .4, roughness: .3, side: T.DoubleSide }), { key: 'stdv' }), o = add(b.build(), m); o.position.y = .938; return { spoiler: o, kanat: [.938, .17, -.10, 180, 110] };
      },
      cizgi(D, sh) { // disaridan gorunen parlak cizgiler; kokpit kamerasinda gizlenir
        const al = [.30, .31, .32], cl = catmull(CLINE, 7); // kapi boyunca yukselen cizgi
        for (const s of [1, -1]) for (let i = 0; i < cl.length - 1; i++) { const p = q => [q[0], q[1], (yuzZ(sh, q[0], q[1]) + .004) * s]; D.bar(p(cl[i]), p(cl[i + 1]), .007, al, 7); }
      },
      extra(D, sh) {
        const al = [.10, .105, .11], bl = [.012, .013, .014], hs = catmull(HORSE, 6); for (const s of [1, -1]) for (let i = 0; i < hs.length - 1; i++) { const p = q => [sh.frontX(q[0], q[1]) + .010, q[1], q[0] * s]; D.bar(p(hs[i]), p(hs[i + 1]), .0085, al, 7); }
        G.cita(D, sh, [[.27, .425], [.56, .452], [.84, .455], [.885, .385], [.83, .215], [.36, .185], [.27, .27], [.27, .425]], .0055, bl); G.cita(D, sh, [[.30, .315], [.86, .325]], .006, [.05, .052, .056]);
        for (let i = 0; i < 3; i++) G.kubbe(D, sh, .450 + i * .160, .508 + i * .014, .023, [.16, .18, .21]);
        for (let i = 0; i < 24; i++) { const z = q => Math.sin((q / 24 - .5) * 2.9) * .91, p = q => [sh.frontX(z(q), .17) + .022, .128, z(q)]; D.bar(p(i), p(i + 1), .012, bl, 6); }
        for (const z of [-.62, -.44, -.28, .28, .44, .62]) D.box(-2.06, .16, z, .24, .16, .014, null, bl, null, false); for (const z of [-.095, .095]) pipe(D, sh, z, .362, .062, .055);
      }
    }
  };
  function fin(D, x, y) { const k = [.012, .013, .014], z = .022, a = [x + .11, y + .008, 0], b = [x - .07, y + .052, 0], l = [x - .09, y - .01, z], r = [x - .09, y - .01, -z]; D.quad(a, l, b, b, k); D.quad(r, a, b, b, k); D.quad(l, r, b, b, k); }
  function pipe(D, sh, z, y, R = .036, dis = .015) { const xe = sh.rearX(z, y) - dis, N = 22, ch = [.55, .57, .59], p = (t, r, x) => [x, y + Math.sin(t) * r, z + Math.cos(t) * r]; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832; D.quad(p(a, R, xe + .14), p(b, R, xe + .14), p(b, R, xe), p(a, R, xe), ch); D.quad(p(a, R, xe), p(b, R, xe), p(b, R - .006, xe + .12), p(a, R - .006, xe + .12), [.02, .02, .02]); } }
  function slab(S, x0, y0, x1, y1, w) { const c = [1, 1, 1], n = 10, f = z => .03 * (z / w) ** 2; for (let i = 0; i < n; i++) { const a = lerp(-w, w, i / n), b = lerp(-w, w, (i + 1) / n), A = f(a), B = f(b), q = (x, y, z, d) => [x, y - d, z]; S.quad(q(x1 + A, y1, a, A), q(x1 + B, y1, b, B), q(x0, y0, b, B), q(x0, y0, a, A), c); S.quad(q(x1 + A, y1 - .028, a, A), q(x1 + B, y1 - .028, b, B), q(x1 + B, y1, b, B), q(x1 + A, y1, a, A), c); S.quad(q(x0 - .1, y0 - .05, a, A), q(x0 - .1, y0 - .05, b, B), q(x1 + B, y1 - .028, b, B), q(x1 + A, y1 - .028, a, A), c); } }

  function masks(d) {
    const wb = d.shell.wb, ar = d.shell.wr0 + .034;
    const side = G.maskTex(true, c => {
      if (d.clad) { c.strokeStyle = '#00ff90'; c.lineWidth = .085; for (const x of [wb, -wb]) { c.beginPath(); c.arc(x, d.shell.wr0, ar + .030, -.6, Math.PI + .6); c.stroke(); } c.fillStyle = '#00ff90'; c.fillRect(-wb, .1, wb * 2, .30); c.fillRect(-2.8, .1, 1.3, .40); c.fillRect(1.5, .1, 1.3, .33); }
      c.strokeStyle = d.trim === CR ? '#0000ff' : '#00ff80'; c.lineWidth = .034; poly(c, d.dlo); c.stroke(); c.strokeStyle = '#00ff80'; c.lineWidth = .016; poly(c, d.dlo); c.stroke(); c.fillStyle = '#ff00ff'; c.fill();
      c.fillStyle = '#00ff70'; for (const x of d.pil) F(c, '#00ff70', [[x + .035, d.dy - .02], [x - .035, d.dy - .02], [x - .055, d.dy + .46], [x + .005, d.dy + .46]]);
      // derzler
      c.lineCap = 'butt'; const y = d.dy, f = wb - .50, r = -wb + .40, sill = d.shell.yb[1][1] + .075; if (d.coupe) { const p = d.pil[0]; L(c, '#000018', .007, [[f - .02, y - .005], [f + .025, y - .16], [f + .035, .52, f - .01, sill], [p + .02, sill], [p - .04, sill + .02, p - .05, sill + .10], [p - .07, .66, p - .02, y]]); } else { L(c, '#000018', .007, [[f - .02, y - .005], [f + .025, y - .16], [f + .035, .52, f - .01, sill], [r + .02, sill], [r - .03, .46, r - .08, .60], [r - .15, .78, r - .28, y - .10], [r - .30, y - .03, r - .28, y + .05]]);  L(c, '#000018', .007, [[d.pil[0] - .01, y], [d.pil[0] - .03, .66, d.pil[0] - .005, sill]]); }
      L(c, '#000018', .006, [[wb + .54, .34], [wb + .50, .52], [wb + .46, y - .24]]); L(c, '#000018', .006, [[-wb - .74, y - .16], [-wb - .46, y - .22], [-wb - .37, .62]]); L(c, '#000018', .004, [[-wb - .20, y - .15], [-wb - .34, y - .15], [-wb - .34, y - .03], [-wb - .20, y - .03]], true);
      if (!d.clad) { c.fillStyle = '#00ffff'; c.fillRect(-wb + .36, .1, wb * 2 - .72, sill - .035 - .1); }
      c.fillStyle = '#00003c'; for (const x of d.kol || [d.pil[0] + .14, d.pil[1] + .10]) { c.beginPath(); c.ellipse(x, d.door, .105, .018, .02, 0, 7); c.fill(); }
      // kapi alt karakter cizgisi: hafif golge
      L(c, 'rgba(0,0,150,.45)', .016, [[f - .05, d.door - .055], [-wb - .1, d.door - .015]]);
    });
    const top = G.maskTex(false, c => {
      const [a, h, wa, wh] = d.wind; F(c, '#00ff70', [[a + .10, 0], [a + .08, wa + .05], [a - .05, wa + .06], [h - .01, wh + .025], [h - .035, 0]]); F(c, '#ff00ff', [[a, 0], [a - .035, wa], [h, wh], [h - .02, 0]]);
      c.strokeStyle = '#00ff70'; c.lineWidth = .05; poly(c, d.rear); c.stroke(); c.fillStyle = '#ff00ff'; c.fill();
      const [hb, hf] = d.hood; L(c, '#000018', .007, [[hb - .04, 0], [hb - .04, .66], [hb, .725], [hf - .35, .715], [hf, .62]]); L(c, 'rgba(0,0,190,.35)', .022, [[hb, .42], [hf, .33]]);
      if (d.rear[2][0] > -1.9 && !d.ease) { const x = d.rear[2][0]; L(c, '#000018', .007, [[x - .02, .53], [x - .12, .63], [x - .5, .66]]); }
    }); return [side, top];
  }

  G.buildCar = id => {
    if (id === 'zeybek') return G.buildGT();
    const d = DEF[id], S = G.CARS[id], q = d.shell, R = S.R, root = new T.Group(), body = new T.Group(); root.add(body); const sh = new G.Shell(q, 5);
    const std = o => G.patch(new T.MeshStandardMaterial(o), { key: 'std' + (o.vertexColors ? 'v' : '') + (o.map ? 'm' : '') + (o.emissiveMap ? 'e' : '') });
    const [ms, mt] = (d.mask || masks)(d), paint = G.paintMat(new T.MeshPhysicalMaterial({ color: 0x2b2f33, metalness: .6, roughness: .38, clearcoat: 1, clearcoatRoughness: .035 }), ms, mt, [q.wb, -q.wb, q.wr0 + .034, q.wr0], id, d.cut, d.hat);
    const add = (g, m, p = body, cs = true) => { const o = new T.Mesh(g, m); o.castShadow = cs; p.add(o); return o; };
    add(sh.build(110, 40), paint); const green = add(sh.buildGreen(d.ease ? 100 : 80, d.ease), paint);
    // on ve arka yuz
    const mk = (y, dr, em) => { const t = new T.CanvasTexture(face(y, 2048, c => dr(c, S.plaka))), e = new T.CanvasTexture(face(y, 1024, em, '#000')); t.colorSpace = e.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return std({ map: t, emissiveMap: e, emissive: 0xffffff, emissiveIntensity: 2, transparent: true, roughness: .2, metalness: .1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); };
    mercek = []; const fm = mk(d.FY, d.front, d.fem), LZ = mercek.slice(0, mercek.length / 2), rm = mk(d.RY, d.rearTex, d.rem); add(sh.drape(true, .004, d.FY[0], d.FY[1], 40, 72), fm, body, false).renderOrder = 1; add(sh.drape(false, .004, d.RY[0], d.RY[1], 44, 72), rm, body, false).renderOrder = 1;
    // detaylar
    let LPm = null; const D = new G.GB(), P = new G.GB(), K = new G.GB(), dk = [.009, .009, .010], y0 = q.yb[1][1], ar = q.wr0 + .040;
    { const xa = sh.rearX(.3, y0 + .10) + .14, xb = sh.frontX(.3, y0 + .10) - .14; K.box((xa + xb) / 2, y0 - .01, 0, xb - xa, .09, 1.24, null, dk, null, false); } for (const wx of q.wheels) { K.box(wx, .20, 0, .84, d.kutu || .52, 1.0, null, [.006, .006, .006], null, false); for (const s of [1, -1]) { const N = 18; for (let i = 0; i < N; i++) { const a = -.35 + i / N * 3.84, b = -.35 + (i + 1) / N * 3.84, p = (t, z) => [wx + Math.cos(t) * ar, q.wr0 + Math.sin(t) * ar, z * s]; K.quad(p(a, .49), p(b, .49), p(b, S.hw - .055), p(a, S.hw - .055), [.004, .004, .0045]); } } }
    { const GL = new G.GB(), LP = new G.GB(), SI = new G.GB(); for (const [z, y, r] of LZ) G.kubbe(GL, sh, z, y, r); if (!GL.empty) add(GL.build(), std({ vertexColors: true, metalness: .9, roughness: .05, side: T.DoubleSide }), body, false);
      for (const wx of q.wheels) G.dudak(d.lipK ? SI : LP, sh, wx, q.wr0, q.wr0 + .034, d.lipK ? [.016, .017, .018] : [1, 1, 1], d.lipK ? .012 : .008, d.lipK ? .050 : .034); if (!LP.empty) LPm = LP;
      G.silecek(SI, sh, d.wind[0] - .02); add(SI.build(), std({ vertexColors: true, metalness: .05, roughness: .65, side: T.DoubleSide }), green, false); }
    if (d.cizgi) { const C = new G.GB(); d.cizgi(C, sh); add(C.build(), std({ vertexColors: true, metalness: .5, roughness: .32, side: T.DoubleSide }), green); }
    d.extra(D, sh, P); { const m = std({ vertexColors: true, metalness: 0, roughness: 1, side: T.DoubleSide }); add(K.build(), m); m.userData.mat = true; } add(D.build(), std({ vertexColors: true, metalness: .5, roughness: .32, side: T.DoubleSide }));
    const plain = G.patch(paint.clone(), { key: 'boyaduz' }), ds = paint.clone(); ds.side = T.DoubleSide; G.patch(ds, { key: 'boyaduz' }); if (!P.empty) add(P.build(), ds); if (LPm) add(LPm.build(), ds);
    // aynalar, kapi kollari
    const mg = new T.SphereGeometry(1, 20, 14); { const p = mg.attributes.position, f = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e); for (let i = 0; i < p.count; i++) { let x = f(p.getX(i), .8), y = f(p.getY(i), .75), z = f(p.getZ(i), .75); if (x < 0) x *= .45; p.setXYZ(i, x * .10, y * .070 * (1 - z * .10), z * .100); } mg.computeVertexNormals(); }
    const [mx, my, mz] = d.mir; for (const s of [1, -1]) { const m = add(mg, plain); m.position.set(mx, my, mz * s); m.scale.z = s; const st = new G.GB(); st.bar([mx + .03, my - .065, (mz - .17) * s], [mx, my - .035, (mz - .05) * s], .020, dk, 6); { const a = G.aynaCam(.053, .080, s < 0 ? 1.0 : .30, s < 0 ? .70 : 0, std); a.position.set(mx - .049, my, mz * s); body.add(a); (root.userData.aynalar = root.userData.aynalar || []).push(a); } G.sinyal(st, mx, my, mz, .10, .10, s); add(st.build(), std({ vertexColors: true, metalness: .9, roughness: .06, side: T.DoubleSide }), body, false);
      for (const x of d.kol || [d.pil[0] + .14, d.pil[1] + .10]) { const h = add(mg, plain, body, false), se = sh.section(x); h.scale.set(.98, .19, .24); h.position.set(x, d.door + .002, (sh.halfAt(se, d.door) + .003) * s); } }
    const w = d.wheel, wheels = G.addWheels(root, std, Object.assign({ wb: q.wb, R, tf: S.tf - .005, tr: S.tr - .005, cal: 0x55585b, cs: .82 }, w)), cab = G.addCabin(root, body, std, add, d.cab), ao = G.addAO(root, S.boy, S.hw, S.cx);
    Object.assign(root.userData, { R, body, wheels, paint: [paint, plain, ds], front: fm, rear: rm, green, cab, ao, sp: 0 }, d.kanat ? d.kanat(add, std) : null);
    root.userData.setColor = i => { const [, c, m] = G.COLORS[i]; for (const p of root.userData.paint) { p.color.setHex(c); p.metalness = m; } };
    root.traverse(o => { if (o.material && o.material.isMeshStandardMaterial) o.material.envMapIntensity = o.material.userData.mat ? .15 : 1.25; }); root.userData.setColor(S.renk); return root;
  };
})();
