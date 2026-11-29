import {Component,inject} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {HttpClient} from '@angular/common/http';
import {firstValueFrom,timeout} from 'rxjs';
import {getApiConfiguration} from '../../auth/api-config';
interface Recipient{personId:number;firstName:string;lastName:string;email:string;allowed:boolean;updatedAt:string|null;expiresAt:string|null;}
@Component({selector:'app-test-email-recipients',standalone:true,imports:[FormsModule],styleUrl:'./mobile-admin-communities.scss',template:`
 <h1>Destinatari email TEST</h1><form class="search" (ngSubmit)="search()"><label>Cerca fratello<input name="query" [(ngModel)]="query" required minlength="2" maxlength="100" /></label><button type="submit" aria-label="Cerca destinatari" [disabled]="busy || query.trim().length<2"><i class="pi pi-search" aria-hidden="true"></i></button></form>
 @if(error){<p role="alert">{{error}}</p>}@if(feedback){<p role="status">{{feedback}}</p>}
 @for(row of rows;track row.personId){<article class="parish"><h2>{{row.firstName}} {{row.lastName}}</h2><p>{{row.email}}</p><p>{{row.allowed?'Autorizzato':'Non autorizzato'}}</p><button type="button" [disabled]="busy" (click)="selected=row">{{row.allowed?'Revoca autorizzazione':'Autorizza per sette giorni'}}</button></article>}
 @if(selected;as row){<section role="dialog" aria-modal="true" aria-label="Conferma destinatario TEST"><h2>{{row.allowed?'Revoca invii TEST':'Conferma destinatario TEST'}}</h2><p>{{row.email}}</p><button type="button" [disabled]="busy" (click)="save(row)">Conferma</button><button type="button" [disabled]="busy" (click)="selected=null">Annulla</button></section>}
`})
export class TestEmailRecipients{
 private http=inject(HttpClient);private url=getApiConfiguration().apiBaseUrl+'/admin/test-email-recipients';
 protected query='';protected rows:Recipient[]=[];protected selected:Recipient|null=null;protected busy=false;protected error='';protected feedback='';
 protected async search(){if(this.busy||this.query.trim().length<2)return;this.busy=true;this.error='';this.rows=[];try{this.rows=await firstValueFrom(this.http.get<Recipient[]>(this.url,{params:{q:this.query.trim()}}).pipe(timeout(20000)));}catch{this.error='Destinatari TEST non disponibili. Verifica autorizzazioni e attivazione del backend.';}finally{this.busy=false;}}
 protected async save(row:Recipient){if(this.busy)return;this.busy=true;this.error='';try{await firstValueFrom(this.http.put(this.url+'/'+row.personId,{enabled:!row.allowed,expectedEmail:row.email,expiresAt:new Date(Date.now()+7*86400000-60000).toISOString(),updatedAt:row.updatedAt}).pipe(timeout(20000)));this.selected=null;this.feedback=row.allowed?'Autorizzazione revocata.':'Destinatario autorizzato per sette giorni.';}catch{this.error='Operazione non completata. Ricarica e verifica l’indirizzo.';}finally{this.busy=false;}if(!this.error)await this.search();}
}
