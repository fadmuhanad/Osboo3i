const C='usbooei-v15',F=["./", "index.html", "style.css", "app.js", "firebase.js", "firebase-config.js", "manifest.webmanifest", "icon-192.png", "favicon-48.png", "IBMPlexSansArabic-Regular.woff2", "IBMPlexSansArabic-SemiBold.woff2"];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// الشبكة أولاً: دايماً أحدث نسخة إذا فيه إنترنت، والكاش فقط عند انقطاعه
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok){const k=res.clone();caches.open(C).then(c=>c.put(r,k))}return res}).catch(()=>caches.match(r)))});
