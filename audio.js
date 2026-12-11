/* Korean speech with asynchronous voice discovery and visible playback feedback. */
'use strict';
const HARU_AUDIO_KEY='haruKoreanAudioV1';
let haruAudioPrefs=readHaruAudioPrefs(),haruAudioToken=0,haruAudioPending=null,haruAudioUtterance=null,haruAudioLoadTimer=0,haruAudioStartTimer=0,haruAudioLastText='';
function readHaruAudioPrefs(){
 try{const raw=localStorage.getItem(HARU_AUDIO_KEY);if(!raw||raw.length>2000)return{mode:'local',voice:''};const v=JSON.parse(raw);return{mode:v?.mode==='browser'?'browser':'local',voice:typeof v?.voice==='string'&&v.voice.length<=300?v.voice:''}}catch{return{mode:'local',voice:''}}
}
function saveHaruAudioPrefs(){try{localStorage.setItem(HARU_AUDIO_KEY,JSON.stringify(haruAudioPrefs))}catch{}}
const haruSpeechEngine=()=>window.speechSynthesis;
const haruKoreanVoice=v=>typeof v?.lang==='string'&&/^ko(?:[-_]|$)/i.test(v.lang);
const haruVoiceId=v=>String(v.voiceURI||v.name+'|'+v.lang).slice(0,300);
function haruGetVoices(){try{const voices=haruSpeechEngine()?.getVoices?.();return Array.isArray(voices)?voices:[]}catch{return[]}}
function haruSelectVoice(voices=haruGetVoices()){
 const korean=voices.filter(haruKoreanVoice),allowed=haruAudioPrefs.mode==='browser'?korean:korean.filter(v=>v.localService===true);
 return allowed.find(v=>haruVoiceId(v)===haruAudioPrefs.voice)||allowed.find(v=>v.localService===true&&v.default)||allowed.find(v=>v.localService===true)||allowed.find(v=>v.default)||allowed[0]||null;
}
const haruAudioEscape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function haruAudioHelpMarkup(){return `<div class="audio-help" data-audio-help hidden><p>A Korean device voice may need to be installed or enabled.</p><div class="actions"><button class="secondary" data-action="audio-check">Check voices again</button><button class="secondary" data-action="audio-browser" data-audio-browser>Use browser Korean voice</button></div><p class="muted">The optional browser voice may use internet access and send the selected text to your speech provider. Haru does not read your writing drafts aloud.</p><details><summary>Set up an offline Korean voice on Android</summary><p>In Android Settings, search for <b>Text to speech</b>. Open the preferred speech engine’s settings, choose <b>Install voice data</b>, and download <b>Korean</b>. Then reopen Haru and check voices again. Menu names vary by phone.</p><p>Check media volume and whether audio is going to Bluetooth headphones.</p><a href="https://support.google.com/accessibility/android/answer/6006983?hl=en" target="_blank" rel="noopener noreferrer">Android voice setup help</a></details></div>`}
function haruAudioPanel(create=true){
 const dialog=document.querySelector('#lesson[open]'),host=dialog?.querySelector('#lessonBody')||document.querySelector('#haru-audio-settings')||document.querySelector('#app');
 if(!host)return null;let panel=host.querySelector('.haru-audio-notice');
 if(!panel&&create){panel=document.createElement('section');panel.className='haru-audio-notice';panel.innerHTML=`<p data-audio-message role="status" aria-live="polite"></p><button class="text-link" data-action="audio-stop" data-audio-stop hidden>Stop audio</button>${haruAudioHelpMarkup()}`;if(dialog&&host.firstElementChild)host.firstElementChild.after(panel);else host.prepend(panel)}
 return panel;
}
function haruAudioStatus(message,{help=false,playing=false,create=true}={}){
 const panel=haruAudioPanel(create);if(!panel){if(create)notifyHaru(message);return}
 const text=panel.querySelector('[data-audio-message]');if(text)text.textContent=message;
 const setup=panel.querySelector('[data-audio-help]');if(setup)setup.hidden=!help;
 const stop=panel.querySelector('[data-audio-stop]');if(stop)stop.hidden=!playing;
 const browser=panel.querySelector('[data-audio-browser]');if(browser)browser.hidden=haruAudioPrefs.mode==='browser';
 if(help)panel.scrollIntoView?.({block:'nearest',behavior:'smooth'});
}
function stopHaruAudio(silent=true,clearText=true){
 haruAudioToken++;haruAudioPending=null;clearTimeout(haruAudioLoadTimer);clearTimeout(haruAudioStartTimer);
 const engine=haruSpeechEngine();try{if(haruAudioUtterance||engine?.speaking||engine?.pending)engine?.cancel?.()}catch{}
 haruAudioUtterance=null;if(clearText)haruAudioLastText='';
 if(!silent)haruAudioStatus('Audio stopped. Tap Listen to play again.',{create:false});
}
function haruAudioFailure(code){
 if(code==='not-allowed')return 'Chrome blocked playback. Tap Listen again. If needed, open Haru in a normal Chrome tab.';
 if(['language-unavailable','voice-unavailable','synthesis-unavailable'].includes(code))return 'A working Korean voice is not available. Install Korean voice data or choose the optional browser voice.';
 if(code==='audio-hardware')return 'Android could not use the audio output. Check media volume and Bluetooth, then try again.';
 if(['interrupted','canceled'].includes(code))return 'Playback stopped. Tap Listen to try again.';
 if(code==='network')return 'The selected speech voice needs a connection. Go online or use a downloaded Korean device voice.';
 return 'The Korean voice could not start. Check voice setup, media volume, and Bluetooth, then try again.';
}
function startHaruSpeech(text,voice,token){
 if(token!==haruAudioToken)return;
 const engine=haruSpeechEngine(),Utterance=window.SpeechSynthesisUtterance;
 if(typeof Utterance!=='function'||typeof engine?.speak!=='function'){haruAudioStatus('Korean audio is unavailable in this browser. Open Haru in Chrome.',{help:true});return}
 clearTimeout(haruAudioLoadTimer);haruAudioPending=null;
 const u=new Utterance(text);haruAudioUtterance=u;u.lang=voice?.lang?.replace('_','-')||'ko-KR';if(voice)u.voice=voice;
 u.rate=typeof state!=='undefined'&&[.65,.8,1].includes(Number(state.audioRate))?Number(state.audioRate):.8;u.volume=1;
 let started=false;
 u.onstart=()=>{if(token!==haruAudioToken)return;started=true;clearTimeout(haruAudioStartTimer);haruAudioStatus('Playing Korean audio. If it is quiet, check media volume and Bluetooth.',{playing:true,create:false})};
 u.onend=()=>{if(token!==haruAudioToken)return;clearTimeout(haruAudioStartTimer);haruAudioUtterance=null;haruAudioStatus('Finished. Tap Listen to play again.',{create:false})};
 u.onerror=event=>{if(token!==haruAudioToken)return;clearTimeout(haruAudioStartTimer);haruAudioUtterance=null;haruAudioStatus(haruAudioFailure(event?.error),{help:true,create:false})};
 haruAudioStatus('Starting Korean audio…');
 try{engine.speak(u);if(engine.paused)engine.resume?.();haruAudioStartTimer=setTimeout(()=>{if(token===haruAudioToken&&!started&&haruAudioUtterance===u)haruAudioStatus('The voice has not started yet. Check voice setup, media volume, and Bluetooth.',{help:true,create:false})},5000)}
 catch{haruAudioUtterance=null;haruAudioStatus(haruAudioFailure('synthesis-failed'),{help:true})}
}
function tryHaruPendingVoice(){
 const request=haruAudioPending;if(!request||request.token!==haruAudioToken)return;
 const voice=haruSelectVoice();if(voice)startHaruSpeech(request.text,voice,request.token);
}
function speakHaru(value){
 const text=String(value??'').trim().slice(0,5000);if(!text)return;
 stopHaruAudio(true,false);haruAudioLastText=text;const token=haruAudioToken,engine=haruSpeechEngine();
 if(typeof engine?.speak!=='function'){haruAudioStatus('Korean audio is unavailable in this browser. Open Haru in Chrome.',{help:true});return}
 const voices=haruGetVoices(),voice=haruSelectVoice(voices);
 if(voice){startHaruSpeech(text,voice,token);return}
 if(haruAudioPrefs.mode==='browser'){
  /* Explicit per-device opt in lets the browser resolve ko-KR when Android
     does not expose its Korean voice in getVoices(). */
  startHaruSpeech(text,null,token);return;
 }
 haruAudioPending={text,token};haruAudioStatus('Loading Korean device voices…');
 haruAudioLoadTimer=setTimeout(()=>{
  if(token!==haruAudioToken)return;const loaded=haruSelectVoice();
  if(loaded){startHaruSpeech(text,loaded,token);return}
  haruAudioPending=null;haruAudioStatus('No Korean device voice is available yet. Install Korean voice data, or choose the optional browser voice below.',{help:true});
 },1800);
}
function setHaruAudioMode(mode){
 if(!['local','browser'].includes(mode))return;stopHaruAudio();haruAudioPrefs={mode,voice:''};saveHaruAudioPrefs();renderHaruAudioSettings();
 haruAudioStatus(mode==='local'?'Device voices selected. Tap Listen to test Korean audio.':'Browser Korean voice enabled on this device. It may use internet access. Tap Listen to test it.');
}
function useHaruBrowserVoice(){
 const text=haruAudioLastText;stopHaruAudio(true,false);haruAudioPrefs={mode:'browser',voice:''};saveHaruAudioPrefs();renderHaruAudioSettings();
 if(text)speakHaru(text);else haruAudioStatus('Browser Korean voice enabled on this device. Tap Listen to test it.');
}
function setHaruAudioVoice(id){
 const voice=haruGetVoices().filter(haruKoreanVoice).find(v=>haruVoiceId(v)===id);
 if(id!==''&&(!voice||haruAudioPrefs.mode==='local'&&voice.localService!==true))return;
 stopHaruAudio();haruAudioPrefs.voice=String(id).slice(0,300);saveHaruAudioPrefs();renderHaruAudioSettings();haruAudioStatus('Voice selected. Tap Test Korean voice or Listen.');
}
function checkHaruAudio(){
 const voices=haruGetVoices(),korean=voices.filter(haruKoreanVoice),local=korean.filter(v=>v.localService===true);renderHaruAudioSettings();
 if(haruSelectVoice(voices))haruAudioStatus('A Korean voice is ready. Tap Listen or Test Korean voice.');
 else haruAudioStatus(local.length?'Korean voices are loading. Try Listen again.':korean.length?'Korean browser voices are listed, but no device voice is available. You can install Korean voice data or enable the browser voice.':'No Korean voices are listed yet. Check Android voice setup, then try again.',{help:true});
}
function renderHaruAudioSettings(){
 const host=document.querySelector('#haru-audio-settings');if(!host)return;
 const voices=haruGetVoices().filter(haruKoreanVoice).filter(v=>haruAudioPrefs.mode==='browser'||v.localService===true);
 const form=host.querySelector('[data-audio-settings-form]')||document.createElement('div');form.dataset.audioSettingsForm='';
 form.innerHTML=`<label for="haru-audio-mode">Korean voice service</label><select id="haru-audio-mode" data-change="audio-mode"><option value="local" ${haruAudioPrefs.mode==='local'?'selected':''}>Device voices only (default)</option><option value="browser" ${haruAudioPrefs.mode==='browser'?'selected':''}>Browser Korean voice (may use internet)</option></select><label for="haru-audio-voice">Korean voice</label><select id="haru-audio-voice" data-change="audio-voice"><option value="">Choose automatically</option>${voices.map(v=>`<option value="${haruAudioEscape(haruVoiceId(v))}" ${haruVoiceId(v)===haruAudioPrefs.voice?'selected':''}>${haruAudioEscape(v.name)} ${v.localService===true?'(device)':'(browser)'}</option>`).join('')}</select><p class="muted">${voices.length} Korean voice${voices.length===1?'':'s'} listed for this setting. Audio choices stay on this device. Offline audio needs Korean voice data downloaded on your phone.</p><button class="secondary" data-action="audio-check">Check Korean voices</button>`;
 if(!form.parentNode)host.append(form);
}
const haruAudioEngine=haruSpeechEngine();
if(typeof haruAudioEngine?.getVoices==='function'){
 haruGetVoices();haruAudioEngine.addEventListener?.('voiceschanged',()=>{renderHaruAudioSettings();tryHaruPendingVoice()});
}
/* Replace the shared speaker so existing alphabet, course, review, and test
   buttons all use the same loading and error behaviour. */
if(typeof speak==='function')speak=speakHaru;
if(typeof lessonRender==='function'){const previous=lessonRender;lessonRender=function(){stopHaruAudio();return previous()}}
if(typeof bookRenderSession==='function'){const previous=bookRenderSession;bookRenderSession=function(){stopHaruAudio();return previous()}}
if(typeof enhanceSettings==='function'){const previous=enhanceSettings;enhanceSettings=function(){previous();renderHaruAudioSettings()}}
document.querySelector('#lesson')?.addEventListener('close',()=>stopHaruAudio());
document.querySelector('#lesson')?.addEventListener('cancel',()=>stopHaruAudio());
renderHaruAudioSettings();
