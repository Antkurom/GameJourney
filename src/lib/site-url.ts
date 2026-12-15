export function publicSiteUrl(){
 try{const u=new URL(process.env.BETTER_AUTH_URL??'https://game-journey.vercel.app');if(u.protocol==='https:')return u.origin;}catch{/* use canonical public address */}
 return 'https://game-journey.vercel.app';
}
