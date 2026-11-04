'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { applyTheme, currentTheme } from '@/lib/theme';

export function ThemeController() {
  const pathname = usePathname();
  useEffect(() => { applyTheme(currentTheme()); }, [pathname]);
  return null;
}
