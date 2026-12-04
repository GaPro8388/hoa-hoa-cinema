import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import { cinema, offline } from "../services/cinema.js";
const Context = createContext(null);
export const useCinema = () => useContext(Context);
export function CinemaProvider({ children }) {
  const [state, setState] = useState(null),
    [session, setSession] = useState(null),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const locked = useRef(false),
    messageTimer = useRef();
  const notify = useCallback((text) => {
    setMessage(text);
    clearTimeout(messageTimer.current);
    messageTimer.current = setTimeout(() => setMessage(""), 6500);
  }, []);
  const refresh = useCallback(async () => {
    const s = await cinema.state();
    setState(s);
    return s;
  }, []);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const session = await cinema.session();
        const s = await cinema.state();
        if (alive) {
          setSession(session);
          setState(s);
        }
      } catch (e) {
        if (alive) setError(e.message);
      }
    })();
    return () => {
      alive = false;
      clearTimeout(messageTimer.current);
    };
  }, []);
  useEffect(() => {
    if (!state) return;
    const tick = () => {
      if (!document.hidden && !locked.current)
        refresh().catch((e) => notify(e.message));
    };
    const timer = setInterval(tick, 15000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [Boolean(state), refresh, notify]);
  const run = async (task) => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      return await task();
    } catch (e) {
      notify(e.message);
      await refresh().catch(() => {});
      return undefined;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };
  const command = async (action, payload) => {
    const result = await cinema.command(action, payload);
    await refresh();
    return result;
  };
  const favorite = (id) => {
    const ids = cinema.favorite(id);
    setState((s) => ({ ...s, favorites: ids }));
    notify(
      ids.includes(id) ? "Đã lưu phim vào bộ sưu tập." : "Đã bỏ lưu phim.",
    );
  };
  return (
    <Context.Provider
      value={{
        state,
        session,
        setSession,
        refresh,
        run,
        command,
        favorite,
        notify,
        busy,
        offline,
      }}
    >
      <div aria-busy={busy || undefined}>
        {error ? (
          <div className="empty-state">
            <h1>Chưa thể mở Hoà Hoà Cinema</h1>
            <p role="alert">{error}</p>
            <button className="button" onClick={() => location.reload()}>
              Thử lại
            </button>
          </div>
        ) : state ? (
          children
        ) : (
          <div className="loading-screen">
            <h1>Hoà Hoà Cinema</h1>
            <p>Đang chuẩn bị buổi phim của bạn…</p>
          </div>
        )}
      </div>
      <div
        className="toast"
        id="toast"
        role="status"
        aria-live="polite"
        hidden={!message}
      >
        {message}
      </div>
    </Context.Provider>
  );
}
