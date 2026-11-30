import { seed } from "./data.js";
const DB_NAME = "hhc-group7-demo-v1";
let database;
function open() {
  if (!database)
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore("demo");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () =>
        reject(
          new Error(
            "Trình duyệt không cho phép lưu demo. Vui lòng bật lưu trữ cho trang này.",
          ),
        );
    });
  return database;
}
// A single IndexedDB readwrite transaction serializes mutations across tabs.
export async function transact(change = (s) => s) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("demo", "readwrite");
    const store = tx.objectStore("demo");
    let result, failure;
    const request = store.get("state");
    request.onsuccess = () => {
      try {
        const state = request.result || seed();
        result = change(state);
        store.put(state, "state");
      } catch (error) {
        failure = error;
        tx.abort();
      }
    };
    tx.oncomplete = () => resolve(structuredClone(result));
    tx.onabort = () =>
      reject(failure || new Error("Không thể lưu dữ liệu demo."));
    tx.onerror = () => reject(new Error("Không thể lưu dữ liệu demo."));
  });
}
export function ownerId() {
  let id = sessionStorage.getItem("hhc-owner");
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem("hhc-owner", id);
  }
  return id;
}
