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
test('server-persisted matches are distinct for each profile regardless of local save order',()=>{
 const r=record('r','11:05'),a=activity('c'),b=activity('b','10:05','11:04');
 assert.equal(garminMatches([r],'coco',{activities:[a],autoLinks:{r:'c'}}).get('r').activity.id,'c');
 assert.equal(garminMatches([r],'briggles',{activities:[b],autoLinks:{r:'b'}}).get('r').activity.id,'b');
});
test('Coco matched while Bri pending; cache presence alone never invents a match on a phone',()=>{
 const a=activity('a'),r=record('r','11:15'),b=activity('b');
 const m=garminMatches([r],'coco',{activities:[a],autoLinks:{r:'a'}}).get('r');
 const n=garminMatches([r],'briggles',{activities:[b],jobs:{r:{state:'pending',nextAttempt:120,attempts:2}}}).get('r');
 assert.equal(m.state,'linked');assert.equal(n.state,'pending');assert.equal(n.activity,null);assert.equal(n.nextAttempt,120);
});
test('renders server review status; guards a malformed duplicate and preserves manual precedence',()=>{
 const a=activity('a'),b=activity('b'),r=record('r','11:15'),x=record('x','11:20');
 let m=garminMatches([r,x],'coco',{activities:[a,b],jobs:{r:{state:'review'},x:{state:'expired'}}});
 assert.equal(m.get('r').activity,null);assert.equal(m.get('x').state,'expired');
 m=garminMatches([r,x],'coco',{activities:[a],autoLinks:{r:'a',x:'a'}});assert.equal(m.get('r').activity.id,'a');assert.equal(m.get('x').activity,null);
 m=garminMatches([r],'coco',{activities:[a,b],autoLinks:{r:'a'},links:{r:'b'}});assert.equal(m.get('r').activity.id,'b');assert.equal(m.get('r').manual,true);
 m=garminMatches([r],'coco',{activities:[a],links:{r:null},autoLinks:{r:'a'}});assert.equal(m.get('r').state,'unlinked');assert.equal(m.get('r').activity,null);
});
test('empty participants, sample records, nonmatching profile are excluded',()=>{
 const a=activity('a'),data={activities:[a],autoLinks:{r:'a'}},r=record('r','11:15',{briggles:[{sets:[]}]});
 assert.equal(garminMatches([r],'coco',data).has('r'),false);
 assert.equal(garminMatches([{...record('r','11:15'),demo:true}],'coco',data).has('r'),false);
 assert.equal(garminMatches([record('r','11:15')],'briggles',{activities:[]}).get('r').state,'waiting');
});
test('lifting summary separately counts logged reps and volume, missing not zero',()=>{
 const r=record('r','11:15',{coco:[{sets:[{weight:100,reps:10},{weight:'',reps:12},{weight:90,reps:''}]}],briggles:[{sets:[{weight:25,reps:10}]}]});
 const a=loggedStats(r,'coco'),b=loggedStats(r,'briggles');
 assert.equal(a.sets,3);assert.equal(a.reps,22);assert.equal(a.load,1000);assert.equal(a.incomplete,true);
 assert.equal(b.load,250);assert.equal(b.incomplete,false);assert.equal(loggedStats(r,'missing').load,null);
});
test('manual choices restricted to nearby day, including midnight boundary',()=>{
 const r=record('r','00:05',undefined,'2026-12-21');
 assert.equal(garminCandidates(r,{activities:[activity('a'),activity('b','10:00','11:00','2026-12-18')]}).length,1);
});
