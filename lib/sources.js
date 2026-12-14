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
