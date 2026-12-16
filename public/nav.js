// The bar across the top of every page (not the TV screen): Home is always one tap away.
const LINKS = [
  ['/home', 'Home'],
  ['/remote', 'Remote'],
  ['/remote#ondemand', 'On Demand'],
  ['/status', 'Behind the Scenes'],
  ['/studio.html', 'Studio'],
  ['/settings', 'Settings'],
  ['/', 'Watch here'],
];
const canonical = p => p.replace(/\.html$/, '').replace(/\/$/, '') || '/';
const here = canonical(location.pathname) + (canonical(location.pathname) === '/remote' && location.hash === '#ondemand' ? '#ondemand' : '');
const active = href => canonical(href) === here;
const style = document.createElement('style');
style.textContent = `
.re-nav{position:sticky;top:0;z-index:20;background:rgba(11,11,11,.96);border-bottom:1px solid #2a2724;backdrop-filter:blur(6px)}
.re-nav div{max-width:1100px;margin:0 auto;padding:0 16px;display:flex;align-items:center;gap:4px;overflow-x:auto;scrollbar-width:none}
.re-nav div::-webkit-scrollbar{display:none}
.re-nav .brand{display:flex;align-items:center;gap:8px;margin-right:12px;color:#F2EEE6;text-decoration:none;font:700 15px Jost,system-ui,sans-serif;white-space:nowrap}
.re-nav .brand img{width:26px;height:26px}
.re-nav a.l{color:#bdb6ab;text-decoration:none;font:400 15px Jost,system-ui,sans-serif;padding:14px 10px;white-space:nowrap;border-bottom:2px solid transparent}
.re-nav a.l:hover{color:#F2EEE6;background:#ffffff08}
.re-nav a:focus-visible{outline:2px solid #d5ae78;outline-offset:-3px;border-radius:5px}
.re-nav a{transition:color .15s,background .15s}
@media(prefers-reduced-motion:reduce){.re-nav a{transition:none}}
.re-nav a.l.on{color:#F2EEE6;border-bottom-color:#FF6A1A}
img[src*="/api/icons/"]{object-fit:contain}
@media (max-width:700px){.re-nav div{-webkit-mask-image:linear-gradient(90deg,#000 85%,transparent);mask-image:linear-gradient(90deg,#000 85%,transparent);padding-right:40px}.re-nav .brand span{display:none}}`;
document.head.appendChild(style);
const nav = document.createElement('nav');
nav.className = 're-nav';
nav.setAttribute('aria-label', 'Rabbit Ears');
nav.innerHTML = `<div><a class="brand" href="/home"><img src="/icon.svg" alt=""><span>Rabbit Ears</span></a>${LINKS.map(
  ([href, label]) => `<a class="l${active(href) ? ' on' : ''}" href="${href}"${active(href) ? ' aria-current="page"' : ''}>${label}</a>`
).join('')}</div>`;
document.body.prepend(nav);
const selected = nav.querySelector('a.l.on');
if(selected){const strip=selected.parentElement;strip.scrollLeft=Math.max(0,selected.offsetLeft-strip.clientWidth/2+selected.offsetWidth/2);}
window.addEventListener('hashchange',()=>{const target=canonical(location.pathname)+ (location.hash==='#ondemand'?'#ondemand':'');for(const link of nav.querySelectorAll('a.l')){const on=canonical(link.getAttribute('href'))===target;link.classList.toggle('on',on);if(on)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');}});

// Settings sit behind the grown-ups PIN (when one is set). This asks once per
// browser tab and adds it to settings requests.
window.settingsFetch = async function settingsFetch(url, opts = {}) {
  for (let tries = 0; tries < 4; tries++) {
    const pin = sessionStorage.getItem('re-pin') || '';
    const res = await fetch(url, { cache: 'no-store', ...opts, headers: { ...(opts.headers || {}), ...(pin ? { 'X-Pin': pin } : {}) } });
    if (res.status !== 401 && res.status !== 429) return res;
    const body = await res.clone().json().catch(() => ({}));
    if (!body.pin) return res;
    sessionStorage.removeItem('re-pin');
    const typed = await askPin(res.status === 429 ? body.error : pin ? 'Wrong PIN. Try again.' : 'Grown-ups PIN');
    if (typed == null) return res;
    sessionStorage.setItem('re-pin', typed);
  }
  return fetch(url, opts);
};
function askPin(message) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.className = 're-pin';
    d.innerHTML = `<form method="dialog"><p></p><input inputmode="numeric" pattern="\\d{4}" maxlength="4" autocomplete="off" type="password" aria-label="PIN"><div><button value="cancel" type="button">Cancel</button><button value="ok" class="go">Open</button></div></form>`;
    d.querySelector('p').textContent = message;
    const st = document.createElement('style');
    st.textContent = `.re-pin{background:#1B1918;color:#F2EEE6;border:1px solid #3a3530;padding:22px;width:min(320px,90vw);font:15px system-ui}.re-pin::backdrop{background:rgba(0,0,0,.7)}.re-pin p{margin:0 0 12px;color:#FF6A1A;letter-spacing:.08em;text-transform:uppercase;font-size:12px}.re-pin input{width:100%;font:32px ui-monospace,monospace;letter-spacing:.5em;text-align:center;background:#121110;color:#F2EEE6;border:1px solid #3a3530;padding:10px}.re-pin div{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}.re-pin button{font:inherit;padding:10px 16px;background:#26231f;color:inherit;border:1px solid #3a3530}.re-pin .go{background:#FF6A1A;color:#121110;border-color:#FF6A1A;font-weight:600}`;
    d.append(st);
    document.body.append(d);
    const input = d.querySelector('input');
    const finish = (v) => { d.close(); d.remove(); resolve(v); };
    d.querySelector('button[value=cancel]').onclick = () => finish(null);
    d.addEventListener('cancel', () => finish(null));
    d.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); if (/^\d{4}$/.test(input.value)) finish(input.value); });
    input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 4); if (input.value.length === 4) finish(input.value); });
    d.showModal();
    input.focus();
  });
}
