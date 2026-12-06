/* Counted — pure helpers: no DOM, no storage.
   Kept separate so they can be unit tested in Node. */
const CountedCore = (() => {
'use strict';
function num(v){const n=parseFloat(v);return isNaN(n)?0:n}
const fmt=n=>(Math.round(n*100)/100).toLocaleString();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cc=v=>/[",\n]/.test(v=String(v??''))?'"'+String(v).replace(/"/g,'""')+'"':v;
/* Parse a typed line into {name,qty}. A number is read as a quantity only when
   the text makes that unambiguous: an explicit separator (x × , :) or a bare
   trailing count that reads as one. Names that merely contain a number keep
   their full text, so "9V battery", "5 gallon bucket" and "Shelf 3" survive.
   "Chairs 12", "Chairs x12", "Chairs, 12" and "12x Chairs" give Chairs/12. */
const NQ='(\\d+(?:\\.\\d+)?)';
function parse(t){t=String(t).trim();let m;
 m=t.match(new RegExp('^(.+?)\\s*[x×,:]\\s*'+NQ+'$'));if(m&&m[1].trim())return{name:m[1].trim(),qty:+m[2]};
 m=t.match(new RegExp('^'+NQ+'\\s*[x×,:]\\s*(\\D.*)$'));if(m)return{name:m[2].trim(),qty:+m[1]};
 m=t.match(new RegExp('^(.+?)\\s+'+NQ+'$'));
 if(m){const n=m[1].trim();if(n&&(/\s/.test(n)||m[2].length>1))return{name:n,qty:+m[2]}}
 return{name:t,qty:1}}
function parseCSV(t){const o=[];let r=[],c='',q=false;for(let i=0;i<t.length;i++){const h=t[i];if(q){if(h==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=h}else if(h==='"')q=true;else if(h===','){r.push(c);c=''}else if(h==='\n'||h==='\r'){if(h==='\r'&&t[i+1]==='\n')i++;r.push(c);c='';if(r.some(x=>x!==''))o.push(r);r=[]}else c+=h}r.push(c);if(r.some(x=>x!==''))o.push(r);return o}
/* A quantity column may arrive as "qty" or "quantity"; a blank cell must not
   shadow the other column, so treat empty as missing instead of as 0. */
const csvQty=o=>{for(const k of['qty','quantity'])if(o[k]!=null&&o[k]!=='')return o[k];return 0};
return {num,fmt,esc,cc,parse,parseCSV,csvQty};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = CountedCore;
