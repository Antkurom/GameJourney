export const interestGroups=[
 {name:'Genres',values:['Action','Adventure','RPG','Strategy','Simulation','Racing','Puzzle','Platformer','Roguelike','Casual','Sports','Shooter']},
 {name:'Mechanics',values:['Movement and mastery','Optimizing movement','Improving personal records','Exploration','Building and managing','Solving puzzles','Collecting achievements','Experimenting with builds']},
 {name:'Experiences',values:['Challenging','Relaxing','Fast-paced','Story-rich','Atmospheric','Creative','Competitive','Social','Strategic']}
] as const;
export const strategies=[{key:'balanced',name:'Balanced experiences'},{key:'unfinished',name:'Finish what I started'},{key:'favorites',name:'Match my interests'},{key:'explore',name:'Discover unplayed games'},{key:'random',name:'Surprise me'},{key:'manual',name:'Choose myself'}] as const;
export function normalize(value:string){return value.toLowerCase().trim().replace(/[^a-z0-9]+/g,' ').trim();}
export function validInterests(values:string[]){const allowed=new Set<string>(interestGroups.flatMap(g=>[...g.values]));return [...new Set(values)].filter(v=>allowed.has(v));}
export function validStrategy(value:string){return strategies.some(s=>s.key===value);}
export type Candidate={id:string;title:string;state:string;storyFinished:boolean;reached:boolean;open:boolean;queued:boolean;active:boolean;tags:string[];collections:string[];played:boolean;knownUnplayed?:boolean};
export function eligible(g:Candidate){return !g.queued&&!g.active&&g.state!=='ACTIVE'&&g.state!=='RETIRED'&&!g.collections.includes('avoid')&&(g.open||(!g.reached&&!g.storyFinished));}
const experienceGroups=[['challenging','movement and mastery','optimizing movement','improving personal records','competitive','fast paced'],['relaxing','cozy games','cozy'],['puzzle','solving puzzles','strategy','strategic'],['story rich','exploration','adventure'],['social','only with friends','multiplayer']];
function evidence(g:Candidate){return new Set(g.tags.map(normalize));}
function groups(g:Candidate){const tags=evidence(g);return experienceGroups.flatMap((list,i)=>list.some(t=>tags.has(t))?[i]:[]);}
export function recommend(games:Candidate[],interests:string[],strategy:string,limit=4,random=Math.random){
 if(strategy==='manual')return [];
 const liked=new Set(interests.map(normalize));
 const favorites=games.filter(g=>g.collections.includes('favorites'));
 const favoriteTags=new Set(favorites.flatMap(g=>g.tags.map(normalize)));
 const pool=games.filter(eligible).map(g=>{const tags=evidence(g);const matches=[...liked].filter(t=>tags.has(t));const shared=[...favoriteTags].filter(t=>tags.has(t)&&!liked.has(t));const unfinished=g.state==='PAUSED'||g.played;const want=g.collections.includes('want');const score=matches.length*8+shared.length*3+(want?6:0)+(strategy==='unfinished'&&unfinished?20:0)+(strategy==='explore'&&g.knownUnplayed?20:0)+(strategy==='balanced'&&unfinished?3:0);return {game:g,score,matches,shared,unfinished,want,random:random()};});
 const picked:typeof pool=[];const used=new Set<number>();
 while(pool.length&&picked.length<Math.max(0,Math.min(10,limit))){
  pool.sort((a,b)=>{if(strategy==='random')return a.random-b.random;const bonus=(x:typeof a)=>strategy==='balanced'&&groups(x.game).some(n=>!used.has(n))?12:0;return b.score+bonus(b)-a.score-bonus(a)||a.game.title.localeCompare(b.game.title)||a.game.id.localeCompare(b.game.id);});
  const item=pool.shift()!;picked.push(item);for(const n of groups(item.game))used.add(n);
 }
 return picked.map(x=>({game:x.game,reason:[...x.matches.map(t=>`Interest: ${t}`),...x.shared.slice(0,2).map(t=>`Shared with favorites: ${t}`),...(strategy==='balanced'&&groups(x.game).length?[`Known tags: ${x.game.tags.slice(0,3).join(', ')}`]:[]),...(x.want?['Want to play']:[]),...(x.unfinished?['Previously played']:[]),...(strategy==='explore'&&x.game.knownUnplayed?['No recorded Steam playtime']:[])].join(' · ')||'Explore a game from your library — no preference match known.'}));
}

// Everyday suggestions include active and queued games, unlike starter recommendations.
export const dailyMoods=[{key:'challenge',name:'Something challenging'},{key:'relax',name:'Something relaxing'},{key:'think',name:'Something to think about'},{key:'progress',name:'Continue my progress'},{key:'discover',name:'Try something new'},{key:'random',name:'Surprise me'}] as const;
export type DailyMood=typeof dailyMoods[number]['key'];
export function dailySuggestions<T extends Candidate>(games:T[],interests:string[],mood:DailyMood,limit=8,random=Math.random){
 const liked=new Set(interests.map(normalize));
 const moodTags=mood==='challenge'?experienceGroups[0]:mood==='relax'?experienceGroups[1]:mood==='think'?experienceGroups[2]:[];
 const pool=games.filter(g=>g.state!=='RETIRED'&&!g.collections.includes('avoid')&&(g.open||(!g.reached&&!g.storyFinished))).flatMap(game=>{
  const tags=evidence(game),matches=moodTags.filter(t=>tags.has(t));
  if(moodTags.length&&!matches.length)return [];
  if(mood==='progress'&&!game.played&&!game.active)return [];
  if(mood==='discover'&&!game.knownUnplayed)return [];
  const reasons=[...matches.map(t=>`Known tag: ${t}`),...(game.active?['In your rotation']:game.queued?['In your queue']:[]),...(mood==='progress'&&game.played?['Previously played']:[]),...(mood==='discover'?['No recorded Steam playtime']:[])];
  const score=matches.length*10+[...liked].filter(t=>tags.has(t)).length*3+(game.active?5:game.queued?3:0)+(game.collections.includes('want')?2:0);
  return [{game,score,tie:random(),reason:reasons.join(' · ')||'A game from your library'}];
 });
 pool.sort((a,b)=>mood==='random'?a.tie-b.tie:b.score-a.score||a.game.title.localeCompare(b.game.title));
 return pool.slice(0,Math.max(0,Math.min(limit,20))).map(({game,reason})=>({game,reason}));
}
