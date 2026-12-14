import test from 'node:test';
import assert from 'node:assert/strict';
import { mixVoice } from '../lib/voice-mix.js';
function wav(){
 const b=Buffer.alloc(44+4800);
 b.write('RIFF'); b.writeUInt32LE(b.length-8,4); b.write('WAVEfmt ',8);
 b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22);
 b.writeUInt32LE(24000,24); b.writeUInt32LE(48000,28); b.writeUInt16LE(2,32); b.writeUInt16LE(16,34);
 b.write('data',36); b.writeUInt32LE(4800,40);
 for(let i=0;i<2400;i++) b.writeInt16LE(Math.round(18000*Math.sin(i*.12)),44+i*2);
 return b;
}
test('voice mix preserves WAV header, length and original samples',()=>{
 const b=wav(), copy=Buffer.from(b), out=mixVoice(b);
 assert.deepEqual(b,copy); assert.equal(out.length,b.length);
 assert.deepEqual(out.subarray(0,44),b.subarray(0,44));
 assert.notDeepEqual(out,b);
});
test('quiet delivery reduces peak amplitude',()=>{
 const peak=b=>{let n=0;for(let i=44;i<b.length;i+=2)n=Math.max(n,Math.abs(b.readInt16LE(i)));return n;};
 const b=wav(); assert.ok(peak(mixVoice(b,'quiet'))<peak(mixVoice(b,'classic')));
});
test('unknown audio passes through',()=>{const b=Buffer.from('not audio');assert.equal(mixVoice(b),b);});
