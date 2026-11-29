import {Component,inject,OnInit} from '@angular/core';
import {Router} from '@angular/router';
import {CalendarApiService,CalendarEvent,CalendarPerson} from '../../services/calendar-api.service';
import {CalendarEventEditor} from './calendar-event-editor';
@Component({selector:'app-mobile-calendar-create',standalone:true,imports:[CalendarEventEditor],styleUrl:'./mobile-community.scss',template:`
 <h1>Nuovo appuntamento</h1>@if(error){<p role="alert">{{error}}</p>}
 @if(event;as item){<app-calendar-event-editor [event]="item" [people]="people" [creating]="true" /><button class="primary" type="button" [disabled]="busy" (click)="save()">{{busy?'Pubblicazione...':'Pubblica appuntamento'}}</button>}
`})
export class MobileCalendarCreate implements OnInit{
 private api=inject(CalendarApiService);private router=inject(Router);protected event:CalendarEvent|null=null;protected people:CalendarPerson[]=[];protected busy=false;protected error='';
 async ngOnInit(){try{const data=await this.api.get();if(!data.canManage){this.error='Non puoi creare appuntamenti nella comunità.';return;}this.people=await this.api.people();this.event={id:0,date:data.today,startTime:null,endTime:null,title:'',eventType:'Altro',description:'',location:'',reviewConfirmed:true,duplicateConfirmed:false,isIgnored:false,isCancelled:false,updatedAt:'0001-01-01T00:00:00+00:00',assignments:[]};}catch{this.error='Calendario non disponibile.';}}
 protected async save(){if(!this.event||this.busy)return;if(!this.event.date||!this.event.title.trim()){this.error='Inserisci data e titolo.';return;}this.busy=true;this.error='';try{const r=await this.api.create(this.event);await this.router.navigate(['/mobile/calendar',r.event.id]);}catch(e:any){this.error=e?.error?.message??'Pubblicazione non riuscita. Ricarica il calendario prima di riprovare.';}finally{this.busy=false;}}
}
