'use client';
import { useEffect, useState } from 'react';
import { clock } from '@/lib/session-time';
export default function SessionClock({active,elapsed,breakTime,state,serverNow,compact=false}:{active:number;elapsed:number;breakTime:number;state:string;serverNow:number;compact?:boolean}) {
  const [offset,setOffset]=useState(0);
  useEffect(()=>{
    const received=performance.now();
    const timer=setInterval(()=>setOffset(Math.floor((performance.now()-received)/1000)),250);
    return ()=>clearInterval(timer);
  },[serverNow,state]);
  const running=state==='RUNNING',paused=state==='PAUSED';
  const activeText=clock(active+(running?offset:0));
  if(compact) return <span className="gj-clock-compact">{activeText} · {running?'Playing':paused?'Paused':'Ready to save'}</span>;
  return <div className="gj-timer-display"><div><small>Active playtime</small><strong>{activeText}</strong></div><div><small>Elapsed time</small><strong>{clock(elapsed+(running||paused?offset:0))}</strong></div><div><small>Breaks</small><strong>{clock(breakTime+(paused?offset:0))}</strong></div></div>;
}
