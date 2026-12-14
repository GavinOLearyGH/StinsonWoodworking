import {initial} from './content.js';
const database = 'stinson-woodworks-preview-v1';
let connection;
function open(){
  return connection ??= new Promise((resolve,reject)=>{
    const req=indexedDB.open(database,1);
    req.onupgradeneeded=()=>req.result.createObjectStore('content');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}
export async function load(){
  const db=await open();
  return new Promise((resolve,reject)=>{
    const req=db.transaction('content').objectStore('content').get('site');
    req.onsuccess=()=>resolve(req.result ?? structuredClone(initial));
    req.onerror=()=>reject(req.error);
  });
}
export async function save(value){
  const db=await open();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('content','readwrite');
    tx.objectStore('content').put(value,'site');
    tx.oncomplete=()=>resolve();
    tx.onabort=tx.onerror=()=>reject(tx.error ?? new Error('Could not save changes.'));
  });
}
export const newId=()=>globalThis.crypto?.randomUUID?.() ?? (Date.now().toString(36)+Math.random().toString(36).slice(2));
export async function readMedia(file,allowVideo=true){
  if(!file) throw new Error('Choose a file first.');
  const kind=file.type.startsWith('video/')?'video':'image';
  if(kind==='video'){
    if(!allowVideo || !['video/mp4','video/webm','video/quicktime'].includes(file.type)) throw new Error('Use an MP4, WebM or MOV video.');
    if(file.size>80*1024*1024) throw new Error('Choose a video under 80 MB for this preview.');
    return {blob:file,kind,alt:file.name.replace(/\.[^.]+$/,'').replaceAll(/[-_]/g,' '),position:'50% 50%'};
  }
  if(!['image/jpeg','image/png','image/webp','image/gif','image/avif','image/bmp','image/heic','image/heif'].includes(file.type)) throw new Error('Use a JPG, PNG, WebP, AVIF, or another supported photo.');
  if(file.size>30*1024*1024) throw new Error('Choose a photo under 30 MB.');
  let bmp;
  try{
    bmp=await createImageBitmap(file);
    const scale=Math.min(1,1800/Math.max(bmp.width,bmp.height));
    const c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(bmp.width*scale)); c.height=Math.max(1,Math.round(bmp.height*scale));
    c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
    const blob=await new Promise(resolve=>c.toBlob(resolve,'image/webp',0.88));
    if(!blob) throw new Error('Encoding failed');
    return {blob,kind,alt:file.name.replace(/\.[^.]+$/,'').replaceAll(/[-_]/g,' '),position:'50% 50%'};
  }catch{throw new Error('This browser could not read that photo. Try exporting it as a JPG or PNG.');}
  finally{bmp?.close();}
}
const urls=new Set();
export function releaseMedia(){for(const url of urls) URL.revokeObjectURL(url); urls.clear();}
export function element(tag,attrs={},...children){
  const el=document.createElement(tag);
  for(const [k,v] of Object.entries(attrs)){
    if(v===null||v===undefined||v===false) continue;
    if(k==='class') el.className=v;
    else if(k==='text') el.textContent=v;
    else if(k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(),v);
    else el.setAttribute(k,v===true?'':v);
  }
  el.append(...children.flat(Infinity).filter(v=>v!==null&&v!==undefined&&v!==false));
  return el;
}
export function mediaNode(m,{prefix='',lazy=true,controls=true,fallback='Photo not added yet',decorative=false}={}){
  if(!m) return element('div',{class:'media-placeholder',text:fallback});
  let src;
  if(m.blob){src=URL.createObjectURL(m.blob);urls.add(src);}
  else src=prefix+m.src;
  const el=m.kind==='video'
    ? element('video',{src,preload:'metadata',controls,playsinline:true,'aria-label':m.alt||'Workshop video'})
    : element('img',{src,alt:decorative?'':m.alt||'',loading:lazy?'lazy':'eager',decoding:lazy?'async':null});
  if(m.position) el.style.objectPosition=m.position;
  el.addEventListener('error',()=>el.replaceWith(element('div',{class:'media-placeholder',text:m.kind==='video'?'This video could not be played.':'Photo unavailable'})));
  return el;
}
