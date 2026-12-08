import type {BbPluginApi} from '@get-bb/plugin-sdk';
import {supportContract} from './support-contract';
import {SupportEngine} from './support-engine';
export function registerSupport(bb:BbPluginApi){
 const engine=new SupportEngine(bb.storage.kv);
 bb.rpc.register(supportContract,{
  supportState:()=>engine.state(),supportSnooze:({days})=>engine.snooze(days),
  supportOpened:()=>engine.opened(),supportConfirm:()=>engine.confirm(),
 });
}
