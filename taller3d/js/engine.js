// Motor de auto en línea. Marco local: cigüeñal sobre X, +X distribución, -X volante, +Z admisión, -Z escape.
import { MAT as M, V, lerp, cyl, box, sph, torus, lathe, tube, rod, ext, circle, gear, spring, belt } from './kit.js';
const RX = [0, Math.PI / 2, 0], PI = Math.PI;

export function carEngine(b, e) {
  const n = e.n || 4, sp = e.sp || .088, L = n * sp + .05, x0 = -(n - 1) * sp / 2, xi = i => x0 + i * sp, R = .043, fx = L / 2, W = {};
  const bolts = (list, r = .006, h = .012, mat = M.steel, a = 'y') => list.forEach(p => b.add(cyl(r, r, h, a, 6), mat, p));

  b.part('block', { ex: [0, 0, 0], lay: 4 });
  b.add(box(L, .17, .2, .012), M.cast, [0, .135, 0]).add(box(L - .01, .1, .23, .02), M.cast, [0, .01, 0]);
  for (let i = 0; i < n; i++) { b.add(cyl(R + .012, R + .012, .16, 'y', 26), M.cast, [xi(i), .135, .068]).add(cyl(R + .012, R + .012, .16, 'y', 26), M.cast, [xi(i), .135, -.068]); b.add(cyl(R + .003, R + .003, .003, 'y', 28), M.dsteel, [xi(i), .2215, 0]); }
  for (let i = 0; i <= n; i++) b.add(box(.008, .16, .235, .003), M.cast, [x0 - sp / 2 + i * sp, .09, 0]);
  for (let i = 0; i < n; i++) b.add(cyl(.014, .014, .006, 'z', 16), M.brass, [xi(i), .1, .117]);

  b.part('ciguenal', { ex: [0, -.24, 0], lay: 5 });
  b.node({ kind: 'spin', pivot: [0, 0, 0], axis: [1, 0, 0], rate: 1 }, () => {
    b.add(cyl(.025, .025, L + .08, 'x', 24), M.steel);
    for (let i = 0; i < n; i++) {
      const s = (n === 4 ? [1, -1, -1, 1][i] : 0), a = n === 4 ? (s > 0 ? 0 : PI) : i * 2 * PI / 3, cy = Math.cos(a) * .04, cz = Math.sin(a) * .04;
      b.add(cyl(.021, .021, .03, 'x', 20), M.chrome, [xi(i), cy, cz]);
      for (const k of [-1, 1]) b.add(ext([[-.022, .058], [.022, .058], [.034, 0], [.05, -.03], [.03, -.058], [-.03, -.058], [-.05, -.03], [-.034, 0]], .012, .002), M.dsteel, [xi(i) + k * .022, 0, 0], [a, PI / 2, 0]);
    }
    b.add(cyl(.062, .062, .022, 'x', 36), M.iron, [fx + .055, 0, 0]).add(cyl(.05, .05, .026, 'x', 30), M.rubber, [fx + .055, 0, 0]).add(cyl(.013, .013, .012, 'x', 6), M.zinc, [fx + .073, 0, 0]);
    b.add(cyl(.128, .128, .02, 'x', 48), M.iron, [-fx - .025, 0, 0]).add(gear(.128, 80, .006, .012, .11), M.steel, [-fx - .025, 0, 0], RX);
  });

  b.part('pistones', { ex: [0, .22, 0], lay: 5 });
  for (let i = 0; i < n; i++) {
    const ph = n === 4 ? [0, PI, PI, 0][i] : i * 2 * PI / 3;
    b.node({ kind: 'slide', pivot: [xi(i), .165, 0], axis: [0, 1, 0], amp: .038, phase: ph }, () => {
      b.add(lathe([[0, .026], [R - .004, .026], [R - .001, .023], [R - .001, .018], [R - .004, .017], [R - .004, .015], [R - .001, .014], [R - .001, .01], [R - .004, .009], [R - .004, .007], [R - .001, .006], [R - .001, -.028], [R - .005, -.028], [R - .005, .004], [0, .004]], 'y', 32), M.alu, [xi(i), .165, 0]);
      b.add(cyl(.009, .009, .07, 'z', 14), M.chrome, [xi(i), .152, 0]).add(box(.016, .1, .022, .004), M.dsteel, [xi(i), .1, 0]).add(torus(.026, .008, 'x', 24, 8), M.dsteel, [xi(i), .042, 0]);
    });
  }

  b.part('culata', { ex: [0, .5, 0], lay: 4 });
  b.add(box(L, .09, .21, .01), M.alu, [0, .272, 0]).add(box(L - .004, .004, .2), M.dsteel, [0, .225, 0]);
  for (let i = 0; i < n; i++) b.add(cyl(.022, .024, .03, 'z', 20), M.alu, [xi(i), .265, .115]).add(cyl(.02, .022, .03, 'z', 20), M.cast, [xi(i), .26, -.115]);
  bolts(Array.from({ length: (n + 1) * 2 }, (_, i) => [x0 - sp / 2 + (i >> 1) * sp * (n * sp) / (n * sp), .32, i % 2 ? .085 : -.085]));

  b.part('valvulas', { ex: [0, .72, 0], lay: 5 });
  for (const s of [-1, 1]) {
    b.node({ kind: 'spin', pivot: [0, .345, s * .055], axis: [1, 0, 0], rate: .5 }, () => {
      b.add(cyl(.011, .011, L + .02, 'x', 18), M.steel, [0, .345, s * .055]);
      for (let i = 0; i < n * 2; i++) { const a = (i >> 1) * PI / 2 * (s > 0 ? 1 : -1); b.add(cyl(.016, .016, .013, 'x', 20), M.chrome, [x0 - sp * .22 + (i >> 1) * sp + (i % 2) * sp * .44, .345 + Math.cos(a) * .006, s * .055 + Math.sin(a) * .006]); }
      b.add(gear(.045, 32, .004, .014, .012), M.dsteel, [fx + .018, .345, s * .055], RX);
    });
    for (let i = 0; i < n * 2; i++) { const x = x0 - sp * .22 + (i >> 1) * sp + (i % 2) * sp * .44; b.add(spring(.011, .036, 5, .0018), M.steel, [x, .303, s * .055]).add(cyl(.003, .003, .1, 'y', 8), M.steel, [x, .278, s * .05]).add(cyl(.016, .004, .01, 'y', 18), M.hot, [x, .232, s * .048]); }
  }

  b.part('tapa_valvulas', { ex: [0, .98, 0], lay: 3 });
  b.add(box(L + .005, .055, .2, .02), e.cover || M.plastic, [0, .355, 0]).add(box(L * .8, .018, .07, .008), M.gloss, [0, .388, 0]);
  b.add(cyl(.024, .024, .024, 'y', 20), M.yellow, [fx - .06, .394, -.06]).add(box(.03, .01, .008, .002), M.yellow, [fx - .06, .41, -.06]);
  bolts(Array.from({ length: 8 }, (_, i) => [lerp(-L / 2 + .02, L / 2 - .02, (i % 4) / 3), .385, i < 4 ? .088 : -.088]), .005, .01);
  b.add(rod([-fx + .06, .3, -.12], [-fx + .06, .4, -.12], .004), M.steel).add(torus(.011, .003, 'z', 16, 6), M.yellow, [-fx + .06, .412, -.12]);

  if (!e.diesel) {
    b.part('bobinas', { ex: [0, 1.28, 0], lay: 2 });
    for (let i = 0; i < n; i++) b.add(box(.034, .028, .052, .006), M.gloss, [xi(i), .412, .012]).add(cyl(.011, .011, .07, 'y', 14), M.rubber, [xi(i), .37, 0]).add(box(.02, .014, .02, .003), M.grey, [xi(i), .416, .046]);
    b.part('bujias', { ex: [0, 1.12, 0], lay: 3 });
    for (let i = 0; i < n; i++) spark(b, [xi(i), .305, 0]);
  } else {
    b.part('calentadores', { ex: [0, .72, .28], lay: 3 });
    for (let i = 0; i < n; i++) b.add(cyl(.004, .003, .06, 'y', 10), M.hot, [xi(i) + .02, .25, .075]).add(cyl(.007, .007, .02, 'y', 6), M.zinc, [xi(i) + .02, .288, .075]).add(cyl(.004, .004, .02, 'y', 8), M.brass, [xi(i) + .02, .305, .075]);
  }

  b.part('inyectores', { ex: [0, 1.1, .3], lay: 3 });
  b.add(rod([-L / 2 + .02, .4, .125], [L / 2 - .02, .4, .125], .012), M.steel);
  for (let i = 0; i < n; i++) b.add(cyl(.006, .009, .03, 'y', 14), M.steel, [xi(i), .315, .11], [.35, 0, 0]).add(cyl(.011, .011, .034, 'y', 16), e.diesel ? M.dsteel : M.green, [xi(i), .347, .12], [.35, 0, 0]).add(box(.018, .018, .02, .003), M.plastic, [xi(i), .355, .136]);
  W.rail = b.world([-L / 2, .4, .125]);

  b.part('admision', { ex: [0, .55, .55], lay: 3 });
  for (let i = 0; i < n; i++) b.add(tube([[xi(i), .265, .13], [xi(i), .27, .19], [xi(i) * .95, .32, .235], [xi(i) * .9, .37, .23]], .019), M.plastic);
  b.add(box(L * .95, .085, .09, .035), M.plastic, [0, .385, .235]);
  for (let i = 0; i < 5; i++) b.add(box(.005, .09, .095, .002), M.plastic, [lerp(-L * .36, L * .36, i / 4), .385, .235]);
  b.part('cuerpo_acel', { ex: [-.3, .6, .55], lay: 3 });
  b.add(cyl(.034, .034, .05, 'x', 28), M.alu, [-L * .475 - .03, .385, .235]).add(box(.045, .05, .05, .008), M.plastic, [-L * .475 - .03, .385, .285]).add(cyl(.029, .029, .003, 'x', 24), M.brass, [-L * .475 - .03, .385, .235], [0, 0, .4]);
  W.throttle = b.world([-L * .475 - .055, .385, .235]);

  b.part('multiple_escape', { ex: [0, .2, -.55], lay: 3 });
  for (let i = 0; i < n; i++) b.add(tube([[xi(i), .26, -.12], [xi(i), .255, -.17], [xi(i) * .6, .19, -.2], [xi(i) * .15, .1, -.2]], .018), M.hot);
  b.add(cyl(.03, .036, .05, 'y', 24), M.hot, [0, .075, -.2]).add(box(L * .95, .04, .01, .003), M.hot, [0, .26, -.125]);
  W.collector = b.world([0, .05, -.2]);

  if (e.turbo) {
    b.part('turbo', { ex: [.12, .45, -.75], lay: 3 });
    b.add(torus(.042, .02, 'x', 32, 12), M.iron, [-.03, .06, -.27]).add(cyl(.05, .05, .03, 'x', 28), M.iron, [-.03, .06, -.27]).add(cyl(.02, .02, .06, 'x', 18), M.cast, [.02, .06, -.27]);
    b.add(torus(.044, .022, 'x', 32, 12), M.alu, [.07, .06, -.27]).add(cyl(.052, .052, .03, 'x', 28), M.alu, [.07, .06, -.27]).add(cyl(.03, .034, .04, 'x', 24, true), M.alu, [.105, .06, -.27]);
    b.node({ kind: 'spin', pivot: [.115, .06, -.27], axis: [1, 0, 0], rate: 4 }, () => { for (let i = 0; i < 8; i++) b.add(box(.012, .026, .002), M.chrome, [.118, .06, -.27], [i * PI / 4, 0, 0]); });
    b.add(cyl(.018, .018, .05, 'y', 16), M.steel, [.05, .13, -.3]);
    W.turboOut = b.world([.07, .12, -.27]); W.turboIn = b.world([.13, .06, -.27]);
  }

  b.part('carter', { ex: [0, -.55, 0], lay: 4 });
  b.add(ext([[-L / 2, -.04], [L / 2, -.04], [L / 2, -.09], [L * .1, -.1], [0, -.165], [-L / 2 + .015, -.165], [-L / 2, -.12]], .2, .012), M.dsteel).add(box(L + .01, .008, .235, .003), M.dsteel, [0, -.042, 0]).add(cyl(.012, .012, .014, 'z', 6), M.brass, [-L * .25, -.13, -.105]);
  b.part('filtro_aceite', { ex: [.1, -.3, -.45], lay: 2 });
  b.add(cyl(.036, .036, .085, 'z', 28), M.blue, [fx - .1, .0, -.17]).add(cyl(.038, .038, .006, 'z', 28), M.dsteel, [fx - .1, .0, -.128]);
  for (let i = 0; i < 10; i++) b.add(box(.008, .004, .02), M.blue, [fx - .1 + Math.cos(i * PI / 5) * .036, Math.sin(i * PI / 5) * .036, -.2], [0, 0, i * PI / 5]);

  // Distribución: piñones + correa/cadena + tapa
  b.part('distribucion', { ex: [.4, .25, 0], lay: 3 });
  const dp = [[0, .0, .03], [-.055, .345, .047], [.055, .345, .047]];
  b.add(belt(dp, .016, .004), e.diesel ? M.dsteel : M.rubber, [fx + .018, 0, 0], RX).add(cyl(.018, .018, .02, 'x', 20), M.steel, [fx + .018, .17, .062]).add(gear(.026, 20, .004, .014), M.dsteel, [fx + .018, 0, 0], RX);
  b.add(ext([[-.1, -.04], [.1, -.04], [.085, .15], [.115, .33], [.1, .4], [-.1, .4], [-.115, .33], [-.085, .15]], .012, .005), M.plastic, [fx + .036, 0, 0], RX);

  // Correa de accesorios
  const ax = fx + .058, alt = [.0, .16, -.185], wp = [0, .13, .0];
  b.part('correa_acc', { ex: [.7, .1, 0], lay: 2 });
  b.add(belt([[0, 0, .058], [.185, .16, .028], [0, .13, .045], [.15, -.02, .045]], .02, .004), M.rubber, [ax, 0, 0], RX).add(cyl(.022, .022, .022, 'x', 20), M.steel, [ax, .06, -.115]);
  b.part('bomba_agua', { ex: [.55, .15, .1], lay: 3 });
  b.add(cyl(.045, .045, .02, 'x', 30), M.dsteel, [ax, wp[1], wp[2]]).add(cyl(.05, .04, .035, 'x', 26), M.alu, [ax - .026, wp[1], wp[2]]);
  for (let i = 0; i < 6; i++) b.add(box(.012, .03, .003), M.steel, [ax - .05, wp[1] + Math.cos(i * PI / 3) * .018, Math.sin(i * PI / 3) * .018], [i * PI / 3, 0, 0]);
  b.part('alternador', { ex: [.35, .25, -.6], lay: 3 });
  const A = [ax - .075, alt[1], alt[2]];
  b.add(cyl(.062, .062, .05, 'x', 30), M.alu, A).add(cyl(.055, .06, .022, 'x', 30), M.alu, [A[0] + .036, A[1], A[2]]).add(cyl(.06, .05, .03, 'x', 30), M.cast, [A[0] - .04, A[1], A[2]]).add(cyl(.028, .028, .024, 'x', 24), M.dsteel, [ax, A[1], A[2]]);
  for (let i = 0; i < 12; i++) b.add(box(.05, .004, .012), M.copper, [A[0], A[1] + Math.cos(i * PI / 6) * .061, A[2] + Math.sin(i * PI / 6) * .061], [i * PI / 6, 0, 0]);
  b.add(cyl(.004, .004, .02, 'x', 8), M.copper, [A[0] - .062, A[1] + .03, A[2]]);
  W.alt = b.world(A);
  b.part('compresor_ac', { ex: [.35, -.25, -.55], lay: 3 });
  b.add(cyl(.048, .052, .12, 'x', 28), M.cast, [ax - .09, -.02, -.15]).add(cyl(.045, .045, .024, 'x', 28), M.dsteel, [ax, -.02, -.15]);

  b.part('termostato', { ex: [-.35, .55, .2], lay: 3 });
  b.add(cyl(.026, .026, .03, 'x', 22), M.alu, [-fx - .012, .29, .05]).add(rod([-fx - .02, .29, .05], [-fx - .055, .32, .05], .016), M.alu).add(cyl(.02, .02, .008, 'x', 20), M.brass, [-fx - .03, .295, .05]);
  W.thermo = b.world([-fx - .055, .32, .05]); W.pump = b.world([fx - .02, .1, .1]);

  b.part('arrancador', { ex: [-.3, .1, .6], lay: 3 });
  b.add(cyl(.036, .036, .1, 'x', 26), M.dsteel, [-fx + .05, .02, .165]).add(cyl(.028, .036, .035, 'x', 24), M.alu, [-fx - .015, .02, .165]).add(cyl(.019, .019, .075, 'x', 18), M.dsteel, [-fx + .04, .072, .165]).add(cyl(.004, .004, .02, 'x', 8), M.copper, [-fx + .085, .08, .165]).add(gear(.012, 10, .004, .016), M.steel, [-fx - .03, .02, .15], RX);
  W.starter = b.world([-fx + .09, .08, .165]);

  if (e.diesel) {
    b.part('bomba_alta', { ex: [.35, .35, .6], lay: 3 });
    b.add(cyl(.04, .04, .06, 'x', 24), M.alu, [fx - .06, .16, .16]).add(cyl(.02, .024, .05, 'y', 16), M.alu, [fx - .06, .21, .16]).add(tube([[fx - .06, .23, .16], [fx - .08, .33, .16], [fx - .1, .39, .125]], .004), M.steel);
  }
  // Embrague
  b.part('embrague', { ex: [-.3, 0, 0], lay: 5 });
  b.add(cyl(.11, .11, .006, 'x', 40), M.hot, [-fx - .043, 0, 0]).add(cyl(.032, .032, .016, 'x', 24), M.steel, [-fx - .046, 0, 0]);
  for (let i = 0; i < 6; i++) b.add(spring(.009, .032, 5, .003), M.blue, [-fx - .045, Math.cos(i * PI / 3) * .05, Math.sin(i * PI / 3) * .05], [i * PI / 3 + PI / 2, 0, 0]);
  b.add(lathe([[.04, .02], [.09, .012], [.118, .0], [.118, -.012], [.105, -.012], [.08, .002], [.04, .012]], 'x', 40), M.iron, [-fx - .06, 0, 0], [0, PI, 0]);
  for (let i = 0; i < 16; i++) b.add(box(.003, .05, .008), M.steel, [-fx - .076, Math.cos(i * PI / 8) * .052, Math.sin(i * PI / 8) * .052], [i * PI / 8, 0, 0]);
  b.add(torus(.022, .008, 'x', 26, 10), M.chrome, [-fx - .092, 0, 0]);

  // Caja
  const gx = -fx - .03, gl = e.gl || .3;
  b.part('caja', { ex: e.longi ? [-.75, 0, 0] : [-.62, 0, 0], lay: 4 });
  b.add(lathe([[.0, 0], [.145, 0], [.145, -.012], [.13, -.05], [.105, -.1], [.095, -gl * .75], [.08, -gl], [0, -gl]], 'x', 36), M.alu, [gx, .005, 0]);
  for (let i = 0; i < 7; i++) b.add(box(gl * .7, .19, .006, .002), M.alu, [gx - gl * .52, .005, 0], [i * PI / 7, 0, 0]);
  for (let i = 0; i < 9; i++) b.add(cyl(.007, .007, .016, 'x', 6), M.steel, [gx + .004, .005 + Math.cos(i * 2 * PI / 9) * .137, Math.sin(i * 2 * PI / 9) * .137]);
  b.add(box(.06, .05, .08, .01), M.alu, [gx - gl * .5, .115, 0]).add(cyl(.01, .01, .05, 'y', 12), M.steel, [gx - gl * .5, .155, 0]);
  if (!e.longi) { b.add(cyl(.095, .095, .12, 'x', 32), M.alu, [gx - .11, -.065, .12]).add(cyl(.04, .04, .19, 'x', 24), M.alu, [gx - .11, -.065, .12]); W.diffR = b.world([gx - .01, -.065, .12]); W.diffL = b.world([gx - .21, -.065, .12]); }
  W.gearEnd = b.world([gx - gl, .005, 0]);
  b.add(cyl(.01, .01, .012, 'z', 6), M.brass, [gx - gl * .4, -.09, -.05]);
  return W;
}

