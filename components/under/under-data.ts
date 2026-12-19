'use client';

import {useCallback, useEffect, useState} from 'react';

export type UnderStyleId = 'editorial' | 'control' | 'glass';

export const BLOCKED_SINCE_ISO = '2026-12-15T17:19:27+07:00';
export const BLOCKED_SINCE_MS = Date.parse(BLOCKED_SINCE_ISO);

export const UNDER_FACTS = {
  views: '59.000+',
  visitors: '12.000+',
  cameras: '65',
  cost: 'Rp 0',
  httpCode: '403 Forbidden',
  blockedSinceLabel: '15 Des 2026 · 17:19 WIB',
  upstreamHost: 'cctv.jombangkab.go.id/v2/',
  upstreamUrl: 'https://cctv.jombangkab.go.id/v2/',
  siteUrl: 'https://pantaujombang.web.id',
  shareText:
    'Pantau Jombang (pantaujombang.web.id) sementara belum bisa menayangkan CCTV karena akses server kami masih diblokir (403 Forbidden) oleh Diskominfo Jombang sejak 15 Des 2026, padahal 100% gratis tanpa iklan untuk warga Jombang. Semoga segera dibuka kembali 🙏',
} as const;

export const SAMPLE_CHANNELS = [
  {
    id: 'CH-01',
    name: 'Alun-Alun Jombang',
    area: 'Pusat Kota · Jl. KH. Wahid Hasyim',
    coord: '-7.5558, 112.2331',
    note: 'Titik pantau paling sering dibuka warga',
  },
  {
    id: 'CH-02',
    name: 'Ringin Contong',
    area: 'Simpang Ikonik Kota Jombang',
    coord: '-7.5540, 112.2305',
    note: 'Akses utama kepadatan jam sibuk',
  },
  {
    id: 'CH-03',
    name: 'Perbatasan Mojoagung',
    area: 'Koridor Nasional Surabaya–Jombang',
    coord: '-7.5679, 112.3452',
    note: 'Jalur antar kota & arus mudik',
  },
  {
    id: 'CH-04',
    name: 'Simpang Empat Mojongapit',
    area: 'Akses Lingkar & Jalur Sekolah',
    coord: '-7.5471, 112.2448',
    note: 'Pantauan lalu lintas pagi & sore',
  },
] as const;

export const TRANSPARENCY_TABS = [
  {
    id: 'why',
    label: 'Kenapa Terhenti?',
    badge: 'Terblokir · 403',
    title: 'Jujur, berat rasanya melihat layar CCTV Jombang mendadak gelap',
    body: 'Sejak 15 Desember 2026 pukul 17.19 WIB, akses server kami ke cctv.jombangkab.go.id masih diblokir (403 Forbidden) oleh Diskominfo Jombang. Padahal setiap hari banyak warga—pekerja, orang tua, hingga pengendara—mengandalkan halaman ini sebelum keluar rumah.',
    points: [
      'Aplikasi Pantau Jombang tidak rusak; kami hanya sedang tertahan di pintu akses sumber.',
      'Kami memilih tidak memaksa mencari celah dan tetap menempuh jalur permohonan resmi yang sopan.',
      'Sambil menunggu pintu akses dibuka kembali, pantau Cuaca Jombang tetap kami jaga aktif 24 jam.',
    ],
  },
  {
    id: 'free',
    label: 'Niat Tulus & Gratis',
    badge: 'Rp 0 · Tanpa Iklan',
    title: 'Dibangun mandiri tanpa bayaran, murni untuk membantu warga Jombang',
    body: 'Pantau Jombang tidak pernah memungut biaya sepeser pun dan tidak menaruh iklan mengganggu. Rasanya sayang sekali ketika inisiatif gratis yang sudah dibuka 59.000+ kali oleh 12.000+ warga Jombang ini harus terhenti sementara.',
    points: [
      'Biaya server dan pengembangan ditanggung mandiri agar siapa saja di Jombang bisa akses gratis.',
      'Kredit sumber resmi Diskominfo Kabupaten Jombang selalu kami cantumkan dengan penuh hormat.',
      'Pesan hangat warga yang merasa terbantu adalah alasan kami tetap menjaga layanan ini.',
    ],
  },
  {
    id: 'light',
    label: 'Harapan Kami',
    badge: 'Hemat Server · Menunggu',
    title: 'Sudah kami buat super ringan, semoga segera diizinkan kembali',
    body: 'Kalau memang kekhawatirannya soal beban server, kami sudah merombak sistem dari awal agar super hemat. Kami hanya berharap Diskominfo Kabupaten Jombang berkenan membuka kembali akses untuk warga.',
    points: [
      'Stream Sharing: 100 warga menonton titik yang sama tetap hanya memakai 1 koneksi ke server sumber.',
      'Cache gambar & jeda cek status panjang menjaga beban lalu lintas data seminimal mungkin.',
      'Begitu whitelist dibuka, seluruh 65 titik CCTV akan otomatis menyala kembali untuk warga.',
    ],
  },
] as const;

