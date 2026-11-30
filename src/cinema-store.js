import { seedCinema, buildShows } from "./cinema-data.js";
const DB = "hhc-group7-premium-v2.1";
let database;
function open() {
  if (!database)
    database = new Promise((resolve, reject) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore("state");
      r.onsuccess = () => resolve(r.result);
      r.onerror = () =>
        reject(
          new Error(
            "Không thể mở bộ nhớ trình duyệt. Vui lòng cho phép lưu dữ liệu trang.",
          ),
        );
    });
  return database;
}
export async function transact(change = (s) => s) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("state", "readwrite"),
      store = tx.objectStore("state");
    let result, failure;
    const request = store.get("cinema");
    request.onsuccess = () => {
      try {
        const state = request.result || seedCinema();
        // Extend dates without dropping bookings or resetting user edits.
        const existing = new Set(state.shows.map((s) => s.id));
        for (const show of buildShows(state.movies, state.rooms))
          if (!existing.has(show.id)) state.shows.push(show);
        result = change(state);
        store.put(state, "cinema");
      } catch (e) {
        failure = e;
        tx.abort();
      }
    };
    tx.oncomplete = () => resolve(structuredClone(result));
    tx.onabort = () => reject(failure || new Error("Không thể lưu thay đổi."));
    tx.onerror = () => reject(failure || new Error("Không thể lưu dữ liệu."));
  });
}
export function ownerId() {
  let id = localStorage.getItem("hhc-premium-owner");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("hhc-premium-owner", id);
  }
  return id;
}
