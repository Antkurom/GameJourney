'use client';
import {usePathname,useSearchParams} from 'next/navigation';
const stops=[
 {path:'/app',title:'Overview',text:'Choose a mood-based suggestion, return to a game, or review your rotation and latest activity. The timer is always available below.'},
 {path:'/app/library',title:'Library',text:'Search games, organize them in collections, or open a game to choose goals, record historical completion and view benchmarks.'},
 {path:'/app/rotation',title:'Rotation and queue',text:'Choose a small group of active games, replace one when you feel like something different, and keep future picks in the queue.'},
 {path:'/app/activity',title:'Session tracking',text:'Start a timer, pause for breaks and finish when you stop playing. You can also log a session manually.'},
 {path:'/app/roadmap',title:'Flexible roadmap',text:'Make optional monthly intentions or draw suggestions from collections. The forecast is information, not a deadline.'},
 {path:'/app/insights',title:'Insights',text:'See your actual gaming activity, playtime, attempts and dated completions. Previously completed games do not count as new completions.'},
 {path:'/app/settings',title:'Settings',text:'Revisit the guide, adjust your preferences and synchronize Steam. You can use GameJourney however you prefer.'},
];
export default function WorkspaceTour(){
 const pathname=usePathname(),params=useSearchParams(),step=Number(params.get('tour'));
 if(!Number.isInteger(step)||step<1||step>stops.length||stops[step-1].path!==pathname)return null;
 const stop=stops[step-1];
 return <section className="gj-panel gj-tour-card" aria-label="Website tour"><p className="gj-eyebrow">WEBSITE TOUR · {step} / {stops.length}</p><h2>{stop.title}</h2><p>{stop.text}</p><div className="gj-collection-buttons">{step>1&&<a className="gj-button gj-button-outline" href={`${stops[step-2].path}?tour=${step-1}`}>Back</a>}{step<stops.length?<a className="gj-button" href={`${stops[step].path}?tour=${step+1}`}>Next stop</a>:<form method="post" action="/api/profile/mutate"><input type="hidden" name="operation" value="finish"/><button className="gj-button">Finish guide</button></form>}<a className="gj-text-link" href="/app/guide?step=tour">Exit tour</a></div></section>;
}
