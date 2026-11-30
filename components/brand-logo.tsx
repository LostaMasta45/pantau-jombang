import Image from 'next/image';
import styles from './brand-logo.module.css';

type BrandLogoProps = {
  size?: 'header' | 'compact' | 'sidebar' | 'feature' | 'auth';
  onDark?: boolean;
  noTagline?: boolean;
};

export function BrandLogo({size = 'header', onDark = false, noTagline = false}: BrandLogoProps) {
  const sizes = size === 'auth' ? '(max-width: 760px) 180px, 200px' : size === 'feature' ? (noTagline ? '(max-width: 760px) 160px, 180px' : '180px') : size === 'sidebar' ? '(max-width: 760px) 132px, 156px' : size === 'compact' ? '(max-width: 899px) 76px, 96px' : noTagline ? '(max-width: 760px) 92px, 128px' : '(max-width: 760px) 96px, 124px';
  const asset = noTagline ? 'pantau-jombang-no-tagline' : 'pantau-jombang';
  const dimensions = noTagline ? {width: 792, height: 384} : {width: 720, height: 403};
  return <span role="img" aria-label={noTagline ? 'Pantau Jombang' : 'Pantau Jombang — Dari Jombang, untuk Jombang'} className={`${styles.logo} ${styles[size]}${noTagline ? ` ${styles.noTagline}` : ''}${onDark ? ` ${styles.onDark}` : ''}`}>
    <Image src={`/logo/${asset}-color.webp`} alt="" aria-hidden="true" {...dimensions} loading={size === 'feature' ? 'lazy' : 'eager'} fetchPriority={size === 'feature' ? undefined : 'high'} sizes={sizes} className={`${styles.image} ${styles.color}`}/>
    <Image src={`/logo/${asset}-white.webp`} alt="" aria-hidden="true" {...dimensions} loading={size === 'feature' ? 'lazy' : 'eager'} fetchPriority={size === 'feature' ? undefined : 'high'} sizes={sizes} className={`${styles.image} ${styles.white}`}/>
  </span>;
}
