import {defaults,change} from './model.mjs';
let opening;
function db(){return opening??=(new Promise((resolve,reject)=>{
 const r=indexedDB.open('sip-foundation-i',1);
 r.onupgradeneeded=()=>r.result.createObjectStore('state');
 r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();opening=null};resolve(r.result)};
 r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('DATABASE_BLOCKED'));
})).catch(e=>{opening=null;throw e})}
async function operate(command){const conn=await db();return new Promise((resolve,reject)=>{
 const tx=conn.transaction('state',command?'readwrite':'readonly'),store=tx.objectStore('state'),get=store.get('current');let out,error;
 get.onsuccess=()=>{try{const state=get.result||defaults();out=command?change(state,command):{state};if(command)store.put(out.state,'current')}catch(e){error=e;tx.abort()}};
 tx.oncomplete=()=>resolve(out);tx.onabort=()=>reject(error||tx.error||Error('TRANSACTION_ABORTED'));
})}
export const read=()=>operate();
export const write=c=>operate(c);
