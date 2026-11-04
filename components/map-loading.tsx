'use client';

import {CameraLoader} from '@/components/camera-loader';
import './map-loading.css';

export function MapLoading() {
  return <div className="map-watch-loading"><CameraLoader name="Jombang" context="map" /></div>;
}
