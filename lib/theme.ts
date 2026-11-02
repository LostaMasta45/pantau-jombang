export type Theme = 'light' | 'dark';
export const THEME_KEY = 'pantau-jombang:theme:v1';
export const THEME_EVENT = 'pantau-jombang:theme-change';

// Fixed, first-party code only. Runs before paint to avoid a light flash.
export const themeInitScript = `(()=>{let t='light';try{const s=localStorage.getItem('${THEME_KEY}');t=s==='light'||s==='dark'?s:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}catch{t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t})()`;

export function preferredTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch { /* Theme still works when browser storage is unavailable. */ }
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  document.querySelectorAll('meta[name="theme-color"]').forEach(meta => {
    meta.setAttribute('content', theme === 'dark' ? '#07120F' : '#F8F5EF');
  });
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function selectTheme(theme: Theme) {
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* Apply in memory. */ }
  applyTheme(theme);
}

export function subscribeTheme(callback: () => void) {
  window.addEventListener(THEME_EVENT, callback);
  return () => window.removeEventListener(THEME_EVENT, callback);
}
