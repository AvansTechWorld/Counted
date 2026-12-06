const K='counted.v1',$=s=>document.querySelector(s);
const {num,fmt,esc,cc,parse,parseCSV,csvQty}=CountedCore;
/* Keys written by releases before the rename are read once so nobody loses a
   count they already did. They are never written to again. */
const LEGACY=['countit.v3','countit.v2','countit.v1'];
let db=(()=>{let d=null;try{d=JSON.parse(localStorage.getItem(K))}catch(e){}
 if(!d)for(const k of LEGACY)try{const o=JSON.parse(localStorage.getItem(k));
  if(o&&Array.isArray(o.items)){d={items:o.items,folders:o.folders||[],cur:o.cur||null,sort:o.sort};break}}catch(e){}
 if(!d)d={items:[]};
 return d})();
let q='',flt='all',srt='recent',snap=null;
const save=()=>{try{localStorage.setItem(K,JSON.stringify(db))}catch(e){}};
const uid=()=>Math.random().toString(36).slice(2,9),vib=()=>navigator.vibrate&&navigator.vibrate(12);
const item=id=>db.items.find(i=>i.id===id);
const COL=['#FF5A1F','#2E6BFF','#0E9F6E','#A24FD1','#0EA5A5','#E0568A'];
function migrate(){db.folders=db.folders||[];db.cur=db.cur||null;
 db.items.forEach(i=>{i.qty=num(i.qty??i.exp);i.note=i.note||'';i.ok=!!i.ok;i.t=i.t||Date.now()});
 if(db.items.some(i=>!i.fid)){let f=db.folders[0];if(!f){f={id:uid(),name:'My inventory',col:0};db.folders.push(f)}db.items.forEach(i=>{if(!i.fid)i.fid=f.id})}srt=db.sort||'recent'}
migrate();
save(); /* persist the migrated shape straight away so it is written once */
const cur=()=>db.folders.find(x=>x.id===db.cur)||null,L0=()=>db.items.filter(i=>i.fid===db.cur);
function toast(m,fn){document.querySelectorAll('.toast').forEach(x=>x.remove());const t=document.createElement('div');t.className='toast';t.textContent=m;
 if(fn){const b=document.createElement('button');b.textContent='Undo';b.onclick=()=>{fn();t.remove()};t.append(b)}document.body.append(t);setTimeout(()=>t.remove(),4500)}
function sheet(h){const w=$('#sw');w.innerHTML=`<div class="sheet">${h}</div>`;w.classList.add('on');
 if(!sheetPushed){sheetPushed=true;depth++;try{history.pushState({v:'sheet'},'')}catch(e){}}
 const i=w.querySelector('input,textarea');i&&setTimeout(()=>{i.focus();i.select&&i.select()},120)}
/* silent = close without walking the history back (used when the sheet is
   replaced by another screen, e.g. creating a folder from its sheet). */
function closeSheet(silent){const w=$('#sw');if(!w.classList.contains('on'))return;w.classList.remove('on');w.innerHTML='';
 if(silent){sheetPushed=false;return}if(sheetPushed){sheetPushed=false;suppressPop=true;try{history.back()}catch(e){}}}

/* ---------- back button: the phone's back walks the app before leaving it ---------- */
let depth=0,sheetPushed=false,suppressPop=false;
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function enter(el){if(!el||calm()||!el.animate)return;el.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:230,easing:'cubic-bezier(.2,.9,.3,1)'})}
function seedHistory(){try{history.replaceState({v:'home'},'');depth=0;if(db.cur&&cur()){history.pushState({v:'folder',id:db.cur},'');depth=1}}catch(e){}}
function openFolder(id,replace){db.cur=id;q='';const qi=$('#q');if(qi&&qi.value)qi.value='';flt='all';save();sheetPushed=false;
 if(replace){try{history.replaceState({v:'folder',id},'')}catch(e){}}else{depth++;try{history.pushState({v:'folder',id},'')}catch(e){}}
 render();scrollTo(0,0);enter($('#inv'))}
