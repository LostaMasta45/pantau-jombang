import assert from 'node:assert/strict';
import {promises as fs} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  computeSaweriaSignature,
  getPublicSaweriaSummary,
  parseSaweriaPayload,
  recordSaweriaDonation,
  sanitizeSupporterName,
  verifySaweriaSignature,
} from '../lib/saweria/store';

test('Saweria HMAC-SHA256 signature verification matches official field order', () => {
  const streamKey = 'test-stream-key-987654321';
  const payload = {
    version: '2022.01',
    id: '00000000-0000-0000-0000-000000000000',
    amount_raw: 69420,
    donator_name: 'Someguy',
    donator_email: 'someguy@example.com',
  };

  const validSig = computeSaweriaSignature(payload, streamKey);
  assert.equal(verifySaweriaSignature(payload, validSig, streamKey), true);
  assert.equal(verifySaweriaSignature(payload, validSig.toUpperCase(), streamKey), true);

  // Tampered amount or name must fail
  assert.equal(
    verifySaweriaSignature({...payload, amount_raw: 70000}, validSig, streamKey),
    false,
  );
  assert.equal(
    verifySaweriaSignature({...payload, donator_name: 'Otherguy'}, validSig, streamKey),
    false,
  );
  // Wrong key or malformed header must fail
  assert.equal(verifySaweriaSignature(payload, validSig, 'wrong-key'), false);
  assert.equal(verifySaweriaSignature(payload, 'not-a-hex-sig', streamKey), false);
  assert.equal(verifySaweriaSignature(payload, null, streamKey), false);
});

test('sanitizeSupporterName strips URLs, control chars, HTML brackets and handles blanks', () => {
  assert.equal(sanitizeSupporterName('  Budi   Santoso \n\t '), 'Budi Santoso');
  assert.equal(sanitizeSupporterName('Cek https://spam.example.com ya'), 'Cek ya');
  assert.equal(sanitizeSupporterName('<script>alert(1)</script>'), 'scriptalert(1)/script');
  assert.equal(sanitizeSupporterName('   '), 'Warga Jombang');
  assert.equal(
    sanitizeSupporterName('Nama Sangat Panjang Sekali Untuk Supporter Jombang Sejahtera').length <= 36,
    true,
  );
});

test('parseSaweriaPayload validates fields and rejects malformed payloads', () => {
  const parsed = parseSaweriaPayload({
    version: '2022.01',
    created_at: '2026-12-01T08:00:00+07:00',
    id: 'tx-101',
    amount_raw: 25000,
    cut: 1250,
    donator_name: 'Rina W.',
    donator_email: 'rina@example.com',
    donator_is_user: true,
    message: 'Semangat jaga CCTV Jombang!',
  });

  assert.ok(parsed);
  assert.equal(parsed.id, 'tx-101');
  assert.equal(parsed.amount_raw, 25000);
  assert.equal(parsed.cut, 1250);

  assert.equal(parseSaweriaPayload(null), null);
  assert.equal(parseSaweriaPayload({version: '2022.01'}), null);
  assert.equal(
    parseSaweriaPayload({
      version: '2022.01',
      created_at: '2026-12-01T08:00:00+07:00',
      id: 'tx-bad',
      amount_raw: -500,
      cut: 0,
      donator_name: 'Bad',
      donator_email: 'bad@example.com',
    }),
    null,
  );
});

test('recordSaweriaDonation deduplicates by id, excludes email from disk/public summary, and sums monthly total', async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'pantau-saweria-test-'));
  const prevDir = process.env.SAWERIA_DATA_DIR;
  const prevGoal = process.env.SAWERIA_MONTHLY_GOAL;
  process.env.SAWERIA_DATA_DIR = tempDir;
  process.env.SAWERIA_MONTHLY_GOAL = '150000';

  try {
    const first = await recordSaweriaDonation({
      version: '2022.01',
      created_at: '2026-12-01T09:15:00+07:00',
      id: 'tx-dup-1',
      amount_raw: 25000,
      cut: 1250,
      donator_name: 'Budi Santoso',
      donator_email: 'secret-budi@example.com',
      message: 'Pesan pribadi jangan diekspos',
    });
    assert.equal(first.duplicate, false);

    // Duplicate delivery with same transaction id
    const dup = await recordSaweriaDonation({
      version: '2022.01',
      created_at: '2026-12-01T09:15:00+07:00',
      id: 'tx-dup-1',
      amount_raw: 25000,
      cut: 1250,
      donator_name: 'Budi Santoso',
      donator_email: 'secret-budi@example.com',
    });
    assert.equal(dup.duplicate, true);

    // Older month donation should count in totalCount, NOT in December monthlyTotal
    await recordSaweriaDonation({
      version: '2022.01',
      created_at: '2026-11-28T10:00:00+07:00',
      id: 'tx-prev-month',
      amount_raw: 40000,
      cut: 2000,
      donator_name: 'Ahmad Fauzi',
      donator_email: 'secret-ahmad@example.com',
    });

    // Verify stored file never contains email or message
    const rawDisk = await fs.readFile(path.join(tempDir, 'donations.json'), 'utf8');
    assert.equal(rawDisk.includes('secret-budi@example.com'), false);
    assert.equal(rawDisk.includes('secret-ahmad@example.com'), false);
    assert.equal(rawDisk.includes('Pesan pribadi'), false);

    const summary = await getPublicSaweriaSummary(new Date('2026-12-01T12:00:00+07:00'));
    assert.equal(summary.monthlyGoal, 150000);
    assert.equal(summary.monthlyTotal, 25000);
    assert.equal(summary.monthlyCount, 1);
    assert.equal(summary.totalCount, 2);
    assert.equal(summary.recentSupporters.length, 2);
    assert.equal(summary.recentSupporters[0].name, 'Budi Santoso');
    assert.equal(summary.recentSupporters[1].name, 'Ahmad Fauzi');
  } finally {
    if (prevDir === undefined) delete process.env.SAWERIA_DATA_DIR;
    else process.env.SAWERIA_DATA_DIR = prevDir;
    if (prevGoal === undefined) delete process.env.SAWERIA_MONTHLY_GOAL;
    else process.env.SAWERIA_MONTHLY_GOAL = prevGoal;
    await fs.rm(tempDir, {recursive: true, force: true});
  }
});
