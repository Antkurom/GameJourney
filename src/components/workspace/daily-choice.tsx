'use client';
import {useState} from 'react';
import {dailyMoods,type DailyMood} from '@/lib/recommendations';
import {GameCover} from './game-cover';
type Choice={id:string;title:string;reason:string;urls:string[];steam:boolean};
export default function DailyChoice({suggestions}:{suggestions:Record<DailyMood,Choice[]>}){
 const [mood,setMood]=useState<DailyMood>('progress');const [index,setIndex]=useState(0);
 const pool=suggestions[mood],game=pool[index%Math.max(1,pool.length)];
 return <div className="gj-edit-form gj-organizer-form"><p className="gj-muted">Choose how you feel. Suggestions come only from your library, without adding commitments.</p><div className="gj-mood-options" role="group" aria-label="Choose a gaming experience">{dailyMoods.map(m=><button type="button" className="gj-button gj-button-outline" aria-pressed={mood===m.key} key={m.key} onClick={()=>{setMood(m.key);setIndex(0);}}>{m.name}</button>)}</div>{game?<div className="gj-mood-result" aria-live="polite"><div><GameCover key={game.id+game.urls.join('|')} title={game.title} urls={game.urls} metadataId={game.steam?game.id:undefined}/></div><div><h3>{game.title}</h3><p className="gj-muted gj-small">{game.reason}</p><div className="gj-collection-buttons"><a className="gj-button" href={`/app/activity?game=${encodeURIComponent(game.id)}`}>Play / log session</a><a className="gj-button gj-button-outline" href={`/app/library/${encodeURIComponent(game.id)}`}>View game</a>{pool.length>1&&<button type="button" className="gj-button gj-button-outline" onClick={()=>setIndex(i=>i+1)}>Try another</button>}</div></div></div>:<p className="gj-muted" role="status">No matching games with known evidence. Try Surprise me, or organize games into collections that describe the experiences you enjoy.</p>}<p className="gj-muted gj-small">No playtime or completion targets are imposed. Missing metadata is treated as unknown.</p></div>;
}