function goHome(replace){db.cur=null;save();sheetPushed=false;
 if(replace){try{history.replaceState({v:'home'},'')}catch(e){}}else{depth++;try{history.pushState({v:'home'},'')}catch(e){}}
 render();scrollTo(0,0);enter($('#home'))}
function navBack(){if(depth>0)try{history.back()}catch(e){goHome(true)}else goHome(true)}
window.addEventListener('popstate',e=>{
 if(suppressPop){suppressPop=false;depth=Math.max(0,depth-1);return}
 depth=Math.max(0,depth-1);
 if($('#sw').classList.contains('on')){sheetPushed=false;closeSheet(true);return}
 const s=e.state||{};
 if(s.v==='folder'&&db.folders.some(f=>f.id===s.id))return openFolder(s.id,true);
 goHome(true)});
const mark=()=>snap=JSON.stringify({i:db.items,f:db.folders,c:db.cur}),restore=()=>{if(snap){const s=JSON.parse(snap);db.items=s.i;db.folders=s.f;db.cur=s.c;snap=null;save();render()}};

function addStock(name,qty){const ex=L0().find(i=>i.name.toLowerCase()===name.toLowerCase());
 if(ex){ex.qty+=qty;ex.t=Date.now();return[ex,false]}const it={id:uid(),fid:db.cur,name,qty,note:'',ok:false,t:Date.now()};db.items.push(it);return[it,true]}
function quickAdd(){const el=$('#qa'),v=el.value.trim();if(!v)return;const{name,qty}=parse(v);mark();const[it,isNew]=addStock(name,qty);save();el.value='';vib();render(it.id);
 toast(isNew?`Added ${name}: ${fmt(qty)}`:`${it.name} +${fmt(qty)} → ${fmt(it.qty)}`,restore)}

/* ---------- render ---------- */
function rInv(bumpId){
 const A=L0();
 const n=A.length,units=A.reduce((a,i)=>a+i.qty,0),done=A.filter(i=>i.ok).length;
 $('#st').innerHTML=`<div class="stats"><div><b>${n}</b><span class="mut">Items</span></div><div><b>${fmt(units)}</b><span class="mut">Total units</span></div></div>${n?`<div class="bar"><i style="width:${done/n*100}%"></i></div><div class="mut" style="margin-top:6px">${done} of ${n} checked</div>`:''}`;
 const F=[['all','All '+n],['todo','To check '+(n-done)],['done','Checked '+done],['zero','Out of stock '+A.filter(i=>!i.qty).length]];
 $('#ch').innerHTML=F.map(([k,l])=>`<button class="chip ${flt===k?'on':''}" data-f="${k}">${l}</button>`).join('')+`<button class="chip" data-act="sort">Sort: ${srt==='recent'?'Recent':'A–Z'}</button>`;
 let L=A.filter(i=>(!q||(i.name+i.note).toLowerCase().includes(q.toLowerCase()))&&(flt==='all'||(flt==='todo'&&!i.ok)||(flt==='done'&&i.ok)||(flt==='zero'&&!i.qty)));
 L.sort(srt==='az'?(a,b)=>a.name.localeCompare(b.name):(a,b)=>b.t-a.t);
 $('#list').innerHTML=L.map(i=>`<div class="it ${i.ok?'ok':''}" data-id="${i.id}"><button class="ck" data-ck="${i.id}" aria-label="Mark checked">✓</button>
 <div class="ib" data-edit="${i.id}"><div class="in">${esc(i.name)}</div>${i.note?`<div class="mut t">${esc(i.note)}</div>`:''}</div>
 <button class="mn" data-d="${i.id}" aria-label="Minus one">−</button><button class="nm ${i.qty?'':'z'} ${i.id===bumpId?'bump':''}" data-k="${i.id}" aria-label="Set quantity">${fmt(i.qty)}</button><button class="pl" data-i="${i.id}" aria-label="Plus one">+</button></div>`).join('')
 ||`<div class="empty"><b>${n?'Nothing here':'Add your first item'}</b>${n?'Try another filter or search.':'Type a name and quantity in the bar below, like <i>Chairs 12</i>, then tap Add.'}</div>`}
