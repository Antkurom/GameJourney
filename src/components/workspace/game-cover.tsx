"use client";
import { useState, useEffect, useCallback } from 'react';

export function GameCover({ urls, title, metadataId }: { urls: string[]; title: string; metadataId?: string }) {
  const [index, setIndex] = useState(0);
  const [extra, setExtra] = useState<string[] | null>(null);
  const candidates = [...urls, ...(extra??[]).filter(u=>!urls.includes(u))];
  const exhausted = index >= urls.length;
  useEffect(() => {
    if (!metadataId || !exhausted || extra !== null) return;
    const controller = new AbortController();
    fetch(`/api/library/artwork/${encodeURIComponent(metadataId)}`,{signal:controller.signal})
      .then(r=>r.ok?r.json():{urls:[]})
      .then(data=>{if(!controller.signal.aborted) setExtra(Array.isArray(data.urls)?data.urls.filter((u:unknown)=>typeof u==='string'):[]);})
      .catch(()=>{if(!controller.signal.aborted)setExtra([]);});
    return ()=>controller.abort();
  },[metadataId,exhausted,extra]);
  const fail = useCallback(()=>setIndex(i=>i===index?i+1:i),[index]);
  const check = useCallback((img:HTMLImageElement|null)=>{if(img?.complete && !img.naturalWidth) fail();},[fail]);
  return <div className="gj-cover" aria-hidden="true"><span>{title.slice(0,2).toUpperCase()}</span>{index<candidates.length && (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={check} key={candidates[index]} src={candidates[index]} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" className="gj-cover-art" style={{width:'100%',height:'100%',objectFit:'cover'}} onError={fail}/>
  )}</div>;
}
