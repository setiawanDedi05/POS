import type {Sale} from './types';

export type HistoryPeriod = 'day' | 'week' | 'month';
const dateLabel=(day:string,options:Intl.DateTimeFormatOptions={day:'numeric',month:'long',year:'numeric'})=>new Date(`${day}T00:00:00Z`).toLocaleDateString('id-ID',{...options,timeZone:'UTC'});

export function groupSales(sales:Sale[],period:HistoryPeriod) {
  const groups=new Map<string,{key:string;title:string;data:Sale[]}>();
  for(const sale of sales) {
    let key=sale.local_day;
    if(period==='month') key=key.slice(0,7);
    if(period==='week') {
      const date=new Date(`${key}T00:00:00Z`);
      date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7);
      key=date.toISOString().slice(0,10);
    }
    let group=groups.get(key);
    if(!group) {
      let title=dateLabel(period==='month'?`${key}-01`:key,period==='month'?{month:'long',year:'numeric'}:undefined);
      if(period==='week') {
        const end=new Date(`${key}T00:00:00Z`);
        end.setUTCDate(end.getUTCDate()+6);
        title=`${title} – ${dateLabel(end.toISOString().slice(0,10))}`;
      }
      group={key,title,data:[]};
      groups.set(key,group);
    }
    group.data.push(sale);
  }
  return [...groups.values()].sort((a,b)=>b.key.localeCompare(a.key));
}
