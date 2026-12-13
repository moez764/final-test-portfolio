(function(){
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,9);
const ADMIN=!!window.ADMIN_MODE;
let S=JSON.parse(JSON.stringify(window.PORTFOLIO_DATA));
const FILES={},LOCAL={};
let editor=false,adminOpen=false,dirty=false,tab='profile',status='',yearSel=null;
const open=new Set();
const SKILL_LVL=['Beginner','Developing','Proficient','Advanced','Expert'];
const DEFAULT_TEXT={
  heroHello:'Hello, I’m',heroCta1:'Get in touch',heroCta2:'See my work',
  initLabel:'Initiatives',howLabel:'How I use it',
  subProgrammes:'Programmes',subBadges:'Badges',subCompetitions:'Competitions',subSchoolActs:'School activities',subOther:'Other',
  lvl1:'Beginner',lvl2:'Developing',lvl3:'Proficient',lvl4:'Advanced',lvl5:'Expert',
  openReport:'Open report card →',viewCert:'View certificate →',noFile:'No file yet',yearEmpty:'No report cards for {year} yet.',copyBtn:'Copy',visitBtn:'Visit',
  footer:'© {year} {name}',pageTitle:'',themeLabel:'Dark mode',
  curMore:'More +',curOpen:'Open ↗',curSelect:'Select',curCopy:'Copy',curVisit:'Visit ↗',curGo:'Go →',curClose:'Close ✕',curGrab:'Grabbed',curDark:'Dark mode',curLight:'Light mode',modalClose:'Close'
};
const SEC_DEFAULTS=[
  {key:'leadership',title:'Leadership',note:'Roles I have held and what I started while I held them.',nav:'Leadership',show:true},
  {key:'badges',title:'Badges and programmes',note:'Recognition I have earned and programmes I am part of.',nav:'Badges',show:true},
  {key:'skills',title:'Skills',note:'What I can do and where I put it to use.',nav:'Skills',show:true},
  {key:'academic',title:'Academic',note:'My report cards, year by year.',nav:'Academic',show:true},
  {key:'certificates',title:'Certificates',note:'Grouped by category.',nav:'Certificates',show:true},
  {key:'activities',title:'Competitions and activities',note:'What I work on for my school and the competitions I have entered.',nav:'Activities',show:true},
  {key:'contact',title:'Contact me',note:'',nav:'Contact',show:true}
];
let confirmDel=-1;
function normalize(){
  S.text=Object.assign({},DEFAULT_TEXT,S.text||{});
  const have=new Set((S.sections||[]).map(c=>c.key));
  S.sections=(S.sections||[]).concat(SEC_DEFAULTS.filter(c=>!have.has(c.key)).map(c=>Object.assign({},c)));
}
normalize();
const txt=k=>S.text[k]!=null?S.text[k]:DEFAULT_TEXT[k];
const secCfg=id=>S.sections.find(c=>c.key===id)||SEC_DEFAULTS.find(c=>c.key===id);
const firstSec=()=>{const c=S.sections.find(c=>c.show&&c.key!=='contact');return c?c.key:'contact';};
const ctaHtml=()=>(secCfg('contact').show&&txt('heroCta1')?'<a class="btn primary" href="#contact">'+esc(txt('heroCta1'))+'</a>':'')+(txt('heroCta2')?'<a class="btn" href="#'+firstSec()+'">'+esc(txt('heroCta2'))+'</a>':'');
const PDF_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/><path d="M9 14h6M9 17h6"/></svg>';

/* ---------- helpers ---------- */
const blob=p=>LOCAL[p]||encodeURI(p);
const safeUrl=u=>/^https:\/\//i.test(u||'')?u:'';
const sample=i=>i&&i.sample?'<span class="chip sample">Sample</span>':'';
const cover=id=>id?'<img class="cover" src="'+blob(id)+'" alt="" loading="lazy">':'';
const getP=p=>p.split('.').reduce((o,k)=>o==null?o:o[k],S);
const setP=(p,v)=>{const ks=p.split('.'),last=ks.pop();ks.reduce((o,k)=>o[k],S)[last]=v;};
function statVal(st){
  const certIn=re=>S.certs.filter(c=>{const k=S.cats.find(x=>x.id===c.cat);return k&&re.test(k.name);}).length;
  switch(st.source){
    case 'awards':return certIn(/award/i);
    case 'certificates':return S.certs.length;
    case 'reports':return S.years.reduce((n,y)=>n+y.reports.length,0);
    case 'leadership':return S.leadership.length;
    case 'competitions':return S.acts.filter(a=>a.kind==='competition').length;
    case 'activities':return S.acts.filter(a=>a.kind!=='competition').length;
    case 'badges':return S.badges.length;
    case 'skills':return S.skills.length;
    default:return Number(st.value)||0;
  }
}
function thumb(it){
  if(!it.file) return '<div class="thumb mono">'+esc(txt('noFile'))+'</div>';
  if((it.ctype||'').startsWith('image/')) return '<div class="thumb"><img src="'+blob(it.file)+'" alt="" loading="lazy"></div>';
  return '<div class="thumb">'+PDF_SVG+'</div>';
}
function secHead(id){const c=secCfg(id);return '<div class="sec-head"><h2>'+esc(c.title)+'</h2>'+(c.note?'<p>'+esc(c.note)+'</p>':'')+'</div>';}
function emptyNote(t){return editor?'<div class="empty">'+esc(t)+' Open the edit panel to add some.</div>':'';}

/* ---------- site sections ---------- */
function hero(){
  const p=S.profile;
  const ph=p.photo?'<img src="'+blob(p.photo)+'" alt="Portrait of '+esc(p.name)+'">':'<span class="ph">'+esc(p.name.split(/\s+/).map(w=>w[0]).join('').slice(0,2))+'</span>';
  return '<header class="hero"><div class="wrap"><div class="hero-in"><div>'
   +(p.eyebrow?'<p class="eyebrow">'+esc(p.eyebrow)+'</p>':'')
   +'<h1><span class="hello">'+esc(txt('heroHello'))+'</span>'+esc(p.name)+'</h1>'
   +(p.tagline?'<p class="tagline">'+esc(p.tagline)+'</p>':'')
   +(p.bio?'<p class="bio">'+esc(p.bio)+'</p>':'')
   +'<div class="cta">'+ctaHtml()+'</div></div>'
   +'<div class="photo"><div class="frame">'+ph+'</div></div></div>'
   +'<div class="stats">'+S.stats.map(st=>'<div class="stat"><b>'+statVal(st)+'</b><span>'+esc(st.label)+'</span></div>').join('')+'</div></div></header>';
}
function leadership(){
  return '<section class="sec" id="leadership"><div class="wrap">'+secHead('leadership','Leadership','Roles I have held and what I started while I held them.')
   +(S.leadership.length?'<div class="grid">'+S.leadership.map(l=>'<article class="tile">'+cover(l.image)
     +'<div class="tile-top"><span class="mono">'+esc(l.period)+'</span>'+sample(l)+'</div><h3>'+esc(l.role)+'</h3>'
     +(l.org?'<p class="org">'+esc(l.org)+'</p>':'')+(l.summary?'<p>'+esc(l.summary)+'</p>':'')
     +((l.initiatives||[]).length?'<h4>'+esc(txt('initLabel'))+'</h4><ul class="inits">'+l.initiatives.map(i=>'<li>'+esc(i)+'</li>').join('')+'</ul>':'')
     +'</article>').join('')+'</div>':emptyNote('No leadership roles yet.'))+'</div></section>';
}
function badgeTile(b){
  return '<article class="tile"><div class="tile-top"><div class="badge-ic">'+(b.image?'<img src="'+blob(b.image)+'" alt="">':esc((b.title||'?')[0]))+'</div>'+sample(b)+'</div>'
   +'<h3>'+esc(b.title)+'</h3>'+((b.org||b.year)?'<p class="org">'+esc([b.org,b.year].filter(Boolean).join(' · '))+'</p>':'')+(b.desc?'<p>'+esc(b.desc)+'</p>':'')+'</article>';
}
function badges(){
  const bs=S.badges.filter(b=>b.type!=='programme'),ps=S.badges.filter(b=>b.type==='programme');
  const grp=(t,a)=>a.length?'<div class="sub">'+t+' <i>'+a.length+'</i></div><div class="grid sm">'+a.map(badgeTile).join('')+'</div>':'';
  return '<section class="sec" id="badges"><div class="wrap">'+secHead('badges','Badges and programmes','Recognition I have earned and programmes I am part of.')
   +(S.badges.length?grp(esc(txt('subProgrammes')),ps)+grp(esc(txt('subBadges')),bs):emptyNote('No badges or programmes yet.'))+'</div></section>';
}
function skills(){
  return '<section class="sec" id="skills"><div class="wrap">'+secHead('skills','Skills','What I can do and where I put it to use.')
   +(S.skills.length?'<div class="grid">'+S.skills.map(k=>{const l=Math.min(5,Math.max(1,Number(k.level)||1));
     return '<article class="tile"><div class="tile-top"><span class="mono">'+esc(k.cat)+'</span>'+sample(k)+'</div><h3>'+esc(k.name)+'</h3>'
      +'<div class="lvl mono"><span>'+esc(txt('lvl'+l))+'</span><span>'+l+'/5</span></div><div class="pips" aria-hidden="true">'+[1,2,3,4,5].map(i=>'<i class="'+(i<=l?'on':'')+'"></i>').join('')+'</div>'
      +(k.how?'<h4>'+esc(txt('howLabel'))+'</h4><p>'+esc(k.how)+'</p>':'')+'</article>';}).join('')+'</div>':emptyNote('No skills yet.'))+'</div></section>';
}
function academicBody(){
  const y=S.years.find(x=>x.id===yearSel)||S.years[0];
  if(!y) return '';
  return (y.summary?'<p class="year-sum">'+esc(y.summary)+'</p>':'')
   +(y.reports.length?'<div class="grid sm">'+y.reports.map(r=>{
      const inner=thumb(r)+'<div class="tile-top"><h3>'+esc(r.title)+'</h3>'+sample(r)+'</div>'+(r.file?'<span class="open">'+esc(txt('openReport'))+'</span>':'');
      return r.file?'<a class="tile doc" href="'+blob(r.file)+'" target="_blank" rel="noopener">'+inner+'</a>':'<div class="tile">'+inner+'</div>';
    }).join('')+'</div>':'<div class="empty">'+esc(txt('yearEmpty').replace('{year}',y.label))+'</div>');
}
function academic(){
  if(!S.years.some(y=>y.id===yearSel)) yearSel=S.years[0]&&S.years[0].id;
  return '<section class="sec" id="academic"><div class="wrap">'+secHead('academic','Academic','My report cards, year by year.')
   +(S.years.length?'<div class="years" role="tablist" aria-label="School year">'+S.years.map(y=>'<button type="button" role="tab" data-year="'+esc(y.id)+'" aria-selected="'+(y.id===yearSel)+'">'+esc(y.label)+'</button>').join('')+'</div><div id="acad-body">'+academicBody()+'</div>':emptyNote('No school years yet.'))+'</div></section>';
}
function certificates(){
  const known=new Set(S.cats.map(c=>c.id));
  const groups=S.cats.map(c=>({name:c.name,items:S.certs.filter(t=>t.cat===c.id)}));
  const rest=S.certs.filter(t=>!known.has(t.cat));
  if(rest.length) groups.push({name:txt('subOther'),items:rest});
  const tile=t=>{const inner=thumb(t)+'<div class="tile-top"><h3>'+esc(t.title)+'</h3>'+sample(t)+'</div><p>'+esc([t.issuer,t.date].filter(Boolean).join(' · '))+'</p>'+(t.file?'<span class="open">'+esc(txt('viewCert'))+'</span>':'');
    return t.file?'<a class="tile doc" href="'+blob(t.file)+'" target="_blank" rel="noopener">'+inner+'</a>':'<div class="tile">'+inner+'</div>';};
  const shown=groups.filter(g=>g.items.length);
  return '<section class="sec" id="certificates"><div class="wrap">'+secHead('certificates','Certificates','Grouped by category.')
   +(shown.length?shown.map(g=>'<div class="sub">'+esc(g.name)+' <i>'+g.items.length+'</i></div><div class="grid sm">'+g.items.map(tile).join('')+'</div>').join(''):emptyNote('No certificates yet.'))+'</div></section>';
}
function activities(){
  const tile=a=>'<article class="tile">'+cover(a.image)+'<div class="tile-top"><span class="mono">'+esc(a.date)+'</span><span>'+(a.result?'<span class="chip win">'+esc(a.result)+'</span> ':'')+sample(a)+'</span></div><h3>'+esc(a.title)+'</h3>'+(a.desc?'<p>'+esc(a.desc)+'</p>':'')+'</article>';
  const c=S.acts.filter(a=>a.kind==='competition'),s=S.acts.filter(a=>a.kind!=='competition');
  const grp=(t,a)=>a.length?'<div class="sub">'+t+' <i>'+a.length+'</i></div><div class="grid">'+a.map(tile).join('')+'</div>':'';
  return '<section class="sec" id="activities"><div class="wrap">'+secHead('activities','Competitions and activities','What I work on for my school and the competitions I have entered.')
   +(S.acts.length?grp(esc(txt('subCompetitions')),c)+grp(esc(txt('subSchoolActs')),s):emptyNote('No competitions or activities yet.'))+'</div></section>';
}
function contact(){
  const p=S.profile;
  const links=(p.links||[]).map(l=>{const [a,b]=l.split('|').map(x=>x.trim());return {label:b?a:safeUrl(a),url:safeUrl(b||a)};}).filter(l=>l.url);
  return '<section class="sec" id="contact"><div class="wrap"><div class="contact"><div><h3>'+esc(secCfg('contact').title)+'</h3><p>'+esc(p.contactText)+'</p></div><div class="rows">'
   +(p.email?'<div class="row"><span>'+esc(p.email)+'</span><button type="button" data-copy="'+esc(p.email)+'">'+esc(txt('copyBtn'))+'</button></div>':'')
   +(p.phone?'<div class="row"><span>'+esc(p.phone)+'</span><button type="button" data-copy="'+esc(p.phone)+'">'+esc(txt('copyBtn'))+'</button></div>':'')
   +links.map(l=>'<div class="row"><span>'+esc(l.label)+'</span><a href="'+esc(l.url)+'" target="_blank" rel="noopener">'+esc(txt('visitBtn'))+'</a></div>').join('')
   +(!p.email&&!p.phone&&!links.length?'<div class="empty">Add an email, phone number or links from the edit panel.</div>':'')
   +'</div></div></div></section>';
}
function render(){
  const cnt={leadership:S.leadership.length,badges:S.badges.length,skills:S.skills.length,academic:S.years.length,certificates:S.certs.length,activities:S.acts.length,contact:1};
  const BUILD={leadership,badges,skills,academic,certificates,activities,contact};
  const shown=S.sections.filter(c=>c.show&&BUILD[c.key]&&(cnt[c.key]>0||editor));
  $('#app').innerHTML='<div class="top"><div class="wrap"><a class="brand" href="#top" aria-label="Top of page">'+esc(S.profile.name.split(/\s+/).map(w=>w[0]).join('').slice(0,2))+'</a><nav class="links" aria-label="Sections">'
   +shown.map(c=>'<a href="#'+c.key+'">'+esc(c.nav)+'</a>').join('')+'</nav></div></div><div id="top">'+hero()
   +shown.map(c=>BUILD[c.key]()).join('')
   +'<footer><div class="wrap">'+esc(txt('footer').replace('{year}',new Date().getFullYear()).replace('{name}',S.profile.name))+'</div></footer></div>'
   +(editor&&!adminOpen?'<button type="button" class="btn primary fab" data-act="openAdmin">Edit site'+(dirty?' · unsaved changes':'')+'</button>':'');
  document.title=txt('pageTitle')||S.profile.name;
}

/* ---------- admin schemas ---------- */
const T=(k,l,extra)=>Object.assign({k,l,t:'text'},extra||{});
const SCH={
  profile:{fields:[
    {k:'photo',l:'Profile picture',t:'image'},T('name','Full name'),T('eyebrow','Small line above name'),T('tagline','Tagline'),
    {k:'bio',l:'Introduction',t:'textarea'},T('email','Email address'),T('phone','Phone number'),
    {k:'contactText',l:'Contact section message',t:'textarea'},
    {k:'links',l:'Links (one per line, as: Label | https://address)',t:'lines'}]},
  stats:{noun:'stat',blank:'stats',title:i=>i.label,fields:[T('label','Label'),
    {k:'source',l:'Counts',t:'select',opts:()=>[['awards','Certificates in a category named Awards'],['certificates','All certificates'],['reports','Report cards'],['leadership','Leadership roles'],['competitions','Competitions'],['activities','School activities'],['badges','Badges and programmes'],['skills','Skills'],['custom','A number I type']]},
    {k:'value',l:'Number (used only when Counts is "A number I type")',t:'number'}]},
  leadership:{noun:'leadership role',blank:'leadership',title:i=>i.role,fields:[{k:'image',l:'Photo (optional)',t:'image'},T('role','Role'),T('org','Organisation'),T('period','Period, for example 2025 to 2026'),{k:'summary',l:'About the role',t:'textarea'},{k:'initiatives',l:'Initiatives you took (one per line)',t:'lines'}]},
  badges:{noun:'badge or programme',blank:'badges',title:i=>i.title,fields:[{k:'image',l:'Logo or image (optional)',t:'image'},T('title','Title'),{k:'type',l:'Type',t:'select',opts:()=>[['badge','Badge'],['programme','Programme']]},T('org','Awarded or run by'),T('year','Year'),{k:'desc',l:'Description',t:'textarea'}]},
  skills:{noun:'skill',blank:'skills',title:i=>i.name,fields:[T('name','Skill'),T('cat','Category'),{k:'level',l:'Level',t:'select',num:true,opts:()=>[1,2,3,4,5].map(i=>[i,i+' · '+txt('lvl'+i)])},{k:'how',l:'How I use it',t:'textarea'}]},
  years:{noun:'school year',blank:'years',title:i=>i.label,fields:[T('label','Year label, for example Year 10'),{k:'summary',l:'Short note about this year',t:'textarea'}],
    extra:(it,p)=>'<h4>Report cards for this year</h4>'+listEditor(p+'.reports',SCH.reports)},
  reports:{noun:'report card',blank:'reports',title:i=>i.title,fields:[T('title','Title, for example Term 1 report card'),{k:'file',l:'Report card file (PDF or image)',t:'file'}]},
  cats:{noun:'category',blank:'cats',title:i=>i.name,fields:[T('name','Category name')]},
  certs:{noun:'certificate',blank:'certs',title:i=>i.title,fields:[T('title','Title'),{k:'cat',l:'Category',t:'select',opts:()=>S.cats.map(c=>[c.id,c.name])},T('issuer','Issued by'),T('date','Date or year'),{k:'file',l:'Certificate file (PDF or image)',t:'file'}]},
  acts:{noun:'entry',blank:'acts',title:i=>i.title,fields:[{k:'image',l:'Photo (optional)',t:'image'},T('title','Title'),{k:'kind',l:'Type',t:'select',opts:()=>[['competition','Competition'],['activity','School activity']]},T('date','Date or period'),T('result','Result, for example 1st place (optional)'),{k:'desc',l:'Description',t:'textarea'}]}
};
const BLANK={
  stats:()=>({id:uid(),label:'New stat',source:'custom',value:0}),
  leadership:()=>({id:uid(),role:'New role',org:'',period:'',summary:'',initiatives:[],image:''}),
  badges:()=>({id:uid(),title:'New badge',type:'badge',org:'',year:'',desc:'',image:''}),
  skills:()=>({id:uid(),name:'New skill',cat:'',level:3,how:''}),
  years:()=>({id:uid(),label:'New year',summary:'',reports:[]}),
  reports:()=>({id:uid(),title:'New report card',file:'',ctype:'',fname:''}),
  cats:()=>({id:uid(),name:'New category'}),
  certs:()=>({id:uid(),title:'New certificate',cat:(S.cats[0]||{}).id||'',issuer:'',date:'',file:'',ctype:'',fname:''}),
  acts:()=>({id:uid(),title:'New entry',kind:'competition',date:'',result:'',desc:'',image:''})
};
const TABS=[['profile','Profile'],['stats','Overview'],['leadership','Leadership'],['badges','Badges'],['skills','Skills'],['academic','Academic'],['certificates','Certificates'],['activities','Activities'],['sections','Sections'],['text','Site text']];

function fieldHtml(path,f,item){
  const id='f-'+path.replace(/\./g,'-')+'-'+f.k,p=path+'.'+f.k,v=item[f.k];
  const lab='<label for="'+id+'">'+esc(f.l)+'</label>';
  if(f.t==='textarea') return '<div class="fld">'+lab+'<textarea id="'+id+'" data-path="'+p+'">'+esc(v)+'</textarea></div>';
  if(f.t==='lines') return '<div class="fld">'+lab+'<textarea id="'+id+'" data-path="'+p+'" data-t="lines">'+esc((v||[]).join('\n'))+'</textarea></div>';
  if(f.t==='number') return '<div class="fld">'+lab+'<input id="'+id+'" type="number" data-path="'+p+'" data-t="number" value="'+esc(v)+'"></div>';
  if(f.t==='select') return '<div class="fld">'+lab+'<select id="'+id+'" data-path="'+p+'"'+(f.num?' data-t="number"':'')+'>'+f.opts().map(o=>'<option value="'+esc(o[0])+'"'+(String(o[0])===String(v)?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select></div>';
  if(f.t==='image'||f.t==='file'){
    const prev=v?(f.t==='image'||(item.ctype||'').startsWith('image/')?'<img src="'+blob(v)+'" alt="">':'<span class="chip">'+(item.fname?esc(item.fname):'File uploaded')+'</span>'):'<span class="fn">Nothing uploaded</span>';
    return '<div class="fld">'+lab+'<div class="up">'+prev+'<input id="'+id+'" type="file" hidden accept="'+(f.t==='image'?'image/*':'image/*,application/pdf')+'" data-up="'+p+'" data-kind="'+f.t+'"><button type="button" class="btn sm" data-act="pick" data-for="'+id+'">'+(v?'Replace':'Upload')+'</button>'+(v?'<button type="button" class="btn sm danger" data-act="clearfile" data-path="'+p+'" data-kind="'+f.t+'">Remove</button>':'')+'</div></div>';
  }
  return '<div class="fld">'+lab+'<input id="'+id+'" type="text" data-path="'+p+'" value="'+esc(v)+'"></div>';
}
const fieldsHtml=(path,fs,item)=>fs.map(f=>fieldHtml(path,f,item)).join('');
function listEditor(path,sch){
  const arr=getP(path)||[];
  return '<div class="list">'+arr.map((it,i)=>{const p=path+'.'+i;
    return '<details data-k="'+p+'"'+(open.has(p)?' open':'')+'><summary><span class="st">'+esc(sch.title(it)||'Untitled')+'</span><span class="ctl">'
     +'<button type="button" data-act="up" data-path="'+path+'" data-i="'+i+'" aria-label="Move up">↑</button>'
     +'<button type="button" data-act="down" data-path="'+path+'" data-i="'+i+'" aria-label="Move down">↓</button>'
     +'<button type="button" class="x" data-act="del" data-path="'+path+'" data-i="'+i+'" aria-label="Delete">✕</button></span></summary>'
     +'<div class="form">'+fieldsHtml(p,sch.fields,it)+(sch.extra?sch.extra(it,p):'')+'</div></details>';}).join('')
   +'</div><div><button type="button" class="btn sm" data-act="add" data-path="'+path+'" data-blank="'+sch.blank+'">+ Add '+sch.noun+'</button></div>';
}
const TEXT_FIELDS=[
  ['Landing page',[['heroHello','Greeting above your name'],['heroCta1','First button'],['heroCta2','Second button']]],
  ['Section labels',[['initLabel','Heading above leadership initiatives'],['howLabel','Heading above "How I use it"'],['subProgrammes','Programmes subheading'],['subBadges','Badges subheading'],['subCompetitions','Competitions subheading'],['subSchoolActs','School activities subheading'],['subOther','Certificates with no category']]],
  ['Skill levels',[['lvl1','Level 1'],['lvl2','Level 2'],['lvl3','Level 3'],['lvl4','Level 4'],['lvl5','Level 5']]],
  ['Links and notes',[['openReport','Report card link'],['viewCert','Certificate link'],['noFile','Tile with no file yet'],['yearEmpty','Message for an empty year (use {year})'],['copyBtn','Copy button'],['visitBtn','Visit link']]],
  ['Footer and page',[['footer','Footer (use {year} and {name})'],['pageTitle','Browser tab title (empty uses your name)'],['themeLabel','Dark mode switch label']]],
  ['Cursor labels',[['curMore','Over a tile'],['curOpen','Over a file tile'],['curSelect','Over a year button'],['curCopy','Over a copy button'],['curVisit','Over a link in Contact'],['curGo','Over menu and hero buttons'],['curClose','Over the pop-up background'],['modalClose','Pop-up close button'],['curGrab','While the switch holds the cursor'],['curDark','Over the switch in light mode'],['curLight','Over the switch in dark mode']]]
];
function sectionsTab(){
  const idx=S.sections.map((c,i)=>i),vis=idx.filter(i=>S.sections[i].show),gone=idx.filter(i=>!S.sections[i].show);
  return '<p class="hint">Rename sections, change the line beside each title, reorder them or delete them. A deleted section leaves the site and its menu. You can restore it below, and nothing you added to it is lost. Tip: click a section title in the preview to jump here.</p>'
   +'<div class="list">'+vis.map(i=>{const c=S.sections[i],p='sections.'+i;
     const fs=[T('title','Section title')].concat(c.key==='contact'?[]:[T('note','Line beside the title')],[T('nav','Menu label')]);
     return '<details data-k="'+p+'"'+(open.has(p)?' open':'')+'><summary><span class="st">'+esc(c.title)+'</span><span class="ctl"><button type="button" data-act="secup" data-i="'+i+'" aria-label="Move up">↑</button><button type="button" data-act="secdown" data-i="'+i+'" aria-label="Move down">↓</button></span></summary><div class="form">'
      +fieldsHtml(p,fs,c)+(c.key==='contact'?'<p class="hint">The message and contact details are in the Profile tab.</p>':'')
      +'<div><button type="button" class="btn sm danger" data-act="secdel" data-i="'+i+'">'+(confirmDel===i?'Click again to delete':'Delete section')+'</button></div></div></details>';}).join('')+'</div>'
   +(gone.length?'<h3>Deleted sections</h3><div class="list">'+gone.map(i=>'<div class="gone"><span>'+esc(S.sections[i].title)+'</span><button type="button" class="btn sm" data-act="secrestore" data-i="'+i+'">Restore</button></div>').join('')+'</div>':'');
}
function textTab(){
  return '<p class="hint">Every fixed word on the site is here. Clear a box to hide that text.</p>'
   +TEXT_FIELDS.map(g=>'<h3>'+esc(g[0])+'</h3>'+g[1].map(f=>fieldHtml('text',{k:f[0],l:f[1],t:'text'},S.text)).join('')).join('');
}

function tabBody(){
  switch(tab){
    case 'profile':return fieldsHtml('profile',SCH.profile.fields,S.profile)+'<p class="hint">Your name, photo and contact details appear on the landing page and in the Contact section.</p>';
    case 'stats':return '<p class="hint">These tiles sit under your name. Most count what you add elsewhere, so they update on their own.</p>'+listEditor('stats',SCH.stats);
    case 'leadership':return listEditor('leadership',SCH.leadership);
    case 'badges':return listEditor('badges',SCH.badges);
    case 'skills':return listEditor('skills',SCH.skills);
    case 'academic':return '<p class="hint">Each year becomes a button on the site. Open a year to add its report cards.</p>'+listEditor('years',SCH.years);
    case 'certificates':return '<h3>Categories</h3><p class="hint">Each category becomes its own subsection.</p>'+listEditor('cats',SCH.cats)+'<h3>Certificates</h3>'+listEditor('certs',SCH.certs);
    case 'sections':return sectionsTab();
    case 'text':return textTab();
    default:return listEditor('acts',SCH.acts);
  }
}
function hasSamples(){return JSON.stringify(S).includes('"sample":true');}
function renderAdmin(){
  const host=$('#admin');
  if(!editor||!adminOpen){host.innerHTML='';return;}
  const old=$('.drawer-body',host),top=old?old.scrollTop:0,tabsEl=$('.tabs',host),tl=tabsEl?tabsEl.scrollLeft:0;
  host.innerHTML='<aside class="drawer" aria-label="Edit site"><div class="drawer-head"><h2>Edit site</h2>'
   +(dirty?'<button type="button" class="btn sm" data-act="discard">Discard changes</button>':'')
   +(hasSamples()?'<button type="button" class="btn sm" data-act="clearSamples">Remove sample entries</button>':'')
   +'<button type="button" class="btn sm primary" data-act="publish"'+(dirty?'':' disabled')+'>Download updated site</button><button type="button" class="btn sm" data-act="closeAdmin">Close</button>'
   +'<div class="status" role="status">'+esc(status||(dirty?'You have unsaved changes. Download the updated site and copy it over your site folder to publish them.':'No changes yet.'))+'</div></div>'
   +'<div class="tabs" role="tablist">'+TABS.map(t=>'<button type="button" role="tab" data-tab="'+t[0]+'" aria-selected="'+(tab===t[0])+'">'+t[1]+'</button>').join('')+'</div>'
   +'<div class="drawer-body">'+tabBody()+'</div></aside>';
  $('.drawer-body',host).scrollTop=top;$('.tabs',host).scrollLeft=tl;
}
const setStatus=t=>{status=t;const el=$('#admin .status');if(el)el.textContent=t;};
function touch(){dirty=true;status='';saveDraftSoon();const b=$('#admin [data-act="publish"]');if(b)b.disabled=false;const s=$('#admin .status');if(s)s.textContent='You have unsaved changes. Download the updated site and copy it over your site folder to publish them.';}
let rt=0;const softRender=()=>{clearTimeout(rt);rt=setTimeout(render,150);};
const full=()=>{document.body.classList.toggle('adm-open',editor&&adminOpen);render();renderAdmin();};

/* ---------- local files, drafts and export ---------- */
const IDB={
  open(){return new Promise((res,rej)=>{const r=indexedDB.open('portfolio-admin',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});},
  async get(k){const db=await this.open();return new Promise((res,rej)=>{const q=db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});},
  async set(k,v){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error);});},
  async del(k){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction('kv','readwrite');t.objectStore('kv').delete(k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error);});}
};
let draftTimer=0;
function saveDraftSoon(){clearTimeout(draftTimer);draftTimer=setTimeout(()=>{IDB.set('draft',{data:S,files:FILES}).catch(()=>{});},600);}
async function loadDraft(){
  try{
    const d=await IDB.get('draft');
    if(!d||!d.data)return;
    S=d.data;normalize();
    for(const n of Object.keys(d.files||{})){
      let f=d.files[n];
      try{if(f instanceof Blob)f={data:await f.arrayBuffer(),type:f.type};}catch(_){continue;}
      if(!f||!f.data)continue;
      FILES[n]=f;LOCAL[n]=URL.createObjectURL(new Blob([f.data],{type:f.type}));
    }
    dirty=true;status='Restored your unsaved changes from this browser.';
  }catch(_){}
}
async function discardDraft(){try{await IDB.del('draft');}catch(_){}location.reload();}
async function addLocalFile(file){
  const buf=await file.arrayBuffer();
  const safe=file.name.toLowerCase().replace(/[^a-z0-9.]+/g,'-').replace(/^-+|-+$/g,'')||'file';
  const name='uploads/'+uid()+'-'+safe;
  const type=file.type||'application/octet-stream';
  FILES[name]={data:buf,type};LOCAL[name]=URL.createObjectURL(new Blob([buf],{type}));
  return {id:name,contentType:file.type};
}
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(u8){let c=0xFFFFFFFF;for(let i=0;i<u8.length;i++)c=CRC[(c^u8[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function makeZip(entries){
  const enc=new TextEncoder();let off=0;const parts=[],cen=[];let cenSize=0;
  for(const e of entries){
    const nm=enc.encode(e.name),crc=crc32(e.data),sz=e.data.length;
    const lh=new DataView(new ArrayBuffer(30));
    lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(12,0x21,true);
    lh.setUint32(14,crc,true);lh.setUint32(18,sz,true);lh.setUint32(22,sz,true);lh.setUint16(26,nm.length,true);
    parts.push(lh.buffer,nm,e.data);
    const ch=new DataView(new ArrayBuffer(46));
    ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(14,0x21,true);
    ch.setUint32(16,crc,true);ch.setUint32(20,sz,true);ch.setUint32(24,sz,true);ch.setUint16(28,nm.length,true);ch.setUint32(42,off,true);
    cen.push(ch.buffer,nm);cenSize+=46+nm.length;off+=30+nm.length+sz;
  }
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);end.setUint16(8,entries.length,true);end.setUint16(10,entries.length,true);end.setUint32(12,cenSize,true);end.setUint32(16,off,true);
  return new Blob([...parts,...cen,end.buffer],{type:'application/zip'});
}
async function exportSite(){
  try{
    setStatus('Preparing download…');
    const json=JSON.stringify(S,null,2);
    const enc=new TextEncoder();
    const entries=[{name:'data.js',data:enc.encode('window.PORTFOLIO_DATA = '+json+';\n')}];
    const skipped=[];
    for(const n of Object.keys(FILES)){
      if(!json.includes(JSON.stringify(n).slice(1,-1)))continue;
      try{entries.push({name:n,data:new Uint8Array(FILES[n].data)});}catch(_){skipped.push(n);}
    }
    const url=URL.createObjectURL(makeZip(entries));
    const a=document.createElement('a');a.href=url;a.download='portfolio-update.zip';document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
    try{await IDB.del('draft');}catch(_){}
    dirty=false;
    setStatus(skipped.length?'Downloaded, but '+skipped.length+' file(s) could not be included. Upload them again and download once more.':'Downloaded portfolio-update.zip. Unzip it into your site folder, replacing data.js, then upload the folder to your host.');
  }catch(err){setStatus('Could not create the download: '+((err&&err.message)||'unknown error'));}
}

/* ---------- events ---------- */
document.addEventListener('click',async e=>{
  const y=e.target.closest('[data-year]');
  if(y){yearSel=y.dataset.year;document.querySelectorAll('[data-year]').forEach(b=>b.setAttribute('aria-selected',String(b===y)));$('#acad-body').innerHTML=academicBody();return;}
  const cp=e.target.closest('[data-copy]');
  if(cp){try{await navigator.clipboard.writeText(cp.dataset.copy);cp.textContent='Copied';}catch(_){const r=document.createRange();r.selectNodeContents(cp.previousElementSibling);const s=getSelection();s.removeAllRanges();s.addRange(r);cp.textContent='Selected';}setTimeout(()=>{cp.textContent=txt('copyBtn');},1600);return;}
  const sh=e.target.closest('.sec-head');
  if(sh&&editor){const key=sh.closest('section')&&sh.closest('section').id,i=S.sections.findIndex(c=>c.key===key);if(i>=0){tab='sections';open.add('sections.'+i);adminOpen=true;full();return;}}
  const tb=e.target.closest('[data-tab]');
  if(tb){tab=tb.dataset.tab;renderAdmin();return;}
  const a=e.target.closest('[data-act]');
  if(!a)return;
  const act=a.dataset.act;
  if(act!=='openAdmin'&&act!=='pick')e.preventDefault();
  if(act==='openAdmin'){adminOpen=true;full();}
  else if(act==='closeAdmin'){adminOpen=false;full();}
  else if(act==='publish')exportSite();
  else if(act==='discard'){await discardDraft();}
  else if(act==='pick'){const f=document.getElementById(a.dataset.for);if(f)f.click();}
  else if(act==='add'){const arr=getP(a.dataset.path),it=BLANK[a.dataset.blank]();arr.push(it);open.add(a.dataset.path+'.'+(arr.length-1));touch();full();}
  else if(act==='del'||act==='up'||act==='down'){
    const arr=getP(a.dataset.path),i=+a.dataset.i;
    [...open].forEach(k=>{if(k.startsWith(a.dataset.path+'.'))open.delete(k);});
    if(act==='del'){arr.splice(i,1);}
    else{const j=act==='up'?i-1:i+1;if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];}
    touch();full();
  }
  else if(act==='secup'||act==='secdown'){
    const i=+a.dataset.i,vis=S.sections.map((c,k)=>k).filter(k=>S.sections[k].show),pos=vis.indexOf(i),j=vis[act==='secup'?pos-1:pos+1];
    if(j==null)return;
    [...open].forEach(k=>{if(k.startsWith('sections.'))open.delete(k);});
    [S.sections[i],S.sections[j]]=[S.sections[j],S.sections[i]];touch();full();
  }
  else if(act==='secdel'){
    const i=+a.dataset.i;
    if(confirmDel===i){S.sections[i].show=false;confirmDel=-1;touch();full();}
    else{confirmDel=i;a.textContent='Click again to delete';setTimeout(()=>{if(confirmDel===i){confirmDel=-1;if(a.isConnected)a.textContent='Delete section';}},3500);}
  }
  else if(act==='secrestore'){S.sections[+a.dataset.i].show=true;touch();full();}
  else if(act==='clearfile'){
    const p=a.dataset.path;setP(p,'');
    if(a.dataset.kind==='file'){const base=p.split('.').slice(0,-1).join('.');setP(base+'.ctype','');setP(base+'.fname','');}
    touch();full();
  }
  else if(act==='clearSamples'){
    const strip=a=>a.filter(x=>!x.sample).map(x=>x.reports?Object.assign(x,{reports:strip(x.reports)}):x);
    ['stats','leadership','badges','skills','years','cats','certs','acts'].forEach(k=>{if(k!=='stats')S[k]=strip(S[k]);});
    if(S.profile.sample){S.profile.bio='';S.profile.sample=false;}
    touch();full();
  }
});
const adm=$('#admin');
adm.addEventListener('toggle',e=>{const d=e.target;if(d.dataset&&d.dataset.k){d.open?open.add(d.dataset.k):open.delete(d.dataset.k);}},true);
adm.addEventListener('input',e=>{
  const el=e.target,p=el.dataset.path;if(!p)return;
  let v=el.value;
  if(el.dataset.t==='number')v=Number(v);
  if(el.dataset.t==='lines')v=v.split('\n').map(x=>x.trim()).filter(Boolean);
  setP(p,v);
  const base=p.split('.').slice(0,-1).join('.'),obj=getP(base);if(obj&&obj.sample)obj.sample=false;
  touch();softRender();
});
adm.addEventListener('change',async e=>{
  const el=e.target;
  if(el.dataset.path&&el.tagName==='SELECT'){const p=el.dataset.path,f=el.dataset.t==='number'?Number(el.value):el.value;setP(p,f);touch();full();return;}
  const up=el.dataset.up;if(!up)return;
  const file=el.files[0];if(!file)return;
    setStatus('Uploading '+file.name+'…');
  try{
    const r=await addLocalFile(file);
    setP(up,r.id);
    if(el.dataset.kind==='file'){const base=up.split('.').slice(0,-1).join('.');setP(base+'.ctype',r.contentType||file.type);setP(base+'.fname',file.name);}
    const bp=up.split('.').slice(0,-1).join('.'),o=getP(bp);if(o&&o.sample)o.sample=false;
    touch();full();setStatus('Uploaded '+file.name+'. Download the updated site to keep it.');
  }catch(err){setStatus('Upload failed: '+((err&&err.message)||'unknown error'));}
});

/* ---------- build-in motion ---------- */
function initMotion(){
  if(window.ADMIN_MODE||!('IntersectionObserver' in window)||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches))return;
  document.documentElement.classList.add('motion');
  const bar=document.createElement('div');bar.className='buildbar sweep';bar.setAttribute('aria-hidden','true');document.body.appendChild(bar);
  let tick=0;
  const upd=()=>{tick=0;const h=document.documentElement.scrollHeight-innerHeight;bar.style.transform='scaleX('+(h>0?Math.min(1,scrollY/h):0)+')';};
  addEventListener('scroll',()=>{if(!tick)tick=requestAnimationFrame(upd);},{passive:true});
  bar.addEventListener('animationend',()=>{bar.classList.remove('sweep');upd();});
  const els=[];
  const mark=(el,cls,d)=>{el.classList.add(cls);el.style.setProperty('--d',d+'ms');els.push(el);};
  document.querySelectorAll('.sec-head,.sub').forEach(e=>mark(e,'rvh',0));
  document.querySelectorAll('.grid:not(#acad-body .grid)').forEach(g=>[...g.children].forEach((c,i)=>mark(c,'rv',Math.min(i,8)*70)));
  document.querySelectorAll('.stats').forEach(g=>[...g.children].forEach((c,i)=>mark(c,'rv',150+i*80)));
  ['.years','#acad-body','.contact'].forEach(s=>document.querySelectorAll(s).forEach(e=>mark(e,'rv',0)));
  const count=(el,delay)=>{
    const b=el.querySelector('b');if(!b)return;
    const to=Number(b.textContent);if(!to)return;
    const t0=performance.now()+delay,dur=900;b.textContent='0';
    const step=now=>{const k=Math.min(1,Math.max(0,(now-t0)/dur));b.textContent=String(Math.round(to*(1-Math.pow(1-k,3))));if(k<1)requestAnimationFrame(step);};
    requestAnimationFrame(step);
  };
  const io=new IntersectionObserver(es=>es.forEach(en=>{
    if(!en.isIntersecting)return;
    const el=en.target;io.unobserve(el);el.classList.add('in');
    if(el.classList.contains('stat'))count(el,parseInt(el.style.getPropertyValue('--d'))||0);
  }),{threshold:0,rootMargin:'0px 0px -6% 0px'});
  els.forEach(e=>io.observe(e));
}

/* ---------- cursor and tile detail view ---------- */
function openModal(tile){
  const m=document.createElement('div');m.className='modal';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-label','Details');
  const c=document.createElement('div');c.className='tile modal-card';c.innerHTML=tile.innerHTML;
  const x=document.createElement('button');x.type='button';x.className='btn sm modal-x';x.textContent=txt('modalClose');
  c.appendChild(x);m.appendChild(c);document.body.appendChild(m);document.body.style.overflow='hidden';
  const prev=document.activeElement;
  const key=e=>{if(e.key==='Escape')close();};
  function close(){m.classList.remove('in');setTimeout(()=>m.remove(),200);document.body.style.overflow='';removeEventListener('keydown',key);if(prev&&prev.focus)prev.focus();}
  addEventListener('keydown',key);
  m.addEventListener('click',e=>{if(e.target===m||e.target===x)close();});
  requestAnimationFrame(()=>{m.classList.add('in');x.focus();});
}
const isDetailTile=t=>t&&!t.matches('a,.modal-card')&&!t.querySelector('.thumb.mono')&&!t.closest('.drawer');
function initTiles(){
  document.addEventListener('click',e=>{
    if(e.target.closest('a,button,input,select,textarea,.drawer,.modal'))return;
    const t=e.target.closest('.tile');
    if(isDetailTile(t))openModal(t);
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Enter'&&e.key!==' ')return;
    const t=document.activeElement;
    if(t&&t.getAttribute&&t.getAttribute('role')==='button'&&isDetailTile(t)){e.preventDefault();openModal(t);}
  });
  let pend=0;
  const mark=()=>{pend=0;document.querySelectorAll('#app .tile:not(a)').forEach(t=>{if(isDetailTile(t)){t.tabIndex=0;t.setAttribute('role','button');}});};
  new MutationObserver(()=>{if(!pend)pend=requestAnimationFrame(mark);}).observe($('#app'),{childList:true,subtree:true});
  mark();
}
function initCursor(){
  initTiles();
  if(!(window.matchMedia&&matchMedia('(hover: hover) and (pointer: fine)').matches))return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root=document.documentElement;root.classList.add('has-cursor');
  const cur=document.createElement('div');cur.className='cur';cur.setAttribute('aria-hidden','true');
  cur.innerHTML='<div class="cur-pill"><span class="cur-label"></span></div>';
  document.body.appendChild(cur);
  const label=cur.querySelector('.cur-label');
  let tx=-100,ty=-100,x=-100,y=-100,seen=false,raf=0;
  const labelFor=t=>{
    if(!t||!t.closest)return '';
    if(t.closest('.drawer,input,textarea,select'))return null;
    if(CurHook.label)return CurHook.label;
    if(t.closest('.venom-btn'))return CurHook.on?txt('curLight'):txt('curDark');
    if(t.classList.contains('modal')||t.closest('.modal-x'))return txt('curClose');
    if(t.closest('.modal-card'))return '';
    if(t.closest('[data-year]'))return txt('curSelect');
    if(t.closest('[data-copy]'))return txt('curCopy');
    if(t.closest('.row a'))return txt('curVisit');
    if(t.closest('a.doc'))return txt('curOpen');
    if(t.closest('.links a,.brand,.cta a'))return txt('curGo');
    const tile=t.closest('.tile');
    if(tile&&isDetailTile(tile))return txt('curMore');
    return '';
  };
  const apply=l=>{
    if(l===null){root.classList.add('native');cur.classList.remove('show');return;}
    root.classList.remove('native');
    if(seen)cur.classList.add('show');
    if(l){label.textContent=l;cur.classList.add('on');}else cur.classList.remove('on');
  };
  CurHook.apply=apply;
  CurHook.kick=()=>{if(!raf)raf=requestAnimationFrame(loop);};
  const loop=()=>{
    const k=reduce?1:0.22,g=CurHook.map?CurHook.map(tx,ty):[tx,ty];x+=(g[0]-x)*k;y+=(g[1]-y)*k;CurHook.pos=[x,y];
    cur.style.transform='translate3d('+x+'px,'+y+'px,0)';
    raf=(CurHook.map||Math.abs(g[0]-x)>.1||Math.abs(g[1]-y)>.1)?requestAnimationFrame(loop):0;
  };
  addEventListener('mousemove',e=>{
    tx=e.clientX;ty=e.clientY;if(!seen){seen=true;x=tx;y=ty;}
    apply(labelFor(e.target));
    if(!raf)raf=requestAnimationFrame(loop);
  },{passive:true});
  document.addEventListener('mouseout',e=>{if(!e.relatedTarget)cur.classList.remove('show');});
}

const CurHook={map:null,label:'',on:false,pos:null,apply:null,kick:null};
/* ---------- venom button ---------- */
function initVenom(){
  if(window.ADMIN_MODE)return;
  const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root=document.documentElement;
  const mk=(tag,cls)=>{const e=document.createElement(tag);e.className=cls;return e;};
  const btn=mk('button','venom-btn');btn.type='button';btn.setAttribute('role','switch');btn.setAttribute('aria-checked','false');btn.setAttribute('aria-label',txt('themeLabel'));
  btn.innerHTML='<span class="v-eyes" aria-hidden="true"><i></i><i></i></span><span class="v-text">'+esc(txt('themeLabel'))+'</span><span class="v-track" aria-hidden="true"><i></i></span>';
  const veil=mk('div','venom-veil'),ooze=mk('div','venom-ooze'),cv=mk('canvas','venom-cv');
  [veil,ooze,cv].forEach(e=>e.setAttribute('aria-hidden','true'));
  document.body.append(veil,ooze,cv,btn);
  const ctx=cv.getContext('2d');
  let W=0,H=0,bx=0,by=0;
  const anchor=()=>{const r=btn.getBoundingClientRect();bx=r.left+r.width/2;by=r.top+r.height/2;root.style.setProperty('--vx',bx+'px');root.style.setProperty('--vy',by+'px');};
  const size=()=>{const d=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;cv.style.width=W+'px';cv.style.height=H+'px';ctx.setTransform(d,0,0,d,0,0);anchor();};
  addEventListener('resize',size);size();

  const N=8,T=[];for(let i=0;i<N;i++)T.push({x:0,y:0,sx:0,sy:0,ph:Math.random()*6.283,a:i/N*6.283});
  let mx=-999,my=-999,have=false,engaged=false,grabbed=false,grabT=0,cool=0,p=0,g=0,spread=0,on=false,busy=false,raf=0,last=0,lastPick=0,lastGx=0,reacted=false,els=[];
  const tiles=()=>[...document.querySelectorAll('.tile,.stat,.sec-head,.photo,.hero h1,.contact,.years button')];
  const mapFn=(x,y)=>{const k=.55*p,t=performance.now()/80;return [x+(bx-x)*k+Math.sin(t)*1.6*p,y+(by-y)*k+Math.cos(t*1.3)*1.6*p];};
  const setApply=l=>{CurHook.label=l;if(CurHook.apply)CurHook.apply(l);if(CurHook.kick)CurHook.kick();};
  function jolt(){els.forEach(e=>{const r=e.getBoundingClientRect();if(r.bottom<0||r.top>H)return;try{e.animate([{scale:'1'},{scale:'1.045'},{scale:'.992'},{scale:'1'}],{duration:420,easing:'ease-out'});}catch(_){}});}
  function grab(){grabbed=true;grabT=0;root.classList.add('venom-grab');CurHook.map=mapFn;setApply(txt('curGrab'));els=tiles();reacted=true;jolt();}
  function release(){grabbed=false;cool=1100;root.classList.remove('venom-grab');CurHook.map=null;setApply('');}
  function clearReact(){els.forEach(e=>{e.style.translate='';e.style.rotate='';});reacted=false;}
  function react(){
    const rs=els.map(e=>e.getBoundingClientRect());
    els.forEach((e,i)=>{
      const r=rs[i];if(r.bottom<-60||r.top>H+60)return;
      const dx=bx-(r.left+r.width/2),dy=by-(r.top+r.height/2),d=Math.hypot(dx,dy)||1,f=Math.max(0,1-d/1200),m=18*p*f;
      e.style.translate=(dx/d*m).toFixed(1)+'px '+(dy/d*m).toFixed(1)+'px';
      e.style.rotate=((dx>0?1:-1)*1.1*p*f).toFixed(2)+'deg';
    });
  }
  function ink(pts,w0,col,rim){
    for(let s=1;s<pts.length;s++){
      const u=s/pts.length;ctx.beginPath();ctx.moveTo(pts[s-1][0],pts[s-1][1]);ctx.lineTo(pts[s][0],pts[s][1]);
      ctx.lineWidth=Math.max(.6,(w0*(1-u*.82))*Math.min(1,g*1.25)+(rim?2.4:0));ctx.strokeStyle=col;ctx.stroke();
    }
  }
  function draw(C,tm){
    ctx.lineCap='round';ctx.lineJoin='round';
    T.forEach(t=>{
      const len=Math.hypot(t.x-bx,t.y-by);if(len<3)return;
      const nx=-(t.y-by)/len,ny=(t.x-bx)/len;
      const amp=(spread>0?70:36)*Math.min(1,len/220)*(grabbed?.5:1),wob=Math.sin(tm*2.4+t.ph)*amp;
      const qx=(bx+t.x)/2+nx*wob,qy=(by+t.y)/2+ny*wob,pts=[];
      for(let s=0;s<=24;s++){const u=s/24,v=1-u;pts.push([v*v*bx+2*v*u*qx+u*u*t.x,v*v*by+2*v*u*qy+u*u*t.y]);}
      ink(pts,12,'rgba(255,255,255,.34)',true);ink(pts,12,'#050507',false);
      ctx.fillStyle='#050507';ctx.strokeStyle='rgba(255,255,255,.34)';ctx.lineWidth=1.2;
      ctx.beginPath();ctx.arc(t.x,t.y,4.6*Math.min(1,g*1.3),0,6.283);ctx.fill();ctx.stroke();
    });
    if(grabbed){
      const rr=15+Math.sin(tm*9)*1.6;
      ctx.beginPath();ctx.arc(C[0],C[1],rr,0,6.283);ctx.lineWidth=7;ctx.strokeStyle='rgba(255,255,255,.34)';ctx.stroke();
      ctx.lineWidth=4;ctx.strokeStyle='#050507';ctx.stroke();
    }
  }
  function tick(now){
    raf=0;const dt=Math.min(40,last?now-last:16);last=now;const tm=now/1000;
    const dReal=Math.hypot(mx-bx,my-by);
    engaged=have&&dReal<220&&cool<=0&&spread<=0;
    if(cool>0)cool-=dt;
    if(spread>0)spread-=dt;
    const gT=(engaged||spread>0||grabbed)?1:0;
    g+=(gT-g)*(gT?.08:.18);
    const C=CurHook.pos||[mx,my];
    const repick=now-lastPick>380;if(repick)lastPick=now;
    T.forEach((t,i)=>{
      let tx,ty,k;
      if(spread>0){if(repick||!t.sx){t.sx=Math.random()*W;t.sy=Math.random()*H;}tx=t.sx;ty=t.sy;k=.1;}
      else if(engaged||grabbed){
        const dx=C[0]-bx,dy=C[1]-by,d=Math.hypot(dx,dy)||1,reach=Math.min(d,230),off=grabbed?10:14+i*2;
        tx=bx+dx/d*reach+Math.cos(t.ph+tm*3)*off;ty=by+dy/d*reach+Math.sin(t.ph+tm*3)*off;k=.09;
      }else{tx=bx+Math.cos(t.a)*30;ty=by+Math.sin(t.a)*30-6;k=.25;}
      if(!t.x&&!t.y){t.x=bx;t.y=by;}
      t.x+=(tx-t.x)*k;t.y+=(ty-t.y)*k;
    });
    if(engaged&&!grabbed){const close=T.every(t=>Math.hypot(t.x-C[0],t.y-C[1])<52);grabT=close?grabT+dt:0;if(grabT>220)grab();}
    else if(!engaged&&!grabbed)grabT=0;
    if(grabbed&&dReal>290)release();
    if(grabbed&&now-lastGx>90){lastGx=now;root.style.setProperty('--gx',(1+Math.random()*4).toFixed(1)+'px');}
    p+=((grabbed?1:engaged?.3:0)-p)*.07;
    root.style.setProperty('--vp',p.toFixed(3));
    if(p>.015){if(!reacted){els=tiles();reacted=true;}react();}else if(reacted)clearReact();
    ctx.clearRect(0,0,W,H);
    if(g>.01)draw(C,tm);
    if(g>.01||p>.015||grabbed||engaged||spread>0||cool>0)raf=requestAnimationFrame(tick);
    else{last=0;}
  }
  const start=()=>{if(!raf)raf=requestAnimationFrame(tick);};
  const mq=window.matchMedia('(prefers-color-scheme: dark)');
  const isDark=()=>root.getAttribute('data-theme')?root.getAttribute('data-theme')==='dark':mq.matches;
  function syncUI(){const d=isDark();on=d;CurHook.on=d;btn.setAttribute('aria-checked',String(d));}
  function setTheme(v){
    root.setAttribute('data-theme',v?'dark':'light');
    try{localStorage.setItem('pf-theme',v?'dark':'light');}catch(_){}
    syncUI();
  }
  function toggle(){
    if(busy)return;
    const to=!isDark();
    if(grabbed){grabbed=false;root.classList.remove('venom-grab');CurHook.map=null;setApply('');}
    if(reduce){setTheme(to);return;}
    busy=true;anchor();
    const R=Math.hypot(Math.max(bx,W-bx),Math.max(by,H-by))+40;
    spread=1500;start();
    ooze.style.display='block';
    const a=ooze.animate([{clipPath:'circle(0px at '+bx+'px '+by+'px)'},{clipPath:'circle('+R+'px at '+bx+'px '+by+'px)'}],{duration:900,easing:'cubic-bezier(.6,0,.3,1)',fill:'forwards'});
    a.onfinish=()=>{
      setTheme(to);
      const f=ooze.animate([{opacity:1},{opacity:0}],{duration:500,fill:'forwards'});
      f.onfinish=()=>{ooze.style.display='none';a.cancel();f.cancel();busy=false;};
    };
  }
  addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;have=true;if(Math.hypot(mx-bx,my-by)<220)start();},{passive:true});
  document.addEventListener('mouseout',e=>{if(!e.relatedTarget){have=false;start();}});
  document.addEventListener('click',e=>{
    if(grabbed||e.target.closest('.venom-btn')){e.preventDefault();e.stopPropagation();toggle();}
  },true);
  try{const s=localStorage.getItem('pf-theme');if(s==='dark'||s==='light')root.setAttribute('data-theme',s);}catch(_){}
  if(mq.addEventListener)mq.addEventListener('change',syncUI);
  syncUI();
}

/* ---------- start ---------- */
render();
initMotion();
initCursor();
initVenom();
if(ADMIN){editor=true;loadDraft().then(()=>{adminOpen=true;full();});}
})();
