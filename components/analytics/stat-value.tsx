'use client';

import {AnimatePresence, motion} from 'motion/react';
import {formatCount} from '@/lib/analytics/presentation';

// Crossfade between actual snapshots. Never count through invented intermediate values.
export function StatValue({value}: {value?: number}) {
  const text = formatCount(value);
  return <span style={{display: 'inline-grid', fontVariantNumeric: 'tabular-nums'}}>
    <span className="sr-only">{text}</span>
    <AnimatePresence initial={false}>
      <motion.span aria-hidden="true" key={text} initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}} transition={{duration: .18}} style={{gridArea: '1 / 1'}}>{text}</motion.span>
    </AnimatePresence>
  </span>;
}
