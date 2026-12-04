/* IndexedDB access. One connection; each write is a single atomic transaction. */

export const DB_NAME = 'mizan';
const DB_VERSION = 1;

/* Migrations by target version. Never edit a released step: add the next one. */
const MIGRATIONS = {
  1(db) {
    db.createObjectStore('meta', { keyPath: 'key' });
    db.createObjectStore('wallets', { keyPath: 'id' });
    db.createObjectStore('categories', { keyPath: 'id' });
    const tx = db.createObjectStore('transactions', { keyPath: 'id' });
    tx.createIndex('walletId', 'walletId');
    tx.createIndex('toWalletId', 'toWalletId');
    tx.createIndex('categoryId', 'categoryId');
  }
};

export function openDatabase(name = DB_NAME, { onClosed } = {}) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, DB_VERSION);
    request.onupgradeneeded = (event) => {
      for (let v = event.oldVersion + 1; v <= DB_VERSION; v++) MIGRATIONS[v](request.result, request.transaction);
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      /* Another tab needs to upgrade or delete: let it, then ask for a reload. */
      db.onversionchange = () => { db.close(); onClosed?.(); };
      db.onclose = () => onClosed?.();
      resolve(db);
    };
  });
}

/* A request as a promise, for use inside run(). */
export const req = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

/* Runs work(store) in one transaction and resolves only once it is committed.
   If work throws, everything it wrote is rolled back. */
export function run(db, stores, mode, work) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode, mode === 'readwrite' ? { durability: 'strict' } : undefined);
    let result;
    let failure;
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(failure || tx.error || new Error('Transaction aborted'));
    Promise.resolve(work((name) => tx.objectStore(name))).then(
      (value) => { result = value; },
      (error) => { failure = error; try { tx.abort(); } catch { reject(error); } }
    );
  });
}
