// Kit de modelado procedural: primitivas, superficies de carrocería y armador de piezas.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const V = (x, y, z) => new T.Vector3(x, y, z);
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

/* ---------- Materiales ---------- */
const std = (color, metalness, roughness, extra) => new T.MeshStandardMaterial({ color, metalness, roughness, ...extra });
export const paint = color => new T.MeshPhysicalMaterial({ color, metalness: .55, roughness: .38, clearcoat: 1, clearcoatRoughness: .04, side: T.DoubleSide });
export const MAT = {
  steel: std(0xa9afb5, .95, .32), dsteel: std(0x5b6168, .9, .42), alu: std(0xc6cace, .9, .38), cast: std(0x83888d, .75, .58),
  iron: std(0x4a4d50, .8, .6), chrome: std(0xf2f4f6, 1, .07), rubber: std(0x141516, 0, .86), tyre: std(0x17181a, 0, .8),
  plastic: std(0x1d1f22, .05, .55, { side: T.DoubleSide }), gloss: std(0x0b0c0e, .3, .14, { side: T.DoubleSide }), grey: std(0x4b5057, .2, .6), light: std(0xb9bec4, .1, .5),
  copper: std(0xc77a42, 1, .3), brass: std(0xcaa550, 1, .32), zinc: std(0xbfae74, .9, .4), white: std(0xeceff1, 0, .35),
  red: std(0xc22a22, .15, .4), blue: std(0x2b5fae, .15, .4), yellow: std(0xe0b21c, .1, .45), orange: std(0xe0641c, .1, .45), green: std(0x1f7a4d, .1, .5),
  seat: std(0x25262a, 0, .72), seat2: std(0x4a4640, 0, .8), carpet: std(0x1a1b1d, 0, 1), canvas: std(0x1c2a3a, 0, .85, { side: T.DoubleSide }),
  hot: std(0x7d6a58, .9, .42), alloy: std(0xd3d7db, .95, .25), dalloy: std(0x3a3e44, .85, .32), liner: std(0x0d0e0f, 0, .95, { side: T.DoubleSide }),
  glass: new T.MeshPhysicalMaterial({ color: 0x0e1a20, metalness: .1, roughness: .03, transparent: true, opacity: .52, side: T.DoubleSide, envMapIntensity: 1.6, depthWrite: false }),
  lens: new T.MeshPhysicalMaterial({ color: 0xdfeaf2, metalness: 0, roughness: .02, transparent: true, opacity: .2, side: T.DoubleSide, envMapIntensity: 1.7, depthWrite: false }),
  redlens: std(0xa80d14, .1, .12, { emissive: 0x8a0208, emissiveIntensity: .55, side: T.DoubleSide }),
  amber: std(0xe58212, .1, .15, { emissive: 0x7a3a00, emissiveIntensity: .5, side: T.DoubleSide }),
  led: std(0xffffff, 0, .3, { emissive: 0xeaf4ff, emissiveIntensity: 1.6, side: T.DoubleSide }),
  screen: std(0x0a1420, 0, .2, { emissive: 0x2c6ea8, emissiveIntensity: .7 }),
  tank: new T.MeshPhysicalMaterial({ color: 0xe6ecee, roughness: .3, transparent: true, opacity: .62 }),
};
for (const k in MAT) MAT[k].name = k;

