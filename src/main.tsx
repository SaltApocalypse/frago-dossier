import i18n, { initLanguage } from "./i18n";
import { safeStorage } from "./lib/storage";
import "./index.css";
import "@salta/theme-blue-mars/style.css";
import "./editor.css";

import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { getRouter } from "./router";

const langKey = "frago-dossier:lang";
function applyDocumentLang(lang: string) {
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
}
applyDocumentLang(initLanguage(safeStorage.getItem(langKey)));
i18n.on("languageChanged", (lang) => {
  applyDocumentLang(lang);
  safeStorage.setItem(langKey, lang);
});

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element #root not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <RouterProvider router={getRouter()} />
  </StrictMode>
);
