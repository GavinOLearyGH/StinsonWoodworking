import {categories,availability} from './content.js';
import {load,save,newId,readMedia,element as e,mediaNode,releaseMedia} from './store.js';

const panel=document.getElementById('admin-content');
const navigation=document.getElementById('admin-nav');
const status=document.getElementById('admin-status');
const sections={gallery:'Gallery',site:'Site imagery & story',workshop:'Workshop videos'};
const imageTypes='image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp,image/heic,image/heif';
const videoTypes='video/mp4,video/webm,video/quicktime';
let state,section='gallery',edit=null,busy=false;
const div=(cls,...children)=>e('div',{class:cls},children);
const p=(text,cls)=>e('p',{class:cls,text});
const title=text=>e('h2',{text});
const btn=(text,onClick,style='',opts={})=>e('button',{type:'button',class:'button '+style,text,onClick,...opts});
const preview=(m,controls=false)=>mediaNode(m,{prefix:'../',controls,fallback:'No photo'});
const clone=structuredClone;
function notify(message='',error=false){status.dataset.error=String(error);status.textContent=message;}
function jump(dest,draft=null){
  section=dest;edit=draft;notify();render();
  panel.querySelector('h2')?.focus();
}
function field(label,obj,key,options={}){
  const common={id:'field-'+key,name:key,required:options.required,maxlength:options.maxLength};
  let input;
  if(options.choices){
    input=e('select',common,options.choices.map(value=>e('option',{value,text:value})));
    input.value=obj[key]??options.choices[0];
  }else if(options.area){
    input=e('textarea',{...common,rows:options.rows??4});
    input.value=obj[key]??'';
  }else{
    input=e('input',{...common,type:options.type??'text',value:obj[key]??'',placeholder:options.placeholder});
  }
  input.addEventListener('input',()=>obj[key]=input.value);
  return e('label',{class:'field'},e('span',{text:label}),input);
}
function checkbox(label,obj,key){
  const input=e('input',{type:'checkbox',name:key,checked:obj[key]});
  input.addEventListener('change',()=>obj[key]=input.checked);
  return e('label',{class:'field checkbox'},input,e('span',{text:label}));
}
function upload({label,accept,multiple=false,done,note}){
  const input=e('input',{type:'file',class:'media-upload',accept,multiple,'aria-label':label});
  const box=div('media-editor',e('strong',{text:label}),input,note?p(note,'subtle'):null);
  async function receive(files){
    if(busy||!files.length)return;
    busy=true;
    input.disabled=true;
    const form=box.closest('form');if(form)form.querySelectorAll('button[type=submit]').forEach(b=>b.disabled=true);
    notify('Preparing upload…');
    const uploaded=[];
    const errors=[];
    try{
      for(const file of (multiple?files:files.slice(0,1))){
        try{const media=await readMedia(file,accept.includes('video/'));
          if(accept===videoTypes&&media.kind!=='video')throw new Error('Choose a video file.');
          uploaded.push(media);
        }catch(err){errors.push(err.message);}
      }
      if(!box.isConnected)return;
      if(uploaded.length){done(uploaded);render();}
      notify(errors.length?errors.join(' '):'Media added. Save your changes to keep it.',errors.length>0);
    }finally{
      busy=false;input.disabled=false;input.value='';
      if(form)form.querySelectorAll('button[type=submit]').forEach(b=>b.disabled=false);
    }
  }
  input.addEventListener('change',()=>receive([...input.files]));
  box.addEventListener('dragover',event=>{event.preventDefault();box.dataset.drop='true';});
  box.addEventListener('dragleave',()=>delete box.dataset.drop);
  box.addEventListener('drop',event=>{event.preventDefault();delete box.dataset.drop;receive([...event.dataTransfer.files]);});
  return box;
}
function assetSlot(titleText,obj,key,description){
  const m=obj[key];
  return e('fieldset',{},e('legend',{text:titleText}),
    m?div('media-editor',preview(m),field('Image description',m,'alt',{maxLength:250}),btn('Remove image',()=>{obj[key]=null;render();},'button-outline danger')):p('No image selected.','subtle'),
    upload({label:m?'Replace image':'Upload image',accept:imageTypes,done:([media])=>obj[key]=media,note:description}));
}
function orderedMedia(project){
  function move(index,offset){
    const next=index+offset;
    if(next<0||next>=project.media.length)return;
    [project.media[index],project.media[next]]=[project.media[next],project.media[index]];
    render();
  }
  const block=e('fieldset',{},e('legend',{text:'Photos & videos'}),
    p('The first photo is the cover. Add an image description so screen reader users know what it shows.','subtle'));
  project.media.forEach((m,i)=>{
    block.append(div('media-editor',e('strong',{text:(m.kind==='video'?'Video ':'Photo / media ')+(i+1)}),preview(m,true),
      field(m.kind==='video'?'Video description':'Image description',m,'alt',{maxLength:250}),
      div('media-actions',btn('Move earlier',()=>move(i,-1),'button-outline',{disabled:i===0}),
        btn('Move later',()=>move(i,1),'button-outline',{disabled:i===project.media.length-1}),
        btn('Remove',()=>{project.media.splice(i,1);render();},'button-outline danger'))));
  });
  block.append(upload({label:'Add photos or videos',accept:imageTypes+','+videoTypes,multiple:true,done:items=>project.media.push(...items),note:'Choose files or drop them here.'}));
  return block;
}
function bindForm(body,onSubmit){
  const fields=body.querySelectorAll('[id]');
  fields.forEach((input,i)=>{input.id+='-'+i;});
  body.addEventListener('submit',ev=>{ev.preventDefault();if(!busy)onSubmit(ev.submitter);});
  return body;
}
async function persist(next,message,nextEdit=null){
  if(busy)return;
  busy=true;
  try{
    await save(next);state=next;edit=nextEdit;render();
    try{localStorage.setItem('stinson-preview-updated',String(Date.now()));}catch{}
    notify(message);
    panel.querySelector('h2')?.focus();
  }catch{notify('The browser could not save your changes. Check available storage and try again.',true);}
  finally{busy=false;}
}
function insert(items,draft){
  return items.some(x=>x.id===draft.id)?items.map(x=>x.id===draft.id?draft:x):[...items,draft];
}
function editProject(project){
  const draft=clone(project);
  const form=e('form',{class:'admin-form'},
    div('field-grid',field('Project title',draft,'title',{required:true,maxLength:100}),field('Category',draft,'category',{choices:categories})),
    field('Description',draft,'description',{area:true,maxLength:2500}),
    div('field-grid',field('Materials',draft,'materials',{maxLength:120}),field('Dimensions',draft,'dimensions',{maxLength:100})),
    div('field-grid',field('Availability',draft,'availability',{choices:availability}),checkbox('Feature on the homepage',draft,'featured')),
    orderedMedia(draft),
    div('admin-actions',e('button',{class:'button',type:'submit',value:'publish',text:project.published?'Save published project':'Publish in this browser'}),
      e('button',{class:'button button-outline',type:'submit',value:'draft',text:project.published?'Unpublish to draft':'Save draft'}),
      btn('Cancel',()=>jump('gallery'),'button-outline'),
      state.projects.some(x=>x.id===project.id)?btn('Delete project',()=>{if(confirm('Delete this project from the preview?'))persist({...state,projects:state.projects.filter(x=>x.id!==project.id)},'Project deleted.');},'button-outline danger'):null));
  edit=draft;
  return div('admin-panel',title(project.title?'Edit project':'Add a project'),bindForm(form,submitter=>{
    if(!draft.title.trim()){notify('Enter a project title.',true);return;}
    const result={...draft,title:draft.title.trim(),published:submitter?.value==='publish'};
    return persist({...state,projects:insert(state.projects,result)},result.published?'Published in this browser.':'Project saved as a draft.');
  }));
}
function rows(list,thumb){
  return e('ul',{class:'admin-list'},list.map(item=>e('li',{class:'admin-row'},div('thumb',preview(thumb(item))),
    div('',e('h3',{text:item.title||'Untitled'}),p([item.category,item.published?'Published in preview':'Draft',item.featured?'Featured':null].filter(Boolean).join(' · '),'subtle')),
    btn('Edit',()=>jump(section,clone(item)),'button-outline',{'aria-label':'Edit '+(item.title||'untitled item')}))));
}
function galleryPanel(){
  if(edit)return editProject(edit);
  return div('admin-panel',div('spread',title('Gallery projects'),btn('Add project',()=>jump('gallery',{id:newId(),title:'',category:categories[0],description:'',materials:'',dimensions:'',availability:'Showcase',featured:false,published:false,media:[]}))),
    state.projects.length?rows(state.projects,x=>x.media.find(m=>m.kind==='image')):p('No projects yet.'));
}
function settingsPanel(){
  const draft=edit??clone(state.settings);
  edit=draft;
  const form=e('form',{class:'admin-form'},
    assetSlot('Site logo',draft,'logo','Use a logo file you own. The business name stays visible without an image.'),
    assetSlot('Homepage feature photo',draft,'hero','Remove the image to use a text-only homepage introduction.'),
    field('Homepage photo caption',draft,'heroLabel',{maxLength:120}),
    assetSlot('Dan’s Story and homepage maker photo',draft,'storyPhoto','One photo is used in both places. Remove it to leave those sections text-only.'),
    field('Background',draft,'background',{area:true,maxLength:4000}),
    field('Work history',draft,'history',{area:true,maxLength:4000}),
    field('Recent life',draft,'journey',{area:true,maxLength:4000}),
    field('Public contact email',draft,'email',{type:'email',maxLength:180,placeholder:'Enter the address visitors can use'}),
    div('admin-actions',e('button',{class:'button',type:'submit',text:'Save site settings'}),btn('Discard changes',()=>jump('site'),'button-outline')));
  return div('admin-panel',title('Site imagery & story'),p('Leave a biography field blank to keep that section hidden.','subtle'),
    bindForm(form,()=>persist({...state,settings:draft},'Site settings saved in this browser.')));
}
function workshopPanel(){
  if(!edit)return div('admin-panel',div('spread',title('Workshop videos'),btn('Add video',()=>jump('workshop',{id:newId(),title:'',description:'',media:null,published:false}))),
    state.workshop.length?rows(state.workshop,x=>x.media):p('No videos yet. Published clips will appear below Dan’s story.','subtle'));
  const draft=edit;
  const form=e('form',{class:'admin-form'},field('Video title',draft,'title',{required:true,maxLength:120}),
    field('Description',draft,'description',{area:true,maxLength:2500}),
    draft.media?div('media-editor',preview(draft.media,true),btn('Remove video',()=>{draft.media=null;render();},'button-outline danger')):null,
    upload({label:draft.media?'Replace video':'Upload video',accept:videoTypes,done:([media])=>draft.media=media,note:'MP4 is recommended for the widest playback support.'}),
    div('admin-actions',e('button',{class:'button',type:'submit',value:'publish',text:draft.published?'Save published video':'Publish in this browser'}),
      e('button',{class:'button button-outline',type:'submit',value:'draft',text:draft.published?'Unpublish to draft':'Save draft'}),
      btn('Cancel',()=>jump('workshop'),'button-outline'),
      state.workshop.some(x=>x.id===draft.id)?btn('Delete video',()=>{if(confirm('Delete this video from the preview?'))persist({...state,workshop:state.workshop.filter(x=>x.id!==draft.id)},'Video deleted.');},'button-outline danger'):null));
  return div('admin-panel',title(draft.title?'Edit workshop video':'Add a workshop video'),bindForm(form,submitter=>{
    const published=submitter?.value==='publish';
    if(!draft.title.trim()||(published&&!draft.media)){notify('Enter a title and attach a video before publishing.',true);return;}
    return persist({...state,workshop:insert(state.workshop,{...draft,title:draft.title.trim(),published})},published?'Video published in this browser.':'Video saved as a draft.');
  }));
}
function render(){
  releaseMedia();
  navigation.replaceChildren(...Object.entries(sections).map(([id,name])=>e('button',{class:'chip',type:'button',text:name,'aria-pressed':String(section===id),onClick:()=>{if(section!==id)jump(id);}})));
  panel.replaceChildren(section==='gallery'?galleryPanel():section==='site'?settingsPanel():workshopPanel());
  panel.querySelector('h2')?.setAttribute('tabindex','-1');
}
try{state=await load();render();}
catch{panel.replaceChildren(p('This browser did not allow preview storage. Open the admin in a browser profile that allows site data.'));}
