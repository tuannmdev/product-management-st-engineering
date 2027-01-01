import "@fontsource-variable/archivo";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./app";
import { enableMocking } from "./testing/mocks";

const root = document.getElementById("root");
if (!root) {
  throw new Error("Root element not found");
}

enableMocking().then(() => {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
