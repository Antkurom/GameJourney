// Server-only external metadata. No user identifiers are sent to IGDB.
type Token={value:string;expires:number};
let token:Token|undefined;
let sourceId:number|undefined;
export const positiveInt=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>0&&value<=2147483647;
export function uniqueIgdbGame(rows:unknown){
 if(!Array.isArray(rows)||!rows.length)return null;
 const ids=new Set(rows.map(row=>row?.game));
 return ids.size===1&&positiveInt([...ids][0])?[...ids][0] as number:null;
}
export function benchmarkRows(raw:unknown){
 if(!raw||typeof raw!=='object')return [];
 const row=raw as Record<string,unknown>,count=positiveInt(row.count)?row.count:null;
 if(row.count===0)return [];
 const fields=[['hastily','MAIN_STORY'],['normally','STORY_AND_EXTRAS'],['completely','FULL_COMPLETION']] as const;
 return fields.flatMap(([field,goalMapping])=>{const seconds=row[field];return positiveInt(seconds)?[{goalMapping,totalSeconds:seconds,sampleCount:count}]:[];});
}
export function igdbConfigured(){return !!(process.env.IGDB_CLIENT_ID&&process.env.IGDB_CLIENT_SECRET);}
async function accessToken(){
 if(token&&token.expires>Date.now()+60000)return token.value;
 const client=process.env.IGDB_CLIENT_ID,secret=process.env.IGDB_CLIENT_SECRET;
 if(!client||!secret)throw new Error('IGDB_NOT_CONFIGURED');
 const response=await fetch('https://id.twitch.tv/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:client,client_secret:secret,grant_type:'client_credentials'}),cache:'no-store',signal:AbortSignal.timeout(8000),redirect:'error'});
 if(!response.ok)throw new Error('IGDB_AUTH_FAILED');
 const data=await response.json();if(typeof data.access_token!=='string'||!positiveInt(data.expires_in))throw new Error('IGDB_AUTH_FAILED');
 token={value:data.access_token,expires:Date.now()+data.expires_in*1000};return token.value;
}
async function request(endpoint:'external_game_sources'|'external_games'|'game_time_to_beats',query:string){
 const response=await fetch(`https://api.igdb.com/v4/${endpoint}`,{method:'POST',headers:{'Client-ID':process.env.IGDB_CLIENT_ID??'','Authorization':`Bearer ${await accessToken()}`,'Accept':'application/json','Content-Type':'text/plain'},body:query,cache:'no-store',signal:AbortSignal.timeout(8000),redirect:'error'});
 if(!response.ok){if(response.status===401)token=undefined;throw new Error('IGDB_REQUEST_FAILED');}
 const data:unknown=await response.json();if(!Array.isArray(data))throw new Error('IGDB_RESPONSE_INVALID');return data;
}
export async function fetchBenchmarks(appId:number,knownId:number|null){
 if(!positiveInt(appId))return null;
 let id=positiveInt(knownId)?knownId:null;
 if(!id){
  if(!sourceId){const sources=await request('external_game_sources','fields id,name; where name = "Steam"; limit 10;');const ids=sources.filter(row=>row?.name?.toLowerCase()==='steam'&&positiveInt(row?.id)).map(row=>row.id as number);if(new Set(ids).size!==1)return null;sourceId=ids[0];}
  const matches=await request('external_games',`fields game; where external_game_source = ${sourceId} & uid = "${appId}"; limit 20;`);
  if(matches.length>=20)return null;id=uniqueIgdbGame(matches);
 }
 if(!id)return null;
 const data=await request('game_time_to_beats',`fields game_id,hastily,normally,completely,count; where game_id = ${id}; limit 2;`);
 if(data.length!==1||data[0]?.game_id!==id)return {id,rows:[]};
 return {id,rows:benchmarkRows(data[0])};
}
