// Process standard PCM16 Piper WAVs; unsupported formats pass through unchanged.
export function mixVoice(input, style = 'classic') {
  if (input.length < 44 || input.toString('ascii',0,4) !== 'RIFF' || input.toString('ascii',8,12) !== 'WAVE') return input;
  let fmt, data;
  for (let p=12; p+8<=input.length;) {
    const size=input.readUInt32LE(p+4), start=p+8;
    if (start+size>input.length) return input;
    const tag=input.toString('ascii',p,p+4);
    if(tag==='fmt ' && size>=16) fmt=start;
    if(tag==='data') data={start,size};
    p=start+size+(size%2);
  }
  if (!fmt || !data || input.readUInt16LE(fmt)!==1 || input.readUInt16LE(fmt+2)!==1 || input.readUInt16LE(fmt+14)!==16) return input;
  const rate=input.readUInt32LE(fmt+4);
  if(rate<8000 || rate>192000) return input;
  const out=Buffer.from(input);
  const quiet=style==='quiet', cutoff=quiet?2800:style==='lively'?5200:4200;
  const lp=1-Math.exp(-2*Math.PI*cutoff/rate), dc=1-Math.exp(-2*Math.PI*75/rate);
  let low=0, base=0, envelope=0;
  const release=Math.exp(-1/(rate*.09));
  const count=Math.floor(data.size/2), fade=Math.max(1,Math.round(rate*.012));
  for(let i=0;i<count;i++){
    const p=data.start+i*2, x=input.readInt16LE(p)/32768;
    base+=dc*(x-base); low+=lp*(x-base-low);
    const signal=low*.85+(x-base)*.15;
    envelope=Math.max(Math.abs(signal),envelope*release);
    const gain=envelope>.24?Math.pow(.24/envelope,.35):1;
    const edge=Math.min(1,i/fade,(count-1-i)/fade);
    const y=Math.tanh(signal*gain*1.18)*(quiet?.68:.92)*edge;
    out.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(y*32767))),p);
  }
  return out;
}
