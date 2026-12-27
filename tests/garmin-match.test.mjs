import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const content=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const code=content.split('// GARMIN_MATCH_START')[1].split('// GARMIN_MATCH_END')[0].split('\n').slice(1).join('\n');
const context=vm.createContext({});vm.runInContext(code+'\nthis.api={garminMatches,garminCandidates,loggedStats};',context);
const {garminMatches,garminCandidates,loggedStats}=context.api;
const record=(id,time,people={coco:[{sets:[{weight:100,reps:10}]}],briggles:[{sets:[{weight:50,reps:10}]}]},date='2026-12-20')=>({id,date,time,people});
const activity=(id,start='10:00',end='11:00',day='2026-12-20')=>({id,day,start:day+'T'+start,end:day+'T'+end});
test('matches the shared log independently to each profile activity',()=>{
 const r=record('r','11:05'),a=activity('c'),b=activity('b','10:05','11:04');
 assert.equal(garminMatches([r],'coco',{activities:[a]}).get('r').activity.id,'c');
 assert.equal(garminMatches([r],'briggles',{activities:[b]}).get('r').activity.id,'b');
});
test('multiple plausible activities or records never auto-match; no duplicate activity',()=>{
 const a=activity('a'),b=activity('b','10:30','11:30');
 assert.equal(garminMatches([record('r','11:25')],'coco',{activities:[a,b]}).get('r').state,'review');
 const m=garminMatches([record('r','11:15'),record('x','11:20')],'coco',{activities:[a]});
 assert.equal(m.get('r').activity,null);assert.equal(m.get('x').activity,null);
});
test('manual choice reserves activity, intentional unlink does not rematch',()=>{
 const a=activity('a'),data={activities:[a],links:{r:'a'}},r=record('r','11:15'),x=record('x','11:20');
 let m=garminMatches([r,x],'coco',data);assert.equal(m.get('r').activity.id,'a');assert.equal(m.get('x').activity,null);
 m=garminMatches([r],'coco',{activities:[a],links:{r:null}});assert.equal(m.get('r').state,'unlinked');
});
test('wrong dates, empty profiles and sample records are excluded',()=>{
 const a=activity('a'),data={activities:[a]},r=record('r','11:15',{briggles:[{sets:[]}]});
 assert.equal(garminMatches([r],'coco',data).has('r'),false);
 assert.equal(garminMatches([{...record('r','11:15'),demo:true}],'coco',data).has('r'),false);
 assert.equal(garminMatches([record('r','11:15',undefined,'2026-12-18')],'coco',data).get('r').activity,null);
});
test('late night log can match previous-day workout near midnight',()=>{
 const a={...activity('a','23:00','23:50','2026-12-20')};
 assert.equal(garminMatches([record('r','00:05',undefined,'2026-12-21')],'coco',{activities:[a]}).get('r').activity.id,'a');
});
test('lifting summary separately counts logged reps and volume, missing not zero',()=>{
 const r=record('r','11:15',{coco:[{sets:[{weight:100,reps:10},{weight:'',reps:12},{weight:90,reps:''}]}],briggles:[{sets:[{weight:25,reps:10}]}]});
 const a=loggedStats(r,'coco'),b=loggedStats(r,'briggles');
 assert.equal(a.sets,3);assert.equal(a.reps,22);assert.equal(a.load,1000);assert.equal(a.incomplete,true);
 assert.equal(b.load,250);assert.equal(b.incomplete,false);
 assert.equal(loggedStats(r,'missing').load,null);
});
test('manual choices restricted to nearby day, including midnight boundary',()=>{
 const r=record('r','00:05',undefined,'2026-12-21');
 assert.equal(garminCandidates(r,{activities:[activity('a'),activity('b','10:00','11:00','2026-12-18')]}).length,1);
});
