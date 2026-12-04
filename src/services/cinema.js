import { transact, ownerId } from "../cinema-store.js";
import { execute } from "../../shared/commands.js";
export const offline = import.meta.env.VITE_DATA_MODE === "offline";
const base = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
let owner;
let sessionRequest;
async function request(path, method = "GET", data) {
  const response = await fetch(`${base}${path}`, {
    method,
    credentials: "include",
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
  });
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error(
      "Chưa kết nối được Express API. Kiểm tra máy chủ và địa chỉ API.",
    );
  }
  if (!response.ok) throw new Error(result.error || "Yêu cầu chưa thành công.");
  return result;
}
const favorites = () => {
  try {
    return JSON.parse(localStorage.getItem("hhc-react-favorites") || "[]");
  } catch {
    return [];
  }
};
export const cinema = {
  async session() {
    if (offline) {
      owner = ownerId();
      return { owner, admin: true };
    }
    sessionRequest ||= request("/session", "POST", {}).catch((error) => {
      sessionRequest = null;
      throw error;
    });
    const result = await sessionRequest;
    owner = result.owner;
    return result;
  },
  async state() {
    const s = offline ? await transact() : await request("/state");
    return { ...s, favorites: favorites(), mode: offline ? "offline" : "api" };
  },
  async command(action, payload) {
    if (offline)
      return transact((s) => execute(s, action, payload, owner, true));
    const paths = {
      hold: ["/bookings/hold", "POST"],
      combos: [`/bookings/${encodeURIComponent(payload.id)}/combos`, "PUT"],
      checkout: [
        `/bookings/${encodeURIComponent(payload.id)}/checkout`,
        "POST",
      ],
      cancel: [`/bookings/${encodeURIComponent(payload.id)}/cancel`, "POST"],
    };
    const [path, method] = paths[action] || [
      `/admin/commands/${action.replace("admin.", "")}`,
      "POST",
    ];
    return request(path, method, payload);
  },
  async login(password) {
    return request("/admin/login", "POST", { password });
  },
  async logout() {
    return request("/admin/logout", "POST", {});
  },
  favorite(id) {
    const ids = favorites();
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
    localStorage.setItem("hhc-react-favorites", JSON.stringify(next));
    return next;
  },
};
