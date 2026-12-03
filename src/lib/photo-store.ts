"use client";

/**
 * Where the customer's photos live while they are editing.
 *
 * Photos are the one thing that cannot go in localStorage: a single edition
 * asks for 32 of them, and a handful of phone pictures blows the ~5 MB quota
 * long before the magazine is finished. The files are kept as blobs in
 * IndexedDB and handed to the canvas as object URLs.
 */

const DB_NAME = "kind-notes";
const DB_VERSION = 1;
const STORE = "photos";

let dbPromise: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE)) {
          request.result.createObjectStore(STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  return dbPromise;
}

function run<T>(mode: IDBTransactionMode, body: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const request = body(tx.objectStore(STORE));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      }),
  );
}

export function putPhoto(key: string, file: Blob): Promise<unknown> {
  return run("readwrite", (store) => store.put(file, key));
}

export function deletePhoto(key: string): Promise<unknown> {
  return run("readwrite", (store) => store.delete(key));
}

export async function allPhotos(): Promise<Map<string, Blob>> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const store = tx.objectStore(STORE);
    const out = new Map<string, Blob>();
    const cursor = store.openCursor();
    cursor.onsuccess = () => {
      const c = cursor.result;
      if (!c) return resolve(out);
      out.set(String(c.key), c.value as Blob);
      c.continue();
    };
    cursor.onerror = () => reject(cursor.error);
  });
}
