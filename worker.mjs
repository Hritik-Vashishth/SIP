import {read,write} from './db.mjs';
import {kinds} from './model.mjs';
chrome.runtime.onInstalled.addListener(()=>chrome.contextMenus.removeAll(()=>{
 chrome.contextMenus.create({id:'sip',title:'Send to SIP',contexts:['selection']});
 kinds.forEach((kind,i)=>chrome.contextMenus.create({id:'sip-'+i,parentId:'sip',title:kind,contexts:['selection']}));
}));
async function open(){const url=chrome.runtime.getURL('workspace.html');const tabs=await chrome.tabs.query({});const t=tabs.find(t=>t.url===url||t.pendingUrl===url);if(t){await chrome.tabs.update(t.id,{active:true});await chrome.windows.update(t.windowId,{focused:true})}else await chrome.tabs.create({url})}
chrome.action.onClicked.addListener(()=>open().catch(()=>{}));
chrome.contextMenus.onClicked.addListener(async info=>{
 const kind=kinds[Number(String(info.menuItemId).replace('sip-',''))];if(!kind)return;
 try{const url=new URL(info.frameUrl||info.pageUrl);if(!['http:','https:'].includes(url.protocol))throw Error('UNSUPPORTED_PAGE');
 await write({type:'capture',kind,raw:info.selectionText||'',source:url.origin+url.pathname});
 await open();chrome.runtime.sendMessage({type:'sip-changed'}).catch(()=>{});
 }catch{await open().catch(()=>{});chrome.runtime.sendMessage({type:'sip-error',error:'Capture failed; select text and retry.'}).catch(()=>{})}
});
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(sender.id!==chrome.runtime.id||sender.url!==chrome.runtime.getURL('workspace.html'))return false;
 (async()=>{if(msg.type==='read')return read();if(msg.type==='write')return write(msg.command);throw Error('INVALID_MESSAGE')})().then(r=>reply({ok:true,...r}),e=>reply({ok:false,error:e.message}));return true;
});
