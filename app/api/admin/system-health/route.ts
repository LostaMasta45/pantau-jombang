import {requireAdmin} from '@/lib/admin/auth';
import {errorResponse, noStore} from '@/lib/analytics/server';
import {publicSnapshot, readSnapshot, readJson, storageSize, type RecheckRequest} from '@/lib/health/store';
export const runtime = 'nodejs';
let cpuSample = {at: performance.now(), usage: process.cpuUsage()};
export async function GET() {
  try {
    await requireAdmin(true);
    const snapshot = await readSnapshot();
    const requests = await readJson<Record<number, RecheckRequest>>('requests.json', {});
    const usage = process.cpuUsage(cpuSample.usage), elapsed = performance.now() - cpuSample.at;
    const cpuPercent = Math.round((usage.user + usage.system) / Math.max(1, elapsed * 1000) * 1000) / 10;
    cpuSample = {at: performance.now(), usage: process.cpuUsage()};
    return Response.json({environment: 'Lingkungan lokal', checkedAt: Date.now(), workerState: publicSnapshot(snapshot).workerState, worker: snapshot.worker, source: snapshot.source,
      sourceHistory: snapshot.sourceHistory || [],
      application: {uptimeSeconds: Math.floor(process.uptime()), memoryBytes: process.memoryUsage().rss, cpuPercent},
      storageBytes: await storageSize(), requested: Object.values(requests).filter(r => r.pending).length,
    }, {headers: noStore});
  } catch (error) {return errorResponse(error);}
}
