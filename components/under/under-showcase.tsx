'use client';

import {LazyMotion, domMax} from 'motion/react';
import {useExplorerMobileNav} from '@/components/mobile-nav';
import {StyleEditorial} from './style-editorial';
import {StyleControlRoom} from './style-control-room';
import {StyleKineticGlass} from './style-kinetic-glass';
import type {UnderStyleId} from './under-data';

const NOOP = () => {};

export function UnderShowcase({initialStyle = 'editorial'}: {initialStyle?: UnderStyleId}) {
  // Hide global explorer mobile dock cleanly while /pantau is showing the Under page.
  useExplorerMobileNav({active: 'map', onChange: NOOP, hidden: true, loading: false});

  return (
    <LazyMotion features={domMax} strict>
      <div className={`under-root is-style-${initialStyle}`} data-switcher-hidden="true">
        <main className="under-stage">
          {initialStyle === 'editorial' && <StyleEditorial />}
          {initialStyle === 'control' && <StyleControlRoom />}
          {initialStyle === 'glass' && <StyleKineticGlass />}
        </main>
      </div>
    </LazyMotion>
  );
}
