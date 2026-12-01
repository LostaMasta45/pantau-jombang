import {createHmac, randomUUID, timingSafeEqual} from 'node:crypto';
import {promises as fs} from 'node:fs';
import path from 'node:path';
import {healthDirectory} from '../health/store';

export const SAWERIA_PAGE_URL = 'https://saweria.co/pantaujombang';
export const SAWERIA_TEST_DONATION_ID = '00000000-0000-0000-0000-000000000000';
const DEFAULT_MONTHLY_GOAL = 150_000;
const MAX_STORED_RECORDS = 250;
const MAX_PUBLIC_SUPPORTERS = 6;
const FILE_NAME = 'donations.json';

export type SaweriaWebhookPayload = {
  version: string;
  created_at: string;
  id: string;
  amount_raw: number;
  cut: number;
  donator_name: string;
  donator_email: string;
  donator_is_user?: boolean;
  message?: string;
};

export type StoredDonation = {
  id: string;
  createdAt: string;
  amountRaw: number;
  cut: number;
  name: string;
};

export type PublicSupporter = {
  id: string;
  name: string;
  createdAt: string;
  amountRaw: number;
};

export type PublicSaweriaSummary = {
  configured: boolean;
  pageUrl: string;
  monthlyGoal: number;
  monthlyTotal: number;
  monthlyCount: number;
  totalCount: number;
  lastDonationAt: string | null;
  lastTestAt: string | null;
  recentSupporters: PublicSupporter[];
};

type StoreFile = {
  version: 1;
  updatedAt: string;
  lastTestAt?: string | null;
  donations: StoredDonation[];
};

function saweriaDir() {
  const custom = process.env.SAWERIA_DATA_DIR;
  if (custom) return path.resolve(/*turbopackIgnore: true*/ custom);
  return path.join(/*turbopackIgnore: true*/ healthDirectory, 'saweria');
}

function storePath() {
  return path.join(/*turbopackIgnore: true*/ saweriaDir(), FILE_NAME);
}

export function getSaweriaStreamKey(): string {
  return (process.env.SAWERIA_STREAM_KEY || '').trim();
}

export function getSaweriaMonthlyGoal(): number {
  const raw = Number(process.env.SAWERIA_MONTHLY_GOAL);
  if (Number.isFinite(raw) && raw >= 10_000 && raw <= 100_000_000) {
    return Math.round(raw);
  }
  return DEFAULT_MONTHLY_GOAL;
}

/**
 * Verifies Saweria's official `Saweria-Callback-Signature` header.
 * Order-sensitive HMAC-SHA256 hex of: version + id + amount_raw + donator_name + donator_email
 */
export function computeSaweriaSignature(
  payload: Pick<SaweriaWebhookPayload, 'version' | 'id' | 'amount_raw' | 'donator_name' | 'donator_email'>,
  streamKey: string,
): string {
  const msg = `${payload.version}${payload.id}${payload.amount_raw}${payload.donator_name}${payload.donator_email}`;
  return createHmac('sha256', streamKey).update(msg, 'utf8').digest('hex');
}

export function verifySaweriaSignature(
  payload: Pick<SaweriaWebhookPayload, 'version' | 'id' | 'amount_raw' | 'donator_name' | 'donator_email'>,
  signatureHeader: string | null,
  streamKey: string,
): boolean {
  if (!streamKey || !signatureHeader) return false;
  const received = signatureHeader.trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(received)) return false;
  const expected = computeSaweriaSignature(payload, streamKey).toLowerCase();
  const a = Buffer.from(received, 'hex');
  const b = Buffer.from(expected, 'hex');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Identifies Saweria's synthetic dashboard test webhook ("Munculkan Notifikasi"),
 * which uses the zero UUID and `someguy@example.com`.
 */
export function isSaweriaTestPayload(
  payload: Pick<SaweriaWebhookPayload, 'id' | 'donator_email'>,
): boolean {
  const id = payload.id.trim().toLowerCase();
  if (id === SAWERIA_TEST_DONATION_ID) return true;
  if (payload.donator_email.trim().toLowerCase() === 'someguy@example.com') return true;
  return false;
}

function isStoredTestDonation(item: Pick<StoredDonation, 'id'>): boolean {
  return item.id.trim().toLowerCase() === SAWERIA_TEST_DONATION_ID;
}

