import {initial,categories} from './content.js';
import {load,element as e,mediaNode,releaseMedia} from './store.js';

const main=document.getElementById('main');
const footer=document.getElementById('footer');
const brand=document.querySelector('.brand');
const a=(href,text,cls)=>e('a',{href,class:cls,text});
const p=(text,cls)=>e('p',{class:cls,text});
const label=text=>p(text,'overline');
const h=(level,text)=>e('h'+level,{text});
const button=(text,onClick,cls='button')=>e('button',{type:'button',class:cls,text,onClick});
const wrap=(cls,...children)=>e('div',{class:cls},children);
const picture=(media,opts)=>mediaNode(media,opts);
const cover=project=>project.media.find(m=>m.kind==='image');
const safeEmail=email=>/^[^\s@<>?&]+@[^\s@<>?&]+\.[^\s@<>?&]+$/.test(email||'')?email:'';
const mail=(email,subject='Woodworking inquiry')=>'mailto:'+encodeURIComponent(email).replace(/%40(?=[^%]*$)/,'@')+'?subject='+encodeURIComponent(subject);
let content=initial;
let filter='All work';
let route='';
let photoIndex=0;

function projectCard(project){
  return e('article',{class:'project-card'},e('a',{href:'#work/'+project.id,class:'project-link'},
    wrap('card-photo',picture(cover(project),{decorative:true})),
    wrap('card-info',label(project.category),h(3,project.title),project.availability!=='Showcase'?p(project.availability,'item-status'):null)));
}
function tileRow(items){return wrap('card-grid',items.map(projectCard));}
function section(id,cls,...children){return e('section',{id,class:cls},wrap('shell',children));}
function intro(kicker,title,copy){return wrap('section-heading',label(kicker),h(1,title),p(copy,'lede'));}
function home(projects,s){
  const selected=projects.filter(x=>x.featured).slice(0,3);
  return [
    section('home','hero',wrap('hero-grid',
      wrap('hero-copy',label('Stinson Woodworks'),h(1,'The grain leads the way.'),
        p('Handcrafted trays, turned bowls, decorative work, and furniture by Dan Stinson.','lede'),
        a('#gallery','Explore the gallery','button button-light')),
      s.hero?e('figure',{class:'hero-figure'},wrap('hero-photo',picture(s.hero,{lazy:false})),s.heroLabel?e('figcaption',{text:s.heroLabel}):null):null)),
    section('featured','cream collection',wrap('section-heading spread',wrap('',label('Selected work'),h(2,'From the workshop')),a('#gallery','View all work','text-link')),
      selected.length?tileRow(selected):p('No featured pieces yet.')),
    section('maker','maker-band',wrap('maker-grid',s.storyPhoto?e('figure',{class:'maker-photo'},picture(s.storyPhoto)):null,
      wrap('maker-copy',label('Meet the maker'),h(2,'Dan Stinson'),p('The man behind the work, from turning and carving to setting up at a show.','lede'),
        a('#story','Dan’s story','button'))))
  ];
}
function gallery(projects){
  const cats=['All work',...categories.filter(c=>projects.some(x=>x.category===c))];
  if(!cats.includes(filter))filter='All work';
  const chosen=()=>filter==='All work'?projects:projects.filter(x=>x.category===filter);
  const listing=wrap('listing');
  const count=p('','subtle');
  count.setAttribute('aria-live','polite');
  const bar=e('div',{class:'filters','aria-label':'Filter by category'},cats.map(c=>
    e('button',{type:'button',class:'chip','aria-pressed':String(c===filter),text:c,onClick:(evt)=>{
      filter=c;
      [...bar.children].forEach(b=>b.setAttribute('aria-pressed',String(b===evt.currentTarget)));
      update();
    }})));
  function update(){
    const set=chosen();
    count.textContent=set.length===1?'1 piece':set.length+' pieces';
    listing.replaceChildren(set.length?tileRow(set):p('No pieces are on display yet.'));
  }
  update();
  return section('gallery','cream inner-page',intro('The gallery','Explore the work.','A selection of Dan’s woodworking, from pieces for the table to pieces that are the table.'),bar,count,listing);
}
function detail(project){
  if(!project)return section('work','cream inner-page',intro('The gallery','Piece not found','This piece isn’t on display.'),a('#gallery','Back to the gallery','button'));
  const images=project.media;
  const details=wrap('detail-media');
  const selectors=wrap('media-tabs');
  const shown=()=>{
    const media=images[photoIndex];
    details.replaceChildren(picture(media,{lazy:false,fallback:'No photos have been added to this piece.'}));
    [...selectors.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(photoIndex===i)));
  };
  images.forEach((m,i)=>selectors.append(e('button',{type:'button',class:'chip','aria-pressed':'false',text:(m.kind==='video'?'Video ':'Photo ')+(i+1),onClick:()=>{photoIndex=i;shown();}})));
  shown();
  const facts=e('dl',{class:'facts'},[
    ['Materials',project.materials],['Dimensions',project.dimensions],['Availability',project.availability==='Showcase'?'':project.availability]
  ].filter(([,value])=>value).map(([k,v])=>wrap('',e('dt',{text:k}),e('dd',{text:v}))));
  return section('work','cream inner-page',a('#gallery','Back to the gallery','text-link back-link'),
    wrap('detail-grid',wrap('',details,images.length>1?selectors:null),
      wrap('detail-copy',label(project.category),h(1,project.title),p(project.description,'lede'),facts,
        a('#contact/'+project.id,'Contact the maker','button'))));
}
function story(s){
  const sections=[['Background',s.background],['Work history',s.history],['Recent life',s.journey]].filter(([,copy])=>copy.trim());
  const clips=content.workshop.filter(clip=>clip.published);
  return [
    section('story','cream inner-page',wrap('detail-grid',wrap('detail-copy',label('Meet the maker'),h(1,'Dan’s story.'),p('Dan Stinson is the maker behind Stinson Woodworks. Here’s a look at the work he’s sharing, on the bench and out at shows.','lede')),
      s.storyPhoto?e('figure',{class:'story-figure'},picture(s.storyPhoto,{lazy:false})):null),
      sections.length?wrap('story-copy',sections.map(([title,copy])=>e('section',{},h(2,title),p(copy,'long-copy')))):null),
    clips.length?section('workshop','collection',wrap('section-heading',label('At the bench'),h(2,'From the workshop')),wrap('card-grid',clips.map(clip=>e('article',{class:'clip'},picture(clip.media),h(3,clip.title),clip.description?p(clip.description):null)))):null
  ];
}
function contact(s,project){
  const email=safeEmail(s.email);
  return section('contact','cream inner-page contact-page',
    project?a('#work/'+project.id,'Back to the piece','text-link back-link'):null,
    project?intro('Get in touch','Contact the maker','Have a question about “'+project.title+'”?'):
      intro('Get in touch','Have a piece in mind?','Have a question about a project, or an idea for something of your own?'),
    email?a(mail(email,project?'Inquiry about '+project.title:undefined),'Email Dan','button'):p('Contact details aren’t posted yet.','subtle'));
}
function render({focus=false}={}){
  releaseMedia();
  const fragment=location.hash.slice(1);
  const current=fragment==='main'?route:fragment;
  if(current!==route){photoIndex=0;if(current==='gallery')filter='All work';}
  route=current;
  const s=content.settings;
  const projects=content.projects.filter(x=>x.published);
  brand.replaceChildren(s.logo?wrap('brand-logo',picture(s.logo,{lazy:false,decorative:true})):'',
    wrap('brand-name',e('span',{text:'Stinson'}),e('small',{text:'Woodworks'})));
  const [page,id]=route.split('/');
  const project=projects.find(x=>x.id===id);
  const output=page==='gallery'?gallery(projects):page==='story'?story(s):page==='contact'?contact(s,project):page==='work'?detail(project):home(projects,s);
  main.replaceChildren(...[output].flat().filter(Boolean));
  const titles={gallery:'Gallery',story:'Dan’s Story',contact:'Contact',work:project?.title??'The Gallery'};
  document.title=titles[page]?titles[page]+' | Stinson Woodworks':'Stinson Woodworks | Handcrafted Woodwork';
  for(const navLink of document.querySelectorAll('.site-header nav a')){
    if(navLink.hash==='#'+(page==='work'?'gallery':page))navLink.setAttribute('aria-current','page');
    else navLink.removeAttribute('aria-current');
  }
  footer.replaceChildren(wrap('shell footer-grid',wrap('',e('strong',{text:'Stinson Woodworks'}),p('Handcrafted by Dan Stinson.')),wrap('footer-nav',a('#gallery','Gallery'),a('#story','Dan’s Story'),a('./admin/','Studio admin preview'))));
  if(focus){window.scrollTo(0,0);main.focus({preventScroll:true});}
}
async function refresh(){
  try{content=await load();}catch{content=initial;}
  render();
}
window.addEventListener('hashchange',()=>{if(location.hash!=='#main')render({focus:true});});
window.addEventListener('pageshow',ev=>{if(ev.persisted)refresh();});
window.addEventListener('storage',ev=>{if(ev.key==='stinson-preview-updated')refresh();});
refresh();
