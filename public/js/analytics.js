// Analytics (admin only): images per gallery page / profile / blog page, profile selection, and delete-by-file-name.
import{norm}from'./monitor-dedupe.js';
const $=s=>document.querySelector(s),cfg=window.FIREBASE_CONFIG,GC=window.GalleryCore;
const el=(t,p={},...c)=>{const e=Object.assign(document.createElement(t),p);e.append(...c);return e};
if(!cfg||!cfg.projectId){$('#login').hidden=false;$('#lf').hidden=true;$('#lerr').textContent='Add your Firebase keys in firebase-config.js first.';throw new Error('no config')}
const V='https://www.gstatic.com/firebasejs/10.12.2/';
const [{initializeApp},A,F]=await Promise.all([import(V+'firebase-app.js'),import(V+'firebase-auth.js'),import(V+'firebase-firestore.js')]);
const app=initializeApp(cfg),auth=A.getAuth(app),db=F.getFirestore(app);
const msg=(t,bad)=>{$('#msg').textContent=t;$('#msg').className=bad?'bad':'ok'};
const pid=n=>encodeURIComponent(n).replace(/%/g,'_').slice(0,150);
const slug=s=>s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'');
let I=[],P={},POSTS=[],unsubs=[];

A.onAuthStateChanged(auth,u=>{$('#login').hidden=!!u;$('#panel').hidden=!u;$('#who').textContent=u?u.email:'';unsubs.forEach(f=>f());unsubs=[];I=[];P={};POSTS=[];
 if(!u)return;
 const err=e=>msg('Could not read data: '+e.message,1);
 unsubs=[F.onSnapshot(F.collection(db,'images'),s=>{I=s.docs.map(d=>d.data());drawAll()},err),
  F.onSnapshot(F.collection(db,'people'),s=>{P={};s.docs.forEach(d=>{const v=d.data();if(v.name)P[v.name]=v});if(!$('#ptab').contains(document.activeElement))drawAll()},err),
  F.onSnapshot(F.collection(db,'posts'),s=>{POSTS=s.docs.map(d=>d.data()).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.added||0)-(a.added||0));drawBlog()},()=>{})]});
$('#lf').onsubmit=async e=>{e.preventDefault();$('#lerr').textContent='';try{await A.signInWithEmailAndPassword(auth,$('#em').value.trim(),$('#pw').value)}catch(x){$('#lerr').textContent='Wrong email or password.'}};
$('#out').onclick=()=>A.signOut(auth);

/* ---------- tables ---------- */
const table=(head,rows,cls)=>el('table',{className:'at'},el('thead',{},el('tr',{},...head.map(h=>el('th',{textContent:h})))),el('tbody',{},...rows));
const td=(c,n)=>el('td',n?{className:'n'}:{},...[].concat(c));
const bar=(v,max)=>el('span',{className:'b',style:'width:'+Math.max(2,Math.round(v/(max||1)*160))+'px'});
let gpages=[],thinN=-1,thinRows=[];
function drawAll(){
 const g=GC.gallery(I,P),list=g.list,pages=Math.max(1,Math.ceil(list.length/GC.PER));
 gpages=[];for(let p=1;p<=pages;p++){const cards=list.slice((p-1)*GC.PER,p*GC.PER);gpages.push({page:p,profiles:cards.length,images:cards.reduce((n,x)=>n+x.imgs.length,0),names:cards.map(x=>x.person||'(no profile)')})}
 const people=Object.keys(P).length,total=gpages.reduce((n,x)=>n+x.images,0);
 $('#stats').replaceChildren(...[[I.length,'Images in database'],[new Set(I.flatMap(m=>m.cats||[])).size,'Profiles with images'],[g.selectedCount,'Selected profiles'],[list.length,'Profiles in gallery (max '+GC.TOP+')'],[Math.max(0,GC.groups(I,P).filter(x=>x.person).length-list.length),'Profiles found only by search'],[pages,'Gallery pages ('+GC.PER+' per page)'],[total,'Images on gallery pages']].map(([n,l])=>el('div',{className:'stat'},el('b',{textContent:n}),el('span',{textContent:l}))));
 $('#gnote').textContent=g.fallback?'No profile is selected yet, so the gallery shows the newest '+GC.TOP+' profiles. Tick “In gallery” below to choose your own.':'The gallery shows your '+g.selectedCount+' selected profile(s)'+(g.selectedCount>GC.TOP?', top '+GC.TOP+' by rank':'')+'. Each gallery card opens a profile page with all of that profile’s images.';
 const mx=Math.max(1,...gpages.map(x=>x.images));
 $('#gtab').replaceChildren(table(['Page','Profiles','Images','',''],gpages.map(x=>el('tr',{},td(el('a',{href:'gallery.html#'+(x.page===1?'all':'page-'+x.page),target:'_blank',rel:'noopener',textContent:'Page '+x.page})),td(String(x.profiles),1),td(String(x.images),1),td(bar(x.images,mx)),td(el('small',{textContent:x.names.slice(0,3).join(', ')+(x.names.length>3?'…':'')}))))));
 drawThin(list);drawPeople(list);drawBlog()}
