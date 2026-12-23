// Escenario 3D: luces, cámara, estados visuales, despiece, selección, flujos y etiquetas.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Builder, clamp, lerp, smooth } from './kit.js';

export const COL = { ok: 0x35c47c, soon: 0xf2b53a, bad: 0xf0483e, sel: 0x6fb4ff, r1: 0xf0483e, r2: 0xf58a2c, r3: 0xf2c84a };
const ghostMat = (color, k) => new T.ShaderMaterial({
  uniforms: { c: { value: new T.Color(color) }, k: { value: k } }, transparent: true, depthWrite: false, clipping: true, blending: T.AdditiveBlending, side: T.FrontSide,
  vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec3 n,v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vec4 mvPosition=p;\n#include <clipping_planes_vertex>\n n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
  fragmentShader: '#include <clipping_planes_pars_fragment>\nuniform vec3 c; uniform float k; varying vec3 n,v; void main(){\n#include <clipping_planes_fragment>\n float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.2); gl_FragColor=vec4(c*(f*.95+.045)*k,1.); }',
});

export class Stage {
  constructor(canvas, labels) {
    this.canvas = canvas; this.labelBox = labels; this.dirty = 30; this.anims = []; this.fx = 0; this.fxTo = 0; this.running = false; this.time = 0; this.pulled = new Map(); this.inset = { l: 0, r: 0, t: 0, b: 0 }; this.insetNow = { x: 0, y: 0 };
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; this.small = Math.min(innerWidth, innerHeight) < 620;
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, this.small ? 1.75 : 2)); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.3; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.localClippingEnabled = true; this.plane = new T.Plane(new T.Vector3(0, 0, -1), 9); this.cut = null;
    const s = this.s = new T.Scene(); s.background = new T.Color(0x15171a); s.fog = new T.Fog(0x15171a, 13, 30);
    this.cam = new T.PerspectiveCamera(34, 1, .02, 80); this.cam.position.set(5, 2.4, 5);
    const c = this.c = new OrbitControls(this.cam, canvas); c.enableDamping = true; c.dampingFactor = .08; c.minDistance = .12; c.maxDistance = 34; c.maxPolarAngle = Math.PI * .93; c.zoomToCursor = true; c.addEventListener('change', () => this.touch()); c.addEventListener('start', () => { this.camAnim = null; });
    this.lights(); this.floor(); this.mats();
    this.ray = new T.Raycaster(); this.flowG = new T.Group(); s.add(this.flowG); this.linkG = new T.Group(); s.add(this.linkG);
    this.pointer(); new ResizeObserver(() => this.resize()).observe(canvas.parentElement); this.resize();
    const loop = t => { requestAnimationFrame(loop); this.tick(t / 1000); }; requestAnimationFrame(loop);
  }
  lights() {
    const env = new T.Scene(), room = new T.Mesh(new T.BoxGeometry(14, 7, 14), new T.MeshBasicMaterial({ color: 0x24272b, side: T.BackSide })); env.add(room);
    const soft = (w, h, x, y, z, k, col = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, .5, 0); env.add(m); };
    soft(7, 1.1, 0, 3.3, 1.7, 5); soft(7, 1.1, 0, 3.3, -1.7, 5); soft(5, .5, 0, 3.4, 0, 3); soft(3, 2.2, 6.5, 1.8, 0, 2.6, 0xdce9ff); soft(3, 2.2, -6.5, 1.8, 0, 2.2, 0xffeedd); soft(8, .35, 0, .9, 6.6, 3.2); soft(8, .35, 0, .9, -6.6, 3.2);
    const fl = new T.Mesh(new T.PlaneGeometry(14, 14), new T.MeshBasicMaterial({ color: 0x0f1012 })); fl.rotation.x = -Math.PI / 2; fl.position.y = -.6; env.add(fl);
    const g = new T.PMREMGenerator(this.r); this.s.environment = g.fromScene(env, .012).texture; this.s.environmentIntensity = .95; g.dispose();
    const k = this.key = new T.DirectionalLight(0xfff6ea, 1.7); k.position.set(2.6, 7, 3.2); k.castShadow = true; k.shadow.mapSize.setScalar(this.small ? 1024 : 2048); const c = k.shadow.camera; c.left = c.bottom = -4.2; c.right = c.top = 4.2; c.near = 1; c.far = 16; k.shadow.bias = -.0012; k.shadow.normalBias = .045; k.shadow.radius = 5; this.s.add(k);
    const b = new T.DirectionalLight(0xbcd6ff, .9); b.position.set(-4, 3, -4); this.s.add(b);
  }
  floor() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const x = cv.getContext('2d'), g = x.createRadialGradient(512, 512, 60, 512, 512, 512); g.addColorStop(0, '#4d5359'); g.addColorStop(.4, '#2f3338'); g.addColorStop(1, '#15171a'); x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
    x.translate(512, 512); x.strokeStyle = 'rgba(235,242,250,.16)'; x.lineWidth = 1.5; for (const r of [246, 252]) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }
    for (let i = 0; i < 72; i++) { x.save(); x.rotate(i * Math.PI / 36); x.fillStyle = i % 9 ? 'rgba(235,242,250,.15)' : 'rgba(235,242,250,.5)'; x.fillRect(254, -.7, i % 9 ? 6 : 13, i % 9 ? 1.4 : 2.4); x.restore(); }
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const add = (m, y, o) => { m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = o; this.s.add(m); return m; };
    this.ground = add(new T.Mesh(new T.CircleGeometry(6.6, 72), new T.MeshBasicMaterial({ map: t, toneMapped: false, fog: false })), 0, -2);
    this.shade = add(new T.Mesh(new T.CircleGeometry(6.6, 48), new T.ShadowMaterial({ opacity: .5 })), .001, -1); this.shade.receiveShadow = true;
    add(new T.Mesh(new T.CircleGeometry(40, 48), new T.MeshBasicMaterial({ color: 0x15171a, toneMapped: false, fog: false })), -.01, -3);
  }
  mats() {
    this.ghost = { shell: ghostMat(0x9fc4e6, .34), dim: ghostMat(0x8fa6bb, .3), faint: ghostMat(0x7f95a8, .13) }; this.solid = {}; for (const k in COL) this.solid[k] = new T.MeshStandardMaterial({ color: COL[k], emissive: COL[k], emissiveIntensity: .28, metalness: .25, roughness: .45, side: T.DoubleSide }); this.selCache = new Map();
  }
  selMat(m) { if (!this.selCache.has(m)) { const c = m.clone(); c.emissive = new T.Color(COL.sel); c.emissiveIntensity = .34; this.selCache.set(m, c); } return this.selCache.get(m); }
  touch(n = 4) { this.dirty = Math.max(this.dirty, n); }

  /* ---------- Vehículo ---------- */
  load(v) {
    if (this.v) { this.s.remove(this.v.root); this.v.root.traverse(o => o.geometry?.dispose()); }
    this.selCache.forEach(m => m.dispose()); this.selCache.clear(); this.pulled.clear(); this.goal?.clear();
    const b = new Builder(); v.build(b, { ...v.g, color: v.color }); const { root, parts } = b.build(); this.v = { ...v, root, parts }; this.s.add(root);
    this.bounds = new T.Box3(); for (const p of parts.values()) this.bounds.union(p.box); this.size = this.bounds.getSize(new T.Vector3()); this.mid = this.bounds.getCenter(new T.Vector3());
    this.exScale = v.kind === 'auto' ? 1 : v.kind === 'taxi' ? .95 : .9; this.nodes = []; for (const p of parts.values()) for (const u of p.units) for (const n of u.nodes) this.nodes.push(n);
    this.state = {}; this.fx = this.fxTo; this.place(); this.r.shadowMap.needsUpdate = true; this.touch(30); return parts;
  }
  // Coloca cada unidad según el control de despiece y las piezas retiradas en la guía
  place() {
    if (!this.v) return; const only = this.exOnly;
    for (const P of this.v.parts.values()) {
      const st = P.lay * .12, f = !only || only.has(P.id) ? smooth(st, st + .4, this.fx) : 0, pull = this.pulled.get(P.id) || 0;
      for (const u of P.units) { u.group.position.copy(u.ex).multiplyScalar(Math.max(f, pull) * this.exScale); if (!u.off) u.off = new T.Vector3(); u.off.copy(u.group.position); }
    }
    this.r.shadowMap.needsUpdate = true; this.linesDirty = true; this.touch();
  }
  explode(t, instant) { this.fxTo = t; if (instant || this.reduced) { this.fx = t; this.place(); } this.touch(); }
  pull(id, k) { if ((this.goal ||= new Map()).get(id) === k) return; this.goal.set(id, k); const from = this.pulled.get(id) || 0; this.tween(.7, t => { if (this.goal.get(id) !== k) return; this.pulled.set(id, lerp(from, k, t)); this.place(); }); }
  resetPulls() { for (const id of [...this.pulled.keys()]) this.pull(id, 0); }
  tween(d, fn, done) { if (this.reduced || !d) { fn(1); done?.(); return null; } const a = { t: 0, d, fn, done }; this.anims.push(a); this.touch(); return a; }

  /* ---------- Aspecto ----------
     look(part) -> 'base' | 'sel' | 'shell' | 'dim' | 'faint' | 'hide' | clave de COL */
  paint(look) {
    this.look = look || this.look; if (!this.v) return;
    for (const P of this.v.parts.values()) {
      const l = P.lk = this.look(P);
      P.units.forEach((u, i) => { const hide = l === 'hide' || (this.oneUnit === P.id && i > 0); u.group.visible = !hide; for (const m of u.meshes) { const b = m.userData.base; m.material = l === 'base' ? b : l === 'sel' ? this.selMat(b) : this.ghost[l] || this.solid[l] || b; m.castShadow = !this.ghost[l] && !b.transparent; m.renderOrder = this.ghost[l] ? 2 : b.transparent ? 3 : 0; } });
    }
    this.r.shadowMap.needsUpdate = true; this.touch(6);
  }

  // Corte longitudinal: oculta lo que está a la derecha del plano z = c (null lo desactiva)
  setCut(c) {
    const on = c != null, was = this.cut != null; this.cut = c; if (on) this.plane.constant = c;
    if (on !== was || on) { const M = new Set([...Object.values(this.ghost), ...Object.values(this.solid), ...this.selCache.values()]); for (const P of this.v.parts.values()) for (const u of P.units) for (const m of u.meshes) M.add(m.userData.base);
      for (const m of M) { if (!!m.clippingPlanes?.length === on) continue; m.clippingPlanes = on ? [this.plane] : null; m.clipShadows = on; if (!m.isShaderMaterial) { m.userData.side ??= m.side; m.side = on ? T.DoubleSide : m.userData.side; } m.needsUpdate = true; } }
    this.r.shadowMap.needsUpdate = true; this.touch(6);
  }

  /* ---------- Cámara ---------- */
  boxOf(ids, one, final) { const b = new T.Box3(), t = new T.Box3(); for (const id of ids) { const P = this.v.parts.get(id); if (P) P.units.forEach((u, i) => { if (!(one && i)) b.union(t.copy(u.box).translate(final && this.goal?.has(id) ? u.ex.clone().multiplyScalar(this.goal.get(id) * this.exScale) : u.group.position)); }); } return b; }
  fly(box, { dir, pad = 1.25, time = .9, min = .16 } = {}) {
    const c = box.getCenter(new T.Vector3()), s = box.getSize(new T.Vector3()), rad = Math.max(min, s.length() / 2) * pad, w = this.canvas.clientWidth - this.inset.l - this.inset.r, h = this.canvas.clientHeight - this.inset.t - this.inset.b;
    const H = this.canvas.clientHeight, vf = this.cam.fov * Math.PI / 360, d = rad / Math.sin(Math.atan(Math.tan(vf) * Math.max(.25, Math.min(w, h) / H)));
    const D = (dir ? new T.Vector3(...dir) : this.cam.position.clone().sub(this.c.target)).normalize(), p1 = c.clone().addScaledVector(D, d), p0 = this.cam.position.clone(), t0 = this.c.target.clone(); if (p1.y < .05 && !this.free) p1.y = .05;
    const s0 = new T.Spherical().setFromVector3(p0.clone().sub(t0)), s1 = new T.Spherical().setFromVector3(p1.clone().sub(c)); let dt = s1.theta - s0.theta; dt -= Math.round(dt / (2 * Math.PI)) * 2 * Math.PI;
    if (this.camAnim) this.camAnim.dead = true;
    let a = null; a = this.tween(time, t => { if (a && this.camAnim !== a) return; this.c.target.lerpVectors(t0, c, t); this.cam.position.setFromSpherical(new T.Spherical(lerp(s0.radius, s1.radius, t), lerp(s0.phi, s1.phi, t), s0.theta + dt * t)).add(this.c.target); }, () => { if (this.camAnim === a) this.camAnim = null; }); this.camAnim = a;
  }
  home(dir = [1, .42, .95], time) { const b = this.bounds.clone(), k = this.fxTo; if (k > .05) { const t = new T.Box3(); for (const P of this.v.parts.values()) if (!this.exOnly || this.exOnly.has(P.id)) for (const u of P.units) b.union(t.copy(u.box).translate(u.ex.clone().multiplyScalar(smooth(P.lay * .12, P.lay * .12 + .4, k) * this.exScale))); } this.fly(b, { dir, pad: (k > .05 ? .74 : .68) * (this.canvas.clientWidth < this.canvas.clientHeight ? (k > .05 ? 1.12 : 1.16) : 1), time }); }
  setInset(i) { this.inset = i; this.touch(40); }
  zoom(k) { const d = this.cam.position.clone().sub(this.c.target), L = clamp(d.length() * k, this.c.minDistance, this.c.maxDistance), t = this.c.target.clone(), p0 = this.cam.position.clone(), p1 = t.add(d.setLength(L)); let a = null; a = this.tween(.25, u => { if (this.camAnim === a || !a) this.cam.position.lerpVectors(p0, p1, u); }); this.camAnim = a; }

  /* ---------- Puntero ---------- */
  pointer() {
    const c = this.canvas; let d = null, n = 0;
    c.addEventListener('pointerdown', e => { n++; d = n > 1 ? null : { x: e.clientX, y: e.clientY, t: performance.now() }; });
    addEventListener('pointerup', e => { n = 0; if (d && e.target === c && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7 && performance.now() - d.t < 600) this.onPick?.(this.pick(e), e); d = null; }); addEventListener('pointercancel', () => { n = 0; d = null; });
    c.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons) return; this.hov = e; });
    c.addEventListener('pointerleave', () => { this.hov = null; this.onHover?.(null); });
  }
  pick(e) {
    if (!this.v) return null; const b = this.canvas.getBoundingClientRect(); this.ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam);
    const L = []; for (const P of this.v.parts.values()) if (P.lk !== 'hide') P.units.forEach(u => { if (u.group.visible && this.ray.ray.intersectsBox(new T.Box3().copy(u.box).translate(u.group.position))) L.push(...u.meshes); });
    const H = this.ray.intersectObjects(L, false).filter(h => this.cut == null || h.point.z <= this.cut), solid = H.find(h => !this.ghost[h.object.userData.part.lk]); if (solid) return solid.object.userData.part.id;
    return this.pickGhost && H[0] ? H[0].object.userData.part.id : null;
  }

  /* ---------- Flujos y conexiones ---------- */
  anchor(id, near) { const P = this.v.parts.get(id); if (!P) return null; const L = P.units.map(u => u.center.clone().add(u.group.position)); return near && L.length > 1 ? L.reduce((a, b) => a.distanceTo(near) <= b.distanceTo(near) ? a : b) : L[0]; }
  setFlows(list) { this.flows = list; this.linesDirty = true; this.touch(); }
  setLinks(list) { this.links = list; this.linesDirty = true; this.touch(); }
  lines() {
    this.linesDirty = false; for (const g of [this.flowG, this.linkG]) { g.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); g.clear(); } this.flowM = [];
    const mk = (pts, color, r, speed, g) => { const c = new T.CatmullRomCurve3(pts, false, 'centripetal'), len = c.getLength(); const m = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { c: { value: new T.Color(color) }, t: { value: 0 }, n: { value: Math.max(2, len * (r > .008 ? 7 : 12)) } }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float t,n;varying vec2 u;void main(){float d=fract(u.x*n-t);float a=smoothstep(.0,.55,d)*(1.-smoothstep(.86,1.,d));gl_FragColor=vec4(c*(.55+a*.9),.2+a*.8);}' }); const o = new T.Mesh(new T.TubeGeometry(c, Math.min(160, 16 + pts.length * 14), r, 7), m); o.renderOrder = 9; o.userData.speed = speed; g.add(o); this.flowM.push(o); };
    const r = this.v.kind === 'auto' ? .012 : .0065;
    for (const f of this.flows || []) for (const ch of f.paths) { const pts = []; let last; for (const id of ch) { const a = this.anchor(id, last); if (a && (!last || a.distanceTo(last) > .015)) { if (last) { const m = last.clone().lerp(a, .5); m.y += last.distanceTo(a) * .1; pts.push(m); } pts.push(a); last = a; } } if (pts.length > 1) mk(pts, f.color, r, 1.1, this.flowG); }
    for (const [a, z, col] of this.links || []) { const p = this.anchor(a), q = p && this.anchor(z, p); if (p && q && p.distanceTo(q) > .01) { const m = p.clone().lerp(q, .5); m.y += p.distanceTo(q) * .28 + .02; mk([p, m, q], col, r * .55, .9, this.linkG); } }
  }
  /* ---------- Etiquetas numeradas ---------- */
  setTags(list) { this.tags = (list || []).map(t => { const e = document.createElement('button'); e.className = 'tag ' + (t.cls || ''); e.textContent = t.text; e.title = t.title || ''; e.setAttribute('aria-label', t.title || t.text); e.onclick = () => this.onPick?.(t.id); return { ...t, e }; }); this.labelBox.replaceChildren(...this.tags.map(t => t.e)); this.touch(); }
  placeTags() {
    if (!this.tags?.length) return; const w = this.canvas.clientWidth, h = this.canvas.clientHeight, v = new T.Vector3(), used = [];
    for (const t of this.tags) { const P = this.v.parts.get(t.id); if (!P) continue; const nm = t.cls === 'name'; v.copy(this.anchor(t.id)); if (nm && this.cut != null && v.z > this.cut) { t.e.style.visibility = 'hidden'; continue; } v.y += P.units[0].box.getSize(new T.Vector3()).y * .35; v.project(this.cam); let x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h; if (nm) { t.w ??= t.e.offsetWidth; const hw = t.w / 2; if (v.z > 1 || x < this.inset.l + hw || x > w - this.inset.r - hw || y < 70 || y > h - this.inset.b - 10 || used.some(u => Math.abs(u[0] - x) < hw + u[2] + 6 && Math.abs(u[1] - y) < 30)) { t.e.style.visibility = 'hidden'; continue; } used.push([x, y, hw]); t.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; t.e.style.visibility = 'visible'; continue; }
      for (let i = 0; i < 8 && used.some(u => Math.hypot(u[0] - x, u[1] - y) < 28); i++) { x += 20; y -= 14; } used.push([x, y]); t.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; t.e.style.visibility = v.z < 1 ? 'visible' : 'hidden'; }
  }

  resize() { const p = this.canvas.parentElement, w = p.clientWidth, h = p.clientHeight; if (!w || !h) return; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.viewOff(); this.touch(10); }
  viewOff() { const w = this.canvas.clientWidth, h = this.canvas.clientHeight; this.cam.setViewOffset(w, h, this.insetNow.x, this.insetNow.y, w, h); }
  tick(now) {
    const dt = Math.min(.05, now - (this.last || now)); this.last = now;
    for (const a of [...this.anims]) { a.t = Math.min(1, a.t + dt / a.d); const e = a.t < .5 ? 4 * a.t ** 3 : 1 - (-2 * a.t + 2) ** 3 / 2; a.fn(e); this.touch(); if (a.t >= 1) { this.anims.splice(this.anims.indexOf(a), 1); a.done?.(); } }
    if (Math.abs(this.fx - this.fxTo) > 5e-4) { this.fx = lerp(this.fx, this.fxTo, 1 - Math.exp(-dt * 9)); if (Math.abs(this.fx - this.fxTo) <= 5e-4) this.fx = this.fxTo; this.place(); }
    const tx = (this.inset.r - this.inset.l) / 2, ty = (this.inset.b - this.inset.t) / 2; if (Math.abs(tx - this.insetNow.x) + Math.abs(ty - this.insetNow.y) > .5) { const k = this.reduced ? 1 : 1 - Math.exp(-dt * 8); this.insetNow.x = lerp(this.insetNow.x, tx, k); this.insetNow.y = lerp(this.insetNow.y, ty, k); this.viewOff(); this.touch(); }
    if (this.running && this.v) { this.time += dt; const w = this.time * 7; for (const n of this.nodes) { if (n.kind === 'spin') n.obj.quaternion.setFromAxisAngle(n.axis, w * n.rate); else n.obj.position.copy(n.pivot).addScaledVector(n.axis, Math.cos(w + n.phase) * n.amp); } this.touch(2); }
    if (this.spinView && !this.camAnim) { this.c.autoRotate = true; this.c.autoRotateSpeed = 1.6; this.touch(2); } else this.c.autoRotate = false;
    this.c.update(dt);
    const far = Math.max(0, this.cam.position.distanceTo(this.c.target) - 9); this.s.fog.near = 13 + far; this.s.fog.far = 30 + far;
    if (this.hov) { const e = this.hov; this.hov = null; this.onHover?.(this.pick(e), e); }
    if (this.linesDirty) this.lines();
    if (this.flowM?.length && !this.reduced) { for (const m of this.flowM) m.material.uniforms.t.value += dt * m.userData.speed; this.touch(2); }
    if (this.dirty > 0 && this.v) { this.dirty--; this.r.render(this.s, this.cam); this.placeTags(); }
  }
}
