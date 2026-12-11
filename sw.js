const CACHE='siape-v3444-calificacion-cualitativa';
const ASSETS=['./','./index.html','./styles.css','./app.js','./informe-unificado.js','./dialisis-data.js','./dialisis.js','./dialisis-informe.js','./ii-nivel-data.js','./ii-nivel-source.js','./ii-nivel.js','./normativa-provincial-data.js','./normativa-federal.js','./data.js','./imagenes-data.js','./imagenes.js','./laboratorio-v2.js','./lab-risk.js','./manifest.json','./firebase-config.js','./pami-logo.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('./index.html'))))});
