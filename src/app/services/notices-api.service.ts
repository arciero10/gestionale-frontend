import {inject,Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {firstValueFrom,timeout} from 'rxjs';
import {getApiConfiguration} from '../auth/api-config';
export interface Notice {id:number;title:string;body:string;author:string;createdAt:string;updatedAt:string;calendarEventId:number|null;isPinned:boolean;isCancelled:boolean;}
export interface NoticePage {items:Notice[];total:number;page:number;canManage:boolean;pushStatus:string;}
export type NoticeDraft=Pick<Notice,'title'|'body'|'updatedAt'|'calendarEventId'|'isPinned'|'isCancelled'> & {id?:number};
@Injectable({providedIn:'root'})
export class NoticesApiService {
 private http=inject(HttpClient);private base=getApiConfiguration().apiBaseUrl+'/mobile/notices';
 list(history:boolean,page=1):Promise<NoticePage>{return firstValueFrom(this.http.get<NoticePage>(this.base,{params:{history,page,pageSize:25}}).pipe(timeout(20000)));}
 save(draft:NoticeDraft):Promise<unknown>{return firstValueFrom((draft.id?this.http.put(this.base+'/'+draft.id,draft):this.http.post(this.base,draft)).pipe(timeout(20000)));}
}