function drawThin(list){const inG=new Set(list.map(x=>x.person)),all=GC.groups(I,P).filter(x=>x.person&&x.imgs.length<=2).sort((a,b)=>a.imgs.length-b.imgs.length||a.person.localeCompare(b.person)),
 c=n=>all.filter(x=>n<0||x.imgs.length===n).length;
 document.querySelectorAll('#tn button').forEach(b=>{const n=+b.dataset.n;b.textContent=(n<0?'All (≤2)':n===1?'1 image':n+' images')+' ('+c(n)+')';b.setAttribute('aria-pressed',String(n===thinN));b.onclick=()=>{thinN=n;drawThin(GC.gallery(I,P).list)}});
 thinRows=all.filter(x=>thinN<0||x.imgs.length===thinN);
 const thinG=gpages.filter(x=>x.images<=2);
 $('#tnote').textContent=thinG.length?'Gallery page(s) with 2 or fewer images: '+thinG.map(x=>x.page+' ('+x.images+')').join(', ')+'.':'';
 $('#thin').replaceChildren(thinRows.length?table(['Profile','Images','In gallery','Open','Add images'],thinRows.map(x=>el('tr',{},td(x.person),td(String(x.imgs.length),1),td(inG.has(x.person)?'Yes':'No'),td(el('a',{href:'gallery.html#c-'+encodeURIComponent(x.person),target:'_blank',rel:'noopener',textContent:'Profile page'})),td(el('a',{href:'admin.html#p-'+encodeURIComponent(x.person),target:'_blank',rel:'noopener',textContent:'Admin'}))))):el('p',{textContent:'No profile page in this group.'}))}
$('#tcsv').onclick=()=>csv('thin-pages',['profile','images'],thinRows.map(x=>[x.person,x.imgs.length]));
$('#gcsv').onclick=()=>csv('gallery-pages',['page','profiles','images'],gpages.map(x=>[x.page,x.profiles,x.images]));
function drawPeople(list){const q=$('#pq').value.trim().toLowerCase(),pos=new Map(list.map((x,i)=>[x.person,i])),
 all=GC.groups(I,P).filter(x=>x.person).sort((a,b)=>b.imgs.length-a.imgs.length||a.person.localeCompare(b.person)).filter(x=>x.person.toLowerCase().includes(q)),mx=Math.max(1,...all.map(x=>x.imgs.length));
 $('#ptab').replaceChildren(table(['Profile','Images','','In gallery','Rank','Gallery page'],all.map(x=>{const p=P[x.person]||{},note=el('small'),
  cb=el('input',{type:'checkbox',checked:p.selected===true,ariaLabel:'In gallery: '+x.person,onchange:()=>save(x.person,{selected:cb.checked},note)}),
  rk=el('input',{type:'number',min:1,max:9999,value:p.rank||'',ariaLabel:'Rank: '+x.person,onchange:()=>save(x.person,{rank:rk.value?Math.max(1,Math.min(9999,Math.round(+rk.value))):F.deleteField()},note)});
  return el('tr',{},td(el('a',{href:'gallery.html#c-'+encodeURIComponent(x.person),target:'_blank',rel:'noopener',textContent:x.person})),td(String(x.imgs.length),1),td(bar(x.imgs.length,mx)),td(cb),td([rk,note]),td(pos.has(x.person)?'Page '+(Math.floor(pos.get(x.person)/GC.PER)+1):'—'))}))) }
