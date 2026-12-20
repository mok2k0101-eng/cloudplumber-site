import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { initI18n } from "./i18n";
import { readCookie, resolveLocale } from "./locale";
import "./styles.css";

async function bootstrap() {
  const urlLang = new URL(window.location.href).searchParams.get("lang");
  const locale = resolveLocale({ urlLang, cookie: readCookie(), browser: navigator.languages });
  await initI18n(locale);
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <App initialLocale={locale} />
    </React.StrictMode>,
  );
}

bootstrap();
