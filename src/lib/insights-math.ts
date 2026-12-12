export const DAY = 86400000;
export const dayKey = (d: Date) => d.toISOString().slice(0, 10);
export function zoneDay(value: Date, zone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone: zone, year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(value);
  const get = (type:string) => parts.find(p => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}
export function periodFor(raw: string | undefined, today: string) {
  const period = raw === '7' || raw === 'year' || raw === 'all' ? raw : '30';
  const end = dayKey(new Date(Date.parse(today) + DAY));
  const start = period === 'all' ? null : period === 'year' ? `${today.slice(0,4)}-01-01` : dayKey(new Date(Date.parse(today) - (Number(period)-1)*DAY));
  return {period, start, end};
}
export type ActivityRecord = {userGameId:string; localDate:Date; timePrecision:string; startedAt:Date|null; endedAt:Date|null; activeSeconds:number; playMode:string; purpose:string; mood:string|null; breaks:{startedAt:Date|null;endedAt:Date|null}[]};
export const startDay = (s:ActivityRecord, zone:string) => s.timePrecision==='EXACT' && s.startedAt ? zoneDay(s.startedAt,zone) : dayKey(s.localDate);
// Split exact active intervals at local calendar boundaries, including DST. Manual records use their reported date.
export function dailyActive(s: ActivityRecord, zone:string): {day:string; seconds:number}[] {
  const fallback = [{day:startDay(s,zone),seconds:s.activeSeconds}];
  if(s.timePrecision!=='EXACT'||!s.startedAt||!s.endedAt||s.breaks.some(b=>!b.startedAt||!b.endedAt))return fallback;
  const start=s.startedAt.getTime(),end=s.endedAt.getTime();
  if(end<=start)return fallback;
  const breaks=s.breaks.map(b=>[Math.max(start,b.startedAt!.getTime()),Math.min(end,b.endedAt!.getTime())]).filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);
  const segments:number[][]=[];let cursor=start;
  for(const [a,b] of breaks){if(a>cursor)segments.push([cursor,a]);cursor=Math.max(cursor,b);}
  if(cursor<end)segments.push([cursor,end]);
  const days=new Map<string,number>();
  for(const [a,b] of segments){let pos=a;while(pos<b){const day=zoneDay(new Date(pos),zone);let next=b;
    if(zoneDay(new Date(b-1),zone)!==day){let low=pos+1,high=Math.min(b,pos+2*DAY);while(low<high){const mid=Math.floor((low+high)/2);if(zoneDay(new Date(mid),zone)===day)low=mid+1;else high=mid;}next=low;}
    days.set(day,(days.get(day)??0)+next-pos);pos=next;
  }}
  const total=[...days.values()].reduce((a,b)=>a+b,0);if(!total)return fallback;
  // Preserve exactly the stored integer active duration despite sub-second timestamp rounding.
  let cumulative=0,allocated=0;return [...days].map(([day,ms])=>{cumulative+=ms;const rounded=Math.round(cumulative/total*s.activeSeconds);const seconds=rounded-allocated;allocated=rounded;return {day,seconds};});
}
export function summarize(records:ActivityRecord[], zone:string, start:string|null, end:string){
  const inside=(d:string)=>(start===null||d>=start)&&d<end;
  const sessions=records.filter(s=>inside(startDay(s,zone)));
  const first=new Map<string,string>(), games=new Map<string,number>(), days=new Map<string,number>(), modes=new Map<string,number>(), purposes=new Map<string,number>(), moods=new Map<string,number>();
  let seconds=0;
  for(const s of records){
    const sd=startDay(s,zone);if(s.activeSeconds>0&&(!first.has(s.userGameId)||sd<first.get(s.userGameId)!))first.set(s.userGameId,sd);
    for(const d of dailyActive(s,zone)){if(!inside(d.day)||d.seconds<=0)continue;seconds+=d.seconds;games.set(s.userGameId,(games.get(s.userGameId)??0)+d.seconds);days.set(d.day,(days.get(d.day)??0)+d.seconds);modes.set(s.playMode,(modes.get(s.playMode)??0)+d.seconds);purposes.set(s.purpose,(purposes.get(s.purpose)??0)+d.seconds);}
  }
  for(const s of sessions){if(s.mood)moods.set(s.mood,(moods.get(s.mood)??0)+1);}
  return {seconds,sessions:sessions.length,average:sessions.length?sessions.reduce((a,s)=>a+s.activeSeconds,0)/sessions.length:null,games,days,modes,purposes,moods,reported:[...moods.values()].reduce((a,b)=>a+b,0),first:[...first.values()].filter(inside).length};
}
