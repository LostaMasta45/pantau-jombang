'use client';

import {usePathname} from 'next/navigation';
import {SaweriaSupport} from './saweria-support';

const EXCLUDED_PREFIXES = ['/admin', '/auth', '/loading', '/under'];

export function SaweriaSupportGate() {
  const pathname = usePathname() || '/';
  if (EXCLUDED_PREFIXES.some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return null;
  }
  const pageContext =
    pathname === '/cuaca' || pathname.startsWith('/cuaca/')
      ? 'weather'
      : pathname === '/p2' || pathname.startsWith('/p2/')
        ? 'p2'
        : 'default';
  return <SaweriaSupport pageContext={pageContext} />;
}
