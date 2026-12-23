// Constructor paramétrico de motos lineales y mototaxi. +X adelante, +Z derecha (embrague y escape), -Z izquierda (cadena y estator).
import { MAT as M, V, T, lerp, cyl, box, sph, torus, lathe, tube, rod, ext, circle, gear, spring, chain, grid, surf, loft, arcShell, paint, belt } from './kit.js';
import { spark, disc } from './engine.js';
import { battery } from './car.js';
const PI = Math.PI;

function tyre(b, R, W) {
  const r = R - W * .82, h = W / 2, pr = []; for (let i = 0; i <= 18; i++) { const a = lerp(-.42 * PI - PI / 2 + .3, .42 * PI + PI / 2 - .3, i / 18); pr.push([R - h + Math.cos(a) * h, Math.sin(a) * h]); }
  b.add(lathe([...pr, [r, h * .6], [r, -h * .6]], 'z', 60), M.tyre);
  const n = Math.round(R * 150); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; for (const [o, t] of [[-.62, .5], [0, 0], [.62, -.5]]) { const q = o * 1.0, rr = R - h + Math.cos(q) * h; b.at([0, 0, 0], () => b.add(box(2 * PI * R / n * .62, .006, h * .5), M.tyre, [rr, 0, Math.sin(q) * h], [0, -q, PI / 2 - .0]), [0, 0, a + (o ? .5 / n * 2 * PI : 0)]); } }
  return r;
}
function mwheel(b, R, W, kind, P) {
  const r = tyre(b, R, W), rim = kind === 'spoke' ? M.chrome : M.dalloy;
  b.add(lathe([[r - .012, -W * .28], [r + .008, -W * .42], [r + .012, -W * .36], [r, -W * .26], [r - .004, 0], [r, W * .26], [r + .012, W * .36], [r + .008, W * .42], [r - .012, W * .28], [r - .018, 0]], 'z', 60), rim);
  b.add(cyl(.032, .032, .11, 'z', 26), M.alu).add(cyl(.045, .045, .008, 'z', 26), M.alu, [0, 0, .042]).add(cyl(.045, .045, .008, 'z', 26), M.alu, [0, 0, -.042]);
  if (kind === 'spoke') for (let i = 0; i < 36; i++) { const a = i / 36 * 2 * PI, s = i % 2 ? 1 : -1, a2 = a + (i % 4 < 2 ? .5 : -.5); b.add(rod([Math.cos(a2) * .042, Math.sin(a2) * .042, s * .042], [Math.cos(a) * (r - .01), Math.sin(a) * (r - .01), s * .006], .0016, .0016, 6), M.chrome); }
  else for (let i = 0; i < 6; i++) b.add(ext([[.028, -.017], [r * .6, -.009], [r - .008, -.018], [r - .008, .018], [r * .6, .009], [.028, .017]], .024, .005), rim, null, [0, 0, i * PI / 3]);
}

