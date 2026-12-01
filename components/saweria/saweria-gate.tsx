'use client';

import {usePathname} from 'next/navigation';
import {SaweriaSupport} from './saweria-support';

const EXCLUDED_PREFIXES = ['/admin', '/auth', '/loading'];

export function SaweriaSupportGate() {
  const pathname = usePathname() || '/';
  if (EXCLUDED_PREFIXES.some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return null;
  }
  return <SaweriaSupport />;
}
