import type { ReactNode } from 'react';
import { preload } from 'react-dom';
import { HomeLandmarkModel } from './home-landmark-model';

export function HomeLandmark({ children }: { children: ReactNode }) {
  preload('/models/menara-ringin-contong-ready.glb', {as: 'fetch', crossOrigin: 'anonymous', fetchPriority: 'high'});
  return <section className="home-landmark" aria-labelledby="hero-title">
    <div className="landmark-hero-layout">
      <div className="landmark-copy">{children}</div>
      <div className="landmark-visual">
        <HomeLandmarkModel caption={<span className="landmark-caption">Ringin Contong</span>}>
          <div className="landmark-ornaments" aria-hidden="true">
            <span className="landmark-halo" />
            <div className="landmark-orbit-plane landmark-orbit-plane-one"><div className="landmark-ring-spin"><span className="landmark-satellite landmark-satellite-green" /><span className="landmark-satellite landmark-satellite-red" /></div></div>
            <span className="landmark-spark landmark-spark-two">✳</span>
            <span className="landmark-footprint" />
          </div>
        </HomeLandmarkModel>

      </div>
    </div>

  </section>;
}
