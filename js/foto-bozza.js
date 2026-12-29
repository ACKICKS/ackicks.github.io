/* Conserva nel browser le foto aggiunte dal pannello, finché non le carichi online. */
window.fotoBozza = (() => {
  const db = () => new Promise((ok, no) => { const r = indexedDB.open('ackicks', 1); r.onupgradeneeded = () => r.result.createObjectStore('foto'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const fai = async (modo, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('foto', modo), r = f(t.objectStore('foto')); t.oncomplete = () => { d.close(); ok(r?.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }); };
  return {
    metti: (nome, blob) => fai('readwrite', s => s.put(blob, nome)),
    togli: nome => fai('readwrite', s => s.delete(nome)),
    svuota: () => fai('readwrite', s => s.clear()),
    tutte: async () => { const k = await fai('readonly', s => s.getAllKeys()), v = await fai('readonly', s => s.getAll()); return Object.fromEntries(k.map((n, i) => [n, v[i]])); },
  };
})();
