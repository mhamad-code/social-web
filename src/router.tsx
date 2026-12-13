import { useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from "react";

function subscribe(callback: () => void) {
  window.addEventListener("popstate", callback);
  window.addEventListener("route-change", callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener("route-change", callback);
  };
}

// On GitHub Pages the app lives under /social-web/, so routes are compared and
// written without that prefix. In development BASE is empty.
const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function snapshot() {
  let path = window.location.pathname;
  if (BASE && (path === BASE || path.startsWith(`${BASE}/`))) path = path.slice(BASE.length) || "/";
  return `${path}${window.location.search}`;
}

function withBase(to: string) {
  if (!BASE || !to.startsWith("/")) return to;
  return `${BASE}${to}`;
}

export function useLocationPath() {
  return useSyncExternalStore(subscribe, snapshot, () => "/");
}

export function navigate(to: string, options: { replace?: boolean } = {}) {
  if (to === snapshot()) return;
  if (options.replace) window.history.replaceState(null, "", withBase(to));
  else window.history.pushState(null, "", withBase(to));
  window.dispatchEvent(new Event("route-change"));
  window.scrollTo({ top: 0 });
}

export function Link({ to, onClick, children, ...rest }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    navigate(to);
  }
  return <a href={withBase(to)} onClick={handleClick} {...rest}>{children}</a>;
}

export function splitLocation(value: string) {
  const index = value.indexOf("?");
  return {
    path: index === -1 ? value : value.slice(0, index),
    query: new URLSearchParams(index === -1 ? "" : value.slice(index)),
  };
}

export function matchPath(pattern: string, path: string): Record<string, string> | null {
  const patternParts = pattern.split("/").filter(Boolean);
  const pathParts = path.split("/").filter(Boolean);
  if (patternParts.length !== pathParts.length) return null;
  const params: Record<string, string> = {};
  for (let index = 0; index < patternParts.length; index += 1) {
    const part = patternParts[index];
    if (part.startsWith(":")) params[part.slice(1)] = decodeURIComponent(pathParts[index]);
    else if (part !== pathParts[index]) return null;
  }
  return params;
}
