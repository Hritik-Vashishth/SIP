import {vendorIntel} from './analytics.mjs';
export function renderBI(root,state){
 const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
 const rows=state.vendors.map(v=>({...v,...vendorIntel(state,v.id)}));
 const sum=k=>rows.reduce((a,r)=>a+r[k],0);
 const panel=title=>{const p=node('section',undefined,'bi-panel');p.append(node('h3',title));root.append(p);return p};
 const bar=(p,label,n,total)=>{const r=node('div',undefined,'bi-row');r.append(node('span',label),node('strong',String(n)));const track=node('div',undefined,'bi-track'),fill=node('div',undefined,'bi-fill');fill.style.width=(total?Math.min(100,n/total*100):0)+'%';track.append(fill);r.append(track);p.append(r)};
 const ring=(p,label,n,d)=>{const r=node('div',undefined,'bi-ring-wrap'),g=node('div',undefined,'bi-ring');const pct=d?Math.round(n/d*100):0;g.style.setProperty('--pct',pct+'%');g.append(node('strong',d?pct+'%':'N/A'));r.append(g,node('span',label),node('small',n+' / '+d));p.append(r)};
 const p=panel('Commercial progression');for(const [label,key] of [['Recruiter submissions','submissions'],['PV confirmed','pv'],['EC confirmed','ec'],['Interviews','interviews'],['Placements','placements']])bar(p,label,sum(key),sum('submissions'));
 p.append(node('small','Independent confirmed milestones; direct EC routes may bypass PV.'));
 const q=panel('Conversion and responsiveness');q.classList.add('bi-rings');ring(q,'EC conversion',sum('ec'),sum('submissions'));ring(q,'Feedback coverage',sum('feedback'),sum('external'));
 const v=panel('Vendor observatory');const max=Math.max(1,...rows.map(r=>r.submissions));for(const r of rows.sort((a,b)=>b.submissions-a.submissions)){const item=node('details');item.append(node('summary',r.name+' · '+r.priority));bar(item,'Submissions',r.submissions,max);bar(item,'PV confirmed',r.pv,r.submissions);bar(item,'EC confirmed',r.ec,r.submissions);bar(item,'External feedback',r.feedback,r.external);item.append(node('small',r.requirements+' requirements · '+r.awaitingFeedback+' awaiting feedback'));v.append(item)}if(!rows.length)v.append(node('p','Add vendors and submissions to populate intelligence.'));
}
