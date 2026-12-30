'use strict';
// Match MacroTap: lock page-scale gestures in the installed PWA, while
// preserving browser accessibility zoom and ordinary vertical scrolling.
const LIFTTAP_STANDALONE = (window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true);
if (LIFTTAP_STANDALONE) {
  document.documentElement.classList.add('lifttap-standalone-lock');
  for (const name of ['gesturestart','gesturechange']) {
    document.addEventListener(name, e => e.preventDefault(), {passive:false});
  }
  document.addEventListener('touchmove', e => {
    if (e.touches.length > 1 && e.cancelable) e.preventDefault();
  }, {passive:false});
  document.addEventListener('dblclick', e => {
    if (e.cancelable) e.preventDefault();
  }, {passive:false});
}
const VERSION='1.3.3', $=s=>document.querySelector(s), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={more:'<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',scan:'<path d="M4 8V4h4m8 0h4v4m0 8v4h-4m-8 0H4v-4M4 12h16"/>',history:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',profiles:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v2"/>',settings:'<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"/><path d="M10.5 2h3l.6 2.4 1.5.9 2.4-.7 2.1 2.1-.7 2.4.9 1.5 2.2.6v3l-2.2.6-.9 1.5.7 2.4-2.1 2.1-2.4-.7-1.5.9-.6 2.1h-3l-.6-2.1-1.5-.9-2.4.7-2.1-2.1.7-2.4-.9-1.5-2.2-.6v-3l2.2-.6.9-1.5-.7-2.4 2.1-2.1 2.4.7 1.5-.9.6-2.4Z"/>',dumbbell:'<path d="M2 10v4m3-7v10m3-12v14m8-14v14m3-12v10m3-7v4M8 12h8"/>',image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 7"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',plus:'<path d="M12 5v14M5 12h14"/>',chevron:'<path d="m9 18 6-6-6-6"/>',back:'<path d="m15 18-6-6 6-6"/>',check:'<path d="m4 12 5 5L20 6"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',edit:'<path d="m4 16-1 5 5-1L20 8l-4-4zM14 6l4 4"/>',trash:'<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',chart:'<path d="M4 20V4m0 16h17M8 15l4-4 3 2 5-7"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',camera:'<path d="M3 7h4l2-3h6l2 3h4v14H3z"/><circle cx="12" cy="13" r="4"/>'};
Object.assign(paths,{
 flame:'<path d="M12 2c1 5 5 6 5 11a5 5 0 0 1-10 0c0-3 2-5 5-11Z"/><path d="M12 13c-1 2-2 3 0 6"/>',
 heart:'<path d="M20 8c0 4-8 10-8 10S4 12 4 8c0-4 5-5 8-1 3-4 8-3 8 1Z"/>',
 pulse:'<path d="M2 12h4l3-7 4 14 3-7h6"/>',
 layers:'<path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/>',
 repeat:'<path d="m18 3 4 4-4 4M22 7H7a4 4 0 0 0-4 4m3 10-4-4 4-4M2 17h15a4 4 0 0 0 4-4"/>'
});
const ico=(n,cl='')=>`<svg class="icon ${cl}" viewBox="0 0 24 24" aria-hidden="true">${paths[n]||paths.info}</svg>`;
const defaultSettings={sets:3,reps:10,unit:'lb',duplicates:true,endpoint:'',token:'',profiles:[{id:'coco',name:'Coco'},{id:'briggles',name:'Briggles'}]};
let db,settings=structuredClone(defaultSettings),records=[],page='home',draft=null,selectedProfile='all',editorProfile='coco',historyProfile='all',selectedDate='',month=new Date(),detailId=null,scanPhoto='',scanStatus='',scanBusy=false,progressExercise='',progressProfile='coco';
const tabs=[['home','Home'],['scan','Scan'],['history','History'],['profiles','Profiles'],['settings','More']];
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const localDate=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const localTime=(d=new Date())=>`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
const dateObj=s=>new Date(s+'T12:00:00'), fmtDate=s=>dateObj(s).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}), fmtTime=s=>{const [h,m]=s.split(':').map(Number);const d=new Date();d.setHours(h,m,0,0);return d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})};
const fmt=n=>Number(n).toLocaleString(undefined,{maximumFractionDigits:2});
const profileName=id=>settings.profiles.find(p=>p.id===id)?.name||id;
const participants=r=>Object.keys(r.people||{}).filter(id=>r.people[id].length).map(profileName).join(' + ')||'No profiles';
const sortRecords=()=>records.sort((a,b)=>(b.date+'T'+b.time).localeCompare(a.date+'T'+a.time));
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open('LiftTap',1);req.onupgradeneeded=()=>{req.result.createObjectStore('data')};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function getData(){return new Promise((resolve,reject)=>{const t=db.transaction('data').objectStore('data').get('state');t.onsuccess=()=>resolve(t.result);t.onerror=()=>reject(t.error)})}
let pendingWrites=0;function saveData(){pendingWrites++;return new Promise((resolve,reject)=>{const t=db.transaction('data','readwrite');t.objectStore('data').put({settings,records,syncState},'state');t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)}).finally(()=>{pendingWrites--})}
let toastTimer;function toast(msg){const el=$('#toast');el.textContent=msg;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3500)}
function navTo(p){if(page==='editor'&&draft&&!confirm('Discard unsaved changes?'))return;draft=null;if(p==='planner'&&page!=='planner')planOverride=null;page=p;render();window.scrollTo(0,0)}
function btn(label,action,icon='',cls='',attrs=''){return `<button type="button" class="btn ${cls}" data-action="${action}" ${attrs}>${icon?ico(icon):''}${esc(label)}</button>`}
function empty(title,detail){return `<div class="empty">${ico('dumbbell')}<h3>${esc(title)}</h3><p>${esc(detail)}</p></div>`}
function notice(msg,warn=false){return `<div class="notice ${warn?'warn':''}">${ico('info')}<span>${esc(msg)}</span></div>`}
function section(title,content,extra=''){return `<section class="section"><div class="section-head"><h2>${esc(title)}</h2>${extra}</div>${content}</section>`}
function profileSwitch(value,action,all=false){return `<div class="seg">${(all?[{id:'all',name:'Everyone'},...settings.profiles]:settings.profiles).map(p=>`<button class="${value===p.id?'active':''}" data-action="${action}" data-id="${esc(p.id)}">${esc(p.name)}</button>`).join('')}</div>`}
function historyRows(list){return list.length?`<div class="card">${list.map(r=>{const d=dateObj(r.date);return `<button class="history-item" data-action="detail" data-id="${esc(r.id)}"><span class="datebox">${d.toLocaleDateString(undefined,{month:'short'}).toUpperCase()}<b>${d.getDate()}</b></span><span class="grow"><strong>${esc(r.title)}</strong><small>${esc(participants(r))} · ${fmtTime(r.time)}</small>${r.photo?`<small>${ico('image')} Photo attached</small>`:''}${r.demo?'<small>Example workout</small>':''}</span>${ico('chevron')}</button>`}).join('')}</div>`:empty('No workouts logged','Your saved workouts will appear here.')}

// Read-only workout planner: the most recent real session for each profile,
// in the selected workout category. Never copy another profile's weights.
const planDays=[
 {day:'Mon',label:'Chest & Triceps',category:'Chest & Triceps'},
 {day:'Tue',label:'Back & Biceps',category:'Back & Biceps'},
 {day:'Wed',label:'Legs',category:'Legs'},
 {day:'Thu',label:'Shoulders & Core',category:'Shoulders & Core'},
 {day:'Fri',label:'Hypertrophy Day',category:'Full Body & Glutes'}
];
let planOverride=null,planProfile='all',planRenderedDate='';
function scheduledPlanIndex(today){const day=today.getDay();return day>=1&&day<=5?day-1:0}
function latestPlanSession(source,profileId,category,today){
 const cutoff=localDate(today)+'T'+localTime(today);
 return source.filter(r=>!r.demo&&r.date+'T'+r.time<=cutoff&&workoutDay(r.title)===category&&Array.isArray(r.people?.[profileId])&&r.people[profileId].length)
 .sort((a,b)=>(b.date+'T'+b.time).localeCompare(a.date+'T'+a.time))[0]||null;
}
function planSetText(s,unit){
 const w=s.weight===''||s.weight==null?'—':fmt(s.weight)+' '+unit;
 const reps=s.reps===''||s.reps==null?'—':fmt(s.reps);
 return w+' × '+reps;
}
function planExerciseHTML(e,unit){
 return '<div class="plan-exercise"><strong>'+esc(e.name)+'</strong>'+(e.notes?'<small>'+esc(e.notes)+'</small>':'')+
 '<div class="plan-sets">'+(e.sets||[]).map((s,i)=>'<span class="plan-set"><small>Set '+(i+1)+'</small><b>'+esc(planSetText(s,unit))+'</b></span>').join('')+'</div></div>';
}
function syncPlanDate(today){const date=localDate(today);if(planRenderedDate!==date){planOverride=null;planRenderedDate=date}return date}
function workoutPlan(today){
 const date=syncPlanDate(today);
 const automatic=scheduledPlanIndex(today),idx=planOverride??automatic,plan=planDays[idx],weekend=today.getDay()===0||today.getDay()===6;
 if(planProfile!=='all'&&!settings.profiles.some(p=>p.id===planProfile))planProfile='all';
 const profiles=settings.profiles.filter(p=>planProfile==='all'||p.id===planProfile);
 const heading=idx!==automatic?'Selected workout':weekend?'Next scheduled workout · Monday':"Today's scheduled workout";
 const sections=profiles.map(p=>{
  const r=latestPlanSession(records,p.id,plan.category,today);
  if(!r)return '<div class="plan-person"><h3>'+esc(p.name)+'</h3><p class="muted">No previous '+esc(plan.label)+' workout logged for this profile. Save a workout to build this reference.</p></div>';
  return '<div class="plan-person"><div class="row between"><h3>'+esc(p.name)+'</h3><span class="tag">'+(r.date===date?'Logged today':'Last workout')+'</span></div><p class="muted">'+esc(fmtDate(r.date))+' · '+esc(r.title)+' · '+esc(fmtTime(r.time))+'</p>'+
  r.people[p.id].map(e=>planExerciseHTML(e,r.unit)).join('')+
  '<button class="linkbtn" data-action="detail" data-id="'+esc(r.id)+'">View saved workout</button></div>';
 }).join('');
 return '<section class="card plan-card" aria-label="Suggested workout"><p class="plan-kicker">'+esc(heading)+'</p><h2>'+esc(plan.label)+'</h2>'+
 '<div class="seg plan-days" aria-label="Choose workout day">'+planDays.map((d,i)=>'<button type="button" data-action="plan-day" data-id="'+i+'" class="'+(idx===i?'active':'')+'" aria-pressed="'+(idx===i)+'" aria-label="'+esc(d.day+' '+d.label)+'">'+d.day+'</button>').join('')+'</div>'+
 '<p class="muted">Use your last recorded exercises and weights to fill out the board. Each profile has its own history.</p>'+
 profileSwitch(planProfile,'plan-profile',true)+sections+
 '<p class="muted plan-footer">Reference only. Adjust weights as needed, then scan and save the actual workout. Missing weights or reps are shown as —.</p></section>';
}
function planShortcut(today){
 syncPlanDate(today);
 const idx=scheduledPlanIndex(today),plan=planDays[idx],weekend=today.getDay()===0||today.getDay()===6;
 return '<button type="button" class="hero plan-shortcut" data-action="nav" data-id="planner" aria-label="Working out today? Open workout planner">'+ico('dumbbell','watermark')+
 '<span class="date">'+esc(today.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}))+'</span>'+
 '<span class="row between"><span class="plan-shortcut-title">Working out today?</span>'+ico('chevron','plan-arrow')+'</span>'+
 '<span class="plan-shortcut-sub">'+(weekend?'Next: ':'Today: ')+esc(plan.label)+' · View workout</span></button>';
}
function planner(){
 return '<div class="row between planner-heading"><h1>Workout planner</h1>'+btn('Home','nav','back','small','data-id="home"')+'</div>'+
 '<p class="muted">Choose a workout day and reference your last session.</p>'+
 '<div class="grid2 planner-actions">'+btn('Scan Workout','camera','scan','primary')+btn('Upload Photo','upload','image')+'</div>'+
 workoutPlan(new Date())+
 '<div class="card stack">'+btn('Scan completed workout','camera','camera','primary full')+btn('Back to Home','nav','back','outline full','data-id="home"')+'</div>';
}
function refreshPlanDate(){if(!document.hidden&&['home','planner'].includes(page)&&planRenderedDate!==localDate())render()}
window.addEventListener('focus',refreshPlanDate);
document.addEventListener('visibilitychange',refreshPlanDate);
window.addEventListener('pageshow',refreshPlanDate);

function home(){const today=new Date(),monday=new Date(today);monday.setDate(today.getDate()-((today.getDay()+6)%7));const real=records.filter(r=>!r.demo),week=real.filter(r=>r.date>=localDate(monday)&&r.date<=localDate(today)),last=real.find(r=>r.photo);return `${planShortcut(today)}<div class="card actions-card plan-log-actions">${btn('Scan Workout','camera','scan','primary full')}${btn('Upload Photo','upload','image','full')}</div>${section('Workout profiles',`<div class="grid2">${settings.profiles.map(p=>`<button class="profile" data-action="open-profile" data-id="${esc(p.id)}">${ico('user')}<div class="row between"><strong>${esc(p.name)}</strong>${ico('chevron')}</div><small>${real.filter(r=>r.people[p.id]?.length).length} workouts logged</small></button>`).join('')}</div>`)}${section('Your training',`<div class="grid3"><div class="card stat">${ico('calendar')}<small>This week</small><strong>${week.length}</strong><small>workouts</small></div><div class="card stat">${ico('dumbbell')}<small>Workouts logged</small><strong>${real.length}</strong><small>total sessions</small></div><div class="card stat">${ico('image')}<small>Last photo</small><strong style="font-size:17px">${last?esc(fmtDate(last.date).replace(/, \d{4}/,'')):'—'}</strong><small>${last?fmtTime(last.time):'No scans yet'}</small></div></div>${notice(`Default: ${settings.sets} sets × ${settings.reps} reps`)}`)}${section('Recent workouts',historyRows(records.slice(0,3)),`<button class="linkbtn" data-action="nav" data-id="history">View all</button>`)}${btn('Log manually','manual','plus','outline full')}`}
function scan(){return `<h1>Scan workout</h1><p class="muted">Photograph the board after your workout. Review before saving.</p><div class="card stack">${scanPhoto?`<img class="photo" src="${esc(scanPhoto)}" alt="Whiteboard to log">`:''}${btn('Take Photo','camera','camera','primary full')}${btn('Upload Photo','upload','image','full')}${scanPhoto?btn(scanBusy?'Reading whiteboard…':'Read whiteboard','recognize','scan','primary full',scanBusy?'disabled':''):''}${scanBusy?'<div class="row"><span class="spinner"></span>Reading image…</div>':''}${scanStatus?notice(scanStatus,true):''}${!settings.endpoint?notice('Live AI scanning is not connected yet. You can attach a photo and enter the sets manually, or try a sample scan.'):''}${btn(scanPhoto?'Enter workout from photo':'Log workout manually','manual','edit','outline full')}</div>${section('Try it out',`<div class="card"><h3>Sample whiteboard review</h3><p class="muted">Explore how the back & biceps whiteboard will look after recognition. Sample only; not an actual AI scan.</p>${btn('Open sample review','demo','scan','full')}</div>`)}`}
function blankExercise(name=''){return {name,notes:'',sets:Array.from({length:settings.sets},()=>({weight:'',reps:settings.reps}))}}
function newDraft(photo='',title=''){return {id:uid(),title,date:localDate(),time:localTime(),unit:settings.unit,photo,notes:'',people:Object.fromEntries(settings.profiles.map(p=>[p.id,[]])),warnings:[],demo:false}}
function beginManual(photo=''){draft=newDraft(photo);editorProfile=settings.profiles[0].id;draft.people[editorProfile]=[blankExercise()];page='editor';render();window.scrollTo(0,0)}
function sample(){draft=newDraft('','Back & Biceps');draft.demo=true;const rows=[['Lat pulldown','',[340,360,380],[130,140,150]],['Seated rows','',[340,360,380],[130,140,150]],['Chest-supported rows','Bench 30°',[75,80,85],[22.5,25,30]],['Cable bicep curl','',[130,150,160],[40,50,55]],['Seated incline curl','Bench 50°',[35,40,45],[17.5,17.5,17.5]],['Hammer curl','',[35,40,45],[17.5,17.5,17.5]]];settings.profiles.slice(0,2).forEach((p,i)=>draft.people[p.id]=rows.map(r=>({name:r[0],notes:r[1],sets:r[2+i].map(weight=>({weight,reps:settings.reps}))})));editorProfile=settings.profiles[0].id;page='editor';render();window.scrollTo(0,0)}
const field=(label,key,val,type='text',extra='')=>`<label class="field">${label}<input type="${type}" data-field="${key}" value="${esc(val)}" ${extra}></label>`;
function editor(){const exercises=draft.people[editorProfile]||[],existingNames=[...new Set(exerciseCatalog().values())].sort((a,b)=>a.localeCompare(b));return `<div class="row between"><h1>${draft.demo?'Sample review':draft.photo?'Workout review':'Edit workout'}</h1>${btn('Cancel','cancel','x','small')}</div>${draft.demo?notice('Sample extracted data from your reference board. Saving creates a clearly marked example, excluded from progress and dashboard totals.'):''}${draft.photo?`<div class="card"><img class="photo" src="${esc(draft.photo)}" alt="Saved workout whiteboard"></div>`:''}${draft.warnings?.map(w=>notice(w,true)).join('')||''}<div class="card stack">${field('Workout name','title',draft.title,'text','placeholder="e.g. Back & Biceps" maxlength="100"')}<div class="field-row">${field('Date','date',draft.date,'date')}${field('Time','time',draft.time,'time')}</div><label class="field">Weight unit<select data-field="unit"><option value="lb" ${draft.unit==='lb'?'selected':''}>Pounds (lb)</option><option value="kg" ${draft.unit==='kg'?'selected':''}>Kilograms (kg)</option></select></label>${field('Workout notes','notes',draft.notes,'text','placeholder="Optional"')}</div>${profileSwitch(editorProfile,'editor-profile')}<p class="muted">${esc(profileName(editorProfile))} · ${exercises.length} exercises · ${settings.reps} default reps</p>${exercises.map((e,i)=>`<div class="exercise"><div class="exercise-title"><input aria-label="Exercise name" placeholder="Exercise name" data-e="${i}" data-k="name" list="exercise-name-options" value="${esc(e.name)}"><button class="xbtn" aria-label="Remove exercise" data-action="remove-exercise" data-i="${i}">${ico('trash')}</button></div><label class="field" style="margin-top:8px">Equipment / notes<input placeholder="e.g. Bench 30° or dumbbells" data-e="${i}" data-k="notes" value="${esc(e.notes)}"></label><div class="sets"><div class="setrow head"><span>Set</span><span>Weight (${draft.unit})</span><span>Reps</span><span></span></div>${e.sets.map((s,j)=>`<div class="setrow"><small>${j+1}</small>${['weight','reps'].map(k=>`<input aria-label="Set ${j+1} ${k}" data-e="${i}" data-s="${j}" data-k="${k}" type="number" ${k==='weight'?'step="any" min="0"':'step="1" min="0"'} placeholder="${k==='weight'?'BW / —':'—'}" value="${esc(s[k])}">`).join('')}<button class="xbtn" aria-label="Remove set" data-action="remove-set" data-i="${i}" data-j="${j}">${ico('x')}</button></div>`).join('')}</div>${btn('Add set','add-set','plus','small full',`data-i="${i}"`)}</div>`).join('')}<datalist id="exercise-name-options">${existingNames.map(n=>`<option value="${esc(n)}"></option>`).join('')}</datalist>${btn('Add exercise','add-exercise','plus','outline full')}${exercises.length&&settings.profiles.some(p=>p.id!==editorProfile)?btn('Copy exercise names to other profile','copy-exercises','profiles','full'):''}<div class="sticky-actions">${btn('Save Workout','save','check','primary')}</div><p class="muted" style="margin-top:9px">Review both profiles before saving. Blank weights remain unrecorded, not zero.</p>`}
function calendar(){const y=month.getFullYear(),m=month.getMonth(),first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate();const list=records.filter(r=>historyProfile==='all'||r.people[historyProfile]?.length),dates=new Set(list.map(r=>r.date));return `<div class="card"><div class="row between">${btn('','prev-month','back','small')}<h3>${month.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</h3>${btn('','next-month','chevron','small')}</div><div class="calendar">${['S','M','T','W','T','F','S'].map(d=>`<span class="weekday">${d}</span>`).join('')}${Array.from({length:first},()=>'<span class="blank"></span>').join('')}${Array.from({length:days},(_,i)=>{const d=localDate(new Date(y,m,i+1));return `<button data-action="date-filter" data-id="${d}" class="${dates.has(d)?'logged':''} ${selectedDate===d?'selected':''}" aria-label="${fmtDate(d)}">${i+1}</button>`}).join('')}</div></div>`}
function history(){const list=records.filter(r=>(historyProfile==='all'||r.people[historyProfile]?.length)&&(!selectedDate||r.date===selectedDate));return `<h1>Workout history</h1>${profileSwitch(historyProfile,'history-profile',true)}${calendar()}${section(selectedDate?fmtDate(selectedDate):'All workouts',historyRows(list),selectedDate?'<button class="linkbtn" data-action="clear-date">Clear date</button>':'')}${btn('Log a workout','manual-history','plus','outline full')}`}
function volume(e){return e.sets.reduce((a,s)=>a+(s.weight!==''&&s.weight!=null&&s.reps!==''&&s.reps!=null?Number(s.weight)*Number(s.reps):0),0)}
function detail(){const r=records.find(x=>x.id===detailId);if(!r){page='history';return history()}const ids=settings.profiles.filter(p=>r.people[p.id]?.length);if(!settings.profiles.some(p=>p.id===selectedProfile))selectedProfile=ids[0]?.id||settings.profiles[0].id;return `<div class="row between workout-detail-heading"><h1>${esc(r.title)}</h1>${btn('Edit','edit','edit','small')}</div><p class="muted workout-detail-date">${fmtDate(r.date)} · ${fmtTime(r.time)} · ${esc(participants(r))}</p>${r.demo?notice('Example workout — excluded from progress'):''}${profileSwitch(selectedProfile,'detail-profile')}${garminDetail(r,selectedProfile)}${(r.people[selectedProfile]||[]).map(e=>`<div class="card workout-exercise"><h2>${esc(e.name)}</h2>${e.notes?`<p class="muted">${esc(e.notes)}</p>`:''}${e.sets.map((s,i)=>`<div class="summary-row"><span>Set ${i+1}</span><strong>${s.weight===''||s.weight==null?'—':fmt(s.weight)+' '+esc(r.unit)} × ${s.reps===''||s.reps==null?'—':fmt(s.reps)}</strong></div>`).join('')}<div class="notice">${ico('chart')}<span>Recorded load × reps: <strong>${fmt(volume(e))} ${esc(r.unit)}</strong></span></div></div>`).join('')||empty('No sets for this profile','Switch profiles or edit this workout.')}${r.notes?`<div class="card"><h3>Notes</h3><p>${esc(r.notes)}</p></div>`:''}${r.photo?`<div class="card"><h3>Saved photo</h3><img class="photo" src="${esc(r.photo)}" alt="Saved whiteboard"></div>`:''}${btn('Delete workout','delete','trash','danger full')}`}
function profiles(){return `<h1>Profiles & progress</h1><p class="muted">Individual logs, shared workout sessions.</p>${settings.profiles.map(p=>`<div class="card"><div class="row between"><h2>${ico('user')} ${esc(p.name)}</h2><span class="tag">${records.filter(r=>!r.demo&&r.people[p.id]?.length).length} workouts</span></div>${btn('View workout history','open-profile','history','full',`data-id="${esc(p.id)}"`)}${btn('View progress','progress','chart','outline full',`data-id="${esc(p.id)}"`)}</div>`).join('')}`}

/* Conservative exercise identity: never guess across equipment, grip, angle or unilateral variants. */
function baseExerciseKey(name){
 let k=String(name||'').toLowerCase().normalize('NFKC').replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim()
 .replace(/\bdb\b/g,'dumbbell').replace(/\bbb\b/g,'barbell')
 .replace(/\btricep\b/g,'triceps').replace(/\bbicep\b/g,'biceps')
 .replace(/\bpush downs?\b/g,'pushdown').replace(/\bpull downs?\b/g,'pulldown')
 .replace(/\bpushdowns\b/g,'pushdown').replace(/\bpulldowns\b/g,'pulldown')
 .replace(/\b(rows|presses|curls|raises|extensions|flyes|flies|squats|deadlifts|lunges|crunches|thrusts|shrugs|kickbacks|rollers|twists|dips)\b/g,m=>({presses:'press',flyes:'fly',flies:'fly'}[m]||m.slice(0,-1)));
 if(/^(seated cable row|cable seated row|cable row)$/.test(k))return 'cable row';
 if(/^(dumbbell bench|dumbbell bench press)$/.test(k))return 'dumbbell bench press';
 if(/^(barbell bench|barbell bench press)$/.test(k))return 'barbell bench press';
 if(/^(lat pulldown|lat pull down)$/.test(k))return 'lat pulldown';
 if(k.split(' ').sort().join(' ')==='pushdown rope triceps')return 'rope triceps pushdown';
 if(k.split(' ').sort().join(' ')==='cable pushdown rope triceps')return 'rope triceps pushdown';
 if(k.split(' ').sort().join(' ')==='pushdown triceps')return 'triceps pushdown';
 return k;
}
function exerciseKey(name,aliases=settings.exerciseAliases||{}){
 let k=baseExerciseKey(name),seen=new Set();
 while(k&&!seen.has(k)&&Object.prototype.hasOwnProperty.call(aliases,'ex:'+k)){seen.add(k);const next=baseExerciseKey(aliases['ex:'+k]);if(!next||next===k||seen.has(next))break;k=next}
 return k;
}
function exerciseCatalog(source=records,aliases=settings.exerciseAliases||{}){
 const groups=new Map();
 for(const r of source){if(r.demo)continue;for(const es of Object.values(r.people||{}))for(const e of es){
  const name=String(e.name||'').trim(),key=exerciseKey(name,aliases);if(!key)continue;
  if(!groups.has(key))groups.set(key,new Map());const counts=groups.get(key);counts.set(name,(counts.get(name)||0)+1);
 }}
 return new Map([...groups].map(([k,counts])=>[k,[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])|| (a[0]<b[0]?-1:1))[0][0]]));
}
function matchedExerciseName(name,catalog=exerciseCatalog()){
 const raw=String(name||'').trim(),key=exerciseKey(raw);
 const preferred=catalog.get(key);if(preferred)return preferred;
 const aliases=settings.exerciseAliases||{},seen=new Set();let current=raw;
 while(Object.prototype.hasOwnProperty.call(aliases,'ex:'+baseExerciseKey(current))&&!seen.has(baseExerciseKey(current))){
  seen.add(baseExerciseKey(current));current=String(aliases['ex:'+baseExerciseKey(current)]||current);
 }
 return current;
}

/* Conservative name matching: exact normalized keys can be reused automatically;
   uncertain matches are suggestions only. Never compare weight or rep values. */
function exercisePair(a,b){return JSON.stringify([a,b].sort())}
function nameDistance(a,b){
 let row=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));row=next}
 return row[b.length];
}
function exerciseSimilarity(a,b){
 if(!a||!b||a===b)return 0;
 const aa=a.split(' '),bb=b.split(' '),as=new Set(aa),bs=new Set(bb);
 const common=[...as].filter(x=>bs.has(x)).length;
 const generic=new Set(['cable','smith','machine','dumbbell','barbell','bench','press','seated','standing','incline','decline','flat','single','double','wide','close','grip','arm','leg','left','right','front','rear','reverse']);
 const meaningful=[...as].filter(x=>bs.has(x)&&!generic.has(x)).length;
 if(aa.length===bb.length&&aa.length>1&&common===as.size&&common===bs.size)return 0.98;
 // One changed word with substantial overlap, including Smith incline bench / press.
 if(common>=2&&common/Math.max(as.size,bs.size)>=0.66)return 0.85+0.1*common/Math.max(as.size,bs.size);
 if(meaningful&&common/Math.max(as.size,bs.size)>=0.5&&Math.min(as.size,bs.size)>=2)return 0.73+0.1*common/Math.max(as.size,bs.size);
 if(Math.min(a.length,b.length)>=6&&Math.abs(a.length-b.length)<=2){
  const distance=nameDistance(a,b);
  if(distance<=1||(distance===2&&Math.min(a.length,b.length)>=12))return 0.92;
 }
 return 0;
}
function exerciseCandidates(name,catalog,aliases={},separate={}){
 const key=exerciseKey(name,aliases);
 if(!key||catalog.has(key))return [];
 return [...catalog].map(([k,n])=>({key:k,name:n,score:exerciseSimilarity(key,k)}))
  .filter(c=>c.score&&!separate[exercisePair(key,c.key)])
  .sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name));
}
function historicalExercisePairs(catalog, separate={}){
 const items=[...catalog],pairs=[];
 for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
  const [a,from]=items[i],[b,into]=items[j],score=exerciseSimilarity(a,b);
  if(score&&!separate[exercisePair(a,b)])pairs.push({from,into,score});
 }
 return pairs.sort((a,b)=>b.score-a.score||a.from.localeCompare(b.from)||a.into.localeCompare(b.into));
}
function askExerciseMatch(raw,candidate){
 return new Promise(resolve=>{
  const d=document.createElement('dialog');d.className='exercise-match-dialog';d.setAttribute('aria-labelledby','exercise-match-title');
  d.style.cssText='width:min(90vw,420px);max-height:85vh;overflow:auto;border:1px solid #ccd8e1;border-radius:18px;padding:20px;background:var(--card,#fff);color:inherit';
  d.innerHTML='<h2 id="exercise-match-title">Possible duplicate exercise</h2><p class="muted">Are these the same exercise? Your choice will be remembered on this device.</p><div class="card"><small>Entered exercise</small><h3>'+esc(raw)+'</h3><small>Existing exercise</small><h3>'+esc(candidate)+'</h3></div><div class="stack"><button type="button" class="btn primary full" data-choice="match">Yes — use '+esc(candidate)+'</button><button type="button" class="btn outline full" data-choice="separate">No — keep separate</button><button type="button" class="btn full" data-choice="cancel">Back to review</button></div>';
  const done=choice=>{d.close();d.remove();resolve(choice)};
  d.addEventListener('click',e=>{const b=e.target.closest('button[data-choice]');if(b)done(b.dataset.choice)});
  d.addEventListener('cancel',e=>{e.preventDefault();done('cancel')});
  document.body.append(d);d.showModal();
 });
}
async function reviewExerciseNames(d){
 const aliases={...(settings.exerciseAliases||{})},separate={...(settings.exerciseSeparate||{})};
 // Use all saved real workouts, and names already accepted in this draft.
 const catalog=exerciseCatalog(records,aliases);
 for(const es of Object.values(d.people))for(const e of es){
  const raw=e.name,originalKey=exerciseKey(raw,aliases);
  if(!originalKey)continue;
  if(catalog.has(originalKey)){e.name=catalog.get(originalKey);continue}
  const candidates=exerciseCandidates(raw,catalog,aliases,separate);
  for(const candidate of candidates){
   const choice=await askExerciseMatch(raw,candidate.name);
   if(choice==='cancel')return null;
   if(choice==='match'){aliases['ex:'+originalKey]=candidate.name;e.name=candidate.name;break}
   separate[exercisePair(originalKey,candidate.key)]=true;
  }
  const key=exerciseKey(e.name,aliases);if(!catalog.has(key))catalog.set(key,e.name);
 }
 return {aliases,separate};
}
let savingWorkout=false;
function suggestedExercisePanel(){
 const pairs=historicalExercisePairs(exerciseCatalog(),settings.exerciseSeparate||{});
 if(!pairs.length)return '';
 return '<details class="card"><summary><strong>Possible duplicate exercises ('+pairs.length+')</strong></summary><p class="muted">Review similar names in your existing history. Merge only if they are the same exercise; all original sets and dates are retained. Choose which name to keep.</p>'+pairs.slice(0,8).map(({from,into})=>'<div class="card stack"><strong>'+esc(from)+' / '+esc(into)+'</strong>'+btn('Keep '+into,'suggest-merge','check','outline full','data-from="'+esc(from)+'" data-into="'+esc(into)+'"')+btn('Keep '+from,'suggest-merge','check','outline full','data-from="'+esc(into)+'" data-into="'+esc(from)+'"')+btn('Keep separate','suggest-separate','','full','data-from="'+esc(from)+'" data-into="'+esc(into)+'"')+'</div>').join('')+(pairs.length>8?'<p class="muted">More suggestions appear as you review these.</p>':'')+'</details>';
}
async function keepExerciseSeparate(from,into){
 if(syncBusy||syncConnecting||pendingWrites){toast('Sync or saving in progress. Try again shortly.');return}
 const old=settings;settings={...settings,exerciseSeparate:{...(settings.exerciseSeparate||{}),[exercisePair(exerciseKey(from),exerciseKey(into))]:true}};
 try{await saveData()}catch(e){settings=old;throw e}
 render();toast('Exercises kept separate');
}

const workoutDayOrder=['Chest & Triceps','Back & Biceps','Legs','Shoulders & Core','Full Body & Glutes','Other workouts'];
function workoutDay(title){
 const k=String(title||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 if(/\bhypertrophy\b/.test(k))return 'Full Body & Glutes';
 if(/\b(full body|fullbody|total body|glute day|glutes)\b/.test(k)&&!/\b(leg|legs|lower)\b/.test(k))return 'Full Body & Glutes';
 if(/\b(chest|tri|tris|tricep|triceps|push)\b/.test(k)&&!/\b(back|bi|biceps|shoulders|legs)\b/.test(k))return 'Chest & Triceps';
 if(/\b(back|bi|bis|bicep|biceps|pull)\b/.test(k)&&!/\b(chest|tri|triceps|legs)\b/.test(k))return 'Back & Biceps';
 if(/\b(legs?|lower body|quads?|hamstrings?|calves)\b/.test(k))return 'Legs';
 if(/\b(shoulders?|core|abs|delts)\b/.test(k))return 'Shoulders & Core';
 if(/\b(glute|glutes|full body|fullbody|total body)\b/.test(k))return 'Full Body & Glutes';
 return 'Other workouts';
}
function progressGroups(all,catalog){
 const byKey=new Map();
 for(const {r,e} of all){const key=exerciseKey(e.name);if(!key)continue;const day=workoutDay(r.title);
  if(!byKey.has(key))byKey.set(key,{name:catalog.get(key)||e.name,days:new Map()});
  const days=byKey.get(key).days;if(!days.has(day))days.set(day,new Set());days.get(day).add(r.id);
 }
 const groups=new Map(workoutDayOrder.map(d=>[d,[]]));
 for(const [key,{name,days}] of byKey){const day=[...days].sort((a,b)=>b[1].size-a[1].size||workoutDayOrder.indexOf(a[0])-workoutDayOrder.indexOf(b[0]))[0][0];groups.get(day).push({key,name})}
 for(const items of groups.values())items.sort((a,b)=>a.name.localeCompare(b.name));
 return groups;
}
let progressDay='all',progressMode='overall';
function exerciseMergePanel(){
 const names=[...new Set(records.filter(r=>!r.demo).flatMap(r=>Object.values(r.people||{}).flatMap(es=>es.map(e=>String(e.name||'').trim()))))].filter(Boolean).sort((a,b)=>a.localeCompare(b));
 if(names.length<2)return '';
 const opts=names.map(n=>'<option value="'+esc(n)+'">'+esc(n)+'</option>').join('');
 return '<details class="card"><summary><strong>Merge exercise names</strong></summary><p class="muted">Combine duplicate names across both profiles. All sessions, notes, sets, weights and dates are kept. Renames sync to the other phone; custom aliases are remembered on this device.</p><div class="stack"><label class="field">Name to merge<select id="merge-from"><option value="">Choose duplicate</option>'+opts+'</select></label><label class="field">Name to keep<select id="merge-into"><option value="">Choose preferred name</option>'+opts+'</select></label>'+btn('Merge exercises','merge-exercises','check','outline full')+'</div></details>';
}
function buildExerciseMerge(source,from,into,oldAliases={}){
 const fromKey=exerciseKey(from,oldAliases),toKey=exerciseKey(into,oldAliases);
 const aliases={...oldAliases},changed=[];
 const next=source.map(r=>{if(r.demo)return r;let dirty=false;const people={};
  for(const [id,es] of Object.entries(r.people||{}))people[id]=es.map(e=>{
   const k=exerciseKey(e.name,oldAliases);
   if((k===fromKey||k===toKey)&&e.name!==into){dirty=true;return {...e,name:into}}return e;
  });
  if(!dirty)return r;const out={...r,people};changed.push(out);return out;
 });
 if(fromKey!==toKey){
  for(const k of Object.keys(aliases))if(exerciseKey(aliases[k],oldAliases)===fromKey)aliases[k]=into;
  aliases['ex:'+fromKey]=into;
 }
 return {next,changed,aliases};
}
async function mergeExerciseNames(from=$('#merge-from')?.value,into=$('#merge-into')?.value){
 if(syncBusy||syncConnecting||pendingWrites){toast('Sync or saving in progress. Try again shortly.');return}
 if(!from||!into||from===into){toast('Choose two different exercise names.');return}
 const merged=buildExerciseMerge(records,from,into,settings.exerciseAliases||{});
 if(!merged.changed.length){toast('No matching workouts to merge.');return}
 if(merged.changed.some(r=>syncState.conflicts[syncKey(r.id)])){toast('Resolve shared workout conflicts before merging.');return}
 if(!confirm('Merge "'+from+'" into "'+into+'"? This updates '+merged.changed.length+' workout session(s) across both profiles. All sets and dates are preserved.'))return;
 const before=records,oldSettings=settings;records=merged.next;settings={...settings,exerciseAliases:merged.aliases};
 try{await saveLocalMutation(merged.changed,[])}catch(e){records=before;settings=oldSettings;throw e}
 progressExercise=exerciseKey(into);progressDay='all';render();toast('Exercise names merged');runSharedSync();
}


/* Real elapsed time on the x axis; one heaviest completed set per workout. */
let progressPointId='',visibleProgressPoints=[];
function progressSeries(all,key){
 const grouped=new Map();
 for(const {r,e} of all){
  if(exerciseKey(e.name)!==key)continue;
  const ts=new Date(r.date+'T'+(r.time||'00:00')+':00').getTime();
  if(!Number.isFinite(ts))continue;
  for(const set of e.sets){
   if(set.weight===''||set.weight==null||set.reps===''||set.reps==null)continue;
   const weight=Number(set.weight),reps=Number(set.reps);
   if(!Number.isFinite(weight)||weight<0||!Number.isFinite(reps)||reps<=0)continue;
   const previous=grouped.get(r.id);
   if(!previous||weight>previous.max||(weight===previous.max&&reps>previous.reps))
    grouped.set(r.id,{id:r.id,date:r.date,time:r.time||'00:00',ts,unit:r.unit,max:weight,reps,title:r.title});
  }
 }
 return [...grouped.values()].sort((a,b)=>a.ts-b.ts||String(a.id).localeCompare(String(b.id)));
}

/* A retrospective, equally weighted index of repeated exercises.
   Every exercise starts at 100, then carries its latest positive completed
   set forward. A consistent cohort prevents workout splits changing the mix. */
function overallProgress(source,profile,day='all'){
 const sessions=source.filter(r=>!r.demo&&(day==='all'||workoutDay(r.title)===day)).map(r=>{
  const ts=new Date(r.date+'T'+(r.time||'00:00')+':00').getTime(),weights=new Map();
  if(!Number.isFinite(ts)||!['lb','kg'].includes(r.unit))return null;
  for(const e of r.people?.[profile]||[]){
   const key=exerciseKey(e.name);if(!key)continue;
   for(const s of e.sets||[]){
    if(s.weight===''||s.weight==null||s.reps===''||s.reps==null)continue;
    const weight=Number(s.weight)*(r.unit==='kg'?2.20462262185:1),reps=Number(s.reps);
    if(!Number.isFinite(weight)||weight<=0||!Number.isFinite(reps)||reps<=0)continue;
    weights.set(key,Math.max(weights.get(key)||0,weight));
   }
  }
  return {r,ts,weights};
 }).filter(s=>s&&s.weights.size).sort((a,b)=>a.ts-b.ts||String(a.r.id).localeCompare(String(b.r.id)));
 const counts=new Map(),baseline=new Map();
 for(const {weights} of sessions)for(const [key,w] of weights){counts.set(key,(counts.get(key)||0)+1);if(!baseline.has(key))baseline.set(key,w)}
 const cohort=[...baseline.keys()].filter(key=>counts.get(key)>=2);
 const latest=new Map(cohort.map(k=>[k,100])),points=[];
 let total=100*cohort.length;
 for(const {r,ts,weights} of sessions){
  let updated=0;
  for(const [key,w] of weights){if(!latest.has(key))continue;const next=100*w/baseline.get(key);total+=next-latest.get(key);latest.set(key,next);updated++}
  if(updated)points.push({id:r.id,date:r.date,time:r.time||'00:00',ts,title:r.title,unit:'index',overall:true,max:total/cohort.length,updated});
 }
 return {points,tracked:cohort.length,workouts:sessions.length};
}
function progressChange(n){const rounded=Math.round((n-100)*10)/10;return (rounded>0?'+':'')+fmt(rounded)+'%'}
function progressModeSwitch(){return '<div class="seg" aria-label="Progress view">'+['overall','exercise'].map(mode=>'<button type="button" data-action="progress-mode" data-id="'+mode+'" aria-pressed="'+(progressMode===mode)+'" class="'+(progressMode===mode?'active':'')+'">'+(mode==='overall'?'Overall':'By exercise')+'</button>').join('')+'</div>'}
function overallProgressPage(){
 const sessions=records.filter(r=>!r.demo&&r.people?.[progressProfile]?.length);
 const days=workoutDayOrder.filter(d=>sessions.some(r=>workoutDay(r.title)===d));
 if(progressDay!=='all'&&!days.includes(progressDay))progressDay='all';
 const {points,tracked}=overallProgress(sessions,progressProfile,progressDay);
 const latest=points.at(-1)?.max,best=points.length?Math.max(...points.map(p=>p.max)):null;
 const filter='<label class="field">Workout day<select id="progress-day"><option value="all">All workout days</option>'+days.map(d=>'<option value="'+esc(d)+'" '+(d===progressDay?'selected':'')+'>'+esc(d)+'</option>').join('')+'</select></label>';
 return '<h1>Training progress</h1>'+profileSwitch(progressProfile,'progress-profile')+progressModeSwitch()+
 '<div class="card">'+filter+(points.length?'<div class="section"><small>Overall strength trend · since first recorded weights</small><h1>'+progressChange(latest)+'</h1>'+renderProgressChart(points,'index')+
 '<div class="grid3"><div><small>Exercises tracked</small><h3>'+tracked+'</h3></div><div><small>Charted workouts</small><h3>'+points.length+'</h3></div><div><small>Best change</small><h3>'+progressChange(best)+'</h3></div></div></div>':empty('Not enough repeated exercises yet','Log the same weighted exercise in at least two workouts to see your overall trend.'))+
 '<details style="margin-top:12px"><summary><strong>How overall progress is calculated</strong></summary><p class="muted" style="margin-top:8px">Each repeated exercise starts at an index of 100 using its first completed positive-weight set maximum. The chart averages each exercise’s latest heaviest completed set relative to that baseline, carrying weights forward between workouts. All exercises count equally. New exercises enter the retrospective chart once logged twice, so earlier values may recalculate. Bodyweight-only sets, unrecorded weights and samples are excluded. Changes in reps, equipment or technique can affect the trend; it is not a direct measure of total strength or muscle growth.</p></details></div>'+
 (sessions.length?section('Recent workouts',historyRows(sessions.filter(r=>progressDay==='all'||workoutDay(r.title)===progressDay).slice(0,5))):'')+suggestedExercisePanel()+exerciseMergePanel();
}

function progressGeometry(points){
 const left=40,right=304,top=14,bottom=122;
 const first=points[0]?.ts||0,last=points.at(-1)?.ts||0,span=last-first;
 const overall=points[0]?.overall===true;
 const min=overall?Math.max(0,Math.floor((Math.min(100,...points.map(p=>p.max))-5)/10)*10):0;
 const max=overall?Math.max(min+20,Math.ceil((Math.max(100,...points.map(p=>p.max))+5)/10)*10):Math.max(1,...points.map(p=>p.max));
 const x=ts=>span>0?left+(ts-first)/span*(right-left):(left+right)/2;
 const y=w=>bottom-(w-min)/(max-min)*(bottom-top);
 return {left,right,top,bottom,first,last,span,min,max,x,y};
}
function progressTicks(points,g){
 if(!points.length)return [];
 const sameDay=points[0].date===points.at(-1).date;
 const years=new Date(g.first).getFullYear()!==new Date(g.last).getFullYear();
 const format=ts=>new Date(ts).toLocaleString(undefined,sameDay&&g.span>0?{hour:'numeric',minute:'2-digit'}:{month:'short',day:'numeric',...(years?{year:'2-digit'}:{})});
 if(!g.span)return [{ts:g.first,x:g.x(g.first),label:format(g.first),anchor:'middle'}];
 const start={ts:g.first,x:g.left,label:format(g.first),anchor:'start'},end={ts:g.last,x:g.right,label:format(g.last),anchor:'end'};
 const ticks=[start],minGap=years?82:68;
 for(const fraction of [1/3,2/3]){
  let ts=g.first+g.span*fraction;
  if(!sameDay){const d=new Date(ts);d.setHours(0,0,0,0);ts=d.getTime()}
  const x=g.x(ts),label=format(ts);
  if(ts>g.first&&ts<g.last&&x-ticks.at(-1).x>=minGap&&g.right-x>=minGap&&label!==end.label&&!ticks.some(t=>t.label===label))ticks.push({ts,x,label,anchor:'middle'});
 }
 if(end.label!==start.label)ticks.push(end);
 return ticks;
}
function pointDetailsHTML(points,id,unit){
 if(!points.length)return '<p class="muted chart-empty">No completed weighted sets to chart yet.</p>';
 let i=points.findIndex(p=>p.id===id);if(i<0)i=points.length-1;
 const p=points[i];
 const metric=p.overall?progressChange(p.max):fmt(p.max)+' '+esc(unit)+' × '+fmt(p.reps)+' reps';
 return '<div class="progress-point-top"><div><small>'+esc(fmtDate(p.date))+' · '+esc(fmtTime(p.time))+'</small><h3>'+esc(p.title)+'</h3>'+(p.overall?'<small>'+p.updated+' tracked exercise'+(p.updated===1?'':'s')+' updated</small>':'')+'</div><strong>'+metric+'</strong></div><div class="progress-point-nav"><button type="button" data-action="chart-prev" class="btn small outline" '+(i===0?'disabled':'')+' aria-label="Previous workout">'+ico('back')+'</button><small>Workout '+(i+1)+' of '+points.length+'</small><button type="button" data-action="chart-next" class="btn small outline" '+(i===points.length-1?'disabled':'')+' aria-label="Next workout">'+ico('chevron')+'</button></div>';
}
function renderProgressChart(points,unit){
 visibleProgressPoints=points;
 if(!points.some(p=>p.id===progressPointId))progressPointId=points.at(-1)?.id||'';
 if(!points.length)return '<div id="progress-point-details">'+pointDetailsHTML(points,'',unit)+'</div>';
 const g=progressGeometry(points),ticks=progressTicks(points,g);
 const range=points[0].date===points.at(-1).date?fmtDate(points[0].date):fmtDate(points[0].date)+' – '+fmtDate(points.at(-1).date);
 return '<p class="muted chart-range">'+esc(range)+'</p><svg class="chart progress-chart" viewBox="0 0 320 160" role="group" aria-label="'+(points[0].overall?'Overall strength index by workout date, baseline 100.':'Heaviest completed set by workout date.')+' Select a workout point for details.">'+
 [0,1,2,3,4].map(i=>{const y=g.top+i*(g.bottom-g.top)/4;return '<line x1="'+g.left+'" x2="'+g.right+'" y1="'+y+'" y2="'+y+'" stroke="#dbe2e8"/><text x="'+(g.left-6)+'" y="'+(y+3.5)+'" text-anchor="end" font-size="9" fill="#657482">'+fmt(g.max-(g.max-g.min)*i/4)+'</text>'}).join('')+
 '<line x1="'+g.left+'" x2="'+g.right+'" y1="'+g.bottom+'" y2="'+g.bottom+'" stroke="#aebbc7"/>'+
 ticks.map(t=>'<line x1="'+t.x+'" x2="'+t.x+'" y1="'+g.bottom+'" y2="'+(g.bottom+5)+'" stroke="#aebbc7"/><text x="'+t.x+'" y="'+(g.bottom+19)+'" text-anchor="'+t.anchor+'" font-size="10" fill="#657482">'+esc(t.label)+'</text>').join('')+
 (points[0].overall?'<line x1="'+g.left+'" x2="'+g.right+'" y1="'+g.y(100)+'" y2="'+g.y(100)+'" stroke="#93a5b4" stroke-dasharray="4 4"/>':'')+
 '<polyline fill="none" stroke="#1599e3" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round" points="'+points.map(p=>g.x(p.ts)+','+g.y(p.max)).join(' ')+'"/>'+
 points.map(p=>{const x=g.x(p.ts),y=g.y(p.max),active=p.id===progressPointId;return '<g class="progress-dot'+(active?' active':'')+'" data-progress-point="'+esc(p.id)+'" role="button" tabindex="0" aria-pressed="'+active+'" aria-label="'+esc(fmtDate(p.date)+' '+fmtTime(p.time)+', '+(p.overall?progressChange(p.max):fmt(p.max)+' '+unit+', '+p.reps+' reps'))+'"><circle class="dot-hit" cx="'+x+'" cy="'+y+'" r="12" fill="transparent"/><circle class="dot-ring" cx="'+x+'" cy="'+y+'" r="7" fill="white" stroke="#1599e3" stroke-width="2"/><circle cx="'+x+'" cy="'+y+'" r="3.5" fill="#1599e3" pointer-events="none"/></g>'}).join('')+
 '</svg><p class="muted chart-hint">Tap a point to see the workout details.</p><div class="progress-point-card" id="progress-point-details" aria-live="polite">'+pointDetailsHTML(points,progressPointId,unit)+'</div>';
}
function selectProgressPoint(id){
 const point=visibleProgressPoints.find(p=>p.id===id);if(!point||page!=='progress')return;
 progressPointId=id;
 document.querySelectorAll('[data-progress-point]').forEach(el=>{const active=el.dataset.progressPoint===id;el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active))});
 const panel=$('#progress-point-details');if(panel)panel.innerHTML=pointDetailsHTML(visibleProgressPoints,id,point.unit);
}
function stepProgressPoint(delta){
 const i=visibleProgressPoints.findIndex(p=>p.id===progressPointId),next=visibleProgressPoints[i+delta];if(next)selectProgressPoint(next.id);
}

function progress(){if(progressMode==='overall')return overallProgressPage();const all=records.filter(r=>!r.demo).flatMap(r=>(r.people[progressProfile]||[]).map(e=>({r,e}))),groups=progressGroups(all,exerciseCatalog()),days=workoutDayOrder.filter(d=>groups.get(d).length);if(progressDay!=='all'&&!days.includes(progressDay))progressDay='all';const shown=progressDay==='all'?days:[progressDay],names=shown.flatMap(d=>groups.get(d));if(!names.some(n=>n.key===progressExercise))progressExercise=names[0]?.key||'';const pts=progressSeries(all,progressExercise);const unit=pts.at(-1)?.unit||settings.unit;const same=pts.filter(p=>p.unit===unit);const start=same[0]?.max||0,best=Math.max(0,...same.map(p=>p.max));return `<h1>Training progress</h1>${profileSwitch(progressProfile,'progress-profile')}${progressModeSwitch()}${names.length?`<div class="card"><label class="field">Workout day<select id="progress-day"><option value="all">All workout days</option>${days.map(d=>`<option value="${esc(d)}" ${d===progressDay?'selected':''}>${esc(d)} (${groups.get(d).length})</option>`).join('')}</select></label><label class="field">Exercise<select id="progress-select">${shown.map(d=>`<optgroup label="${esc(d)}">${groups.get(d).map(n=>`<option value="${esc(n.key)}" ${n.key===progressExercise?'selected':''}>${esc(n.name)}</option>`).join('')}</optgroup>`).join('')}</select></label><div class="section"><small>Heaviest recorded set (${unit})</small><h1>${same.length?fmt(best)+' '+unit:'—'}</h1>${renderProgressChart(same,unit)}<div class="grid3"><div><small>First</small><h3>${same.length?fmt(start):'—'}</h3></div><div><small>Latest</small><h3>${same.length?fmt(same.at(-1).max):'—'}</h3></div><div><small>Best</small><h3>${same.length?fmt(best):'—'}</h3></div></div><p class="muted">Only completed weighted sets in the latest recorded unit are compared. Weight alone is not a measure of total strength.</p></div></div>${section('Previous sessions',historyRows([...new Map(all.filter(x=>exerciseKey(x.e.name)===progressExercise).map(x=>[x.r.id,x.r])).values()]))}`:empty('No exercise history','Save real workouts to begin tracking progress.')}${suggestedExercisePanel()}${exerciseMergePanel()}`}
function settingsPage(){return `<div class="settings-heading"><div class="settings-overline">MAKE IT YOURS</div><h1>More</h1></div><div class="card settings-panel"><div class="row between"><h2>Share LiftTap</h2><span class="tag settings-neutral">Friends &amp; family</span></div><p class="muted">Send the same website link to someone else. Their workouts and settings are private by default. Only people with your private shared sync code can join your shared history. AI scanning requires an authorized scanner connection.</p>${btn('Share app link','share-app','','settings-line full')}</div><div class="card settings-panel"><div class="row between"><h2>App updates</h2><span class="tag settings-version">Version ${VERSION}</span></div><p class="muted">LiftTap checks for new versions when you open or return to the app. If an update is available, you can install it without losing your saved workouts.</p>${btn('↻ Check for updates','check-updates','','settings-line full')}${btn("✦ What's new in LiftTap",'whats-new','','settings-line full')}</div><div class="card settings-panel"><div class="row between"><h2>Check Out Our Companion App!</h2><span class="tag settings-companion-tag">Nutrition</span></div><div class="row companion-brand"><span class="companion-logo macro-logo" aria-hidden="true">M.</span><div><h3>MacroTap</h3><small>FOOD · GOALS · PROGRESS</small></div></div><p class="muted">Track calories, protein, carbs and fats alongside your workouts. Two apps, one fitness routine.</p><a class="btn settings-line full" href="https://macrotap.biggscorey.workers.dev/" target="_blank" rel="noopener noreferrer">↗ Open MacroTap</a></div>${sharedSyncPanel()}${garminSettings()}${section('Workout defaults',`<div class="card stack"><div class="field-row">${field('Default sets','sets',settings.sets,'number','min="1" max="20"')}${field('Default reps','reps',settings.reps,'number','min="1" max="500"')}</div><label class="field">Default weight unit<select data-setting="unit"><option value="lb" ${settings.unit==='lb'?'selected':''}>Pounds (lb)</option><option value="kg" ${settings.unit==='kg'?'selected':''}>Kilograms (kg)</option></select></label><label class="check"><input type="checkbox" data-setting="duplicates" ${settings.duplicates?'checked':''}> Warn about potential duplicate workouts</label><p class="muted">Defaults apply to new workouts only. Existing logs stay unchanged.</p></div>`)}${section('Profile names',`<div class="card stack">${settings.profiles.map(p=>`<label class="field">Profile name<input data-profile-name="${esc(p.id)}" value="${esc(p.name)}" maxlength="40"></label>`).join('')}</div>`)}${section('AI recognition connection',`<div class="card stack"><p class="muted">Connect the included secure scanner backend. When connected, selected photos are sent to the scanner and its AI provider for recognition. Do not enter an OpenAI API key here.</p><label class="field">Scanner base URL<input type="url" data-setting="endpoint" placeholder="https://your-scanner.example" value="${esc(settings.endpoint)}"></label><label class="field">Scanner access code<input type="password" data-setting="token" value="${esc(settings.token)}" placeholder="Optional if not configured" autocomplete="off"></label>${notice(settings.endpoint?'Scanner URL saved. Live recognition depends on backend configuration.':'Scanner not connected. Manual logging and photo attachments work locally.')}</div>`)}${section('Backup & storage',`<div class="card stack"><p class="muted">A local copy of your workouts and original photos stays in this browser. Shared sync is optional and sends workout details, not photos. Export backups before clearing site data or switching phones.</p>${btn('Export workout backup','export','download','outline full')}${btn('Import backup (merge)','import','image','full')}</div>`)}${section('About LiftTap',`<div class="card"><h3>LiftTap v${VERSION}</h3><p class="muted">AI workout logbook · Foundation release</p></div>`)}`}
function render(){const navPage=page==='planner'?'home':page==='editor'?'scan':page==='detail'?'history':page==='progress'?'profiles':page;$('#header').innerHTML=`<div class="brand">${ico('dumbbell')}<span>LiftTap</span></div><button class="ghost" data-action="nav" data-id="settings" aria-label="Settings">${ico('settings')}</button>`;$('#nav').innerHTML=tabs.map(([p,t])=>`<button data-action="nav" data-id="${p}" class="${navPage===p?'active':''}" ${navPage===p?'aria-current="page"':''}>${ico(p==='settings'?'more':p)}<span>${t}</span></button>`).join('');$('#main').innerHTML=({home,planner,scan,editor,history,detail,profiles,progress,settings:settingsPage}[page]||home)()}
function cleanDraft(){const d=structuredClone(draft);d.title=d.title.trim();if(!d.title)throw Error('Enter a workout name.');if(!/^\d{4}-\d{2}-\d{2}$/.test(d.date)||!/^\d{2}:\d{2}$/.test(d.time))throw Error('Enter a valid date and time.');let count=0;for(const [id,es] of Object.entries(d.people)){d.people[id]=es.filter(e=>e.name.trim()||e.sets.some(s=>s.weight!==''&&s.weight!=null||s.pin)).map(e=>{e.name=e.name.trim();if(!e.name)throw Error('Name every exercise before saving.');if(!e.sets.length)throw Error('Add at least one set to '+e.name);e.sets=e.sets.map(s=>{const w=s.weight===''||s.weight==null?'':Number(s.weight),r=s.reps===''||s.reps==null?'':Number(s.reps);if(w!==''&&(!Number.isFinite(w)||w<0)||r!==''&&(!Number.isInteger(r)||r<0))throw Error('Check weights and reps for '+e.name);return {...(s.pin!=null&&s.pin!==''?{pin:String(s.pin)}:{}),weight:w,reps:r}});count+=e.sets.length;return e})}if(!count)throw Error('Add at least one exercise.');return d}
async function persistWorkout(){
 if(savingWorkout)return;savingWorkout=true;
 try{
  const d=cleanDraft();
  if(settings.duplicates&&records.some(r=>r.id!==d.id&&r.date===d.date&&r.title.toLowerCase()===d.title.toLowerCase()&&Object.keys(r.people).some(id=>r.people[id]?.length&&d.people[id]?.length))&&!confirm('A similar workout is already logged on this date. Save another anyway?'))return;
  const reviewed=d.demo?null:await reviewExerciseNames(d);
  if(!d.demo&&!reviewed)return;
  const old=records.slice(),oldSettings=settings;
  if(reviewed)settings={...settings,exerciseAliases:reviewed.aliases,exerciseSeparate:reviewed.separate};
  records=records.filter(r=>r.id!==d.id);records.push(d);sortRecords();
  try{await saveLocalMutation([d],[])}catch(e){records=old;settings=oldSettings;throw e}
  detailId=d.id;selectedProfile=editorProfile;draft=null;scanPhoto='';scanStatus='';page='detail';render();toast('Workout saved');window.scrollTo(0,0);runSharedSync();
 }finally{savingWorkout=false}
}
async function compressPhoto(file){if(!file.type.startsWith('image/'))throw Error('Choose an image file.');const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const ratio=Math.min(1,2000/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/jpeg',.86)}catch(e){throw Error('This photo format could not be opened. Try a JPEG or PNG.')}finally{URL.revokeObjectURL(url)}}
async function acceptPhoto(file){if(!file)return;if(page==='editor'&&draft&&!confirm('Discard current unsaved workout?'))return;scanPhoto=await compressPhoto(file);scanStatus='';page='scan';draft=null;render();window.scrollTo(0,0);if(settings.endpoint)await recognize()}
function scannerDraft(result){const catalog=exerciseCatalog(),d=newDraft(scanPhoto,result.title||'Workout');d.warnings=Array.isArray(result.warnings)?result.warnings.map(String):[];for(const p of settings.profiles){const raw=result.people?.[p.id];if(!Array.isArray(raw))continue;d.people[p.id]=raw.slice(0,60).map(e=>({name:matchedExerciseName(e.name,catalog),notes:String(e.notes||''),sets:(Array.isArray(e.sets)?e.sets:[]).slice(0,40).map(s=>({weight:s.weight==null?'':s.weight,reps:s.reps==null?'':s.reps}))}))}if(!Object.values(d.people).some(es=>es.length))throw Error('No readable exercises found. Try a clearer photo or enter manually.');return d}
// Keep pin parsing enabled on the legacy Worker so superscripts stay separate from reps and notes; scannerDraft discards the returned pin.
async function recognize(){if(scanBusy)return;if(!scanPhoto){toast('Take or upload a photo first.');return}if(!settings.endpoint){toast('Connect your scanner in Settings first.');return}let endpoint;try{endpoint=new URL(settings.endpoint);if(endpoint.protocol!=='https:'&&!(endpoint.protocol==='http:'&&['localhost','127.0.0.1'].includes(endpoint.hostname)))throw Error()}catch{toast('Use a valid HTTPS scanner URL.');return}scanBusy=true;scanStatus='';render();try{const res=await fetch(endpoint.href.replace(/\/$/,'')+'/scan',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+settings.token},body:JSON.stringify({photo:scanPhoto,profiles:settings.profiles,defaultSets:settings.sets,defaultReps:settings.reps,unit:settings.unit,pin:true}),signal:AbortSignal.timeout(90000)});if(!res.ok){const err=await res.json().catch(()=>({}));throw Error(err.error||'Scanner returned '+res.status)}const data=await res.json();draft=scannerDraft(data);editorProfile=settings.profiles[0].id;page='editor'}catch(e){scanStatus='Could not read the whiteboard: '+e.message;page='scan'}finally{scanBusy=false;render();window.scrollTo(0,0)}}
function exportBackup(){const safeSettings={...settings,endpoint:'',token:''};const blob=new Blob([JSON.stringify({app:'LiftTap',version:VERSION,settings:safeSettings,records})],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`LiftTap-backup-${localDate()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Backup exported')}
function validateBackup(r){return r&&typeof r.id==='string'&&typeof r.title==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&/^\d{2}:\d{2}$/.test(r.time)&&['lb','kg'].includes(r.unit)&&r.people&&typeof r.people==='object'&&Object.values(r.people).every(es=>Array.isArray(es)&&es.every(e=>typeof e.name==='string'&&Array.isArray(e.sets)&&e.sets.every(s=>s&&typeof s==='object')))&&(!r.photo||/^data:image\/(jpeg|png|webp);base64,/.test(r.photo))}
async function importBackup(file){if(!file)return;const data=JSON.parse(await file.text());if(data.app!=='LiftTap'||!Array.isArray(data.records)||!data.records.every(validateBackup))throw Error('Invalid LiftTap backup.');const existing=new Set(records.map(r=>r.id)),added=data.records.filter(r=>!existing.has(r.id));if(!confirm(`Import ${added.length} new workouts? Existing workouts will not be overwritten.`))return;const old=records.slice();records.push(...added);sortRecords();try{await saveLocalMutation(added,[])}catch(e){records=old;throw e}render();toast(`${added.length} workouts imported`);runSharedSync()}
async function handleAction(b){const a=b.dataset.action,id=b.dataset.id,i=Number(b.dataset.i),j=Number(b.dataset.j);if(scanBusy&&a!=='nav')return;switch(a){case'garmin-sync':await runLiftGarmin('sync',true);break;case'garmin-profile-sync':await changeGarminMatch(a);break;case'garmin-link':case'garmin-unlink':case'garmin-clear':case'garmin-retry':await changeGarminMatch(a);break;case'plan-day':{const n=Number(id);if(Number.isInteger(n)&&n>=0&&n<planDays.length){planOverride=n;render()}break}case'plan-profile':if(id==='all'||settings.profiles.some(p=>p.id===id)){planProfile=id;render()}break;case'chart-prev':stepProgressPoint(-1);break;case'chart-next':stepProgressPoint(1);break;case'merge-exercises':await mergeExerciseNames();break;case'suggest-merge':await mergeExerciseNames(b.dataset.from,b.dataset.into);break;case'suggest-separate':await keepExerciseSeparate(b.dataset.from,b.dataset.into);break;case'sync-connect':await connectSharedSync();break;case'sync-pause':await pauseSharedSync();break;case'sync-now':await runSharedSync(true);break;case'sync-use-cloud':await resolveSyncConflict(id,'cloud');break;case'sync-keep-local':await resolveSyncConflict(id,'local');break;case'sync-keep-both':await resolveSyncConflict(id,'both');break;case'share-app':await shareLiftTap();break;case'check-updates':await checkPublishedVersion(true);break;case'whats-new':showWhatsNew();break;case'nav':if(scanBusy){toast('Whiteboard scan is in progress.');return}navTo(id);break;case'camera':$('#camera').click();break;case'upload':$('#upload').click();break;case'recognize':await recognize();break;case'manual':beginManual(page==='scan'?scanPhoto:'');break;case'manual-history':beginManual();if(selectedDate){draft.date=selectedDate;render()}break;case'demo':sample();break;case'cancel':if(confirm('Discard unsaved workout?')){draft=null;page='scan';render()}break;case'editor-profile':editorProfile=id;render();break;case'add-exercise':(draft.people[editorProfile]??=[]).push(blankExercise());render();break;case'remove-exercise':if(confirm('Remove this exercise?')){draft.people[editorProfile].splice(i,1);render()}break;case'add-set':{const es=draft.people[editorProfile][i].sets;es.push({weight:'',reps:settings.reps});render();break}case'remove-set':draft.people[editorProfile][i].sets.splice(j,1);render();break;case'copy-exercises':{const other=settings.profiles.find(p=>p.id!==editorProfile);if(!other)break;const dest=draft.people[other.id]??=[];for(const e of draft.people[editorProfile])if(e.name.trim()&&!dest.some(x=>x.name.toLowerCase()===e.name.toLowerCase()))dest.push({...blankExercise(e.name),notes:e.notes});editorProfile=other.id;render();break}case'save':await persistWorkout();break;case'detail':detailId=id;selectedProfile=historyProfile==='all'?'all':historyProfile;page='detail';render();window.scrollTo(0,0);break;case'detail-profile':selectedProfile=id;render();break;case'edit':draft=structuredClone(records.find(r=>r.id===detailId));editorProfile=selectedProfile;page='editor';render();break;case'delete':if(confirm(syncState.paired?'Delete this workout? Shared deletions will also reach the other phone when synchronized.':'Permanently delete this workout?')){const old=records.slice(),removed=records.find(r=>r.id===detailId);records=records.filter(r=>r.id!==detailId);try{await saveLocalMutation([],removed?[removed]:[])}catch(e){records=old;throw e}page='history';render();toast('Workout deleted');runSharedSync()}break;case'open-profile':historyProfile=id;selectedDate='';page='history';render();window.scrollTo(0,0);break;case'history-profile':historyProfile=id;render();break;case'prev-month':month=new Date(month.getFullYear(),month.getMonth()-1,1);render();break;case'next-month':month=new Date(month.getFullYear(),month.getMonth()+1,1);render();break;case'date-filter':selectedDate=selectedDate===id?'':id;render();break;case'clear-date':selectedDate='';render();break;case'progress-mode':if(id==='overall'||id==='exercise'){progressMode=id;progressPointId='';progressExercise='';render()}break;case'progress':progressMode='overall';progressPointId='';progressProfile=id;progressExercise='';progressDay='all';page='progress';render();window.scrollTo(0,0);break;case'progress-profile':progressPointId='';progressProfile=id;progressExercise='';progressDay='all';render();break;case'export':exportBackup();break;case'import':$('#backup').click();break}}
document.addEventListener('click',async e=>{const point=e.target.closest('[data-progress-point]');if(point){selectProgressPoint(point.dataset.progressPoint);return}const b=e.target.closest('button[data-action]');if(!b)return;try{await handleAction(b)}catch(err){toast(err.message||'Something went wrong.')}});
document.addEventListener('keydown',e=>{const point=e.target.closest?.('[data-progress-point]');if(point&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selectProgressPoint(point.dataset.progressPoint)}});
document.addEventListener('input',e=>{const el=e.target;if(page!=='editor'||!draft)return;if(el.dataset.e!==undefined){const ex=draft.people[editorProfile][Number(el.dataset.e)];if(el.dataset.s!==undefined)ex.sets[Number(el.dataset.s)][el.dataset.k]=el.value;else ex[el.dataset.k]=el.value}else if(el.dataset.field)draft[el.dataset.field]=el.value});
document.addEventListener('change',async e=>{const el=e.target;try{if(el.id==='camera'||el.id==='upload'){const f=el.files[0];el.value='';await acceptPhoto(f);return}if(el.id==='backup'){const f=el.files[0];el.value='';await importBackup(f);return}if(el.id==='progress-day'){progressPointId='';progressDay=el.value;progressExercise='';render();return}if(el.id==='progress-select'){progressPointId='';progressExercise=el.value;render();return}if(page==='editor'&&el.dataset.field){draft[el.dataset.field]=el.value;return}if(page!=='settings')return;if(el.dataset.profileName){const name=el.value.trim();if(!name){toast('Profile name cannot be blank.');render();return}settings.profiles.find(p=>p.id===el.dataset.profileName).name=name}else{const key=el.dataset.setting||el.dataset.field;if(!key)return;let value=el.type==='checkbox'?el.checked:el.value.trim();if(['sets','reps'].includes(key)){value=Number(value);if(!Number.isInteger(value)||value<1||value>(key==='sets'?20:500)){toast('Enter a valid default.');render();return}}settings[key]=value}await saveData();toast('Settings saved')}catch(err){toast(err.message||'Could not save.')}});

async function shareLiftTap(){
 const url='https://rathuin.github.io/LiftTap/';
 try{if(navigator.share){await navigator.share({title:'LiftTap',text:'Try LiftTap for workout logging and progress tracking.',url});return}}catch(e){if(e?.name==='AbortError')return}
 try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);toast('App link copied ✓');return}}catch{}
 prompt('Copy this LiftTap app link:',url);
}

