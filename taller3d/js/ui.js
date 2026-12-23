// Interfaz: estado único S, funciones que dibujan cada zona y acciones por data-a="acción:argumento".
import { Stage } from './scene.js';
import { VEHICLES } from './vehicles.js';
import { PARTS, SYSTEMS, PHASE } from './data-parts.js';
import './data-moto.js';
import { SYMPTOMS, FLOWS, LINKS } from './data-symptoms.js';
import { CODES, isCode, decode } from './data-codes.js';
import * as DB from './store.js';

const $ = s => document.querySelector(s), esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), norm = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const css = n => '#' + n.toString(16).padStart(6, '0'), num = n => Number(n).toLocaleString('es-PE').replace(/,/g, ' '), li = (a, c = '') => `<ul class="li ${c}">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const I = { veh: 'M3 16v-3l2-5h11l4 5h1v3M3 16h2m4 0h7m4 0h1M7 18a2 2 0 100-4 2 2 0 000 4zM18 18a2 2 0 100-4 2 2 0 000 4z', parts: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9', diag: 'M3 12h4l2-6 4 12 2-6h6', maint: 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4M9 15l2 2 4-4', shop: 'M6 4h12v17H6zM9 9h6M9 13h6M9 17h3', x: 'M6 6l12 12M18 6L6 18', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', home: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6', cam: 'M12 4l7 4v8l-7 4-7-4V8zM12 12l7-4M12 12v8M12 12L5 8', flow: 'M4 7c5 0 5 5 8 5s3-5 8-5M4 14c5 0 5 5 8 5s3-5 8-5', run: 'M12 3v5M12 16v5M3 12h5M16 12h5M12 15a3 3 0 100-6 3 3 0 000 6z', spin: 'M20 12a8 8 0 11-3-6.2M20 3v5h-5', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', prev: 'M15 6l-6 6 6 6', next: 'M9 6l6 6-6 6', tag: 'M4 5h9l7 7-8 8-8-8zM8 9h.01', share: 'M12 15V4M8 8l4-4 4 4M5 13v7h14v-7', del: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13' };
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const ACTN = { C: 'Cambiar', R: 'Revisar', L: 'Limpiar o lubricar', A: 'Ajustar' }, STN = { ok: 'Sano', soon: 'Desgaste', bad: 'Falla' }, TIER = ['Original', 'Alternativo de alta gama', 'Económico'], DIF = ['', 'Fácil', 'Media', 'Alta'];
const RISK = { 1: 'Puedes seguir, con cuidado', 2: 'Atiéndelo pronto', 3: 'Detente y no conduzcas' };
const NAV = [['veh', 'Vehículo'], ['parts', 'Piezas'], ['diag', 'Diagnóstico'], ['maint', 'Plan'], ['shop', 'Mi taller']];
const VIEWS = [['Tres cuartos', [1, .42, .95]], ['Frente', [1, .12, .001]], ['Atrás', [-1, .16, .001]], ['Lado derecho', [.001, .1, 1]], ['Lado izquierdo', [.001, .1, -1]], ['Desde arriba', [.02, 1, .001]], ['Desde abajo', [.4, -.75, .55]]];

const WEB = !window.claude; let install = null; // la versión web se instala, imprime y descarga; dentro de Claude esas funciones no existen
const S = { names: false, cut: .5, veh: 'sedan', mode: 'full', fx: 0, sel: null, foc: 0, tab: 'ficha', panel: null, sys: null, sym: null, out: [], open: null, flow: null, guide: null, run: false, big: false, menu: null, q: '', pq: '' };
let stage, parts = new Map(), V = VEHICLES[0]; const phone = matchMedia('(max-width:860px)');
const has = id => parts.has(id), P = id => PARTS[id], key = () => V.kind[0], where = p => p.u[key()] || Object.values(p.u)[0];
const mid = (k, x) => `${k}-${V.id}-${x}`;

/* ---------- Estado de cada pieza ---------- */
const kmNow = () => DB.get('km-' + V.id)?.km ?? null;
const planId = p => mid('svc', p[0] + (p[5] ? '-' + p[5] : ''));
function due(p) {
  const km = kmNow(), rec = DB.get(planId(p)), [, , ik, im] = p; if (km == null && !rec) return { st: null, txt: '' };
  if (!rec) { if (!ik) return { st: null, txt: 'Sin registro' }; return km >= ik ? { st: 'soon', r: 1, txt: 'Sin registro: verifica si se hizo' } : { st: km > ik * .85 ? 'soon' : 'ok', r: km / ik, txt: `Faltan ${num(ik - km)} km` }; }
  const uk = Math.max(0, (km ?? rec.km ?? 0) - (rec.km ?? 0)), um = (Date.now() - rec.when) / 2629800000, r = Math.max(ik ? uk / ik : 0, im ? um / im : 0), left = ik ? ik - uk : null;
  return { st: r >= 1 ? 'bad' : r > .85 ? 'soon' : 'ok', r: r + (r >= 1 ? 1 : 0), txt: r >= 1 ? (left != null && left <= 0 ? `Pasado por ${num(-left)} km` : 'Vencido por tiempo') : [left != null ? `${num(left)} km` : '', im ? `${Math.max(1, Math.ceil(im - um))} meses` : ''].filter(Boolean).join(' o ') + ' por delante' };
}
const rank = { ok: 1, soon: 2, bad: 3 };
function stateOf(id) { const m = DB.get(mid('mark', id)); if (m) return m.st; let w = null; for (const p of V.plan) if (p[0] === id) { const s = due(p).st; if (s && (!w || rank[s] > rank[w])) w = s; } return w; }

/* ---------- Diagnóstico ---------- */
const symOK = s => !s.code && (!s.only || s.only.includes(V.kind));
function causes(s) { const L = s.c.filter(c => has(c[0])).map(c => ({ id: c[0], w: c[1], y: c[2], t: c[3], out: S.out.includes(c[0]) })), sum = L.reduce((a, c) => a + (c.out ? 0 : c.w), 0) || 1; L.sort((a, b) => a.out - b.out || b.w - a.w); L.forEach((c, i) => { c.pc = c.out ? 0 : Math.round(c.w / sum * 100); c.cls = c.out ? 'out' : i === 0 ? 'r1' : i < 3 ? 'r2' : 'r3'; }); return L; }
const STOP = new Set('el la los las un una de del al a y o me mi se que con en es esta por para cuando muy mucho hace tiene auto carro moto coche'.split(' '));
const near1 = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, d = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; } else { if (++d > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } } return d + (a.length - i) + (b.length - j) <= 1; };
function hit(q, text) { const w = norm(text).split(/[^a-z0-9ñ]+/); let n = 0; for (const t of norm(q).split(/[^a-z0-9ñ]+/)) { if (!t || STOP.has(t)) continue; if (w.includes(t)) n += 3; else if (t.length > 2 && w.some(x => x.startsWith(t) || (x.length > 3 && t.startsWith(x)))) n += 2; else if (t.length > 4 && w.some(x => near1(x, t))) n += 1.5; else if (t.length > 5 && w.some(x => x.slice(0, 5) === t.slice(0, 5))) n += 1; } return n; }
const findSym = q => { const L = SYMPTOMS.filter(symOK); if (!q.trim()) return L; return L.map(s => [hit(q, s.n) * 2 + hit(q, s.k), s]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]); };

/* ---------- Conexiones ---------- */
const flowPaths = f => FLOWS[f].paths[V.kind === 'auto' ? 'auto' : 'moto'].map(c => c.filter(has)).filter(c => c.length > 1);
function conn(id) { const to = new Set(), from = new Set(), fl = []; for (const [a, b] of LINKS) if (has(a) && has(b)) { if (a === id) to.add(b); if (b === id) from.add(a); } for (const f in FLOWS) for (const c of flowPaths(f)) c.forEach((x, i) => { if (x !== id) return; if (!fl.includes(f)) fl.push(f); if (c[i + 1]) to.add(c[i + 1]); if (c[i - 1]) from.add(c[i - 1]); }); to.delete(id); from.delete(id); to.forEach(x => from.delete(x)); return { to: [...to], from: [...from], fl }; }

/* ---------- 3D ---------- */
// Piezas repetidas y separadas (ruedas, pastillas): conviene enfocar una sola
const spread = id => { const L = b => b.min.distanceTo(b.max); return parts.get(id).units.length > 1 && L(stage.boxOf([id])) > 2.6 * L(stage.boxOf([id], true)); };
function look3d() {
  if (!stage?.v) return; const { sel, foc, guide: g } = S, sysSet = S.sys && new Set([...parts.keys()].filter(i => P(i).s === S.sys));
  stage.oneUnit = null; if (sel && foc === 2) { if (spread(sel)) stage.oneUnit = sel; }
  const ex = sysSet && S.mode === 'ex' ? sysSet : null; if (stage.exOnly !== ex) { stage.exOnly = ex; stage.place(); }
  const ghost = p => (p.shell ? 'shell' : 'dim'); let f; const cs = S.sym && !g && Object.fromEntries(causes(SYMPTOMS.find(s => s.id === S.sym)).map(c => [c.id, c]));
  const cn = sel && S.tab === 'conex' && !g && !foc ? conn(sel) : null, fl = S.flow && new Set(flowPaths(S.flow).flat());
  if (g) { const acc = new Set(P(g.id).a); f = p => (p.id === g.id ? (stepPhase() === 'cam' ? 'sel' : 'base') : acc.has(p.id) ? 'base' : p.shell ? 'faint' : 'dim'); }
  else if (sel && foc === 2) f = p => (p.id === sel ? 'base' : 'hide');
  else if (sel && foc === 1) f = p => (p.id === sel ? 'sel' : p.shell ? 'faint' : 'dim');
  else if (cn) { const to = new Set(cn.to), fr = new Set(cn.from); f = p => (p.id === sel ? 'sel' : to.has(p.id) ? 'r2' : fr.has(p.id) ? 'base' : p.shell ? 'faint' : 'dim'); }
  else if (cs) f = p => (p.id === sel ? 'sel' : cs[p.id] && !cs[p.id].out ? cs[p.id].cls : ghost(p));
  else if (fl) f = p => (p.id === sel ? 'sel' : fl.has(p.id) ? 'base' : ghost(p));
  else if (sysSet) f = p => (p.id === sel ? 'sel' : sysSet.has(p.id) ? 'base' : p.shell ? 'faint' : 'dim');
  else if (S.mode === 'state') f = p => (p.id === sel ? 'sel' : stateOf(p.id) || (p.shell ? 'faint' : 'dim'));
  else if (S.mode === 'xray') f = p => (p.id === sel ? 'sel' : p.shell ? 'shell' : 'base');
  else f = p => (p.id === sel ? 'sel' : 'base');
  stage.paint(f); stage.setCut(S.mode === 'cut' && foc !== 2 ? cutZ() : null); stage.pickGhost = true; stage.running = S.run && !(sel && foc === 2);
  stage.setFlows(fl && !cs ? [{ color: FLOWS[S.flow].color, paths: flowPaths(S.flow) }] : []);
  stage.setLinks(cn ? [...cn.to.map(b => [sel, b, 0xf58a2c]), ...cn.from.map(a => [a, sel, 0x6fb4ff])] : []);
  stage.setTags(cs && !foc && !cn ? causes(SYMPTOMS.find(s => s.id === S.sym)).filter(c => !c.out).slice(0, 7).map((c, i) => ({ id: c.id, text: String(i + 1), title: P(c.id).n, cls: c.cls })) : S.names && !g && foc !== 2 ? nameTags(cs, fl, sysSet) : []);
}
const cutZ = () => { const b = stage.bounds, w = b.max.z * .98; return w - S.cut * w * 2; };
// Con la carrocería opaca solo se nombran las piezas que se ven
function nameTags(cs, fl, sys) { const L = [...parts.values()].filter(p => sys ? sys.has(p.id) : fl ? fl.has(p.id) : S.mode === 'full' ? p.shell || p.lay === 0 : S.mode === 'state' ? stateOf(p.id) : S.mode === 'ex' || !p.shell); return L.map(p => ({ id: p.id, text: P(p.id).n, title: 'Abrir ' + P(p.id).n, cls: 'name' })); }
function insets() {
  const ph = phone.matches, L = !ph ? 78 + (S.panel ? $('#panel').offsetWidth + 12 : 0) : 0, R = !ph && S.sel ? $('#sheet').offsetWidth + 12 : 0, sh = ph && (S.panel || S.sel);
  document.documentElement.style.setProperty('--li', L + 'px'); document.documentElement.style.setProperty('--ri', R + 'px'); document.body.classList.toggle('sheeted', !!sh); document.body.classList.toggle('big', !!(sh && S.big));
  const h = innerHeight; stage?.setInset({ l: L, r: ph ? 56 : R, t: 56, b: ph ? sello + (sh ? 62 + (S.big ? h * .47 : (S.sel ? $('#sheet') : $('#panel')).offsetHeight) : 70 + $('#dock').offsetHeight) : $('#dock').offsetHeight + 14 });
}
// El plan gratuito de Netlify pone su sello abajo a la derecha: se le reserva espacio para que no tape botones
let sello = 0;
if (WEB) { const see = () => { const n = document.getElementById('nl-badge-frame') ? 58 : 0; if (n === sello) return; sello = n; document.documentElement.style.setProperty('--sb', n + 'px'); if (stage?.v) insets(); }; const o = new MutationObserver(see); o.observe(document.documentElement, { childList: true }); o.observe(document.body, { childList: true }); see(); }
const focusCam = (ids, pad = 1.9, one) => { insets(); stage.fly(stage.boxOf(ids, one, true), { pad, min: V.kind === 'auto' ? .2 : .1 }); };
const homeCam = d => { insets(); stage.home(d); };

/* ---------- Guía ---------- */
const steps = id => P(id).r.map(r => { const [f, t, d] = r.split('|'); return { f, t, d }; }), stepPhase = () => (S.guide ? steps(S.guide.id)[S.guide.i].f : null);
function pulls() {
  const g = S.guide, want = new Map(); if (g) { const L = steps(g.id), a = L.findIndex(s => s.f === 'des'); let b = L.findIndex((s, i) => i > a && s.f === 'mon'); if (b < 0) b = L.findIndex((s, i) => i > a && s.f === 'pro'); if (b < 0) b = L.length; if (a >= 0 && g.i >= a && g.i < b) { P(g.id).a.filter(has).forEach(x => want.set(x, .75)); want.set(g.id, .4); } }
  for (const id of stage.goal?.keys() || []) if (!want.has(id)) stage.pull(id, 0); want.forEach((k, id) => stage.pull(id, k));
}

/* ---------- Dibujo ---------- */
function html(el, s) { const a = document.activeElement, k = el.contains(a) && (a.id ? '#' + a.id : a.dataset.a && `[data-a="${CSS.escape(a.dataset.a)}"]`), y = el.scrollTop; el.innerHTML = s; el.scrollTop = y; if (k) el.querySelector(k)?.focus({ preventScroll: true }); }
const hd = (t, s, close) => `<div class="hd"><div><h2>${t}</h2>${s ? `<small>${s}</small>` : ''}</div><button class="ib exp" data-a="big" aria-label="Ampliar o reducir panel">${ic('up')}</button><button class="ib" data-a="${close}" aria-label="Cerrar">${ic('x')}</button></div>`;
const dot = st => `<i class="dot ${st || 'non'}" title="${st ? STN[st] : 'Sin datos'}"></i>`;
const pbtn = id => `<button data-a="part:${id}" aria-current="${S.sel === id}">${dot(stateOf(id))}<span>${P(id).n}</span></button>`;

function rTop() {
  $('#vehbtn').innerHTML = `${esc(V.name)} <small>${V.type}</small>${ic('down')}`; const s = S.sym && SYMPTOMS.find(x => x.id === S.sym), c = s ? (s.code ? s.id : s.n) : S.sys ? SYSTEMS[S.sys][0] : S.flow ? 'Flujo: ' + FLOWS[S.flow].n : '';
  $('#ctx').innerHTML = c ? `<button data-a="clear" aria-label="Quitar filtro ${c}">${c} ×</button>` : '';
  const n = DB.list('task', V.id).concat(DB.list('buy', V.id)).filter(i => !i.done).length; html($('#rail'), NAV.map(([k, t]) => `<button data-a="panel:${k}" aria-pressed="${S.panel === k}">${ic(k)}${t}${k === 'shop' && n ? `<em>${n}</em>` : ''}</button>`).join(''));
}
const partList = () => { const L = [...parts.keys()].filter(i => (!S.sys || P(i).s === S.sys) && (!S.pq || hit(S.pq, P(i).n + ' ' + SYSTEMS[P(i).s][0]))); if (!L.length) return '<p class="empty">Ninguna pieza coincide. Prueba con otra palabra.</p>'; return Object.keys(SYSTEMS).map(s => { const x = L.filter(i => P(i).s === s); return x.length ? `<h3>${SYSTEMS[s][0]}</h3><div class="pl">${x.map(pbtn).join('')}</div>` : ''; }).join(''); };
const symList = () => { if (isCode(S.q)) { const q = S.q.toUpperCase().replace(/[^A-Z0-9]/g, ''), M = CODES.filter(c => c.id.startsWith(q) && c.c.some(x => has(x[0]))), d = decode(S.q); return M.length ? `<div class="pl">${M.map(c => `<button data-a="sym:${c.id}"><b>${c.id}</b><span>${c.short}</span></button>`).join('')}</div>` : d ? `<div class="risk"><b>${d.code}</b>${d.sys}${d.sub ? `, ${d.sub}` : ''}. ${d.maker ? 'Es un código propio del fabricante: búscalo en el manual de tu marca.' : 'No tengo la ficha de este código; el manual de tu marca tiene el detalle.'}</div>` : '<p class="empty">Escribe el código completo, por ejemplo P0301.</p>'; } const L = findSym(S.q); return `${L.length ? '' : '<p class="empty">No reconozco ese síntoma. Elige el más parecido:</p>'}<div class="chips">${(L.length ? L : findSym('')).map(s => `<button data-a="sym:${s.id}">${s.n}</button>`).join('')}</div>`; };
const PANEL = {
  veh: () => hd('Vehículo', 'Elige un tipo para cargar su modelo', 'panel:') + `<div class="veh">${VEHICLES.map(v => `<button data-a="veh:${v.id}" aria-pressed="${v.id === V.id}"><img src="img/${v.id}.webp" alt="" width="128" height="80"><span><b>${v.name}</b><small>${v.type}</small></span></button>`).join('')}</div><h3>Mi vehículo</h3><div class="car">${[['nick', 'Marca y modelo', 'Ej.: la moto del trabajo', 60], ['year', 'Año', '2019', 4], ['plate', 'Placa', 'ABC-123', 12]].map(([k, t, h, m]) => `<label for="car-${k}">${t}<input class="in" id="car-${k}" data-car="${k}" maxlength="${m}" placeholder="${h}" autocomplete="off" value="${esc(DB.get('car-' + V.id)?.[k])}"></label>`).join('')}</div>${WEB && install ? '<button class="bt pri" data-a="install" style="width:100%;margin-top:12px">Instalar en este dispositivo</button>' : ''}<h3>Datos técnicos</h3><dl class="spec">${Object.entries(V.spec).map(([k, x]) => `<div><dt>${k}</dt><dd>${x}</dd></div>`).join('')}</dl><p class="mut sm" style="margin-top:12px">Valores típicos de esta clase, no de una marca. Para torques, medidas y fluidos manda el manual de tu vehículo.</p>`,
  parts: () => hd('Piezas', `${parts.size} piezas en este modelo`, 'panel:') + `<input class="in" id="pq" type="search" placeholder="Buscar pieza" aria-label="Buscar pieza" value="${esc(S.pq)}"><h3>Sistemas</h3><div class="chips">${Object.keys(SYSTEMS).filter(s => [...parts.keys()].some(i => P(i).s === s)).map(s => `<button data-a="sys:${s}" aria-pressed="${S.sys === s}"><i style="background:${css(SYSTEMS[s][1])}"></i>${SYSTEMS[s][0]}</button>`).join('')}</div><div id="plist">${partList()}</div>`,
  diag: () => {
    const s = S.sym && SYMPTOMS.find(x => x.id === S.sym); if (!s) return hd('Diagnóstico', 'Describe qué le pasa o escribe el código del escáner', 'panel:') + `<input class="in" id="q" type="search" placeholder="Ej.: vibra al frenar o P0301" aria-label="Describe el síntoma o escribe un código de escáner" value="${esc(S.q)}" style="margin-bottom:14px"><div id="slist">${symList()}</div>`;
    const L = causes(s); return hd(s.n, 'Causas de más a menos probable', 'panel:') + `<div class="risk k${s.r}"><b>${RISK[s.r]}</b>${s.tip}</div>` + L.map((c, i) => `<div class="cause ${c.cls}"><button data-a="cause:${c.id}" aria-expanded="${S.open === c.id}"><span class="n">${c.out ? '–' : i + 1}</span><span>${P(c.id).n}<span class="bar" style="display:block"><i style="width:${c.pc}%"></i></span></span><strong>${c.out ? 'Descartada' : c.pc + ' %'}</strong></button>${S.open === c.id ? `<div class="bd"><p>${c.y}</p><p><b>Compruébalo:</b> ${c.t}</p><div class="row"><button class="bt" data-a="out:${c.id}">${c.out ? 'Volver a incluir' : 'Está bien, descartar'}</button><button class="bt pri" data-a="confirm:${c.id}">Es esta: reparar</button></div></div>` : ''}</div>`).join('') + `<p class="mut sm" style="margin:12px 0">Los porcentajes son una orientación por frecuencia típica y se recalculan al descartar. No reemplazan una medición.</p><button class="bt" data-a="sym:">Elegir otro síntoma</button>`;
  },
  maint: () => {
    const km = kmNow(), L = V.plan.map((p, i) => ({ p, i, d: due(p) })).sort((a, b) => (rank[b.d.st] || 0) - (rank[a.d.st] || 0) || (b.d.r || 0) - (a.d.r || 0) || a.p[2] - b.p[2]);
    return hd('Plan de mantenimiento', V.name, 'panel:') + `<form class="kmf" data-f="km"><label for="km">Kilometraje actual<input class="in" id="km" inputmode="numeric" autocomplete="off" placeholder="Ej.: 48000" value="${km ?? ''}"></label><button class="bt pri">Calcular</button></form>${km == null ? '<p class="mut sm" style="margin-bottom:10px">Con tu kilometraje verás qué toca ahora y el modelo se colorea en la vista Estado.</p>' : ''}` + L.map(({ p, i, d }) => { const rec = DB.get(planId(p)); return `<div class="mt">${dot(d.st)}<button class="nm" data-a="part:${p[0]}"><b>${ACTN[p[1]]}: ${P(p[0]).n.toLowerCase()}</b><small>${[p[2] ? `${num(p[2])} km` : '', p[3] ? `${p[3]} ${p[3] > 1 ? 'meses' : 'mes'}` : ''].filter(Boolean).join(' o ')} · ${p[4]}</small>${d.txt ? `<small style="color:var(--ink)">${d.txt}${rec ? ` · hecho ${fecha(rec.when)}` : ''}</small>` : ''}</button><button class="bt" data-a="done:${i}" aria-label="Registrar como hecho: ${P(p[0]).n}">Hecho</button></div>`; }).join('');
  },
  shop: () => {
    const nm = i => esc(i.text || P(i.p)?.n || ''), row = i => `<div class="it ${i.done ? 'dn' : ''}"><label><input type="checkbox" data-c="${i.id}" ${i.done ? 'checked' : ''}><span>${nm(i)}${i.sub ? `<small>${esc(i.sub)}</small>` : ''}</span></label>${i.k === 'buy' ? `<input class="in price" id="pr-${i.id}" data-price="${i.id}" inputmode="decimal" placeholder="Precio" aria-label="Precio de ${nm(i)}" value="${i.price ?? ''}">` : ''}<button class="ib" data-a="del:${i.id}" aria-label="Borrar ${nm(i)}">${ic('del')}</button></div>`;
    const sec = (k, t, e) => { const L = DB.list(k, V.id); return `<h3>${t}</h3>${L.map(row).join('') || `<p class="empty">${e}</p>`}<form class="addf" data-f="${k}"><input class="in" id="add-${k}" maxlength="140" placeholder="Agregar" aria-label="Agregar a ${t}"><button class="bt" aria-label="Agregar">${'Agregar'}</button></form>${L.length ? `<button class="bt" data-a="copy:${k}">Copiar lista</button>` : ''}`; };
    const mk = DB.list('mark', V.id), nt = DB.list('note', V.id).filter(n => n.text), lg = DB.list('log', V.id).reverse();
    return hd('Mi taller', V.name, 'panel:') + sec('task', 'Lista de taller', 'Abre una pieza y toca “Al taller”, o escribe una tarea.') + sec('buy', 'Compras', 'Elige un repuesto en la ficha de cualquier pieza.') + total()
      + `<h3>Piezas revisadas</h3><div class="pl">${mk.filter(m => has(m.p)).map(m => pbtn(m.p)).join('') || '<p class="empty">Marca cada pieza como sana, con desgaste o con falla.</p>'}</div>`
      + `<h3>Notas</h3>${nt.filter(n => has(n.p)).map(n => `<div class="it"><button class="g" data-a="part:${n.p}"><b>${P(n.p).n}</b><small>${esc(n.text)}</small></button><button class="ib" data-a="del:${n.id}" aria-label="Borrar nota">${ic('del')}</button></div>`).join('') || '<p class="empty">Tus notas de cada pieza aparecerán aquí.</p>'}`
      + `<h3>Historial</h3>${lg.map(l => `<div class="it"><div class="g">${nm(l)}<small>${fecha(l.when)}${l.km != null ? ` · ${num(l.km)} km` : ''}</small></div><button class="ib" data-a="del:${l.id}" aria-label="Borrar del historial">${ic('del')}</button></div>`).join('') || '<p class="empty">Aquí queda lo que repares o registres como hecho.</p>'}<p class="mut sm" style="margin-top:14px">${DB.status.sync === 'nube' ? 'Guardado en tu cuenta, visible solo para ti.' : DB.status.sync === 'memoria' ? 'Este navegador no permite guardar: se perderá al cerrar.' : 'Guardado solo en este navegador. Descarga un respaldo si vas a cambiar de equipo.'}</p><div class="row" style="margin-top:10px">${WEB ? '<button class="bt" data-a="print">Imprimir informe</button><button class="bt" data-a="backup">Descargar respaldo</button><button class="bt" data-a="restore">Restaurar</button>' : '<button class="bt" data-a="copyall">Copiar informe</button>'}</div>`;
  },
};
const sumBuy = () => DB.list('buy', V.id).reduce((a, i) => a + (i.price || 0), 0), money = n => n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const total = () => (DB.list('buy', V.id).length ? `<div class="tot"><span>Total</span><span id="total">${money(sumBuy())}</span></div>` : '');
function report() {
  const c = DB.get('car-' + V.id) || {}, km = kmNow(), n = i => i.text || P(i.p)?.n || '', B = DB.list('buy', V.id);
  return { t: [c.nick || V.name, c.year, c.plate].filter(Boolean).join(' · '), s: `${V.type}${km != null ? ` · ${num(km)} km` : ''} · ${fecha(Date.now())}`, L: [['Trabajos', DB.list('task', V.id).map(i => [n(i), i.sub || '', i.done ? 'Hecho' : 'Pendiente'])], ['Compras', B.map(i => [n(i), i.sub || '', i.price != null ? money(i.price) : '']).concat(sumBuy() ? [['Total', '', money(sumBuy())]] : [])], ['Estado de piezas', DB.list('mark', V.id).filter(m => P(m.p)).map(m => [P(m.p).n, DB.get(mid('note', m.p))?.text || '', STN[m.st]])], ['Mantenimiento por atender', V.plan.map(p => [p, due(p)]).filter(([, d]) => d.st === 'bad' || d.st === 'soon').map(([p, d]) => [`${ACTN[p[1]]}: ${P(p[0]).n}`, p[4], d.txt])], ['Historial', DB.list('log', V.id).reverse().map(i => [n(i), i.km != null ? `${num(i.km)} km` : '', fecha(i.when)])]].filter(x => x[1].length) };
}
const fecha = t => new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });
const TAB = {
  ficha: (id, p) => `<p>${p.f}</p><h3>Dónde está</h3><p>${where(p)}</p><h3>Materiales</h3><div class="chips">${p.m.map(x => `<span>${x}</span>`).join('')}</div><h3>Señales de desgaste</h3>${li(p.w, 'w')}<h3>Estado en tu vehículo</h3><div class="seg">${Object.keys(STN).map(k => `<button class="s-${k}" data-a="mark:${k}" aria-pressed="${DB.get(mid('mark', id))?.st === k}">${STN[k]}</button>`).join('')}</div><div class="row" style="margin-top:10px"><button class="bt" data-a="task">Al taller</button><button class="bt" data-a="tab:rep">Ver reparación</button>${WEB ? '<button class="bt" data-a="share">Compartir pieza</button>' : ''}</div><h3><label for="note">Tu nota</label></h3><textarea class="in" id="note" maxlength="1500" placeholder="Medidas, ruidos, fecha del último cambio…">${esc(DB.get(mid('note', id))?.text)}</textarea>`,
  rep: (id, p) => {
    const L = steps(id), g = S.guide?.id === id ? S.guide : null, acc = p.a.filter(has);
    return `<dl class="facts"><div><dt>Tiempo estimado</dt><dd>${p.t}</dd></div><div><dt>Dificultad</dt><dd>${DIF[p.d]}</dd></div></dl>${g ? '' : `<div class="warn"><h3>Antes de empezar</h3>${li(p.p, 'p')}</div><h3>Herramientas</h3><div class="chips">${p.h.map(x => `<span>${x}</span>`).join('')}</div>${acc.length ? `<h3>Retira primero</h3><div class="pl">${acc.map(pbtn).join('')}</div>` : ''}<h3>Pasos</h3>`}`
      + L.map((s, i) => `<button class="step ${g ? (i === g.i ? 'on' : i < g.i ? 'done' : '') : ''}" data-a="step:${i}" ${g?.i === i ? 'aria-current="step"' : ''}><i>${i + 1}</i><span style="color:inherit"><small>${PHASE[s.f]}</small><b>${s.t}</b><span>${s.d}</span></span></button>`).join('')
      + `<div class="gnav">${g ? `<button class="bt" data-a="step:${g.i - 1}" ${g.i ? '' : 'disabled'}>Anterior</button>${g.i < L.length - 1 ? `<button class="bt pri" data-a="step:${g.i + 1}">Siguiente</button>` : '<button class="bt pri" data-a="finish">Terminar</button>'}<button class="bt" data-a="stop">Salir</button>` : '<button class="bt pri" data-a="step:0">Empezar guía en 3D</button>'}</div>`;
  },
  rep3: (id, p) => (p.q ? p.q.map((q, i) => `<div class="sp"><h3>${TIER[i]}</h3><dl><dt>Material</dt><dd>${q[0]}</dd><dt>Duración</dt><dd>${q[1]}</dd><dt>Úsalo si</dt><dd>${q[2]}</dd><dt>Costo</dt><dd style="display:grid;grid-template-columns:1fr 46px;gap:8px"><span class="cost"><i style="width:${Math.min(100, p.c[i] / Math.max(...p.c) * 100)}%"></i></span>${p.c[i]} %</dd></dl><button class="bt" data-a="buy:${i}">Añadir a compras</button></div>`).join('') + `${p.mk ? `<p class="sm"><b>Marcas conocidas:</b> ${p.mk}.</p>` : ''}<p class="mut sm" style="margin-top:8px">Costo relativo al original (100 %) y duración aproximada. Cambian según país, modelo y uso.</p>` : '<p>Esta pieza es estructural: normalmente se repara y no se compra como repuesto. Mira la pestaña Reparar.</p>'),
  conex: id => { const c = conn(id), b = L => `<div class="pl">${L.map(pbtn).join('')}</div>`; return `${c.to.length ? `<h3 style="margin-top:0">Si falla, afecta a</h3>${b(c.to)}` : ''}${c.from.length ? `<h3>Depende de</h3>${b(c.from)}` : ''}${c.fl.length ? `<h3>Circuitos por los que pasa</h3><div class="chips">${c.fl.map(f => `<button data-a="flow:${f}" aria-pressed="${S.flow === f}"><i style="background:${css(FLOWS[f].color)}"></i>${FLOWS[f].n}</button>`).join('')}</div>` : ''}${c.to.length + c.from.length + c.fl.length ? '<p class="mut sm" style="margin-top:14px">En el modelo: naranja, lo que se ve afectado. Las líneas azules llegan desde lo que esta pieza necesita.</p>' : '<p>Trabaja de forma independiente: su falla no daña directamente a otra pieza.</p>'}`; },
};
function rPanel() { const e = $('#panel'), on = S.panel && !(phone.matches && S.sel); e.hidden = !on; if (on) html(e, PANEL[S.panel]()); }
function rSheet() {
  const e = $('#sheet'); e.hidden = !S.sel; if (!S.sel) return; const p = P(S.sel);
  html(e, hd(p.n, SYSTEMS[p.s][0], 'close') + `<div class="tabs" role="tablist">${[['ficha', 'Ficha'], ['rep', 'Reparar'], ['rep3', 'Repuestos'], ['conex', 'Conexiones']].map(([k, t]) => `<button role="tab" data-a="tab:${k}" aria-selected="${S.tab === k}">${t}</button>`).join('')}</div>${S.guide ? '' : `<div class="seg" style="margin-bottom:14px" role="group" aria-label="Enfoque">${['En conjunto', 'Destacar', 'Aislar'].map((t, i) => `<button data-a="foc:${i}" aria-pressed="${S.foc === i}">${t}</button>`).join('')}</div>`}` + TAB[S.tab](S.sel, p));
}
function capt() { const k = Math.max(0, Math.min(5, Math.floor((S.fx - .02) / .14))), ids = [...parts.values()].filter(p => p.lay === k && (!S.sys || P(p.id).s === S.sys)).map(p => P(p.id).n.toLowerCase()); return S.fx < .02 ? 'Desliza para separar las piezas en orden de desarme.' : ids.length ? `<b>Etapa ${k + 1} de 6.</b> Se separan: ${ids.slice(0, 4).join(', ')}${ids.length > 4 ? ` y ${ids.length - 4} más` : ''}.` : `<b>Etapa ${k + 1} de 6.</b>`; }
function rDock() {
  const st = S.mode === 'state' ? (() => { const n = { ok: 0, soon: 0, bad: 0 }; for (const i of parts.keys()) { const s = stateOf(i); if (s) n[s]++; } return `<p class="cap">${n.ok + n.soon + n.bad ? `<b>${n.bad}</b> con falla o vencidas, <b>${n.soon}</b> por atender, <b>${n.ok}</b> sanas. Gris: sin datos.` : 'Aún no hay datos: escribe tu kilometraje en Plan o marca piezas.'}</p>`; })() : '';
  html($('#dock'), `${S.mode === 'ex' ? `<p class="cap" id="cap">${capt()}</p><div class="sl"><button class="ib" data-a="fx:-1" aria-label="Etapa anterior">${ic('prev')}</button><input type="range" id="fx" min="0" max="100" value="${Math.round(S.fx * 100)}" style="--v:${S.fx * 100}%" aria-label="Separación de piezas"><button class="ib" data-a="fx:1" aria-label="Etapa siguiente">${ic('next')}</button></div>` : S.mode === 'cut' ? `<p class="cap">Desliza para cortar el vehículo de lado a lado y mirar dentro.</p><div class="sl" style="padding-inline:8px"><input type="range" id="cut" min="0" max="100" value="${Math.round(S.cut * 100)}" style="--v:${S.cut * 100}%" aria-label="Profundidad del corte"></div>` : st}<div class="seg" role="group" aria-label="Modo de vista">${[['full', 'Completa'], ['xray', 'Rayos X'], ['ex', 'Despiece'], ['cut', 'Corte'], ['state', 'Estado']].map(([k, t]) => `<button data-a="mode:${k}" aria-pressed="${S.mode === k}">${t}</button>`).join('')}</div>`);
}
function rTools() {
  const b = (a, i, t, on, o) => `<button class="ib ${o ? 'opt' : ''}" data-a="${a}" title="${t}" aria-label="${t}" ${on == null ? '' : `aria-pressed="${!!on}"`}>${ic(i)}</button>`;
  html($('#tools'), b('home', 'home', 'Vista inicial') + b('menu:cam', 'cam', 'Ángulos de cámara', S.menu === 'cam') + b('menu:flow', 'flow', 'Ver flujos', S.menu === 'flow' || S.flow) + b('run', 'run', S.run ? 'Detener motor' : 'Motor en marcha', S.run) + b('names', 'tag', S.names ? 'Ocultar nombres' : 'Mostrar nombres de piezas', S.names) + b('spin', 'spin', 'Giro automático', stage?.spinView, 1) + b('zoom:.75', 'plus', 'Acercar', null, 1) + b('zoom:1.33', 'minus', 'Alejar', null, 1));
  const m = $('#menu'); m.hidden = !S.menu; if (S.menu) html(m, S.menu === 'cam' ? VIEWS.map((v, i) => `<button data-a="cam:${i}">${v[0]}</button>`).join('') : Object.keys(FLOWS).filter(f => flowPaths(f).length).map(f => `<button data-a="flow:${f}" aria-pressed="${S.flow === f}"><i style="background:${css(FLOWS[f].color)}"></i>${FLOWS[f].n}</button>`).join(''));
}
function sync() { rTop(); rPanel(); rSheet(); rDock(); rTools(); insets(); look3d(); }

/* ---------- Acciones ---------- */
let tt; function toast(msg, act, label) { const e = $('#toast'); e.innerHTML = `<span>${esc(msg)}</span>${act ? `<button data-a="${act}">${label}</button>` : ''}`; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), act ? 6000 : 2800); }
function stopGuide() { if (S.guide) { S.guide = null; pulls(); } }
function select(id, { fly = true, tab } = {}) {
  if (S.sel !== id) { stopGuide(); saveNote(); $('#sheet').scrollTop = 0; } S.sel = id; if (tab) S.tab = tab; S.big = false; if (S.foc === 2 && !id) S.foc = 0; if (!id) S.foc = 0; sync(); if (id && fly) focusCam([id], S.foc === 2 ? 1.25 : 2.4, S.foc === 2 && stage.oneUnit === id);
}
function loadVeh(id, first) {
  V = VEHICLES.find(v => v.id === id) || VEHICLES[4]; Object.assign(S, { veh: V.id, sel: null, foc: 0, guide: null, sys: null, flow: null, pq: '' }); if (!first) S.sym = null; if (S.sym && !symOK(SYMPTOMS.find(s => s.id === S.sym))) S.sym = null; S.out = first ? S.out : []; S.open = null;
  stage.exOnly = null; parts = stage.load(V); stage.explode(S.fx, true); try { localStorage.setItem('despiece.veh', V.id); } catch { /* sin almacenamiento */ } if (parseHash().v !== V.id) history.replaceState(null, '', '#' + V.id); sync(); homeCam();
}
const parseHash = () => { const h = location.hash.slice(1), i = h.indexOf('-'), v = i < 0 ? h : h.slice(0, i), p = i < 0 ? null : h.slice(i + 1); return VEHICLES.some(x => x.id === v) ? { v, p: p && Object.hasOwn(PARTS, p) ? p : null } : {}; };
let prevSvc = null, noteT, noteFor; function saveNote() { clearTimeout(noteT); if (!noteFor) return; const [id, k, v] = noteFor; noteFor = null; if (!v && !DB.get(id)) return; DB.put(id, { k: 'note', v: V.id, p: k, text: v }); }
const A = {
  panel(k) { S.big = false; S.menu = null; if (phone.matches && S.sel) { stopGuide(); saveNote(); S.sel = null; S.foc = 0; S.panel = k || null; } else S.panel = S.panel === k || !k ? null : k; $('#panel').scrollTop = 0; sync(); },
  big() { S.big = !S.big; insets(); }, veh(id) { S.fx = 0; S.mode = S.mode === 'ex' ? 'full' : S.mode; $('#loadmsg').textContent = 'Armando el vehículo…'; if (phone.matches) S.panel = null; loadVeh(id); },
  part(id) { S.tab = S.tab === 'conex' ? 'conex' : 'ficha'; if (!S.foc && S.tab !== 'conex') S.foc = 1; select(id); }, close() { const far = S.foc || S.guide || S.tab === 'conex'; select(null); if (far) homeCam(); }, tab(k) { saveNote(); if (k !== 'rep') stopGuide(); S.tab = k; if (k === 'conex') S.foc = 0; $('#sheet').scrollTop = 0; sync(); if (k === 'conex') { const c = conn(S.sel); focusCam([S.sel, ...c.to, ...c.from], 1.05); } },
  foc(i) { S.foc = +i; sync(); if (S.foc) focusCam([S.sel], S.foc === 2 ? 1.25 : 2.2, !!stage.oneUnit); },
  sys(k) { S.sys = S.sys === k ? null : k; S.sym = S.flow = null; sync(); const L = [...parts.keys()].filter(i => P(i).s === S.sys); S.sys && S.sys !== 'carroceria' ? focusCam(L, 1.05) : homeCam(); },
  sym(k) { S.sym = k || null; S.out = []; S.flow = S.sys = null; stopGuide(); S.sel = null; S.foc = 0; if (S.sym) { S.open = causes(SYMPTOMS.find(s => s.id === k))[0]?.id; S.mode = S.mode === 'ex' ? 'ex' : 'full'; } $('#panel').scrollTop = 0; sync(); homeCam(); },
  cause(id) { S.open = S.open === id ? null : id; sync(); if (S.open && !phone.matches) focusCam([id], 4); }, out(id) { S.out = S.out.includes(id) ? S.out.filter(x => x !== id) : [...S.out, id]; const L = causes(SYMPTOMS.find(s => s.id === S.sym)).filter(c => !c.out); S.open = L[0]?.id || null; if (!L.length) toast('Descartaste todo: conviene un escaneo en taller'); sync(); },
  confirm(id) { const s = SYMPTOMS.find(x => x.id === S.sym); DB.put(mid('mark', id), { k: 'mark', v: V.id, p: id, st: 'bad' }); DB.add({ k: 'task', v: V.id, p: id, sub: 'Por: ' + (s.code ? s.id : s.n.toLowerCase()) }); S.foc = 1; select(id, { tab: 'rep' }); toast('Marcada con falla y añadida al taller'); },
  mark(k) { const id = mid('mark', S.sel); DB.get(id)?.st === k ? DB.del(id) : DB.put(id, { k: 'mark', v: V.id, p: S.sel, st: k }); sync(); },
  task() { if (DB.list('task', V.id).some(t => t.p === S.sel && !t.done)) return toast('Ya está en tu lista de taller'); const id = DB.add({ k: 'task', v: V.id, p: S.sel, sub: P(S.sel).t }); sync(); toast('Añadida a la lista de taller', 'del:' + id, 'Deshacer'); },
  buy(i) { const p = P(S.sel), id = DB.add({ k: 'buy', v: V.id, p: S.sel, sub: `${TIER[i]}: ${p.q[i][0]}` }); sync(); toast('Añadido a compras', 'del:' + id, 'Deshacer'); },
  del(id) { DB.del(id); sync(); toast('Borrado', 'undo:' + id, 'Deshacer'); }, undo(id) { DB.restore(id); sync(); $('#toast').classList.remove('on'); },
  done(i) { const p = V.plan[i], km = kmNow(), id = planId(p); prevSvc = DB.get(id); DB.put(id, { k: 'svc', v: V.id, p: p[0], km, when: Date.now() }); const l = DB.add({ k: 'log', v: V.id, p: p[0], text: `${ACTN[p[1]]}: ${P(p[0]).n.toLowerCase()}`, km, when: Date.now() }); sync(); toast(km == null ? 'Registrado con fecha de hoy' : `Registrado a ${num(km)} km`, `undone:${id}~${l}`, 'Deshacer'); },
  undone(x) { const [id, l] = x.split('~'); DB.del(l); prevSvc ? DB.put(id, prevSvc) : DB.del(id); sync(); $('#toast').classList.remove('on'); },
  async copy(k) { const L = DB.list(k, V.id), t = `${k === 'buy' ? 'Compras' : 'Taller'}: ${V.name}\n` + L.map(i => `${i.done ? '[x]' : '[ ]'} ${i.text || P(i.p)?.n}${i.sub ? ` (${i.sub})` : ''}`).join('\n'); try { await navigator.clipboard.writeText(t); toast('Lista copiada'); } catch { toast('El navegador no permitió copiar'); } },
  step(i) { const id = S.sel; i = +i; if (i < 0) return; const fresh = !S.guide; S.guide = { id, i }; S.foc = 0; if (fresh && S.mode === 'ex') { S.mode = 'full'; S.fx = 0; stage.explode(0); } sync(); pulls(); const out = stage.goal?.get(id); focusCam([id, ...(out ? P(id).a.filter(x => has(x) && !parts.get(x).shell && spread(x)) : [])], out ? (P(id).a.some(x => has(x) && spread(x)) ? 1.25 : 2.2) : 2.6, spread(id)); $('#sheet .step.on')?.scrollIntoView({ block: 'center', behavior: stage.reduced ? 'auto' : 'smooth' }); },
  stop() { stopGuide(); S.foc = 1; sync(); focusCam([S.sel], 2.4); }, finish() { const id = S.sel, km = kmNow(); DB.put(mid('mark', id), { k: 'mark', v: V.id, p: id, st: 'ok' }); DB.add({ k: 'log', v: V.id, p: id, text: 'Reparación: ' + P(id).n.toLowerCase(), km, when: Date.now() }); DB.list('task', V.id).filter(t => t.p === id && !t.done).forEach(t => DB.put(t.id, { done: true })); stopGuide(); S.tab = 'ficha'; sync(); toast('Listo: quedó en tu historial como sana'); },
  mode(m) { stopGuide(); S.mode = m; if (S.foc === 2) S.foc = 0; if (m !== 'ex') S.fx = 0; else if (S.fx < .05) S.fx = 1; stage.explode(S.fx); if (m === 'state') { S.sym = S.sys = S.flow = null; if (kmNow() == null && !DB.list('mark', V.id).length && !phone.matches) S.panel = 'maint'; } sync(); homeCam(m === 'cut' ? [.3, .22, 1] : undefined); },
  fx(d) { S.fx = Math.max(0, Math.min(1, Math.round(S.fx * 6 + +d) / 6)); stage.explode(S.fx); rDock(); },
  menu(k) { S.menu = S.menu === k ? null : k; rTools(); }, cam(i) { S.menu = null; rTools(); S.sel && S.foc ? stage.fly(stage.boxOf([S.sel], !!stage.oneUnit), { dir: VIEWS[i][1], pad: 1.5 }) : homeCam(VIEWS[i][1]); },
  flow(f) { S.menu = null; S.flow = S.flow === f ? null : f; S.sym = S.sys = null; stopGuide(); if (S.flow) { S.sel = null; S.foc = 0; } sync(); homeCam(); }, run() { S.run = !S.run; if (S.run && S.mode === 'full' && !S.sym && !S.flow) S.mode = 'xray'; sync(); if (S.run) toast('Motor en marcha, a cámara lenta'); },
  names() { S.names = !S.names; sync(); },
  async install() { const e = install; install = null; if (!e) return; e.prompt(); await e.userChoice; sync(); },
  async share() { const u = `${location.origin}${location.pathname}#${V.id}-${S.sel}`, t = `${P(S.sel).n}, ${V.name}`; try { if (navigator.share) await navigator.share({ title: t, url: u }); else { await navigator.clipboard.writeText(u); toast('Enlace copiado'); } } catch (e) { if (e?.name !== 'AbortError') toast('No se pudo compartir'); } },
  print() { const r = report(); $('#report').innerHTML = `<h2>${esc(r.t)}</h2><p>${esc(r.s)}</p>${r.L.map(([t, x]) => `<h3>${t}</h3><table>${x.map(y => `<tr>${y.map(z => `<td>${esc(z)}</td>`).join('')}</tr>`).join('')}</table>`).join('') || '<p>Todavía no hay datos de este vehículo.</p>'}<p>Despiece, taller 3D. Valores de referencia: confirma con el manual del fabricante.</p>`; window.print(); },
  async copyall() { const r = report(); try { await navigator.clipboard.writeText([r.t, r.s, ...r.L.map(([t, x]) => `\n${t}\n` + x.map(y => '- ' + y.filter(Boolean).join(', ')).join('\n'))].join('\n')); toast('Informe copiado'); } catch { toast('El navegador no permitió copiar'); } },
  backup() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([DB.dump()], { type: 'application/json' })); a.download = `despiece-${new Date().toLocaleDateString('sv')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Respaldo descargado'); },
  restore() { const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json'; f.onchange = async () => { try { const n = DB.load(await f.files[0].text()); sync(); toast(n ? `Restaurados ${n} datos` : 'Ya tenías todo al día'); } catch { toast('Ese archivo no es un respaldo de Despiece'); } }; f.click(); },
  spin() { stage.spinView = !stage.spinView; rTools(); }, zoom(k) { stage.zoom(+k); }, home() { stopGuide(); saveNote(); Object.assign(S, { sel: null, foc: 0, sym: null, sys: null, flow: null, mode: 'full', fx: 0, menu: null, out: [] }); stage.explode(0); sync(); homeCam(); }, clear() { S.sym = S.sys = S.flow = null; S.out = []; sync(); homeCam(); },
};
addEventListener('click', e => { const b = e.target.closest?.('[data-a]'); if (!b) { if (S.menu && !e.target.closest?.('#menu')) { S.menu = null; rTools(); } return; } const s = b.dataset.a, i = s.indexOf(':'); A[i < 0 ? s : s.slice(0, i)]?.(i < 0 ? undefined : s.slice(i + 1), b); });
addEventListener('submit', e => { e.preventDefault(); const f = e.target.dataset.f, inp = e.target.querySelector('input'), v = inp.value.trim(); if (f === 'km') { const n = parseInt(v.replace(/[^\d]/g, ''), 10); if (!(n >= 0 && n < 3e6)) return toast('Escribe el kilometraje en números'); DB.put('km-' + V.id, { k: 'km', v: V.id, km: n }); inp.blur(); sync(); } else if (v) { DB.add({ k: f, v: V.id, text: v }); inp.value = ''; sync(); $('#add-' + f)?.focus(); } });
addEventListener('input', e => { const t = e.target; if (t.id === 'cut') { S.cut = t.value / 100; t.style.setProperty('--v', t.value + '%'); stage.setCut(cutZ()); } else if (t.id === 'fx') { S.fx = t.value / 100; t.style.setProperty('--v', t.value + '%'); stage.explode(S.fx, true); $('#cap').innerHTML = capt(); } else if (t.id === 'q') { S.q = t.value; $('#slist').innerHTML = symList(); } else if (t.id === 'pq') { S.pq = t.value; $('#plist').innerHTML = partList(); } else if (t.id === 'note') { noteFor = [mid('note', S.sel), S.sel, t.value]; clearTimeout(noteT); noteT = setTimeout(saveNote, 700); } });
addEventListener('change', e => { const t = e.target; if (t.dataset.car) DB.put('car-' + V.id, { k: 'car', v: V.id, [t.dataset.car]: t.value.trim() }); else if (t.dataset.price) { const n = parseFloat(t.value.replace(',', '.')); DB.put(t.dataset.price, { price: n >= 0 ? n : null }); $('#total').textContent = money(sumBuy()); } else if (t.dataset.c) { DB.put(t.dataset.c, { done: t.checked }); sync(); } else if (t.id === 'note') saveNote(); else if (t.id === 'fx') homeCam(); });
addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'q') { const s = findSym(S.q)[0]; if (s && S.q.trim()) A.sym(s.id); } if (e.key === 'Escape') { if (S.menu) A.menu(S.menu); else if (S.sel) A.close(); else if (S.panel) A.panel(''); } });
addEventListener('pagehide', saveNote); addEventListener('hashchange', () => { const h = parseHash(); if (!h.v) return; if (h.v !== V.id) loadVeh(h.v); if (h.p && has(h.p)) A.part(h.p); }); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (!/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) { rPanel(); } insets(); }, 120); });
// Los cambios que llegan de otro dispositivo se dibujan sin interrumpir lo que se escribe
DB.onChange(remote => { if (!remote || !stage?.v) return; if (/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) { rTop(); look3d(); } else sync(); });

/* ---------- Arranque ---------- */
function start(d) {
  const fail = m => { $('#loadmsg').textContent = m; $('#load i').hidden = true; };
  try { stage = new Stage($('#view'), $('#tags')); } catch { return fail('Este navegador no pudo iniciar los gráficos 3D (WebGL). Activa la aceleración por hardware o prueba con otro navegador.'); }
  const link = parseHash(); let id = link.v || null; if (!id) try { id = localStorage.getItem('despiece.veh'); } catch { /* sin almacenamiento */ }
  if (d?.S) { Object.assign(S, d.S); id = S.veh; } else S.panel = phone.matches ? null : 'diag'; const back = { sel: S.sel, foc: S.foc, guide: S.guide, sys: S.sys, flow: S.flow };
  stage.onPick = pid => { if (S.menu) { S.menu = null; rTools(); } if (S.guide) return; if (pid && pid !== S.sel) { S.foc = S.foc === 1 ? 1 : 0; if (S.sym) { S.open = pid; } select(pid, { fly: false }); } else if (!pid && S.foc !== 2) select(null); };
  const tip = $('#tip'); stage.onHover = (pid, e) => { tip.hidden = !pid || S.guide; if (pid) { tip.textContent = P(pid).n; tip.style.transform = `translate(${Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8)}px,${e.clientY + 16}px)`; } };
  requestAnimationFrame(() => setTimeout(() => { loadVeh(id || 'sedan', true); if (d?.S) { Object.assign(S, back); if (S.sel && !has(S.sel)) S.sel = S.guide = null; sync(); if (S.guide) pulls(); if (S.sel) focusCam([S.sel], 2.4); } if (!d?.S && link.p && has(link.p)) { S.panel = null; A.part(link.p); } document.documentElement.dataset.ready = 1; try { if (!localStorage.getItem('despiece.hola')) { localStorage.setItem('despiece.hola', 1); toast('Arrastra para girar y toca una pieza para abrirla'); } } catch { /* sin almacenamiento */ } $('#load').classList.add('off'); }, 30));
  window.taller = { S, stage, A };
}
if (WEB) { addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; if (S.panel === 'veh') rPanel(); }); if ('serviceWorker' in navigator && /^https:|^http:\/\/(localhost|127)/.test(location.href)) navigator.serviceWorker.register('sw.js').catch(() => {}); }
window.claude?.hot?.snapshot?.(() => { saveNote(); return { S: { ...S, menu: null } }; });
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
