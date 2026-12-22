import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./styles/motion.css";
import App from "./App.tsx";
import { syncDemoModeFromUrl } from "./demo/demoMode";

// 렌더 전에 ?demo=on|off 를 반영한다 (헤더의 시연 종료 버튼 표시 여부)
syncDemoModeFromUrl();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
