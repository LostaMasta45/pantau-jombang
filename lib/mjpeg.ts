const maximumFrameSize = 8_000_000;
const maximumHeaderSize = 16_384;
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const newline = encoder.encode('\n');

function find(bytes: Uint8Array, pattern: Uint8Array, from = 0) {
  for (let i = from; i <= bytes.length - pattern.length; i++) {
    if (bytes[i] === pattern[0] && pattern.every((byte, offset) => bytes[i + offset] === byte)) return i;
  }
  return -1;
}

/** Read complete JPEG parts even when fetch splits headers and frames across chunks. */
export async function readMjpeg(response: Response, onFrame: (jpeg: Blob) => void) {
  for await (const bytes of mjpegFrames(response)) onFrame(new Blob([bytes], {type: 'image/jpeg'}));
}

export async function* mjpegFrames(response: Response) {
  const contentType = response.headers.get('Content-Type') ?? '';
  const match = /boundary\s*=\s*(?:"([^"]+)"|([^;\s]+))/i.exec(contentType);
  const boundary = match?.[1] ?? match?.[2];
  if (!response.ok || !response.body || !/^multipart\/x-mixed-replace\b/i.test(contentType) || !boundary || boundary.length > 200) {
    await response.body?.cancel();
    throw new Error('Tayangan JPEG belum tersedia.');
  }

  const reader = response.body.getReader();
  const limit = maximumFrameSize + maximumHeaderSize;
  let buffer = new Uint8Array(128 * 1024);
  let end = 0;
  let cursor = 0;
  let headerStart = 0;
  let length: number | null = null;
  let boundaryLine = '';
  let delimiter: Uint8Array | undefined;
  let state: 'boundary' | 'headers' | 'frame' = 'boundary';
  let searchFrom = 0;
  let closed = false;

  function* parse() {
    while (cursor < end) {
      const bytes = buffer.subarray(0, end);
      if (state !== 'frame') {
        const next = find(bytes, newline, cursor);
        if (next < 0) {
          if (end - cursor > maximumHeaderSize) throw new Error('Header JPEG terlalu besar.');
          return;
        }
        const line = decoder.decode(bytes.subarray(cursor, next)).trim();
        cursor = next + 1;
        if (state === 'boundary') {
          if (!line) continue;
          if (!boundaryLine && (line === '--' + boundary || (boundary?.startsWith('--') && line === boundary))) {
            boundaryLine = line;
            delimiter = encoder.encode('\n' + line);
          }
          if (boundaryLine && line === boundaryLine + '--') {closed = true; return;}
          if (line !== boundaryLine) throw new Error('Pemisah tayangan JPEG tidak valid.');
          state = 'headers';
          headerStart = cursor;
          length = null;
        } else {
          if (cursor - headerStart > maximumHeaderSize) throw new Error('Header JPEG terlalu besar.');
          const size = /^content-length\s*:\s*(\d+)$/i.exec(line);
          if (size) {
            length = Number(size[1]);
            if (length > maximumFrameSize || length < 4) throw new Error('Ukuran JPEG tidak valid.');
          }
          if (!line) {
            state = 'frame';
            searchFrom = cursor;
          }
        }
        continue;
      }

      let frameEnd: number;
      let nextPart: number;
      if (length !== null) {
        frameEnd = cursor + length;
        if (frameEnd > end) return;
        nextPart = frameEnd;
      } else {
        const marker = delimiter!;
        const next = find(bytes, marker, searchFrom);
        if (next < 0) {
          if (end - cursor > maximumFrameSize + marker.length) throw new Error('Frame JPEG terlalu besar.');
          searchFrom = Math.max(cursor, end - marker.length + 1);
          return;
        }
        frameEnd = next - Number(bytes[next - 1] === 13);
        nextPart = next + 1;
      }

      if (frameEnd - cursor >= 4 && bytes[cursor] === 255 && bytes[cursor + 1] === 216
        && bytes[frameEnd - 2] === 255 && bytes[frameEnd - 1] === 217) {
        yield bytes.slice(cursor, frameEnd);
      }
      cursor = nextPart;
      state = 'boundary';
    }
  }

  try {
    while (!closed) {
      const {done, value} = await reader.read();
      if (done) break;
      for (let offset = 0; offset < value.length;) {
        if (end === buffer.length && end < limit) {
          const larger = new Uint8Array(Math.min(limit, buffer.length * 2));
          larger.set(buffer);
          buffer = larger;
        }
        const count = Math.min(value.length - offset, buffer.length - end);
        if (count === 0) throw new Error('Frame JPEG terlalu besar.');
        buffer.set(value.subarray(offset, offset + count), end);
        end += count;
        offset += count;
        yield* parse();
        if (closed) break;
        if (cursor > 0) {
          buffer.copyWithin(0, cursor, end);
          end -= cursor;
          headerStart -= cursor;
          searchFrom -= cursor;
          cursor = 0;
        }
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
