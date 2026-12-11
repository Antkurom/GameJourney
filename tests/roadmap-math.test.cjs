/* eslint-disable @typescript-eslint/no-require-imports */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ts=require('typescript');
const filename=path.join(__dirname,'../src/lib/roadmap-math.ts');
const compiled=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2017}}).outputText;
const moduleExports={};
// Compile the pure TypeScript utility using the existing project dependency.
new Function('exports',compiled)(moduleExports);
const {capacityEstimate,allocate,rankCandidates,parseHours,hoursInput,monthFrom,nextMonth}=moduleExports;
const c=(id,priority,score,remaining=null)=>({id,title:id,priority,score,remaining,goalId:null,estimateSource:remaining===null?'UNKNOWN':'MANUAL',lastPlay:0,reason:'Test'});
test('42 hours over 28 days gives 45 hours in a 30-day month',()=>assert.deepEqual(capacityEstimate(42*3600,28,30,null),{minutes:2700,source:'OBSERVED'}));
test('insufficient, provisional, manual and observed zero capacity are distinct',()=>{
 assert.equal(capacityEstimate(3600,13,30,null).minutes,null);
 assert.equal(capacityEstimate(3600,14,30,null).source,'PROVISIONAL');
 assert.deepEqual(capacityEstimate(0,0,30,0),{minutes:0,source:'MANUAL'});
 assert.deepEqual(capacityEstimate(0,28,30,null),{minutes:0,source:'OBSERVED'});
});
test('manual queue and active order take precedence over scores',()=>assert.deepEqual(rankCandidates([c('auto',1000000000,100),c('queue',100,0),c('active',0,0)]).map(x=>x.id),['active','queue','auto']));
test('reserve and exploratory allocation respect total budget',()=>{
 const result=allocate(240,25,[c('a',0,0),c('b',100,0,1000)]);
 assert.equal(result.reserve,60);assert.deepEqual(result.items.map(x=>x.minutes),[120,60]);assert.equal(result.unallocated,0);
});
test('all reserve, no candidates and known zero estimate',()=>{
 assert.equal(allocate(120,100,[c('a',0,0)]).items.length,0);
 assert.equal(allocate(120,25,[]).unallocated,90);
 assert.equal(allocate(120,0,[c('a',0,0,0)]).items.length,0);
});
test('hour input round trips every integer minute in a monthly budget',()=>{
 for(let i=0;i<=744*60;i++)assert.equal(parseHours(hoursInput(i)),i);
 assert.equal(parseHours('-1'),null);assert.equal(parseHours('745'),null);assert.equal(parseHours('NaN'),null);
});
test('month parsing and December rollover',()=>{
 assert.equal(monthFrom('2026-13'),null);assert.equal(nextMonth(monthFrom('2026-12')).toISOString(),'2027-01-01T00:00:00.000Z');
});
