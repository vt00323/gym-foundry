import { useCallback, useSyncExternalStore } from "react";

export type Theme = "dark" | "light";
// Keep this key so existing preferences survive the rebrand.
export const THEME_STORAGE_KEY = "oppsevo-theme";
const THEME_EVENT = "gym-foundry-theme";

export const THEME_INIT_SCRIPT = `(function(){try{var light=localStorage.getItem("${THEME_STORAGE_KEY}")==="light";document.documentElement.classList.toggle("dark",!light);var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=light?"#f2f3f5":"#0f0f0f";}catch(e){}})();`;

function getTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}
function subscribe(notify: () => void) {
  window.addEventListener(THEME_EVENT, notify);
  window.addEventListener("storage", sync);
  function sync(event: StorageEvent) {
    if (event.key !== THEME_STORAGE_KEY) return;
    document.documentElement.classList.toggle("dark", event.newValue !== "light");
    notify();
  }
  return () => {
    window.removeEventListener(THEME_EVENT, notify);
    window.removeEventListener("storage", sync);
  };
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getTheme, () => "dark" as Theme);
  const setTheme = useCallback((next: Theme) => {
    document.documentElement.classList.toggle("dark", next === "dark");
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = next === "dark" ? "#0f0f0f" : "#f2f3f5";
    try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch { /* Storage unavailable. */ }
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);
  const toggle = useCallback(() => setTheme(theme === "dark" ? "light" : "dark"), [theme, setTheme]);
  return { theme, setTheme, toggle };
}
