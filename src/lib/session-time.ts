export function secondsBetween(start: Date, end: Date) {
  return Math.max(0, Math.floor((end.getTime() - start.getTime()) / 1000));
}
export function timerTotals(start: Date, end: Date, breaks: {startedAt: Date | null; endedAt: Date | null; durationSeconds: number | null}[]) {
  const elapsedSeconds = secondsBetween(start,end);
  const breakSeconds = Math.min(elapsedSeconds, breaks.reduce((sum,b) => sum + (b.startedAt ? secondsBetween(b.startedAt,b.endedAt ?? end) : b.durationSeconds ?? 0),0));
  return {elapsedSeconds,breakSeconds,activeSeconds:elapsedSeconds-breakSeconds};
}
export function clock(seconds: number) {
  const s=Math.max(0,Math.floor(seconds));
  return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');
}
export function localDate(now: Date, timezone: string) {
  const p=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const val=(type:string)=>Number(p.find(x=>x.type===type)?.value);
  return new Date(Date.UTC(val('year'),val('month')-1,val('day')));
}
