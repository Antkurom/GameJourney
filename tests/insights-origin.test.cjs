/* eslint-disable @typescript-eslint/no-require-imports */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ts=require('typescript');
function load(name){const filename=path.join(__dirname,`../src/lib/${name}.ts`);const out=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;const exports={};new Function('exports',out)(exports);return exports;}
const {dailyActive,summarize,periodFor}=load('insights-math');
const {isTrustedMutation,trustedAppOrigins}=load('request-origin');
const d=s=>new Date(s);
const record=(overrides={})=>({userGameId:'a',localDate:d('2026-12-10'),timePrecision:'DURATION_ONLY',startedAt:null,endedAt:null,activeSeconds:3600,playMode:'COMMITTED',purpose:'STORY',mood:null,breaks:[],...overrides});
test('manual session uses reported date',()=>assert.deepEqual(dailyActive(record(),'Europe/Riga'),[{day:'2026-12-10',seconds:3600}]));
test('exact timer splits at Riga midnight and excludes break spanning midnight',()=>{
 const s=record({timePrecision:'EXACT',startedAt:d('2026-12-10T21:00Z'),endedAt:d('2026-12-10T23:00Z'),activeSeconds:5400,breaks:[{startedAt:d('2026-12-10T21:45Z'),endedAt:d('2026-12-10T22:15Z')}]});
 assert.deepEqual(dailyActive(s,'Europe/Riga'),[{day:'2026-12-10',seconds:2700},{day:'2026-12-11',seconds:2700}]);
 const result=summarize([s],'Europe/Riga','2026-12-11','2026-12-12');assert.equal(result.seconds,2700);assert.equal(result.sessions,0);assert.equal(result.average,null);assert.equal(result.games.size,1);
});
test('DST spring transition conserves duration',()=>{
 const s=record({timePrecision:'EXACT',startedAt:d('2026-03-28T21:00Z'),endedAt:d('2026-03-29T22:00Z'),activeSeconds:90000});
 assert.deepEqual(dailyActive(s,'Europe/Riga'),[{day:'2026-03-28',seconds:3600},{day:'2026-03-29',seconds:82800},{day:'2026-03-30',seconds:3600}]);
});
test('rounding conserves stored duration',()=>{
 const s=record({timePrecision:'EXACT',startedAt:d('2026-12-10T21:59:58.900Z'),endedAt:d('2026-12-10T22:00:02.200Z'),activeSeconds:3});assert.equal(dailyActive(s,'Europe/Riga').reduce((n,r)=>n+r.seconds,0),3);
});
test('distinct games, first recorded date and unreported mood',()=>{
 const s=summarize([record({localDate:d('2026-11-01')}),record({mood:'POSITIVE'}),record({userGameId:'b',playMode:'SPONTANEOUS',mood:'NEUTRAL'})],'Europe/Riga','2026-12-01','2026-12-12');
 assert.equal(s.seconds,7200);assert.equal(s.sessions,2);assert.equal(s.first,1);assert.equal(s.games.size,2);assert.equal(s.reported,2);assert.equal(s.modes.get('SPONTANEOUS'),3600);
 const empty=summarize([record()],'Europe/Riga','2026-12-11','2026-12-12');assert.equal(empty.average,null);assert.equal(empty.reported,0);
});
test('period dates and year rollover',()=>{assert.deepEqual(periodFor('7','2026-01-03'),{period:'7',start:'2025-12-28',end:'2026-01-04'});assert.equal(periodFor('year','2026-12-31').end,'2027-01-01');});
const req=(origin,host='localhost:3000',url='http://localhost:3000/api')=>new Request(url,{method:'POST',headers:{host,...(origin?{origin}:{})}});
test('configured public origin succeeds through HTTP proxy, unrelated and missing origins fail',()=>{
 const base='https://demo.trycloudflare.com';assert.deepEqual(trustedAppOrigins(base),[base]);assert.equal(isTrustedMutation(req(base),base),true);assert.equal(isTrustedMutation(req('https://other.trycloudflare.com'),base),false);assert.equal(isTrustedMutation(req(null),base),false);assert.equal(isTrustedMutation(req('http://localhost:3000'),base),false);
});
test('local origin also requires matching host and protocol',()=>{
 const base='http://localhost:3000';assert.equal(isTrustedMutation(req(base),base),true);assert.equal(isTrustedMutation(req('http://192.168.0.139:3000','192.168.0.139:3000'),base),true);assert.equal(isTrustedMutation(req('http://192.168.0.139:3000'),base),false);assert.equal(isTrustedMutation(req('http://evil.example','evil.example'),base),false);
});
