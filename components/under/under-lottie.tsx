'use client';

import {RinginConstructionMotion} from './ringin-construction-motion';

export function UnderLottie({
  className,
  size = 'desktop',
}: {
  className?: string;
  size?: 'desktop' | 'mobile';
}) {
  return <RinginConstructionMotion className={className} size={size} />;
}
