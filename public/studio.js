const $ = id => document.getElementById(id);
const span = 3 * 3600000;
let from = Date.now(), rows = [], generation = 0, serverTime = Date.now();
const clock = ms => new Date(ms).toLocaleTimeString('en-CA', {hour:'numeric',minute:'2-digit'});
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function render() {
  const filter = $('filter').value.toLowerCase();
  $('lineup').replaceChildren();
  for (const row of rows.filter(r => (r.num+' '+r.name).toLowerCase().includes(filter))) {
    const section = el('article',null,'channel');
    const station = el('div',null,'station');
    const img = el('img'); img.src = row.icon; img.alt = '';
    const info = el('div');
    info.append(el('strong',row.num+' · '+row.name),el('br'));
    const refresh = el('button','Refresh');
    refresh.disabled = row.type !== 'archive';
    refresh.addEventListener('click',async () => {
      refresh.disabled = true;
      try {
        const res = await fetch('/api/channels/'+encodeURIComponent(row.id)+'/refresh',{method:'POST'});
        if (!res.ok) throw Error('Refresh failed');
        $('status').textContent = 'Refresh queued for '+row.name+'.';
      } catch(err) { $('status').textContent = err.message; }
      finally { refresh.disabled = false; }
    });
    info.append(refresh); station.append(img,info);
    const slots = el('div',null,'slots');
    for (const s of row.slots || []) {
      const live = s.startMs <= serverTime && s.endMs > serverTime;
      const card = el('div',null,'slot'+(live?' live':''));
      card.append(el('small',clock(s.startMs)+' – '+clock(s.endMs)),el('strong',s.title || s.kind),el('small',live?'ON AIR':s.kind));
      slots.append(card);
    }
    if (!slots.children.length) slots.append(el('p','No listings available'));
    section.append(station,slots); $('lineup').append(section);
  }
}
async function load() {
  const seq = ++generation;
  $('status').textContent = 'Loading listings…';
  $('window').textContent = new Date(from).toLocaleDateString('en-CA',{weekday:'short',month:'short',day:'numeric'})+' · '+clock(from)+' – '+clock(from+span);
  try {
    const res = await fetch('/api/guide?from='+from+'&to='+(from+span));
    if (!res.ok) throw Error('Unable to load listings');
    const data = await res.json();
    if (seq !== generation) return;
    rows = data.rows || []; serverTime = data.serverTime || Date.now();
    render(); $('status').textContent = rows.length+' channels';
  } catch(err) { if(seq===generation) $('status').textContent=err.message; }
}
$('filter').addEventListener('input',render);
$('prev').onclick=()=>{from-=span;load()};
$('next').onclick=()=>{from+=span;load()};
$('now').onclick=()=>{from=Date.now();load()};
load();
