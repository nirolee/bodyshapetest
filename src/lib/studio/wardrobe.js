// 僅接受「上衣」區域匯出的 PNG；不存人物、相片原檔、檔名、身體資料或辨識座標。
const dbName = 'body-shape-wardrobe-v1',
  storeName = 'tops';
const maxItems = 18;
const openCloset = () =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, 1);
    let stopped = false;
    request.onupgradeneeded = () => {
      request.result.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true });
    };
    request.onerror = request.onblocked = () => {
      stopped = true;
      reject(Error('storage'));
    };
    request.onsuccess = () => {
      const db = request.result;
      if (stopped) {
        db.close();
        return;
      }
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
async function transact(mode, action) {
  const db = await openCloset();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      let failure, result;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(failure || Error('storage'));
      const fail = (reason) => {
        failure = Error(reason);
        tx.abort();
      };
      action(
        tx.objectStore(storeName),
        (value) => {
          result = value;
        },
        fail,
      );
    });
  } finally {
    db.close();
  }
}
export const storedTops = () =>
  transact('readonly', (store, done) => {
    const request = store.getAll();
    request.onsuccess = () =>
      done(
        request.result
          .reverse()
          .filter((row) => row.png instanceof ArrayBuffer && row.png.byteLength <= 6 * 1024 * 1024)
          .map(({ id, png }) => ({ id, png: new Blob([png], { type: 'image/png' }) })),
      );
  });
export const addTop = async (png) => {
  if (!(png instanceof Blob) || png.type !== 'image/png' || png.size > 6 * 1024 * 1024) throw Error('invalid');
  // 部分 WebKit 暫時性工作階段無法直接將 Blob 存入 IDB。先轉換，避免交易進行時等待。
  const bytes = await png.arrayBuffer();
  return transact('readwrite', (store, done, fail) => {
    const count = store.count();
    count.onsuccess = () => {
      if (count.result >= maxItems) {
        fail('limit');
        return;
      }
      try {
        const add = store.add({ png: bytes });
        add.onsuccess = () => done(add.result);
      } catch {
        fail('storage');
      }
    };
  });
};
export const deleteTop = (id) => transact('readwrite', (store) => store.delete(id));
export const clearCloset = () => transact('readwrite', (store) => store.clear());