/* ---------- Primitivas (eje indicado por 'x','y','z') ---------- */
const orient = (g, a) => a === 'x' ? g.rotateZ(-Math.PI / 2) : a === 'z' ? g.rotateX(Math.PI / 2) : g;
export const cyl = (r1, r2, h, a = 'y', n = 28, open = false) => orient(new T.CylinderGeometry(r2, r1, h, n, 1, open), a);
export const box = (w, h, d, r = 0) => r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new T.BoxGeometry(w, h, d);
export const sph = (r, n = 20) => new T.SphereGeometry(r, n, Math.round(n * .6));
export const torus = (R, r, a = 'y', n = 40, m = 10, arc = TAU) => { const g = new T.TorusGeometry(R, r, m, n, arc); return a === 'y' ? g.rotateX(Math.PI / 2) : a === 'x' ? g.rotateY(Math.PI / 2) : g; };
// El perfil se orienta solo para que las normales miren siempre hacia afuera.
export const lathe = (pts, a = 'y', n = 40) => orient(new T.LatheGeometry((area(pts) < 0 ? pts.slice().reverse() : pts).map(p => new T.Vector2(p[0], p[1])), n), a);
const volume = g => { const p = g.attributes.position, i = g.index.array, a = V(), b = V(), c = V(); let v = 0; for (let k = 0; k < i.length; k += 3) { a.fromBufferAttribute(p, i[k]); b.fromBufferAttribute(p, i[k + 1]); c.fromBufferAttribute(p, i[k + 2]); v += a.dot(b.cross(c)); } return v; };
export const tube = (pts, r, closed = false, n) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p)), closed, 'centripetal'), n || Math.max(8, pts.length * 9), r, 9, closed);
export const rod = (a, b, r, r2 = r, n = 14) => {
  const p = V(...a), q = V(...b), d = q.clone().sub(p), g = new T.CylinderGeometry(r2, r, d.length(), n);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); return g.translate(...p.add(q).multiplyScalar(.5).toArray());
};
export const ext = (pts, depth, bevel = .004, holes = []) => {
  const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  for (const h of holes) s.holes.push(new T.Path(h.map(p => new T.Vector2(p[0], p[1]))));
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(.0005, depth - 2 * bevel), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 8 });
  return g.translate(0, 0, -(depth - 2 * bevel) / 2);
};
export const circle = (r, n = 24, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i / n * TAU), cy + r * Math.sin(i / n * TAU)]);
export const gear = (r, teeth, depth, w, hole = 0) => {
  const p = []; for (let i = 0; i < teeth; i++) for (const [o, h] of [[0, 0], [.22, depth], [.5, depth], [.72, 0]]) { const a = (i + o) / teeth * TAU; p.push([(r + h) * Math.cos(a), (r + h) * Math.sin(a)]); }
  return ext(p, w, .0008, hole ? [circle(hole, 20)] : []);
};
export const spring = (r, h, turns, wire, r2 = r) => {
  const p = [], n = Math.round(turns * 14);
  for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * TAU, R = lerp(r, r2, t); p.push(V(R * Math.cos(a), (t - .5) * h, R * Math.sin(a))); }
  return new T.TubeGeometry(new T.CatmullRomCurve3(p), n * 2, wire, 7);
};
// Correa o cadena alrededor de poleas [x,y,r] en el plano XY (envolvente convexa).
export const beltPath = pulleys => {
  const pts = pulleys.flatMap(([x, y, r]) => circle(r, 28, x, y)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of pts) { while (lo.length > 1 && cr(lo.at(-2), lo.at(-1), p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.reverse()) { while (up.length > 1 && cr(up.at(-2), up.at(-1), p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
};
export const belt = (pulleys, w, th = .004) => ext(beltPath(pulleys.map(([x, y, r]) => [x, y, r + th])), w, 0, [beltPath(pulleys)]);
export const chain = (pulleys, w, pitch = .0135) => {
  const c = new T.CatmullRomCurve3(beltPath(pulleys).map(p => V(p[0], p[1], 0)), true), n = Math.round(c.getLength() / pitch), out = [];
  for (let i = 0; i < n; i++) {
    const u = i / n, p = c.getPointAt(u), t = c.getTangentAt(u), a = Math.atan2(t.y, t.x), ww = i % 2 ? w : w * .62;
    for (const s of [-1, 1]) out.push(new T.BoxGeometry(pitch * 1.25, pitch * .72, w * .14).translate(0, 0, s * ww / 2).rotateZ(a).translate(p.x, p.y, 0));
    out.push(orient(new T.CylinderGeometry(pitch * .3, pitch * .3, w * .8, 6), 'z').translate(p.x, p.y, 0));
  }
  return merge(out);
};
// Superficie paramétrica en rejilla: f(u,v)->[x,y,z], u,v en 0..1
export const grid = (f, nu, nv, flip = false) => {
  const P = [], I = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P.push(...f(i / nu, j / nv));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; flip ? I.push(a, a + 1, b, b, a + 1, b + 1) : I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
};
// Volumen por secciones superelípticas a lo largo de X: {x,y,w,u,d,n,z}
export const loft = (secs, nu = 40, nv = 36) => {
  const keys = ['x', 'y', 'w', 'u', 'd', 'n', 'z'], cs = {}, N = secs.length;
  for (const k of keys) cs[k] = secs.map(s => s[k] ?? (k === 'n' ? 2.4 : 0));
  const at = (k, t) => { const f = t * (N - 1), i = Math.min(N - 2, Math.floor(f)), u = f - i, a = cs[k], p1 = a[i], p2 = a[i + 1], p0 = a[i - 1] ?? 2 * p1 - p2, p3 = a[i + 2] ?? 2 * p2 - p1; return .5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u); };
  const f = (u, v) => {
    const e = u < .06 ? Math.sqrt(Math.max(0, 1 - (1 - u / .06) ** 2)) : u > .94 ? Math.sqrt(Math.max(0, 1 - ((u - .94) / .06) ** 2)) : 1;
    const n = 2 / Math.max(1.6, at('n', u)), a = v * TAU, c = Math.cos(a), s = Math.sin(a), k = lerp(.55, 1, e) * (u === 0 || u === 1 ? 0 : 1);
    return [at('x', u), at('y', u) + k * (s > 0 ? at('u', u) : at('d', u)) * Math.sign(s) * Math.abs(s) ** n, at('z', u) + k * at('w', u) * Math.sign(c) * Math.abs(c) ** n];
  };
  let g = grid(f, nu, nv); if (volume(g) < 0) g = grid(f, nu, nv, true); const nr = g.attributes.normal;
  for (let i = 0; i <= nu; i++) { const a = i * (nv + 1), b = a + nv, n = V(nr.getX(a) + nr.getX(b), nr.getY(a) + nr.getY(b), nr.getZ(a) + nr.getZ(b)).normalize(); nr.setXYZ(a, n.x, n.y, n.z); nr.setXYZ(b, n.x, n.y, n.z); }
  return g;
};
// Guardafango: arco alrededor de la rueda
export const arcShell = (R, w, a0, a1, drop = .03, th = .003) => {
  const f = r => (u, v) => { const a = lerp(a0, a1, u), t = v * 2 - 1, rr = r - drop * Math.abs(t) ** 3; return [rr * Math.cos(a), rr * Math.sin(a), t * w / 2]; };
  return merge([grid(f(R), 28, 12, true), grid(f(R - th), 28, 12, false)]);
};
export function merge(list) {
  return mergeGeometries(list.map(g => {
    const o = new T.BufferGeometry(); o.setAttribute('position', g.attributes.position); o.setAttribute('normal', g.attributes.normal);
    o.setIndex(g.index ? Array.from(g.index.array) : Array.from({ length: g.attributes.position.count }, (_, i) => i)); return o;
  }));
}

/* ---------- Superficies de panel: polígono 2D -> superficie curva 3D con espesor ---------- */
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const insetPoly = (p, d) => p.map((b, i) => {
  const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length];
  const n = (u, v) => { const x = v[0] - u[0], y = v[1] - u[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; };
  const n1 = n(a, b), n2 = n(b, c), k = Math.max(.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
  return [b[0] + d * (n1[0] + n2[0]) / k, b[1] + d * (n1[1] + n2[1]) / k];
});
export function surf(outline, holes, map, { len = .085, th = .014, gap = .003, flip = false, lim } = {}) {
  const ccw = p => area(p) < 0 ? p.slice().reverse() : p.slice();
  const clean = p => p.filter((a, i) => { const b = p[(i + 1) % p.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-5; });
  let out = insetPoly(clean(ccw(outline)), gap); const hs = (holes || []).map(h => insetPoly(clean(ccw(h)), -gap).reverse());
  const pts = [...out, ...hs.flat()], v2 = a => a.map(p => new T.Vector2(p[0], p[1]));
  let tris = T.ShapeUtils.triangulateShape(v2(out), hs.map(v2));
  const P3 = pts.map(p => map(p[0], p[1]));
  for (let it = 0; it < 9; it++) {
    const mid = new Map(), next = [], key = (a, b) => a < b ? a * 1e6 + b : b * 1e6 + a; let any = false;
    const m = (a, b) => {
      if (P3[a].distanceTo(P3[b]) <= len) return -1; const k = key(a, b); if (mid.has(k)) return mid.get(k);
      const q = [(pts[a][0] + pts[b][0]) / 2, (pts[a][1] + pts[b][1]) / 2]; pts.push(q); P3.push(map(q[0], q[1])); mid.set(k, pts.length - 1); any = true; return pts.length - 1;
    };
    for (const [a, b, c] of tris) {
      const x = m(a, b), y = m(b, c), z = m(c, a), n = (x >= 0) + (y >= 0) + (z >= 0);
      if (!n) next.push([a, b, c]);
      else if (n === 3) next.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]);
      else if (n === 1) x >= 0 ? next.push([a, x, c], [x, b, c]) : y >= 0 ? next.push([a, b, y], [a, y, c]) : next.push([a, b, z], [z, b, c]);
      else if (x < 0) next.push([a, b, y], [a, y, z], [z, y, c]);
      else if (y < 0) next.push([a, x, z], [x, b, c], [x, c, z]);
      else next.push([a, x, c], [x, b, y], [x, y, c]);
    }
    tris = next; if (!any) break;
  }
  const e = 8e-4, nrm = pts.map(([s, y]) => { const a = map(lim ? Math.min(lim[1], s + e) : s + e, y).sub(map(lim ? Math.max(lim[0], s - e) : s - e, y)), b = map(s, y + e).sub(map(s, y - e)); const n = b.cross(a).normalize(); return flip ? n.negate() : n; });
  const pos = [], nor = [], idx = [], push = (p, n) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); return pos.length / 3 - 1; };
  P3.forEach((p, i) => push(p, nrm[i]));
  const edges = new Map();
  for (const [a, b, c] of tris) {
    flip ? idx.push(a, b, c) : idx.push(a, c, b);
    for (const [u, w] of [[a, b], [b, c], [c, a]]) { const r = w * 1e6 + u; edges.has(r) ? edges.delete(r) : edges.set(u * 1e6 + w, [u, w]); }
  }
  if (th) for (const [u, w] of edges.values()) {
    const a = P3[u], b = P3[w], a2 = a.clone().addScaledVector(nrm[u], -th), b2 = b.clone().addScaledVector(nrm[w], -th), n = b.clone().sub(a).cross(nrm[u]).normalize(); if (!flip) n.negate();
    const i = push(a, n), j = push(b, n), k = push(a2, n), l = push(b2, n); flip ? idx.push(i, k, j, j, k, l) : idx.push(i, j, k, j, l, k);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
// Curva 1D monótona por puntos [x,y]
export const curve1 = pts => {
  const p = pts.slice().sort((a, b) => a[0] - b[0]), n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => {
    if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1];
    let i = 0; while (x > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
};

/* ---------- Armador: piezas -> unidades (cada unidad se separa por su cuenta) ---------- */
export class Builder {
  constructor() { this.parts = new Map(); this.stack = [new T.Matrix4()]; this.exb = [V(0, 0, 0)]; this.cur = null; this.nodeCur = null; }
  get M() { return this.stack.at(-1); }
  frame(m, fn, exBase) {
    this.stack.push(this.M.clone().multiply(m)); this.exb.push(exBase ? this.exb.at(-1).clone().add(V(...exBase)) : this.exb.at(-1)); fn(); this.stack.pop(); this.exb.pop(); return this;
  }
  at(p, fn, rot, exBase) { const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(...(rot || [0, 0, 0]))); m.setPosition(...p); return this.frame(m, fn, exBase); }
  mirror(fn) { fn(1); this.frame(new T.Matrix4().makeScale(1, 1, -1), () => fn(-1)); return this; }
  world(p) { return V(...p).applyMatrix4(this.M).toArray(); }
  // ex: vector de despiece en el marco local; lay: orden de desmontaje 0..5
  part(id, { ex = [0, 0, 0], lay = 2, shell = false } = {}) {
    let P = this.parts.get(id); if (!P) this.parts.set(id, P = { id, units: [], lay, shell });
    const e = V(...ex).transformDirection(this.M).multiplyScalar(Math.hypot(...ex)); if (!Math.hypot(...ex)) e.set(0, 0, 0);
    this.cur = { ex: e.add(this.exb.at(-1)), buckets: new Map(), nodes: [] }; P.units.push(this.cur); this.nodeCur = null; return this;
  }
  add(geo, mat, p, r, s) {
    const m = new T.Matrix4().compose(V(...(p || [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(r || [0, 0, 0]))), typeof s === 'number' ? V(s, s, s) : V(...(s || [1, 1, 1])));
    m.premultiply(this.M);
    const g = geo.clone().applyMatrix4(m); if (this.nodeCur) g.translate(...this.nodeCur.pivot.clone().negate().toArray());
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
    if (m.determinant() < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } }
    const B = this.nodeCur ? this.nodeCur.buckets : this.cur.buckets; B.has(mat) ? B.get(mat).push(g) : B.set(mat, [g]); return this;
  }
  // Sub-nodo animado: spin (giro) o slide (vaivén)
  node(o, fn) {
    const N = { ...o, pivot: V(...o.pivot).applyMatrix4(this.M), axis: V(...(o.axis || [0, 0, 1])).transformDirection(this.M), buckets: new Map() };
    if (this.M.determinant() < 0 && o.kind !== 'slide') N.axis.negate();
    this.cur.nodes.push(N); this.nodeCur = N; fn(); this.nodeCur = null; return this;
  }
  build() {
    const root = new T.Group();
    for (const P of this.parts.values()) {
      P.box = new T.Box3();
      for (const U of P.units) {
        U.group = new T.Group(); U.meshes = [];
        const mk = (buckets, parent) => { for (const [mat, list] of buckets) { const g = list.length > 1 ? merge(list) : list[0]; g.computeBoundingBox(); const m = new T.Mesh(g, mat); m.castShadow = !mat.transparent; m.receiveShadow = true; m.userData = { part: P, unit: U, base: mat }; parent.add(m); U.meshes.push(m); } };
        mk(U.buckets, U.group);
        for (const N of U.nodes) { N.obj = new T.Group(); N.obj.position.copy(N.pivot); mk(N.buckets, N.obj); U.group.add(N.obj); }
        U.box = new T.Box3().setFromObject(U.group); U.center = U.box.getCenter(V(0, 0, 0)); P.box.union(U.box); root.add(U.group); U.buckets = null;
      }
      P.center = P.box.getCenter(V(0, 0, 0));
    }
    return { root, parts: this.parts };
  }
}
export { T };
