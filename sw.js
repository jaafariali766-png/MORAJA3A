/* دعمي | DAAMI — Service Worker: عمل دون اتصال. غيّر رقم CACHE عند كل إصدار جديد. */
const CACHE='daami-v2.0';
const FILES=['./','./index.html','./manifest.webmanifest','./icon.svg','./css/app.css','./vendor/xlsx.full.min.js','./js/core.js','./js/ui.js','./js/io.js','./js/views1.js','./js/views2.js','./js/views3.js','./js/init.js','./icons/icon-180.png','./icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>{
  const net=fetch(r).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res}).catch(()=>hit||caches.match('./index.html'));
  return hit||net;
 }));
});
