/// <reference types="vitest" />
import { copyFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

// Static site: everything runs in the browser, nothing is sent anywhere.
const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; " +
  "connect-src 'none'; form-action 'none'; base-uri 'self'; object-src 'none'";

// Hosts that can't set headers (GitHub Pages) get the CSP as a meta tag in the built page.
// Not in dev, where Vite's live reload needs a websocket.
const cspMeta = (): Plugin => ({
  name: "csp-meta",
  apply: "build",
  transformIndexHtml: (html) =>
    html.replace("<head>", `<head>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
});

// GitHub Pages serves 404.html for unknown paths; a copy of index.html lets /check etc. load.
const pagesFallback = (): Plugin => ({
  name: "pages-404",
  apply: "build",
  closeBundle() {
    copyFileSync(resolve(__dirname, "dist/index.html"), resolve(__dirname, "dist/404.html"));
  },
});

export default defineConfig({
  base: process.env.SITE_BASE || "/",
  plugins: [react(), cspMeta(), pagesFallback()],
  server: { port: 5174 },
  build: { outDir: "dist", sourcemap: false },
  test: { environment: "node" },
});
