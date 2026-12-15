'use client';
import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

type Notice={message:string;ok:boolean};
const endpoints=new Set(['/api/rotation/mutate','/api/library/mutate','/api/sessions/mutate','/api/roadmap/mutate','/api/roadmap/intention','/api/collections/mutate','/api/profile/mutate','/api/settings/mutate']);
const supported=(url:URL)=>url.origin===window.location.origin&&endpoints.has(url.pathname);

export default function MutationFeedback(){
 const router=useRouter();
 const [notice,setNotice]=useState<Notice|null>(null);
 const [sending,setSending]=useState(false);
 const [importing,setImporting]=useState(false);
 const [pending,startTransition]=useTransition();
 const locked=useRef(false);
 const timeout=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(timeout.current)clearTimeout(timeout.current);},[]);
 useEffect(()=>{
  const show=(next:Notice)=>{if(timeout.current)clearTimeout(timeout.current);setNotice(next);if(next.ok)timeout.current=setTimeout(()=>setNotice(null),4500);};
  const submit=async(event:SubmitEvent)=>{
   const form=event.target;
   if(!(form instanceof HTMLFormElement)||event.defaultPrevented||form.method.toLowerCase()!=='post'||form.target||event.submitter?.hasAttribute('formaction'))return;
   const action=new URL(form.action,window.location.href);if(!supported(action))return;
   event.preventDefault();
   if(locked.current||pending)return;
   const data=new FormData(form,event.submitter);
   locked.current=true;setSending(true);setImporting(data.get('operation')==='syncSteam');setNotice(null);
   try{
    const response=await fetch(action,{method:'POST',body:data,headers:{'x-gj-feedback':'1'},credentials:'same-origin',cache:'no-store',redirect:'error'});
    if(!response.headers.get('content-type')?.includes('application/json')){
     show({ok:false,message:response.status===403?'Request rejected. Refresh and check your sign-in.':'Could not confirm the update. Check your records before retrying.'});return;
    }
    const result=await response.json() as {destination:string;ok:boolean;message:string;code:string};
    const destination=new URL(result.destination,window.location.origin);
    if(destination.origin!==window.location.origin)throw new Error('Unexpected destination');
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- Intentional full-page login navigation.
    if(destination.pathname==='/login'){window.location.assign('/login');return;}
    const current=new URL(window.location.href),op=String(data.get('operation')??'');
    if(!result.ok){show({ok:false,message:result.message});return;}
    // Preserve selected game and filters during quick operations; use document navigation for changed workflow context.
    const routeChanged=destination.pathname!==current.pathname;
    const rotationContext=destination.pathname==='/app/rotation'&&op==='activate'&&current.searchParams.has('game');
    const selectedChanged=destination.searchParams.has('game')&&destination.searchParams.get('game')!==current.searchParams.get('game');
    const roadmapContext=destination.pathname.startsWith('/app/roadmap')&&['month','preview'].some(key=>(key==='month'&& !current.searchParams.has(key))?false:destination.searchParams.get(key)!==current.searchParams.get(key));
    const collectionContext=destination.searchParams.has('collection')&&destination.searchParams.get('collection')!==(current.searchParams.get('collection')??'all');
    const guideContext=destination.pathname==='/app/guide'&&destination.searchParams.get('step')!==(current.searchParams.get('step')??'intro');
    if(routeChanged||rotationContext||selectedChanged||roadmapContext||collectionContext||guideContext){window.location.assign(destination.href);return;}
    // Avoid retaining an earlier status banner in the refreshed page. Keep all other filters and scroll position.
    if(current.searchParams.has('notice')||current.searchParams.has('steam')){
      current.searchParams.delete('notice');current.searchParams.delete('steam');window.history.replaceState(null,'',current.pathname+current.search+current.hash);
    }
    if(['manual','create_collection'].includes(op))form.reset();
    startTransition(()=>router.refresh());
    show({ok:true,message:result.message});
   }catch{show({ok:false,message:'Connection interrupted. Check whether the change was saved before retrying.'});}
   finally{locked.current=false;setSending(false);setImporting(false);}
  };
  document.addEventListener('submit',submit);
  return ()=>document.removeEventListener('submit',submit);
 },[router,pending]);
 return <div className="gj-feedback-region" aria-busy={sending||pending}>
  {(sending||pending)&&<div className="gj-feedback gj-feedback-pending" role="status">{importing?<div><strong>Importing your Steam library…</strong><progress className="gj-import-progress" aria-label="Import in progress"/><p className="gj-small">Fetching games and saving playtime. Keep this page open.</p></div>:"Saving / updating…"}</div>}
  {notice&&<div className={`gj-feedback ${notice.ok?'gj-feedback-ok':'gj-feedback-error'}`} role={notice.ok?'status':'alert'}><span aria-hidden="true">{notice.ok?'✓':'!'}</span><span>{notice.message}</span><button type="button" aria-label="Dismiss notification" onClick={()=>setNotice(null)}>×</button></div>}
 </div>;
}
