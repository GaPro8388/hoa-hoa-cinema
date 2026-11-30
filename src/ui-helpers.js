export const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const base = import.meta.env.BASE_URL;
export const dayKey = (value) => {
  const d = new Date(value);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const date = (value) =>
  new Date(value).toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
  });
export const time = (value) =>
  new Date(value).toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
export const dateShort = (value) =>
  new Date(value).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
  });
export const statusOf = (b) =>
  b.status === "held" && b.expiresAt <= Date.now() ? "expired" : b.status;
export const statusText = (b) =>
  ({
    held: "Đang giữ chỗ",
    confirmed: "Đã xác nhận · Mô phỏng",
    expired: "Đã hết hạn",
    cancelled: "Đã hủy",
  })[statusOf(b)];
export function safeImage(url) {
  if (
    typeof url === "string" &&
    /^\/hoa-hoa-cinema\/media\/[a-f0-9]{16}\.jpg$/.test(url)
  )
    return esc(url);
  try {
    const u = new URL(url);
    return u.protocol === "https:" ? esc(u.href) : "";
  } catch {
    return "";
  }
}
export function icon(name, size = 20) {
  const paths = {
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
    ticket:
      '<path d="M4 5h16v5a2 2 0 0 0 0 4v5H4v-5a2 2 0 0 0 0-4V5Z"/><path d="M15 5v2m0 3v2m0 3v4"/>',
    play: '<path d="m9 5 11 7-11 7V5Z"/>',
    heart:
      '<path d="M20.5 4.5a5.4 5.4 0 0 0-7.6 0l-.9.9-.9-.9a5.4 5.4 0 0 0-7.6 7.6L12 21l8.5-8.9a5.4 5.4 0 0 0 0-7.6Z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    location:
      '<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    calendar:
      '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    film: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 8h4m10 0h4M3 16h4m10 0h4"/>',
    bag: '<path d="M5 7h14l2 14H3L5 7Z"/><path d="M8 7V5a4 4 0 0 1 8 0v2"/>',
    download: '<path d="M12 3v12m-4-4 4 4 4-4M4 17v4h16v-4"/>',
    shield:
      '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.film}</svg>`;
}
export function snackArt(type = "duo") {
  return `<svg class="snack-art" viewBox="0 0 240 180" aria-hidden="true"><defs><linearGradient id="cup-${type}" x2="1" y2="1"><stop stop-color="#e5b65a"/><stop offset="1" stop-color="#a77227"/></linearGradient></defs><ellipse cx="121" cy="160" rx="91" ry="9" fill="#000" opacity=".25"/><g transform="translate(${type === "solo" ? 30 : 5},0)"><path d="m34 71 15 88h67l15-88" fill="#ece1c6"/><path d="m45 75 14 84h14L63 75m16 0 2 84h15l2-84m14 0-9 84h13l13-84" fill="#b54438"/><g fill="#f7d98c" stroke="#dab46c" stroke-width="2">${[
    [43, 68],
    [59, 62],
    [76, 67],
    [91, 60],
    [110, 66],
    [122, 71],
    [52, 47],
    [72, 47],
    [96, 44],
    [113, 50],
    [82, 32],
  ]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="14"/>`)
    .join(
      "",
    )}</g><path d="M29 73h107" stroke="#f2d4a2" stroke-width="7"/><text x="84" y="126" text-anchor="middle" fill="#fff0c8" font-family="Georgia" font-size="20">HH</text></g>${type !== "popcorn" ? `<g><path d="m160 49 5 112h48l7-112" fill="url(#cup-${type})"/><path d="M156 48h68" stroke="#f0d59a" stroke-width="8"/><path d="m191 48 8-32h20" stroke="#e8ddca" stroke-width="5" fill="none"/><text x="190" y="112" text-anchor="middle" font-family="Georgia" font-size="18" fill="#1a1917">HH</text></g>` : ""}</svg>`;
}
