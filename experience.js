/* Course navigation and learning tools. Existing progress identifiers stay stable. */
addFoundationLessons();
const levelGuide = [
 ['1A','First conversations','Read Hangul, greet people, introduce yourself, order food, and use basic particles.','Foundation'],
 ['1B','Everyday confidence','Describe routines, shop, make plans, talk about family, and get around.','Foundation'],
 ['2A','Connect your ideas','Talk about the past, express wishes, invite people, and ask for permission.','Elementary'],
 ['2B','Make yourself understood','Compare choices, explain reasons, describe experiences, and make preparations.','Elementary'],
 ['3A','Tell your story','Describe abilities, changes, intentions, experiences, and everyday situations.','Intermediate'],
 ['3B','Express who you are','Talk about memories, habits, comparisons, obligations, and personal qualities.','Intermediate'],
 ['4A','Explain your viewpoint','Discuss choices, contrast ideas, explain decisions, and support opinions.','Upper intermediate'],
 ['4B','Understand society','Talk about social change, trends, causes, and consequences.','Upper intermediate'],
 ['5A','Understand the nuance','Express intentions, viewpoints, expectations, and subtle differences.','Advanced'],
 ['5B','Build an argument','Evaluate evidence, qualify a claim, and present a balanced opinion.','Advanced'],
 ['6A','Work in Korean','Present findings, review plans, communicate professionally, and explain implications.','Advanced plus'],
 ['6B','Go beyond the textbook','Synthesize sources, evaluate interpretations, and use precise formal language.','Advanced plus']
];
function migrateExperience(){
 sanitizeCourseState();
 if(state.courseEdition!==4){state.level='1A';state.chapterByLevel['1A']=0;state.courseEdition=4;save()}
 if(!syllabus.some(r=>r[0]===state.level))state.level='1A';
 state.learnerName=typeof state.learnerName==='string'?state.learnerName.trim().slice(0,40):'';
 if(!state.checkpoints||typeof state.checkpoints!=='object'||Array.isArray(state.checkpoints))state.checkpoints={};
 for(const [l,v]of Object.entries(state.checkpoints))if(!levelGuide.some(x=>x[0]===l)&&l!=='Hangul'||!v||!Number.isInteger(v.score)||!Number.isInteger(v.total)||v.total<1||v.total>15||v.score<0||v.score>v.total||typeof v.passed!=='boolean')delete state.checkpoints[l];
}
const legacyRender=render;
let exploreQuery='',exploreScope='all',exploreLevel='all';
function navTo(nextTab){tab=nextTab;location.hash=nextTab;render();window.scrollTo({top:0,behavior:'smooth'})}
function openCourse(level,index=0,type){if(!chapterLibrary[level]?.[index])return;state.level=level;state.chapterByLevel[level]=index;state.practiceType='all';save();navTo('learn');if(type)start(type)}
function chapterCount(r){return activityCatalog.filter(a=>state.completed.includes(chapterId(r)+a[0])).length}
function levelPercent(level){let rows=chapterLibrary[level];return Math.round(rows.reduce((n,r)=>n+chapterCount(r),0)/(rows.length*activityCatalog.length)*100)}
function nextChapter(){let rows=chapterLibrary[state.level],i=state.chapterByLevel[state.level];if(i+1<rows.length)return openCourse(state.level,i+1);if(state.level==='Hangul')return openCourse('1A');let next=levelGuide.findIndex(x=>x[0]===state.level)+1;if(next<levelGuide.length)return openCourse(levelGuide[next][0]);navTo('courses')}
function renderExperience(){
 if(tab==='courses'){renderCourses();refreshHeader();return}
 if(tab==='explore'){renderExplore();refreshHeader();return}
 legacyRender();
 if(tab==='learn')enhanceLearn();
 if(tab==='progress')enhanceProgress();
 if(tab==='settings')enhanceSettings();
 refreshHeader();
}
render=renderExperience;
function refreshHeader(){
 const name=state.learnerName||'Korean learner';
 const profile=document.querySelector('#profile-name');if(profile)profile.textContent=name;
 const initial=document.querySelector('#profile-initial');if(initial)initial.textContent=Array.from(name)[0].toUpperCase();
 document.querySelectorAll('nav button').forEach(b=>{let active=b.dataset.tab===tab||(b.dataset.tab==='courses'&&tab==='explore');b.classList.toggle('active',active);b.setAttribute('aria-current',active?'page':'false')});
 $('#streak').textContent=streak()+' day streak';$('#xp').textContent=totalXP()+' XP';
 if(typeof updateInstallUI==='function')updateInstallUI();
}
function enhanceLearn(){
 let r=current(),level=state.level,chapter=state.chapterByLevel[level]||0,info=levelGuide.find(x=>x[0]===level),done=chapterCount(r);
 $('.hero .eyebrow').textContent=level==='Hangul'?'BEFORE LEVEL 1A':`${level} · CHAPTER ${chapter+1}`;
 $('.hero h2').textContent=r[1];$('.hero p').textContent=info?info[2]:'Meet the letters, combine the sounds, and read your first Korean words.';
 $('.hero .primary').textContent=done?'Continue this chapter':'Start this chapter';
 $('.welcome h1').textContent=state.learnerName?'안녕하세요, '+state.learnerName+'.':'안녕하세요!';
 $('.welcome p').textContent='Your Korean companion, from the first word to a confident conversation.';
 const context=document.createElement('div');context.className='course-context';context.innerHTML=`<span>${info?info[3]:'Alphabet foundations'}</span><span>${chapter+1} of ${chapterLibrary[level].length} chapters</span><span>${done} of ${activityCatalog.length} activities complete</span>`;$('.hero').append(context);
 const path=document.createElement('div');path.className='path-strip';path.setAttribute('aria-label','All Korean levels');path.innerHTML=levelGuide.map(([l])=>`<button class="${l===level?'selected':''}" data-action="openCourse" data-value="${enc(l)}" data-index="0" aria-label="Open level ${l}" ${l===level?'aria-current="step"':''}>${l}</button>`).join('');$('.section-title').before(path);
 const intro=document.createElement('div');intro.className='quick-tools';intro.innerHTML=`<button class="text-link" data-action="nav" data-value="courses">Explore every level</button><button class="text-link" data-action="nav" data-value="explore">Find a word or grammar point</button><button class="text-link" data-action="openCourse" data-value="Hangul" data-index="0">Learn Hangul</button>`;$('.hero').after(intro);
 const rail=document.querySelector('.rail');let last=rail.querySelector('.panel:last-child');last.innerHTML=`<span class="eyebrow">YOUR NEXT SMALL STEP</span><h3>${done===activityCatalog.length?'Ready for the next chapter?':'Study at your own pace'}</h3><p>Start at 1A or choose any level through 6B. Your progress stays saved when you switch.</p><button class="secondary" data-action="nextChapter">${chapter+1===chapterLibrary[level].length?'Explore the next level':'Open next chapter'}</button>`;
 const w=words(r)[0];let wordPanel=rail.querySelectorAll('.panel')[1];wordPanel.innerHTML=`<span class="eyebrow">A WORD FOR YOUR LEVEL</span><div class="word" lang="ko">${enc(w[0])}</div><p>${enc(w[1])}</p><button class="text-link" data-action="speak-current-word">Listen in Korean</button><div class="example"><b lang="ko">${enc(w[2])}</b><br><span class="muted">${enc(w[3])}</span></div><button class="text-link" data-action="bookmark-current">${state.saved.some(x=>x[0]===w[0])?'Saved to review':'Save this word'}</button>`;
 let jump=document.createElement('div');jump.className='chapter-jump panel';jump.innerHTML=`<div><h3>Keep your momentum</h3><p>Practice the current chapter in any order, then move forward when you feel ready.</p></div><button class="secondary" data-action="nextChapter">${chapter+1<chapterLibrary[level].length?'Next chapter':'Next level'}</button>`;$('.chapter-index').append(jump);
}
function renderCourses(){
 $('#app').innerHTML=`<div class="welcome"><span class="eyebrow">THE WHOLE JOURNEY</span><h1>Korean, from the beginning.</h1><p>Twelve levels. 180 chapters. Choose your starting point and build a daily habit.</p></div><div class="course-top"><div class="foundation-banner"><div class="foundation-mark" lang="ko">가</div><div><span class="eyebrow">NEW TO KOREAN?</span><h2>Start with Hangul</h2><p>Seven short chapters on sounds, syllable blocks, final consonants, and your first words.</p><button class="secondary" data-action="openCourse" data-value="Hangul" data-index="0">Open alphabet foundations</button></div></div><div class="search-banner"><h2>Looking for something?</h2><p>Search Korean words, English meanings, chapter topics, and grammar explanations.</p><button class="secondary" data-action="nav" data-value="explore">Open learning library</button></div></div><div class="level-grid">${levelGuide.map(([l,title,desc,band])=>{let pct=levelPercent(l),n=chapterLibrary[l].reduce((n,r)=>n+chapterCount(r),0);return `<article class="level-card ${state.level===l?'current-level':''}"><div class="level-card-top"><strong>${l}</strong><span>${band}</span></div><h2>${title}</h2><p>${desc}</p><div class="bar" role="progressbar" aria-label="Level ${l} progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div><small>${n} of 225 activities complete · 15 chapters</small><button class="${state.level===l?'primary':'secondary'}" data-action="openCourse" data-value="${enc(l)}" data-index="${state.chapterByLevel[l]||0}">${state.level===l?'Continue level':'Explore level'}</button></article>`}).join('')}</div><div class="panel course-about"><h2>One place for daily Korean</h2><p>Each chapter includes vocabulary, English grammar explanations, recall cards, matching, sentence building, listening, dictation, conversation choices, reading, speaking, writing, and quizzes. Review words when they are due and retry your mistakes.</p><p class="muted">Original learning materials organized in app level bands. These are companion lessons, with no official publisher or TOPIK equivalence. All levels stay open.</p></div>`;
}
function searchEntries(query,scope='all',level='all'){
 const q=query.trim().normalize('NFC').toLocaleLowerCase();if(!q)return[];const output=[];
 for(const [l,rows]of Object.entries(chapterLibrary)){if(level!=='all'&&level!==l)continue;rows.forEach((r,i)=>{
 if(['all','chapters'].includes(scope)&&[r[1],r[2],r[4]].join(' ').toLocaleLowerCase().includes(q))output.push({kind:'chapter',level:l,index:i,title:r[1],detail:r[4]});
 if(['all','words'].includes(scope))for(const w of words(r))if(w.join(' ').toLocaleLowerCase().includes(q))output.push({kind:'word',level:l,index:i,title:w[0],detail:w[1],w});
 });}return output;
}
function renderExplore(){
 $('#app').innerHTML=`<div class="welcome"><span class="eyebrow">YOUR LEARNING LIBRARY</span><h1>Find your next word.</h1><p>Search across all levels in Korean or English.</p></div><div class="panel search-controls"><label for="learning-search">Word, grammar, or topic</label><input id="learning-search" type="search" autocomplete="off" placeholder="Try hello, permission, memories, or 있어요" value="${enc(exploreQuery)}" data-input="search"><div class="search-filters"><div><label for="search-scope">Search in</label><select id="search-scope" data-change="search-scope">${[['all','Everything'],['chapters','Chapters and grammar'],['words','Vocabulary']].map(([v,t])=>`<option value="${v}" ${exploreScope===v?'selected':''}>${t}</option>`).join('')}</select></div><div><label for="search-level">Level</label><select id="search-level" data-change="search-level"><option value="all">Every level</option>${Object.keys(chapterLibrary).map(l=>`<option value="${l}" ${exploreLevel===l?'selected':''}>${l}</option>`).join('')}</select></div></div></div><div id="search-results" aria-live="polite"></div>`;updateSearch();
}
function updateSearch(){
 let found=searchEntries(exploreQuery,exploreScope,exploreLevel);$('#search-results').innerHTML=!exploreQuery.trim()?`<div class="search-suggestions"><h2>Where would you like to start?</h2>${['greetings','food','time','permission','memories','opinion','evidence'].map(q=>`<button class="secondary" data-action="setSearch" data-value="${enc(q)}">${q}</button>`).join('')}</div>`:`<p class="muted">${found.length} results${found.length>80?' · Showing the first 80. Narrow your search to see more.':''}</p>${found.slice(0,80).map((item,i)=>`<article class="panel search-result"><span class="eyebrow">${item.level} · CHAPTER ${item.index+1} · ${item.kind==='word'?'VOCABULARY':'GRAMMAR AND TOPIC'}</span><h2 ${item.kind==='word'?'lang="ko"':''}>${enc(item.title)}</h2><p>${enc(item.detail)}</p>${item.w?`<div class="example"><b lang="ko">${enc(item.w[2])}</b><br>${enc(item.w[3])}</div><button class="text-link" data-action="listenSearch" data-index="${i}">Listen</button> <button class="text-link" data-action="saveSearch" data-index="${i}">${state.saved.some(w=>w[0]===item.w[0])?'Saved':'Save word'}</button>`:''}<button class="secondary result-open" data-action="openCourse" data-value="${enc(item.level)}" data-index="${item.index}">Open chapter</button></article>`).join('')||'<div class="panel"><h2>No matching lessons yet</h2><p>Try a shorter word, an English meaning, or a related topic.</p></div>'}`;
}
function setSearch(q){exploreQuery=q;$('#learning-search').value=q;updateSearch()}
function listenSearch(i){let item=searchEntries(exploreQuery,exploreScope,exploreLevel)[i];if(item?.w)speak(item.w[0])}
function saveSearch(i){let item=searchEntries(exploreQuery,exploreScope,exploreLevel)[i];if(item?.w){if(!state.saved.some(w=>w[0]===item.w[0]))state.saved.push([...item.w]);enrollWord(item.w,chapterLibrary[item.level][item.index]);save();updateSearch()}}
function enhanceProgress(){let panel=document.createElement('section');panel.className='panel';panel.innerHTML=`<h2>Your course journey</h2><p class="muted">Completion records practice, rather than a proficiency certificate.</p><div class="course-progress">${levelGuide.map(([l,t])=>`<button class="progress-level" data-action="openCourse" data-value="${enc(l)}" data-index="${state.chapterByLevel[l]||0}"><b>${l}</b><span>${t}</span><span>${levelPercent(l)}%</span></button>`).join('')}</div>`;$('.stats').after(panel)}
function enhanceSettings(){
 const privacy=document.createElement('section');privacy.className='panel';privacy.innerHTML=`<h2>Your privacy</h2><p>Your optional nickname, study history, saved words, and writing stay in this browser. Haru has no account database, analytics scripts, or tracking ads.</p><p>Browser storage and exported backups are not encrypted by Haru. Use a nickname and avoid putting passwords, identity numbers, financial details, or confidential work in your notes.</p><p>Korean audio uses device voices by default. You can explicitly enable a browser Korean voice, which may send selected text to your speech provider over the internet. Haru does not read your writing drafts aloud. Your browser or operating system controls the voice service. GitHub, the website host, receives normal web requests and can log IP addresses.</p><p><a href="privacy.html">Read the full privacy policy</a></p>`;$('.welcome').after(privacy);
 const profile=document.createElement('section');profile.className='panel';profile.innerHTML=`<h2>Your learning profile</h2><label for="learner-name">What should Haru call you?</label><input id="learner-name" type="text" maxlength="40" autocomplete="nickname" value="${enc(state.learnerName||'')}" placeholder="Your name, optional"><p><button class="secondary" data-action="saveLearnerName">Save name</button></p><p class="muted">Your name and study progress stay in this browser.</p>`;$('.welcome').after(profile);
 const migration=document.createElement('section');migration.className='panel migration-panel';migration.innerHTML=`<h2>Bring your progress with you</h2><p>Already studied with the earlier Haru app? Open its Settings and choose Export backup. Then import that backup here to restore your saved words, writing, XP, and completed lessons.</p><p><a class="text-link" href="https://haru-korean-veerendra.exactpalm11.chatgpt.site/#settings" target="_blank" rel="noopener noreferrer">Open the earlier app’s backup settings</a></p><button class="secondary" data-action="import-backup">Import progress backup</button><p class="muted">A new website address has its own browser storage. Your old app keeps its existing progress until you choose to move it.</p>`;profile.after(migration);
 const panel=document.createElement('section');panel.className='panel install-panel';panel.innerHTML=`<span class="eyebrow">TAKE HARU WITH YOU</span><h2>Install Haru Korean</h2><p>Add Haru to your phone or desktop for a dedicated app window. Written lessons and practice can work offline once downloaded. Audio depends on your device’s Korean voice.</p><div class="actions"><button class="primary" data-install data-action="installHaru">Install app</button><button class="secondary" data-action="check-installation">Check installation</button><button class="secondary" data-action="checkOffline">Check offline access</button></div><p class="muted" id="offline-detail">Preparing offline lessons…</p><p class="muted">Progress stays on this device. Export your backup here and import it on another device when needed. iPhone apps may keep separate browser storage; keep a backup before installing.</p></section>`;$('.welcome').after(panel);if(typeof checkOffline==='function')checkOffline();
 let audio=document.createElement('section');audio.className='panel';audio.innerHTML=`<h2>Listening at your pace</h2><label for="audio-rate">Korean audio speed</label><select id="audio-rate" data-change="audio-rate">${[[.65,'Slow'],[.8,'Comfortable'],[1,'Natural']].map(([v,t])=>`<option value="${v}" ${Number(state.audioRate||.8)===v?'selected':''}>${t}</option>`).join('')}</select><p class="muted">Korean audio uses device voices by default. If Android does not list a working Korean device voice, install Korean voice data or explicitly enable the browser Korean voice below. Browser speech may use the internet. Speaking activities use self checks.</p><button class="secondary" data-action="test-audio">Test Korean voice</button><div id="haru-audio-settings"></div></section>`;$('.install-panel').after(audio);
}
function initNavigation(){
 document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>navTo(b.dataset.tab));
 window.addEventListener('hashchange',()=>{let t=location.hash.slice(1);if(['learn','courses','explore','review','progress','settings','about'].includes(t)&&tab!==t){tab=t;render()}});
 let requested=location.hash.slice(1);if(['learn','courses','explore','review','progress','settings','about'].includes(requested))tab=requested;
}
migrateExperience();initNavigation();render();

const learningStart=start;
start=function(type){
 if(type==='checkpoint'){
  const rows=chapterLibrary[state.level];
  const chosen=[0,Math.floor(rows.length*.2),Math.floor(rows.length*.4),Math.floor(rows.length*.6),rows.length-1];
  return launch('checkpoint',current(),[...new Set(chosen)].map(i=>({kind:'quiz',r:rows[i]})));
 }
 return learningStart(type);
};
const learnEnhancement=enhanceLearn;
enhanceLearn=function(){learnEnhancement();let section=document.createElement('div');section.className='panel checkpoint-panel';let score=state.checkpoints?.[state.level];section.innerHTML=`<div><span class="eyebrow">PUT IT TOGETHER</span><h3>${state.level} level check</h3><p>Five questions from across this level. Use the result to choose what to revisit.</p>${score?`<p class="muted">Last check: ${score.score} / ${score.total}${score.passed?' · Ready to explore further':''}</p>`:''}</div><button class="secondary" data-action="start" data-value="checkpoint">Try the level check</button>`;$('.chapter-index').append(section)};
render();

function saveLearnerName(){state.learnerName=document.querySelector("#learner-name").value.trim().slice(0,40);save();render()}
