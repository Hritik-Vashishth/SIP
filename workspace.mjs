import {workbook,download,backup} from './reports.mjs';
import {renderBI} from './bi.mjs';
import {vendorIntel,submissionIntel} from './analytics.mjs';
const $=id=>document.getElementById(id);
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
const button=(text,fn)=>{const b=el('button',text);b.onclick=fn;return b};
const view=$('view');let state,tab='Overview';
async function rpc(msg){const r=await chrome.runtime.sendMessage(msg);if(!r?.ok)throw Error(r?.error||'Worker unavailable');return r}
async function refresh(){try{state=(await rpc({type:'read'})).state;render()}catch(e){$('notice').textContent=e.message}}
async function write(c){try{state=(await rpc({type:'write',command:{...c,revision:state.revision}})).state;$('notice').textContent='Saved locally';render()}catch(e){$('notice').textContent=e.message}}
function form(fields,submit){const f=el('form'),inputs={};for(const [key,label,options] of fields){const l=el('label',label),i=el(Array.isArray(options)?'select':options==='textarea'?'textarea':'input');if(Array.isArray(options))for(const [v,t] of options)i.append(new Option(t,v));l.append(i);f.append(l);inputs[key]=i}const b=el('button','Save');b.type='submit';f.append(b);f.onsubmit=e=>{e.preventDefault();submit(Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value])))};return f}
const vendors=()=>state.vendors.map(v=>[v.id,v.name]);
const reqs=()=>state.requirements.map(r=>[r.id,r.code+' '+r.title]);
const subs=()=>state.submissions.map(s=>[s.id,s.name]);
function card(title,body){const d=el('div');d.className='card';d.append(el('h3',title),el('p',body));return d}
function render(){view.replaceChildren();$('dock').replaceChildren();for(const t of ['Overview','Calendar','Vendors','Requirements','Submissions','Feedback','Notepad','Reports','Settings','Capture inbox']){const b=button(t,()=>{tab=t;render()});if(t===tab)b.className='active';$('dock').append(b)}view.append(el('h2',tab));
if(tab==='Overview'){const g=el('div');g.className='grid';for(const [k,n] of [['Requirements',state.requirements.length],['Shared',state.requirements.filter(r=>r.sharedAt).length],['Submissions',state.submissions.length],...['PV submitted','EC submitted','Interview requested'].map(t=>[t,new Set(state.events.filter(e=>e.stage===t).map(e=>e.subId)).size])]){const c=card(k,'');const m=el('div',n);m.className='metric';c.append(m);g.append(c)}view.append(g);renderBI(view,state)}
if(tab==='Vendors'){view.append(form([['name','Vendor'],['priority','Priority',['P0','P1','P2'].map(x=>[x,x])]],v=>write({type:'vendor',...v})));for(const p of ['P0','P1','P2']){const d=el('details');d.open=true;d.append(el('summary',p));for(const v of state.vendors.filter(v=>v.priority===p)){const m=vendorIntel(state,v.id);d.append(card(v.name,m.requirements+' requirements | '+m.submissions+' submissions | '+m.pv+' PV | '+m.ec+' EC | '+m.awaitingFeedback+' awaiting feedback'))};view.append(d)}}
if(tab==='Requirements'){view.append(form([['vendorId','Vendor',vendors()],['code','Requirement code'],['title','Title'],['jd','Job description','textarea']],v=>write({type:'requirement',...v})));for(const r of state.requirements){const c=card(r.code+' '+r.title,r.jd);c.append(button(r.sharedAt?'Shared':'Mark shared',()=>write({type:'share',reqId:r.id})));view.append(c)}}
if(tab==='Calendar'){for(const day of [...new Set(state.requirements.map(r=>r.at.slice(0,10)))].sort().reverse()){const d=el('details');d.open=true;d.append(el('summary',day));for(const r of state.requirements.filter(r=>r.at.startsWith(day)))d.append(card(r.title,r.code));view.append(d)}}
if(tab==='Submissions'){view.append(form([['reqId','Requirement',reqs()],['name','Candidate'],['note','Evidence','textarea']],v=>write({type:'submission',...v})));for(const s of state.submissions){const c=card(s.name,state.requirements.find(r=>r.id===s.reqId)?.title||'');for(const e of state.events.filter(e=>e.subId===s.id))c.append(el('p',e.at+' | '+e.stage+' | '+e.note));c.append(form([['stage','Event',['Sales approved','Sales rejected','PV submitted','Vendor rejected','EC submitted','EC rejected','Vendor feedback','Interview requested','Assessment requested','Placed'].map(x=>[x,x])],['note','Evidence / reason','textarea']],v=>write({type:'event',subId:s.id,...v})));view.append(c)}}
if(tab==='Feedback'){for(const s of state.submissions){const m=submissionIntel(state.events.filter(e=>e.subId===s.id));if(m.awaitingFeedback)view.append(card(s.name,'Awaiting external feedback'))}for(const e of state.events.filter(e=>/feedback|rejected|interview/i.test(e.stage)))view.append(card(e.stage,e.note))}
if(tab==='Notepad'){view.append(form([['title','Title'],['body','Note','textarea']],v=>write({type:'note',...v})));for(const n of state.notes)view.append(card(n.title,n.body))}
if(tab==='Capture inbox'){for(const d of state.drafts){
 const c=card(d.kind,d.raw);c.append(el('p',d.source+' | '+d.at));
 const accept=(type,fields,extra={})=>c.append(form(fields,v=>write({type:'acceptDraft',id:d.id,record:{type,...v,...extra}})));
 if(d.kind==='Requirement')accept('requirement',[['vendorId','Vendor',vendors()],['code','Requirement code'],['title','Title']]);
 if(d.kind==='Vendor / POC'){accept('vendor',[['name','New vendor'],['priority','Priority',['P0','P1','P2'].map(x=>[x,x])]]);accept('contact',[['vendorId','Existing vendor',vendors()],['name','POC name'],['details','Contact details']])}
 if(d.kind==='Candidate submission')accept('submission',[['reqId','Requirement',reqs()],['name','Candidate']]);
 if(d.kind==='Submission feedback')accept('event',[['subId','Candidate submission',subs()],['stage','Confirmed event',['PV submitted','EC submitted','Vendor rejected','EC rejected','Vendor feedback','Sales rejected','Assessment requested','Placed'].map(x=>[x,x])]]);
 if(d.kind==='Interview request')accept('event',[['subId','Candidate submission',subs()]],{stage:'Interview requested'});
 if(d.kind==='Commercial note')accept('note',[['title','Title']]);
 c.append(button('Discard',()=>{if(confirm('Discard captured evidence?'))write({type:'discardDraft',id:d.id})}));view.append(c)
 }if(!state.drafts.length)view.append(card('Inbox clear','Select text in Chrome and choose Send to SIP.'))}
if(tab==='Reports'){const c=card('Commercial reports','All-time local records. Exports contain candidate and commercial information.');c.append(button('Export Excel (.xlsx)',()=>download(workbook(state),'SIP-commercial-report.xlsx')),button('Export JSON backup',()=>download(backup(state),'SIP-backup.json')));view.append(c)}
if(tab==='Settings')view.append(card('Under construction','Foundation I development'));
}
$('capture').onclick=()=>{tab='Capture inbox';render()};chrome.runtime.onMessage.addListener(m=>{if(m.type==='sip-changed')refresh();if(m.type==='sip-error')$('notice').textContent=m.error});refresh();