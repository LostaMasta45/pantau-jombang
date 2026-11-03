'use client';
import type {CameraPhase} from './types';

let currentCamera: {cameraId: number; status: CameraPhase} | undefined;
export function observedCamera() {return currentCamera;}
export function recordCamera(cameraId: number, status: CameraPhase) {
  currentCamera = {cameraId, status};
  window.dispatchEvent(new CustomEvent('pantau:camera', {detail: {cameraId, status}}));
}
export function closeCamera(cameraId: number) {
  if (currentCamera?.cameraId !== cameraId) return;
  currentCamera = undefined;
  window.dispatchEvent(new CustomEvent('pantau:camera', {detail: {cameraId, status: 'paused', closed: true}}));
}
