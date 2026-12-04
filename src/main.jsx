import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./react/App.jsx";
import "./premium.css";
import "./react.css";
createRoot(document.getElementById("app")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
