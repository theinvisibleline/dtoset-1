'use strict';
/* DTO Set · Research archive viewer (v1). Same family as the Rarity Funnel source archive (ui v10).
   Reads data/dtoset.json directly; that file is built from the CSV files by tools/build_data.py. */
(() => {
const TABS=['home','papers','searches','glossary','reading','updates'];
const READ=[['full','Read in full','The full text was read for the design.'],['abstract','Abstract only','Only the title and abstract were read.'],['none','Not recorded','How the paper was read was not recorded.']];
const readId=v=>v==='full text'?'full':v==='abstract only'?'abstract':'none';
const readName=id=>(READ.find(r=>r[0]===id)||READ[2])[1];
const GLOSSARY=[
 ['DTO Set','Deep Time Orientation Set. A fictional set of instruments from The Invisible Line, made in the story by the DTOI. It is designed as if it could exist in 2035.'],
 ['DTOS I','The first generation of the DTO Set: five instruments and a case.'],
 ['DTOI','The fictional institute that makes the set in the story.'],
 ['LENS','The instrument for the eyes: a contact lens with embedded electronics. Its form is the only one decided so far.'],
 ['PLEXUS','The instrument for the ears and the head, worn on both sides: open-ear sound, voice pickup and head movement.'],
 ['DERM','The instrument for the skin: electrodermal activity and skin temperature.'],
 ['IPSE','The instrument held in the hand: a small control to speak, decline or pause, with its own voice.'],
 ['RATIO','How the data from the other pieces come together in time, and what is kept and shown.'],
 ['Case','The container that keeps the set and is opened before use.'],
 ['Deep search','A literature search that gathers and ranks papers on one question, run before designing a piece.'],
 ['Read in full','The full text of the paper was read for the design.'],
 ['Abstract only','Only the title and abstract were read.'],
 ['DOI','Digital Object Identifier. A permanent link to a publication.'],
 ['Speculative design','Designing an object that does not exist yet, to think through what it would take and what it would mean.']
];
const state={tab:'home',piece:'all',read:'all',q:'',order:'key',limit:40,paper:'',sp:'all',sq:'',gq:''};
let D=null,lastFocus=null,current=[];
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!==undefined)n.textContent=String(x);return n;};
const norm=v=>String(v??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const plural=(n,one,many)=>n+' '+(n===1?one:many);
const pieceName=id=>(D.pieces.find(p=>p.id===id)||{name:id}).name;
const pieceOrder=id=>D.pieces.findIndex(p=>p.id===id);
const safeURL=v=>{try{const u=new URL(v);return ['https:','http:'].includes(u.protocol)?u.href:null;}catch{return null;}};

/* theme */
function setTheme(t,save){document.documentElement.dataset.theme=t;const light=t==='light';
 $('#theme-label').textContent=light?'Dark':'Light';$('#theme').setAttribute('aria-pressed',String(light));
 $('#theme').setAttribute('aria-label',light?'Switch to dark background':'Switch to light background');
 if(save){try{localStorage.setItem('dtos-sources-theme',t);}catch{}}}
$('#theme').addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='light'?'dark':'light',true));
setTheme(document.documentElement.dataset.theme==='light'?'light':'dark',false);

/* route */
function readRoute(){const p=new URLSearchParams(location.hash.slice(1));
 state.tab=TABS.includes(p.get('tab'))?p.get('tab'):(p.has('paper')?'papers':'home');
 const pc=p.get('piece');state.piece=D&&D.pieces.some(x=>x.id===pc)?pc:'all';
 state.read=READ.some(r=>r[0]===p.get('read'))?p.get('read'):'all';
 state.order=p.get('order')==='year'?'year':'key';
 state.q=(p.get('q')||'').slice(0,200);state.paper=p.get('paper')||'';
 const sp=p.get('sp');state.sp=D&&(D.pieces.some(x=>x.id===sp)||sp==='proposal')?sp:'all';state.sq=(p.get('sq')||'').slice(0,200);}
function writeRoute(){if(state.tab==='home'&&!state.paper){history.replaceState(null,'',location.pathname+location.search);return;}
 const p=new URLSearchParams({tab:state.tab});
 if(state.tab==='papers'){if(state.piece!=='all')p.set('piece',state.piece);if(state.read!=='all')p.set('read',state.read);
  if(state.order==='year')p.set('order','year');if(state.q)p.set('q',state.q);if(state.paper)p.set('paper',state.paper);}
 if(state.tab==='searches'){if(state.sp!=='all')p.set('sp',state.sp);if(state.sq)p.set('sq',state.sq);}
 history.replaceState(null,'','#'+p);}