export function buildMoto(b, c) {
  const P = c.paint = paint(c.color), taxi = !!c.taxi, fi = !!c.fi, X = taxi ? .5 : 0, ax = c.wb / 2 - X, rx = -c.wb / 2 - X, { R, Rr, Wf, Wr } = c;
  b.at([X, 0, 0], () => {
    const sh = [.42, .84], hd = [.37, .97]; // pipa de dirección (abajo, arriba)
    /* ----- Chasis ----- */
    b.part('m_chasis', { lay: 5 });
    b.add(rod([sh[0] + .005, sh[1] - .06, 0], [hd[0], hd[1] - .04, 0], .03), M.gloss);
    if (c.perim) b.mirror(() => b.add(ext([[hd[0] + .02, .92], [sh[0] + .02, .82], [.2, .74], [-.12, .56], [-.2, .36], [-.26, .36], [-.24, .6], [.05, .82]], .028, .008), M.gloss, [0, 0, .105]).add(rod([.38, .86, .02], [.28, .8, .1], .022), M.gloss));
    else b.add(tube([[.38, .92, 0], [.2, .87, 0], [-.05, .82, 0], [-.18, .72, 0], [-.22, .5, 0], [-.2, .36, 0]], .021), M.gloss).add(tube([[.4, .82, 0], [.3, .6, 0], [.25, .4, 0], [.2, .28, 0]], .018), M.gloss);
    b.mirror(() => {
      b.add(tube([[.2, .28, .03], [.14, .2, .08], [-.05, .19, .1], [-.2, .24, .1], [-.21, .36, .08]], .012), M.gloss);
      b.add(tube([[-.1, .8, .02], [-.16, .8, .1], [-.45, .8, .115], [-.72, .84, .09]], .012), M.gloss).add(rod([-.21, .4, .08], [-.45, .79, .112], .011), M.gloss);
      b.add(cyl(.02, .02, .03, 'z', 16), M.gloss, [-.2, .36, .08]);
    });
    b.add(cyl(.011, .011, .28, 'z', 14), M.steel, [-.2, .36, 0]);
    if (!taxi) b.add(rod([-.06, .21, -.1], [-.2, .03, -.2], .009), M.gloss).add(box(.05, .008, .03, .003), M.gloss, [-.205, .028, -.205]);
    b.mirror(() => b.add(rod([.02, .24, .08], [.02, .24, .24], .009), M.steel).add(cyl(.018, .018, .09, 'z', 14), M.rubber, [.02, .24, .24]));

    /* ----- Tren delantero ----- */
    const rake = [ax - sh[0], R - sh[1]], fk = (t, z) => [sh[0] + rake[0] * t, sh[1] + rake[1] * t, z];
    b.mirror(() => {
      b.part('m_horquilla', { ex: [.35, .15, .4], lay: 3 });
      b.add(rod(fk(-.2, .09), fk(.62, .09), .0155), c.usd ? M.brass : M.chrome).add(rod(fk(.5, .09), fk(1.02, .09), .024), c.usd ? M.gloss : M.alu).add(cyl(.026, .026, .03, 'y', 22), M.rubber, fk(.5, .09), [0, 0, .4]);
      if (c.usd) b.add(rod(fk(-.18, .09), fk(.45, .09), .025), M.brass);
    });
    b.part('m_horquilla', { ex: [.3, .35, 0], lay: 3 }); for (const t of [-.17, .04]) { const p = fk(t, 0); b.add(box(.06, .025, .24, .01), M.alu, p, [0, 0, .38]); } b.add(rod(fk(-.17, 0), fk(.04, 0), .012), M.steel);
    b.part('m_rodajes_dir', { ex: [.05, .55, 0], lay: 4 }); for (const t of [-.13, .0]) { const p = fk(t, 0); b.at(p, () => { b.add(torus(.024, .006, 'y', 28, 8), M.steel); for (let i = 0; i < 12; i++) b.add(sph(.004, 8), M.chrome, [Math.cos(i * PI / 6) * .024, .006, Math.sin(i * PI / 6) * .024]); b.add(torus(.024, .005, 'y', 28, 8), M.steel, [0, .012, 0]); }, [0, 0, .38]); }
    b.part('m_guardafangos', { ex: [.55, .05, 0], lay: 0, shell: true }).at([ax, R, 0], () => b.add(arcShell(R + .03, taxi ? .12 : .105, .5, 2.6, .03), P)); b.mirror(() => b.add(rod([ax - .05, R + .2, .066], fk(.72, .09), .006), M.steel));
    b.part('neumaticos', { ex: [.8, 0, 0], lay: 1 }).node({ kind: 'spin', pivot: [ax, R, 0], axis: [0, 0, -1], rate: .35, road: 1 }, () => b.at([ax, R, 0], () => mwheel(b, R, Wf, c.wheels, P)));
    b.add(cyl(.0075, .0075, .24, 'z', 14), M.steel, [ax, R, 0]).add(cyl(.013, .013, .012, 'z', 6), M.zinc, [ax, R, .125]);
    b.part('rodajes', { ex: [.8, .15, .35], lay: 3 }); for (const z of [.03, -.03]) b.at([ax, R, z], () => { b.add(torus(.019, .004, 'z', 26, 8), M.steel).add(torus(.011, .003, 'z', 26, 8), M.steel); for (let i = 0; i < 8; i++) b.add(sph(.0036, 8), M.chrome, [Math.cos(i * PI / 4) * .015, Math.sin(i * PI / 4) * .015, 0]); });
    if (c.fdisc) {
      const dr = .125; b.part('discos_del', { ex: [.8, .0, -.35], lay: 2 }).node({ kind: 'spin', pivot: [ax, R, -.068], axis: [0, 0, -1], rate: .35, road: 1 }, () => b.at([ax, R, -.068], () => { b.add(lathe([[.082, -.002], [dr, -.002], [dr, .002], [.082, .002], [.082, -.002]], 'z', 56), M.steel); for (let i = 0; i < 6; i++) b.add(box(.05, .014, .004), M.dalloy, [Math.cos(i * PI / 3) * .065, Math.sin(i * PI / 3) * .065, .002], [0, 0, i * PI / 3 + .4]); for (let i = 0; i < 30; i++) b.add(cyl(.003, .003, .0046, 'z', 8), M.liner, [Math.cos(i * PI / 15) * (.092 + (i % 3) * .011), Math.sin(i * PI / 15) * (.092 + (i % 3) * .011), 0]); }));
      mcal('calipers', 'pastillas', [ax, R, -.068], dr, 2.75, [.95, .25, -.55], [1.05, .45, -.42]);
    } else { b.part('m_tambor_del', { ex: [.8, 0, -.4], lay: 2 }).add(cyl(.075, .08, .03, 'z', 40), M.alu, [ax, R, -.062]).add(rod([ax, R + .04, -.08], [ax - .08, R + .07, -.08], .006), M.steel); shoes([ax, R, -.05], .06, [.8, .15, -.6]); }
    // Faro, tablero, manubrio
    const hx = c.naked ? [.53, .86] : [.545, .89];
    b.part('faros', { ex: [.6, .2, 0], lay: 1 }).at([hx[0], hx[1], 0], () => {
      if (c.naked) b.add(loft([{ x: .07, y: -.02, w: .055, u: .05, d: .045, n: 2.6 }, { x: .02, y: 0, w: .095, u: .08, d: .07, n: 2.6 }, { x: -.07, y: .03, w: .085, u: .07, d: .06, n: 2.6 }], 20, 26), M.gloss).add(sph(.034, 20), M.led, [.052, .015, 0], null, [.6, .8, 1.3]).add(tube([[.045, -.035, -.06], [.075, -.045, 0], [.045, -.035, .06]], .005), M.led);
      else b.add(lathe([[0, -.075], [.05, -.06], [.08, -.02], [.088, .02], [.088, .035], [.08, .038], [.0, .03]], 'x', 40), P).add(torus(.086, .007, 'x', 44), M.chrome, [.036, 0, 0]).add(lathe([[0, .048], [.05, .043], [.082, .033], [0, .033]], 'x', 40), M.lens).add(sph(.03, 16), M.led, [.03, 0, 0], null, [.5, 1, 1]).add(cyl(.078, .078, .003, 'x', 36), M.chrome, [.0385, 0, 0]);
    }); b.mirror(() => b.add(rod([hx[0] - .03, hx[1], .085], fk(-.02, .09), .007), M.gloss));
    b.part('m_tablero', { ex: [.25, .5, 0], lay: 1 }).at([.44, 1.03, 0], () => { if (c.naked) b.add(box(.12, .025, .17, .012), M.gloss).add(box(.1, .004, .15), M.screen, [0, .013, 0]); else for (const z of [-.055, .055]) b.add(cyl(.045, .048, .045, 'y', 32), M.gloss, [0, 0, z]).add(cyl(.04, .04, .003, 'y', 32), M.white, [0, .023, z]).add(torus(.044, .004, 'y', 36), M.chrome, [0, .023, z]).add(box(.03, .003, .003), M.red, [-.008, .026, z], [0, .7, 0]); }, [0, 0, .5]);
    b.part('m_manubrio', { ex: [-.1, .55, 0], lay: 2 }).add(tube(c.naked ? [[.24, 1.04, -.38], [.3, 1.05, -.24], [.34, 1.02, -.08], [.34, 1.02, .08], [.3, 1.05, .24], [.24, 1.04, .38]] : [[.2, 1.05, -.36], [.29, 1.08, -.24], [.33, 1.03, -.1], [.34, 1.0, -.05], [.34, 1.0, .05], [.33, 1.03, .1], [.29, 1.08, .24], [.2, 1.05, .36]], .011), c.naked ? M.gloss : M.chrome);
    b.mirror(k => { const y = c.naked ? 1.045 : 1.06; b.add(cyl(.0165, .0165, .12, 'z', 18), M.rubber, [.235, y, .33], [0, -.35, 0]).add(cyl(.02, .02, .035, 'x', 18), M.gloss, [.28, y + .005, .24], [0, 1.2, 0]).add(tube([[.3, y - .0, .235], [.325, y - .01, .29], [.29, y - .012, .4]], .005), M.alu).add(cyl(.02, .02, .02, 'z', 14), M.gloss, [.34, c.naked ? 1.02 : 1.0, .03]); });
    b.mirror(() => { b.part('m_espejos', { ex: [-.05, .45, .4], lay: 0 }); b.add(tube([[.29, 1.06, .22], [.31, 1.14, .26], [.27, 1.2, .33]], .005), M.gloss).add(cyl(.05, .046, .018, 'x', 28), M.gloss, [.265, 1.22, .35], [0, .15, .1], [1, 1, 1.3]).add(cyl(.045, .045, .002, 'x', 28), M.chrome, [.2555, 1.22, .3515], [0, .15, .1], [1, 1, 1.3]); });
    if (c.fdisc) b.part('bomba_freno', { ex: [.05, .6, .35], lay: 2 }).add(box(.05, .035, .04, .006), M.gloss, [.33, 1.085, .2]).add(box(.055, .01, .045, .003), M.dsteel, [.33, 1.106, .2]).add(cyl(.01, .01, .06, 'z', 14), M.gloss, [.33, 1.07, .22]), b.part('lineas_freno', { ex: [.35, .1, -.35], lay: 2 }).add(tube([[.33, 1.07, .18], [.44, 1.05, .05], [.47, .92, -.06], [.5, .75, -.1], [ax - .1, R + .14, -.1]], .0045), M.rubber);
    b.part('m_cables', { ex: [.2, .5, -.3], lay: 2 }).add(tube([[.31, 1.05, -.22], [.42, 1.02, -.12], [.4, .88, -.06], [.25, .7, -.1], [.1, .5, .1], [.06, .43, .13]], .0045), M.rubber).add(tube([[.31, 1.05, .22], [.43, 1.02, .1], [.4, .9, .05], [.1, .82, .03], [-.09, .74, .01]], .004), M.rubber);
    // Direccionales
    const ind = (p, s) => b.add(rod([p[0], p[1], .06], [p[0], p[1], .12], .006), M.gloss).add(loft([{ x: .03, y: 0, w: .022, u: .018, d: .018, n: 2 }, { x: -.03, y: 0, w: .026, u: .022, d: .022, n: 2 }], 12, 18), M.amber, [p[0], p[1], .14]);
    b.mirror(() => { b.part('focos_post', { ex: [.5, .15, .4], lay: 1 }); ind([.5, .82]); });

    /* ----- Motor (bloque inclinado) ----- */
    const E = c.motor, k = E.k;
    b.at([.05, .34, 0], () => {
      const tilt = -E.tilt, cb = [.0, .06];
      b.part('m_carter', { ex: [0, -.12, 0], lay: 5 });
      b.add(ext([[.15, .02], [.12, .1], [.0, .12], [-.14, .1], [-.21, .04], [-.21, -.05], [-.14, -.1], [.08, -.115], [.14, -.07]], .19, .02), M.alu, null, null, [k, k, 1]);
      for (let i = 0; i < 8; i++) b.add(box(.3, .005, .004), M.cast, [-.03, -.06 + i * .018, .097]);
      b.add(cyl(.011, .011, .014, 'y', 6), M.brass, [-.02, -.122 * k, .02]);
      b.part('m_tapa_embrague', { ex: [0, -.05, .34], lay: 2 }).add(ext([...circle(.095, 26, -.07, -.0).slice(3, 24), [.09, -.075], [.14, -.03], [.14, .03], [.09, .07]], .04, .012), E.black ? M.dalloy : M.alu, [0, 0, .115]).add(cyl(.05, .046, .012, 'z', 32), E.black ? M.brass : M.cast, [-.07, 0, .138]).add(cyl(.013, .013, .014, 'z', 18), M.gloss, [.09, -.05, .137]);
      for (let i = 0; i < 7; i++) b.add(cyl(.0055, .0055, .012, 'z', 6), M.steel, [-.07 + Math.cos(i * .8 + .8) * .088, Math.sin(i * .8 + .8) * .088, .137]);
      b.part('filtro_aceite', { ex: [.2, -.1, .5], lay: 2 }).add(cyl(.024, .024, .03, 'z', 24), M.yellow, [.1, .015, .128]).add(cyl(.028, .028, .01, 'z', 24), M.alu, [.1, .015, .149]);
      // Embrague
      const cl = [-.07, 0, .07];
      b.part('embrague', { ex: [0, 0, .55], lay: 4 });
      b.add(gear(.068, 46, .004, .014, .02), M.steel, [cl[0], cl[1], .058]).add(lathe([[.05, .0], [.062, 0], [.062, .034], [.058, .034], [.058, .004], [.05, .004]], 'z', 32), M.alu, [cl[0], cl[1], .066]);
      for (let i = 0; i < 5; i++) b.add(lathe([[.034, 0], [.056, 0], [.056, .0026], [.034, .0026], [.034, 0]], 'z', 30), M.hot, [cl[0], cl[1], .072 + i * .0062]).add(lathe([[.032, 0], [.052, 0], [.052, .0018], [.032, .0018], [.032, 0]], 'z', 30), M.steel, [cl[0], cl[1], .0755 + i * .0062]);
      b.add(cyl(.05, .05, .005, 'z', 30), M.alu, [cl[0], cl[1], .105]); for (let i = 0; i < 4; i++) b.add(spring(.008, .02, 4, .0018), M.steel, [cl[0] + Math.cos(i * PI / 2) * .03, Math.sin(i * PI / 2) * .03, .115], [PI / 2, 0, 0]);
      // Caja de cambios
      b.part('caja', { ex: [-.42, -.05, 0], lay: 5 });
      for (const [px, py, s] of [[-.07, 0, 1], [-.135, -.005, -1]]) { b.node({ kind: 'spin', pivot: [px, py, 0], axis: [0, 0, s], rate: .4 }, () => { b.add(cyl(.009, .009, .15, 'z', 16), M.steel, [px, py, 0]); for (let i = 0; i < 5; i++) { const r = s > 0 ? .02 + i * .0045 : .0425 - i * .0045; b.add(gear(r - .003, Math.round(r * 620), .003, .011, .009), i % 2 ? M.steel : M.dsteel, [px, py, -.046 + i * .02]); } }); }
      b.add(cyl(.018, .018, .1, 'z', 20), M.dsteel, [-.11, -.06, 0]).add(rod([-.02, -.07, -.1], [-.02, -.07, -.15], .007), M.steel).add(tube([[-.02, -.07, -.14], [.04, -.065, -.15], [.1, -.055, -.15]], .006), M.steel).add(cyl(.009, .009, .04, 'z', 12), M.rubber, [.1, -.055, -.16]);
      // Cigüeñal y pistón
      const st = .028 * k;
      b.part('m_ciguenal', { ex: [.42, -.08, 0], lay: 5 }).node({ kind: 'spin', pivot: [cb[0] + .03, .0, 0], axis: [0, 0, 1], rate: 1 }, () => { const x = .03; b.add(cyl(.011, .011, .24, 'z', 18), M.steel, [x, 0, 0]); for (const z of [-.017, .017]) b.add(cyl(.058, .058, .016, 'z', 40), M.dsteel, [x, 0, z]); b.add(cyl(.011, .011, .05, 'z', 16), M.chrome, [x, st, 0]).add(gear(.024, 20, .003, .014), M.steel, [x, 0, .06]); });
      // Cilindro: marco inclinado
      b.at([.03, 0, 0], () => {
        const Bo = .029 * k, cH = .1 * k, y0 = .1, y1 = y0 + cH, f = E.fins, S = .062 * k;
        b.part('m_piston', { ex: [.1, .32, 0], lay: 5 }).node({ kind: 'slide', pivot: [0, y0 + .06, 0], axis: [0, 1, 0], amp: st, phase: 0 }, () => b.add(lathe([[0, .022], [Bo - .001, .022], [Bo, .02], [Bo, .017], [Bo - .003, .016], [Bo - .003, .014], [Bo, .013], [Bo, .01], [Bo - .003, .009], [Bo - .003, .007], [Bo, .006], [Bo, -.02], [Bo - .004, -.02], [Bo - .004, .008], [0, .008]], 'y', 32), M.alu, [0, y0 + .06, 0]).add(cyl(.0065, .0065, Bo * 1.8, 'z', 14), M.chrome, [0, y0 + .056, 0]).add(box(.012, .095, .012, .003), M.dsteel, [0, y0 + .008, 0]).add(torus(.014, .005, 'z', 22, 8), M.dsteel, [0, st, 0]));
        b.part('m_cilindro', { ex: [.1, .2, 0], lay: 4 }).add(cyl(Bo + .009, Bo + .009, cH, 'y', 32, true), M.iron, [0, (y0 + y1) / 2, 0]).add(cyl(Bo + .001, Bo + .001, cH, 'y', 32, true), M.steel, [0, (y0 + y1) / 2, 0]);
        if (f) for (let i = 0; i < 8; i++) b.add(ext([[-S, -S * .95], [S, -S * .95], [S, S * .95], [-S, S * .95]], .0042, .001, [circle(Bo + .008, 24)]), E.black ? M.dalloy : M.alu, [0, y0 + .008 + i * (cH - .012) / 7, 0], [PI / 2, 0, 0]); else b.add(ext([[-S * .8, -S * .8], [S * .8, -S * .8], [S * .8, S * .8], [-S * .8, S * .8]], cH, .008, [circle(Bo + .008, 24)]), M.alu, [0, (y0 + y1) / 2, 0], [PI / 2, 0, 0]);
        b.part('m_culata', { ex: [.1, .48, 0], lay: 3 }).add(box(S * 1.6, .06, S * 1.7, .012), M.alu, [0, y1 + .033, 0]); if (f) for (let i = 0; i < 4; i++) b.add(box(S * 2.05, .0042, S * 1.95, .001), E.black ? M.dalloy : M.alu, [0, y1 + .006 + i * .013, 0]);
        b.add(box(S * 1.45, .04, S * 1.55, .016), E.black ? M.dalloy : M.alu, [0, y1 + .08, 0]).add(cyl(.022, .022, .01, 'x', 22), M.chrome, [S * .74, y1 + .08, 0]).add(cyl(.022, .022, .01, 'x', 22), M.chrome, [-S * .74, y1 + .08, 0]); for (const s of [-1, 1]) for (const q of [-1, 1]) b.add(cyl(.005, .005, .012, 'y', 6), M.steel, [s * S * .55, y1 + .104, q * S * .6]);
        b.part('m_valvulas', { ex: [.12, .68, 0], lay: 4 }).node({ kind: 'spin', pivot: [0, y1 + .075, 0], axis: [0, 0, 1], rate: .5 }, () => b.add(cyl(.009, .009, .08, 'z', 18), M.steel, [0, y1 + .075, 0]).add(cyl(.013, .013, .009, 'z', 20), M.chrome, [.004, y1 + .079, .012]).add(cyl(.013, .013, .009, 'z', 20), M.chrome, [-.004, y1 + .079, -.012]).add(gear(.021, 28, .002, .004, .006), M.dsteel, [0, y1 + .075, -.042]));
        for (const s of [-1, 1]) b.at([s * .017, y1 + .03, s * .004], () => b.add(cyl(.0024, .0024, .07, 'y', 8), M.steel, [0, .01, 0]).add(cyl(.0125, .003, .009, 'y', 20), M.hot, [0, -.026, 0]).add(spring(.0085, .028, 5, .0015), M.steel, [0, .025, 0]).add(cyl(.009, .009, .003, 'y', 16), M.steel, [0, .041, 0]), [0, 0, s * -.32]).add(rod([s * .008, y1 + .092, s * .012], [s * .032, y1 + .078, s * .008], .005), M.steel);
        b.part('m_cadenilla', { ex: [.12, .32, -.38], lay: 4 }).add(chain([[0, 0, .0125], [0, y1 + .075, .022]], .006, .0075), M.dsteel, [0, 0, -.042]);
        b.part('bujias', { ex: [.12, .38, .42], lay: 1 }); spark(b, [0, y1 + .045, S * .95], [1.15, 0, 0]); b.part('bobinas', { ex: [.1, .5, .62], lay: 1 }).add(cyl(.011, .009, .04, 'y', 16), M.rubber, [0, y1 + .072, S * .95 + .052], [1.15, 0, 0]).add(tube([[0, y1 + .08, S * .95 + .07], [.02, y1 + .12, .1], [.05, y1 + .17, .05]], .0042), M.rubber).add(box(.055, .035, .03, .006), M.gloss, [.055, y1 + .175, .03]);
        // Admisión
        b.part(fi ? 'cuerpo_acel' : 'carburador', { ex: [-.2, .35, .3], lay: 2 }).at([-S * .85 - .02, y1 + .04, 0], () => {
          b.add(cyl(.017, .017, .04, 'x', 22), M.rubber, [-.005, 0, 0]);
          if (fi) b.add(cyl(.026, .026, .05, 'x', 26), M.alu, [-.05, 0, 0]).add(box(.045, .04, .03, .006), M.gloss, [-.05, 0, .035]).add(cyl(.018, .018, .012, 'z', 20), M.dsteel, [-.05, 0, -.035]);
          else b.add(cyl(.022, .024, .06, 'x', 26), M.alu, [-.052, 0, 0]).add(cyl(.019, .019, .055, 'y', 24), M.alu, [-.05, .04, 0]).add(cyl(.021, .021, .016, 'y', 24), M.gloss, [-.05, .073, 0]).add(box(.05, .045, .045, .01), M.alu, [-.05, -.042, 0]).add(cyl(.007, .007, .012, 'y', 6), M.brass, [-.05, -.07, 0]).add(cyl(.004, .004, .02, 'z', 10), M.brass, [-.04, -.01, .03]).add(spring(.005, .012, 4, .001), M.steel, [-.04, -.01, .034], [PI / 2, 0, 0]).add(cyl(.004, .004, .02, 'z', 10), M.brass, [-.065, -.005, .03]).add(rod([-.05, -.02, -.02], [-.05, -.02, -.045], .004), M.brass);
        }); if (fi) b.part('inyectores', { ex: [-.05, .6, .25], lay: 2 }).add(cyl(.007, .01, .05, 'y', 16), M.green, [-S * .85 - .0, y1 + .08, 0], [0, 0, .7]).add(cyl(.013, .013, .02, 'y', 18), M.gloss, [-S * .85 - .024, y1 + .108, 0], [0, 0, .7]);
        E.ex = b.world([S * .85, y1 + .03, 0]); E.in = b.world([-S * .85 - .1, y1 + .04, 0]);
      }, [0, 0, tilt]);
      // Estator / volante
      b.part('m_estator', { ex: [.05, 0, -.42], lay: 3 }); for (let i = 0; i < 12; i++) b.add(box(.02, .012, .02, .003), M.copper, [.03 + Math.cos(i * PI / 6) * .034, Math.sin(i * PI / 6) * .034, -.1], [0, 0, i * PI / 6]); b.add(torus(.02, .007, 'z', 28), M.dsteel, [.03, 0, -.1]).node({ kind: 'spin', pivot: [.03, 0, -.1], axis: [0, 0, 1], rate: 1 }, () => b.add(lathe([[.0, -.012], [.056, -.012], [.056, .022], [.049, .022], [.049, -.006], [0, -.006]], 'z', 40), M.iron, [.03, 0, -.108], [PI, 0, 0]));
      b.part('m_tapa_estator', { ex: [.05, -.05, -.7], lay: 2 }).add(lathe([[0, .03], [.05, .028], [.074, .015], [.078, -.01], [.0, -.01]], 'z', 40), E.black ? M.dalloy : M.alu, [.03, 0, -.128], [PI, 0, 0]).add(cyl(.012, .012, .006, 'z', 20), M.gloss, [.03, 0, -.159]);
      b.part('arrancador', { ex: [.3, .3, 0], lay: 3 }).add(cyl(.024, .024, .085, 'z', 24), M.dsteel, [.1, .115, -.01]).add(cyl(.018, .024, .014, 'z', 22), M.alu, [.1, .115, -.06]).add(cyl(.003, .003, .014), M.copper, [.1, .145, .01]);
    });

    /* ----- Alimentación ----- */
    const ab = [-.24, .64, 0], ei = E.in;
    b.part('filtro_aire', { ex: [-.25, .25, taxi ? .5 : .42], lay: 2 }).add(box(.15, .15, .1, .02), M.plastic, ab).add(box(.11, .11, .02, .006), M.yellow, [ab[0], ab[1], .056]).add(box(.13, .13, .012, .006), M.gloss, [ab[0], ab[1], .072]);
    const loc = q => [q[0] - X, q[1], q[2]]; const I = loc(ei); b.add(tube([[ab[0] + .07, ab[1] + .01, 0], [lerp(ab[0] + .07, I[0], .5), I[1] + .005, 0], I], .02), M.rubber);
    const TK = c.tank;
    b.part('m_tanque', { ex: [.05, .62, 0], lay: 0, shell: true }).add(loft(TK, 40, 40), P); const tq = TK[1]; b.add(cyl(.028, .03, .012, 'y', 28), M.chrome, [tq.x - .02, tq.y + tq.u + .004, 0], [0, 0, -.02]);
    if (fi) b.part('bomba_comb', { ex: [-.1, .95, .2], lay: 1 }).add(cyl(.036, .036, .01, 'y', 28), M.gloss, [.05, .815, .05]).add(cyl(.02, .02, .08, 'y', 22), M.white, [.05, .86, .05]).add(box(.03, .02, .03, .005), M.gloss, [.085, .835, .05]);
    else b.part('m_grifo', { ex: [-.05, .1, -.45], lay: 1 }).add(cyl(.01, .01, .035, 'y', 16), M.alu, [-.03, .79, -.07]).add(cyl(.013, .013, .02, 'z', 20), M.dsteel, [-.03, .775, -.085]).add(box(.03, .008, .006, .002), M.gloss, [-.02, .775, -.098]).add(cyl(.011, .013, .022, 'y', 18), M.tank, [-.03, .75, -.07]);
    b.part('lineas_comb', { ex: [-.05, .15, -.3], lay: 2 }).add(tube(fi ? [[.05, .81, .05], [-.02, .77, .05], [I[0] + .06, I[1] + .09, .02]] : [[-.03, .74, -.07], [-.05, .69, -.07], [I[0] + .045, I[1] - .01, -.04]], .004), M.copper);

    /* ----- Refrigeración líquida ----- */
    if (c.liquid) {
      const r = [.335, .56, 0]; b.part('radiador', { ex: [.55, -.05, 0], lay: 2 }).at(r, () => { b.add(box(.018, .2, .24, .002), M.dsteel); for (let i = 0; i < 20; i++) b.add(box(.022, .002, .24), M.alu, [0, -.095 + i * .01, 0]); b.mirror(() => b.add(box(.03, .21, .025, .008), M.gloss, [0, 0, .13])); }, [0, 0, .28]);
      b.part('ventilador', { ex: [.32, -.12, 0], lay: 3 }).node({ kind: 'spin', pivot: [.31, .57, 0], axis: [1, .28, 0], rate: 1.2 }, () => { b.at([.31, .57, 0], () => { b.add(cyl(.02, .02, .02, 'x', 18), M.gloss); for (let i = 0; i < 6; i++) b.add(box(.003, .06, .03, .001), M.grey, [0, Math.cos(i * PI / 3) * .042, Math.sin(i * PI / 3) * .042], [i * PI / 3, .4, 0]); }, [0, 0, .28]); });
      b.part('mangueras', { ex: [.25, .15, .35], lay: 2 }).add(tube([[.31, .64, .13], [.26, .7, .12], [.18, .68, .07]], .01), M.rubber).add(tube([[.35, .47, -.13], [.28, .4, -.13], [.17, .36, -.1]], .01), M.rubber);
      b.part('bomba_agua', { ex: [.2, -.12, .3], lay: 3 }).add(cyl(.026, .03, .024, 'z', 24), M.alu, [.17, .31, .115]); b.part('deposito', { ex: [-.1, .2, .5], lay: 1 }).add(box(.05, .09, .035, .01), M.tank, [-.12, .56, .12]).add(cyl(.01, .01, .01), M.gloss, [-.12, .61, .12]);
    }
    /* ----- Escape ----- */
    const x0 = loc(E.ex), ml = taxi ? [-.35, .3] : [-.28, .33];
    b.part('m_escape', { ex: [0, -.12, .75], lay: 1 }).add(tube([x0, [x0[0] + .05, x0[1] - .02, .0], [x0[0] + .085, x0[1] - .13, .03], [.24, .3, .07], [.14, .2, .1], [-.05, .19, .125], [ml[0] + .09, ml[1] - .09, .15]], .0165, false, 70), c.perim ? M.hot : M.chrome).add(torus(.022, .005, 'x', 24), M.steel, [x0[0] + .008, x0[1], 0]);
    b.at([ml[0], ml[1], .165], () => { const L = c.muf; b.add(loft([{ x: .12, y: -.0, w: .02, u: .02, d: .02, n: 2 }, { x: .02, y: .01, w: .045, u: .05, d: .05, n: 2.2 }, { x: -L * .5, y: .02, w: .05, u: .058, d: .058, n: 2.2 }, { x: -L, y: .03, w: .04, u: .045, d: .045, n: 2.2 }], 34, 30), c.perim ? M.dsteel : M.chrome).add(cyl(.015, .015, .05, 'x', 20, true), M.steel, [-L - .012, .03, 0]).add(box(L * .5, .05, .006, .003), c.perim ? M.gloss : M.dsteel, [-L * .5, .035, .052]); }, [0, 0, taxi ? 0 : -.16]);

    /* ----- Eléctrico ----- */
    b.part('bateria', { ex: [-.3, .35, taxi ? .7 : .6], lay: 1 }); battery(b, [-.37, .6, .015], [.085, .1, .06]);
    if (!fi) b.part('m_cdi', { ex: [-.35, .55, -.4], lay: 1 }).add(box(.07, .025, .05, .004), M.gloss, [-.3, .755, -.02]).add(box(.02, .02, .035, .003), M.white, [-.265, .755, -.02]); else b.part('ecu', { ex: [-.35, .55, -.4], lay: 1 }).add(box(.09, .02, .07, .004), M.alu, [-.38, .77, 0]).add(box(.02, .018, .055, .003), M.gloss, [-.33, .77, 0]);
    b.part('m_regulador', { ex: [-.25, .25, -.5], lay: 1 }).add(box(.06, .045, .014, .003), M.alu, [-.36, .7, -.09]); for (let i = 0; i < 8; i++) b.add(box(.003, .045, .012), M.alu, [-.386 + i * .0075, .7, -.102]);
    b.part('m_encendido', { ex: [.35, .45, 0], lay: 1 }).add(cyl(.016, .016, .04, 'y', 22), M.dsteel, [.39, 1.0, 0], [0, 0, .38]).add(box(.004, .035, .02, .002), M.chrome, [.385, 1.035, 0], [0, 0, .38]);
    b.part('cableado', { ex: [-.05, .85, -.2], lay: 2 }).add(tube([[.42, .9, -.02], [.3, .84, -.03], [0, .775, -.035], [-.28, .74, -.04], [-.38, .68, -.03]], .008), M.liner).add(tube([[-.1, .77, -.035], [-.1, .55, -.1], [.03, .4, -.12]], .005), M.liner).add(tube([[-.37, .66, .03], [-.2, .52, .06], [.1, .49, .01]], .0045), M.red).add(tube([[-.36, .73, -.04], [taxi ? -.5 : -.7, .85, -.03]], .005), M.liner); if (c.fi) b.part('sensor_o2', { ex: [.2, .0, .3], lay: 2 }).add(cyl(.006, .006, .03, 'z', 12), M.steel, [x0[0] + .082, x0[1] - .12, .045]).add(cyl(.009, .009, .01, 'z', 6), M.zinc, [x0[0] + .082, x0[1] - .12, .055]);

    /* ----- Asiento y carenados ----- */
    const sy = c.seatY;
    b.part('m_asiento', { ex: [-.2, .62, 0], lay: 0, shell: true }).add(loft(taxi ? [{ x: -.06, y: sy, w: .08, u: .03, d: .04, n: 2.8 }, { x: -.2, y: sy, w: .13, u: .045, d: .045, n: 3 }, { x: -.4, y: sy + .01, w: .15, u: .05, d: .05, n: 3.2 }] : c.seat, 40, 34), M.seat);
    b.mirror(() => { b.part('m_tapas', { ex: [0, .1, .55], lay: 0, shell: true }).add(surf([[-.13, .73], [-.17, .6], [-.21, .53], [-.27, .52], [-.33, .58], [-.4, .67], [-.47, .755], [-.44, .775], [-.18, .775], [-.14, .765]], [], (x, y) => V(x, y, .108 + .03 * Math.exp(-(((x + .28) / .16) ** 2)) * Math.exp(-(((y - .66) / .11) ** 2))), { flip: true, th: .02, gap: 0, len: .03 }), P);
      if (c.naked) b.part('m_tapas', { ex: [.2, .05, .6], lay: 0, shell: true }).add(ext([[.3, .92], [.36, .74], [.26, .6], [.16, .7], [.12, .84]], .02, .008), P, [0, 0, .165], [0, .16, 0]); });

    if (!taxi) {
      /* ----- Tren trasero moto ----- */
      if (c.naked) b.part('m_tapas', { ex: [-.35, .3, 0], lay: 0, shell: true }).add(loft([{ x: -.35, y: .83, w: .11, u: .04, d: .05, n: 2.6 }, { x: -.55, y: .89, w: .1, u: .035, d: .05, n: 2.6 }, { x: -.76, y: .95, w: .04, u: .015, d: .025, n: 2.4 }], 24, 26), P);
      b.part('m_guardafangos', { ex: [-.45, .15, 0], lay: 0, shell: true }).at([rx, Rr, 0], () => b.add(arcShell(Rr + (c.naked ? .1 : .085), .15, .95, c.naked ? 2.0 : 2.75, .04), c.naked ? M.plastic : P)); if (c.naked) b.add(rod([-.68, .84, 0], [-.86, .62, 0], .012), M.plastic).add(box(.006, .1, .16, .003), M.white, [-.87, .6, 0], [0, 0, .35]); else b.add(box(.006, .1, .16, .003), M.white, [rx - .33, .55, 0], [0, 0, .2]);
      b.part('focos_post', { ex: [-.6, .25, 0], lay: 1 }).add(loft([{ x: .02, y: 0, w: .06, u: .03, d: .03, n: 3 }, { x: -.035, y: 0, w: .055, u: .028, d: .028, n: 3 }], 12, 22), M.redlens, c.naked ? [-.78, .935, 0] : [-.83, .8, 0]); b.mirror(() => ind(c.naked ? [-.78, .82] : [-.79, .74]));
      b.part('m_basculante', { ex: [-.15, -.35, 0], lay: 4 }); b.mirror(() => b.add(ext([[-.18, .39], [-.18, .335], [rx - .03, Rr - .028], [rx - .03, Rr + .028]], .026, .008), c.perim ? M.alu : M.gloss, [0, 0, .095])); b.add(cyl(.024, .024, .2, 'z', 20), M.gloss, [-.2, .36, 0]).add(box(.03, .04, .19, .01), M.gloss, [-.31, .35, 0]).add(cyl(.008, .008, .26, 'z', 14), M.steel, [rx, Rr, 0]).add(cyl(.013, .013, .012, 'z', 6), M.zinc, [rx, Rr, .13]);
      const sh2 = (a, d, w, r) => { const q = V(a[0] - d[0], a[1] - d[1], a[2] - d[2]), L = q.length(), Q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), q.clone().normalize()), mid = t => [lerp(d[0], a[0], t), lerp(d[1], a[1], t), lerp(d[2], a[2], t)]; b.add(rod(mid(.05), mid(.5), r * .55), M.gloss).add(rod(mid(.45), mid(.97), r * .3), M.chrome).add(spring(r, L * .66, 11, w).applyQuaternion(Q), c.perim ? M.red : M.chrome, mid(.54)).add(cyl(r + .006, r + .006, .008, 'y', 24).applyQuaternion(Q), M.dsteel, mid(.2)).add(cyl(r + .006, r + .006, .008, 'y', 24).applyQuaternion(Q), M.dsteel, mid(.88)).add(cyl(.013, .013, .03, 'z', 16), M.rubber, a).add(cyl(.013, .013, .03, 'z', 16), M.rubber, d); };
      if (c.mono) b.part('m_amort', { ex: [-.1, .3, 0], lay: 3 }), sh2([-.2, .68, 0], [-.33, .38, 0], .006, .032); else b.mirror(() => { b.part('m_amort', { ex: [-.1, .12, .5], lay: 2 }); sh2([-.47, .77, .125], [rx + .04, Rr + .05, .125], .0052, .024); });
      b.part('neumaticos', { ex: [-.8, 0, 0], lay: 2 }).node({ kind: 'spin', pivot: [rx, Rr, 0], axis: [0, 0, -1], rate: .35, road: 1 }, () => b.at([rx, Rr, 0], () => mwheel(b, Rr, Wr, c.wheels, P)));
      if (c.rdisc) { const dr = .1; b.part('freno_post', { ex: [-.8, 0, .35], lay: 3 }).node({ kind: 'spin', pivot: [rx, Rr, .066], axis: [0, 0, -1], rate: .35, road: 1 }, () => b.at([rx, Rr, .066], () => { b.add(lathe([[.065, -.002], [dr, -.002], [dr, .002], [.065, .002], [.065, -.002]], 'z', 50), M.steel); for (let i = 0; i < 24; i++) b.add(cyl(.003, .003, .0046, 'z', 8), M.liner, [Math.cos(i * PI / 12) * (.074 + (i % 3) * .009), Math.sin(i * PI / 12) * (.074 + (i % 3) * .009), 0]); for (let i = 0; i < 5; i++) b.add(box(.035, .012, .004), M.dalloy, [Math.cos(i * 1.257) * .052, Math.sin(i * 1.257) * .052, 0], [0, 0, i * 1.257]); })); mcal('calipers', 'pastillas', [rx, Rr, .066], dr, .5, [-.6, .3, .5], [-.55, .45, .4]); }
      else { b.part('freno_post', { ex: [-.8, 0, .42], lay: 3 }).add(lathe([[0, .018], [.07, .016], [.078, .004], [.078, -.012], [0, -.012]], 'z', 40), M.alu, [rx, Rr, .066]).add(rod([rx, Rr - .045, .088], [rx + .02, Rr - .12, .09], .006), M.steel).add(rod([rx + .02, Rr - .12, .09], [-.12, .22, .11], .004), M.steel); shoes([rx, Rr, .045], .062, [-.8, .2, .62]); }
      const f = [-.09, .335, .031], K = c.kit; b.part('m_kit', { ex: [-.25, -.1, -.5], lay: 3 }).add(chain([[f[0], f[1], f[2]], [rx, Rr, K]], .013, .0127), c.perim ? M.brass : M.dsteel, [0, 0, -.1]).node({ kind: 'spin', pivot: [rx, Rr, -.1], axis: [0, 0, -1], rate: .35, road: 1 }, () => { b.add(gear(K - .003, 42, .007, .005, .045), M.dsteel, [rx, Rr, -.1]); for (let i = 0; i < 6; i++) b.add(cyl(.004, .004, .012, 'z', 6), M.zinc, [rx + Math.cos(i * PI / 3) * .054, Rr + Math.sin(i * PI / 3) * .054, -.104]); }).node({ kind: 'spin', pivot: [f[0], f[1], -.1], axis: [0, 0, -1], rate: 1, road: 1 }, () => b.add(gear(f[2] - .003, 14, .007, .006, .01), M.steel, [f[0], f[1], -.1]));
      b.part('m_tapas', { ex: [-.15, .1, -.75], lay: 0, shell: true }).add(ext([[-.16, .4], [rx + .02, Rr + K + .025], [rx - .06, Rr + K + .012], [rx - .06, Rr + K - .012], [rx + .02, Rr + K - .005], [-.16, .37]], .022, .004), M.gloss, [0, 0, -.1]);
      b.part('rodajes', { ex: [-.8, .15, -.4], lay: 4 }); for (const z of [.03, -.03]) b.at([rx, Rr, z], () => { b.add(torus(.019, .004, 'z', 26, 8), M.steel).add(torus(.011, .003, 'z', 26, 8), M.steel); for (let i = 0; i < 8; i++) b.add(sph(.0036, 8), M.chrome, [Math.cos(i * PI / 4) * .015, Math.sin(i * PI / 4) * .015, 0]); });
      if (!c.naked) b.part('m_guardafangos', { ex: [-.5, .35, 0], lay: 0, shell: true }).add(tube([[-.45, .84, .12], [-.7, .9, .11], [-.82, .92, .05], [-.82, .92, -.05], [-.7, .9, -.11], [-.45, .84, -.12]], .008), M.chrome);
    } else buildTaxi(b, c, P, rx, Rr);
  });

  function mcal(idc, idp, p, r, a, e1, e2) {
    b.part(idc, { ex: e1, lay: 1 }).at(p, () => b.add(ext([[r * .72, -.04], [r + .014, -.036], [r + .014, .036], [r * .72, .04]], .022, .006), M.gloss, [0, 0, p[2] > 0 ? .02 : -.02]).add(ext([[r * .74, -.036], [r + .014, -.032], [r + .014, .032], [r * .74, .036]], .014, .005), M.gloss, [0, 0, p[2] > 0 ? -.016 : .016]).add(cyl(.013, .013, .008, 'z', 20), M.steel, [r * .88, 0, p[2] > 0 ? .034 : -.034]), [0, 0, a]);
    b.part(idp, { ex: e2, lay: 2 }).at(p, () => { for (const s of [-1, 1]) b.add(box(.026, .046, .005, .001), M.hot, [r * .87, 0, s * .0055]).add(box(.03, .052, .003, .001), M.red, [r * .87, 0, s * .0098]); }, [0, 0, a]);
  }
  function shoes(p, r, ex) { b.part('zapatas', { ex, lay: 3 }); for (const s of [0, PI]) b.add(torus(r, .006, 'z', 24, 6, PI * .74), M.hot, p, [0, 0, s + .41], [1, 1, 2]).add(torus(r - .008, .0045, 'z', 24, 6, PI * .8), M.alu, p, [0, 0, s + .31], [1, 1, 2]); for (const x of [-.024, .024]) b.add(spring(.004, r * 1.3, 12, .001), M.steel, [p[0] + x, p[1], p[2]]); b.add(cyl(.009, .009, .02, 'z', 14), M.steel, [p[0] - r, p[1], p[2]]); }
}

