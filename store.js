// Opslag in IndexedDB via kern/store.js. Alles blijft op het apparaat; er gaat niets naar een server.
import { maakDB, basisStores, maakKV } from "./kern/store.js";
export const DB_NAAM = "gelukspoor";
export const DB = maakDB(DB_NAAM, 2, (d, oud) => { if (oud < 1) basisStores(d); if (oud < 2) d.createObjectStore("dagboek", { keyPath: "dag" }); });
export const { kvGet, kvSet } = maakKV(DB);