// Separate household authorization; persisted offline outbox and optimistic revisions.
const SHARED_SYNC_URL='https://lifttap.biggscorey.workers.dev/sync';
function newSyncState(){return {paired:false,enabled:false,code:'',cursor:0,revs:{},outbox:{},conflicts:{},lastSync:''}}
let syncState=newSyncState(),syncBusy=false,syncConnecting=false,syncError='';
const syncKey=id=>'id:'+id;
function syncPayload(r){
 const people={};for(const id of Object.keys(r.people||{}).sort())people[id]=(r.people[id]||[]).map(e=>({name:String(e.name||''),notes:String(e.notes??'').slice(0,2000),sets:e.sets.map(s=>({weight:s.weight===''||s.weight==null?'':Number(s.weight),reps:s.reps===''||s.reps==null?'':Number(s.reps)}))}));
 return {id:r.id,title:r.title,date:r.date,time:r.time,unit:r.unit,notes:String(r.notes??'').slice(0,4000),people,warnings:Array.isArray(r.warnings)?r.warnings.slice(0,30).map(w=>String(w).slice(0,300)):[],demo:false};
}
function syncSame(a,b){return a===null||b===null?a===b:JSON.stringify(syncPayload(a))===JSON.stringify(syncPayload(b))}
function queueSharedMutation(r,deleted=false){
 if(!syncState.paired||!r||r.demo)return;
 const k=syncKey(r.id),previous=syncState.outbox[k];
 syncState.outbox[k]={id:r.id,op:uid(),expected:previous?.expected??syncState.revs[k]??0,record:deleted?null:syncPayload(r)};
}
async function saveLocalMutation(saved,deleted){
 const before=structuredClone(syncState);
 try{for(const r of saved)queueSharedMutation(r);for(const r of deleted)queueSharedMutation(r,true);await saveData()}
 catch(e){syncState=before;throw e}
}
function sharedStatus(){
 const n=Object.keys(syncState.outbox).length,c=Object.keys(syncState.conflicts).length;
 if(syncError)return syncError+(n?' · '+n+' pending':'');
 if(!syncState.enabled)return syncState.paired?'Paused. Changes remain on this phone until syncing resumes.':'Not connected. Your workouts stay on this phone.';
 if(syncBusy)return 'Synchronizing workout history…';
 if(c)return c+' workout conflict(s) need review.';
 if(n)return n+' workout change(s) queued for sync.';
 return syncState.lastSync?'Connected · Last synced '+new Date(syncState.lastSync).toLocaleString():'Connected · Waiting for first sync';
}
function sharedConflictHTML(){
 return Object.entries(syncState.conflicts).map(([k,row])=>{
 const q=syncState.outbox[k];if(!q)return '';
 const name=q.record?.title||row?.record?.title||'Deleted workout';
 return '<div class="sync-conflict"><strong>'+esc(name)+'</strong><p class="muted">This workout changed on both phones. Choose which version to keep. Neither version is overwritten automatically.</p>'+
 '<p class="muted">Mine: '+esc(q.record?q.record.title+' · '+q.record.date:'Deleted')+'<br>Shared: '+esc(row?.record?row.record.title+' · '+row.record.date:'Deleted')+'</p>'+
 btn('Use shared version','sync-use-cloud','check','outline full','data-id="'+esc(q.id)+'"')+
 btn('Keep my change','sync-keep-local','edit','outline full','data-id="'+esc(q.id)+'"')+
 (q.record&&row?.record?btn('Keep both as separate workouts','sync-keep-both','plus','full','data-id="'+esc(q.id)+'"'):'')+'</div>';
 }).join('');
}
function sharedSyncPanel(){
 return '<div class="card settings-panel"><div class="row between"><h2>Shared workout sync</h2><span class="tag settings-version">'+(syncState.enabled?'Enabled':'Private')+'</span></div><p class="muted">Connect both phones with the same private sync code. One workout scan can update both devices. Original photos remain on the phone that saved them.</p>'+
 (!syncState.enabled?'<label class="field">Private shared sync code<input type="password" id="shared-sync-code" autocomplete="off" spellcheck="false" placeholder="Enter your shared sync code"></label>'+btn(syncState.paired?'Resume shared sync':'Connect shared sync','sync-connect','','settings-line full'):btn('↻ Sync now','sync-now','','settings-line full')+btn('Pause shared sync','sync-pause','','settings-line full'))+
 '<p id="shared-sync-status" class="muted" role="status">'+esc(sharedStatus())+'</p><div id="shared-sync-conflicts">'+sharedConflictHTML()+'</div></div>';
}
function refreshSharedStatus(){
 const el=$('#shared-sync-status');if(el)el.textContent=sharedStatus();
 const conflicts=$('#shared-sync-conflicts');if(conflicts)conflicts.innerHTML=sharedConflictHTML();
}
async function sharedRequest(body,code=syncState.code){
 const res=await fetch(SHARED_SYNC_URL,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+code},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(20000)});
 const data=await res.json().catch(()=>({}));
 if(!res.ok)throw Error(data.error||'Shared sync request failed ('+res.status+').');
 return data;
}
async function connectSharedSync(){
 if(syncConnecting||syncBusy)return;
 const entered=$('#shared-sync-code')?.value.trim()||syncState.code;
 if(!entered||entered.length<24){toast('Enter the private sync code (at least 24 characters).');return}
 if(!syncState.paired&&!confirm('Connect to your private shared history? Existing real workouts on this phone will be merged into the shared database. Original photos stay local.'))return;
 syncConnecting=true;syncError='';
 try{
 const result=await sharedRequest({action:'ping'},entered);
 if(!result.ok||result.protocol!==1)throw Error('Shared sync backend is not ready.');
 const before=structuredClone(syncState);
 try{syncState.code=entered;syncState.enabled=true;if(!syncState.paired){syncState.paired=true;for(const r of records)queueSharedMutation(r)}await saveData()}
 catch(e){syncState=before;throw e}
 if(page==='settings')render();toast('Private shared sync connected');
 }catch(e){syncError=e.message||'Could not connect to shared sync.';refreshSharedStatus();toast(syncError)}
 finally{syncConnecting=false}
 if(syncState.enabled){runSharedSync();runLiftGarmin()}
}
async function pauseSharedSync(){
 if(!syncState.enabled)return;
 syncState.enabled=false;
 try{await saveData()}catch(e){syncState.enabled=true;throw e}
 syncError='';liftGarminData=null;liftGarminError='';liftGarminLastCheck=0;liftGarminCheckQueued=false;render();toast('Shared sync paused. Local workouts are retained.');
}
function applySharedRecord(id,record){
 const existing=records.find(r=>r.id===id);
 records=records.filter(r=>r.id!==id);
 if(record)records.push({...record,photo:existing?.photo||''});
 sortRecords();
}
function mergeSharedRow(row){
 if(!row||typeof row.id!=='string'||!Number.isSafeInteger(row.rev)||row.rev<1)return false;
 const k=syncKey(row.id),q=syncState.outbox[k],known=syncState.revs[k]||0;
 if(row.rev<known)return false;
 if(q){
  if(row.op===q.op||syncSame(q.record,row.record)){
   syncState.revs[k]=row.rev;delete syncState.outbox[k];delete syncState.conflicts[k];return false;
  }
  if(row.rev>q.expected){syncState.conflicts[k]=row;syncState.revs[k]=Math.max(known,row.rev)}
  return false;
 }
 if(row.rev<=known)return false;
 syncState.revs[k]=row.rev;delete syncState.conflicts[k];
 applySharedRecord(row.id,row.record);return true;
}
function syncCanApply(code){return syncState.enabled&&syncState.code===code&&!draft&&!scanBusy&&!pendingWrites&&!syncConnecting}
async function persistSyncResult(mutate){
 const before=structuredClone(syncState),oldRecords=records.slice();
 try{const changed=mutate();await saveData();return changed}
 catch(e){syncState=before;records=oldRecords;throw e}
}
async function runSharedSync(manual=false){
 if(!syncState.enabled||syncBusy||syncConnecting||!syncCanApply(syncState.code)){if(manual)toast('Sync is paused or a workout is being edited.');return}
 syncBusy=true;syncError='';refreshSharedStatus();
 const code=syncState.code;let changed=false,uploaded=false;
 try{
 for(let i=0;i<10;i++){
  const result=await sharedRequest({action:'pull',cursor:syncState.cursor},code);
  if(!syncCanApply(code))return;
  if(!result.ok||!Array.isArray(result.rows)||!Number.isSafeInteger(result.cursor)||result.cursor<syncState.cursor)throw Error('Invalid sync response.');
  changed=(await persistSyncResult(()=>{let c=false;for(const row of result.rows)c=mergeSharedRow(row)||c;syncState.cursor=result.cursor;return c}))||changed;
  if(!result.more)break;
  if(i===9)return;
 }
 const queued=Object.entries(syncState.outbox).filter(([k])=>!syncState.conflicts[k]).slice(0,20);
 for(const [k,q] of queued){
  if(!syncCanApply(code))return;
  if(syncState.outbox[k]?.op!==q.op)continue;
  const result=await sharedRequest({action:'push',...q},code);
  if(result.ok&&result.row?.op===q.op)uploaded=true;
  if(!syncCanApply(code))return;
  await persistSyncResult(()=>{
   const current=syncState.outbox[k];
   if(!current)return false;
   if(result.ok&&result.row?.op===q.op){
    syncState.revs[k]=result.row.rev;
    if(current.op===q.op){delete syncState.outbox[k];delete syncState.conflicts[k]}
    else if(current.expected===q.expected)current.expected=result.row.rev;
   }else if(result.conflict){
    if(result.row&&syncSame(current.record,result.row.record)){syncState.revs[k]=result.row.rev;delete syncState.outbox[k];delete syncState.conflicts[k]}
    else {syncState.conflicts[k]=result.row||{id:q.id,rev:0,record:null};syncState.revs[k]=result.row?.rev||0}
   }else throw Error('Invalid shared mutation response.');
   return false;
  });
 }
 if(!syncCanApply(code))return;
 await persistSyncResult(()=>{syncState.lastSync=new Date().toISOString();return false});
 if(manual)toast(Object.keys(syncState.conflicts).length?'Sync complete. Review conflicts.':'Workout sync complete');
 }catch(e){syncError=e.message||'Could not sync. Changes are saved locally.';if(manual)toast(syncError)}
 finally{syncBusy=false;if(changed&&!draft&&!scanBusy&&['home','planner','history','detail','profiles','progress'].includes(page))render();refreshSharedStatus();if((uploaded||changed)&&syncState.enabled&&syncState.code===code)runLiftGarmin('check')}
}
async function resolveSyncConflict(id,choice){
 if(syncBusy||syncConnecting){toast('Sync is in progress. Try again in a moment.');return}
 const k=syncKey(id),row=syncState.conflicts[k],q=syncState.outbox[k];if(!row||!q)return;
 if(!confirm(choice==='cloud'?'Replace your conflicting local change with the shared version?':choice==='local'?'Send your local version to both phones?':'Keep both versions as separate workouts?'))return;
 await persistSyncResult(()=>{
  syncState.revs[k]=row.rev||0;
  if(choice==='local'){
   q.expected=row.rev||0;q.op=uid();
  }else{
   const original=records.find(r=>r.id===id);
   applySharedRecord(id,row.record);
   delete syncState.outbox[k];
   if(choice==='both'&&q.record){
    const copy={...q.record,id:uid(),photo:original?.photo||''};
    records.push(copy);sortRecords();queueSharedMutation(copy);
   }
  }
  delete syncState.conflicts[k];return true;
 });
 render();runSharedSync();
}
function initSharedSync(){
 setTimeout(()=>runSharedSync(),900);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)runSharedSync()});
 window.addEventListener('focus',()=>runSharedSync());
 window.addEventListener('online',()=>runSharedSync());
 setInterval(()=>{if(!document.hidden)runSharedSync()},30000);
}