function change(v){Object.assign(state,v);if(!('limit' in v))state.limit=40;if(!('paper' in v))state.paper='';writeRoute();render();}

/* data */
const inPiece=(p,id)=>id==='all'||p.pieces.includes(id);
function papersFor(piece){return D.papers.filter(p=>inPiece(p,piece));}
function counts(list){const c={full:0,abstract:0,none:0};list.forEach(p=>c[readId(p.read_as)]++);return c;}
function searchesFor(id){return D.searches.filter(s=>s.piece===id);}
function filtered(){const q=norm(state.q);
 let list=papersFor(state.piece).filter(p=>state.read==='all'||readId(p.read_as)===state.read);
 if(q)list=list.filter(p=>norm(p.title+' '+p.key+' '+p.id).includes(q));
 list=[...list].sort(state.order==='year'?(a,b)=>(b.year||0)-(a.year||0)||a.key.localeCompare(b.key):(a,b)=>a.key.localeCompare(b.key,undefined,{sensitivity:'base'}));
 return list;}

/* tabs */
function showTab(){TABS.forEach(t=>{const on=t===state.tab;const b=$('#tab-'+t);b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;$('#panel-'+t).hidden=!on;});}
$$('.tabs [role=tab]').forEach(b=>{b.addEventListener('click',()=>change({tab:b.dataset.tab}));
 b.addEventListener('keydown',e=>{const i=TABS.indexOf(b.dataset.tab);let j=-1;
  if(e.key==='ArrowRight')j=(i+1)%TABS.length;else if(e.key==='ArrowLeft')j=(i-1+TABS.length)%TABS.length;else if(e.key==='Home')j=0;else if(e.key==='End')j=TABS.length-1;
  if(j>-1){e.preventDefault();change({tab:TABS[j]});$('#tab-'+TABS[j]).focus();}});});
$$('[data-go]').forEach(b=>b.addEventListener('click',()=>change({tab:b.dataset.go})));

/* overview */
function renderHome(){const tb=$('#pieces-body');tb.textContent='';
 D.pieces.forEach((pc,i)=>{const list=papersFor(pc.id),c=counts(list);const tr=el('tr','live');tr.tabIndex=0;
  const th=el('th');th.scope='row';th.append(el('span','num',i+1),document.createTextNode(pc.name));
  tr.append(th,el('td','',pc.role),el('td',pc.status==='Form decided'?'':'dim',pc.status),el('td','n',list.length),el('td','n',c.full),el('td','n',c.abstract),el('td','n',searchesFor(pc.id).length));
  const go=()=>change({tab:'papers',piece:pc.id});tr.addEventListener('click',go);tr.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go();}});tb.append(tr);});
 const all=counts(D.papers),tr=el('tr');const th=el('th');th.scope='row';th.textContent='Whole set';
 tr.append(th,el('td','dim','Each paper counted once'),el('td','dim','—'),el('td','n',D.papers.length),el('td','n',all.full),el('td','n',all.abstract),el('td','n',D.searches.length));tb.append(tr);
 ['#read-defs','#read-help'].forEach(s=>{const dl=$(s);dl.textContent='';READ.forEach(r=>{dl.append(el('dt','',r[1]),el('dd','',r[2]));});});}

