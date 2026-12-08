const CACHE='informes-5e-v20261208c';
const CORE=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icono.png','logo-ie.png','logo-5e.png','firma.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).catch(()=>{}))});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==CACHE)await caches.delete(k);await self.clients.claim()})())});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||!/^https?:/.test(r.url))return;
e.respondWith((async()=>{try{const n=await fetch(r,{cache:'no-store'});if(n&&(n.ok||n.type==='opaque')){const c=await caches.open(CACHE);c.put(r,n.clone())}return n}catch(err){const m=await caches.match(r,{ignoreSearch:true});if(m)return m;throw err}})())});
