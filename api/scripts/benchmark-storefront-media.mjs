import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';

// Run only against a published staging fixture. Both inputs stay in process memory.
const workerAddress = process.env.DREZIVO_MEDIA_BENCHMARK_URL;
const grantSecret = process.env.MEDIA_READ_GRANT_SECRET;
const runs = 12;
const warmups = 2;
const limit = 10 * 1024 * 1024;

function fail(message) { throw new Error(message); }
function checkedWorkerAddress(value) {
  if (!value) fail('DREZIVO_MEDIA_BENCHMARK_URL is required.');
  const url = new URL(value);
  if (url.protocol !== 'https:' || !['api-preview.drezivo.shop', 'api-staging.drezivo.shop'].includes(url.hostname.toLowerCase()) || url.username || url.password || url.hash || url.port) fail('A staging HTTPS Worker URL is required.');
  const match = /^\/api\/media\/public\/stores\/([a-z0-9-]{1,80})\/files\/([0-9a-f-]{36})$/i.exec(url.pathname);
  if (!match || [...url.searchParams.keys()].some((key) => key !== 'w') || url.searchParams.getAll('w').length > 1 || !['320', '960', '1600'].includes(url.searchParams.get('w') ?? '960')) fail('The staging Worker media URL is invalid.');
  return { url, slug: match[1], fileId: match[2], width: url.searchParams.get('w') ?? '960' };
}
async function bytes(response) {
  if (!response.ok) fail('A media request failed.');
  const type = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(type)) fail('The media response is not an allowed image.');
  const advertised = Number(response.headers.get('content-length'));
  if (!Number.isSafeInteger(advertised) || advertised < 1 || advertised > limit) fail('The media response has an invalid size.');
  const data = Buffer.from(await response.arrayBuffer());
  if (data.byteLength !== advertised) fail('The media response size did not match.');
  return { type, size: data.length, digest: createHash('sha256').update(data).digest('hex') };
}
async function workerRead(url) {
  const start = performance.now();
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15000) });
  const body = await bytes(response);
  return { elapsed: performance.now() - start, body, cache: response.headers.get('x-media-cache') ?? 'unknown' };
}
async function directRead(target) {
  const start = performance.now();
  const grantUrl = new URL('/internal/media/v1/public/stores/' + target.slug + '/files/' + target.fileId + '/grant', target.url.origin);
  grantUrl.searchParams.set('w', target.width);
  const response = await fetch(grantUrl, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000), headers: { Accept: 'application/json', 'X-Drezivo-Media-Grant': grantSecret } });
  if (!response.ok) fail('The staging grant request failed.');
  const envelope = await response.json();
  const grant = envelope?.success === true ? envelope.data : null;
  if (!grant || typeof grant.read_url !== 'string') fail('The staging grant response is invalid.');
  const r2 = new URL(grant.read_url);
  if (r2.protocol !== 'https:' || !r2.hostname.endsWith('.r2.cloudflarestorage.com') || r2.username || r2.password || r2.hash || r2.port) fail('The staging grant has an invalid destination.');
  const asset = await fetch(r2, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15000) });
  const policy = (asset.headers.get('cache-control') ?? '').toLowerCase().split(',').map((x) => x.trim());
  if (!policy.includes('private') || !policy.includes('no-store')) fail('The R2 image does not have private, no-store cache metadata.');
  const body = await bytes(asset);
  return { elapsed: performance.now() - start, body };
}
function percentile(values, p) { const sorted = [...values].sort((a, b) => a - b); return Math.round(sorted[Math.ceil(sorted.length * p) - 1]); }
async function main() {
  const target = checkedWorkerAddress(workerAddress);
  if (!grantSecret || grantSecret.length < 32) fail('MEDIA_READ_GRANT_SECRET is required.');
  const worker = [], direct = [], cache = {};
  for (let i = 0; i < runs + warmups; i++) {
    // Alternate ordering to reduce bias without changing either delivery path.
    const first = i % 2 === 0 ? await workerRead(target.url) : await directRead(target);
    const second = i % 2 === 0 ? await directRead(target) : await workerRead(target.url);
    const w = i % 2 === 0 ? first : second;
    const d = i % 2 === 0 ? second : first;
    if (w.body.digest !== d.body.digest || w.body.type !== d.body.type || w.body.size !== d.body.size) fail('The two paths did not return the same image.');
    if (i >= warmups) { worker.push(w.elapsed); direct.push(d.elapsed); cache[w.cache] = (cache[w.cache] ?? 0) + 1; }
  }
  const summary = (values) => ({ p50_ms: percentile(values, 0.5), p95_ms: percentile(values, 0.95) });
  console.log(JSON.stringify({ samples: runs, worker: summary(worker), direct_including_grant: summary(direct), worker_cache: cache, note: 'Single-machine warm-path measurement; verify cold-cache and representative browser regions before selecting delivery.' }, null, 2));
}
main().catch((error) => { console.error('Benchmark stopped:', error instanceof Error && !error.message.includes('http') ? error.message : 'request failed'); process.exitCode = 1; });
