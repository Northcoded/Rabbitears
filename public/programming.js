const $ = id => document.getElementById(id);
const days = ['mon','tue','wed','thu','fri','sat','sun'];
let config, baseline, stations=[], dirty=false;
const list = cfg => Array.isArray(cfg) ? cfg : cfg.channels || [];
const current = () => stations.find(c=>c.id===$('station').value);
function node(tag,text) {const e=document.createElement(tag);if(text!=null)e.textContent=text;return e}
function field(parent,label,input){const l=node('label',label+' ');l.append(input);parent.append(l)}
function changed(){dirty=true;$('status').textContent='Unsaved changes'}
function render(){
  $('blocks').replaceChildren();
  const station=current();
  $('add').disabled=$('save').disabled=!station;
  if(!station)return;
  station.blocks.forEach((b,i)=>{
    const card=node('article');card.append(node('strong','Block '+(i+1)));
    for(const [key,type] of [['name','text'],['start','time'],['end','time']]){
      const input=node('input');input.type=type;input.value=b[key]||'';
      input.oninput=()=>{if(input.value)b[key]=input.value;else delete b[key];changed()};
      field(card,key,input);
    }
    const weekdays=node('fieldset');weekdays.className='sources';weekdays.append(node('legend','Days (all checked = every day)'));
    for(const day of days){
      const input=node('input');input.type='checkbox';input.checked=!b.days||b.days.includes(day);
      input.onchange=()=>{b.days=Array.from(weekdays.querySelectorAll('input:checked')).map(x=>x.value);changed()};
      input.value=day;field(weekdays,day,input);
    }
    weekdays.querySelectorAll('label').forEach(l=>l.className='chip');
    card.append(weekdays);
    // Source channels as tappable chips: no Ctrl-click, works on a phone.
    const sources=node('fieldset');sources.className='sources';
    sources.append(node('legend','Source channels'));
    for(const ch of list(config).filter(c=>!c.type)){
      const input=node('input');input.type='checkbox';input.value=ch.id;input.checked=(b.from||[]).includes(ch.id);
      input.onchange=()=>{b.from=Array.from(sources.querySelectorAll('input:checked')).map(x=>x.value);changed()};
      const chip=node('label');chip.className='chip';chip.append(input,node('span',ch.num+' · '+ch.name));sources.append(chip);
    }
    card.append(sources);
    const actions=node('div');actions.className='actions';
    for(const [label,delta] of [['Move up',-1],['Move down',1]]){
      const btn=node('button',label);btn.disabled=i+delta<0||i+delta>=station.blocks.length;
      btn.onclick=()=>{[station.blocks[i],station.blocks[i+delta]]=[station.blocks[i+delta],station.blocks[i]];changed();render()};actions.append(btn);
    }
    const remove=node('button','Remove');remove.onclick=()=>{station.blocks.splice(i,1);changed();render()};actions.append(remove);card.append(actions);$('blocks').append(card);
  });
}
async function load(){
  try{const res=await fetch('/api/settings',{cache:'no-store'});if(!res.ok)throw Error('Unable to load settings');
    config=await res.json();baseline=JSON.stringify(config);stations=list(config).filter(c=>c.type==='station'&&Array.isArray(c.blocks));
    $('station').replaceChildren();for(const c of stations){const o=node('option',c.name);o.value=c.id;$('station').append(o)}
    dirty=false;render();$('status').textContent=stations.length?'Ready':'No station channels configured';
  }catch(e){$('status').textContent=e.message}
}
$('station').onchange=render;
$('add').onclick=()=>{current().blocks.push({name:'New block',days:[...days],start:'09:00',end:'10:00',from:[]});changed();render()};
$('reload').onclick=()=>{if(!dirty||confirm('Discard unsaved programming changes?'))load()};
$('save').onclick=async()=>{
  $('save').disabled=true;
  try{
    for(const s of stations)for(const b of s.blocks){if(!b.name||!b.from?.length||b.days?.length===0||Boolean(b.start)!==Boolean(b.end))throw Error('Every block needs a name, source, valid days and both times or neither.')}
    const check=await fetch('/api/settings',{cache:'no-store'});if(!check.ok||JSON.stringify(await check.json())!==baseline)throw Error('Settings changed elsewhere. Reload before saving.');
    const res=await fetch('/api/settings',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(config)});
    if(!res.ok){const data=await res.json();throw Error((data.problems||[data.error||'Save failed']).join('; '))}
    baseline=JSON.stringify(config);dirty=false;$('status').textContent='Programming saved.';
  }catch(e){$('status').textContent=e.message}finally{$('save').disabled=false}
};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
load();
