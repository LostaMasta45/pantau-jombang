'use client';

import {useEffect, useRef, type ReactNode} from 'react';

/** Keep the story server-rendered; enhance its first appearance only. */
export function HomeManifestoCard({children}: {children: ReactNode}) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const card = cardRef.current;
    if (!card || !('IntersectionObserver' in window)) return;

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const animations: Animation[] = [];
    const parts = Array.from(card.querySelectorAll<HTMLElement>('[data-manifesto-reveal]'));
    const easing = getComputedStyle(card).getPropertyValue('--ease-out').trim() || 'cubic-bezier(0.23, 1, 0.32, 1)';
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const part = entry.target as HTMLElement;
        observer.unobserve(part);
        if (preference.matches) return;
        animations.push(part.animate([
          {opacity: 0, transform: 'translateY(14px)'},
          {opacity: 1, transform: 'translateY(0)'},
        ], {duration: 600, delay: parts.indexOf(part) * 60, easing, fill: 'backwards'}));
      });
    }, {threshold: 0, rootMargin: '0px 0px -24px 0px'});

    const stopMotion = () => {
      if (preference.matches) animations.forEach(animation => animation.cancel());
    };
    parts.forEach(part => observer.observe(part));
    preference.addEventListener('change', stopMotion);
    return () => {
      observer.disconnect();
      animations.forEach(animation => animation.cancel());
      preference.removeEventListener('change', stopMotion);
    };
  }, []);

  return <div className="manifesto-card" ref={cardRef}>{children}</div>;
}
