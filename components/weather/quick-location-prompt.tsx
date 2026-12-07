'use client';

import {Dialog} from 'radix-ui';
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  LoaderCircle,
  LocateFixed,
  MapPin,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {useCurrentLocation} from './use-current-location';
import './quick-location-prompt.css';

type Props = {
  open: boolean;
  location: ReturnType<typeof useCurrentLocation>;
  inRegion: boolean;
  resolvedArea: string;
  onActivateLocation: () => void;
  onChooseManual: () => void;
  onDismiss: () => void;
};

export function QuickLocationPrompt({
  open,
  location,
  inRegion,
  resolvedArea,
  onActivateLocation,
  onChooseManual,
  onDismiss,
}: Props) {
  const {enabled, fix, error, denied, fresh, state} = location;
  const locating = state === 'locating';
  const outsideJombang = enabled && fresh && !!fix && !inRegion;
  const successInside = enabled && fresh && !!fix && inRegion;

  return (
    <Dialog.Root
      open={open}
      onOpenChange={next => {
        if (!next) onDismiss();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="tc-prompt-backdrop" />
        <div className="tc-prompt-viewport">
          <Dialog.Content className="tc-prompt-card" aria-describedby="tc-prompt-desc">
            <Dialog.Close className="tc-prompt-close" aria-label="Tutup ajakan cek lokasi">
              <X size={18} aria-hidden="true" />
            </Dialog.Close>

            <div className="tc-prompt-visual" data-state={outsideJombang ? 'warn' : denied ? 'denied' : locating ? 'locating' : successInside ? 'ready' : 'idle'} aria-hidden="true">
              <span className="tc-prompt-ring" />
              <span className="tc-prompt-ring tc-prompt-ring-two" />
              <span className="tc-prompt-icon">
                {locating ? (
                  <LoaderCircle size={26} className="tc-spin" />
                ) : successInside ? (
                  <CheckCircle2 size={26} />
                ) : denied || outsideJombang ? (
                  <AlertCircle size={26} />
                ) : (
                  <LocateFixed size={26} />
                )}
              </span>
            </div>

            <span className="tc-prompt-eyebrow">CEK CUACA INSTAN</span>

            <Dialog.Title className="tc-prompt-title">
              {locating
                ? 'Mencari lokasimu yang akurat…'
                : successInside
                  ? `Lokasi aktif · ${resolvedArea}`
                  : outsideJombang
                    ? 'Kamu sedang di luar Jombang'
                    : denied
                      ? 'Izin lokasi belum aktif'
                      : 'Cek hujan & cuaca tepat di lokasimu?'}
            </Dialog.Title>

            <Dialog.Description id="tc-prompt-desc" className="tc-prompt-desc">
              {locating
                ? 'Ketuk "Izinkan" bila muncul permintaan lokasi di browser, lalu tunggu sebentar agar GPS mengunci titik akuratmu.'
                : successInside
                  ? 'Peta hujan satelit BMKG, prakiraan cuaca, dan peringatan dini sudah menyesuaikan dengan lokasimu.'
                  : outsideJombang
                    ? 'Pantau Jombang khusus menampilkan cuaca Kabupaten Jombang. Kamu tetap bisa pantau Pusat Jombang atau pilih kecamatan tertentu.'
                    : denied
                      ? 'Izin lokasi sempat ditolak di browser. Aktifkan lewat ikon gembok/pengaturan situs, atau pilih kecamatan secara manual.'
                      : 'Cukup satu ketukan — tak perlu repot ketik nama desa atau kecamatan. Peta hujan satelit BMKG dan peringatan dini langsung fokus ke tempatmu.'}
            </Dialog.Description>

            {error && !denied && !outsideJombang && (
              <p className="tc-prompt-alert" role="status" aria-live="polite">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{error}</span>
              </p>
            )}

            <div className="tc-prompt-actions">
              {!outsideJombang && !successInside && (
                <button
                  type="button"
                  className="tc-prompt-primary"
                  onClick={onActivateLocation}
                  disabled={locating}
                >
                  {locating ? (
                    <>
                      <LoaderCircle size={19} className="tc-spin" aria-hidden="true" />
                      <span>Menghubungkan GPS akurat…</span>
                    </>
                  ) : (
                    <>
                      <LocateFixed size={19} aria-hidden="true" />
                      <span>{denied ? 'Coba Izinkan Lokasi Lagi' : 'Cek Lokasiku Sekarang'}</span>
                    </>
                  )}
                </button>
              )}

              {successInside && (
                <button type="button" className="tc-prompt-primary" onClick={onDismiss}>
                  <CheckCircle2 size={19} aria-hidden="true" />
                  <span>Lihat Cuaca di Lokasiku</span>
                </button>
              )}

              {outsideJombang && (
                <button type="button" className="tc-prompt-primary" onClick={onDismiss}>
                  <Compass size={18} aria-hidden="true" />
                  <span>Lihat Cuaca Pusat Jombang</span>
                </button>
              )}

              <div className="tc-prompt-secondary-row">
                <button type="button" className="tc-prompt-secondary" onClick={onChooseManual}>
                  <Search size={16} aria-hidden="true" />
                  <span>Pilih Kecamatan / Desa</span>
                </button>
                <button type="button" className="tc-prompt-ghost" onClick={onDismiss}>
                  <MapPin size={15} aria-hidden="true" />
                  <span>{successInside ? 'Tutup' : 'Nanti saja'}</span>
                </button>
              </div>
            </div>

            <p className="tc-prompt-privacy">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>Lokasi hanya dipakai di perangkatmu untuk menampilkan cuaca &amp; peringatan sekitar.</span>
            </p>
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