export const TIMELINE_STEPS = [
  {
    step: '01',
    time: 'Sebelum 15 Des',
    title: 'Hadir Gratis untuk Warga',
    status: 'done' as const,
    detail: 'Dibuka 59.000+ kali oleh 12.000+ warga Jombang untuk memantau lalu lintas secara gratis dan tanpa iklan.',
  },
  {
    step: '02',
    time: '15 Des · 17:19 WIB',
    title: 'Akses Diblokir (403)',
    status: 'blocked' as const,
    detail: 'Server sumber cctv.jombangkab.go.id mengembalikan 403 Forbidden sehingga seluruh kamera berhenti tayang.',
  },
  {
    step: '03',
    time: '16 Des · Pagi',
    title: 'Optimasi Server Selesai',
    status: 'done' as const,
    detail: 'Sistem stream sharing (1 koneksi/kamera) dan cache aktif demi memastikan beban ke Diskominfo super ringan.',
  },
  {
    step: '04',
    time: 'Saat Ini',
    title: 'Menunggu Whitelist',
    status: 'waiting' as const,
    detail: 'Permohonan pembukaan akses resmi diajukan ke Diskominfo Kabupaten Jombang. Begitu dibuka, CCTV otomatis pulih.',
  },
] as const;

export type DowntimeParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  ready: boolean;
};

export function useDowntimeClock(): DowntimeParts {
  const [parts, setParts] = useState<DowntimeParts>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    ready: false,
  });

  useEffect(() => {
    const compute = () => {
      const diff = Math.max(0, Date.now() - BLOCKED_SINCE_MS);
      const totalSeconds = Math.floor(diff / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      setParts({days, hours, minutes, seconds, ready: true});
    };
    compute();
    const timer = window.setInterval(compute, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return parts;
}

export function pad2(value: number) {
  return String(value).padStart(2, '0');
}

export type ProbeResult = {
  state: 'idle' | 'checking' | 'blocked' | 'recovered' | 'unknown';
  checkedAt: string | null;
  latencyMs: number | null;
  liveCount: number;
  totalCount: number;
  headline: string;
  detail: string;
};

export function useLiveStatusProbe() {
  const [probe, setProbe] = useState<ProbeResult>({
    state: 'idle',
    checkedAt: null,
    latencyMs: null,
    liveCount: 0,
    totalCount: 65,
    headline: 'Akses Sumber Masih Terblokir (HTTP 403)',
    detail: 'Klik tombol cek untuk memverifikasi status terbaru langsung dari server Pantau Jombang.',
  });

  const runCheck = useCallback(async (): Promise<ProbeResult> => {
    setProbe(prev => ({
      ...prev,
      state: 'checking',
      headline: 'Memeriksa status koneksi sumber...',
      detail: 'Menghubungi cache monitoring Pantau Jombang (tanpa membebani server Diskominfo).',
    }));

    const started = performance.now();
    try {
      const response = await fetch('/api/camera-health', {cache: 'no-store'});
      const latencyMs = Math.max(12, Math.round(performance.now() - started));
      const nowLabel = new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(new Date());

      if (!response.ok) {
        const next: ProbeResult = {
          state: 'blocked',
          checkedAt: nowLabel,
          latencyMs,
          liveCount: 0,
          totalCount: 65,
          headline: 'Akses Sumber Masih Diblokir (403 Forbidden)',
          detail: 'Sumber CCTV Diskominfo belum membuka akses untuk server kami. Kami terus memantau secara berkala.',
        };
        setProbe(next);
        return next;
      }

      const data = (await response.json()) as {
        source?: {state?: 'unknown' | 'ready' | 'interrupted'; reason?: string | null};
        cameras?: Record<string, {status?: string}>;
      };
      const entries = Object.values(data.cameras ?? {});
      const liveCount = entries.filter(item => item?.status === 'connected').length;
      const totalCount = entries.length || 65;

      if (data.source?.state === 'ready' && liveCount > 0) {
        const next: ProbeResult = {
          state: 'recovered',
          checkedAt: nowLabel,
          latencyMs,
          liveCount,
          totalCount,
          headline: `Akses Kembali Normal · ${liveCount} Kamera Aktif!`,
          detail: 'Kabar baik! Sumber Diskominfo sudah kembali merespon. Anda dapat langsung membuka peta CCTV.',
        };
        setProbe(next);
        return next;
      }

      const next: ProbeResult = {
        state: 'blocked',
        checkedAt: nowLabel,
        latencyMs,
        liveCount: 0,
        totalCount,
        headline: 'Masih Diblokir oleh Diskominfo Jombang (403)',
        detail: `Server Pantau Jombang merespon normal (${latencyMs} ms), namun sumber cctv.jombangkab.go.id masih menolak akses (403 Forbidden).`,
      };
      setProbe(next);
      return next;
    } catch {
      const latencyMs = Math.max(12, Math.round(performance.now() - started));
      const nowLabel = new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(new Date());
      const next: ProbeResult = {
        state: 'unknown',
        checkedAt: nowLabel,
        latencyMs,
        liveCount: 0,
        totalCount: 65,
        headline: 'Status Sumber Belum Terbuka',
        detail: 'Gagal menjangkau ringkasan monitoring sementara, namun akses sumber CCTV masih menunggu pembukaan blokir.',
      };
      setProbe(next);
      return next;
    }
  }, []);

  return {probe, runCheck};
}

export function useCopyShare() {
  const [copied, setCopied] = useState(false);

  const copyShare = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(UNDER_FACTS.shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  }, []);

  return {copied, copyShare};
}
