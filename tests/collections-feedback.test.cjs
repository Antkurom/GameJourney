/* eslint-disable @typescript-eslint/no-require-imports */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ts=require('typescript');
function load(name){const source=fs.readFileSync(path.join(__dirname,`../src/lib/${name}.ts`),'utf8');const out=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;const exports={};new Function('exports','require',out)(exports,()=>({}));return exports;}
const {feedbackFor,mutationResponse}=load('mutation-feedback');
const {collectionName,customKey,validCollectionName,collectionFilter,selectableKey}=load('collections');
test('success and failure are not confused with redirect status',()=>{
 assert.equal(feedbackFor('/app/rotation?notice=queue_saved').ok,true);
 assert.equal(feedbackFor('/app/rotation?notice=full').ok,false);
 assert.equal(feedbackFor('/app/library/g?notice=completed').ok,true);
 assert.equal(feedbackFor('/app/library/g?notice=stale_goal').ok,false);
 assert.equal(feedbackFor('/app/settings?steam=cooldown').ok,false);
 assert.equal(feedbackFor('/app/library?notice=collection_exists').ok,false);
 assert.equal(feedbackFor('/app/library?notice=queued').ok,true);
 assert.equal(feedbackFor('/app/library/g').ok,true);
 assert.equal(feedbackFor('/app/library?notice=unknown').ok,false);
});
test('native forms keep their existing redirects, opt-in JSON returns feedback',async()=>{
 const response=()=>new Response(null,{status:303,headers:{Location:'/app/rotation?notice=queue_saved'}});
 const native=new Request('https://example.test/api',{method:'POST'});
 assert.equal(mutationResponse(native,response()).status,303);
 const enhanced=new Request('https://example.test/api',{method:'POST',headers:{'x-gj-feedback':'1'}});
 const result=mutationResponse(enhanced,response());assert.equal(result.status,200);assert.equal((await result.json()).ok,true);
 assert.equal(mutationResponse(enhanced,new Response(null,{status:303,headers:{Location:'/app/rotation?notice=conflict'}})).status,409);
 assert.equal(mutationResponse(enhanced,new Response('Invalid origin',{status:403})).status,403);
 assert.equal(mutationResponse(enhanced,new Response(null,{status:303,headers:{Location:'https://evil.test'}})).status,500);
});
test('collection names are normalized, reserved names and invalid lengths rejected',()=>{
 assert.equal(collectionName('  Movement   and mastery  '),'Movement and mastery');
 assert.equal(customKey('Movement and Mastery'),'custom:movement and mastery');
 for(const name of ['Favorites','ALL GAMES',"Don't want to play",'','x'.repeat(81)])assert.equal(validCollectionName(name),false,name);
 assert.equal(validCollectionName('Movement and mastery'),true);
 assert.equal(selectableKey('custom:my games'),true);assert.equal(selectableKey('all'),false);
});
test('system collections use state and reached goals, not new completion dates',()=>{
 assert.deepEqual(collectionFilter('paused'),{activityState:'PAUSED'});
 assert.deepEqual(collectionFilter('full'),{goals:{some:{type:'FULL_COMPLETION',status:'REACHED'}}});
 assert.deepEqual(collectionFilter('custom:my games'),{collectionMemberships:{some:{collection:{key:'custom:my games'}}}});
 assert.deepEqual(collectionFilter('all'),{});
});
