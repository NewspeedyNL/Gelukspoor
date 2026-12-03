// Opslag in IndexedDB. Gedeeld door de app en de vragenlijst (zelfde domein = zelfde database).
// Alles blijft op het apparaat van de gebruiker; er gaat niets naar een server.
export const DB_NAAM = "gelukspoor";

export const DB = (() => {
  let dbp;
  const open = () => (dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAAM, 2);
    r.onupgradeneeded = (e) => {
      const d = r.result;
      if (e.oldVersion < 1) {
        d.createObjectStore("logs", { keyPath: "id", autoIncrement: true });
        d.createObjectStore("custom", { keyPath: "nr" });
        d.createObjectStore("kv");
      }
      if (e.oldVersion < 2) d.createObjectStore("dagboek", { keyPath: "dag" }); // privé dagboek: { dag, stemming, notitie, fotos }
    };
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
})();

export const kvGet = async (k, d) => (await DB.get("kv", k)) ?? d;
export const kvSet = (k, v) => DB.put("kv", v, k);
