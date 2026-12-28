export const kinds=['Requirement','Vendor / POC','Candidate submission','Submission feedback','Interview request','Commercial note'];
export const stages=['Recruiter submitted','Sales approved','Sales rejected','PV submitted','Vendor rejected','EC submitted','EC rejected','Vendor feedback','Interview requested','Assessment requested','Placed'];
export function defaults(){return {schema:1,revision:0,vendors:[],contacts:[],requirements:[],submissions:[],events:[],notes:[],drafts:[],settings:{theme:'dark',timezone:'America/New_York'}}}
const fail=m=>{throw Error(m)};
const clean=(v,max=500,required=true)=>{if(typeof v!=='string'||v.length>max||(required&&!v.trim()))fail('INVALID_TEXT');return v.trim()};
const find=(a,id)=>a.find(x=>x.id===id)||fail('REFERENCE_NOT_FOUND');
export function change(original,c,now=Date.now(),uuid=()=>crypto.randomUUID()){
 const s=structuredClone(original);
 if(c.type!=='capture'&&c.revision!==s.revision)fail('STALE_VIEW_RELOAD');
 const id=uuid(),at=new Date(now).toISOString();
 if(c.type==='acceptDraft'){
 const d=find(s.drafts,c.id),a=c.record;
 const allowed={'Requirement':['requirement'],'Vendor / POC':['vendor','contact'],'Candidate submission':['submission'],'Submission feedback':['event'],'Interview request':['event'],'Commercial note':['note']};
 if(!a||!allowed[d.kind]?.includes(a.type))fail('INVALID_CAPTURE_TARGET');
 if(d.kind==='Interview request'&&a.stage!=='Interview requested')fail('INVALID_STAGE');
 const record={...a,revision:s.revision};
 if(a.type==='requirement')record.jd=d.raw;
 if(a.type==='submission'||a.type==='event')record.note=d.raw;
 if(a.type==='note')record.body=d.raw;
 const out=change(s,record,now,uuid);
 out.state.evidence??=[];
 out.state.evidence.push({id:d.id,kind:d.kind,raw:d.raw,source:d.source,capturedAt:d.at,acceptedAt:at,recordType:a.type,recordId:out.result.id});
 out.state.drafts=out.state.drafts.filter(x=>x.id!==d.id);
 return out;
 }
 switch(c.type){
 case 'capture': {
 if(!kinds.includes(c.kind))fail('INVALID_KIND');
 const raw=clean(c.raw,262144);
 const source=clean(c.source||'',4096,false);
 s.drafts.push({id,kind:c.kind,raw,source,at});break;
 }
 case 'vendor': {
 const name=clean(c.name);if(s.vendors.some(v=>v.name.toLowerCase()===name.toLowerCase()))fail('DUPLICATE_VENDOR');
 if(!['P0','P1','P2'].includes(c.priority))fail('INVALID_PRIORITY');
 s.vendors.push({id,name,priority:c.priority,at});break;
 }
 case 'contact': find(s.vendors,c.vendorId);s.contacts.push({id,vendorId:c.vendorId,name:clean(c.name),details:clean(c.details||'',4000,false),at});break;
 case 'requirement': {
 find(s.vendors,c.vendorId);const code=clean(c.code,120,false);
 if(code&&s.requirements.some(r=>r.vendorId===c.vendorId&&r.code.toLowerCase()===code.toLowerCase()))fail('DUPLICATE_REQUIREMENT');
 s.requirements.push({id,vendorId:c.vendorId,code,title:clean(c.title),jd:clean(c.jd||'',262144,false),at,sharedAt:null});break;
 }
 case 'share': {const r=find(s.requirements,c.reqId);r.sharedAt??=at;break}
 case 'submission': {
 find(s.requirements,c.reqId);const name=clean(c.name);
 s.submissions.push({id,reqId:c.reqId,name,at});
 s.events.push({id:uuid(),subId:id,stage:'Recruiter submitted',note:clean(c.note||'',262144,false),at});break;
 }
 case 'event': {
 find(s.submissions,c.subId);if(!stages.includes(c.stage)||c.stage==='Recruiter submitted')fail('INVALID_STAGE');
 const note=clean(c.note||'',262144,/rejected|feedback/i.test(c.stage));
 s.events.push({id,subId:c.subId,stage:c.stage,note,at});break;
 }
 case 'note':s.notes.push({id,title:clean(c.title),body:clean(c.body,262144),at});break;
 case 'discardDraft':find(s.drafts,c.id);s.drafts=s.drafts.filter(d=>d.id!==c.id);break;
 default:fail('INVALID_COMMAND');
 }
 s.revision++;return {state:s,result:{id}};
}
