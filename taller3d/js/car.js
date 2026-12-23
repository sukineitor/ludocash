// Constructor paramétrico de autos: sedán, hatchback, SUV y camioneta.
import { MAT as M, V, T, lerp, clamp, smooth, cyl, box, sph, torus, lathe, tube, rod, ext, circle, gear, spring, grid, surf, curve1, paint, loft } from './kit.js';
import { carEngine, wheel, disc } from './engine.js';
const PI = Math.PI, pw = (x, p) => Math.max(0, x) ** p;

// Curva en planta: superelipses en las puntas, costado recto. Devuelve tabla por longitud de arco.
function plan(xf, xr, hw, cf, nf, cr, nr) {
  const pts = [], N = 420;
  for (let i = 0; i <= N; i++) { const a = i / N * PI / 2; pts.push([xf - cf + cf * pw(Math.cos(a), (2 / nf)), hw * pw(Math.sin(a), (2 / nf))]); }
  for (let i = 1; i < 40; i++) pts.push([lerp(xf - cf, xr + cr, i / 40), hw]);
  for (let i = N; i >= 0; i--) { const a = i / N * PI / 2; pts.push([xr + cr - cr * pw(Math.cos(a), (2 / nr)), hw * pw(Math.sin(a), (2 / nr))]); }
  const S = [0]; for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = S.at(-1);
  const raw = s => { let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; S[m] <= s ? a = m : b = m; } const t = (s - S[a]) / (S[b] - S[a] || 1); return [lerp(pts[a][0], pts[b][0], t), lerp(pts[a][1], pts[b][1], t)]; };
  const P = s => { let k = 1; if (s < 0) { s = -s; k = -1; } if (s > len) { s = 2 * len - s; k = -k; } const p = raw(clamp(s, 0, len)); return [p[0], p[1] * k]; };
  const at = s => { const p = P(s), e = .035, a = P(s - e), b = P(s + e), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return { x: p[0], z: p[1], nx: dz / l, nz: -dx / l }; };
  const sx = x => { let a = 0, b = len; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; raw(m)[0] > x ? a = m : b = m; } return (a + b) / 2; };
  return { at, sx, len };
}

// Parche de Coons simétrico: borde delantero F(t), trasero R(t) y lateral derecho Sd(a), t en -1..1
const coons = (F, R, Sd, add) => {
  const f1 = F(1), r1 = R(1);
  return (a, t) => { const f = F(t), r = R(t), s = Sd(a), y = lerp(f.y, r.y, a) + s.y - lerp(f1.y, r1.y, a), x = lerp(f.x, r.x, a) + s.x - lerp(f1.x, r1.x, a); return V(x, y + add(a, Math.abs(t)), lerp(f.z, r.z, a) + t * (s.z - lerp(f1.z, r1.z, a))); };
};

