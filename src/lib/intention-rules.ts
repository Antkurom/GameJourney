export type Rule={collection:string;count:number;method:'random'|'unfinished'|'interests'};
export type Choice={id:string;title:string;state:string;reached:boolean;storyFinished:boolean;open:boolean;played:boolean;knownUnplayed?:boolean;steamAppId?:number|null;tags:string[];collections:string[]};
export function parseRules(raw:unknown):Rule[]|null {
 if(!Array.isArray(raw)||raw.length>8)return null;
 const rules:Rule[]=[];
 for(const v of raw){if(!v||typeof v!=='object'||typeof v.collection!=='string'||!v.collection||v.collection.length>100||!Number.isInteger(v.count)||v.count<1||v.count>10||!['random','unfinished','interests'].includes(v.method))return null;rules.push({collection:v.collection,count:v.count,method:v.method});}
 return rules;
}
export function organized(g:Choice){return g.collections.length>0||g.reached||g.storyFinished||['ACTIVE','PAUSED','RETIRED'].includes(g.state);}
export function inCollection(g:Choice,key:string){switch(key){case 'all':return true;case 'uncategorized':return !organized(g);case 'playing':return g.state==='ACTIVE';case 'paused':return g.state==='PAUSED';case 'unplayed':return g.state==='UNPLAYED'&&(g.knownUnplayed===true||g.steamAppId===null)&&!g.played;default:return g.collections.includes(key);}}
export function suggest(games:Choice[],rules:Rule[],existing:string[],interests:string[],random=Math.random){
 const taken=new Set(existing),liked=new Set(interests.map(x=>x.toLowerCase().trim())),out:{id:string;collection:string}[]=[];
 for(const rule of rules){const pool=games.filter(g=>!taken.has(g.id)&&g.state!=='RETIRED'&&!g.collections.includes('avoid')&&(g.open||(!g.reached&&!g.storyFinished))&&inCollection(g,rule.collection)).map(g=>({g,tie:random(),score:rule.method==='unfinished'?(g.played?1:0):rule.method==='interests'?g.tags.filter(t=>liked.has(t.toLowerCase().trim())).length:0}));pool.sort((a,b)=>b.score-a.score||a.tie-b.tie);for(const {g} of pool.slice(0,rule.count)){taken.add(g.id);out.push({id:g.id,collection:rule.collection});}}
 return out;
}
