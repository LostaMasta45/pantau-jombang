import {NextRequest, NextResponse} from 'next/server';
import {
  getSaweriaStreamKey,
  isSaweriaTestPayload,
  parseSaweriaPayload,
  recordSaweriaDonation,
  recordSaweriaTestPing,
  verifySaweriaSignature,
} from '@/lib/saweria/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 16_384;

export async function POST(request: NextRequest) {
  const streamKey = getSaweriaStreamKey();
  if (!streamKey) {
    return NextResponse.json(
      {ok: false, error: 'Saweria webhook belum dikonfigurasi di server.'},
      {status: 503, headers: {'Cache-Control': 'no-store'}},
    );
  }

  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ok: false, error: 'Payload terlalu besar.'}, {status: 413});
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json({ok: false, error: 'Gagal membaca body request.'}, {status: 400});
  }

  if (!rawText || Buffer.byteLength(rawText, 'utf8') > MAX_BODY_BYTES) {
    return NextResponse.json({ok: false, error: 'Ukuran payload tidak valid.'}, {status: 400});
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ok: false, error: 'Body harus berupa JSON valid.'}, {status: 400});
  }

  const payload = parseSaweriaPayload(parsedJson);
  if (!payload) {
    return NextResponse.json({ok: false, error: 'Struktur payload Saweria tidak valid.'}, {status: 400});
  }

  const signature = request.headers.get('saweria-callback-signature');
  if (!verifySaweriaSignature(payload, signature, streamKey)) {
    return NextResponse.json({ok: false, error: 'Signature tidak valid.'}, {status: 401});
  }

  if (isSaweriaTestPayload(payload)) {
    const ping = await recordSaweriaTestPing();
    return NextResponse.json(
      {ok: true, test: true, id: payload.id, testedAt: ping.testedAt},
      {status: 200, headers: {'Cache-Control': 'no-store'}},
    );
  }

  const result = await recordSaweriaDonation(payload);
  return NextResponse.json(
    {ok: true, duplicate: result.duplicate, id: result.donation.id},
    {status: 200, headers: {'Cache-Control': 'no-store'}},
  );
}
