export const DAY = 86400000;
export const dateKey = (d: Date) => d.toISOString().slice(0, 10);
export function monthFrom(value: string) {
  if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(value)) return null;
  return new Date(`${value}-01T00:00:00Z`);
}
export function nextMonth(month: Date) { return new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth()+1, 1)); }
export function parseHours(value: string, maximum = 744) {
  if (!/^\d{1,4}(?:\.\d{1,2})?$/.test(value)) return null;
  const hours = Number(value);
  return hours <= maximum ? Math.round(hours*60) : null;
}
export const hoursInput = (minutes: number) => (minutes/60).toFixed(2);
export function capacityEstimate(seconds: number, days: number, monthDays: number, override: number|null) {
  if (override !== null) return { minutes: override, source: 'MANUAL' };
  if (days < 14) return { minutes: null, source: 'INSUFFICIENT' };
  return { minutes: Math.min(monthDays*24*60, Math.round(seconds/60/days*monthDays)), source: days >= 28 ? 'OBSERVED' : 'PROVISIONAL' };
}
export type Candidate = {id:string; title:string; goalId:string|null; remaining:number|null; estimateSource:'MANUAL'|'UNKNOWN'; score:number; lastPlay:number; priority:number; reason:string};
export function rankCandidates(candidates: Candidate[]) {
  return [...candidates].sort((a,b)=>a.priority-b.priority || b.score-a.score || b.lastPlay-a.lastPlay || a.id.localeCompare(b.id));
}
export function allocate(capacity: number, percent: number, candidates: Candidate[]) {
  const reserve = Math.round(capacity*percent/100);
  let remaining = capacity-reserve;
  const items = [] as (Candidate & {minutes:number})[];
  for(const candidate of rankCandidates(candidates)) {
    if (remaining<=0) break;
    const minutes = Math.min(remaining, candidate.remaining ?? 120);
    if(minutes<=0) continue;
    items.push({...candidate,minutes}); remaining-=minutes;
  }
  return {reserve,items,unallocated:remaining};
}