function rHome(){const F=db.folders,u=db.items.reduce((a,i)=>a+i.qty,0);
 $('#home').innerHTML=(F.length?`<div class="card"><div class="stats"><div><b>${F.length}</b><span class="mut">Folders</span></div><div><b>${fmt(u)}</b><span class="mut">Units</span></div></div></div>`:'')+
 `<div class="fg">${F.map(f=>{const A=db.items.filter(i=>i.fid===f.id),d=A.filter(i=>i.ok).length;return `<button class="fc" data-fo="${f.id}" style="--c:${COL[f.col%COL.length]}"><div class="fd"></div><div class="fn">${esc(f.name)}</div><div class="mut">${A.length} item${A.length==1?'':'s'} · ${fmt(A.reduce((a,i)=>a+i.qty,0))} units</div><div class="bar" style="margin-top:10px"><i style="width:${A.length?d/A.length*100:0}%"></i></div></button>`}).join('')}<button class="fc nw" data-act="newf">＋ New folder</button></div>`+
 (F.length?'':`<div class="empty"><b>Make your first folder</b>Use folders to keep different stock apart, like Store room, Kitchen or Office.</div>`)}
function render(b){const f=cur();$('#home').hidden=!!f;$('#inv').hidden=!f;$('#addbar').hidden=!f;$('#back').hidden=!f;$('#lg').style.display=f?'none':'';$('#ttl').innerHTML=f?esc(f.name):'Counted';f?rInv(b):rHome();if(b&&!calm()){const el=$('#list').querySelector('.it[data-id="'+b+'"]');el&&el.scrollIntoView({block:'nearest',behavior:'smooth'})}}
function folderSheet(f){sheet(`<h3>${f?'Rename folder':'New folder'}</h3><p class="mut">A separate inventory, like Store room or Kitchen.</p><input id="fnm" value="${esc(f?f.name:'')}" maxlength="40" placeholder="Folder name">
 ${f?'':`<div class="chips">${['Store room','Kitchen','Office','Workshop'].filter(n=>!db.folders.some(x=>x.name===n)).map(n=>`<button class="chip" data-sug="${n}">${n}</button>`).join('')}</div>`}
 <button class="btn ac w" data-act="fsave" data-id="${f?f.id:''}" style="margin-top:14px">${f?'Save':'Create folder'}</button>`);$('#fnm').onkeydown=e=>{if(e.key==='Enter')fSave(f?f.id:'')}}
function fSave(id){const n=$('#fnm').value.trim();if(!n)return;if(db.folders.some(x=>x.id!==id&&x.name.toLowerCase()===n.toLowerCase()))return toast('That folder already exists');
 if(id){db.folders.find(x=>x.id===id).name=n;save();closeSheet();return render()}
 const nf={id:uid(),name:n,col:db.folders.length};db.folders.push(nf);save();closeSheet(true);openFolder(nf.id,true)}
function change(id,d){const i=item(id);if(!i)return;i.qty=Math.max(0,i.qty+d);i.t=Date.now();save();vib();render(id)}

/* ---------- sheets ---------- */
function keypad(id){const i=item(id);sheet(`<h3>${esc(i.name)}</h3><p class="mut">Set the quantity</p><input id="kv" class="kv" type="number" inputmode="decimal" value="${i.qty}" data-id="${id}">
 <div class="row" style="justify-content:center;margin-top:12px;flex-wrap:wrap">${[1,5,10,50].map(n=>`<button class="chip" data-add="${n}">+${n}</button>`).join('')}</div>
 <div class="row" style="margin-top:16px"><button class="btn" data-act="x">Cancel</button><button class="btn p grow" data-act="kset">Set quantity</button></div>`);
 $('#kv').onkeydown=e=>{if(e.key==='Enter')kset()}}
