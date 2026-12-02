// Same database name and stores as v1 of Learno, so existing libraries carry over untouched.
let dbp;

const open = () => dbp ??= new Promise((resolve, reject) => {
  const req = indexedDB.open('learno-db', 1);
  req.onupgradeneeded = () => {
    const db = req.result;
    db.createObjectStore('questions', { keyPath: 'id' }).createIndex('bucket', 'bucket');
    db.createObjectStore('meta', { keyPath: 'key' });
  };
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

const ask = r => new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
const finish = t => new Promise((resolve, reject) => { t.oncomplete = resolve; t.onerror = t.onabort = () => reject(t.error); });

export async function putMany(rows) {
  const t = (await open()).transaction('questions', 'readwrite');
  const store = t.objectStore('questions');
  rows.forEach(r => store.put(r));
  await finish(t);
}

export async function getBucket(cat, tier) {
  const db = await open();
  return ask(db.transaction('questions').objectStore('questions').index('bucket').getAll(cat + '|' + tier));
}

export async function bucketCounts() {
  const db = await open();
  const counts = {};
  await new Promise((resolve, reject) => {
    const req = db.transaction('questions').objectStore('questions').index('bucket').openKeyCursor();
    req.onsuccess = () => {
      const c = req.result;
      if (!c) return resolve();
      counts[c.key] = (counts[c.key] || 0) + 1;
      c.continue();
    };
    req.onerror = () => reject(req.error);
  });
  return counts;
}

export async function getMeta(key) {
  const db = await open();
  return (await ask(db.transaction('meta').objectStore('meta').get(key)))?.value;
}

export async function setMeta(key, value) {
  const t = (await open()).transaction('meta', 'readwrite');
  t.objectStore('meta').put({ key, value });
  await finish(t);
}

export async function listMeta(prefix) {
  const db = await open();
  const rows = await ask(db.transaction('meta').objectStore('meta').getAll());
  return rows.filter(r => r.key.startsWith(prefix));
}

export async function getAll() {
  const db = await open();
  return ask(db.transaction('questions').objectStore('questions').getAll());
}

export async function wipe() {
  const t = (await open()).transaction(['questions', 'meta'], 'readwrite');
  t.objectStore('questions').clear();
  t.objectStore('meta').clear();
  await finish(t);
}