function buildTaxi(b, c, P, rx, Rr) {
  const w = .58, x0 = -.46, x1 = rx - .5, fy = .36, H = 1.72, bm = (a, d, r = .013) => b.add(rod(a, d, r), M.gloss);
  b.part('t_cabina', { ex: [-.15, .2, 0], lay: 1, shell: true });
  b.add(box(x0 - x1, .012, w * 2 - .02), M.dsteel, [(x0 + x1) / 2, fy, 0]); for (let i = 0; i < 8; i++) b.add(box(.012, .004, w * 1.8), M.rubber, [x0 - .05 - i * .045, fy + .009, 0]);
  b.mirror(() => {
    b.add(grid((u, v) => { const x = lerp(x0 - .36, x1, u), y = lerp(fy, .8, v); return [x, y, w + .03 * Math.sin(v * PI) * (1 - u * .4)]; }, 18, 10), P).add(grid((u, v) => { const x = lerp(x0 - .36, x1, u), y = lerp(fy, .8, v); return [x, y, w - .012 + .03 * Math.sin(v * PI) * (1 - u * .4)]; }, 18, 10, true), M.plastic);
    b.add(tube([[x0 - .36, fy, w], [x0 - .35, .8, w + .002], [x0 - .5, .82, w], [x1, .82, w]], .012), M.chrome);
    bm([x0, fy, w - .02], [x0, H - .06, w - .04]); bm([x1 + .02, fy, w - .02], [x1 + .08, H - .1, w - .05]); bm([.4, 1.0, .22], [.3, H - .08, .42]); b.add(box(x0 - x1, .04, .03, .006), M.gloss, [(x0 + x1) / 2, fy - .02, w - .03]);
    b.add(tube([[x0, 1.12, w - .03], [x0 - .22, 1.1, w + .005], [x1 + .06, 1.06, w - .03]], .011), M.chrome);
    b.at([rx, Rr, w + .03], () => b.add(arcShell(Rr + .06, .17, .2, 2.95, .025), P));
  });
  b.add(box(.012, .62, w * 2 - .04), P, [x1 + .01, fy + .31, 0]).add(box(.012, .3, w * 1.3), M.liner, [x0 + .012, fy + .15, 0]).add(tube([[x0 + .01, fy, -w + .03], [x0 + .02, .98, -w + .05], [x0 + .02, 1.02, 0], [x0 + .02, .98, w - .05], [x0 + .01, fy, w - .03]], .012), M.chrome).add(box(.006, .1, .2, .003), M.white, [x1 - .002, .52, 0]);
  b.part('t_toldo', { ex: [-.05, .75, 0], lay: 0, shell: true });
  for (const [dy, f] of [[0, true], [-.012, false]]) b.add(grid((u, v) => { const x = lerp(.44, x1 - .02, u), t = v * 2 - 1, ww = lerp(.44, w + .02, Math.min(1, u * 2.4)); return [x, H + dy - .1 * Math.abs(t) ** 3 - .06 * Math.max(0, 1 - u * 6) ** 2 - .05 * Math.max(0, (u - .85) / .15) ** 2 + .008 * Math.abs(Math.sin(u * PI * 4)), t * ww]; }, 36, 20, f), M.canvas);
  b.add(grid((u, v) => [x1 + .045 + .03 * v, lerp(.96, H - .12, v), lerp(-w + .05, w - .05, u)], 8, 8), M.canvas).add(grid((u, v) => [x1 + .055 + .03 * v, lerp(.96, H - .12, v), lerp(-w + .05, w - .05, u)], 8, 8, true), M.canvas).add(box(.006, .2, .5, .002), M.glass, [x1 + .05, 1.3, 0], [0, 0, -.05]);
  for (const x of [.35, x0, x1 + .1]) b.add(tube([[x, H - .13, x > 0 ? -.4 : -w + .04], [x, H - .045, 0], [x, H - .13, x > 0 ? .4 : w - .04]], .009), M.gloss);
  b.part('parabrisas', { ex: [.6, .3, 0], lay: 0, shell: true }).add(grid((u, v) => { const t = u * 2 - 1; return [lerp(.52, .4, v) - .1 * t * t, lerp(1.0, H - .1, v), t * lerp(.36, .42, v)]; }, 20, 8), M.glass).add(tube([[.42, 1.0, -.36], [.52, 1.0, 0], [.42, 1.0, .36], [.3, H - .15, .42], [.4, H - .12, 0], [.3, H - .15, -.42]], .01, true), M.gloss).add(rod([.5, 1.05, .02], [.455, 1.38, .06], .005), M.gloss);
  b.part('m_tapas', { ex: [.45, -.05, 0], lay: 0, shell: true });
  b.part('t_banca', { ex: [-.1, .55, 0], lay: 1 }).add(loft([{ x: rx + .28, y: .68, w: w - .06, u: .06, d: .07, n: 5 }, { x: rx + .05, y: .67, w: w - .06, u: .06, d: .07, n: 5 }, { x: rx - .2, y: .66, w: w - .06, u: .05, d: .07, n: 5 }], 20, 34), M.seat); b.at([rx - .2, .72, 0], () => b.add(loft([{ x: 0, y: 0, w: w - .07, u: .05, d: .05, n: 5 }, { x: .25, y: 0, w: w - .07, u: .055, d: .05, n: 5 }, { x: .45, y: 0, w: w - .1, u: .045, d: .045, n: 5 }], 20, 34), M.seat), [0, 0, 1.75]); b.add(box(.36, .2, w * 1.7, .01), M.liner, [rx + .06, .48, 0]);
  b.part('focos_post', { ex: [-.5, .15, .3], lay: 1 }); b.mirror(() => b.add(box(.03, .15, .09, .012), M.redlens, [x1 - .012, .74, w - .1]).add(box(.03, .05, .09, .012), M.amber, [x1 - .012, .635, w - .1]));
  // Eje motriz trasero
  b.part('t_eje', { ex: [-.35, -.2, 0], lay: 4 }).add(cyl(.026, .026, w * 2 - .12, 'z', 22), M.iron, [rx, Rr, 0]).add(sph(.085, 26), M.cast, [rx, Rr, -.0], null, [1, 1, .8]).add(cyl(.013, .013, w * 2 + .1, 'z', 16), M.steel, [rx, Rr, 0]); for (let i = 0; i < 8; i++) b.add(cyl(.0045, .0045, .15, 'z', 6), M.zinc, [rx + Math.cos(i * PI / 4) * .068, Rr + Math.sin(i * PI / 4) * .068, 0]);
  const f = [-.09, .335, .031], K = .088;
  b.part('m_kit', { ex: [-.2, -.3, -.35], lay: 3 }).add(chain([f, [rx, Rr, K]], .014, .0137), M.dsteel, [0, 0, -.1]).node({ kind: 'spin', pivot: [rx, Rr, -.1], axis: [0, 0, -1], rate: .35, road: 1 }, () => b.add(gear(K - .003, 40, .007, .006, .03), M.dsteel, [rx, Rr, -.1])).node({ kind: 'spin', pivot: [f[0], f[1], -.1], axis: [0, 0, -1], rate: 1, road: 1 }, () => b.add(gear(.028, 14, .007, .007, .01), M.steel, [f[0], f[1], -.1]));
  b.mirror(() => {
    b.part('neumaticos', { ex: [-.25, 0, .65], lay: 1 }).node({ kind: 'spin', pivot: [rx, Rr, w + .03], axis: [0, 0, -1], rate: .35, road: 1 }, () => b.at([rx, Rr, w + .03], () => mwheel(b, Rr, c.Wr, 'alloy', P)));
    b.part('freno_post', { ex: [-.2, 0, .4], lay: 3 }).add(lathe([[.03, .03], [.085, .03], [.088, .02], [.088, -.025], [.08, -.025], [.08, .018], [.03, .018]], 'z', 44), M.iron, [rx, Rr, w - .06]);
    b.part('zapatas', { ex: [-.15, .1, .25], lay: 3 }); for (const s of [0, PI]) b.add(torus(.07, .007, 'z', 24, 6, PI * .74), M.hot, [rx, Rr, w - .07], [0, 0, s + .41], [1, 1, 2]).add(torus(.061, .005, 'z', 24, 6, PI * .8), M.dsteel, [rx, Rr, w - .07], [0, 0, s + .31], [1, 1, 2]);
    b.part('rodajes', { ex: [-.3, .3, .3], lay: 4 }).add(torus(.026, .007, 'z', 28), M.steel, [rx, Rr, w - .12]); for (let i = 0; i < 9; i++) b.add(sph(.005, 8), M.chrome, [rx + Math.cos(i * .698) * .02, Rr + Math.sin(i * .698) * .02, w - .112]);
    b.part('muelles', { ex: [-.05, -.35, .3], lay: 3 }); for (let i = 0; i < 4; i++) { const l = .4 - i * .09; for (const dz of [-.014, 0, .014]) b.add(tube(Array.from({ length: 9 }, (_, j) => { const t = j / 8 * 2 - 1; return [rx + t * l, Rr + .035 + .055 * t * t * (l / .4) ** 2 + (3 - i) * .009, .4 + dz]; }), .005), M.dsteel); } for (const s of [-1, 1]) b.add(cyl(.016, .016, .05, 'z', 16), M.rubber, [rx + s * .4, Rr + .12, .4]).add(box(.009, .1, .055, .003), M.zinc, [rx + s * .035, Rr + .025, .4]);
    b.part('m_amort', { ex: [-.2, .15, .35], lay: 3 }).add(rod([rx - .03, Rr + .02, .32], [rx - .1, .36, .3], .02), M.gloss).add(rod([rx - .1, .36, .3], [rx - .14, .42, .3], .008), M.chrome);
  });
}