/* papers */
function renderPapers(){const all=papersFor(state.piece),c=counts(all);
 const bar=$('#piecebar');bar.textContent='';
 [['all','All pieces'],...D.pieces.map((p,i)=>[p.id,(i+1)+' '+p.name])].forEach(([id,label])=>{const b=el('button','',label);b.type='button';b.setAttribute('aria-pressed',String(state.piece===id));b.addEventListener('click',()=>change({piece:id,read:'all'}));bar.append(b);});
 $('#title').textContent=state.piece==='all'?'All pieces':pieceName(state.piece);
 $('#summary').textContent=`${plural(all.length,'paper','papers')}: ${c.full} read in full, ${c.abstract} abstract only, ${c.none} not recorded.`+(state.piece==='all'?'':` ${plural(searchesFor(state.piece).length,'deep search','deep searches')} for this piece.`);
 const b=$('#bar');b.textContent='';[['full','var(--t1)'],['abstract','var(--t3)'],['none','var(--line2)']].forEach(([k,col])=>{if(!c[k])return;const s=el('span');s.style.flex=String(c[k]);s.style.background=col;b.append(s);});
 const nav=$('#sections'),sel=$('#section-select');nav.textContent='';sel.textContent='';
 [['all','All papers',all.length],...READ.map(r=>[r[0],r[1],c[r[0]]])].forEach(([id,label,n])=>{
  const bt=el('button');bt.type='button';bt.setAttribute('aria-pressed',String(state.read===id));const t=el('span','t');t.append(document.createTextNode(label));bt.append(t,el('span','cnt',n));
  bt.addEventListener('click',()=>change({read:id}));nav.append(bt);const o=el('option','',`${label} (${n})`);o.value=id;o.selected=state.read===id;sel.append(o);});
 $('#ord-key').setAttribute('aria-pressed',String(state.order==='key'));$('#ord-year').setAttribute('aria-pressed',String(state.order==='year'));
 if($('#q').value!==state.q)$('#q').value=state.q;
 current=filtered();const g=$('#grid');g.textContent='';
 $('#result').textContent=current.length===all.length?`Showing ${plural(current.length,'paper','papers')}.`:`Showing ${current.length} of ${plural(all.length,'paper','papers')}.`;
 if(!current.length){const tr=el('tr'),td=el('td','empty',state.q?`No paper matches “${state.q}”. Try a shorter word, a key or part of a DOI.`:'No paper in this group.');td.colSpan=4;tr.append(td);g.append(tr);}
 current.slice(0,state.limit).forEach(p=>{const tr=el('tr','row'+(state.paper===p.key?' is-open':''));tr.tabIndex=0;tr.dataset.key=p.key;
  const t=el('td','c-title');t.append(el('span','tt',p.title||p.id),el('span','sn num',p.key+(p.doi?' · '+p.doi:'')));
  tr.append(t,el('td','c-sec',p.pieces.map(pieceName).join(', ')),el('td','c-n',p.year||'—'),el('td','c-cls',readName(readId(p.read_as))));
  const open=()=>openPaper(p.key,tr);tr.addEventListener('click',open);tr.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}});g.append(tr);});
 const more=$('#more');more.hidden=current.length<=state.limit;more.textContent=`Show more (${current.length-state.limit} left)`;}
$('#section-select').addEventListener('change',e=>change({read:e.target.value}));
$('#ord-key').addEventListener('click',()=>change({order:'key'}));$('#ord-year').addEventListener('click',()=>change({order:'year'}));
let qt;$('#q').addEventListener('input',e=>{clearTimeout(qt);qt=setTimeout(()=>change({q:e.target.value.trim()}),180);});
$('#more').addEventListener('click',()=>{state.limit+=40;renderPapers();});

/* detail */
function openPaper(key,from){lastFocus=from||document.activeElement;state.paper=key;writeRoute();fillDetail();const d=$('#detail');if(!d.open)d.showModal();$('#d-scroll').scrollTop=0;
 $$('#grid .row').forEach(r=>r.classList.toggle('is-open',r.dataset.key===key));}
function fillDetail(){const i=current.findIndex(p=>p.key===state.paper);const p=i>-1?current[i]:D.papers.find(x=>x.key===state.paper);if(!p)return;
 $('#d-crumb').textContent='Papers · '+(state.piece==='all'?'All pieces':pieceName(state.piece));
 $('#d-pos').textContent=i>-1?`${i+1} / ${current.length}`:'';
 const b=$('#d-body');b.textContent='';const h=el('h2','',p.title||p.id);h.id='d-title';b.append(h);
 const f=el('dl','d-facts');[['Key',p.key],['Year',p.year||'—'],['Pieces',p.pieces.map(pieceName).join(', ')],['Read',readName(readId(p.read_as))],[p.doi?'DOI':'Link',p.id]].forEach(([k,v])=>{const dd=el('dd','',v);if(k==='Key'||k==='DOI'||k==='Year')dd.classList.add('num');f.append(el('dt','',k),dd);});b.append(f);
 const s1=el('div','d-sec');s1.append(el('h3','','Used for'));p.pieces.forEach(id=>{const pc=D.pieces.find(x=>x.id===id);const r=el('div','d-ref');r.append(el('div','',`${pc.name} · ${pc.role}`));const ss=searchesFor(id);if(ss.length){const a=el('a','link',plural(ss.length,'deep search','deep searches')+' for this piece →');a.href='#tab=searches&sp='+encodeURIComponent(id);const m=el('p','muted');m.append(a);r.append(m);}s1.append(r);});b.append(s1);
 const s2=el('div','d-sec');s2.append(el('h3','','Limits'));const lim=el('div','d-limits');lim.append(el('p','','This paper informed a design decision for a fictional set. A listing here does not mean the paper supports a real device or a real measurement.'));s2.append(lim);b.append(s2);
 const url=safeURL(p.link);if(url){const s3=el('div','d-sec');s3.append(el('h3','','Original publication'));const a=el('a','link',url);a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.style.fontFamily='var(--font-data)';a.style.overflowWrap='anywhere';s3.append(a);b.append(s3);}
 $('#d-prev').disabled=i<=0;$('#d-next').disabled=i<0||i>=current.length-1;$('#d-status').textContent='';}
