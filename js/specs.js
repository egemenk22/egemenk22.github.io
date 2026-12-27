// Araclarin teknik degerleri. Fabrika verileri; oranlar ve lastik degerleri olculen performansa gore ayarlandi.
(function () {
  const G = window.G, C = G.curve;
  // m: surucu dahil kutle, a/b: agirlik merkezinin on/arka aksa uzakligi, tq: tam yuk torku, dolu: turbosuz pay
  const CARS = G.CARS = {
    zeybek: {
      ad: 'Zeybek GT', tam: 'Zeybek GT 3.0 Turbo', plaka: '35 YP 350', guc: '435 hp', cekis: 'dört çeker', renk: 0,
      m: 2120, h: .53, Ix: 780, Iy: 3500, Iz: 3750, L: 2.951, a: 1.36, b: 1.591, tf: .83, tr: .84, R: .36, Iw: 1.7,
      gears: [5.35, 3.24, 2.25, 1.64, 1.21, 1.0, .86, .72, .60], rev: -4.80, fin: 3.27, eff: .955, idle: 720, red: 6650, vmax: 285 / 3.6, CdA: .775, Ie: .165,
      tq: C([[0, 150], [700, 230], [1200, 370], [1800, 520], [5600, 520], [6100, 501], [6500, 460], [6800, 380]]), tmax: 520, tbase: .60, lag: .30, elec: 130, disp: 3.0,
      awd: true, rs: 1, muF: 1.11, muR: 1.155, sert: 1, vites: 1, boy: 5.05, hw: .97, cx: -.135, modlar: ['Konfor', 'Sport', 'Sport+'],
      goz: [-.30, 1.175, -.36], kaput: [.95, 1.13], pops: 1, rmax: 7,
      motor: { sira: [1, 5, 3, 6, 2, 4], kol: 3, ayri: .12, boru: [2.9, 3.0], fark: .05, form: [[95, 1.2, 4], [215, 1.6, 5], [480, 1.8, 5], [1150, 1.4, 4]], tiz: 1.05, hisir: .55, sert: 1.7, ses: 1, tur: .9, isl: .7, bov: .9 }
    },
    poyraz: {
      ad: 'Poyraz X', tam: 'Poyraz X 8.0 Turbo', plaka: '35 EK 350', guc: '1500 hp', cekis: 'dört çeker', renk: 6,
      m: 2070, h: .44, Ix: 760, Iy: 3000, Iz: 3300, L: 2.711, a: 1.52, b: 1.191, tf: .855, tr: .835, R: .35, Iw: 2.0,
      gears: [2.87, 2.20, 1.72, 1.38, 1.11, .90, .73], rev: -2.9, fin: 2.8, eff: .95, idle: 750, red: 6800, vmax: 420 / 3.6, CdA: .74, Ie: .34,
      tq: C([[0, 300], [800, 650], [1500, 1250], [2000, 1600], [6000, 1600], [6700, 1572], [6900, 1300]]), tmax: 1600, tbase: .62, lag: .22, elec: 0, disp: 8.0,
      awd: true, rs: 0, fb: .22, kal: 1500, muF: 1.34, muR: 1.40, sert: 1.25, vites: .75, fren: 1.45, bas: .45, boy: 4.544, hw: 1.019, cx: .055, modlar: ['Normal', 'Otoban', 'Pist'],
      goz: [-.25, .985, -.36], kaput: [.95, .985], pops: .45, rmax: 7,
      motor: { sira: [1, 14, 9, 4, 7, 12, 15, 6, 13, 8, 3, 16, 11, 2, 5, 10], kol: 8, ayri: .22, boru: [2.1, 2.28], fark: .06, form: [[68, 1, 5], [140, 1.2, 5], [320, 1.4, 5], [820, 1.1, 6]], tiz: .95, hisir: 1.0, sert: 1.8, ses: 1.15, tur: 2.4, isl: .8, bov: 2.6 }
    },
    kordon: {
      ad: 'Kordon Coupe', tam: 'Kordon Coupe 2.0 Turbo', plaka: '35 YP 196', guc: '265 hp', cekis: 'dört çeker', renk: 1,
      m: 1635, h: .51, Ix: 560, Iy: 2550, Iz: 2750, L: 2.764, a: 1.24, b: 1.524, tf: .795, tr: .79, R: .33, Iw: 1.25,
      gears: [3.19, 2.19, 1.52, 1.06, .74, .56, .43], rev: -2.75, fin: 4.27, eff: .95, idle: 750, red: 6600, vmax: 250 / 3.6, CdA: .60, Ie: .15,
      tq: C([[0, 120], [900, 210], [1600, 370], [4500, 370], [5250, 355], [6300, 295], [6700, 240]]), tmax: 370, tbase: .66, lag: .22, elec: 40, disp: 2.0,
      awd: true, rs: 0, fb: .45, muF: 1.08, muR: 1.11, sert: .98, vites: .8, boy: 4.673, hw: .923, cx: -.07, modlar: ['Eko', 'Konfor', 'Dinamik'],
      goz: [-.32, 1.140, -.36], kaput: [.93, 1.10], pops: .35, rmax: 7,
      motor: { sira: [1, 3, 4, 2], kol: 9, ayri: 0, boru: [3.1, 3.1], fark: .07, form: [[88, 1.2, 4], [180, 1.5, 6], [430, 1.8, 5], [1050, 1.5, 3]], tiz: .85, hisir: .48, sert: 1.6, ses: .82, tur: .8, isl: .6, bov: .8 }
    },
    meltem: {
      ad: 'Meltem Sedan', tam: 'Meltem Sedan 1.5 Turbo', plaka: '09 ADK 900', guc: '150 hp', cekis: 'önden çekiş', renk: 3,
      m: 1400, h: .53, Ix: 480, Iy: 2150, Iz: 2350, L: 2.636, a: 1.08, b: 1.556, tf: .775, tr: .765, R: .318, Iw: 1.05,
      gears: [3.77, 2.27, 1.53, 1.12, .86, .69, .55], rev: -3.9, fin: 4.2, eff: .97, idle: 760, red: 6400, vmax: 231 / 3.6, CdA: .56, Ie: .13,
      tq: C([[0, 90], [900, 140], [1500, 250], [3500, 250], [5000, 210], [6000, 175], [6500, 140]]), tmax: 250, tbase: .70, lag: .20, elec: 35, disp: 1.5,
      muF: 1.02, muR: 1.05, sert: .92, vites: .85, boy: 4.495, hw: .908, cx: -.058, modlar: ['Eko', 'Konfor', 'Dinamik'],
      goz: [-.28, 1.165, -.36], kaput: [.90, 1.12], rmax: 7,
      motor: { sira: [1, 3, 4, 2], kol: 9, ayri: 0, boru: [3.6, 3.6], fark: .06, form: [[80, 1.2, 4], [155, 1.5, 6], [340, 1.8, 2]], tiz: .60, hisir: .35, sert: 1.2, ses: .62, tur: .5, isl: .5, bov: .35 }
    },
    kumru: {
      ad: 'Kumru Cross', tam: 'Kumru Cross 1.0 Turbo', plaka: '35 MNE 350', guc: '115 hp', cekis: 'önden çekiş', renk: 4,
      m: 1345, h: .61, Ix: 520, Iy: 1950, Iz: 2100, L: 2.551, a: 1.02, b: 1.531, tf: .765, tr: .755, R: .329, Iw: 1.1,
      gears: [3.77, 2.27, 1.53, 1.13, .87, .70, .57], rev: -3.8, fin: 4.9, eff: .985, idle: 800, red: 6300, vmax: 193 / 3.6, CdA: .74, Ie: .11,
      tq: C([[0, 65], [900, 100], [2000, 200], [3500, 200], [5000, 162], [5500, 148], [6300, 110]]), tmax: 200, tbase: .68, lag: .24, elec: 0, disp: 1.0,
      muF: .96, muR: .98, sert: .86, vites: .95, boy: 4.127, hw: .88, cx: .05, modlar: ['Eko', 'Normal', 'Sport'],
      goz: [-.26, 1.31, -.36], kaput: [.90, 1.24], rmax: 7,
      motor: { sira: [1, 2, 3], kol: 9, ayri: 0, boru: [3.2, 3.2], fark: .13, form: [[105, 1.3, 5], [190, 1.6, 6], [420, 1.6, 4]], tiz: .70, hisir: .42, sert: 1.45, ses: .66, tur: .6, isl: .5, bov: .35 }
    }
  };
  for (const [k, S] of Object.entries(CARS)) { S.id = k; S.q = S.m / 2120; S.tb = S.m * S.R / (2120 * .36); S.N = S.m * 9.81 / 4; S.kt = S.tmax / 520; S.cgx = S.L / 2 - S.a; }
})();
