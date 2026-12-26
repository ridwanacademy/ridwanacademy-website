// Ridwan Academy service worker — fast and up to date.
// Public pages: network first, but if the network is slow (>3 s) or offline, show the saved copy.
// Our other files: saved copy at once, refreshed in the background. The platform stages one verified download for versioned navigation.
// Google's versioned Firebase/font files never change, so the device keeps them. Database traffic is never touched.
const C="ridwan-v8",F=["/","/app/","/app/config.js","/app/print.html","/app/rules.json","/app/app.webmanifest","/assets/logo-64.png","/assets/logo-192.png","/assets/logo-512.png"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>c.add(u).catch(()=>{})))))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!=="ridwan-release").map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const put=(key,res)=>{if(res&&res.ok&&res.type!=="opaque"){const cp=res.clone();caches.open(C).then(c=>c.put(key,cp))}return res};
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
 if((u.host==="www.gstatic.com"&&u.pathname.startsWith("/firebasejs/"))||u.host==="fonts.gstatic.com"){e.respondWith(caches.match(r).then(h=>h||fetch(r).then(x=>put(r,x))));return}
 if(u.origin!==location.origin)return;
 if(r.mode==="navigate"&&["/app/","/app/index.html"].includes(u.pathname)){
  const target=u.searchParams.get("raVersion");
  const saved=()=>caches.match("/app/").catch(()=>undefined);
  const load=async()=>{
   if(target){
    try{
     const staged=await caches.match("/app/?staged=1");
     if(staged){
      const html=await staged.clone().text();
      if(html.match(/const BUILD\s*=\s*"([\w.-]+)"/)?.[1]===target&&html.trimEnd().endsWith("</html>"))return staged;
     }
    }catch{}
   }
   return fetch(r,{cache:"no-store"})
  };
  const net=load();
  // Keep the download alive even when a slow startup uses the offline copy.
  e.waitUntil(net.then(async response=>{
   if(!response.ok||!response.headers.get("content-type")?.includes("text/html"))return;
   const copy=response.clone(),html=await copy.clone().text();
   if(html.includes("const BUILD=")&&html.trimEnd().endsWith("</html>"))
    await (await caches.open(C)).put("/app/",copy)
  }).catch(()=>{}));
  const fallback=async response=>(await saved())||response||Response.error();
  const online=net.then(x=>x.ok?x:fallback(x),()=>fallback());
  const slow=new Promise(resolve=>setTimeout(async()=>resolve((await saved())||online),target?20000:6000));
  e.respondWith(Promise.race([online,slow]));return
 }
 if(r.mode==="navigate"){const key=u.origin+u.pathname;
  e.respondWith(new Promise(res=>{let done=false;const fin=x=>{if(!done&&x){done=true;res(x)}};
   const net=fetch(r).then(x=>{put(key,x);return x});
   net.then(fin).catch(()=>caches.match(key).then(h=>h?fin(h):fin(Response.error())));
   setTimeout(()=>caches.match(key).then(h=>{if(h)fin(h)}),3000)}));return}
 if(u.search)return;
 e.respondWith(caches.match(r).then(h=>{const net=fetch(r).then(x=>put(r,x)).catch(()=>h);if(h){e.waitUntil(net);return h}return net}));
});
// Phone alerts: show the message; a tap opens the right page of the platform.
self.addEventListener("push",e=>{let d={};try{d=e.data.json()}catch{}e.waitUntil(self.registration.showNotification(d.t||"Ridwan Online Academy",{body:d.b||"",icon:"/assets/logo-192.png",badge:"/assets/logo-64.png",lang:d.l||"en",dir:d.l==="ar"?"rtl":"ltr",tag:(d.go||"")+(d.t||"")+(d.b||""),data:{go:d.go||""}}))});
self.addEventListener("notificationclick",e=>{e.notification.close();const go=e.notification.data?.go||"";e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(async w=>{const c=w.find(x=>new URL(x.url).pathname.startsWith("/app/"));if(c){await c.focus().catch(()=>{});c.postMessage({go});return}return self.clients.openWindow("/app/"+(go?"#go="+go:""))}))});