const updateSeenKey='lifttap-last-seen-version';
const RELEASE_NOTES=['Redesigned workout details: a colorful compact Garmin dashboard with animated training-effect bars.','Matched Garmin sets and reps now drive the workout summary. Volume still comes from your whiteboard log.','Existing exercises, workout history, scanner settings and Garmin synchronization remain unchanged.'];
let releaseCheckInProgress=false,lastReleaseCheckTime=0,releasePromptedVersion='',releaseTimer=0,releaseDialogKind='',updateApplying=false,releaseRegistration=null;
function isNewerVersion(candidate,installed){
 const a=candidate.split('.').map(Number),b=installed.split('.').map(Number);
 for(let i=0;i<3;i++){if(a[i]!==b[i])return a[i]>b[i]}return false;
}
function closeUpdateDialog(){clearTimeout(releaseTimer);releaseTimer=0;releaseDialogKind='';const d=$('#release-dialog');if(d?.open)d.close();}
function openUpdateDialog(kind,html){
 let d=$('#release-dialog');if(!d){d=document.createElement('dialog');d.id='release-dialog';d.setAttribute('aria-labelledby','release-title');d.addEventListener('cancel',e=>{e.preventDefault();closeUpdateDialog()});document.body.append(d)}
 closeUpdateDialog();releaseDialogKind=kind;d.innerHTML=html;d.showModal();return d;
}
function showWhatsNew(){
 openUpdateDialog('notes',`<div class="release-mark">${ico('check')}</div><h2 id="release-title">LiftTap updated!</h2><p class="muted">You're running <strong>Version ${VERSION}</strong>. Your saved workouts and scanner settings are unchanged.</p><div class="release-notes"><strong>What's new</strong><ul>${RELEASE_NOTES.map(n=>'<li>'+esc(n)+'</li>').join('')}</ul></div><button type="button" class="btn primary full" id="release-got-it">Got it</button>`);
 $('#release-got-it').onclick=closeUpdateDialog;
}
function checkForNewVersion(hadExistingData){
 try{const last=localStorage.getItem(updateSeenKey);const wasUpgrade=new URLSearchParams(location.search).has('lift-update');if(last!==VERSION){if(last!==null||hadExistingData||wasUpgrade)showWhatsNew();localStorage.setItem(updateSeenKey,VERSION)}if(wasUpgrade){const url=new URL(location.href);url.searchParams.delete('lift-update');window.history.replaceState(null,'',url.href)}}catch(e){/* storage or modal unavailable; continue logging */}
}
function updateSafe(){return !draft&&!scanBusy&&!scanPhoto&&!pendingWrites&&!syncBusy&&!syncConnecting&&!document.hidden&&page!=='editor'&&page!=='scan';}
function autoUpdateSafe(){return updateSafe()&&page!=='settings';}
function recentAttempt(remote){try{const old=JSON.parse(sessionStorage.getItem('lifttap-update-attempt')||'null');return old?.version===remote&&Date.now()-old.time<120000}catch{return false}}
function workerVersion(worker,timeout=600){
 if(!worker||worker.state!=='activated')return Promise.resolve('');
 return new Promise(resolve=>{
  const channel=new MessageChannel();let done=false;
  const finish=v=>{if(done)return;done=true;clearTimeout(timer);channel.port1.close();resolve(v)};
  const timer=setTimeout(()=>finish(''),timeout);
  channel.port1.onmessage=e=>finish(String(e.data?.version||''));
  try{worker.postMessage({type:'LIFTTAP_VERSION'},[channel.port2])}catch{finish('')}
 });
}
async function waitForUpdatedWorker(remote,timeout=15000){
 const sw=navigator.serviceWorker;if(!sw)return false;
 const deadline=Date.now()+timeout;
 const registration=releaseRegistration||await Promise.race([sw.getRegistration().catch(()=>null),new Promise(r=>setTimeout(()=>r(null),2000))]);
 if(!registration)return false;
 registration.update().catch(()=>{});
 while(Date.now()<deadline){
  const controller=sw.controller,v=await workerVersion(controller);
  if(controller===sw.controller&&/^\d+\.\d+\.\d+$/.test(v)&&(v===remote||isNewerVersion(v,remote)))return true;
  await new Promise(r=>setTimeout(r,250));
 }
 return false;
}
async function applyPublishedVersion(remote,automatic=false){
 if(updateApplying)return;
 if(!updateSafe()||(automatic&&!autoUpdateSafe())){closeUpdateDialog();releasePromptedVersion='';toast('Update ready. Finish your workout first.');return}
 if(automatic&&recentAttempt(remote)){closeUpdateDialog();toast('Update ready. Use Settings to retry.');return}
 updateApplying=true;clearTimeout(releaseTimer);
 try{sessionStorage.setItem('lifttap-update-attempt',JSON.stringify({version:remote,time:Date.now()}))}catch{}
 const dialog=openUpdateDialog('installing','<h2 id="release-title">Installing LiftTap update</h2><p class="muted">Preparing the new app files. Your workouts are unchanged.</p><div class="row"><span class="spinner"></span><span>Checking the update…</span></div><button type="button" class="btn full" id="release-install-later">Later</button>');
 $('#release-install-later').onclick=closeUpdateDialog;
 let ready=false;try{ready=await waitForUpdatedWorker(remote)}catch{}
 if(!dialog.open||releaseDialogKind!=='installing'){updateApplying=false;releasePromptedVersion='';return}
 if(!ready||!updateSafe()||(automatic&&!autoUpdateSafe())){
  updateApplying=false;closeUpdateDialog();releasePromptedVersion='';
  toast(ready?'Update ready. Finish your workout first.':'Update not ready yet. Try Check for updates again.');return;
 }
 closeUpdateDialog();location.reload();
 setTimeout(()=>{updateApplying=false;releasePromptedVersion=''},4000);
}
function promptRelease(remote,manual){
 if(!updateSafe()){if(manual)toast('Update ready. Finish or save your workout first.');return}
 if(!manual&&(releaseDialogKind||releasePromptedVersion===remote))return;
 releasePromptedVersion=remote;
 const auto=!manual&&autoUpdateSafe()&&!recentAttempt(remote);
 openUpdateDialog('available',`<h2 id="release-title">LiftTap update available</h2><p class="muted">Version ${esc(remote)} is ready. Update to load the newest features. Your saved workouts and scanner settings will remain on this device.</p>${auto?'<p class="muted">Automatically updating in 5 seconds. Tap Later to postpone.</p>':''}<div class="grid2"><button type="button" class="btn outline full" id="release-later">Later</button><button type="button" class="btn primary full" id="release-apply">Update now</button></div>`);
 $('#release-later').onclick=closeUpdateDialog;$('#release-apply').onclick=()=>applyPublishedVersion(remote);
 if(auto)releaseTimer=setTimeout(()=>applyPublishedVersion(remote,true),5000);
}
async function checkPublishedVersion(manual=false){
 if(releaseCheckInProgress){if(manual)toast('Checking for updates…');return}
 if(!manual&&(document.hidden||Date.now()-lastReleaseCheckTime<15000))return;
 lastReleaseCheckTime=Date.now();releaseCheckInProgress=true;
 if(manual)toast('Checking for updates…');
 try{
 const response=await fetch('./version.json?check='+Date.now(),{cache:'no-store',headers:{Accept:'application/json'}});
 if(!response.ok)throw Error('Version endpoint unavailable');
 const remote=String((await response.json()).version||'').trim();
 if(!/^\d+\.\d+\.\d+$/.test(remote))throw Error('Invalid version');
 if(!isNewerVersion(remote,VERSION)){if(manual)toast(remote===VERSION?'LiftTap is up to date ✓':'This device is running a newer version than the published release.');return}
 promptRelease(remote,manual);
 }catch(e){if(manual)toast('Could not check for updates. Check your internet connection.')}finally{releaseCheckInProgress=false}
}
function initUpdates(hadExistingData){
 if('serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{releaseRegistration=reg;reg.update().catch(()=>{})}).catch(()=>{});
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!updateApplying)checkPublishedVersion()});
 }
 setTimeout(()=>checkForNewVersion(hadExistingData),400);
 setTimeout(()=>checkPublishedVersion(),2000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkPublishedVersion()});
 window.addEventListener('focus',()=>checkPublishedVersion());
 window.addEventListener('pageshow',e=>{if(e.persisted)checkPublishedVersion()});
 setInterval(()=>{if(!document.hidden)checkPublishedVersion()},60000);
}
// GARMIN_MATCH_START — deterministic, read-only overlay on existing workout records.
const GARMIN_DAY_MS=86400000;
function garminWallTime(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))return NaN;
 const n=Date.parse(value+':00Z');return Number.isFinite(n)?n:NaN;
}
function garminMatches(source,profile,data){
 const rows=source.filter(r=>!r.demo&&Array.isArray(r.people?.[profile])&&r.people[profile].length);
 const byId=new Map((data?.activities||[]).map(a=>[String(a.id),a])),result=new Map(),used=new Set();
 // The authoritative server stores both automatic and manual matches, not
 // whichever phone has the newest local copy. Never infer a match from cache.
 const manual=data?.links||{},automatic=data?.autoLinks||{},jobs=data?.jobs||{};
 for(const r of rows){
  const hasManual=Object.hasOwn(manual,r.id),hasAuto=Object.hasOwn(automatic,r.id);
  const activityId=hasManual?manual[r.id]:hasAuto?automatic[r.id]:null;
  const a=activityId!==null?byId.get(String(activityId)):null;
  const job=jobs[r.id]||{};
  const duplicate=a&&used.has(String(a.id));
  if(a&&!duplicate)used.add(String(a.id));
  const state=duplicate?'review':hasManual||hasAuto?(a?'linked':activityId===null?'unlinked':'missing'):job.state==='matched'?'missing':job.state||'waiting';
  result.set(r.id,{activity:a&&!duplicate?a:null,manual:hasManual,state,nextAttempt:job.nextAttempt??null,lastAttempt:job.lastAttempt??null,attempts:job.attempts??0});
 }
 return result;
}
function garminCandidates(r,data){
 const t=garminWallTime(r.date+'T00:00');
 return (data?.activities||[]).filter(a=>{
  const d=garminWallTime(a.day+'T00:00');
  return Number.isFinite(t)&&Number.isFinite(d)&&Math.abs(d-t)<=GARMIN_DAY_MS;
 }).sort((a,b)=>a.start.localeCompare(b.start));
}
function loggedStats(record,profile){
 const sets=(record.people?.[profile]||[]).flatMap(e=>Array.isArray(e.sets)?e.sets:[]);
 const known=n=>n!==null&&n!==''&&n!==undefined&&Number.isFinite(Number(n))&&Number(n)>=0;
 const reps=sets.filter(s=>known(s.reps)),weighted=sets.filter(s=>known(s.reps)&&known(s.weight));
 return {sets:sets.length,reps:reps.length?reps.reduce((x,s)=>x+Number(s.reps),0):null,
  load:weighted.length?weighted.reduce((x,s)=>x+Number(s.reps)*Number(s.weight),0):null,
  incomplete:weighted.length!==sets.length||reps.length!==sets.length};
}
// GARMIN_MATCH_END
const LIFT_GARMIN_URL='https://macrotap.biggscorey.workers.dev/api/lifttap-garmin';
let liftGarminData=null,liftGarminBusy=false,liftGarminError='',liftGarminLastCheck=0,liftGarminCheckQueued=false,liftGarminFeedback=null;
const liftGarminMessage=code=>({rate:'Garmin is rate limiting requests. Cached activity summaries are retained.',auth:'Garmin authorization needs attention.',format:'Garmin returned an unexpected response. Cached summaries are retained.',unavailable:'Garmin temporarily unavailable. Cached summaries are retained.'})[code]||'';
function garminCheckMessage(j,extra,before){
 const d=j.profiles?.[extra.profile],job=d?.jobs?.[extra.workoutId],outcome=j.checkResult?.state;
 const who=profileName(extra.profile),next=j.checkResult?.nextAttempt;
 const at=next?' Try again after '+new Date(next).toLocaleTimeString()+'.':'';
 if(!d?.enabled)return 'Garmin is not connected for '+who+'.';
 if(job?.state==='matched'&&(d.autoLinks?.[extra.workoutId]||d.links?.[extra.workoutId]))return who+'’s Garmin activity matched.';
 if(outcome==='rate')return 'Garmin is rate limiting checks.'+at;
 if(outcome==='cooldown')return 'Garmin was checked recently.'+at;
 if(outcome==='busy')return 'A sync is already running.'+at;
 if(outcome==='discovery'||j.discoveryError)return 'Waiting for shared workout discovery. No Garmin check completed.';
 if(['auth','format','unavailable'].includes(outcome))return liftGarminMessage(outcome)||'Garmin could not be checked.';
 if(job?.state==='review')return 'Check complete: multiple possible activities. Choose the correct match.';
 if(job?.state==='unlinked')return 'This workout was intentionally left unlinked.';
 if(outcome==='checked'||job?.lastAttempt&&job.lastAttempt!==before?.lastAttempt)return 'Garmin checked for '+who+'; no matching activity found yet.';
 if(job?.state==='expired')return 'This workout’s search expired. Use Retry this profile.';
 if(!job)return 'Waiting for this workout to upload before checking Garmin.';
 return 'No new Garmin check completed. Try again shortly.';
}
function garminDuration(n){
 if(n===null||!Number.isFinite(n))return '—';
 const m=Math.round(n/60),h=Math.floor(m/60);return (h?h+'h ':'')+(m%60)+'m';
}
const garminMetric=(n,suffix='')=>typeof n==='number'&&Number.isFinite(n)?fmt(n)+suffix:'—';
function garminSettings(){
 const data=liftGarminData?.profiles;
 const lines=settings.profiles.map(p=>{
  const x=data?.[p.id];
  let state=!syncState.enabled?'Connect shared sync first':!x?'Not checked':!x.enabled?'Not connected':x.syncing?'Syncing…':x.lastSuccess?'Last synced '+new Date(x.lastSuccess).toLocaleString():'Waiting for first sync';
  const pending=Object.values(x?.jobs||{}).filter(j=>j.state==='pending');
  if(x?.enabled&&pending.length)state+=' · '+pending.length+' waiting for match';
  if(x?.error)state+=' · '+liftGarminMessage(x.error);
  return '<div class="summary-row"><span>'+esc(p.name)+'</span><small>'+esc(state)+'</small></div>';
 }).join('');
 return '<div class="card settings-panel"><div class="row between"><h2>Garmin workout stats</h2><span class="tag settings-neutral">Shared</span></div>'+
 '<p class="muted">Garmin strength summaries are matched to each person\'s lifting log. No workout, calories or other Garmin data is written back. Both profiles can view the opted-in summaries.</p>'+lines+
 (liftGarminError?'<p class="muted">'+esc(liftGarminError)+'</p>':'')+
 (liftGarminData?.discoveryError?'<p class="muted">Shared workout discovery is temporarily unavailable. It will retry automatically.</p>':'')+
 (syncState.enabled?btn(liftGarminBusy?'Checking Garmin…':'Sync Garmin now','garmin-sync','history','settings-line full',liftGarminBusy?'disabled':''):'')+
 '<p class="muted">Garmin checks start when a shared workout is uploaded, independently for each participant. Pending matches retry about every five minutes for the first hour, then every 30 minutes for up to 24 hours. Matched workouts stop syncing. Up to 90 days of initial history.</p></div>';
}
// Only an authorized, matched activity can supply summary counts. The
// exercise log and its recorded volume remain independent and unmodified.
const validGarminCount=n=>Number.isSafeInteger(n)&&n>=0;
function exactGarminDuration(n){
 if(typeof n!=='number'||!Number.isFinite(n)||n<0)return '—';
 const sec=Math.round(n),h=Math.floor(sec/3600),m=Math.floor(sec/60)%60;
 return (h?h+':':'')+(h?String(m).padStart(2,'0'):m)+':'+String(sec%60).padStart(2,'0');
}
function workoutSummaryTile(label,value,source,tone,icon,unit=''){
 return '<div class="workout-summary-tile tone-'+tone+'"><div class="workout-summary-label">'+ico(icon)+'<small>'+esc(label)+'</small></div><strong>'+esc(value)+(unit?' <span class="workout-unit">'+esc(unit)+'</span>':'')+'</strong><span class="workout-source">'+esc(source)+'</span></div>';
}
function garminStatTile(label,value,tone,icon,secondary='',effect=null){
 // An effect bar encodes the actual Garmin value on its 0–5 scale;
 // unavailable values have no filled bar, never a made-up measurement.
 const bar=typeof effect==='number'&&Number.isFinite(effect)&&effect>=0&&effect<=5
  ?'<div class="garmin-effect-track" role="meter" aria-label="'+esc(label)+'" aria-valuemin="0" aria-valuemax="5" aria-valuenow="'+effect+'"><span style="--effect-width:'+(effect/5*100)+'%"></span></div>':'';
 return '<div class="garmin-stat tone-'+tone+'"><div class="garmin-stat-label">'+ico(icon)+'<small>'+esc(label)+'</small></div><strong>'+esc(value)+'</strong>'+(secondary?'<span class="garmin-secondary">'+esc(secondary)+'</span>':'')+bar+'</div>';
}
function garminDetail(record,profile){
 if(record.demo||!record.people?.[profile]?.length)return '';
 const stats=loggedStats(record,profile),data=syncState.enabled?liftGarminData?.profiles?.[profile]:null;
 const m=data?.enabled?garminMatches(records,profile,data).get(record.id):null,a=m?.activity;
 const setsFromGarmin=validGarminCount(a?.totalSets),repsFromGarmin=validGarminCount(a?.totalReps);
 const lift='<section class="workout-summary-card" aria-label="Workout summary"><h2>'+esc(profileName(profile))+' · Workout summary</h2><div class="workout-summary-grid">'+
  workoutSummaryTile('Sets',garminMetric(setsFromGarmin?a.totalSets:stats.sets),setsFromGarmin?'Garmin':'Whiteboard','mint','layers')+
  workoutSummaryTile('Reps',garminMetric(repsFromGarmin?a.totalReps:stats.reps),repsFromGarmin?'Garmin':'Whiteboard','violet','repeat')+
  workoutSummaryTile('Volume',garminMetric(stats.load),'Whiteboard','gold','dumbbell',stats.load==null?'':record.unit)+
  '</div>'+(stats.incomplete?'<p class="workout-summary-note">Whiteboard volume includes recorded weights and reps only.</p>':'')+'</section>';
 if(!syncState.enabled)return lift;
 const note=!data?'Garmin summaries not loaded yet.':!data.enabled?'Garmin is not connected for this profile.':m?.state==='review'?'Multiple possible activities or overlapping logged workouts; select the correct match.':m?.state==='missing'?'The saved activity summary is unavailable.':m?.state==='unlinked'?'Manually left unlinked.':m?.state==='expired'?'No confident activity matched within the retry window. Select a candidate or retry manually.':m?.state==='pending'?'Waiting for '+profileName(profile)+'’s Garmin activity.'+(m.nextAttempt?(m.nextAttempt>Date.now()?' Next automatic check around '+new Date(m.nextAttempt).toLocaleString()+'.':' Ready for the next check.'):''):'Waiting for this shared workout to be discovered.';

 let html='<section class="card garmin-dashboard stack" aria-label="Garmin activity"><div class="row between garmin-dashboard-head"><h2>Garmin activity</h2>'+(a?'<span class="garmin-match-badge">'+ico('check')+(m.manual?'Manually linked':'Auto-matched')+'</span>':'')+'</div>';
 if(a){
  const elapsed=typeof a.elapsed==='number'&&Number.isFinite(a.elapsed)&&Math.round(a.elapsed)!==Math.round(a.duration)?'Elapsed '+exactGarminDuration(a.elapsed):'';
  html+='<p class="garmin-session-meta">'+esc(fmtDate(a.day))+' · '+esc(fmtTime(a.start.slice(11,16)))+' · Strength</p><div class="garmin-metric-grid">'+
    garminStatTile('Duration',exactGarminDuration(a.duration),'blue','history',elapsed)+
    garminStatTile('Calories',garminMetric(a.calories,' kcal'),'gold','flame')+
    garminStatTile('Training load',garminMetric(a.load),'violet','chart')+
    garminStatTile('Total sets',garminMetric(a.totalSets),'mint','layers')+
    garminStatTile('Total reps',garminMetric(a.totalReps),'mint','repeat')+
    garminStatTile('Avg heart rate',garminMetric(a.avgHR,' bpm'),'rose','heart')+
    garminStatTile('Aerobic effect',garminMetric(a.aerobic),'blue','pulse','',a.aerobic)+
    garminStatTile('Anaerobic effect',garminMetric(a.anaerobic),'violet','pulse','',a.anaerobic)+
    garminStatTile('Max heart rate',garminMetric(a.maxHR,' bpm'),'rose','heart')+
    '</div><p class="garmin-source-note">Garmin Connect · Includes recorded warm-ups · — = unavailable</p>';
 }else {
  html+='<p class="muted">'+esc(note)+'</p>';
  if(m?.lastAttempt)html+='<p class="muted">Last Garmin attempt: '+esc(new Date(m.lastAttempt).toLocaleString())+'.</p>';
  if(liftGarminFeedback?.profile===profile&&liftGarminFeedback?.workoutId===record.id)html+='<p class="muted" role="status">'+esc(liftGarminFeedback.message)+'</p>';
 }
 if(data?.error)html+='<p class="muted">'+esc(liftGarminMessage(data.error))+'</p>';
 if(liftGarminError)html+='<p class="muted">'+esc(liftGarminError)+'</p>';
 if(data?.enabled){
  const options=garminCandidates(record,data);
  html+='<details><summary>Change Garmin match</summary><div class="stack"><p class="muted">Choose the correct activity for '+esc(profileName(profile))+'. Times are Central; the same activity cannot count toward two workouts.</p>'+
   '<label class="field">Garmin workout<select id="garmin-match-select"><option value="">Choose strength activity</option>'+
   options.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===a?.id?'selected':'')+'>'+esc(x.day+' · '+fmtTime(x.start.slice(11,16))+' · '+garminDuration(x.duration))+'</option>').join('')+'</select></label>'+
   (options.length?btn('Link selected activity','garmin-link','check','outline full'):'<p class="muted">No nearby strength activities found.</p>')+
   btn('Leave unlinked','garmin-unlink','x','outline full')+(m?.manual||a?btn('Reset automatic matching','garmin-clear','history','outline full'):'')+'</div></details>';
 }
 html+=(data?.enabled&&m?.state==='expired'||data?.enabled&&m?.state==='review'?btn(liftGarminBusy?'Checking Garmin…':'Retry this profile','garmin-retry','history','outline full',liftGarminBusy?'disabled':''):!a?btn(liftGarminBusy?'Checking Garmin…':'Check this profile','garmin-profile-sync','history','outline full',liftGarminBusy?'disabled':''):'')+'</section>';
 return lift+html;
}
async function runLiftGarmin(action='status',manual=false,extra={}){
 if(!syncState.enabled||!syncState.code){liftGarminData=null;liftGarminError='';return}
 if(liftGarminBusy){if(action==='check'&&!manual&&!extra.profile)liftGarminCheckQueued=true;if(manual)toast('Garmin sync is already in progress.');return}
 if(!manual&&action==='status'&&Date.now()-liftGarminLastCheck<60000)return;
 const code=syncState.code;
 const before=extra.profile&&extra.workoutId?liftGarminData?.profiles?.[extra.profile]?.jobs?.[extra.workoutId]:null;
 liftGarminBusy=true;liftGarminLastCheck=Date.now();
 if(manual&&extra.workoutId)liftGarminFeedback=null;
 if(manual&&(page==='settings'||page==='detail'))render();
 try{
  const r=await fetch(LIFT_GARMIN_URL,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+code},body:JSON.stringify({action,...extra}),cache:'no-store',signal:AbortSignal.timeout(115000)});
  const j=await r.json().catch(()=>({}));
  if(!syncState.enabled||syncState.code!==code)return;
  if(!r.ok||!j.ok)throw Object.assign(Error(j.error||'Garmin sharing is not available yet.'),{status:r.status});
  if(!j.profiles||!['coco','briggles'].every(p=>j.profiles[p]&&Array.isArray(j.profiles[p].activities)&&j.profiles[p].jobs&&j.profiles[p].autoLinks))throw Error('Garmin workout queue is not ready.');
  liftGarminData=j;liftGarminError='';
  if(manual){
   if(extra.profile&&extra.workoutId&&['check','retry','clear'].includes(action)){
    const message=garminCheckMessage(j,extra,before);
    liftGarminFeedback={profile:extra.profile,workoutId:extra.workoutId,message};
    toast(message);
   }else toast(action==='link'?'Garmin match saved.':'Garmin sync status updated.');
  }
 }catch(e){
  if(!syncState.enabled||syncState.code!==code)return;
  if(e.status===401||e.status===403||e.status===503)liftGarminData=null;
  liftGarminError=e.message==='Failed to fetch'?'Garmin sharing unavailable. Lifting history is unchanged.':e.message||'Garmin summaries unavailable.';
  if(manual)toast(liftGarminError);
 }finally{
  liftGarminBusy=false;
  if(!draft&&!scanBusy&&(page==='detail'||page==='settings')&&(manual||!document.activeElement?.matches('input,textarea,select')&&!document.querySelector('#main details[open]')))render();
  if(liftGarminCheckQueued){liftGarminCheckQueued=false;if(syncState.enabled&&syncState.code===code)runLiftGarmin('check')}
 }
}
async function changeGarminMatch(action){
 const r=records.find(x=>x.id===detailId),profile=selectedProfile;
 if(!r||r.demo||!r.people?.[profile]?.length)return;
 if(action==='garmin-profile-sync')return runLiftGarmin('check',true,{workoutId:r.id,profile});
 if(action==='garmin-clear')return runLiftGarmin('clear',true,{workoutId:r.id,profile});
 if(action==='garmin-retry')return runLiftGarmin('retry',true,{workoutId:r.id,profile});
 if(action==='garmin-unlink')return runLiftGarmin('link',true,{workoutId:r.id,profile,activityId:null});
 const activityId=$('#garmin-match-select')?.value;
 if(!activityId){toast('Choose a Garmin activity first.');return}
 if(!confirm('Link this Garmin activity to '+profileName(profile)+'\'s workout? If already linked, it will move to this workout.'))return;
 return runLiftGarmin('link',true,{workoutId:r.id,profile,activityId,move:true});
}
function initLiftGarmin(){
 setTimeout(()=>runLiftGarmin(),1200);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)runLiftGarmin()});
 window.addEventListener('focus',()=>runLiftGarmin());
 window.addEventListener('online',()=>runLiftGarmin());
 setInterval(()=>{if(!document.hidden)runLiftGarmin()},300000);
}

(async()=>{try{db=await openDB();const data=await getData();if(data){settings={...defaultSettings,...data.settings};delete settings.pin;records=data.records||[];syncState={...newSyncState(),...(data.syncState||{})};sortRecords()}render();initUpdates(Boolean(data));initSharedSync();initLiftGarmin()}catch(e){$('#main').innerHTML=`<div class="card"><h1>Storage unavailable</h1><p>${esc(e.message)}. Open LiftTap in a regular browser tab with local storage enabled.</p></div>`}})();

