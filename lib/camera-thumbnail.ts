import type {Camera} from '@/lib/catalog';

export type ThumbnailCamera = Pick<Camera, 'id' | 'name' | 'snapshot'>;
const snapshotDateFormatter = new Intl.DateTimeFormat('id-ID', {day: 'numeric', month: 'short', year: 'numeric'});
export function cameraAreaThumbnail(camera: ThumbnailCamera) {
  return /alun[\s-]*alun/i.test(camera.name)
    ? {src: '/snapshots/120.webp', label: 'FOTO AREA', alt: 'Foto area Alun-alun Jombang; sudut kamera ini belum memiliki foto arsip'}
    : {src: '/artwork/camera-location.svg', label: 'ILUSTRASI', alt: 'Ilustrasi lokasi kamera; foto arsip belum tersedia'};
}

export function cameraThumbnailCaption(camera: ThumbnailCamera) {
  return camera.snapshot
    ? `Foto arsip · ${snapshotDateFormatter.format(new Date(camera.snapshot.capturedAt))}`
    : /alun[\s-]*alun/i.test(camera.name) ? 'Foto area Alun-alun · bukan sudut kamera ini' : 'Ilustrasi lokasi · foto kamera belum tersedia';
}
