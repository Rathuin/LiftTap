import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const code=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8').split('// GARMIN_MATCH_START')[1].split('(async()=>{try{db=await openDB();')[0].split('\n').slice(1).join('\n');
const record={id:'r',date:'2026-12-20',time:'11:03',unit:'lb',people:{coco:[{sets:[{weight:100,reps:10}]}],briggles:[{sets:[{weight:50,reps:10}]}]}};
const act=(id,cal)=>({id,day:'2026-12-20',start:'2026-12-20T10:00',end:'2026-12-20T11:00',duration:3600,elapsed:3600,calories:cal,avgHR:120,maxHR:150,aerobic:2.1,anaerobic:0,load:null});
const state={profiles:{coco:{enabled:true,activities:[act('101',486)],links:{},autoLinks:{r:'101'},jobs:{r:{state:'matched'}}},briggles:{enabled:true,activities:[act('202',312)],links:{},autoLinks:{r:'202'},jobs:{r:{state:'matched'}}}}};
function setup(){
 const c=vm.createContext({records:[record],syncState:{enabled:true,code:'fake-code'},settings:{profiles:[{id:'coco',name:'Coco'},{id:'briggles',name:'Briggles'}]},esc:x=>String(x??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])),fmt:n=>String(n),fmtDate:x=>x,fmtTime:x=>x,profileName:x=>x==='coco'?'Coco':'Briggles',btn:(l,a)=>'<button data-action="'+a+'">'+l+'</button>',draft:null,scanBusy:false,page:'home',document:{activeElement:null,querySelector:()=>null},render:()=>{},toast:()=>{},AbortSignal,...{fetch:async()=>({ok:true,json:async()=>state})}});
 vm.runInContext(code+'\nthis.api={garminDetail,garminSettings,runLiftGarmin,setData:x=>liftGarminData=x};',c);
 return {c,api:c.api};
}
test('renders correct selected profile Garmin and lift stats; unavailable is not zero',()=>{
 const {api}=setup();api.setData(state);
 const a=api.garminDetail(record,'coco'),b=api.garminDetail(record,'briggles');
 assert.match(a,/486 kcal/);assert.doesNotMatch(a,/312 kcal/);assert.match(a,/1000 lb/);
 assert.match(b,/312 kcal/);assert.doesNotMatch(b,/486 kcal/);assert.match(b,/500 lb/);
 assert.match(a,/Training load<\/small><strong>—/);assert.match(a,/Anaerobic effect<\/small><strong>0/);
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