$('#pq').oninput=()=>drawPeople(GC.gallery(I,P).list);
async function save(name,v,note){try{await F.setDoc(F.doc(db,'people',pid(name)),{name,...v},{merge:true});note.textContent=' saved'}catch(e){note.textContent=' '+e.message}}
const BPER=10,imgsIn=html=>{const t=document.createElement('template');t.innerHTML=html||'';return t.content.querySelectorAll('img').length};
function drawBlog(){const pages=Math.max(1,Math.ceil(POSTS.length/BPER)),rows=[];
 for(let p=1;p<=pages;p++){const s=POSTS.slice((p-1)*BPER,p*BPER);rows.push(el('tr',{},td(el('a',{href:'index.html#'+(p===1?'':'page-'+p),target:'_blank',rel:'noopener',textContent:'Page '+p})),td(String(s.length),1),td(String(s.reduce((n,x)=>n+imgsIn(x.body),0)),1)))}
 $('#btab').replaceChildren(POSTS.length?table(['Page','Posts','Images inside posts'],rows):el('p',{textContent:'No blog posts.'}))}
const cell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
function csv(name,head,rows){const a=el('a',{href:URL.createObjectURL(new Blob(['\uFEFF'+[head,...rows].map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})),download:name+'-'+new Date().toLocaleDateString('en-CA')+'.csv'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}

/* ---------- delete by file name ---------- */
const urlFile=u=>{try{return decodeURIComponent(new URL(u).pathname.split('/').pop()||'')}catch(e){return''}};
const siteFile=m=>(slug(m.title||'')||m.id)+'.'+(m.ext||'jpg');
const noExt=s=>s.toLowerCase().replace(/\.[a-z0-9]{2,5}$/,'');
function find(){const q=$('#dq').value.trim().toLowerCase(),part=$('#dc').checked;if(!q)return[];
 if(/^https?:\/\//.test(q)){const k=norm(q);return I.filter(m=>norm(m.url)===k)}
 return I.filter(m=>{const names=[siteFile(m),urlFile(m.url)].map(s=>s.toLowerCase());
  return part?names.some(n=>n.includes(q))||(m.url||'').toLowerCase().includes(q):names.some(n=>n===q||noExt(n)===noExt(q))})}
let hits=[],armed=0;
function drawHits(){hits=find();armed=0;const b=$('#dbtn');$('#dnote').textContent='';
 $('#dres').replaceChildren(...(hits.length?hits.slice(0,30).map(m=>el('div',{className:'arow'},el('img',{src:m.thumb||m.url,alt:'',referrerPolicy:'no-referrer'}),el('div',{},el('b',{textContent:siteFile(m)}),el('small',{textContent:urlFile(m.url)+' · '+(m.cats||[]).join(', ')}),el('small',{className:'tgt',textContent:m.url})))):[el('p',{},el('small',{textContent:$('#dq').value.trim()?'No image with this file name.':''}))]));
 if(hits.length>30)$('#dres').append(el('small',{textContent:'Showing 30 of '+hits.length+'.'}));
 b.hidden=!hits.length;b.disabled=false;b.textContent='Delete '+hits.length+' image'+(hits.length>1?'s':'')+' from the whole site'}
$('#dq').oninput=$('#dc').onchange=drawHits;
$('#dbtn').onclick=async()=>{const b=$('#dbtn');if(!hits.length)return;
 if(!armed){armed=1;b.textContent='Click again to confirm: delete '+hits.length+' image(s) everywhere';setTimeout(()=>{if(armed===1){armed=0;b.textContent='Delete '+hits.length+' image'+(hits.length>1?'s':'')+' from the whole site'}},4000);return}
 if(hits.length>20&&!confirm('This will delete '+hits.length+' images. Continue?')){armed=0;drawHits();return}
 armed=2;b.disabled=true;const note=$('#dnote');
 try{const r=await purge(hits,note);hits=[];$('#dq').value='';drawHits();$('#dnote').textContent=r;msg(r)}catch(e){note.textContent='Stopped: '+e.message+' (search again to see what is left)';msg('Delete stopped: '+e.message,1);b.disabled=false}};

const stripHtml=(html,urls)=>{const d=new DOMParser().parseFromString('<div id="r">'+(html||'')+'</div>','text/html'),r=d.getElementById('r');let n=0;
 r.querySelectorAll('img').forEach(i=>{if(!urls.has(norm(i.getAttribute('src')||'')))return;n++;const f=i.closest('figure');(f&&f.querySelectorAll('img').length===1?f:i).remove()});
 return{html:r.innerHTML,n}};
async function purge(list,note){
 const ids=new Set(list.map(m=>m.id)),urls=new Set(list.map(m=>norm(m.url))),raw=new Set(list.map(m=>m.url)),ops=[],say=t=>note.textContent=t;
 say('Checking profiles, posts and reports…');
 const [ppl,posts,probs]=await Promise.all([F.getDocs(F.collection(db,'people')),F.getDocs(F.collection(db,'posts')),F.getDocs(F.collection(db,'problems')).catch(()=>({docs:[]}))]);
 const backup={date:new Date().toISOString(),images:list,people:[],posts:[],problems:[]},left=I.filter(m=>!ids.has(m.id));
 list.forEach(m=>ops.push(b=>b.delete(F.doc(db,'images',m.id))));
 ppl.docs.forEach(d=>{const p=d.data(),ch={};
  if(p.cover&&ids.has(p.cover)){const alt=left.filter(m=>(m.cats||[]).includes(p.name)).sort((a,b)=>(b.added||0)-(a.added||0))[0];ch.cover=alt?alt.id:F.deleteField()}
  if(p.article){const r=stripHtml(p.article,urls);if(r.n)ch.article=r.html}
  if(Object.keys(ch).length){backup.people.push({id:d.id,cover:p.cover||null,article:p.article||null});ops.push(b=>b.update(d.ref,ch))}});
 posts.docs.forEach(d=>{const p=d.data(),r=stripHtml(p.body,urls);if(r.n){backup.posts.push({id:d.id,body:p.body});ops.push(b=>b.update(d.ref,{body:r.html}))}});
 probs.docs.forEach(d=>{const t=d.data().target||'';if(raw.has(t)||urls.has(norm(t))){backup.problems.push({id:d.id,...d.data()});ops.push(b=>b.delete(d.ref))}});
 const a=el('a',{href:URL.createObjectURL(new Blob([JSON.stringify(backup,null,1)],{type:'application/json'})),download:'deleted-images-backup-'+Date.now()+'.json'});document.body.append(a);a.click();a.remove();
 for(let i=0;i<ops.length;i+=400){const b=F.writeBatch(db);ops.slice(i,i+400).forEach(f=>f(b));await b.commit();say('Deleting… '+Math.min(i+400,ops.length)+' of '+ops.length)}
 return 'Done. '+list.length+' image(s) deleted from the whole site'+(backup.people.length?'; '+backup.people.length+' profile(s) updated':'')+(backup.posts.length?'; '+backup.posts.length+' blog post(s) cleaned':'')+(backup.problems.length?'; '+backup.problems.length+' problem report(s) removed':'')+'. Backup file downloaded.'}
