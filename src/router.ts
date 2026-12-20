import { useEffect, useState } from "react";

export const ROUTES = ["/", "/check", "/pricing", "/terms", "/privacy", "/refund"] as const;
export type Route = (typeof ROUTES)[number];

/** Site base path: "/" on a custom domain, "/<repo>/" on a GitHub Pages project site. */
const BASE = import.meta.env.BASE_URL.replace(/\/+$/, "");

/** Path inside the site → URL to put in an href. */
export const href = (path: string) => BASE + path;

const current = (): Route => {
  let p = window.location.pathname;
  if (BASE && p.startsWith(BASE)) p = p.slice(BASE.length);
  p = p.replace(/\/+$/, "") || "/";
  return (ROUTES as readonly string[]).includes(p) ? (p as Route) : "/";
};

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(current);
  useEffect(() => {
    const on = () => setRoute(current());
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  return route;
}

/** Client-side navigation to a path inside the site (query strings kept). */
export function go(path: string) {
  window.history.pushState(null, "", href(path));
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo(0, 0);
}
