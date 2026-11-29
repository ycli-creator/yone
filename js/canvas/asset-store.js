import { savedFileIds } from "./model.js";

const formats = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif",
  mp4: "video/mp4", webm: "video/webm", txt: "text/plain"
};
export function acceptedFiles(type) {
  return Object.entries(formats).filter(([, mime]) => !type || mime.startsWith(type + "/"))
    .map(([ext]) => "." + ext).join(",");
}
export async function prepareFile(file, expected) {
  const ext = file.name.toLowerCase().split(".").pop();
  const mime = formats[ext];
  if (!mime) throw new Error("unsupportedFile");
  const type = mime.split("/")[0];
  if (expected && expected !== type) throw new Error(expected === "image" ? "wrongImage" : "wrongVideo");
  if (!file.size && type !== "text") throw new Error("emptyFile");
  const entry = { type, file: { name: file.name } };
  if (type === "text") {
    const bytes = await file.arrayBuffer();
    try { entry.text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
    catch { throw new Error("utf8Error"); }
  } else {
    entry.file.id = crypto.randomUUID();
    entry.blob = file.slice(0, file.size, mime);
  }
  return entry;
}

let database, ready = Promise.resolve();
function openDatabase() {
  if (!database) {
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open("yone-canvas-local-files", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("files");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => { db.close(); database = null; };
        resolve(db);
      };
    }).catch(error => { database = null; throw error; });
  }
  return database;
}
function complete(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onerror = e => reject(e.target.error || tx.error || new Error("fileStoreError"));
    tx.onabort = () => reject(tx.error || new Error("fileStoreError"));
  });
}
// History contains asset IDs, never media bytes. Reclaim detached files at the
// start of a fresh session, while no other canvas tab can be using them for undo.
export function startFileSession(nodes) {
  if (!navigator.locks) return;
  const lockName = "yone-canvas-file-session";
  const initial = nodes.map(n => n.file?.id).filter(Boolean);
  const lifetime = new Promise(resolve => window.addEventListener("pagehide", e => { if (!e.persisted) resolve(); }));
  ready = navigator.locks.request(lockName, { mode: "exclusive", ifAvailable: true }, async lock => {
    if (!lock) return;
    const keep = new Set([...initial, ...savedFileIds()]);
    const db = await openDatabase();
    const tx = db.transaction("files", "readwrite"), store = tx.objectStore("files");
    const scan = store.openKeyCursor();
    scan.onsuccess = () => {
      const cursor = scan.result;
      if (!cursor) return;
      if (!keep.has(cursor.key)) store.delete(cursor.key);
      cursor.continue();
    };
    await complete(tx);
  }).catch(() => {}).then(() => new Promise(resolve => {
    navigator.locks.request(lockName, { mode: "shared" }, () => { resolve(); return lifetime; }).catch(resolve);
  }));
}
export async function storeFiles(entries) {
  const media = entries.filter(entry => entry.blob);
  if (!media.length) return;
  await ready;
  const db = await openDatabase();
  const tx = db.transaction("files", "readwrite");
  for (const entry of media) tx.objectStore("files").add(entry.blob, entry.file.id);
  await complete(tx);
}
export async function readFile(id) {
  await ready;
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction("files").objectStore("files").get(id);
    request.onsuccess = () => request.result ? resolve(request.result) : reject(new Error("fileMissing"));
    request.onerror = () => reject(request.error);
  });
}
