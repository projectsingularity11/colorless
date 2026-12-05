import { createRoot } from "react-dom/client";
import { Signal } from "./signal/Signal";
import "./signal/style.css";

createRoot(document.getElementById("root")!).render(<Signal />);
