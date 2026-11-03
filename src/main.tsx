import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "@fontsource/special-elite/latin-400.css";
import "@fontsource/caveat/latin-400.css";
import "@fontsource/caveat/latin-600.css";
import "./styles.css";
import { installPaperTexture } from "./game/art";
installPaperTexture();
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
