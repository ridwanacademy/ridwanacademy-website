// Ridwan Academy service worker — fast and up to date.
// Pages (navigations): network first, but if the network is slow (>3 s) or offline, show the saved copy.
// Our other files: saved copy at once, refreshed in the background. Files with ?query are never stored.
// Google's versioned Firebase/font files never change, so the device keeps them. Database traffic is never touched.
const C="ridwan-v8",F=["/","/app/","/app/config.js","/app/print.html","/app/app.webmanifest","/assets/logo-64.png","/assets/logo-192.png","/assets/logo-512.png"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>c.add(u).catch(()=>{})))))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const put=(key,res)=>{if(res&&res.ok&&res.type!=="opaque"){const cp=res.clone();caches.open(C).then(c=>c.put(key,cp))}return res};
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
 if((u.host==="www.gstatic.com"&&u.pathname.startsWith("/firebasejs/"))||u.host==="fonts.gstatic.com"){e.respondWith(caches.match(r).then(h=>h||fetch(r).then(x=>put(r,x))));return}
 if(u.origin!==location.origin)return;
 if(r.mode==="navigate"){const key=u.origin+u.pathname;
  e.respondWith(new Promise(res=>{let done=false;const fin=x=>{if(!done&&x){done=true;res(x)}};
   const net=fetch(r).then(x=>{put(key,x);return x});
   net.then(fin).catch(()=>caches.match(key).then(h=>h?fin(h):fin(Response.error())));
   setTimeout(()=>caches.match(key).then(h=>{if(h)fin(h)}),3000)}));return}
 if(u.search)return;
 e.respondWith(caches.match(r).then(h=>{const net=fetch(r).then(x=>put(r,x)).catch(()=>h);if(h){e.waitUntil(net);return h}return net}));
});
