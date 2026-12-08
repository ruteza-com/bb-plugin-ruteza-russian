import {useCallback,useEffect,useRef,useState} from 'react';
import {useRpc,useBbNavigate} from '@get-bb/plugin-sdk/app';
import type {supportContract,SupportState} from './support-contract';
import {isDue} from './support-engine';
import './support.css';
export const SHOW_SUPPORT='ruteza-support:show';
export function SupportCard(){
 const rpc=useRpc<typeof supportContract>();
 const navigate=useBbNavigate();
 const [state,setState]=useState<SupportState>();
 const [now,setNow]=useState(Date.now()),[force,setForce]=useState(false),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const live=useRef(true);
 const sync=useCallback(async()=>{try{const s=await rpc.call('supportState',{});if(live.current){setState(s);setNow(Date.now());}}catch{if(live.current)setNotice('Не удалось загрузить настройки напоминания.');}},[rpc]);
 useEffect(()=>{live.current=true;sync();const timer=setInterval(sync,15_000);const show=()=>{setForce(true);sync();};window.addEventListener(SHOW_SUPPORT,show);window.addEventListener('focus',sync);return()=>{live.current=false;clearInterval(timer);window.removeEventListener(SHOW_SUPPORT,show);window.removeEventListener('focus',sync);};},[sync]);
 const visible=!!state&&!state.selfConfirmedAt&&(force||isDue(state,now));
 async function snooze(days:1|30){setBusy(true);try{const s=await rpc.call('supportSnooze',{days});setState(s);setNow(Date.now());setForce(false);setNotice('');window.dispatchEvent(new Event('ruteza-support:changed'));}catch{setNotice('Не удалось сохранить отсрочку. Попробуйте ещё раз.');}finally{setBusy(false);}}
 async function confirm(){setBusy(true);try{const s=await rpc.call('supportConfirm',{});setState(s);setForce(false);setNotice('');window.dispatchEvent(new Event('ruteza-support:changed'));}catch{setNotice('Не удалось сохранить подтверждение. Попробуйте ещё раз.');}finally{setBusy(false);}}
 function openGitHub(){const handled=navigate.openUrl('https://github.com/ruteza-com/bb-plugin-ruteza-russian');if(!handled){setNotice('Не удалось открыть GitHub. Попробуйте ещё раз.');return;}setBusy(true);void rpc.call('supportOpened',{}).then(s=>{setState(s);setNotice('');}).catch(()=>setNotice('Не удалось сохранить переход. Откройте GitHub ещё раз.')).finally(()=>setBusy(false));}
 if(!visible)return null;
 return <aside className="rz-feedback-preview" aria-label="Поддержать Русский BB" translate="no">
 <div className="rz-feedback-head"><div><div className="rz-feedback-product">Русский BB <span>· Рутеза</span></div></div><button className="rz-feedback-close" disabled={busy} aria-label="Закрыть до завтра" onClick={()=>snooze(1)}>×</button></div>
 <h2>Нравится русский перевод?</h2><p className="rz-feedback-copy">Поддержите Русский BB звездой — это поможет другим найти перевод.</p>
 <button type="button" className={`rz-star-link${state.opened?' rz-opened':''}`} disabled={busy} onClick={openGitHub}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m12 3 2.8 5.7 6.3.9-4.5 4.4 1 6.2-5.6-2.9-5.6 2.9 1-6.2L2.9 9.6l6.3-.9Z"/></svg>{state.opened?'Открыть GitHub ещё раз':'Поставить звезду на GitHub'}</button>
 {state.opened&&<button type="button" className="rz-star-link rz-confirm" disabled={busy} onClick={confirm}>Я поставил звезду</button>}
 {notice&&<p className="rz-feedback-notice" role="status">{notice}</p>}
 <div className="rz-feedback-bottom"><button disabled={busy} title="Напомнить через 24 часа" onClick={()=>snooze(1)}>Позже · через сутки</button><button disabled={busy} onClick={()=>snooze(30)}>Через 30 дней</button></div>
 </aside>;
}
export function SupportSettings(){const rpc=useRpc<typeof supportContract>();const [state,setState]=useState<SupportState>();useEffect(()=>{const sync=()=>{rpc.call('supportState',{}).then(setState).catch(()=>{});};sync();const timer=setInterval(sync,15_000);window.addEventListener('ruteza-support:changed',sync);return()=>{clearInterval(timer);window.removeEventListener('ruteza-support:changed',sync);};},[rpc]);return <section><p>Приглашение поддержать Русский BB звездой на GitHub. Отсрочки сохраняются на этом компьютере.</p><p>{state?.selfConfirmedAt?'Вы отметили, что поставили звезду. Напоминания отключены.':state?.nextAt&&state.nextAt>Date.now()?`Следующее напоминание: ${new Date(state.nextAt).toLocaleString('ru-RU')}`:'Напоминание доступно.'}</p><button disabled={!!state?.selfConfirmedAt} onClick={()=>window.dispatchEvent(new Event(SHOW_SUPPORT))}>Показать карточку</button></section>}