export function buildCar(b, c) {
  const P = c.paint = paint(c.color), ax = c.wb / 2, rx = -c.wb / 2, { R, Ra, cy, xf, xr, hw, ys, pick } = c, zt = hw - c.W / 2 - .015;
  const trim = c.clad ? M.plastic : P;
  const PL = plan(xf, xr, hw, c.cf, c.nf, c.cr, c.nr), S = PL.len, yB = curve1(c.belt), sx = PL.sx;
  const map = (s, y) => {
    const p = PL.at(s), yb = yB(p.x), u = (y - ys) / (yb - ys);
    const side = .06 * Math.max(0, (.42 - u) / .42) ** 2 + .05 * Math.max(0, (u - .6) / .4) ** 2 + .016 * smooth(.66, .86, u) + .01 * smooth(.32, .16, u);
    const fr = c.face[0] * Math.max(0, (u - .34) / .66) ** 1.7 + c.face[1] * Math.max(0, (.34 - u) / .34) ** 2 + .012 * smooth(.44, .62, u);
    const rr = c.tail[0] * Math.max(0, (u - .45) / .55) ** 1.5 + .045 * smooth(.36, .56, u) + c.tail[1] * Math.max(0, (.3 - u) / .3) ** 2;
    const w = p.nx * p.nx; let d = lerp(side, p.nx > 0 ? fr : rr, w);
    for (const cx of [ax, rx]) { const q = Math.hypot(p.x - cx, y - cy) - Ra; d -= c.flare * Math.exp(-((q / .075) ** 2)) * (1 - w); }
    return V(p.x - p.nx * d, y, p.z - p.nz * d);
  };
  const yS = s => yB(PL.at(s).x), edge = s => map(s, yS(s) - .001);
  const top = (s1, s2, n = 14, dy = 0) => Array.from({ length: n + 1 }, (_, i) => { const s = lerp(s1, s2, i / n); return [s, yS(s) + dy]; });
  const arch = (cx, a0, a1, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [sx(cx + Ra * Math.cos(a)), cy + Ra * Math.sin(a)]; });
  const low = Math.asin(clamp((ys - cy) / Ra, -1, 1)), aF = .62, yd = ys + .1;
  const sF = sx(ax + Ra * Math.cos(aF)), sD1 = sx(c.xd[0]), sD2 = sx(c.xd[1]), sD3 = sx(c.xd[2]), sR = sx(rx - Ra * Math.cos(aF));
  const mir = p => p.map(q => [-q[0], q[1]]).reverse(), refl = p => p.map(q => [2 * S - q[0], q[1]]).reverse();
  const two = fn => { fn(1); b.frame(new T.Matrix4().makeScale(1, 1, -1), () => fn(-1)); };

  /* ----- Parachoques, parrilla y faros ----- */
  const hl = c.hl, low2 = c.lowIn;
  b.part('parachoques_del', { ex: [.75, -.05, 0], lay: 0, shell: true });
  const bf = [[0, ys], [sx(ax + Ra * Math.cos(low)), ys], ...arch(ax, low, aF, 10), [sF, cy + Ra * Math.sin(aF) + .02], ...top(sF, 0, 20)];
  const full = [...bf, ...mir(bf)];
  b.add(surf(full, [hl, mir(hl), c.grille, low2], map, { len: .07 }), P);
  const back = (o, d) => (s, y) => { const p = map(s, y), q = PL.at(s); return V(p.x - q.nx * d, p.y, p.z - q.nz * d); };
  b.add(surf(c.grille, [], back(0, .035), { th: 0, gap: -.01 }), M.liner).add(surf(low2, [], back(0, .04), { th: 0, gap: -.01 }), M.liner);
  const gx = c.grille.map(p => p[0]), g0 = Math.max(...gx), gy = c.grille.map(p => p[1]), gy0 = Math.min(...gy), gy1 = Math.max(...gy);
  const bar = (s0, s1, y, h, d, mat) => b.add(surf([[s0, y - h / 2], [s1, y - h / 2], [s1, y + h / 2], [s0, y + h / 2]], [], back(0, d), { th: .02, gap: 0, len: .06 }), mat);
  for (let i = 1; i <= c.bars; i++) { const y = lerp(gy0, gy1, i / (c.bars + 1)); bar(-g0 * .97, g0 * .97, y, .012, .014, c.chrome ? M.chrome : M.gloss); }
  for (let i = -8; i <= 8; i++) if (!c.chrome) b.add(surf([[i * g0 / 9 - .003, gy0], [i * g0 / 9 + .003, gy0], [i * g0 / 9 + .003, gy1], [i * g0 / 9 - .003, gy1]], [], back(0, .02), { th: .01, gap: 0 }), M.gloss);
  const ly = low2.map(p => p[1]), l0 = Math.min(...ly), l1 = Math.max(...ly), ls = Math.max(...low2.map(p => p[0]));
  for (let i = 1; i < 4; i++) bar(-ls * .93, ls * .93, lerp(l0, l1, i / 4), .01, .02, M.plastic);
  const em = map(0, (gy0 + gy1) / 2 + .01); b.add(torus(.042, .006, 'x', 32), M.chrome, [em.x + .008, em.y, 0]).add(cyl(.036, .036, .008, 'x', 28), M.gloss, [em.x + .004, em.y, 0]);
  const pm = map(0, ys + .13); b.add(box(.008, .1, .32, .004), M.white, [pm.x + .012, ys + .14, 0]);
  if (c.clad) bar(-sF * .8, sF * .8, ys + .02, .06, -.012, M.plastic);
  two(() => {
    b.part('faros', { ex: [.95, .15, .25], lay: 1 });
    b.add(surf(hl, [], map, { th: .012, len: .05 }), M.lens).add(surf(hl, [], back(0, .06), { th: 0, len: .06, gap: -.003 }), M.gloss);
    const hs = hl.map(p => p[0]), h0 = Math.min(...hs), h1 = Math.max(...hs), ym = s => { const y = [...hl, hl[0]]; let a = 9, z = -9; for (let i = 0; i < hl.length; i++) { const [p, q] = [y[i], y[i + 1]]; if ((p[0] - s) * (q[0] - s) <= 0 && p[0] !== q[0]) { const v = lerp(p[1], q[1], (s - p[0]) / (q[0] - p[0])); a = Math.min(a, v); z = Math.max(z, v); } } return [a, z]; };
    for (const f of [.24, .5]) { const s = lerp(h0, h1, f), [a, z] = ym(s), r = Math.min(.04, (z - a) * .38), q = back(0, .035)(s, (a + z) / 2), n = PL.at(s); b.at([q.x, q.y, q.z], () => b.add(lathe([[0, .012], [r * .6, .008], [r, 0], [r, -.03], [0, -.03]], 'x', 26), M.chrome).add(sph(r * .72, 20), M.lens, [.002, 0, 0], null, [.7, 1, 1]).add(sph(r * .34, 14), M.led, [.0, 0, 0]), [0, -Math.atan2(n.nz, n.nx), 0]); }
    const drl = []; for (let i = 0; i <= 10; i++) { const s = lerp(h0 + .02, h1 - .03, i / 10), [a] = ym(s), q = back(0, .012)(s, a + .012); drl.push([q.x, q.y, q.z]); } b.add(tube(drl, .005), M.led);
    const fg = map(sF * .72, ys + .12); b.add(cyl(.032, .032, .02, 'x', 22), M.chrome, [fg.x + .003, fg.y, fg.z], [0, -.8, 0]).add(sph(.022, 14), M.led, [fg.x + .008, fg.y, fg.z + .006], null, [.4, 1, 1]);
  });

  /* ----- Laterales ----- */
  two(() => {
    b.part('guardafango', { ex: [.35, .1, .6], lay: 0, shell: true });
    b.add(surf([[sF, cy + Ra * Math.sin(aF)], ...arch(ax, aF, PI - low, 20), [sD1, ys], ...top(sD1, sF)], [], map, { len: .055 }), P);
    if (c.clad) cladding(ax);
    b.part('puertas', { ex: [0, 0, .85], lay: 0, shell: true });
    const a1 = PI - Math.asin(clamp((yd - cy) / Ra, -1, 1)), cx3 = clamp((c.xd[2] - rx) / Ra, -1, 1), cut = c.xd[2] < rx + Ra;
    b.add(surf([[sD1, yd], [sD2, yd], ...top(sD2, sD1)], [], map, { len: .055 }), P);
    const d2 = cut ? [[sD2, yd], ...arch(rx, PI - a1, Math.acos(cx3), 8), ...top(sD3, sD2)] : [[sD2, yd], [sD3, yd], ...top(sD3, sD2)];
    b.add(surf(d2, [], map, { len: .055 }), P);
    for (const x of [c.xd[1] + .14, c.xd[2] + .16]) {
      const y = yB(x) - .13, h = [-1, 0, 1].map(k => { const q = map(sx(x + k * .085), y + k * -.004); return [q.x, q.y, q.z + (k ? .006 : .03)]; });
      b.add(tube(h, .0095), c.chrome ? M.chrome : P);
      b.add(box(Math.abs(c.xd[1] - c.xd[2]) * .8, .42, .02, .01), M.plastic, [x + .3, (yd + yB(x)) / 2 + .02, hw - .12]).add(box(.3, .04, .06, .012), M.seat, [x + .3, yB(x) - .22, hw - .15]);
    }
    b.part('carroceria', { ex: [0, 0, 0], lay: 5, shell: true });
    b.add(surf([[sD1 + .002, ys], [sx(rx + Ra * Math.cos(low)), ys], [arch(rx, Math.asin(clamp((yd - cy) / Ra, -1, 1)), 0, 1)[0][0], yd], [sD1 + .002, yd]], [], map), trim);
    if (!pick) {
      const sT = S - c.tt, q = [...(cut ? arch(rx, Math.acos(cx3), PI - aF, 14) : [[sD3, ys + .1], ...arch(rx, Math.asin((yd - cy) / Ra), PI - aF, 16)]), [sR, c.yrb], [sT, c.yrb], ...top(sT, sD3, 22)];
      b.add(surf(q, [c.tl.map(p => [S - p[0], p[1]])], map, { len: .055 }), P);
    } else {
      const sc = sx(c.xcab), sb = sx(c.xcab - .025), sT = S - c.tt;
      b.add(surf([[sD3, yd], [sc, yd], ...top(sc, sD3, 4)], [], map, { len: .055 }), P);
      b.part('tolva', { ex: [-.9, .25, .12], lay: 1, shell: true });
      b.add(surf([[sb, yd], ...arch(rx, Math.asin((yd - cy) / Ra), PI - aF, 18), [sR, c.yrb], [sT, c.yrb], ...top(sT, sb, 12)], [c.tl.map(p => [S - p[0], p[1]])], map), P);
      const x0 = c.xcab - .03, x1 = xr + .1, zi = hw - .15;
      b.add(surf([[0, 0], [1, 0], [1, 1], [0, 1]], [], (u, v) => { const x = lerp(x0, x1, u), e = edge(sx(x)); return V(x, e.y + .004, lerp(e.z, zi, v)); }, { gap: 0, len: .2 }), M.plastic);
      b.add(box(x0 - x1, c.yB2 - .74, .012), P, [(x0 + x1) / 2, (c.yB2 + .74) / 2, zi]).add(box(x0 - x1, .02, zi), M.dsteel, [(x0 + x1) / 2, .745, zi / 2]);
      for (let i = 0; i < 9; i++) b.add(box(x0 - x1 - .02, .014, .03, .004), M.dsteel, [(x0 + x1) / 2, .76, zi * (i + .5) / 9]);
      b.add(box(.02, c.yB2 - .74, zi + .08), P, [x0 - .01, (c.yB2 + .74) / 2, zi / 2]).add(box(Ra * 1.9, .2, .16, .03), P, [rx, .84, zi - .08]);
    }
    if (c.clad) { b.part('guardafango', { ex: [-.3, .1, .6], lay: 0, shell: true }); cladding(rx); }
    b.part('focos_post', { ex: [-.9, .15, .3], lay: 1 });
    const tl = c.tl.map(p => [S - p[0], p[1]]);
    b.add(surf(tl, [], map, { len: .05 }), M.redlens).add(surf(tl, [], back(0, .05), { th: 0 }), M.gloss);
    const ty = tl.map(p => p[1]), tm = (Math.min(...ty) + Math.max(...ty)) / 2, ts = tl.map(p => p[0]), t0 = Math.min(...ts), t1 = Math.max(...ts), ln = Array.from({ length: 9 }, (_, i) => { const p = back(0, -.002)(lerp(t0 + .04, t1 - .03, i / 8), tm); return [p.x, p.y, p.z]; });
    b.add(tube(ln, .006), M.led);
  });
  function cladding(cx) {
    const ring = [...arch(cx, low, PI - low, 26), ...Array.from({ length: 27 }, (_, i) => { const a = lerp(PI - low, low, i / 26), r = Ra + .055; return [sx(cx + r * Math.cos(a)), Math.max(ys, cy + r * Math.sin(a))]; })];
    b.add(surf(ring, [], (s, y) => { const p = map(s, y), q = PL.at(s); return V(p.x + q.nx * .012, p.y, p.z + q.nz * .012); }, { th: .03, gap: 0 }), M.plastic);
  }
  b.part('parachoques_post', { ex: [-.75, -.05, 0], lay: 0, shell: true });
  const br = [...arch(rx, PI - aF, PI - low, 10), [S, ys]], brt = [[S, c.yrb], [sR, c.yrb]];
  b.add(surf([...br, ...refl(br).slice(1), [2 * S - sR, c.yrb], [S, c.yrb], [sR, c.yrb]], [], map, { len: .07 }), P);
  const rb = (y, h, d, mat, k = .8) => b.add(surf([[S - .75 * k, y - h / 2], [S + .75 * k, y - h / 2], [S + .75 * k, y + h / 2], [S - .75 * k, y + h / 2]], [], back(0, d), { th: .02, gap: 0 }), mat);
  rb(ys + .06, .1, -.006, M.plastic); const pr = map(S, c.yrb - .1); two(() => b.add(box(.012, .03, .16, .005), M.redlens, [xr + .03, ys + .16, .55], [0, .25, 0]));

  /* ----- Capó ----- */
  const xc = c.xcowl, sC = sx(xc - .16), eC = edge(sC), sH = sC * .56, cr = k => 1 - k ** 2.4;
  const hoodP = coons(t => edge(t * sH), t => V(lerp(xc + .035, eC.x, t * t), eC.y + (yB(xc) - eC.y + c.crown) * cr(Math.abs(t)), t * eC.z), a => edge(lerp(sH, sC, a)),
    (a, k) => c.crown * cr(k) * (smooth(0, .5, a) - a) * .9 + c.power * Math.exp(-(((k - .52) / .1) ** 2)) * smooth(.12, .6, a));
  const hood = (d = 0) => (a, t) => { const p = hoodP(a, t); p.y -= d; return p; };
  b.part('capo', { ex: [1.5, 1.25, 0], lay: 0, shell: true });
  b.add(surf([[0, -1], [1, -1], [1, 1], [0, 1]], [], hood(), { flip: true, gap: .004, len: .06, th: .018, lim: [0, 1] }), P);

  /* ----- Cabina: envolvente vidriada ----- */
  const qf = .3, qr = .7, G0 = c.g0, G1 = c.g1;
  const loop = (g, q, z) => { // g:[xFront,xRear,cf,cr,n]
    let k = 1; if (q < 0) { q = -q; k = -1; } if (q > 1) { q = 2 - q; k = -k; }
    if (q <= qf) { const a = q / qf * PI / 2, x = g[0] - g[2] + g[2] * pw(Math.cos(a), (2 / g[4])); return [x, k * z(x) * pw(Math.sin(a), (2 / g[4]))]; }
    if (q >= qr) { const a = (1 - q) / (1 - qr) * PI / 2, x = g[1] + g[3] - g[3] * pw(Math.cos(a), (2 / g[5])); return [x, k * z(x) * pw(Math.sin(a), (2 / g[5]))]; }
    const x = lerp(g[0] - g[2], g[1] + g[3], (q - qf) / (qr - qf)); return [x, k * z(x)];
  };
  const zE = curve1(Array.from({ length: 24 }, (_, i) => { const x = lerp(xr + .02, xf - .3, i / 23); return [x, Math.abs(edge(sx(x)).z) - .012]; }));
  const roofY = curve1(c.roof), zR = x => c.hr * (1 - .035 * ((x - G1[0]) / 2) ** 2);
  const G = (q, v) => {
    const p = loop(G0, q, zE), r = loop(G1, q, zR), h = pw(v, 1.22), f = q < 0 ? -q : q > 1 ? 2 - q : q, y0 = yB(p[0]) + (f < .3 ? .012 : .002);
    return V(lerp(p[0], r[0], h), lerp(y0, roofY(r[0]) - .035, v), lerp(p[1], r[1], h));
  };
  const qx = (x, v) => { let a = 0, d = 1; for (let i = 0; i < 30; i++) { const m = (a + d) / 2; G(m, v).x > x ? a = m : d = m; } return (a + d) / 2; };
  const fine = (p, n = 7) => p.flatMap((a, i) => { const d = p[(i + 1) % p.length]; return Array.from({ length: n }, (_, k) => [lerp(a[0], d[0], k / n), lerp(a[1], d[1], k / n)]); });
  const win = p => fine(p).map(([x, v]) => [qx(x, v), v]);
  const strip = (q0, q1, n = 16) => [...Array.from({ length: n + 1 }, (_, i) => [lerp(q0, q1, i / n), 0]), ...Array.from({ length: n + 1 }, (_, i) => [lerp(q1, q0, i / n), 1])];
  const qa = .262, qb = c.qb, O = { gap: .0012, len: .08 };
  two(() => {
    b.part('carroceria', { shell: true, lay: 5 });
    b.add(surf(strip(qa, qb), [win(c.dlo)], G, { ...O, th: .03 }), P);
    b.part('vidrios', { ex: [0, .35, .95], lay: 0, shell: true });
    const cuts = [c.dlo.reduce((m, p) => Math.max(m, p[0]), -9), ...c.glassCuts, c.dlo.reduce((m, p) => Math.min(m, p[0]), 9)];
    for (let i = 0; i < cuts.length - 1; i++) {
      const hi = cuts[i] - (i ? .035 : 0), lo = cuts[i + 1] + (i < cuts.length - 2 ? .035 : 0), clip = (p, X, s) => p.flatMap((a, j) => { const d = p[(j + 1) % p.length], ia = s * (a[0] - X) <= 0, id = s * (d[0] - X) <= 0, r = []; if (ia) r.push(a); if (ia !== id) { const t = (X - a[0]) / (d[0] - a[0]); r.push([X, lerp(a[1], d[1], t)]); } return r; });
      const g = clip(clip(c.dlo, hi, 1), lo, -1); if (g.length > 2) b.add(surf(win(g), [], (q, v) => { const p = G(q, v); p.z -= .008 * Math.sign(p.z); return p; }, { ...O, th: 0 }), M.glass);
      if (i) { const X = cuts[i], vs = clip(clip(c.dlo, X + .035, 1), X - .035, -1); if (vs.length > 2) b.add(surf(win(vs), [], (q, v) => { const p = G(q, v); p.z -= .004 * Math.sign(p.z); return p; }, { ...O, th: .02, gap: 0 }), M.gloss); }
    }
    const mv = G(qx(c.xmir, .06), .06);
    b.part('espejos', { ex: [.2, .25, .75], lay: 0, shell: true });
    b.at([mv.x - .02, mv.y + .05, mv.z + .13], () => b.add(loft([{ x: -.05, y: 0, w: .1, u: .06, d: .055, n: 3 }, { x: 0, y: 0, w: .1, u: .065, d: .06, n: 3 }, { x: .07, y: 0, w: .06, u: .035, d: .035, n: 2.4 }], 18, 24), P).add(box(.004, .095, .165, .02), M.chrome, [-.052, 0, 0]).add(rod([.0, -.05, -.05], [.03, -.085, -.13], .016), M.plastic).add(box(.03, .008, .1, .003), M.amber, [.045, .02, .045], [0, .5, 0]));
  });
  const ws = (q0, q1, v0, v1) => fine([[q0, v0], [q1, v0], [q1, v1], [q0, v1]], 12);
  b.part('parabrisas', { ex: [.65, .75, 0], lay: 0, shell: true }).add(surf(ws(-qa, qa, .015, .985), [], G, { ...O, th: .006 }), M.glass);
  b.add(surf(ws(-qa, qa, .015, .985), [ws(-qa + .022, qa - .022, .075, .93)], (q, v) => { const p = G(q, v); p.x -= .004; return p; }, { ...O, th: 0 }), M.gloss).add(box(.02, .05, .2, .01), M.plastic, [G(0, .86).x - .07, G(0, .86).y, 0]);
  const rg = [qb + .004, 2 - qb - .004];
  if (c.tailgate) {
    b.part('maletera', { ex: [-.85, .4, 0], lay: 0, shell: true });
    b.add(surf(ws(rg[0], rg[1], .01, .985), [ws(rg[0] + .05, rg[1] - .05, .1, .86)], G, { ...O, th: .03 }), P);
    b.add(surf(ws(rg[0] + .05, rg[1] - .05, .1, .86), [], (q, v) => { const p = G(q, v); p.x += .006; return p; }, { ...O, th: 0 }), M.glass);
    const sp = [-1, -.5, 0, .5, 1].map(k => { const p = G(1 - k * (1 - qb) * .9, .97); return [p.x - .06 + Math.abs(k) * .02, p.y + .025, p.z * .96]; }); b.add(tube(sp, .022), P);
    const w0 = G(1, .13); b.add(rod([w0.x - .012, w0.y, 0], [w0.x + .03, w0.y + .05, .3], .006), M.plastic);
  } else {
    b.part('vidrios', { ex: [-.5, .7, 0], lay: 0, shell: true }).add(surf(ws(rg[0], rg[1], .02, .985), [], G, { ...O, th: .006 }), M.glass);
    b.add(surf(ws(rg[0], rg[1], .02, .985), [ws(rg[0] + .025, rg[1] - .025, .1, .92)], (q, v) => { const p = G(q, v); p.x += .004; return p; }, { ...O, th: 0 }), M.gloss);
  }
  // Techo
  b.part('techo', { ex: [0, 1.15, 0], lay: 0, shell: true });
  const roofP = coons(t => G(t * .2, 1), t => G(1 - t * .2, 1), a => G(lerp(.2, .8, a), 1), (a, k) => .05 * (1 - (2 * a - 1) ** 4) * (1 - k ** 3) + .012);
  b.add(surf([[0, -1], [1, -1], [1, 1], [0, 1]], [], roofP, { flip: true, gap: .001, len: .07, lim: [0, 1] }), P);
  if (c.rails) two(() => b.add(tube([.36, .42, .5, .6, .68].map((q, i) => { const p = G(q, 1); return [p.x, p.y + (i % 4 ? .055 : .012), p.z - .03]; }), .013), M.alu));
  const an = G(1, 1); b.add(ext([[0, 0], [-.11, 0], [-.1, .05]], .018, .004), M.gloss, [an.x + .32, roofY(an.x + .3) + .01, 0]);

  // Bandeja de limpiaparabrisas y plumillas
  const cowl = (a, t) => { const h = hood(.012)(1, a), g = G(a * .28, 0); return h.lerp(V(g.x, g.y - .006, g.z), t); };
  b.part('carroceria', { shell: true, lay: 5 }).add(surf([[-1, 0], [1, 0], [1, 1], [-1, 1]], [], cowl, { gap: -.0, th: .01 }), M.plastic);
  b.part('plumillas', { ex: [.55, .55, 0], lay: 0 });
  for (const [z0, q0, q1] of [[-.5, -.17, .015], [.12, .035, .165]]) {
    const w = Array.from({ length: 9 }, (_, i) => { const p = G(lerp(q0, q1, i / 8), .075 + .02 * i / 8); return [p.x + .012, p.y + .012, p.z]; }), h = G(z0 > 0 ? .02 : -.2, 0);
    b.add(tube(w, .005), M.rubber).add(tube(w.map(p => [p[0] + .006, p[1] + .008, p[2]]), .0045), M.gloss).add(rod([h.x + .05, h.y + .005, h.z], [w[4][0] + .012, w[4][1] + .016, w[4][2]], .006), M.gloss).add(cyl(.014, .014, .02, 'y', 16), M.gloss, [h.x + .05, h.y + .005, h.z]);
  }

  /* ----- Maletera / compuerta ----- */
  const face = [[S - c.tt, c.yrb], [S + c.tt, c.yrb], ...top(S + c.tt, S - c.tt, 12)];
  b.part('maletera', { ex: [-.85, .4, 0], lay: 0, shell: true });
  b.add(surf(face, [], map, { th: .03 }), P);
  const pl = map(S, c.yrb + .13); b.add(box(.01, .11, .34, .004), M.white, [pl.x - .012, pl.y, 0]).add(box(.03, .025, .42, .008), c.chrome ? M.chrome : M.gloss, [pl.x - .012, pl.y + .085, 0]);
  const zTT = Math.abs(map(S - c.tt, .8).z);
  if (!c.tailgate && !pick) {
    const sd = sx(c.xdeck), eD = edge(sd), sT2 = .62;
    const dk = coons(t => edge(S - t * sT2), t => V(lerp(G(1, 0).x - .02, eD.x, t * t), eD.y + .02 * cr(Math.abs(t)), t * eD.z), a => edge(lerp(S - sT2, sd, a)), (a, k) => .012 * cr(k) * Math.sin(a * PI)), deck = d => (a, t) => { const p = dk(a, t); p.y -= d; return p; };
    b.add(surf([[0, -1], [1, -1], [1, 1], [0, 1]], [], deck(0), { gap: .004, lim: [0, 1] }), P);
    b.part('carroceria', { shell: true, lay: 5 }).add(surf([[-1, 0], [1, 0], [1, 1], [-1, 1]], [], (a, t) => { const h = deck(.012)(1, a), g = G(1 - a * .3, 0); return h.lerp(V(g.x, g.y - .004, g.z), t); }, { gap: 0, flip: true, th: .01 }), P);
  }
  if (pick) b.add(box(.05, c.yB2 - c.yrb - .03, zTT * 2 - .04, .015), P, [pl.x + .045, (c.yB2 + c.yrb) / 2 - .01, 0]);

  /* ----- Estructura ----- */
  b.part('carroceria', { shell: true, lay: 5 });
  const xb = pick ? c.xcab : xr + .12, fl = ys + .07, fw = c.xfw;
  b.add(box(fw - xb, .015, hw * 2 - .16), M.liner, [(fw + xb) / 2, fl, 0]).add(box(fw - rx - .3, .13, .24, .04), M.liner, [(fw + rx + .3) / 2, fl + .06, 0]);
  b.add(box(.015, yB(fw) - fl - .1, hw * 2 - .3), M.liner, [fw, (yB(fw) + fl) / 2 - .05, 0]);
  if (pick) b.add(box(.02, yB(c.xcab) - fl, hw * 2 - .14), P, [c.xcab + .012, (yB(c.xcab) + fl) / 2, 0]);
  two(() => {
    if (!pick) b.add(box(xf - fw - .18, .1, .06, .01), M.dsteel, [(xf + fw) / 2 - .1, .46, .42]);
    b.add(box(xf - .7 - fw, .05, .05, .01), M.dsteel, [(xf - .7 + fw) / 2, yB(ax) - .15, hw - .22]);
    b.add(cyl(.09, .07, .07, 'y', 26), M.dsteel, [ax - .03, c.ystrut + .02, zt - .16]);
    for (const x of pick ? [ax] : [ax, rx]) { const r = Ra - .015; b.add(grid((u, v) => { const a = lerp(low + .3, PI - low - .3, u); return [x + r * Math.cos(a), cy + r * Math.sin(a), lerp(hw - .055, zt - c.W / 2 - .1, v)]; }, 22, 2), M.liner).add(ext(Array.from({ length: 20 }, (_, i) => { const a = lerp(low, PI - low, i / 19); return [r * Math.cos(a), r * Math.sin(a)]; }), .004, 0), M.liner, [x, cy, zt - c.W / 2 - .1]); }
  });
  b.add(box(.04, .06, hw * 2 - .62, .01), M.dsteel, [xf - .34, yB(xf - .4) - .1, 0]).add(box(.05, .1, hw * 2 - .8, .015), M.dsteel, [xf - .2, ys + .3, 0]);

  if (pick) {
    b.part('chasis', { ex: [0, -.25, 0], lay: 5 });
    two(() => b.add(tube([[xf - .25, .5, .4], [ax + .3, .52, .42], [ax - .3, .5, .44], [0, .42, .46], [rx + .5, .44, .46], [rx + .1, .6, .44], [rx - .3, .58, .44], [xr + .15, .54, .44]], .045), M.iron));
    for (const x of [xf - .27, .3, -.5, rx + .35, rx - .35, xr + .18]) b.add(cyl(.032, .032, .88, 'z', 16), M.iron, [x, x > 0 ? .47 : x > rx + .4 ? .43 : .55, 0]);
  }

  /* ----- Interior ----- */
  b.part('asientos', { ex: [0, .85, 0], lay: 1 });
  const seat = (x, z, w) => b.at([x, fl + .1, z], () => {
    b.add(loft([{ x: .27, y: .14, w: w * .46, u: .07, d: .08, n: 4 }, { x: .05, y: .13, w: w * .5, u: .06, d: .09, n: 4 }, { x: -.24, y: .11, w: w * .48, u: .06, d: .08, n: 4 }], 20, 26), M.seat);
    b.at([-.26, .16, 0], () => b.add(loft([{ x: -.02, y: 0, w: w * .47, u: .07, d: .06, n: 4 }, { x: .28, y: 0, w: w * .5, u: .05, d: .06, n: 4 }, { x: .56, y: 0, w: w * .38, u: .05, d: .05, n: 4 }], 20, 26), M.seat).add(box(.36, .012, w * .55, .005), M.seat2, [.27, .052, 0]), [0, 0, 1.85]);
  });
  const xs = c.xseat; for (const z of [-.37, .37]) { seat(xs, z, .5); b.at([xs - .46, fl + .87, z], () => b.add(box(.09, .17, .25, .04), M.seat).add(cyl(.006, .006, .16), M.chrome, [.02, -.12, .05]).add(cyl(.006, .006, .16), M.chrome, [.02, -.12, -.05]), [0, 0, .2]); }
  b.part('asientos', { ex: [-.25, .85, 0], lay: 1 }); seat(xs - (c.row || .86), 0, Math.min(1.3, hw * 1.45)); for (const z of [-.4, .4]) b.add(box(.08, .13, .22, .035), M.seat, [xs - (c.row || .86) - .44, fl + .84, z]);
  b.part('tablero', { ex: [.2, .75, 0], lay: 1 });
  const xd = c.xdash, yd2 = yB(xd) - .02;
  b.at([xd, yd2, 0], () => b.add(ext([[.3, .0], [.05, .02], [-.12, -.0], [-.16, -.08], [-.05, -.2], [-.02, -.32], [.3, -.32]], hw * 2 - .3, .02), M.plastic).add(ext([[0, 0], [-.13, -.03], [-.12, .06], [.05, .07]], .34, .015), M.gloss, [-.03, .01, -.37]).add(box(.012, .09, .27, .005), M.screen, [-.155, .015, -.37], [0, 0, -.15]).add(box(.014, .15, .26, .008), M.gloss, [-.16, .035, .0], [0, 0, -.12]).add(box(.004, .13, .235), M.screen, [-.169, .035, 0], [0, 0, -.12]));
  b.add(box(.75, .22, .2, .03), M.plastic, [xs + .2, fl + .2, 0]).add(cyl(.012, .012, .12), M.chrome, [xs + .32, fl + .36, 0]).add(sph(.027), M.gloss, [xs + .32, fl + .43, 0]);
  const sw = [xd - .32, yd2 - .015, -.37];
  b.part('timon', { ex: [-.1, .65, -.3], lay: 2 });
  b.at(sw, () => b.add(torus(.185, .016, 'x', 44, 12), M.seat).add(box(.05, .1, .13, .03), M.plastic).add(box(.02, .035, .34, .01), M.plastic).add(box(.02, .17, .04, .01), M.plastic, [0, -.09, 0]), [0, 0, .38]);
  const rk = [ax - (c.longi ? -.2 : .2), c.longi ? .42 : .3]; b.add(rod([sw[0] + .04, sw[1] - .02, -.37], [fw - .02, fl + .28, -.33], .022), M.dsteel).add(rod([fw - .02, fl + .28, -.33], [rk[0], rk[1] + .03, -.2], .013), M.steel);

  /* ----- Motor ----- */
  let W; const E = c.engine, eng = [ax + E.dx, E.y, E.dz || 0];
  const rot = new T.Matrix4(); if (!E.longi) rot.makeRotationY(-PI / 2); rot.scale(V(E.sc, E.sc, E.sc)); rot.setPosition(...eng);
  b.frame(rot, () => { W = carEngine(b, E); }, [.25, 1.2, 0]);
  b.part('soportes_motor', { ex: [.2, .75, 0], lay: 3 });
  for (const p of c.longi ? [[eng[0], eng[1] - .02, .22], [eng[0], eng[1] - .02, -.22], [W.gearEnd[0] + .1, eng[1] - .1, 0]] : [[eng[0], eng[1] + .16, eng[2] + .3], [eng[0], eng[1] + .02, eng[2] - .56], [eng[0] - .22, eng[1] - .1, eng[2]]])
    b.add(cyl(.036, .036, .05, 'y', 22), M.rubber, p).add(box(.1, .012, .09, .003), M.dsteel, [p[0], p[1] + .03, p[2]]).add(cyl(.008, .008, .09, 'y', 6), M.zinc, p).add(box(.12, .012, .07, .003), M.dsteel, [p[0], p[1] - .03, p[2]]);

  /* ----- Admisión de aire ----- */
  const ab = c.longi ? [ax + .1, yB(ax) - .16, .55] : [ax - .1, yB(ax) - .13, -.55];
  b.part('filtro_aire', { ex: [.1, 1.1, ab[2] > 0 ? .5 : -.5], lay: 2 });
  b.at(ab, () => { b.add(box(.26, .1, .2, .02), M.plastic, [0, -.05, 0]).add(box(.27, .05, .21, .02), M.gloss, [0, .035, 0]).add(box(.23, .03, .17), M.white, [0, .003, 0]); for (let i = 0; i < 16; i++) b.add(box(.004, .032, .172), M.yellow, [-.105 + i * .014, .003, 0]); });
  const it = W.turboIn || W.throttle; b.add(tube([[ab[0], ab[1] + .03, ab[2] * .82], [lerp(ab[0], it[0], .5), Math.max(ab[1], it[1]) + .03, lerp(ab[2], it[2], .5)], it], .032), M.rubber);
  const rdx = xf - (c.longi ? .42 : .36), ry = ys + .36, rh = c.rh || .4;
  if (E.turbo) {
    b.part('intercooler', { ex: [.8, .35, 0], lay: 2 });
    b.add(box(.045, .16, .6, .006), M.alu, [rdx + .13, ry - .07, 0]).add(box(.055, .17, .05, .015), M.cast, [rdx + .13, ry - .07, .32]).add(box(.055, .17, .05, .015), M.cast, [rdx + .13, ry - .07, -.32]);
    for (let i = 0; i < 9; i++) b.add(box(.05, .004, .6), M.steel, [rdx + .13, ry - .14 + i * .0175, 0]);
    b.add(tube([W.turboOut, [rdx - .02, W.turboOut[1], .42], [rdx + .1, ry - .05, .42], [rdx + .13, ry - .07, .34]], .024), M.rubber).add(tube([[rdx + .13, ry - .07, -.34], [rdx + .08, ry, -.44], [rdx - .1, W.throttle[1] - .05, -.42], W.throttle], .024), M.rubber);
  }

  /* ----- Refrigeración ----- */
  b.part('radiador', { ex: [.95, .55, 0], lay: 2 });
  b.add(box(.03, rh, .64, .003), M.dsteel, [rdx, ry, 0]);
  for (let i = 0; i < 26; i++) b.add(box(.034, .003, .64), M.alu, [rdx, ry - rh / 2 + (i + .5) * rh / 26, 0]);
  two(() => b.add(box(.05, rh + .02, .045, .012), M.plastic, [rdx, ry, .34])); b.add(cyl(.024, .024, .02, 'y', 18), M.gloss, [rdx - .01, ry + rh / 2 - .004, .34]);
  b.part('ventilador', { ex: [.6, .8, 0], lay: 2 });
  b.add(torus(rh * .46, .012, 'x', 44, 8), M.plastic, [rdx - .06, ry, 0]); for (let i = 0; i < 4; i++) b.add(rod([rdx - .075, ry, 0], [rdx - .06, ry + Math.cos(i * PI / 2 + .4) * rh * .46, Math.sin(i * PI / 2 + .4) * rh * .46], .006), M.plastic);
  b.add(cyl(.035, .035, .04, 'x', 22), M.dsteel, [rdx - .085, ry, 0]);
  b.node({ kind: 'spin', pivot: [rdx - .055, ry, 0], axis: [1, 0, 0], rate: 1.4 }, () => { b.add(cyl(.04, .035, .03, 'x', 22), M.gloss, [rdx - .055, ry, 0]); for (let i = 0; i < 7; i++) b.add(box(.006, rh * .38, .055, .002), M.grey, [rdx - .055, ry + Math.cos(i * 2 * PI / 7) * rh * .25, Math.sin(i * 2 * PI / 7) * rh * .25], [i * 2 * PI / 7, .45, 0]); });
  b.part('mangueras', { ex: [.55, 1, 0], lay: 2 });
  b.add(tube([[rdx - .02, ry + rh / 2 - .05, -.34], [rdx - .12, ry + rh / 2 - .02, -.36], [lerp(rdx, W.thermo[0], .7), W.thermo[1] + .02, lerp(-.34, W.thermo[2], .7)], W.thermo], .017), M.rubber).add(tube([[rdx - .02, ry - rh / 2 + .06, .34], [rdx - .1, ry - rh / 2 + .05, .36], [rdx - .16, W.pump[1] - .1, .3], W.pump], .017), M.rubber);
  const ex = c.longi ? [ax - .1, yB(ax) - .14, -.58] : [ax + .16, yB(ax) - .14, .57];
  b.part('deposito', { ex: [.1, 1, ex[2] > 0 ? .5 : -.5], lay: 2 });
  b.add(box(.13, .13, .1, .035), M.tank, ex).add(box(.115, .06, .085, .025), M.red, [ex[0], ex[1] - .028, ex[2]]).add(cyl(.026, .026, .024, 'y', 18), M.gloss, [ex[0], ex[1] + .075, ex[2]]);

  /* ----- Eléctrico ----- */
  const bt = c.longi ? [ax + .22, yB(ax) - .24, -.55] : [ax + .15, yB(ax) - .24, -.55];
  b.part('bateria', { ex: [.15, 1.35, -.65], lay: 1 }); battery(b, bt, [.24, .18, .17]);
  b.part('fusiblera', { ex: [-.1, 1.4, .75], lay: 1 });
  const fb = c.longi ? [ax - .22, yB(ax) - .13, .55] : [ax - .12, yB(ax) - .13, .57];
  b.add(box(.2, .07, .12, .012), M.gloss, fb); for (let i = 0; i < 10; i++) b.add(box(.01, .014, .018, .001), [M.red, M.blue, M.yellow, M.orange, M.green][i % 5], [fb[0] - .07 + (i % 5) * .034, fb[1] + .04, fb[2] - .025 + (i > 4 ? .05 : 0)]);
  b.part('ecu', { ex: [-.2, 1.25, .3], lay: 2 });
  const ec = [fw + .06, yB(fw) - .24, .3]; b.add(box(.03, .13, .19, .006), M.alu, ec).add(box(.03, .03, .15, .004), M.gloss, [ec[0] + .01, ec[1] - .075, ec[2]]); for (let i = 0; i < 7; i++) b.add(box(.008, .11, .004), M.alu, [ec[0] + .018, ec[1], ec[2] - .075 + i * .025]);
  b.part('cableado', { ex: [0, 1.5, 0], lay: 2 });
  const ch = eng[1] + .42 * E.sc;
  b.add(tube([[bt[0], bt[1] + .12, bt[2] + .05], [bt[0] - .12, ch, -.42], [ax - .24, ch, 0], [ax - .2, ch, .4], fb], .012), M.liner).add(tube([[ax - .24, ch, .1], [ec[0] + .04, ec[1] + .05, .2], [ec[0] + .02, ec[1] - .07, .3]], .011), M.liner).add(tube([[bt[0], bt[1] + .11, bt[2]], [lerp(bt[0], W.starter[0], .5), W.starter[1] + .1, lerp(bt[2], W.starter[2], .5)], W.starter], .007), M.red).add(tube([fb, [fw + .05, fl + .3, .6], [0, fl + .04, hw - .22], [rx, fl + .06, hw - .25], [xr + .25, .7, hw - .3]], .008), M.liner).add(tube([fb, [ax + .3, yB(ax) - .14, .68], [xf - .35, .66, .6]], .008), M.liner);

  /* ----- Combustible ----- */
  const tk = pick ? [-.2, .5, -.28] : [rx + .52, ys + .16, 0], ts = pick ? [.95, .24, .3] : [.46, .2, .95];
  b.part('tanque', { ex: [0, -.35, pick ? -.8 : 0], lay: 4 }); b.add(box(...ts, .05), M.plastic, tk).add(tube([[tk[0] - ts[0] / 2 + .05, tk[1] + .05, pick ? -.4 : .42], [rx + (pick ? .45 : .12), .62, hw - .22], [rx - .05, yB(rx) - .2, hw - .07].map((v, i) => i === 2 && pick ? -v : v)], .02), M.plastic);
  for (const k of [-.3, .3]) b.add(pick ? box(.03, ts[1] + .015, ts[2] + .015, .01) : box(ts[0] + .015, ts[1] + .015, .03, .01), M.dsteel, pick ? [tk[0] + k, tk[1], tk[2]] : [tk[0], tk[1], k]);
  const pu = [tk[0], tk[1] + ts[1] / 2, tk[2] + (pick ? 0 : .15)];
  b.part('bomba_comb', { ex: [0, .5, pick ? -.8 : .1], lay: 3 }); b.add(cyl(.065, .065, .014, 'y', 32), M.gloss, [pu[0], pu[1] + .008, pu[2]]).add(cyl(.035, .035, .13, 'y', 24), M.white, [pu[0], pu[1] - .07, pu[2]]).add(cyl(.045, .05, .025, 'y', 24), M.gloss, [pu[0], pu[1] - .145, pu[2]]).add(rod([pu[0] + .03, pu[1] - .06, pu[2]], [pu[0] + .1, pu[1] - .11, pu[2]], .002), M.steel).add(box(.03, .02, .02, .008), M.gloss, [pu[0] + .11, pu[1] - .115, pu[2]]).add(cyl(.006, .006, .04, 'x', 10), M.steel, [pu[0] + .04, pu[1] + .03, pu[2]]);
  const ff = c.engine.diesel ? [ax - .28, yB(ax) - .2, .42] : [tk[0] + (pick ? .6 : .34), ys + .06, .3];
  b.part('filtro_comb', { ex: [0, c.engine.diesel ? 1.2 : -.35, .5], lay: 2 }); b.add(cyl(.036, .036, .1, c.engine.diesel ? 'y' : 'x', 26), c.engine.diesel ? M.dsteel : M.alu, ff).add(cyl(.007, .007, .16, c.engine.diesel ? 'y' : 'x', 10), M.steel, ff);
  b.part('lineas_comb', { ex: [0, -.2, .25], lay: 3 }); b.add(tube([[pu[0], pu[1] + .03, pu[2]], [ff[0] - .15, ys + .05, .3], [Math.min(ff[0] + .1, fw - .3), ys + .04, .3], [fw + .04, ys + .15, .3], [fw + .08, W.rail[1] - .1, W.rail[2]], W.rail], .0055), M.copper);

  /* ----- Escape ----- */
  const y = ys + .015, co = W.collector, side = c.longi ? -1 : 1, xe = c.longi ? co[0] - .3 : fw - .1, ze = c.longi ? co[2] : .05;
  b.part('catalizador', { ex: [0, -.35, .3 * side], lay: 3 });
  b.add(tube(c.longi ? [co, [co[0] - .1, y + .12, co[2]], [xe, y + .06, ze]] : [co, [co[0] + .02, y + .08, co[2]], [co[0] - .12, y + .01, .05], [xe, y + .03, ze]], .026), M.hot).add(loft([{ x: xe + .02, y: y + .04, w: .03, u: .03, d: .03, n: 2 }, { x: xe - .07, y: y + .04, w: .08, u: .055, d: .055, n: 2.2 }, { x: xe - .24, y: y + .04, w: .08, u: .055, d: .055, n: 2.2 }, { x: xe - .33, y: y + .04, w: .03, u: .03, d: .03, n: 2 }], 30, 28), M.hot);
  b.part('sensor_o2', { ex: [.05, .1, .45 * side], lay: 2 }); const o2 = c.longi ? [co[0] - .06, y + .19, co[2]] : [co[0] + .02, y + .1, co[2]]; b.at(o2, () => b.add(cyl(.008, .008, .035, 'z', 14), M.steel, [0, 0, .04]).add(cyl(.011, .011, .012, 'z', 6), M.zinc, [0, 0, .03]).add(tube([[0, 0, .055], [-.02, .05, .09], [-.03, .12, .08]], .003), M.liner), c.longi ? [0, PI, 0] : [0, 0, 0]);
  b.part('silenciador', { ex: [-.35, -.4, .2 * side], lay: 2 });
  const mx = pick ? [rx + .5, .36, .3] : [xr + .32, ys + .12, .0], x1 = xe - .32;
  if (pick) b.add(tube([[x1, y + .04, ze], [x1 - .3, y + .02, -.1], [mx[0] + .3, y + .05, .28], [mx[0] + .2, mx[1], .3]], .026), M.hot).add(loft([.24, .2, -.2, -.24].map((d, i) => ({ x: mx[0] + d, y: mx[1], w: i % 3 ? .1 : .07, u: i % 3 ? .07 : .05, d: i % 3 ? .07 : .05, n: 2.6 })), 26, 28), M.steel).add(tube([[mx[0] - .22, mx[1], .3], [rx + .1, .62, .34], [rx - .3, .55, .4], [rx - .48, .42, hw - .3], [rx - .55, .4, hw - .05]], .026), M.hot);
  else b.add(tube([[x1, y + .04, ze], [0, y + .02, 0], [rx + .55, y + .02, .0], [rx + .1, y + .16, .28], [rx - .22, y + .12, .3], [mx[0] + .02, mx[1], .26]], .025), M.hot).add(loft([-.12, -.1, .1, .12].map((d, i) => ({ x: d * 1.0, y: 0, w: i % 3 ? .3 : .27, u: i % 3 ? .075 : .06, d: i % 3 ? .075 : .06, n: 3 })), 26, 30), M.steel, mx).add(tube([[mx[0] - .05, mx[1], .24], [mx[0] - .16, mx[1] - .02, .4], [xr + .0, ys + .05, .46]], .022), M.hot).add(cyl(.03, .03, .09, 'x', 24, true), M.chrome, [xr + .02, ys + .05, .46]);

  /* ----- Transmisión a ruedas ----- */
  const cv = (a, d) => { b.add(rod(a, d, .012), M.steel); const q = V(...d).sub(V(...a)).normalize(); for (const [p, s] of [[a, 1], [d, -1]]) { const at = V(...p).addScaledVector(q, .04 * s); const g = lathe([[0, -.05], [.038, -.05], [.038, -.02], [.034, 0], [.036, .008], [.028, .016], [.03, .024], [.02, .032], [.022, .04], [.013, .055], [0, .055]], 'y', 26); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), q.clone().multiplyScalar(s))); b.add(g, M.rubber, at.toArray()); } };
  const zh = zt - c.W / 2 - .02;
  if (!c.longi) { b.part('palieres', { ex: [.1, -.1, .55], lay: 4 }); cv(W.diffR, [ax, cy, zh]); b.part('palieres', { ex: [.1, -.1, -.55], lay: 4 }); cv(W.diffL, [ax, cy, -zh]); }
  if (c.awd) {
    const g = W.gearEnd, tc = c.longi ? [g[0] - .1, g[1] - .03, .03] : [ax - .16, cy + .02, .1];
    b.part('transfer', { ex: [0, -.3, .35], lay: 4 }); b.add(cyl(.09, .09, .1, 'x', 30), M.alu, tc).add(cyl(.065, .065, .1, 'x', 26), M.alu, [tc[0], tc[1] - .06, tc[2] + (c.longi ? .13 : .0)]).add(cyl(.04, .04, .06, 'x', 22), M.dsteel, [tc[0] - .07, tc[1], tc[2]]);
    const df = [rx, cy + .01, 0], st = [tc[0] - .1, tc[1], tc[2]], en = [rx + .17, cy + .02, 0], uj = p => b.add(cyl(.02, .02, .09, 'y', 14), M.dsteel, p).add(cyl(.02, .02, .09, 'z', 14), M.dsteel, p).add(cyl(.045, .045, .012, 'x', 24), M.steel, p);
    b.part('cardan', { ex: [0, -.45, 0], lay: 3 }).add(rod(st, en, .034, .034, 24), M.steel); uj(st); uj(en); const md = [(st[0] + en[0]) / 2, (st[1] + en[1]) / 2, (st[2] + en[2]) / 2]; b.add(cyl(.055, .055, .04, 'x', 24), M.rubber, md);
    b.part('diferencial', { ex: [-.2, -.35, 0], lay: 4 }).add(sph(.115, 28), M.cast, df, null, [1, 1, .85]).add(cyl(.045, .065, .12, 'x', 26), M.cast, [df[0] + .12, df[1], 0], [0, PI, 0]).add(cyl(.09, .09, .02, 'x', 28), M.dsteel, [df[0] - .1, df[1], 0]); for (let i = 0; i < 8; i++) b.add(cyl(.006, .006, .01, 'x', 6), M.zinc, [df[0] - .113, df[1] + Math.cos(i * PI / 4) * .075, Math.sin(i * PI / 4) * .075]);
    if (pick) { two(() => b.add(rod([rx, cy, .08], [rx, cy, zh], .04, .034), M.cast)); b.part('palieres', { ex: [.35, -.2, .5], lay: 4 }); cv([ax + .02, cy + .02, .12], [ax, cy, zh]); b.part('palieres', { ex: [.35, -.2, -.5], lay: 4 }); cv([ax + .02, cy + .02, -.12], [ax, cy, -zh]); b.part('diferencial', { ex: [.4, -.35, 0], lay: 4 }).add(sph(.095, 24), M.cast, [ax + .02, cy + .02, 0]).add(rod([ax - .02, cy + .02, .04], [tc[0], tc[1] - .05, .16], .02), M.steel); }
    else { b.part('palieres', { ex: [-.1, -.1, .55], lay: 4 }); cv([rx, cy, .1], [rx, cy, zh]); b.part('palieres', { ex: [-.1, -.1, -.55], lay: 4 }); cv([rx, cy, -.1], [rx, cy, -zh]); }
  }

  /* ----- Suspensión, dirección, frenos y ruedas ----- */
  const strut = (id, x, yt, yb, z0, z1, r, ex) => {
    b.part(id, { ex, lay: 3 }); const a = [x - .03, yt, z0], d = [x, yb, z1], mid = k => [lerp(a[0], d[0], k), lerp(a[1], d[1], k), lerp(a[2], d[2], k)], q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(a[0] - d[0], a[1] - d[1], a[2] - d[2]).normalize()), L = Math.hypot(yt - yb, z1 - z0);
    b.add(rod(d, mid(.45), .026), M.gloss).add(rod(mid(.5), a, .011), M.chrome).add(spring(r, L * .55, 5.5, .0075).applyQuaternion(q), c.springs || M.blue, mid(.3)).add(cyl(r + .016, r + .012, .012, 'y', 26).applyQuaternion(q), M.dsteel, mid(.6)).add(cyl(r + .014, r + .014, .014, 'y', 26).applyQuaternion(q), M.dsteel, mid(.02)).add(cyl(r - .01, r - .01, .03, 'y', 22).applyQuaternion(q), M.rubber, mid(.0)).add(rod(mid(.5), mid(.72), .02), M.rubber);
    for (let i = 0; i < 3; i++) b.add(cyl(.005, .005, .03, 'y', 6), M.zinc, [a[0] + Math.cos(i * 2.1) * .04, a[1] + .015, a[2] + Math.sin(i * 2.1) * .04]);
  };
  two(k => {
    strut('amort_del', ax, c.ystrut, cy + .06, zt - .17, zh - .03, .06, [.15, .45, .3]);
    b.part('brazos', { ex: [.15, -.35, .35], lay: 4 }).add(ext([[-.03, 0], [.03, 0], [.09, -.3], [-.2, -.32], [-.21, -.28], [-.05, -.2]].map(p => [p[0], p[1]]), .022, .006), M.iron, [ax, cy - .11, zh], [PI / 2, 0, 0]).add(cyl(.022, .022, .05, 'x', 18), M.rubber, [ax + .06, cy - .11, zh - .3]).add(cyl(.026, .026, .05, 'y', 18), M.rubber, [ax - .19, cy - .11, zh - .3]).add(sph(.022), M.steel, [ax, cy - .095, zh]).add(cyl(.012, .012, .05), M.steel, [ax, cy - .075, zh]);
    for (const [x, s] of [[ax, 1], [rx, -1]]) {
      b.part('rodajes', { ex: [.05 * s, .05, .5], lay: 4 }).add(cyl(.045, .045, .05, 'z', 28), M.steel, [x, cy, zh + .02]).add(cyl(.065, .065, .012, 'z', 30), M.steel, [x, cy, zh + .055]).add(box(.07, .24, .04, .015), M.iron, [x, cy - .0, zh - .02]);
      for (let i = 0; i < 10; i++) b.add(sph(.0075, 10), M.chrome, [x + Math.cos(i * PI / 5) * .034, cy + Math.sin(i * PI / 5) * .034, zh + .046]);
      for (let i = 0; i < 5; i++) b.add(cyl(.006, .006, .035, 'z', 8), M.zinc, [x + Math.cos(i * 2 * PI / 5 + .3) * .048, cy + Math.sin(i * 2 * PI / 5 + .3) * .048, zh + .075]);
    }
    const rd = c.r * .78, fz = zh + .045;
    b.part('discos_del', { ex: [.1, 0, .72], lay: 2 }).node({ kind: 'spin', pivot: [ax, cy, fz], axis: [0, 0, -1], rate: .35, road: 1 }, () => b.at([ax, cy, fz], () => disc(b, rd)));
    b.part('calipers', { ex: [.25, .22, .82], lay: 1 }); caliper([ax, cy, fz], rd, -.35);
    b.part('pastillas', { ex: [.42, .34, .72], lay: 2 }); pads([ax, cy, fz], rd, -.35);
    if (c.rdisc) {
      b.part('freno_post', { ex: [-.1, 0, .72], lay: 2 }).node({ kind: 'spin', pivot: [rx, cy, fz], axis: [0, 0, -1], rate: .35, road: 1 }, () => b.at([rx, cy, fz], () => disc(b, rd * .94, .075, false)));
      b.part('calipers', { ex: [-.25, .22, .82], lay: 1 }); caliper([rx, cy, fz], rd * .94, PI + .35); b.part('pastillas', { ex: [-.42, .34, .72], lay: 2 }); pads([rx, cy, fz], rd * .94, PI + .35);
    } else {
      b.part('freno_post', { ex: [-.1, 0, .78], lay: 2 }).node({ kind: 'spin', pivot: [rx, cy, fz], axis: [0, 0, -1], rate: .35, road: 1 }, () => { b.add(lathe([[.03, .03], [rd * .9, .03], [rd * .92, .02], [rd * .92, -.045], [rd * .86, -.045], [rd * .86, .018], [.03, .018]], 'z', 48), M.iron, [rx, cy, fz]); for (let i = 0; i < 5; i++) b.add(cyl(.007, .007, .02, 'z', 8), M.steel, [rx + Math.cos(i * 1.257) * .05, cy + Math.sin(i * 1.257) * .05, fz + .03]); });
      b.part('zapatas', { ex: [-.18, .05, .56], lay: 3 }); for (const s of [0, PI]) b.add(torus(rd * .82, .009, 'z', 26, 6, PI * .72), M.hot, [rx, cy, fz - .01], [0, 0, s + .44 - PI / 2], [1, 1, 2]).add(torus(rd * .76, .006, 'z', 26, 6, PI * .78), M.dsteel, [rx, cy, fz - .01], [0, 0, s + .34 - PI / 2], [1, 1, 2]);
      b.add(spring(.008, rd * 1.1, 14, .0016), M.steel, [rx, cy - rd * .4, fz - .02], [0, 0, PI / 2]).add(cyl(.014, .014, .06, 'x', 14), M.alu, [rx, cy + rd * .68, fz - .012]);
    }
    for (const [x, s] of [[ax, 1], [rx, -1]]) { b.part('neumaticos', { ex: [.15 * s, 0, 1.15], lay: 0 }); b.node({ kind: 'spin', pivot: [x, cy, zt], axis: [0, 0, -1], rate: .35, road: 1 }, () => b.at([x, cy, zt], () => wheel(b, { R, W: c.W, r: c.r, style: c.spokes, twin: c.twin, rim: c.rim }))); }
    // trasera
    if (c.leaf) {
      b.part('muelles', { ex: [-.1, -.3, .45], lay: 3 }); for (let i = 0; i < 5; i++) { const l = .62 - i * .11, n = 10; b.add(tube(Array.from({ length: n + 1 }, (_, j) => { const t = j / n * 2 - 1; return [rx + t * l, cy + .1 + .1 * t * t * (l / .62) ** 2 + (4 - i) * .011 - .02, .46]; }), .006), M.dsteel, null, null, [1, 1, 1]); for (const dz of [-.022, .022]) b.add(tube(Array.from({ length: n + 1 }, (_, j) => { const t = j / n * 2 - 1; return [rx + t * l, cy + .1 + .1 * t * t * (l / .62) ** 2 + (4 - i) * .011 - .02, .46 + dz]; }), .006), M.dsteel); }
      b.add(cyl(.025, .025, .07, 'z', 18), M.rubber, [rx + .63, cy + .22, .46]).add(cyl(.025, .025, .07, 'z', 18), M.rubber, [rx - .63, cy + .22, .46]); for (const dx of [-.05, .05]) b.add(box(.012, .17, .085, .004), M.zinc, [rx + dx, cy + .07, .46]);
      b.part('amort_post', { ex: [-.3, .1, .3], lay: 3 }).add(rod([rx - .04, cy + .02, .56], [rx - .13, cy + .24, .5], .028), M.gloss).add(rod([rx - .13, cy + .24, .5], [rx - .19, cy + .4, .46], .01), M.chrome);
    } else {
      strut('amort_post', rx, c.ystrut - .04, cy - .02, zt - .22, zh - .06, .052, [-.15, .5, .3]);
    }
    b.part('terminales', { ex: [-.2, -.05, .5], lay: 3 }); const t0 = [rk[0], rk[1], .36], t1 = [ax + (c.longi ? .13 : -.13), cy - .02, zh - .02]; b.add(rod(t0, t1, .008), M.steel).add(sph(.018), M.dsteel, t1).add(cyl(.009, .009, .05), M.zinc, t1).add(cyl(.011, .011, .03, 'z', 6), M.zinc, [lerp(t0[0], t1[0], .75), lerp(t0[1], t1[1], .75), lerp(t0[2], t1[2], .75)]);
  });
  function caliper([x, y, z], r, a) { b.at([x, y, z], () => b.add(ext([[r * .62, -.085], [r + .022, -.075], [r + .022, .075], [r * .62, .085]], .03, .008), c.cal || M.dsteel, [0, 0, .034]).add(ext([[r * .62, -.08], [r + .022, -.07], [r + .022, .07], [r * .62, .08]], .05, .008), c.cal || M.dsteel, [0, 0, -.046]).add(box(.02, .13, .08, .004), c.cal || M.dsteel, [r + .016, 0, -.004]).add(cyl(.026, .026, .02, 'z', 22), M.steel, [r * .84, 0, -.075]).add(cyl(.005, .005, .03, 'z', 8), M.brass, [r * .9, .05, -.08]), [0, 0, a]); }
  function pads([x, y, z], r, a) { b.at([x, y, z], () => { for (const s of [-1, 1]) b.add(ext([[r * .66, -.06], [r * .97, -.065], [r * .97, .065], [r * .66, .06]], .009, .002), M.hot, [0, 0, s * .0165]).add(ext([[r * .64, -.066], [r * .99, -.07], [r * .99, .07], [r * .64, .066]], .005, .001), M.red, [0, 0, s * .024]); }, [0, 0, a]); }
  if (!c.leaf) b.part('eje_post', { ex: [-.1, -.35, 0], lay: 4 }).add(tube([[rx, cy - .05, -zh + .03], [rx + .28, cy - .03, -zh + .16], [rx + .3, cy - .02, 0], [rx + .28, cy - .03, zh - .16], [rx, cy - .05, zh - .03]], .03), M.iron);
  b.part('barra_estab', { ex: [.3, -.2, 0], lay: 4 }).add(tube([[ax + .02, cy + .05, zh - .1], [ax - .22, cy - .03, zh - .16], [ax - .25, cy - .06, .3], [ax - .25, cy - .06, -.3], [ax - .22, cy - .03, -zh + .16], [ax + .02, cy + .05, -zh + .1]], .011), M.gloss); two(() => b.add(rod([ax + .02, cy + .05, zh - .1], [ax + .0, cy + .24, zh - .09], .005), M.steel).add(box(.04, .04, .035, .008), M.rubber, [ax - .25, cy - .06, .28]));
  b.part('cremallera', { ex: [-.25, .05, 0], lay: 4 }).add(cyl(.025, .025, .5, 'z', 22), M.alu, [rk[0], rk[1], 0]).add(cyl(.012, .012, .72, 'z', 14), M.chrome, [rk[0], rk[1], 0]).add(cyl(.03, .03, .07, 'y', 20), M.alu, [rk[0], rk[1] + .02, -.2]); two(() => { for (let i = 0; i < 6; i++) b.add(torus(.022 - i * .0012, .005, 'z', 20, 6), M.rubber, [rk[0], rk[1], .26 + i * .014]); });

  // Hidráulica de freno
  const mc = [fw + .16, yB(fw) - .2, -.36];
  b.part('bomba_freno', { ex: [-.05, 1.15, -.3], lay: 2 }).add(lathe([[0, -.05], [.1, -.045], [.118, 0], [.1, .045], [.03, .06], [0, .06]], 'x', 36), M.gloss, [mc[0] - .1, mc[1], mc[2]]).add(cyl(.02, .02, .13, 'x', 20), M.alu, [mc[0] + .02, mc[1], mc[2]]).add(box(.12, .055, .07, .015), M.tank, [mc[0] + .02, mc[1] + .055, mc[2]]).add(cyl(.022, .022, .018, 'y', 18), M.yellow, [mc[0] + .02, mc[1] + .092, mc[2]]);
  const ab2 = [ax - .06, cy + .28, -zt + .3];
  b.part('abs', { ex: [.05, 1, -.7], lay: 2 }).add(box(.09, .08, .08, .006), M.alu, ab2).add(box(.09, .09, .035, .006), M.gloss, [ab2[0], ab2[1], ab2[2] - .055]).add(cyl(.028, .028, .07, 'z', 22), M.dsteel, [ab2[0], ab2[1], ab2[2] + .07]);
  b.part('lineas_freno', { ex: [0, -.12, 0], lay: 3 }); const ln = (...p) => b.add(tube(p, .0042), M.zinc);
  ln([mc[0] + .02, mc[1] - .02, mc[2]], [mc[0] + .02, mc[1] - .12, mc[2]], ab2); ln(ab2, [ax + .05, cy + .2, -zh + .02], [ax + .05, cy + .04, -zh]); ln(ab2, [fw + .05, cy + .1, -.3], [fw + .05, cy + .1, .3], [ax + .05, cy + .2, zh - .02], [ax + .05, cy + .04, zh]); ln(ab2, [fw, ys + .06, -.42], [0, ys + .05, -.44], [rx + .3, ys + .1, -.44], [rx, cy + .06, -zh]); ln([rx + .3, ys + .1, -.44], [rx + .25, cy + .06, 0], [rx, cy + .06, zh]);
  b.part('freno_mano', { ex: [-.1, .7, .15], lay: 2 }).add(rod([xs + .02, fl + .28, .07], [xs + .28, fl + .37, .07], .014), M.seat).add(cyl(.007, .007, .02, 'x', 10), M.chrome, [xs + .29, fl + .375, .07], [0, 0, .3]).add(tube([[xs, fl + .27, .07], [xs - .3, ys + .05, .05], [rx + .3, ys + .08, .2], [rx, cy, zh - .05]], .004), M.liner).add(tube([[xs - .3, ys + .05, .05], [rx + .3, ys + .08, -.2], [rx, cy, -zh + .05]], .004), M.liner);
}

export function battery(b, p, [l, h, w]) {
  b.at(p, () => {
    b.add(box(l, h * .82, w, .008), M.gloss, [0, -h * .06, 0]).add(box(l + .004, h * .16, w + .004, .008), M.grey, [0, h * .42, 0]).add(box(l * .7, h * .38, .002), M.blue, [0, -h * .05, w / 2 + .001]).add(box(l * .7, h * .38, .002), M.blue, [0, -h * .05, -w / 2 - .001]);
    b.add(cyl(.0085 * l * 4.2, .0075 * l * 4.2, .022, 'y', 16), M.steel, [l * .36, h * .56, w * .3]).add(cyl(.0085 * l * 4.2, .0075 * l * 4.2, .022, 'y', 16), M.steel, [-l * .36, h * .56, w * .3]).add(box(l * .13, .016, l * .15, .004), M.red, [l * .36, h * .57, w * .3]).add(box(l * .13, .016, l * .15, .004), M.liner, [-l * .36, h * .57, w * .3]);
  });
}
