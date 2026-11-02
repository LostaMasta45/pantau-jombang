'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { applyTheme, currentTheme, preferredTheme, THEME_KEY } from '@/lib/theme';

export function ThemeController() {
  const pathname = usePathname();
  useEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)');
    const onSystem = () => {
      try { const saved = localStorage.getItem(THEME_KEY); if (saved === 'light' || saved === 'dark') return; } catch { /* Follow system. */ }
      applyTheme(system.matches ? 'dark' : 'light');
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_KEY || event.key === null) applyTheme(preferredTheme());
    };
    applyTheme(preferredTheme());
    system.addEventListener('change', onSystem);
    window.addEventListener('storage', onStorage);
    return () => {
      system.removeEventListener('change', onSystem);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  useEffect(() => { applyTheme(currentTheme()); }, [pathname]);
  return null;
}
