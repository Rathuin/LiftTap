import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const code=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8').split('// GARMIN_MATCH_START')[1].split('(async()=>{try{db=await openDB();')[0].split('\n').slice(1).join('\n');
const record={id:'r',date:'2026-12-20',time:'11:03',unit:'lb',people:{coco:[{sets:[{weight:100,reps:10}]}],briggles:[{sets:[{weight:50,reps:10}]}]}};
const act=(id,cal,totalSets,totalReps)=>({id,totalSets,totalReps,day:'2026-12-20',start:'2026-12-20T10:00',end:'2026-12-20T11:00',duration:3600,elapsed:3600,calories:cal,avgHR:120,maxHR:150,aerobic:2.1,anaerobic:0,load:null});
const state={profiles:{coco:{enabled:true,activities:[act('101',486,21,210)],links:{},autoLinks:{r:'101'},jobs:{r:{state:'matched'}}},briggles:{enabled:true,activities:[act('202',312,20,200)],links:{},autoLinks:{r:'202'},jobs:{r:{state:'matched'}}}}};
function setup(){
 const c=vm.createContext({records:[record],syncState:{enabled:true,code:'fake-code'},settings:{profiles:[{id:'coco',name:'Coco'},{id:'briggles',name:'Briggles'}]},esc:x=>String(x??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])),ico:n=>'<i aria-hidden="true" data-icon="'+n+'"></i>',fmt:n=>String(n),fmtDate:x=>x,fmtTime:x=>x,profileName:x=>x==='coco'?'Coco':'Briggles',btn:(l,a)=>'<button data-action="'+a+'">'+l+'</button>',draft:null,scanBusy:false,page:'home',document:{activeElement:null,querySelector:()=>null},render:()=>{},toast:()=>{},AbortSignal,...{fetch:async()=>({ok:true,json:async()=>state})}});
 vm.runInContext(code+'\nthis.api={garminDetail,garminSettings,runLiftGarmin,changeGarminMatch,setData:x=>liftGarminData=x};',c);
 return {c,api:c.api};
}
test('renders correct selected profile Garmin and lift stats; unavailable is not zero',()=>{
 const {api}=setup();api.setData(state);
 const a=api.garminDetail(record,'coco'),b=api.garminDetail(record,'briggles');
 assert.match(a,/486 kcal/);assert.doesNotMatch(a,/312 kcal/);assert.match(a,/1000 <span class="workout-unit">lb/);
 assert.match(b,/312 kcal/);assert.doesNotMatch(b,/486 kcal/);assert.match(b,/500 <span class="workout-unit">lb/);
 assert.match(a,/Training load<\/small><\/div><strong>—/);assert.match(a,/Anaerobic effect<\/small><\/div><strong>0/);
 assert.doesNotMatch(api.garminDetail({...record,demo:true},'coco'),/Garmin/);
});
test('manual choices, separate profile settings, and pause hides sensitive metrics',()=>{
 const {c,api}=setup();api.setData(state);assert.match(api.garminSettings(),/Coco/);assert.match(api.garminSettings(),/Briggles/);
 assert.match(api.garminDetail(record,'coco'),/Link selected activity/);
 c.syncState.enabled=false;assert.doesNotMatch(api.garminDetail(record,'coco'),/486 kcal/);
 assert.match(api.garminSettings(),/Connect shared sync first/);
});
test('authenticated request uses only existing private sync code and status; no activity request when paused',async()=>{
 const {c,api}=setup();let requests=[];
 c.fetch=async(url,opts)=>{requests.push([url,opts]);return {ok:true,json:async()=>({ok:true,...state})}};
 await api.runLiftGarmin('status',true);assert.equal(requests.length,1);assert.equal(requests[0][1].headers.Authorization,'Bearer fake-code');assert.deepEqual(JSON.parse(requests[0][1].body),{action:'status'});
 assert.match(api.garminDetail(record,'coco'),/486 kcal/);
 c.syncState.enabled=false;await api.runLiftGarmin('sync',true);assert.equal(requests.length,1);assert.doesNotMatch(api.garminDetail(record,'coco'),/486 kcal/);
});

test('pending Bri and matched Coco display distinct statuses and do not show stale cached activity',()=>{
 const {api}=setup(),mixed=structuredClone(state);mixed.profiles.briggles.autoLinks={};mixed.profiles.briggles.jobs={r:{state:'pending',nextAttempt:Date.now()+300000,attempts:1}};
 api.setData(mixed);
 const a=api.garminDetail(record,'coco'),b=api.garminDetail(record,'briggles');
 assert.match(a,/486 kcal/);assert.match(b,/Waiting for Briggles/);assert.doesNotMatch(b,/312 kcal/);
 assert.match(api.garminSettings(),/1 waiting for match/);
});


