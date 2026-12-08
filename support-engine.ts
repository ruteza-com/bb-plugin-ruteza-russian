import type {SupportState} from './support-contract';
export const DAY=86_400_000;
export const isDue=(s:SupportState,now:number)=>!s.selfConfirmedAt&&now>=s.nextAt;
export interface Store{get<T>(key:string):Promise<T|undefined>;set(key:string,value:unknown):Promise<void>}
export class SupportEngine{
 private queue:Promise<unknown>=Promise.resolve();
 constructor(private store:Store,private now=Date.now){}
 private serial<T>(fn:()=>Promise<T>):Promise<T>{const run=this.queue.then(fn);this.queue=run.catch(()=>{});return run;}
 private async read():Promise<SupportState>{const s=await this.store.get<Partial<SupportState>>('github-support-v1');return {nextAt:s?.nextAt??0,opened:s?.opened??false,selfConfirmedAt:s?.selfConfirmedAt??0};}
 private async write(s:SupportState){await this.store.set('github-support-v1',s);return s;}
 state(){return this.serial(()=>this.read());}
 snooze(days:1|30){return this.serial(async()=>this.write({...await this.read(),nextAt:this.now()+days*DAY,opened:false}));}
 opened(){return this.serial(async()=>this.write({...await this.read(),opened:true}));}
 confirm(){return this.serial(async()=>{const s=await this.read();if(s.selfConfirmedAt)return s;if(!s.opened)throw Error('Сначала откройте репозиторий GitHub.');return this.write({...s,selfConfirmedAt:Math.max(1,this.now()),opened:false});});}
}