function kset(){const i=item($('#kv').dataset.id);i.qty=Math.max(0,num($('#kv').value));i.t=Date.now();save();closeSheet();render(i.id)}
function editSheet(id){const i=item(id);sheet(`<h3>Edit item</h3><label>Name</label><input id="en" value="${esc(i.name)}"><label>Quantity</label><input id="eq" type="number" inputmode="decimal" value="${i.qty}"><label>Note (optional)</label><input id="eo" value="${esc(i.note)}" placeholder="e.g. Room 2, damaged"><label>Folder</label><select id="ef">${db.folders.map(f=>`<option value="${f.id}" ${f.id===i.fid?'selected':''}>${esc(f.name)}</option>`).join('')}</select>
 <div class="row" style="margin-top:18px"><button class="btn bad" data-act="del" data-id="${id}">Delete</button><span class="grow"></span><button class="btn p" data-act="esave" data-id="${id}">Save</button></div>`)}
function bulkSheet(){sheet(`<h3>Add many items</h3><p class="mut">One per line, like “Chairs x12”. Existing items get the quantity added.</p><textarea id="bt" rows="7" placeholder="Chairs x12&#10;Tables x4&#10;Whiteboard x2"></textarea><button class="btn ac w" data-act="badd" style="margin-top:14px">Add to stock</button>`)}
function menu(){const f=cur();sheet(`<h3>Menu</h3>${f?`<p class="mut">${esc(f.name)}</p><div class="grid2"><button class="btn" data-act="frn">Rename folder</button><button class="btn" data-act="reset">Reset checks</button><button class="btn" data-act="exp">Export CSV</button><button class="btn" data-act="imp">Import CSV</button><button class="btn" data-act="sample">Sample items</button><button class="btn bad" data-act="fdel">Delete folder</button></div>`:''}
 <div class="grid2"><button class="btn" data-act="bk">Backup all</button><button class="btn" data-act="rs">Restore</button></div><button class="btn bad w" data-act="wipe" style="margin-top:14px">Erase everything</button>`)}

/* ---------- files ---------- */
function download(n,t,ty){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:ty||'text/csv'}));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function pickFile(cb){const f=$('#file');f.value='';f.onchange=()=>{const r=new FileReader();r.onload=()=>cb(r.result);r.readAsText(f.files[0])};f.click()}

/* ---------- hold + / − to run through a long count ---------- */
let hTo=null,hIv=null,hSpent=false;
const hStop=()=>{clearTimeout(hTo);clearInterval(hIv);hTo=hIv=null};
document.addEventListener('pointerdown',e=>{const t=e.target.closest('[data-i],[data-d]');if(!t)return;hStop();hSpent=false;
 const id=t.dataset.i||t.dataset.d,dir=t.dataset.i?1:-1;
 hTo=setTimeout(()=>{hSpent=true;hIv=setInterval(()=>change(id,dir),90)},380)});
['pointerup','pointercancel'].forEach(k=>document.addEventListener(k,hStop,true));