test('Garmin totals drive the summary for each matched profile; volume and original sets remain whiteboard data',()=>{
 const {c,api}=setup();api.setData(state);const original=JSON.stringify(record);
 for(const [p,sets,reps,volume] of [['coco',21,210,1000],['briggles',20,200,500]]){
  const [board,garmin]=api.garminDetail(record,p).split('<h2>Garmin activity</h2>');
  assert.ok(board.includes('<small>Sets</small></div><strong>'+sets+'</strong><span class="workout-source">Garmin'));
  assert.ok(board.includes('<small>Reps</small></div><strong>'+reps+'</strong><span class="workout-source">Garmin'));
  assert.ok(board.includes('<small>Volume</small></div><strong>'+volume+' <span class="workout-unit">lb</span></strong><span class="workout-source">Whiteboard'));
  assert.ok(garmin.includes('<small>Total sets</small></div><strong>'+sets+'</strong>'));
  assert.ok(garmin.includes('<small>Total reps</small></div><strong>'+reps+'</strong>'));
  assert.equal(JSON.stringify(record),original);
 }
 const missing=structuredClone(state);delete missing.profiles.coco.activities[0].totalSets;missing.profiles.coco.activities[0].totalReps=null;
 api.setData(missing);
 const html=api.garminDetail(record,'coco');
 assert.match(html,/Total sets<\/small><\/div><strong>—/);
 assert.match(html,/Total reps<\/small><\/div><strong>—/);
 assert.match(html,/<small>Sets<\/small><\/div><strong>1<\/strong><span class="workout-source">Whiteboard/);
 assert.match(html,/<small>Reps<\/small><\/div><strong>10<\/strong><span class="workout-source">Whiteboard/);
 c.syncState.enabled=false;api.setData(state);
 assert.match(api.garminDetail(record,'coco'),/<small>Sets<\/small><\/div><strong>1/);
 assert.doesNotMatch(api.garminDetail(record,'coco'),/<h2>Garmin activity<\/h2>/);
});
test('compact Garmin dashboard shows every metric, exact duration, optional elapsed and actual effect fills',()=>{
 const {api}=setup(),data=structuredClone(state);
 Object.assign(data.profiles.coco.activities[0],{duration:3878.569,elapsed:3884,load:45,aerobic:1.9,anaerobic:2.1});
 api.setData(data);
 const html=api.garminDetail(record,'coco').split('<h2>Garmin activity</h2>')[1];
 for(const label of ['Duration','Calories','Training load','Total sets','Total reps','Avg heart rate','Max heart rate','Aerobic effect','Anaerobic effect'])assert.ok(html.includes('<small>'+label+'</small>'));
 assert.match(html,/<strong>1:04:39<\/strong>/);
 assert.match(html,/Elapsed 1:04:44/);
 assert.match(html,/aria-valuenow="1.9"/);assert.match(html,/aria-valuenow="2.1"/);
 assert.equal((html.match(/class="garmin-stat tone-/g)||[]).length,9);
});
test('matched zero counts remain zero; unlinked or pending cache cannot replace recorded counts',()=>{
 const {api}=setup(),data=structuredClone(state);
 Object.assign(data.profiles.coco.activities[0],{totalSets:0,totalReps:0});
 api.setData(data);assert.match(api.garminDetail(record,'coco'),/<small>Sets<\/small><\/div><strong>0<\/strong><span class="workout-source">Garmin/);
 data.profiles.coco.autoLinks={};data.profiles.coco.jobs.r={state:'pending'};
 api.setData(data);assert.match(api.garminDetail(record,'coco'),/<small>Sets<\/small><\/div><strong>1<\/strong><span class="workout-source">Whiteboard/);
 assert.doesNotMatch(api.garminDetail(record,'coco'),/486 kcal/);
});

test('Check this profile targets the visible workout and discloses cooldown instead of false success',async()=>{
 const {c,api}=setup(),pending=structuredClone(state);
 pending.profiles.coco.autoLinks={};pending.profiles.coco.activities=[];pending.profiles.coco.jobs.r={state:'pending',nextAttempt:Date.now()-1000,lastAttempt:Date.now()-30000};
 api.setData(pending);
 c.detailId='r';c.selectedProfile='coco';c.page='detail';
 let body,feedback,rendered=0;
 c.toast=x=>{feedback=x};c.render=()=>{rendered++};
 c.fetch=async(url,opts)=>{body=JSON.parse(opts.body);return {ok:true,json:async()=>({ok:true,...pending,checkResult:{state:'cooldown',nextAttempt:Date.now()+30000}})}};
 await api.changeGarminMatch('garmin-profile-sync');
 assert.deepEqual(body,{action:'check',workoutId:'r',profile:'coco'});
 assert.match(feedback,/checked recently/);assert.ok(rendered>=2);
 const html=api.garminDetail(record,'coco');assert.match(html,/Last Garmin attempt/);assert.match(html,/Ready for the next check/);assert.match(html,/checked recently/);
 assert.doesNotMatch(api.garminDetail(record,'briggles'),/checked recently/);
 c.fetch=async()=>({ok:true,json:async()=>({ok:true,...state,checkResult:{state:'checked'}})});
 await api.changeGarminMatch('garmin-profile-sync');
 assert.match(feedback,/Coco’s Garmin activity matched/);
 assert.match(api.garminDetail(record,'coco'),/Total sets<\/small><\/div><strong>21/);
});
test('a real check with no match reports no matching activity; old server no-op is not reported as success',async()=>{
 const {c,api}=setup(),pending=structuredClone(state);
 pending.profiles.coco.autoLinks={};pending.profiles.coco.activities=[];pending.profiles.coco.jobs.r={state:'pending',nextAttempt:Date.now()+300000,lastAttempt:Date.now()-1000};
 api.setData(pending);let feedback;c.toast=x=>feedback=x;
 c.fetch=async()=>({ok:true,json:async()=>({ok:true,...pending,checkResult:{state:'checked'}})});
 await api.runLiftGarmin('check',true,{profile:'coco',workoutId:'r'});
 assert.match(feedback,/no matching activity found yet/);
 c.fetch=async()=>({ok:true,json:async()=>({ok:true,...pending})});
 await api.runLiftGarmin('check',true,{profile:'coco',workoutId:'r'});
 assert.match(feedback,/No new Garmin check completed/);
});
