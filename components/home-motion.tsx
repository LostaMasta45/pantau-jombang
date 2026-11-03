'use client';

import {useEffect, useRef, type ReactNode} from 'react';

// Progressive enhancement: content remains visible without JavaScript.
export function HomeMotion({children}: {children: ReactNode}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const animations = new Set<Animation>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (preference.matches) continue;
        const target = entry.target as HTMLElement;
        const animation = target.animate([
          {opacity: 0, transform: 'translate3d(0, 20px, 0)'},
          {opacity: 1, transform: 'translate3d(0, 0, 0)'},
        ], {duration: 600, delay: Number(target.dataset.reveal ?? 0), easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'backwards'});
        animations.add(animation);
        void animation.finished.then(() => animations.delete(animation), () => animations.delete(animation));
      }
    }, {threshold: 0.08});
    element.querySelectorAll('[data-reveal]').forEach(target => observer.observe(target));
    const reduce = () => {if (preference.matches) animations.forEach(animation => animation.cancel());};
    preference.addEventListener('change', reduce);
    return () => {observer.disconnect(); preference.removeEventListener('change', reduce); animations.forEach(animation => animation.cancel());};
  }, []);
  return <div ref={root} className="home-page city-home">{children}</div>;
}
