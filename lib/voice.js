// The station announcer's voice: Piper text-to-speech, run locally on the CPU.
// The Docker image ships Piper and a voice; elsewhere set PIPER_BIN / PIPER_MODEL.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import path from 'node:path';
import { mixVoice } from './voice-mix.js';

const BIN = process.env.PIPER_BIN || '/opt/piper/piper';
const MODEL = process.env.PIPER_MODEL || '/opt/piper/voice.onnx';

export const voiceAvailable = () => existsSync(BIN) && existsSync(MODEL);

let queue = Promise.resolve(); // one synthesis at a time, so the box stays snappy

export const performances = Object.freeze({ classic: 1.05, quiet: 1.18, deadpan: 1.23, lively: 0.94, relaxed: 1.12 });
export function speak(text, dir, style = 'classic') {
  const pace = Object.hasOwn(performances, style) ? performances[style] : performances.classic;
  const id = crypto.createHash('sha1').update(`mix-v1|${MODEL}|${style}|${pace}|${text}`).digest('hex').slice(0, 16);
  const file = path.join(dir, `${id}.wav`);
  const job = queue.then(async () => {
    if (existsSync(file)) return { id, file };
    await fs.mkdir(dir, { recursive: true });
    const temp = file + '.tmp.wav';
    try {
    await new Promise((resolve, reject) => {
      const p = spawn(BIN, ['--model', MODEL, '--output_file', temp, '--length_scale', String(pace)], { stdio: ['pipe', 'ignore', 'pipe'] });
      let err = '';
      const timeout = setTimeout(() => p.kill('SIGKILL'), 30000);
      p.stderr.on('data', d => { err = (err + d).slice(-2000); });
      p.stdin.on('error', () => {});
      p.once('close', () => clearTimeout(timeout));
      p.once('error', () => clearTimeout(timeout));
      p.on('error', reject);
      p.on('close', (code) => (code === 0 && existsSync(temp) ? resolve() : reject(new Error(`piper exited ${code}: ${err.slice(-300)}`))));
      p.stdin.end(text.replace(/\s+/g, ' ').trim() + '\n');
    });
    const original = await fs.readFile(temp);
    await fs.writeFile(temp, mixVoice(original, style));
    await fs.rename(temp, file);
    } finally { await fs.rm(temp, { force: true }); }
    return { id, file };
  });
  queue = job.catch(() => {});
  return job;
}
