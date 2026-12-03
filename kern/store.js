// kern/store.js — IndexedDB-opslag. Alles blijft op het apparaat; er gaat niets naar een server.
// Bron: NewspeedyNL/gelukspoor/kern.
/** maakDB(naam, versie, upgrade(db, oudeVersie)) -> { all, put, del, get, clear } */
export function maakDB(naam, versie, upgrade) {
  let dbp;
  const open = () => (dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open(naam, versie);
    r.onupgradeneeded = (e) => upgrade(r.result, e.oldVersion);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = async (store, mode, fn) => {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode); const s = t.objectStore(store);
      const q = fn(s); t.oncomplete = () => res(q?.result); t.onerror = () => rej(t.error);
    });
  };
  return {
    all: (s) => tx(s, "readonly", (st) => st.getAll()),
    put: (s, v, k) => tx(s, "readwrite", (st) => (k === undefined ? st.put(v) : st.put(v, k))),
    del: (s, k) => tx(s, "readwrite", (st) => st.delete(k)),
    get: (s, k) => tx(s, "readonly", (st) => st.get(k)),
    clear: (s) => tx(s, "readwrite", (st) => st.clear()),
  };
}
/** Basis-stores die elke app heeft: logs, custom, kv. */
export function basisStores(d) {
  d.createObjectStore("logs", { keyPath: "id", autoIncrement: true });
  d.createObjectStore("custom", { keyPath: "nr" });
  d.createObjectStore("kv");
}
export const maakKV = (DB) => ({ kvGet: async (k, d) => (await DB.get("kv", k)) ?? d, kvSet: (k, v) => DB.put("kv", v, k) });
