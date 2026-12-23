// Busta Paga Pilota: prima la copia salvata (funziona offline e col Wi-Fi di bordo senza internet),
// poi aggiornamento in background quando la rete c'è davvero.
const V='busta-v10';
const FONTS='https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Semi+Condensed:wght@500;600&family=JetBrains+Mono:wght@400;500;600&display=swap';
const PRE=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png','icon-maskable-512.png','favicon.png'];
const okSame=res=>res && res.ok && res.type==='basic' && !res.redirected;
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(V);
  await Promise.all(PRE.map(async u=>{ try{ const r=await fetch(u,{cache:'reload'}); if(okSame(r)) await c.put(u,r); }catch(_){} }));
  try{ const r=await fetch(FONTS,{mode:'no-cors'}); await c.put(FONTS,r); }catch(_){}
  await self.skipWaiting();
})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(k!==V) await caches.delete(k);
  await self.clients.claim();
})())});
function refresh(req,key){ return fetch(req).then(async res=>{ if(okSame(res)||(res&&res.type==='opaque')){ const c=await caches.open(V); await c.put(key||req,res.clone()); } return res; }); }
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET') return;
  const u=new URL(r.url), same=u.origin===location.origin;
  if(same && (r.mode==='navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('index.html'))){
    // l'app è una sola pagina: rispondi sempre con la copia salvata, aggiorna dopo
    e.respondWith((async()=>{
      const c=await caches.open(V), hit=await c.match('index.html')||await c.match('./');
      const net=refresh(new Request('index.html',{cache:'no-cache'}),'index.html').catch(()=>null);
      if(hit){ e.waitUntil(net); return hit; }
      return (await net) || new Response('Offline: apri l\'app una volta con la rete.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    })());
    return;
  }
  e.respondWith((async()=>{
    const hit=await caches.match(r,{ignoreSearch:same});
    const net=refresh(r).catch(()=>null);
    if(hit){ e.waitUntil(net); return hit; }
    return (await net) || Response.error();
  })());
});
