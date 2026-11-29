import {Component,inject,OnInit} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {HttpClient} from '@angular/common/http';
import {firstValueFrom,timeout} from 'rxjs';
import {getApiConfiguration} from '../../auth/api-config';
import {TAPPE_CAMMINO} from '../gestionaleCN/data/tappe-cammino.mock';

@Component({selector:'app-community-settings',standalone:true,imports:[FormsModule],styleUrl:'./mobile-community.scss',template:`
 <h1>Tappa della comunità</h1>
 @if(error){<p role="alert">{{error}}</p>}@if(feedback){<p role="status">{{feedback}}</p>}
 @if(loaded){<form class="member-form" (ngSubmit)="save()"><label>Tappa del Cammino<select name="stage" [(ngModel)]="stage" [disabled]="busy || !canEdit"><option value="">Non specificata</option>@for(value of stages;track value){<option [value]="value">{{value}}</option>}</select></label>@if(canEdit){<button class="primary" type="submit" [disabled]="busy">Salva tappa</button>}</form>}
`})
export class CommunitySettings implements OnInit{
 private http=inject(HttpClient);private url=getApiConfiguration().apiBaseUrl+'/me/community/stage';
 protected stages=TAPPE_CAMMINO;protected stage='';private expected:string|null=null;
 protected canEdit=false;protected loaded=false;protected busy=false;protected error='';protected feedback='';
 async ngOnInit(){try{const r=await firstValueFrom(this.http.get<{stage:string|null;canEdit:boolean}>(this.url).pipe(timeout(20000)));this.stage=r.stage??'';this.expected=r.stage;this.canEdit=r.canEdit;this.loaded=true;}catch{this.error='Impostazioni non disponibili sul backend.';}}
 protected async save(){if(!this.canEdit||this.busy)return;this.busy=true;this.error='';this.feedback='';try{const r=await firstValueFrom(this.http.put<{stage:string|null}>(this.url,{stage:this.stage||null,expectedStage:this.expected}).pipe(timeout(20000)));this.expected=r.stage;this.feedback='Tappa della comunità aggiornata.';}catch{this.error='Salvataggio non riuscito. Ricarica prima di riprovare.';}finally{this.busy=false;}}
}
