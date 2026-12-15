export function displayGameState(input:{state:string;completed:boolean;open:boolean;unknownSteam:boolean}){
 if(input.state==='ACTIVE')return 'Playing';
 if(input.completed)return input.open?'Previously completed · New goal':'Completed';
 if(input.state==='INACTIVE')return 'Played';
 if(input.state==='UNPLAYED')return input.unknownSteam?'Play history unknown':'Unplayed';
 return input.state==='PAUSED'?'Paused':input.state==='RETIRED'?'Retired':'Play history unknown';
}
export function rotationCapacity(current:number,occupied:number,additional:number,raw:string){
 if(raw&&!/^\d+$/.test(raw))return null;
 const limit=raw?Number(raw):current;
 return Number.isInteger(limit)&&limit>=current&&limit<=10&&occupied+additional<=limit?limit:null;
}
