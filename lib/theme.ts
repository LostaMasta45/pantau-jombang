export type Theme = 'light' | 'dark';
export const THEME_EVENT = 'pantau-jombang:theme-change';

// Every new document starts light before paint, regardless of device or saved settings.
export const themeInitScript = `(()=>{document.documentElement.dataset.theme='light';document.documentElement.style.colorScheme='light'})()`;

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
  // Manual selection lasts through client navigation; a reload starts light again.
  applyTheme(theme);
}

export function subscribeTheme(callback: () => void) {
  window.addEventListener(THEME_EVENT, callback);
  return () => window.removeEventListener(THEME_EVENT, callback);
}