export function sanitizeSupporterName(raw: string): string {
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/[<>`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return 'Warga Jombang';
  return cleaned.length > 36 ? `${cleaned.slice(0, 35).trimEnd()}…` : cleaned;
}

export function parseSaweriaPayload(input: unknown): SaweriaWebhookPayload | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const data = input as Record<string, unknown>;

  if (typeof data.version !== 'string' || !data.version.trim() || data.version.length > 32) return null;
  if (typeof data.id !== 'string' || !data.id.trim() || data.id.length > 128) return null;
  if (typeof data.created_at !== 'string' || !data.created_at.trim() || data.created_at.length > 64) return null;
  if (typeof data.donator_name !== 'string' || data.donator_name.length > 200) return null;
  if (typeof data.donator_email !== 'string' || data.donator_email.length > 320) return null;

  const amountRaw = Number(data.amount_raw);
  const cut = data.cut === undefined ? 0 : Number(data.cut);
  if (!Number.isFinite(amountRaw) || amountRaw < 0 || amountRaw > 1_000_000_000) return null;
  if (!Number.isFinite(cut) || cut < 0 || cut > amountRaw) return null;

  return {
    version: data.version,
    created_at: data.created_at,
    id: data.id,
    amount_raw: Math.round(amountRaw),
    cut: Math.round(cut),
    donator_name: data.donator_name,
    donator_email: data.donator_email,
    donator_is_user: typeof data.donator_is_user === 'boolean' ? data.donator_is_user : undefined,
    message: typeof data.message === 'string' ? data.message : undefined,
  };
}

async function readStore(): Promise<StoreFile> {
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ storePath(), 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreFile>;
    if (parsed && Array.isArray(parsed.donations)) {
      return {
        version: 1,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date(0).toISOString(),
        lastTestAt: typeof parsed.lastTestAt === 'string' ? parsed.lastTestAt : null,
        donations: parsed.donations,
      };
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      // Corrupt or unreadable file falls back safely without crashing public API.
    }
  }
  return {version: 1, updatedAt: new Date(0).toISOString(), lastTestAt: null, donations: []};
}

async function writeStore(data: StoreFile): Promise<void> {
  const dir = saweriaDir();
  await fs.mkdir(/*turbopackIgnore: true*/ dir, {recursive: true});
  const target = storePath();
  const temp = `${target}.${process.pid}.${randomUUID()}.tmp`;
  try {
    await fs.writeFile(/*turbopackIgnore: true*/ temp, JSON.stringify(data), {flag: 'wx'});
    await fs.rename(/*turbopackIgnore: true*/ temp, /*turbopackIgnore: true*/ target);
  } finally {
    await fs.unlink(/*turbopackIgnore: true*/ temp).catch(() => {});
  }
}

export async function recordSaweriaTestPing(now = new Date()): Promise<{testedAt: string}> {
  const store = await readStore();
  const testedAt = now.toISOString();
  const realDonations = store.donations.filter(item => !isStoredTestDonation(item));

  await writeStore({
    version: 1,
    updatedAt: testedAt,
    lastTestAt: testedAt,
    donations: realDonations,
  });

  return {testedAt};
}

export async function recordSaweriaDonation(
  payload: SaweriaWebhookPayload,
): Promise<{duplicate: boolean; donation: StoredDonation}> {
  const store = await readStore();
  const cleanDonations = store.donations.filter(item => !isStoredTestDonation(item));
  const existing = cleanDonations.find(item => item.id === payload.id);
  if (existing) {
    return {duplicate: true, donation: existing};
  }

  const parsedDate = Date.parse(payload.created_at);
  const createdAt = Number.isFinite(parsedDate)
    ? new Date(parsedDate).toISOString()
    : new Date().toISOString();

  // Privacy: donator_email and raw free-text messages are intentionally NOT persisted for public display.
  const donation: StoredDonation = {
    id: payload.id.trim(),
    createdAt,
    amountRaw: Math.max(0, Math.round(payload.amount_raw)),
    cut: Math.max(0, Math.round(payload.cut)),
    name: sanitizeSupporterName(payload.donator_name),
  };

  const nextDonations = [donation, ...cleanDonations]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, MAX_STORED_RECORDS);

  await writeStore({
    version: 1,
    updatedAt: new Date().toISOString(),
    lastTestAt: store.lastTestAt ?? null,
    donations: nextDonations,
  });

  return {duplicate: false, donation};
}

function jakartaMonthKey(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(date);
  const year = parts.find(p => p.type === 'year')?.value || '2026';
  const month = parts.find(p => p.type === 'month')?.value || '01';
  return `${year}-${month}`;
}

export async function getPublicSaweriaSummary(now = new Date()): Promise<PublicSaweriaSummary> {
  const store = await readStore();
  const realDonations = store.donations.filter(item => !isStoredTestDonation(item));
  const currentMonth = jakartaMonthKey(now);

  let monthlyTotal = 0;
  let monthlyCount = 0;

  for (const item of realDonations) {
    const parsed = Date.parse(item.createdAt);
    if (!Number.isFinite(parsed)) continue;
    if (jakartaMonthKey(new Date(parsed)) === currentMonth) {
      monthlyTotal += item.amountRaw;
      monthlyCount += 1;
    }
  }

  const recentSupporters: PublicSupporter[] = realDonations
    .slice(0, MAX_PUBLIC_SUPPORTERS)
    .map(item => ({
      id: item.id,
      name: item.name,
      createdAt: item.createdAt,
      amountRaw: item.amountRaw,
    }));

  return {
    configured: Boolean(getSaweriaStreamKey()),
    pageUrl: SAWERIA_PAGE_URL,
    monthlyGoal: getSaweriaMonthlyGoal(),
    monthlyTotal,
    monthlyCount,
    totalCount: realDonations.length,
    lastDonationAt: realDonations[0]?.createdAt ?? null,
    lastTestAt: store.lastTestAt ?? null,
    recentSupporters,
  };
}
