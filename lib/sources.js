import { collectVideos } from './archive.js';

// Adapters return the existing broadcast tape shape: title, url, duration.
const adapters = new Map([['archive', collectVideos]]);
export function registerSource(name, discover) {
  if (typeof name !== 'string' || !name || typeof discover !== 'function') throw new TypeError('Invalid source adapter');
  adapters.set(name, discover);
}
export function availableSources() { return [...adapters.keys()]; }
export async function discoverSources(sources, options = {}) {
  const tapes = new Map();
  const failures = [];
  let succeeded = 0;
  for (const source of sources) {
    const provider = source.provider || 'archive';
    try {
      const discover = adapters.get(provider);
      if (!discover) throw new Error('Unsupported provider: ' + provider);
      const results = await discover(source.query, { ...options, ...source });
      for (const tape of results) {
        if (!tape.url || !Number.isFinite(tape.duration) || tape.duration <= 0) continue;
        tapes.set(tape.url, { ...tape, provider });
      }
      succeeded++;
    } catch (error) {
      failures.push({ provider, message: error.message });
    }
  }
  return { tapes: [...tapes.values()], failures, succeeded, complete: failures.length === 0 };
}

async function json(url) {
  const response = await fetch(url, {headers: {'User-Agent':'RabbitEars/1.0 (personal self-hosted television)', Accept:'application/json'}, signal:AbortSignal.timeout(20000)});
  if (!response.ok) throw new Error('Source HTTP ' + response.status);
  return response.json();
}
export async function commonsVideos(query, {rows=30,minSeconds=0,maxSeconds=Infinity}={}) {
  const params = new URLSearchParams({action:'query',generator:'search',gsrsearch:query+' filetype:video',gsrnamespace:'6',gsrlimit:String(Math.max(1,Math.min(50,Number(rows)||30))),prop:'videoinfo',viprop:'url|size|mime|derivatives',format:'json',formatversion:'2'});
  const data = await json('https://commons.wikimedia.org/w/api.php?'+params);
  if (data.error) throw new Error(data.error.info || 'Commons API error');
  return (data.query?.pages || []).flatMap(page => {
    const info = page.videoinfo?.[0];
    const duration = Number(info?.duration);
    const derivative = info?.derivatives?.find(d=>/video\/webm|video\/mp4/.test(d.type||''));
    const url = derivative?.src || (/video\/(webm|mp4)/.test(info?.mime||'') ? info.url : null);
    if (!url || !Number.isFinite(duration) || duration < minSeconds || duration > maxSeconds || duration <= 0) return [];
    return [{title:page.title.replace(/^File:/,'').replace(/\.[^.]+$/,''),url,duration,sourcePage:'https://commons.wikimedia.org/wiki/'+encodeURIComponent(page.title)}];
  });
}
registerSource('commons', commonsVideos);
