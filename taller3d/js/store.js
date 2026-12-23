// Datos del usuario: marcas, tareas, compras, notas, kilometraje e historial.
// Siempre en localStorage; si la página ofrece base de datos, además se sincronizan en privado (un documento por elemento, gana el más nuevo).
const KEY = 'despiece.v1';
let items = {}; const subs = new Set(), queue = new Set(); let col = null, busy = false;
export const status = { sync: 'local' };
try { items = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* sin almacenamiento */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { status.sync = 'memoria'; } };
const tell = remote => subs.forEach(f => f(remote));
export const onChange = f => subs.add(f);
export const get = id => (items[id] && !items[id].del ? items[id] : null);
export const list = (k, v) => Object.values(items).filter(i => !i.del && i.k === k && (!v || i.v === v)).sort((a, b) => a.made - b.made);
export const put = (id, data) => { const old = get(id); items[id] = { made: Date.now(), ...old, ...data, id, at: Date.now(), del: false }; save(); push(id); tell(); return id; };
export const add = data => put(data.k + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), data);
export const del = id => { if (!items[id]) return; items[id] = { ...items[id], del: true, at: Date.now() }; save(); push(id); tell(); };
export const restore = id => { if (items[id]) put(id, { ...items[id], del: false }); };
function push(id) { if (col) { queue.add(id); drain(); } }
async function drain() {
  if (busy) return; busy = true;
  while (queue.size) {
    const id = queue.values().next().value; queue.delete(id);
    try { await col.doc(id).set({ ...items[id] }); status.sync = 'nube'; } catch { status.sync = 'local'; }
  }
  busy = false;
}
(async () => {
  try {
    const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); const me = db && user && await user.id(); if (!me) return;
    const c = db.collection('data/users/' + me); let first = true;
    c.onSnapshot(s => {
      const seen = {}; let ch = false;
      for (const d of s.docs) { const x = d.data(); if (!x || typeof x.at !== 'number') continue; seen[d.id] = x.at; if (!items[d.id] || x.at > items[d.id].at) { items[d.id] = { ...x, id: d.id }; ch = true; } }
      if (ch) { save(); tell(true); }
      if (first && !s.metadata?.fromCache) { first = false; col = c; status.sync = 'nube'; for (const id in items) if (!(seen[id] >= items[id].at)) push(id); tell(true); }
    }, () => { status.sync = 'local'; });
  } catch { /* se queda en local */ }
})();
