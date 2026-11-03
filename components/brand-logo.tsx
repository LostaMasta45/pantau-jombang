import Image from 'next/image';
import styles from './brand-logo.module.css';

type BrandLogoProps = {
  size?: 'header' | 'compact' | 'sidebar' | 'feature' | 'auth';
  onDark?: boolean;
};

export function BrandLogo({size = 'header', onDark = false}: BrandLogoProps) {
  const sizes = size === 'auth' ? '(max-width: 760px) 180px, 200px' : size === 'feature' ? '180px' : size === 'sidebar' ? '(max-width: 760px) 132px, 156px' : size === 'compact' ? '(max-width: 899px) 84px, 96px' : '(max-width: 760px) 116px, 148px';
  return <span role="img" aria-label="Pantau Jombang — Dari Jombang, untuk Jombang" className={`${styles.logo} ${styles[size]}${onDark ? ` ${styles.onDark}` : ''}`}>
    <Image src="/logo/pantau-jombang-color.webp" alt="" aria-hidden="true" width={720} height={403} loading={size === 'feature' ? 'lazy' : 'eager'} sizes={sizes} className={`${styles.image} ${styles.color}`}/>
    <Image src="/logo/pantau-jombang-white.webp" alt="" aria-hidden="true" width={720} height={403} loading={size === 'feature' ? 'lazy' : 'eager'} sizes={sizes} className={`${styles.image} ${styles.white}`}/>
  </span>;
}
