import { createRoot } from "react-dom/client";
import App from "./app/App";
import "./styles/index.css";

window.history.scrollRestoration = "manual";

createRoot(document.getElementById("root")!).render(<App />);
