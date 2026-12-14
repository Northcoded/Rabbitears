import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const root = new URL('../public/', import.meta.url);
function check(source, name, module = true) {
 const result = spawnSync(process.execPath, ['--check', '--input-type='+ (module?'module':'commonjs')], {input:source, encoding:'utf8'});
 assert.equal(result.status,0,name+'\n'+result.stderr);
}
for (const name of readdirSync(root)) {
 if(name.endsWith('.js')) test('browser syntax: '+name,()=>check(readFileSync(new URL(name,root),'utf8'),name));
 if(name.endsWith('.html')) test('inline scripts: '+name,()=>{
  const html=readFileSync(new URL(name,root),'utf8');
  for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
   if(/\bsrc\s*=/.test(match[1])) continue;
   const type=match[1].match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1];
   if(type && !['module','text/javascript','application/javascript'].includes(type)) continue;
   check(match[2],name,type==='module');
  }
 });
}