function step(d){const i=current.findIndex(p=>p.key===state.paper);const n=current[i+d];if(!n)return;if(i+d>=state.limit){state.limit=i+d+1;renderPapers();}openPaper(n.key,lastFocus);}
$('#d-prev').addEventListener('click',()=>step(-1));$('#d-next').addEventListener('click',()=>step(1));
$('#d-close').addEventListener('click',()=>$('#detail').close());
$('#detail').addEventListener('close',()=>{state.paper='';writeRoute();$$('#grid .row').forEach(r=>r.classList.remove('is-open'));
 const k=lastFocus&&lastFocus.dataset&&lastFocus.dataset.key;const r=k&&document.querySelector(`#grid .row[data-key="${CSS.escape(k)}"]`);(r||lastFocus||$('#main')).focus();});
$('#detail').addEventListener('click',e=>{if(e.target===$('#detail'))$('#detail').close();});
$('#d-copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);$('#d-status').textContent='Link copied.';}catch{$('#d-status').textContent='Copy the address from the browser bar.';}});

/* searches */
function renderSearches(){const bar=$('#s-pieces');bar.textContent='';
 const groups=[['all','All'],...D.pieces.map(p=>[p.id,p.name]),['proposal','First proposal']];
 groups.forEach(([id,label])=>{const b=el('button','',label);b.type='button';b.setAttribute('aria-pressed',String(state.sp===id));b.addEventListener('click',()=>change({sp:id}));bar.append(b);});
 const q=norm(state.sq);if($('#sq').value!==state.sq)$('#sq').value=state.sq;
 let list=D.searches.filter(s=>state.sp==='all'||(state.sp==='proposal'?s.piece.startsWith('first proposal'):s.piece===state.sp));
 if(q)list=list.filter(s=>norm(s.topic).includes(q));
 $('#s-counts').textContent=`${plural(D.searches.length,'deep search','deep searches')}: ${D.searches.filter(s=>!s.piece.startsWith('first proposal')).length} by piece and ${D.searches.filter(s=>s.piece.startsWith('first proposal')).length} from the first proposal.`;
 $('#s-result').textContent=`Showing ${list.length} of ${plural(D.searches.length,'search','searches')}.`;
 const g=$('#s-grid');g.textContent='';
 if(!list.length){const tr=el('tr'),td=el('td','empty',`No search matches “${state.sq}”.`);td.colSpan=3;tr.append(td);g.append(tr);}
 list.forEach(s=>{const tr=el('tr');const t=el('td','c-title');t.append(el('span','tt',s.topic));
  const pn=s.piece.startsWith('first proposal')?(s.piece.includes('reopened')?'First proposal, reopened for the case':'First proposal'):pieceName(s.piece);
  tr.append(t,el('td','c-sec',pn),el('td','c-n',new Date(s.completed+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})));g.append(tr);});}
let sqt;$('#sq').addEventListener('input',e=>{clearTimeout(sqt);sqt=setTimeout(()=>change({sq:e.target.value.trim()}),180);});

/* glossary */
function renderGlossary(){const q=norm(state.gq);const dl=$('#glossary');dl.textContent='';
 const list=GLOSSARY.filter(([t,d])=>!q||norm(t+' '+d).includes(q));
 $('#glossary-count').textContent=`Showing ${list.length} of ${plural(GLOSSARY.length,'term','terms')}.`;
 if(!list.length){dl.append(el('p','empty',`No term matches “${state.gq}”.`));}
 list.forEach(([t,d])=>{const w=el('div');w.append(el('dt','',t),el('dd','',d));dl.append(w);});}
$('#gq').addEventListener('input',e=>{state.gq=e.target.value.trim();renderGlossary();});

function render(){showTab();renderHome();renderPapers();renderSearches();renderGlossary();
 if(state.paper){if(D.papers.some(p=>p.key===state.paper))openPaper(state.paper);else state.paper='';}
 else if($('#detail').open)$('#detail').close();}

fetch('data/dtoset.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(j=>{D=j;readRoute();render();
 window.addEventListener('hashchange',()=>{readRoute();render();});})
 .catch(()=>{const m=$('#main');m.textContent='';const p=el('p','empty');p.append(document.createTextNode('The archive data could not be loaded. You can '));const a=el('a','link','browse the bibliography files on GitHub');a.href='https://github.com/theinvisibleline/dtoset-1/tree/main/bibliography';p.append(a,document.createTextNode('.'));m.append(p);});
})();
