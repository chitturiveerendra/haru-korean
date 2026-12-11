/* Only the public application shell and original lessons are cached. Progress stays in localStorage. */
const CACHE='haru-core-standalone-7';
const ASSETS=['./','./index.html','./style.css','./book.css','./book-data.js','./book-app.js','./audio.js','./about.js','./privacy.html','./security-v8.js','./curriculum.js','./expanded-chapters.js','./course-ui.js','./dialogues.js','./activities.js','./foundations.js','./app.js','./beginner.js','./experience.js','./pwa.js','./manifest.json','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/maskable-512.png','./icons/apple-touch-icon.png'];
function haruDownloadURL(path){
 const url=new URL(path,self.registration.scope);
 /* Pages serves index.html at / and privacy.html at /privacy. Download
    canonical pages directly while retaining the existing cache keys. */
 if(path==='./index.html')return new URL('./',self.registration.scope);
 if(path==='./privacy.html'&&url.hostname.endsWith('.pages.dev'))url.pathname=url.pathname.slice(0,-5);
 return url;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try{
  const downloads=await Promise.all(ASSETS.map(async path=>{
   const request=new Request(new URL(path,self.registration.scope),{cache:'reload',credentials:'same-origin'});
   const response=await fetch(new Request(haruDownloadURL(path),{cache:'reload',credentials:'same-origin'}));
   if(!response.ok||response.redirected)throw new Error('An app file was unavailable.');
   const mime=response.headers.get('content-type')||'';
   if(path.endsWith('.js')&&!/javascript/.test(mime))throw new Error('Unexpected script response.');
   if((path==='./'||path.endsWith('.html'))&&!/text\/html/.test(mime))throw new Error('Unexpected page response.');
   if((path.endsWith('.json')||path.endsWith('.webmanifest'))&&!/(?:application\/manifest\+json|application\/json)/.test(mime))throw new Error('Unexpected manifest response.');
   return[request,response];
  }));
  await Promise.all(downloads.map(([request,response])=>cache.put(request,response)));
  /* Apply the complete security update together after every app asset is cached. */
  await self.skipWaiting();
 }catch(error){await caches.delete(CACHE);throw error}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith('haru-core-')&&name!==CACHE)await caches.delete(name);await self.clients.claim()})()));
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url),root=new URL(self.registration.scope);
 if(request.method!=='GET'||url.origin!==root.origin)return;
 const relative=url.pathname.slice(root.pathname.length);
 if(request.mode==='navigate'&&(relative===''||relative==='index.html')){
  event.respondWith((async()=>{
   try{
    const response=await fetch(relative==='index.html'?new Request(new URL('./',root),{credentials:'same-origin',cache:'no-cache'}):request);
    /* Let the host handle sign in and access errors while online. */
    if(response.ok&&!response.redirected&&/text\/html/.test(response.headers.get('content-type')||'')){
     /* Keep the page and scripts from one complete release together. The next
        worker installs its own complete bundle before it becomes active. */
     const cache=await caches.open(CACHE),cached=await cache.match(new URL('index.html',root).href);
     return cached||response;
    }
    return response;
   }catch{
    const cache=await caches.open(CACHE),cached=await cache.match(new URL('index.html',root).href);return cached||Response.error();
   }
  })());return;
 }
 if(relative==='privacy'){event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(new URL('privacy.html',root).href)||fetch(request)})());return}
 if(ASSETS.some(asset=>new URL(asset,root).pathname===url.pathname))event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(request,{ignoreSearch:true})||fetch(request)})());
});
