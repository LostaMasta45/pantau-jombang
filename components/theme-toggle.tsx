'use client';

import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { currentTheme, selectTheme, subscribeTheme } from '@/lib/theme';

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, currentTheme, () => 'light');
  const label = theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap';
  return <Button type="button" variant="ghost" size="icon" className="theme-toggle" title={label} aria-label={label} aria-pressed={theme === 'dark'} onClick={() => selectTheme(theme === 'dark' ? 'light' : 'dark')}>
    <Sun size={19} className="theme-sun" aria-hidden="true" />
    <Moon size={19} className="theme-moon" aria-hidden="true" />
  </Button>;
}
