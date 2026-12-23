import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "@/App";
import { I18nProvider } from "@/i18n";
import { initTelegram } from "@/lib/telegram";
import "./index.css";

// A reload clears the form, so start at the top. Restoring the old position also drifts by a
// few pixels each time, because scroll anchoring follows the cards' entrance animation.
history.scrollRestoration = "manual";

initTelegram();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>,
);
