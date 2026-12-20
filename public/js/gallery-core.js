// Shared gallery logic: used by the public gallery (app.js) and the analytics page, so both always agree.
// Gallery = profiles the admin marked "selected", ordered by rank (1 first), then newest. Top 100 only.
// If no profile is selected yet, the newest 100 are shown so the gallery is never empty.
(function(){
 const PER=24,TOP=100,newest=(a,b)=>(b.added||0)-(a.added||0);
 function groups(I,P){const g=new Map();
  I.forEach(m=>{const cs=(m.cats||[]).length?[...new Set(m.cats)]:[null];
   cs.forEach(c=>{const key=c===null?'\0'+m.id:c;if(!g.has(key))g.set(key,{key,person:c,imgs:[]});g.get(key).imgs.push(m)})});
  const l=[...g.values()];l.forEach(x=>x.imgs.sort(newest));
  Object.values(P).forEach(p=>{if(p.name&&!g.has(p.name))l.push({key:p.name,person:p.name,imgs:[],added:p.added||0})});
  const st=x=>x.imgs.length?x.imgs[0].added||0:x.added||0;
  l.forEach(x=>x.stamp=st(x));
  return l.sort((a,b)=>b.stamp-a.stamp)}
 function gallery(I,P){const all=groups(I,P),rk=x=>{const r=+((P[x.person]||{}).rank);return r>0?r:Infinity},
  sel=all.filter(g=>g.person&&(P[g.person]||{}).selected===true).sort((a,b)=>rk(a)-rk(b)||b.stamp-a.stamp);
  return{list:(sel.length?sel:all).slice(0,TOP),selectedCount:sel.length,fallback:!sel.length}}
 window.GalleryCore={PER,TOP,groups,gallery};
})();
