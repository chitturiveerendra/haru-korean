/* Browser only learning data, bounded backups, and explicit UI actions. */
'use strict';
const HARU_BACKUP_MAX_BYTES=10*1024*1024;
const HARU_BAD_KEYS=new Set(['__proto__','prototype','constructor']);
const HARU_LEVELS=new Set(['Hangul','1A','1B','2A','2B','3A','3B','4A','4B','5A','5B','6A','6B']);
const HARU_ACTIVITIES=new Set(['vocab','recall','match','grammar','cloze','builder','translation','listening','dictation','speaking','dialogue','reading','writing','quiz','mixed']);
const haruRecord=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.prototype.toString.call(v)==='[object Object]';
const haruText=(v,max=5000)=>typeof v==='string'&&v.length<=max;
const haruCount=(v,max=1000000000)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
const haruWord=w=>Array.isArray(w)&&w.length===4&&w.every(s=>haruText(s));
function notifyHaru(message){
 if(typeof notifyApp==='function'){notifyApp(message);return}
 const el=document.querySelector('#app-notice');if(el){el.textContent=message;el.hidden=false}
}
function parseHaruJSON(text){
 if(typeof text!=='string'||text.length>HARU_BACKUP_MAX_BYTES)throw Error('Invalid backup size');
 return JSON.parse(text,(key,value)=>{if(HARU_BAD_KEYS.has(key))throw Error('Unsupported object key');return value});
}
function haruChapterIds(){
 const ids=new Set(Object.values(chapterLibrary).flat().map(r=>chapterId(r)));
 if(typeof foundationLessons!=='undefined')foundationLessons.forEach((_,i)=>ids.add('Hangul.'+(i+2)));
 return ids;
}
function sanitizeHaruState(raw,strict=false){
 const requireValid=(value,message)=>{if(!value&&strict)throw Error(message);return value};
 if(!requireValid(haruRecord(raw),'Invalid progress object'))raw={};
 const ids=haruChapterIds();
 const clean={level:'1A',goal:10,days:{},completed:[],saved:[],mistakes:[],chapterByLevel:{},writing:{},srs:{},activityErrors:[],skillStats:{},checkpoints:{},learnerName:'',practiceType:'all',srsImportDone:false};
 if(requireValid(HARU_LEVELS.has(raw.level),'Invalid level'))clean.level=raw.level;
 if(requireValid([5,10,15,20,30].includes(raw.goal),'Invalid daily goal'))clean.goal=raw.goal;
 if(requireValid(Array.isArray(raw.completed)&&raw.completed.length<=4000,'Invalid completion list')){
  for(const id of raw.completed){let valid=haruText(id,60)&&[...HARU_ACTIVITIES].some(type=>id.endsWith(type)&&ids.has(id.slice(0,-type.length)));if(requireValid(valid,'Invalid activity identifier'))clean.completed.push(id)}
  clean.completed=[...new Set(clean.completed)];
 }
 if(requireValid(Array.isArray(raw.saved)&&raw.saved.length<=2000,'Invalid word collection'))for(const word of raw.saved)if(requireValid(haruWord(word),'Invalid saved word'))clean.saved.push([...word]);
 if(requireValid(Array.isArray(raw.mistakes)&&raw.mistakes.length<=300,'Invalid mistake list'))for(const id of raw.mistakes)if(requireValid(typeof id==='string'&&ids.has(id),'Invalid mistake chapter'))clean.mistakes.push(id);
 if(requireValid(haruRecord(raw.days)&&Object.keys(raw.days).length<=10000,'Invalid study history'))for(const [date,day]of Object.entries(raw.days)){
  const parsed=/^\d{4}-\d{2}-\d{2}$/.test(date)?new Date(date+'T00:00:00Z'):null;
  const valid=parsed&&Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===date&&haruRecord(day)&&['minutes','xp','sessions'].every(k=>haruCount(day[k]))&&haruText(day.note,300);
  if(requireValid(valid,'Invalid study entry'))clean.days[date]={minutes:day.minutes,xp:day.xp,sessions:day.sessions,note:day.note};
 }
 if(raw.chapterByLevel!==undefined&&requireValid(haruRecord(raw.chapterByLevel),'Invalid chapter selection'))for(const [level,n]of Object.entries(raw.chapterByLevel))if(HARU_LEVELS.has(level)&&haruCount(n,level==='Hangul'?6:14))clean.chapterByLevel[level]=n;
 if(raw.writing!==undefined&&requireValid(haruRecord(raw.writing)&&Object.keys(raw.writing).length<=300,'Invalid writing notebook'))for(const [id,text]of Object.entries(raw.writing))if(requireValid(ids.has(id)&&haruText(text),'Invalid writing draft'))clean.writing[id]=text;
 if(raw.srs!==undefined&&requireValid(haruRecord(raw.srs)&&Object.keys(raw.srs).length<=2000,'Invalid word reviews'))for(const [id,card]of Object.entries(raw.srs)){
  const valid=haruRecord(card)&&haruWord(card.w)&&id===card.w[0]+'|'+card.w[1]&&haruCount(card.stage,5)&&Number.isFinite(card.due)&&card.due>=0&&card.due<=8640000000000000&&ids.has(card.chapter);
  if(requireValid(valid,'Invalid review card'))clean.srs[id]={w:[...card.w],stage:card.stage,due:card.due,chapter:card.chapter};
 }
 if(raw.activityErrors!==undefined&&requireValid(Array.isArray(raw.activityErrors)&&raw.activityErrors.length<=100,'Invalid retry queue'))for(const error of raw.activityErrors){
  const e=error?.step;
  if(!requireValid(haruRecord(error)&&haruText(error.id,12000)&&ids.has(error.chapter)&&haruRecord(e)&&['recall','match','builder','cloze','dictation','translation','speaking','dialogue','quiz','wordquiz'].includes(e.kind),'Invalid retry item'))continue;
  const step={kind:e.kind};
  if(e.w!==undefined){if(!requireValid(haruWord(e.w),'Invalid retry word'))continue;step.w=[...e.w]}
  if(e.sentence!==undefined){if(!requireValid(haruText(e.sentence),'Invalid retry sentence'))continue;step.sentence=e.sentence}
  if(e.translation!==undefined){if(!requireValid(haruText(e.translation),'Invalid retry translation'))continue;step.translation=e.translation}
  if(e.pairs!==undefined){if(!requireValid(Array.isArray(e.pairs)&&e.pairs.length<=20&&e.pairs.every(p=>Array.isArray(p)&&p.length===2&&p.every(s=>haruText(s))),'Invalid matching exercise'))continue;step.pairs=e.pairs.map(p=>[...p])}
  if(e.offset===0||e.offset===1)step.offset=e.offset;
  clean.activityErrors.push({id:error.id,chapter:error.chapter,step,at:Number.isFinite(error.at)?Math.max(0,Math.min(error.at,8640000000000000)):0});
 }
 if(haruRecord(raw.skillStats))for(const [kind,stat]of Object.entries(raw.skillStats))if(['recall','match','builder','cloze','dictation','translation','speaking','dialogue','quiz','wordquiz'].includes(kind)&&haruRecord(stat)&&haruCount(stat.tried)&&haruCount(stat.correct)&&stat.correct<=stat.tried)clean.skillStats[kind]={tried:stat.tried,correct:stat.correct};
 if(haruRecord(raw.checkpoints))for(const [level,score]of Object.entries(raw.checkpoints))if(HARU_LEVELS.has(level)&&haruRecord(score)&&haruCount(score.score,15)&&Number.isSafeInteger(score.total)&&score.total>=1&&score.total<=15&&score.score<=score.total)clean.checkpoints[level]={score:score.score,total:score.total,passed:score.score/score.total>=.8,at:Number.isFinite(score.at)?Math.max(0,Math.min(score.at,8640000000000000)):0};
 if(haruText(raw.learnerName,40))clean.learnerName=raw.learnerName.trim();
 if(raw.practiceType==='all'||HARU_ACTIVITIES.has(raw.practiceType))clean.practiceType=raw.practiceType;
 if([.65,.8,1].includes(raw.audioRate))clean.audioRate=raw.audioRate;
 if(raw.courseEdition===4)clean.courseEdition=4;
 clean.srsImportDone=raw.srsImportDone===true;
 if(typeof HARU_BOOK!=='undefined')clean.book=sanitizeHaruBook(raw.book,strict);
 return clean;
}
function sanitizeHaruBook(raw,strict=false){
 const clean={positions:{},done:{},notes:{},cards:{}};
 if(raw===undefined)return clean;
 const ok=(v,m)=>{if(!v&&strict)throw Error(m);return v};
 if(!ok(haruRecord(raw),'Invalid course progress'))return clean;
 const units=new Map(HARU_BOOK.units.map(u=>[u.id,u]));
 if(raw.positions!==undefined&&ok(haruRecord(raw.positions),'Invalid unit positions'))for(const[l,n]of Object.entries(raw.positions))if(ok(HARU_BOOK.levels.includes(l)&&haruCount(n,9),'Invalid unit position'))clean.positions[l]=n;
 if(raw.done!==undefined&&ok(haruRecord(raw.done)&&Object.keys(raw.done).length<=120,'Invalid unit completions'))for(const[id,done]of Object.entries(raw.done)){
  const u=units.get(id);if(ok(u&&Array.isArray(done)&&done.length<=u.lessons.length&&done.every(k=>u.lessons.some(l=>l.key===k)),'Invalid lesson completion'))clean.done[id]=[...new Set(done)];
 }
 if(raw.notes!==undefined&&ok(haruRecord(raw.notes)&&Object.keys(raw.notes).length<=240,'Invalid course notebook'))for(const[id,note]of Object.entries(raw.notes))if(ok(units.has(id.replace(/:project$/,''))&&haruText(note,5000),'Invalid course draft'))clean.notes[id]=note;
 if(raw.cards!==undefined&&ok(haruRecord(raw.cards)&&Object.keys(raw.cards).length<=3500,'Invalid course cards'))for(const[id,card]of Object.entries(raw.cards)){
  const match=/^([1-6][AB]\.u\d{2}):(\d{1,2})$/.exec(id),u=match&&units.get(match[1]);
  const valid=u&&Number(match[2])<u.words&&haruRecord(card)&&haruCount(card.stage,5)&&Number.isFinite(card.due)&&card.due>=0&&card.due<=8640000000000000;
  if(ok(valid,'Invalid course review card'))clean.cards[id]={stage:card.stage,due:card.due};
 }
 return clean;
}
function readHaruState(){
 try{const text=localStorage.getItem('haruKoreanV1');return sanitizeHaruState(text?parseHaruJSON(text):{})}catch{return sanitizeHaruState({})}
}
function validateHaruBackup(raw){return sanitizeHaruState(raw,true)}
function persistHaruState(){
 try{const text=JSON.stringify(state);if(text.length>HARU_BACKUP_MAX_BYTES)throw Error('Progress too large');localStorage.setItem('haruKoreanV1',text);return true}
 catch{notifyHaru('Progress could not be saved in this browser. Export a backup before closing Haru.');return false}
}
function haruActionIndex(el){const n=Number(el.dataset.index);return Number.isSafeInteger(n)&&n>=0&&n<=5000?n:null}
function haruCurrentStep(){return typeof session!=='undefined'&&session?.steps?.[session.i]}
const HARU_UI_ACTIONS=Object.freeze({
 'audio-check':()=>checkHaruAudio(), 'audio-browser':()=>useHaruBrowserVoice(), 'audio-stop':()=>stopHaruAudio(false),
 'book-open':el=>bookOpen(el.dataset.unit),
 'book-lesson':el=>bookStart(el.dataset.unit,el.dataset.lesson),
 'book-next':()=>bookNext(), 'book-prev':()=>bookPrev(), 'book-close':()=>bookClose(),
 'book-speak':el=>bookSpeak(el.dataset.value), 'book-save':el=>bookSaveCard(el.dataset.card),
 'book-answer':el=>{const i=haruActionIndex(el);if(i!==null)bookAnswer(i)},
 'book-check':()=>bookCheck(), 'book-reveal':()=>bookReveal(),
 'book-grade':el=>{if(['again','remembered'].includes(el.dataset.value))bookGrade(el.dataset.value)},
 'book-review':el=>bookReview(el.dataset.value), 'book-remove':el=>bookRemoveCard(el.dataset.card),
 'book-legacy':()=>bookLegacyReview(),
 start:el=>{const type=el.dataset.value;if(HARU_ACTIVITIES.has(type)||['review','due','mistake','checkpoint'].includes(type))start(type)},
 nav:el=>{if(['learn','courses','explore','review','progress','settings','about'].includes(el.dataset.value))navTo(el.dataset.value)},
 setLevel:el=>{if(HARU_LEVELS.has(el.dataset.value))setLevel(el.dataset.value)},
 openCourse:el=>{const n=haruActionIndex(el);if(HARU_LEVELS.has(el.dataset.value)&&n!==null&&chapterLibrary[el.dataset.value]?.[n])openCourse(el.dataset.value,n)},
 goChapter:el=>{const n=haruActionIndex(el);if(n!==null&&chapterLibrary[state.level]?.[n])goChapter(n)},
 reviewChapter:el=>{if(haruChapterIds().has(el.dataset.value))reviewChapter(el.dataset.value)},
 setSearch:el=>{if(['greetings','food','time','permission','memories','opinion','evidence'].includes(el.dataset.value))setSearch(el.dataset.value)},
 rateRecall:el=>{if(['again','remembered'].includes(el.dataset.value)&&haruCurrentStep()?.kind==='recall')rateRecall(el.dataset.value)},
 'import-backup':()=>document.querySelector('#import')?.click(),
 'bookmark-step':()=>{const t=haruCurrentStep();if(t&&haruWord(t.w))bookmark(...t.w)},
 'bookmark-current':()=>bookmark(...words(current())[0]),
 'bookmark-daily-word':()=>bookmark('꾸준히','consistently','매일 꾸준히 공부해요.','I study consistently every day.'),
 'speak-daily-word':()=>speak('꾸준히'),
 'test-audio':()=>speak('안녕하세요. 한국어를 공부해요.'),
 'speak-step-sentence':()=>{const t=haruCurrentStep();if(haruText(t?.sentence))speak(t.sentence)},
 'speak-step-word':()=>{const t=haruCurrentStep();if(t&&haruWord(t.w))speak(t.w[0])},
 'speak-current-word':()=>speak(words(current())[0][0]),
 'speak-saved-word':el=>{const n=haruActionIndex(el);if(n!==null&&state.saved[n])speak(state.saved[n][0])},
 'speak-chapter':()=>{if(session?.r)speak(chapterExamples(session.r).map(w=>w[2]).join(' '))},
 'use-hint':()=>{const t=haruCurrentStep();if(t)t.hintUsed=true},
 'finish-next':()=>{closeLesson();nextChapter()},
 'close-install-help':()=>document.querySelector('#install-help')?.close(),
 'check-installation':()=>{if(!document.querySelector('#install-help')?.open)showInstallHelp();checkInstallation()},
 applyUpdate:()=>applyUpdate(),checkBuilder:()=>{if(haruCurrentStep()?.kind==='builder')checkBuilder()},
 checkDialogue:el=>{const i=haruActionIndex(el);if(haruCurrentStep()?.kind==='dialogue'&&i!==null&&i<3)checkDialogue(i)},
 checkInstallation:()=>checkInstallation(),checkOffline:()=>checkOffline(),
 checkTyped:()=>{if(['cloze','translation','dictation'].includes(haruCurrentStep()?.kind))checkTyped()},
 closeLesson:()=>closeLesson(),exportData:()=>exportData(),finishSpeaking:()=>{if(haruCurrentStep()?.kind==='speaking')finishSpeaking()},
 finishWriting:()=>{if(haruCurrentStep()?.kind==='writing')finishWriting()},installHaru:()=>installHaru(),logStudy:()=>logStudy(),
 next:()=>{if(session&&session.i<session.steps.length)next()},nextChapter:()=>nextChapter(),
 resetTiles:()=>{if(haruCurrentStep()?.kind==='builder')resetTiles()},revealRecall:()=>{if(haruCurrentStep()?.kind==='recall')revealRecall()},
 saveLearnerName:()=>saveLearnerName(),showModel:()=>{if(['dictation','translation'].includes(haruCurrentStep()?.kind))showModel()},toggleShadow:()=>{if(haruCurrentStep()?.kind==='speaking')toggleShadow()},
 addTile:el=>{const t=haruCurrentStep(),i=haruActionIndex(el);if(t?.kind==='builder'&&i!==null&&i<t.sentence.split(/\s+/).length)addTile(i)},
 removeTile:el=>{const t=haruCurrentStep(),i=haruActionIndex(el);if(t?.kind==='builder'&&i!==null&&i<t.selection.length)removeTile(i)},
 answer:el=>{const t=haruCurrentStep(),i=haruActionIndex(el);if(['quiz','wordquiz'].includes(t?.kind)&&i!==null&&i<t.options.length)answer(i)},
 selectMatch:el=>{const t=haruCurrentStep(),i=haruActionIndex(el);if(t?.kind==='match'&&i!==null&&i<t.pairs.length)selectMatch(i)},
 matchMeaning:el=>{const t=haruCurrentStep(),i=haruActionIndex(el);if(t?.kind==='match'&&i!==null&&i<t.pairs.length)matchMeaning(i)},
 removeWord:el=>{const i=haruActionIndex(el);if(i!==null&&i<state.saved.length)removeWord(i)},
 listenSearch:el=>{const i=haruActionIndex(el);if(i!==null&&i<80)listenSearch(i)},saveSearch:el=>{const i=haruActionIndex(el);if(i!==null&&i<80)saveSearch(i)}
});
function runHaruAction(el){
 const name=el?.dataset?.action;if(!Object.hasOwn(HARU_UI_ACTIONS,name))return;
 try{HARU_UI_ACTIONS[name](el)}catch{notifyHaru('That action could not finish. Close the lesson and try again.')}
}
function haruChange(el){
 const value=el.value;
 switch(el.dataset.change){
  case'audio-mode':if(['local','browser'].includes(value))setHaruAudioMode(value);break;
  case'audio-voice':if(typeof value==='string'&&value.length<=300)setHaruAudioVoice(value);break;
  case'book-unit':bookOpen(value);break;
  case'book-level':if(HARU_LEVELS.has(value))setLevel(value);break;
  case'book-search-level':bookSearchLevel=value;bookSearchResults();break;
  case'book-search-type':bookSearchType=value;bookSearchResults();break;
  case'level':if(HARU_LEVELS.has(value))setLevel(value);break;
  case'chapter':{const n=Number(value);if(Number.isSafeInteger(n)&&n>=0&&chapterLibrary[state.level]?.[n])changeChapter(n);break}
  case'practice':if(value==='all'||HARU_ACTIVITIES.has(value))changePractice(value);break;
  case'goal':if([5,10,15,20,30].includes(Number(value))){state.goal=Number(value);save();render()}break;
  case'audio-rate':if([.65,.8,1].includes(Number(value))){state.audioRate=Number(value);save()}break;
  case'backup':importData(el.files?.[0]);break;
  case'search-level':if(value==='all'||HARU_LEVELS.has(value)){exploreLevel=value;updateSearch()}break;
  case'search-scope':if(['all','chapters','words'].includes(value)){exploreScope=value;updateSearch()}break;
 }
}
if(typeof document!=='undefined'&&typeof document.addEventListener==='function'){
 document.addEventListener('click',event=>{const el=event.target?.closest?.('[data-action]');if(el&&!el.disabled)runHaruAction(el)});
 document.addEventListener('change',event=>{const el=event.target;if(el?.dataset?.change)haruChange(el)});
 document.addEventListener('input',event=>{const el=event.target;if(el?.dataset?.input==='book-search'){bookSearchQuery=el.value.slice(0,200);bookSearchResults()}else if(el?.dataset?.input==='book-note'){bookSaveNote(el.value)}else if(el?.dataset?.input==='search'){exploreQuery=el.value.slice(0,200);updateSearch()}else if(el?.dataset?.input==='writing'&&session)saveDraft(el.value)});
 document.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing&&event.target?.dataset?.enter==='typed'){event.preventDefault();HARU_UI_ACTIONS.checkTyped()}});
 /* Meta CSP cannot provide frame-ancestors on this static host. This UI guard is additional protection. */
 document.addEventListener('DOMContentLoaded',()=>{if(window.top!==window.self){const p=document.createElement('p');p.textContent='Open Haru Korean directly in your browser to study. Embedded copies are disabled for privacy.';document.body.replaceChildren(p)}});
}
