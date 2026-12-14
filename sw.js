const C="ridwan-v2",F=["./","index.html","site.webmanifest","assets/logo-64.png","assets/logo-192.png","assets/logo-512.png","assets/aboubacar-barry.jpg","assets/aboubacar-diallo.jpg","assets/muhammad-baillo-diallo.jpg","assets/muhammad-ramadan-jalloh.jpg"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F))));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x))))));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;   // only our own pages/files; never Firebase traffic
 e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request)))});
