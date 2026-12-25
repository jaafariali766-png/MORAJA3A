/* Service Worker — مراجعة: تشغيل كامل دون اتصال بعد أول تحميل */
const C='muraja3a-v6';
const ASSETS=['./','index.html','style.css','db.js','reports.js','surveys.js','parentmsg.js','surveyform.js','app.js','vendor/xlsx.full.min.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','icon-maskable-512.png',
 'fonts/cairo-arabic-400-normal.woff2','fonts/cairo-arabic-600-normal.woff2','fonts/cairo-arabic-700-normal.woff2','fonts/cairo-latin-400-normal.woff2','fonts/cairo-latin-600-normal.woff2','fonts/cairo-latin-700-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(C);
  /* كل ملف على حدة: فشل ملف واحد لا يُبطل تثبيت البقية */
  await Promise.allSettled(ASSETS.map(a=>c.add(new Request(a,{cache:'reload'}))));
  self.skipWaiting();
})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==C)await caches.delete(k);
  await self.clients.claim();
})())});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;   /* لا نتدخل في الطلبات الخارجية */
  e.respondWith((async()=>{
    const c=await caches.open(C);
    const hit=await c.match(r,{ignoreSearch:true});
    if(hit){
      /* تحديث صامت في الخلفية عند توفر الإنترنت، دون انتظاره */
      e.waitUntil(fetch(r).then(n=>{if(n&&n.ok)c.put(r,n.clone())}).catch(()=>{}));
      return hit;
    }
    try{const n=await fetch(r);if(n&&n.ok)c.put(r,n.clone());return n}
    catch(_){
      if(r.mode==='navigate'){const i=await c.match('index.html');if(i)return i}
      return new Response('',{status:503,statusText:'offline'});
    }
  })());
});
