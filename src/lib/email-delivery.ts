import {after} from 'next/server';
export function verificationConfigured(){return !!(process.env.RESEND_API_KEY&&process.env.AUTH_FROM_EMAIL);}
// Do not return or log tokens, recipient addresses or provider response bodies.
export function sendVerification(to:string,url:string){
 after(async()=>{
  try{
   const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.AUTH_FROM_EMAIL,to:[to],subject:'Verify your GameJourney email',text:`Verify your GameJourney email by opening this link:\n${url}\nIf you did not request this, ignore this message.`}),signal:AbortSignal.timeout(10000),cache:'no-store',redirect:'error'});
   if(!response.ok)console.error('Verification delivery failed',response.status);
  }catch{console.error('Verification delivery failed');}
 });
}
