import {auth} from '@/lib/auth';
import prisma from '@/lib/prisma';
import {isTrustedMutation} from '@/lib/request-origin';
import {mutationResponse} from '@/lib/mutation-feedback';
import {revalidatePath} from 'next/cache';
export async function POST(request:Request){
 if(!isTrustedMutation(request))return new Response('Invalid origin',{status:403});
 const session=await auth.api.getSession({headers:request.headers});
 const respond=(notice:string)=>mutationResponse(request,new Response(null,{status:303,headers:{Location:session?`/app/settings?notice=${notice}`:'/login','Cache-Control':'no-store'}}));
 if(!session)return respond('login');
 const userId=session.user.id,form=await request.formData().catch(()=>null);if(!form)return respond('settings_invalid');
 const read=(key:string)=>String(form.get(key)??'');const timezone=read('timezone'),rawLimit=read('limit'),rawReserve=read('reserve'),rotationLimit=Number(rawLimit),reservePercent=Number(rawReserve);
 if(!/^\d+$/.test(rawLimit)||!/^\d+$/.test(rawReserve)||rotationLimit<1||rotationLimit>10||reservePercent<0||reservePercent>100||timezone.length>100||!timezone)return respond('settings_invalid');
 try{new Intl.DateTimeFormat('en',{timeZone:timezone});}catch{return respond('settings_invalid');}
 try{
  const saved=await prisma.$transaction(async tx=>{
   if(await tx.rotationSlot.count({where:{userId}})>rotationLimit)return false;
   const values={timezone,rotationLimit,reservePercent,reviewRemindersEnabled:read('reviews')==='yes'};
   await tx.userSettings.upsert({where:{userId},create:{userId,...values},update:values});return true;
  },{isolationLevel:'Serializable'});
  if(!saved)return respond('settings_capacity');
  try{revalidatePath('/app','layout');}catch{/* Next revalidation failure does not roll back a committed write. */}
  return respond('settings_saved');
 }catch{return respond('settings_failed');}
}