/* ---------- events ---------- */
document.addEventListener('click',e=>{
 if(e.target.id==='sw')return closeSheet();
 const t=e.target.closest('[data-fo],[data-sug],[data-i],[data-d],[data-k],[data-ck],[data-edit],[data-f],[data-act],[data-add]');if(!t)return;const D=t.dataset;
 if(D.fo)return openFolder(D.fo)
 if(D.sug){$('#fnm').value=D.sug;return}
 if(D.i){if(hSpent){hSpent=false;return}return change(D.i,1)}
 if(D.d){if(hSpent){hSpent=false;return}return change(D.d,-1)}
 if(D.k)return keypad(D.k);
 if(D.ck){const i=item(D.ck);i.ok=!i.ok;save();vib();return render()}
 if(D.edit)return editSheet(D.edit);if(D.f){flt=D.f;return render()}
 if(D.add){const k=$('#kv');k.value=num(k.value)+num(D.add);return vib()}
 switch(D.act){
  case'home':return navBack();case'newf':return folderSheet();case'frn':return folderSheet(cur());case'fsave':return fSave(D.id);
  case'fdel':{const f=cur(),n=L0().length;if(!confirm(`Delete "${f.name}"${n?` and its ${n} item${n>1?'s':''}`:''}?`))return;mark();db.items=db.items.filter(x=>x.fid!==f.id);db.folders=db.folders.filter(x=>x!==f);save();closeSheet(true);goHome(true);return toast(`Deleted ${f.name}`,restore)}
  case'qadd':return quickAdd();case'menu':return menu();case'bulk':return bulkSheet();case'x':return closeSheet();case'kset':return kset();
  case'sort':srt=srt==='recent'?'az':'recent';db.sort=srt;save();return render();
  case'esave':{const i=item(D.id),n=$('#en').value.trim();if(!n)return toast('Enter a name');const fid=$('#ef').value;if(db.items.some(x=>x!==i&&x.fid===fid&&x.name.toLowerCase()===n.toLowerCase()))return toast('That item already exists in that folder');
   i.fid=fid;i.name=n;i.qty=Math.max(0,num($('#eq').value));i.note=$('#eo').value.trim();i.t=Date.now();save();closeSheet();return render(i.id)}
  case'del':{mark();const n=item(D.id).name;db.items=db.items.filter(x=>x.id!==D.id);save();closeSheet();render();return toast(`Deleted ${n}`,restore)}
  case'badd':{const L=$('#bt').value.split('\n').map(x=>x.trim()).filter(Boolean);if(!L.length)return;mark();L.forEach(l=>{const p=parse(l);addStock(p.name,p.qty)});save();closeSheet();render();return toast(`${L.length} line${L.length>1?'s':''} added`,restore)}
  case'reset':mark();L0().forEach(i=>i.ok=false);save();closeSheet();render();return toast('Checks reset',restore);
  case'exp':return download((cur().name.replace(/\W+/g,'_')||'counted')+'.csv',['name,qty,note',...L0().map(i=>[cc(i.name),i.qty,cc(i.note)].join(','))].join('\n'));
  case'imp':return pickFile(t=>{const r=parseCSV(t),h=r.shift().map(x=>x.trim().toLowerCase());let n=0;mark();r.forEach(x=>{const o={};h.forEach((k,i)=>o[k]=(x[i]||'').trim());if(!o.name)return;const ex=L0().find(i=>i.name.toLowerCase()===o.name.toLowerCase()),qy=num(csvQty(o));
   if(ex){ex.qty=qy;if(o.note)ex.note=o.note}else db.items.push({id:uid(),fid:db.cur,name:o.name,qty:qy,note:o.note||'',ok:false,t:Date.now()});n++});save();closeSheet();render();toast(n+' items imported',restore)});
  case'sample':mark();[['Chairs',40],['Tables',12],['Whiteboards',6],['Projectors',3],['Laptops',25]].forEach(([n,q])=>addStock(n,q));save();closeSheet();render();return toast('Sample items added',restore);
  case'bk':return download('counted-backup.json',JSON.stringify(db),'application/json');
  case'rs':return pickFile(t=>{try{const o=JSON.parse(t);if(!Array.isArray(o.items))throw 0;mark();db={items:o.items,folders:o.folders||[],cur:null,sort:o.sort};migrate();save();closeSheet(true);goHome(true);toast('Backup restored',restore)}catch(e){toast('That file is not a Counted backup')}});
  case'wipe':if(confirm('Erase every item on this device?')){mark();db.items=[];db.folders=[];save();closeSheet(true);goHome(true);toast('Everything erased',restore)}return}});
$('#q').oninput=e=>{q=e.target.value;render()};
$('#qa').onkeydown=e=>{if(e.key==='Enter')quickAdd()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#sw').classList.contains('on'))closeSheet()});
let dp;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e;$('#install').hidden=false});
$('#install').onclick=async()=>{if(!dp)return;dp.prompt();await dp.userChoice;dp=null;$('#install').hidden=true};
window.addEventListener('appinstalled',()=>$('#install').hidden=true);
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
seedHistory();render();