export function spark(b, [x, y, z], r) {
  b.at([x, y, z], () => {
    b.add(cyl(.0048, .0048, .02, 'y', 14), M.steel, [0, -.032, 0]).add(cyl(.0085, .0085, .01, 'y', 6), M.steel, [0, -.017, 0]).add(cyl(.0075, .0075, .004, 'y', 16), M.steel, [0, -.01, 0]);
    b.add(cyl(.0062, .0046, .032, 'y', 16), M.white, [0, .007, 0]).add(cyl(.003, .003, .008, 'y', 10), M.steel, [0, .027, 0]).add(cyl(.0012, .0012, .005, 'y', 8), M.brass, [0, -.044, 0]).add(tube([[.004, -.042, 0], [.004, -.05, 0], [.0, -.0505, 0]], .0011, false, 8), M.steel);
  }, r);
}

export function wheel(b, w) {
  // Rueda en el origen, eje Z; +Z hacia afuera
  const { R, W, r, style = 5, rim = M.alloy } = w, h = W / 2;
  b.add(lathe([[r, -h * .82], [r + .012, -h * .98], [lerp(r, R, .5), -h * 1.06], [R - .022, -h * .98], [R - .006, -h * .82], [R, -h * .5], [R, h * .5], [R - .006, h * .82], [R - .022, h * .98], [lerp(r, R, .5), h * 1.06], [r + .012, h * .98], [r, h * .82]].reverse(), 'z', 64), M.tyre);
  const nB = Math.round(R * 190);
  for (let i = 0; i < nB; i++) { const a = i / nB * 2 * PI; for (const [o, ww, t] of [[-.68, .3, .25], [-.22, .3, -.25], [.22, .3, .25], [.68, .3, -.25]]) b.add(box(2 * PI * R / nB * .7, .009, h * ww * 1.1), M.tyre, [Math.cos(a) * (R - (Math.abs(o) > .5 ? .002 : 0)), Math.sin(a) * (R - (Math.abs(o) > .5 ? .002 : 0)), o * h], [0, t, a + PI / 2]); }
  const rr = r + .006;
  b.add(lathe([[rr - .012, -h * .85], [rr + .008, -h * .9], [rr, -h * .8], [rr - .018, -h * .5], [rr - .022, h * .3], [rr - .006, h * .78], [rr + .01, h * .86], [rr + .006, h * .9], [rr - .012, h * .82], [rr - .03, h * .3], [rr - .03, -h * .5]].reverse(), 'z', 56), rim);
  if (style === 'steel') {
    b.add(lathe([[.03, h * .35], [.075, h * .42], [.11, h * .3], [rr - .02, h * .2], [rr - .02, h * .16], [.11, h * .26], [.03, h * .3]].reverse(), 'z', 48), rim);
    for (let i = 0; i < 8; i++) b.add(cyl(.014, .014, .01, 'z', 14), M.liner, [Math.cos(i * PI / 4) * r * .72, Math.sin(i * PI / 4) * r * .72, h * .25]);
  } else for (let i = 0; i < style; i++) {
    const a = i / style * 2 * PI, k = style > 6 ? .7 : 1;
    for (const s of w.twin ? [-1, 1] : [0]) b.at([0, 0, h * .55], () => b.add(ext([[.03, -.02 * k], [r * .55, -.016 * k - (s ? 0 : .004)], [rr - .012, -.026 * k], [rr - .012, .026 * k], [r * .55, .016 * k + (s ? 0 : .004)], [.03, .02 * k]], .03, .006), rim, [0, 0, 0], [0, .1, s * .13]), [0, 0, a]);
  }
  b.add(cyl(.062, .062, .035, 'z', 32), rim, [0, 0, h * .52]).add(cyl(.028, .026, .012, 'z', 26), M.gloss, [0, 0, h * .52 + .022]);
  for (let i = 0; i < 5; i++) b.add(cyl(.008, .008, .014, 'z', 6), M.chrome, [Math.cos(i * 2 * PI / 5 + .3) * .044, Math.sin(i * 2 * PI / 5 + .3) * .044, h * .52 + .018]);
}

export function disc(b, R, hat = .07, holes = true) {
  for (const z of [-.009, .009]) b.add(lathe([[hat, -.003], [R, -.003], [R, .003], [hat, .003], [hat, -.003]].reverse(), 'z', 56), M.steel, [0, 0, z]);
  for (let i = 0; i < 28; i++) b.add(box(R - hat - .006, .003, .014), M.iron, [Math.cos(i * PI / 14) * (R + hat) / 2, Math.sin(i * PI / 14) * (R + hat) / 2, 0], [0, 0, i * PI / 14]);
  b.add(lathe([[.03, .034], [hat, .034], [hat + .003, .03], [hat + .003, -.01], [hat - .004, -.01], [hat - .004, .028], [.03, .028]].reverse(), 'z', 40), M.dsteel);
  if (holes) for (let i = 0; i < 24; i++) b.add(cyl(.0035, .0035, .0262, 'z', 8), M.liner, [Math.cos(i * PI / 12) * lerp(hat, R, i % 2 ? .4 : .75), Math.sin(i * PI / 12) * lerp(hat, R, i % 2 ? .4 : .75), 0]);
}
