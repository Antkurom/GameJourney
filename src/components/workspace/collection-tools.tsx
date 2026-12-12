'use client';
import { useState } from 'react';
type Game={id:string;title:string};
export function CollectionBulk({games,collection}:{games:Game[];collection:string}){
 const [query,setQuery]=useState('');const [selected,setSelected]=useState<string[]>([]);
 const available=new Set(games.map(g=>g.id));const ids=selected.filter(id=>available.has(id));
 const matching=games.filter(g=>query.toLowerCase().trim().split(/\s+/).every(word=>g.title.toLowerCase().includes(word)));
 const visible=matching.slice(0,100);
 function toggle(id:string){setSelected(old=>old.includes(id)?old.filter(x=>x!==id):old.length<500?[...old,id]:old);}
 return <details className="gj-collection-tools"><summary>Organize multiple games</summary><form method="post" action="/api/collections/mutate" className="gj-edit-form">
  <input type="hidden" name="collection" value={collection}/><input type="hidden" name="filter" value={collection}/>
  <label>Search your entire library<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Type a game name…"/></label>
  <p className="gj-muted gj-small">{ids.length} selected · {matching.length} matching games. Showing up to 100 matches.</p>
  <div className="gj-collection-buttons"><button type="button" className="gj-button gj-button-outline" onClick={()=>setSelected(old=>[...new Set([...old,...visible.map(g=>g.id)])].slice(0,500))}>Select visible</button><button type="button" className="gj-button gj-button-outline" onClick={()=>setSelected([])}>Clear selection</button></div>
  <div className="gj-collection-choices">{visible.map(g=><label key={g.id}><input type="checkbox" className="gj-inline-check" checked={ids.includes(g.id)} onChange={()=>toggle(g.id)}/>{g.title}</label>)}</div>
  {ids.map(id=><input key={id} type="hidden" name="games" value={id}/>)}
  <div className="gj-collection-buttons"><button className="gj-button" name="operation" value="bulk_add" disabled={!ids.length}>Add selected</button><button className="gj-button gj-button-outline" name="operation" value="bulk_remove" disabled={!ids.length}>Remove selected</button></div>
  <p className="gj-muted gj-small">Removing membership does not delete games or their history. Select up to 500 games at once.</p>
 </form></details>;
}
export function CollectionRandom({games,collection}:{games:Game[];collection:string}){
 const [picked,setPicked]=useState<string|null>(null);const game=games.find(g=>g.id===picked);
 function choose(){const alternatives=games.filter(g=>g.id!==picked);const pool=alternatives.length?alternatives:games;if(pool.length)setPicked(pool[Math.floor(Math.random()*pool.length)].id);}
 return <div className="gj-collection-random"><div><strong>Not sure what to play?</strong><p className="gj-muted gj-small">Draw from this view, excluding games already active or queued, retired or unwanted games, and completed games without an open goal.</p></div><button type="button" className="gj-button gj-button-outline" disabled={!games.length} onClick={choose}>{game?'Try another':'Surprise me'}</button>{!games.length&&<p className="gj-muted gj-small">No eligible games in this view.</p>}{game&&<div className="gj-collection-draw"><a href={`/app/library/${game.id}`} className="gj-text-link"><strong>{game.title}</strong></a><form method="post" action="/api/rotation/mutate"><input type="hidden" name="operation" value="enqueue"/><input type="hidden" name="game" value={game.id}/><input type="hidden" name="returnTo" value="library"/><input type="hidden" name="collection" value={collection}/><button className="gj-button">Add to queue</button></form></div>}</div>;
}

export function QuickCategorize({games,collections}:{games:Game[];collections:{key:string;name:string}[]}){
 const [query,setQuery]=useState('');const [selected,setSelected]=useState<string[]>([]);
 const available=new Set(games.map(g=>g.id));const ids=selected.filter(id=>available.has(id));
 const matching=games.filter(g=>query.toLowerCase().trim().split(/\s+/).every(word=>g.title.toLowerCase().includes(word))).slice(0,100);
 return <details className="gj-collection-tools" open><summary>Quick categorization</summary><form method="post" action="/api/collections/mutate" className="gj-edit-form">
 <input type="hidden" name="operation" value="bulk_add"/><input type="hidden" name="filter" value="uncategorized"/>
 <label>Find uncategorized games<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search games…"/></label>
 <p className="gj-muted gj-small">{ids.length} selected · Up to 100 matches shown.</p>
 <div className="gj-collection-buttons"><button type="button" className="gj-button gj-button-outline" onClick={()=>setSelected(old=>[...new Set([...old.filter(id=>available.has(id)),...matching.map(g=>g.id)])].slice(0,500))}>Select visible</button><button type="button" className="gj-button gj-button-outline" onClick={()=>setSelected([])}>Clear</button></div>
 <div className="gj-collection-choices">{matching.map(g=><label key={g.id}><input type="checkbox" className="gj-inline-check" checked={ids.includes(g.id)} onChange={()=>setSelected(old=>ids.includes(g.id)?old.filter(id=>id!==g.id):[...ids,g.id].slice(0,500))}/>{g.title}</label>)}</div>
 {ids.map(id=><input key={id} type="hidden" name="games" value={id}/>)}
 <label>Add to collection<select name="collection" required>{collections.map(c=><option key={c.key} value={c.key}>{c.name}</option>)}</select></label><button className="gj-button" disabled={!ids.length}>Categorize selected games</button>
 <p className="gj-muted gj-small">Games leave Uncategorized as soon as they belong to a personal collection. Add further memberships from their game page.</p></form></details>;
}
