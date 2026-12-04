import { useEffect, useState } from "react";
import { CinemaProvider, useCinema } from "./context.jsx";
import { Header, Footer, Trailer } from "./components.jsx";
import {
  Home,
  Movies,
  Movie,
  Schedule,
  Cinemas,
  About,
  Guide,
  NotFound,
} from "./pages.jsx";
import { Seats, BookingRoute, Tickets } from "./booking-pages.jsx";
import { Admin } from "./admin.jsx";
function Router() {
  const [hash, setHash] = useState(location.hash),
    [trailer, setTrailer] = useState(null),
    { refresh, notify, offline } = useCinema();
  useEffect(() => {
    const change = () => {
      setHash(location.hash);
      setTrailer(null);
      refresh().catch((e) => notify(e.message));
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, [refresh, notify]);
  const [path, query = ""] = hash.slice(1).split("?"),
    [name, id = ""] = path.split("/"),
    route = name || "home",
    params = new URLSearchParams(query);
  useEffect(() => {
    document.body.className = `page-${route}${["seats", "combos", "checkout"].includes(route) ? " booking-page" : ""}${route === "admin" ? " admin-page" : ""}`;
    document.querySelector("main h1")?.focus({ preventScroll: true });
  }, [hash, route]);
  let page;
  switch (route) {
    case "home":
      page = <Home onTrailer={setTrailer} />;
      break;
    case "movies":
      page = <Movies key={hash} params={params} />;
      break;
    case "movie":
      page = <Movie id={id} onTrailer={setTrailer} />;
      break;
    case "schedule":
      page = <Schedule key={hash} params={params} onTrailer={setTrailer} />;
      break;
    case "seats":
      page = <Seats key={id} id={id} />;
      break;
    case "combos":
    case "checkout":
    case "ticket":
      page = <BookingRoute key={`${route}/${id}`} route={route} id={id} />;
      break;
    case "tickets":
      page = <Tickets />;
      break;
    case "cinemas":
      page = <Cinemas />;
      break;
    case "about":
      page = <About />;
      break;
    case "guide":
      page = <Guide />;
      break;
    case "admin":
      page = <Admin />;
      break;
    default:
      page = <NotFound />;
  }
  return (
    <>
      <Header route={route} />
      {offline && (
        <div className="mode-banner">
          BẢN FRONTEND OFFLINE · Chưa kết nối Express · Dữ liệu chỉ trên thiết
          bị
        </div>
      )}
      <main id="content" key={route}>
        {page}
      </main>
      <Footer />
      {trailer && <Trailer movie={trailer} onClose={() => setTrailer(null)} />}
    </>
  );
}
export default function App() {
  return (
    <CinemaProvider>
      <Router />
    </CinemaProvider>
  );
}
