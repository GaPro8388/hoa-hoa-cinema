export function seed(now = Date.now()) {
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  const movies = [
    {
      id: "m1",
      title: "Phía sau bình minh",
      genre: "Phiêu lưu · Khoa học viễn tưởng",
      duration: 128,
      rating: "T13",
      art: "sunrise",
      tagline: "Đến nơi ánh sáng bắt đầu.",
      description:
        "Một tín hiệu từ chân trời đưa hai người bạn vào chuyến hành trình vượt khỏi những điều quen thuộc. Phim hư cấu được tạo riêng cho đồ án.",
    },
    {
      id: "m2",
      title: "Sài Gòn, mùa nhớ",
      genre: "Tình cảm · Tâm lý",
      duration: 112,
      rating: "T16",
      art: "city",
      tagline: "Có những cuộc hẹn còn ở lại.",
      description:
        "Giữa thành phố không ngủ, một tiệm ảnh cũ lưu giữ những cuộc gặp bất ngờ. Nội dung phim minh họa của Nhóm 7.",
    },
    {
      id: "m3",
      title: "Khu rừng thức giấc",
      genre: "Hoạt hình · Gia đình",
      duration: 96,
      rating: "P",
      art: "forest",
      tagline: "Điều kỳ diệu đang chờ bạn.",
      description:
        "Một hạt mầm nhỏ và những người bạn tìm cách đánh thức khu rừng. Phim minh họa dành cho mọi lứa tuổi.",
    },
    {
      id: "m4",
      title: "Chuyến tàu cuối",
      genre: "Bí ẩn · Giật gân",
      duration: 118,
      rating: "T18",
      art: "train",
      tagline: "Đừng bỏ lỡ trạm dừng.",
      description:
        "Chuyến tàu đêm mang theo một bí mật mà mỗi hành khách chỉ biết một phần. Tác phẩm hư cấu cho mục đích học tập.",
    },
  ];
  const rooms = [
    { id: "r1", name: "Phòng 01 · Laser", columns: 8 },
    { id: "r2", name: "Phòng 02 · Dolby", columns: 8 },
  ];
  const shows = [];
  for (let d = 1; d <= 5; d++)
    for (const [i, movie] of movies.entries())
      for (const [j, hour] of [10, 15, 20].entries()) {
        shows.push({
          id: `s-${d}-${i}-${j}`,
          movieId: movie.id,
          roomId: rooms[i % 2].id,
          startsAt:
            day.getTime() +
            d * 86400000 +
            hour * 3600000 +
            (i >= 2 ? 160 * 60000 : 0),
          price: j === 2 ? 90000 : 75000,
          active: true,
        });
      }
  return { version: 1, movies, rooms, shows, bookings: [] };
}
