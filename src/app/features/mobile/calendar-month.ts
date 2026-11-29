export function monthCells(month:string,dates:readonly string[]):Array<{date:string;day:number;count:number}|null>{
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw new Error('INVALID_MONTH');
 const [year,index]=month.split('-').map(Number);const first=new Date(Date.UTC(year,index-1,1,12));
 const cells:Array<{date:string;day:number;count:number}|null>=Array.from({length:(first.getUTCDay()+6)%7},()=>null);
 const count=new Date(Date.UTC(year,index,0,12)).getUTCDate();
 for(let day=1;day<=count;day++){const date=month+'-'+String(day).padStart(2,'0');cells.push({date,day,count:dates.filter(x=>x===date).length});}
 while(cells.length%7)cells.push(null);return cells;
}
export function shiftMonth(month:string,offset:number):string{
 const [year,index]=month.split('-').map(Number);const date=new Date(Date.UTC(year,index-1+offset,1,12));return date.toISOString().slice(0,7);
}
