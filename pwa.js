/* Standalone install and offline support. No external account is needed. */
let deferredInstall=null,haruRegistration=null,offlineReady=false,installBusy=false,offlineError='';
const HARU_OFFLINE_CACHE='haru-core-standalone-7';
const HARU_OFFLINE_ASSETS=['./','./index.html','./style.css','./book.css','./book-data.js','./book-app.js','./audio.js','./about.js','./privacy.html','./security-v8.js','./curriculum.js','./expanded-chapters.js','./course-ui.js','./dialogues.js','./activities.js','./foundations.js','./app.js','./beginner.js','./experience.js','./pwa.js','./manifest.json','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/maskable-512.png','./icons/apple-touch-icon.png'];
const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredInstall=event;updateInstallUI()});
window.addEventListener('appinstalled',()=>{deferredInstall=null;updateInstallUI();notifyApp('Haru is installed. Look for its icon on your device.')});
function updateInstallUI(){
 document.querySelectorAll('[data-install]').forEach(b=>{b.textContent=standalone()?'App installed':installBusy?'Opening install…':'Install app';b.disabled=standalone()||installBusy});
 const status=document.querySelector('#offline-state');
 if(status){status.textContent=!navigator.onLine?'Offline':offlineReady?'Available offline':offlineError?'Online access':'Preparing offline access';status.title=offlineError||'Written lessons and exercises are downloaded for this device. Offline Korean audio needs downloaded device voice data.'}
}
function notifyApp(message){let el=document.querySelector('#app-notice');if(el){el.textContent=message;el.hidden=false;clearTimeout(notifyApp.timer);notifyApp.timer=setTimeout(()=>el.hidden=true,7000)}}
async function installHaru(){
 if(standalone())return notifyApp('Haru is already open as an app.');
 if(installBusy)return;
 if(deferredInstall){
  const prompt=deferredInstall;deferredInstall=null;installBusy=true;updateInstallUI();
  try{await prompt.prompt();const choice=await prompt.userChoice;notifyApp(choice.outcome==='accepted'?'Chrome accepted the install request. Look for Haru on your phone.':'Installation was cancelled. You can try again from the Chrome menu.');}
  catch{showInstallHelp('Chrome could not complete the install request. Run the installation check below for more detail.');}
  finally{installBusy=false;updateInstallUI()}
  return;
 }
 showInstallHelp();
 checkInstallation();
}
function showInstallHelp(message=''){
 const dialog=document.querySelector('#install-help');
 dialog.querySelector('#install-content').innerHTML=`<span class="eyebrow">HARU ON YOUR DEVICE</span><h2 id="install-heading">Install Haru Korean</h2><p>${message||'Open Haru in a normal Chrome tab. Chrome completes the installation through its own confirmation screen.'}</p><div id="install-check-results" role="status" aria-live="polite"></div><div class="install-steps"><h3>Android Chrome</h3><p>Open Chrome’s three dot menu, choose <b>Add to Home screen</b> or <b>Install app</b>, then confirm. If Chrome offers <b>Create shortcut</b>, that adds a home screen link instead.</p><p>If Chrome says the app cannot be installed, close all Haru tabs, reopen Haru, and try once more. Use a normal tab rather than Incognito. Keep your site data so your study progress stays saved.</p><h3>iPhone or iPad</h3><p>In Safari, tap <b>Share</b>, choose <b>Add to Home Screen</b>, and tap <b>Add</b>. If offered, keep Open as Web App switched on.</p><h3>Windows or Mac</h3><p>In Chrome or Edge, use the install icon in the address bar or the browser menu’s install option. In Safari on Mac, use <b>File</b> then <b>Add to Dock</b>.</p></div><p class="muted">Written lessons work offline after their first download. Korean audio uses device voices by default. The optional browser voice may use the internet. Progress saves on this device.</p><div class="actions"><button class="secondary" data-action="checkInstallation">Check installation</button><button class="primary" data-action="close-install-help">Got it</button></div>`;
 if(!dialog.open)dialog.showModal();
}
async function installationReport(){
 const rows=[];
 const add=(status,text)=>rows.push({status,text});
 if(!window.isSecureContext){add('error','A secure connection is required. Open the published HTTPS address.');return rows}
 if(window.top!==window.self){add('error','Open Haru in its own Chrome tab before installing. An embedded preview cannot install an app.');return rows}
 const link=document.querySelector('link[rel="manifest"]');
 if(!link){add('error','The app manifest is missing. Close this tab and reopen the latest app link.');return rows}
 let manifest;
 try{
  const url=new URL(link.href,location.href);
  if(url.origin!==location.origin){add('error','The install manifest must come from Haru’s own address.');return rows}
  const response=await fetch(url.href,{credentials:'same-origin',cache:'no-store'});
  if(!response.ok){add('error',response.status===401||response.status===403?'The hosting service is restricting this app’s installation files.':'Chrome could not load the app manifest. Try again when the connection is stable.');return rows}
  if(response.redirected){add('error','The app manifest redirected instead of loading directly.');return rows}
  const mime=response.headers.get('content-type')||'';
  if(!/(?:application\/manifest\+json|application\/json)/i.test(mime)){add('error',/html/i.test(mime)?'The host returned a web page instead of the app manifest.':'The host did not return the app manifest as JSON.');return rows}
  manifest=await response.json();
  const start=new URL(manifest.start_url,url),scope=new URL(manifest.scope||'.',url);
  if(!manifest.name||!['standalone','fullscreen','minimal-ui'].includes(manifest.display)||start.origin!==url.origin||!start.pathname.startsWith(scope.pathname)){add('error','The app manifest does not meet the installation requirements.');return rows}
  add('ok','The standalone app manifest loaded successfully.');
  const icons=manifest.icons||[];
  const required=['192x192','512x512'];
  for(const size of required){
   const icon=icons.find(i=>i.sizes?.split(' ').includes(size)&&(i.purpose||'any').split(' ').includes('any'));
   if(!icon){add('error','An installation icon is missing: '+size+'.');return rows}
   const iconUrl=new URL(icon.src,url);
   if(iconUrl.origin!==location.origin){add('error','The installation icons must use Haru’s own address.');return rows}
   const image=await fetch(iconUrl.href,{credentials:'same-origin',cache:'no-store'});
   if(!image.ok||image.redirected||!/^image\//i.test(image.headers.get('content-type')||'')){add('error','Chrome could not download the '+size+' installation icon.');return rows}
  }
  add('ok','Both Android installation icons loaded.');
 }catch{add('error','The installation files could not be checked. Keep this tab online and try again.');return rows}
 if(offlineError)add('info',offlineError);
 else if(offlineReady)add('ok','Written lessons are ready offline.');
 else add('info','Offline lessons are still preparing. Installation and offline downloads are separate checks.');
 if(deferredInstall)add('ok','Chrome has offered installation. Close this panel and tap Install app.');
 else add('info','The app files passed these checks, but Chrome has not provided an installation prompt in this tab. Try the Chrome menu. If it still fails, share the exact Chrome error.');
 return rows;
}
async function checkInstallation(){
 const container=document.querySelector('#install-check-results');
 if(!container)return;
 container.textContent='Checking the app files…';
 const rows=await installationReport();
 if(document.querySelector('#install-check-results')!==container)return;
 container.replaceChildren();
 for(const row of rows){const p=document.createElement('p');p.className=row.status==='error'?'install-error':'muted';p.textContent=(row.status==='ok'?'Ready: ':row.status==='error'?'Needs attention: ':'')+row.text;container.append(p)}
}
async function checkOffline(){
 const el=document.querySelector('#offline-detail');
 if(!('serviceWorker'in navigator)){if(el)el.textContent='Offline storage is unavailable in this browser. You can still study online.';return false}
 if(offlineError){if(el)el.textContent=offlineError;return false}
 if(!haruRegistration){if(el)el.textContent='Offline download is still preparing. Stay connected and check again in a moment.';return false}
 try{
  const names=await caches.keys();offlineReady=false;
  if(names.includes(HARU_OFFLINE_CACHE)){
   const cache=await caches.open(HARU_OFFLINE_CACHE);
   const assets=await Promise.all(HARU_OFFLINE_ASSETS.map(path=>cache.match(new URL(path,location.href).href)));
   offlineReady=assets.every(Boolean);
  }
  if(el)el.textContent=offlineReady?'Offline lessons are ready on this device. Saved progress remains in this browser.':'Preparing the lesson download. Keep this page open while connected, then check again.';
  updateInstallUI();return offlineReady;
 }catch{if(el)el.textContent='This browser could not confirm offline storage. You can still study while connected.';return false}
}
function showUpdate(){const b=document.querySelector('#update-app');if(b)b.hidden=false}
function haruLessonActive(){return Boolean(typeof session!=='undefined'&&session||typeof bookSession!=='undefined'&&bookSession)}
let controllerChanged=false,pendingHaruReload=false;
async function applyUpdate(){
 if(haruLessonActive()){notifyApp('Finish or close your current lesson, then update Haru.');return}
 if(pendingHaruReload){location.reload();return}
 if(haruRegistration?.waiting)haruRegistration.waiting.postMessage({type:'SKIP_WAITING'});
}
navigator.serviceWorker?.addEventListener('controllerchange',()=>{
 if(controllerChanged)return;controllerChanged=true;
 if(haruLessonActive()){pendingHaruReload=true;showUpdate();notifyApp('An update is ready. Finish or close this lesson, then tap Update available.');return}
 location.reload();
});
window.addEventListener('online',updateInstallUI);window.addEventListener('offline',updateInstallUI);
window.addEventListener('load',async()=>{
 if(!('serviceWorker'in navigator)){offlineError='Offline access is unavailable in this browser. Online lessons still work.';updateInstallUI();return}
 const watch=worker=>worker?.addEventListener('statechange',()=>{
  if(worker.state==='installed'){if(navigator.serviceWorker.controller)showUpdate();checkOffline()}
  if(worker.state==='redundant'){offlineError='The offline lesson download could not finish. Keep Haru online and reopen the tab to retry.';updateInstallUI();checkOffline()}
 });
 try{
  haruRegistration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  if(haruRegistration.waiting)showUpdate();watch(haruRegistration.installing);
  haruRegistration.addEventListener('updatefound',()=>watch(haruRegistration.installing));
  await navigator.serviceWorker.ready;
  await checkOffline();
 }catch{offlineError='Offline setup could not finish. Online lessons still work. Close this tab and reopen Haru while connected to retry.';updateInstallUI();checkOffline()}
});
