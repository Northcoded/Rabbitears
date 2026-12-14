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

export function parseDuration(value) {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string' || !value.trim()) return NaN;
  if (/^\d+(\.\d+)?$/.test(value)) return Number(value);
  if (/^\d+(?::\d{1,2}){1,2}(\.\d+)?$/.test(value)) return value.split(':').reduce((n,p)=>n*60+Number(p),0);
  return NaN;
}
function playable(url) { return typeof url === 'string' && /^https:\/\//i.test(url) && /\.(mp4|webm)(?:[?#]|$)/i.test(url); }
export async function nasaVideos(query, {rows=20,minSeconds=0,maxSeconds=Infinity}={}) {
  const data = await json('https://images-api.nasa.gov/search?'+new URLSearchParams({q:query,media_type:'video',page_size:String(Math.min(50,Math.max(1,Number(rows)||20)))}));
  const out = [];
  for (const item of data.collection?.items || []) {
    const info = item.data?.[0];
    if (!info?.nasa_id || !item.href) continue;
    try {
      const assets = await json(item.href);
      const metadataUrl = assets.find(u=>/metadata\.json$/i.test(u));
      if (!metadataUrl) continue;
      const meta = await json(metadataUrl);
      const duration = parseDuration(meta['AVAIL:Duration'] ?? meta['QuickTime:Duration'] ?? meta['XMP:Duration']);
      const url = assets.find(u=>playable(u)&&/~medium\.mp4/i.test(u)) || assets.find(playable);
      if (url && duration > 0 && duration >= minSeconds && duration <= maxSeconds) out.push({id:info.nasa_id,title:info.title,url,duration,blurb:info.description||'',sourcePage:'https://images.nasa.gov/details/'+encodeURIComponent(info.nasa_id)});
    } catch (err) { console.warn('[nasa]',info.nasa_id,err.message); }
  }
  return out;
}
export async function locVideos(query, {rows=20,minSeconds=0,maxSeconds=Infinity}={}) {
  const data = await json('https://www.loc.gov/film-and-videos/?'+new URLSearchParams({q:query,fo:'json',c:String(Math.min(25,Math.max(1,Number(rows)||20))),fa:'online-format:video'}));
  const out = [];
  for (const result of data.results || []) {
    if (!result.id || !result.id.startsWith('https://www.loc.gov/')) continue;
    try {
      const detail = await json(result.id+(result.id.includes('?')?'&':'?')+'fo=json');
      for (const resource of detail.resources || []) {
        for (const group of resource.files || []) {
          const files = Array.isArray(group)?group:[group];
          const file = files.find(f=>playable(f.url) && parseDuration(f.duration ?? resource.duration)>0);
          if (!file) continue;
          const duration = parseDuration(file.duration ?? resource.duration);
          if (duration < minSeconds || duration > maxSeconds) continue;
          out.push({id:result.id,title:result.title,url:file.url,duration,sourcePage:result.id,blurb:result.description?.[0]||''});
        }
      }
    } catch (err) { console.warn('[loc]',result.id,err.message); }
  }
  return out;
}
registerSource('nasa', nasaVideos);
registerSource('loc', locVideos);
