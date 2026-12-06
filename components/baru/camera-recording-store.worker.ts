// The worker's synchronous file handle commits chunks without building a large Blob in RAM.
interface RecordingFile {
  createSyncAccessHandle(): Promise<{
    write(data: Uint8Array, options: {at: number}): number;
    flush(): void;
    truncate(size: number): void;
    close(): void;
  }>;
  getFile(): Promise<File>;
}

export type StorageRequest =
  | {type: 'open'; name: string}
  | {type: 'append'; chunk: Blob}
  | {type: 'finish'};

export type StorageResponse = {ok: true; file?: File} | {ok: false; reason: string};

let file: RecordingFile | undefined;
let writer: Awaited<ReturnType<RecordingFile['createSyncAccessHandle']>> | undefined;
let offset = 0;

async function handle(message: StorageRequest): Promise<StorageResponse> {
  if (message.type === 'open') {
    const root = await navigator.storage.getDirectory();
    const directory = await root.getDirectoryHandle('pantau-recordings', {create: true});
    file = await directory.getFileHandle(message.name, {create: true}) as unknown as RecordingFile;
    writer = await file.createSyncAccessHandle();
    return {ok: true};
  }
  if (!writer || !file) throw new Error('Storage not open');
  if (message.type === 'finish') {
    writer.close();
    writer = undefined;
    return {ok: true, file: await file.getFile()};
  }

  try {
    const bytes = new Uint8Array(await message.chunk.arrayBuffer());
    if (writer.write(bytes, {at: offset}) !== bytes.length) throw new Error('Incomplete write');
    writer.flush();
    offset += bytes.length;
    return {ok: true};
  } catch {
    // Exclude a partially written chunk so previous complete chunks remain available.
    writer.truncate(offset);
    return {ok: false, reason: 'write'};
  }
}

self.addEventListener('message', (event: MessageEvent<StorageRequest>) => {
  void handle(event.data).then(
    response => self.postMessage(response),
    () => self.postMessage({ok: false, reason: event.data.type}),
  );
});
