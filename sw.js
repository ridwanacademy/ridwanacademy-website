// Ridwan Academy service worker — makes the site and the app open fast, even on slow phones.
// Our own files: shown at once from the phone's copy, refreshed in the background (stale-while-revalidate).
// Google's versioned Firebase/font files never change, so the phone keeps them (cache-first).
// Database traffic (firestore / auth) is never touched.
const C="ridwan-v3",F=["./","index.html","site.webmanifest","app/","app/config.js","app/app.webmanifest","assets/logo-64.png","assets/logo-192.png","assets/logo-512.png"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>c.add(u).catch(()=>{})))))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const keep=(req,res)=>{if(res&&res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(req,cp))}return res};
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
 if((u.host==="www.gstatic.com"&&u.pathname.startsWith("/firebasejs/"))||u.host==="fonts.gstatic.com"){
  e.respondWith(caches.match(r).then(h=>h||fetch(r).then(x=>keep(r,x))));return}
 if(u.host==="fonts.googleapis.com"||u.origin===location.origin){
  e.respondWith(caches.match(r,{ignoreSearch:u.origin===location.origin&&r.mode==="navigate"}).then(h=>{const net=fetch(r).then(x=>keep(r,x)).catch(()=>h);if(h){e.waitUntil(net);return h}return net}));return}
});
