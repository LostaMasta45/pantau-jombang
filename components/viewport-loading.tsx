'use client';

import {useSyncExternalStore, type ReactNode} from 'react';
import {createPortal} from 'react-dom';

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

/** Escape map panes, transformed panels and their stacking contexts. */
export function ViewportLoading({children}: {children: ReactNode}) {
  const mounted = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  return mounted ? createPortal(children, document.body) : children;
}
