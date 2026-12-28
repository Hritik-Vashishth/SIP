// Explicit evidence only: no inferred PV or EC progression.
export function submissionIntel(events){
 const ordered=[...events].sort((a,b)=>a.at.localeCompare(b.at));
 const has=stage=>ordered.some(e=>e.stage===stage);
 const pv=has('PV submitted'),ec=has('EC submitted');
 const external=pv||ec;
 const feedback=ordered.some(e=>['Vendor feedback','Vendor rejected','EC rejected','Interview requested','Assessment requested','Placed'].includes(e.stage));
 return {pv,ec,external,feedback,awaitingFeedback:external&&!feedback,interview:has('Interview requested'),assessment:has('Assessment requested'),placed:has('Placed'),latest:ordered.at(-1)?.stage||'Unknown',rejections:ordered.filter(e=>['Sales rejected','Vendor rejected','EC rejected'].includes(e.stage))};
}
export function vendorIntel(state,vendorId){
 const requirements=state.requirements.filter(r=>r.vendorId===vendorId);
 const ids=new Set(requirements.map(r=>r.id));
 const submissions=state.submissions.filter(s=>ids.has(s.reqId));
 const bySub=new Map();for(const e of state.events){if(!bySub.has(e.subId))bySub.set(e.subId,[]);bySub.get(e.subId).push(e)}
 const rows=submissions.map(s=>submissionIntel(bySub.get(s.id)||[]));
 const count=k=>rows.filter(r=>r[k]).length;
 const external=count('external'),feedback=rows.filter(r=>r.external&&r.feedback).length;
 return {requirements:requirements.length,shared:requirements.filter(r=>r.sharedAt).length,submissions:rows.length,pv:count('pv'),ec:count('ec'),external,feedback,awaitingFeedback:count('awaitingFeedback'),interviews:count('interview'),placements:count('placed'),ecConversion:rows.length?count('ec')/rows.length:null,feedbackCoverage:external?feedback/external:null};
}
