'use client';
import {useId,useState,useRef,useEffect} from 'react';
type Choice={id:string;title:string;detail?:string};
export default function GamePicker({games,initialId='',label='Game'}:{games:Choice[];initialId?:string;label?:string}){
 const id=useId(),initial=games.find(g=>g.id===initialId),input=useRef<HTMLInputElement>(null);
 const [query,setQuery]=useState(initial?.title??''),[selected,setSelected]=useState(initial?.id??''),[open,setOpen]=useState(false),[active,setActive]=useState(0);
 const chosen=games.find(g=>g.id===selected&&g.title===query);
 const matches=games.filter(g=>query.toLowerCase().trim().split(/\s+/).every(w=>g.title.toLowerCase().includes(w))).slice(0,30);
 const highlighted=Math.min(active,Math.max(0,matches.length-1));
 useEffect(()=>{input.current?.setCustomValidity(query&&!chosen?'Choose a game from the suggestions.':'');},[query,chosen]);
 function choose(game:Choice){setQuery(game.title);setSelected(game.id);setOpen(false);input.current?.setCustomValidity('');}
 return <div className="gj-game-picker" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}}>
  <label htmlFor={`${id}-search`}>{label}</label>
  <div className="gj-autocomplete"><input ref={input} id={`${id}-search`} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={`${id}-options`} aria-activedescendant={open&&matches.length?`${id}-option-${highlighted}`:undefined} type="text" required autoComplete="off" placeholder="Type a game name…" value={query} onFocus={()=>setOpen(true)} onChange={e=>{setQuery(e.target.value);setSelected('');setActive(0);setOpen(true);e.target.setCustomValidity(e.target.value?'Choose a game from the suggestions.':'');}} onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);return;}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setOpen(true);setActive(i=>open?Math.max(0,Math.min(matches.length-1,i+(e.key==='ArrowDown'?1:-1))):0);}if(e.key==='Enter'&&open&&matches[highlighted]){e.preventDefault();choose(matches[highlighted]);}}}/>
  <input type="hidden" name="game" value={chosen?.id??''}/>
  {open&&<div id={`${id}-options`} role="listbox" aria-label={`${label} suggestions`} className="gj-autocomplete-results">{matches.map((g,i)=><button type="button" role="option" id={`${id}-option-${i}`} aria-selected={highlighted===i} key={g.id} tabIndex={-1} onMouseDown={e=>e.preventDefault()} onClick={()=>choose(g)}><strong>{g.title}</strong>{g.detail&&<small>{g.detail}</small>}</button>)}{!matches.length&&<p role="status" className="gj-muted gj-small">No matching games.</p>}</div>}</div>
  <p className="gj-muted gj-small" aria-live="polite">{chosen?'Selected: '+chosen.title:'Type and choose a suggestion. Use arrow keys and Enter.'}</p>
 </div>;
}

export function RotationGamePicker({games,collections}:{games:(Choice&{collections:string[];queued:boolean;state:string})[];collections:{key:string;name:string}[]}){
 const [source,setSource]=useState('all');
 const choices=games.filter(g=>source==='all'||(source==='queue'?g.queued:source==='paused'?g.state==='PAUSED':g.collections.includes(source)));
 return <><label>Choose from<select value={source} onChange={e=>setSource(e.target.value)}><option value="all">All available games</option><option value="queue">Upcoming queue</option><option value="paused">Stopped / paused</option>{collections.map(c=><option key={c.key} value={c.key}>{c.name}</option>)}</select></label><GamePicker key={source} games={choices}/></>;
}
