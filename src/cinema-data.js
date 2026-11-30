import { catalog } from "./catalog.js";
export const cinemas = [
  {
    id: "riverside",
    name: "Hoà Hoà Riverside",
    area: "Quận 1 · TP. Hồ Chí Minh",
    description: "Không gian ven sông, trải nghiệm thư thái.",
    feature: "Laser · Premium Lounge",
  },
  {
    id: "landmark",
    name: "Hoà Hoà Landmark",
    area: "Bình Thạnh · TP. Hồ Chí Minh",
    description: "Màn ảnh lớn cho những câu chuyện lớn.",
    feature: "Dolby Atmos · Recliner",
  },
  {
    id: "central",
    name: "Hoà Hoà Central",
    area: "Cầu Giấy · Hà Nội",
    description: "Cuộc hẹn điện ảnh giữa lòng thành phố.",
    feature: "Laser · Family Lounge",
  },
];
export const comboCatalog = [
  {
    id: "solo",
    name: "Solo Set",
    subtitle: "Một mình vẫn trọn vẹn",
    description: "1 bắp caramel M + 1 nước ngọt M",
    price: 79000,
    icon: "solo",
  },
  {
    id: "duo",
    name: "Date Night",
    subtitle: "Ngọt ngào cho hai người",
    description: "1 bắp caramel L + 2 nước ngọt M",
    price: 129000,
    icon: "duo",
    badge: "Được yêu thích",
  },
  {
    id: "family",
    name: "Family Time",
    subtitle: "Chia sẻ cùng cả nhà",
    description: "2 bắp caramel L + 3 nước ngọt M",
    price: 199000,
    icon: "family",
  },
  {
    id: "popcorn",
    name: "Bắp caramel L",
    subtitle: "Vị ngon kinh điển",
    description: "Một phần bắp lớn, chế biến tại quầy",
    price: 55000,
    icon: "popcorn",
  },
];
export function screeningDays(now = Date.now()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return Array.from(
    { length: 7 },
    (_, i) => new Date(start.getTime() + i * 86400000),
  );
}
export function buildShows(movies, rooms, now = Date.now()) {
  return screeningDays(now).flatMap((day) =>
    movies
      .filter((m) => m.status === "now" && m.active)
      .map((m, i) => {
        const start = new Date(day);
        start.setHours(12 + Math.floor(i / 12) * 4, 0, 0, 0);
        return {
          id: `${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}-${m.id}`,
          movieId: m.id,
          roomId: rooms[i % rooms.length].id,
          startsAt: start.getTime(),
          price: 90000,
          active: true,
          format: i % 3 === 0 ? "IMAX 2D" : "2D LASER",
          language: "Phụ đề tiếng Việt",
        };
      }),
  );
}
export function seedCinema(now = Date.now()) {
  const rooms = cinemas.flatMap((c) =>
    Array.from({ length: 4 }, (_, i) => ({
      id: `${c.id}-${i + 1}`,
      cinemaId: c.id,
      name: `Phòng ${String(i + 1).padStart(2, "0")}`,
      columns: 10,
      rows: 8,
      active: true,
    })),
  );
  const movies = structuredClone(catalog);
  return {
    version: 2,
    movies,
    rooms,
    shows: buildShows(movies, rooms, now),
    bookings: [],
    combos: structuredClone(comboCatalog),
    favorites: [],
    preferences: {},
  };
}
