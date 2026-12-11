/* Guías originales de diálisis, independientes del motor de riesgo general. */
let dialisisArea = 0;
function dialisisValues(){return (state.dialisis ||= Object.create(null))[dialisisArea] ||= Object.create(null);}
function dialisisCalculate(guide, overrides){
 const cells=Object.fromEntries(guide.rows.flat().map(c=>[c.a,c]));
 const values={}; const numeric=v=>v===''||v==null?0:Number(v);
 function get(a){if(Object.hasOwn(values,a))return values[a]; const c=cells[a];if(!c)return 0;
  if(!c.f)return values[a]=Object.hasOwn(overrides,a)?overrides[a]:c.v;
  let m=c.v.match(/^=([A-Z]+\d+)\*([A-Z]+\d+)$/i);
  if(m)return values[a]=numeric(get(m[1]))*numeric(get(m[2]));
  m=c.v.match(/^=SUM\(([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?\)$/i);
  if(m&&(!m[3]||m[1]===m[3])){let sum=0;for(let r=+m[2];r<=+(m[4]||m[2]);r++){const item=get(m[1]+r);if(typeof item==="number")sum+=item;}return values[a]=sum;}
  return values[a]='Fórmula no compatible';
 }
 for(const a of Object.keys(cells))get(a);return values;
}
function dialisisColor(guide,values,a){
 const parse=s=>{const m=s.match(/^([A-Z]+)(\d+)$/);return m?[...m[1]].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)*100000+Number(m[2]):0};
 const inside=(addr,range)=>{const [x,y=x]=range.split(':'); const t=parse(addr),l=parse(x),h=parse(y);return Math.floor(t/100000)>=Math.floor(l/100000)&&Math.floor(t/100000)<=Math.floor(h/100000)&&t%100000>=l%100000&&t%100000<=h%100000;};
 if(values[a]===''||typeof values[a]!=='number')return '';
 const rule=guide.cf.find(r=>r.ranges.some(s=>inside(a,s)));if(!rule)return '';
 const nums=Object.keys(values).filter(k=>rule.ranges.some(s=>inside(k,s))&&typeof values[k]==='number').map(k=>values[k]).sort((a,b)=>a-b);
 const limits=rule.thresholds.map(([t,v])=>t==='num'?v:t==='min'?nums[0]:t==='max'?nums.at(-1):nums[Math.round((nums.length-1)*v/100)]);
 const val=values[a];let i=val<=limits[1]?0:1;const p=Math.max(0,Math.min(1,(val-limits[i])/(limits[i+1]-limits[i]||1)));
 const rgb=rule.colors.slice(i,i+2).map(s=>[1,3,5].map(n=>parseInt(s.slice(n,n+2),16)));
 return 'rgb('+rgb[0].map((v,j)=>Math.round(v+(rgb[1][j]-v)*p)).join(',')+')';
}
/* Presentación compacta: conserva identificadores y valores; omite separadores vacíos. */
const DIALISIS_LAYOUTS=[
 {widths:[40,12,12,15,11,10],min:810},
 {widths:[25,11,8,8,8,10,12,10,8],min:1080},
 {widths:[25,10,8,12,5,10,12,9,9],min:920},
 {widths:[58,11,12,10,9],min:810},
 {widths:[45,18,13,12,12],min:740},
 {widths:[34,7,7,6,6,10,12,10,8],min:920}
];
function dialisisVisibleRows(guide,overrides){
 const keep=guide.rows.map(row=>row.some(c=>c.e||c.f||String(c.v??'').trim()||Object.hasOwn(overrides,c.a)));
 const result=guide.rows.map(()=>[]);
 const column=a=>{let n=0;for(const x of a.match(/^[A-Z]+/)[0])n=n*26+x.charCodeAt(0)-64;return n};
 guide.rows.forEach((row,i)=>row.forEach(c=>{
   const col=column(c.a),limit=DIALISIS_LAYOUTS[dialisisArea].widths.length;
   if(col>limit)return;
   const retained=[];for(let j=i;j<Math.min(i+c.span[0],keep.length);j++)if(keep[j])retained.push(j);
   if(!retained.length)return;
   result[retained[0]].push({...c,span:[retained.length,Math.min(c.span[1],limit-col+1)]});
 }));
 return result.filter((_,i)=>keep[i]).map(row=>row.sort((a,b)=>column(a.a)-column(b.a)));
}
function renderDialisis(){
 const el=document.getElementById('dialisisContent');if(!el)return;
 const navAreas=typeof DI_AREAS!=='undefined'?DI_AREAS:DIALISIS_GUIAS.map(g=>g.name);
 document.getElementById('dialisisAreas').innerHTML=navAreas.map((name,i)=>'<button aria-pressed="'+(i===dialisisArea)+'" class="'+(i===dialisisArea?'':'secondary')+'" onclick="dialisisArea='+i+';renderDialisis()">'+esc(name)+'</button>').join('');
 if(dialisisArea>=DIALISIS_GUIAS.length&&typeof diManualAreaHTML==='function'){el.innerHTML=diManualAreaHTML(dialisisArea);diUpdateCounter();return;}
 if(dialisisArea===1&&typeof diMedicalHTML==='function'){el.innerHTML=diMedicalHTML();diUpdateCounter();return;}
 const guide=DIALISIS_GUIAS[dialisisArea],overrides=dialisisValues(),values=dialisisCalculate(guide,overrides);
 const notes=['Matriz con fórmulas originales.','Columnas de riesgo originales, sin fórmulas automáticas.','Matriz con fórmulas originales. Los totales sin fórmula mantienen carga manual.','Matriz con fórmulas originales; los valores fijos se conservan.','Guía de verificación original, sin matriz de riesgo.','Matriz con impactos originales; las columnas sin fórmula se completan manualmente.'];
 const layout=DIALISIS_LAYOUTS[dialisisArea],rows=dialisisVisibleRows(guide,overrides),catalog=typeof diCatalog==="function"?diCatalog():[];
 el.innerHTML='<h2>'+esc(guide.name)+'</h2>'+(typeof diAuditorFields==='function'?diAuditorFields(dialisisArea):'')+'<p>'+notes[dialisisArea]+'</p><div class="dial-scroll"><table class="dial-table dial-compact" style="--dial-min:'+layout.min+'px"><colgroup>'+layout.widths.map(w=>'<col style="width:'+w+'%">').join('')+'</colgroup><tbody>'+rows.map(row=>'<tr>'+row.map(c=>{
 const v=values[c.a],color=dialisisColor(guide,values,c.a)||c.bg||'',style=(color?'background:'+color+';':'')+(c.fg?'color:'+c.fg+';':'')+(c.b?'font-weight:bold;':'');
 let content=c.e?'<input aria-label="'+esc(guide.name+' '+c.a)+'" data-dial-cell="'+c.a+'" value="'+esc(v)+'">':'<span '+(c.f?'data-dial-result="'+c.a+'" title="'+esc(c.v)+'"':'')+'>'+esc(v)+'</span>';
 if(typeof diInlineHTML==='function')content+=diInlineHTML(dialisisArea,c,catalog);
 if(dialisisArea===2&&c.a==='A16'&&values.J16)content+='<div class="dial-source-note">'+esc(values.J16)+'</div>';
 const isRisk=/^(Puntaje|Criticidad|Impacto|R|ALTO|MEDIO|BAJO|SI|NO)$/i.test(String(v).trim());
 return '<td class="'+(isRisk?'dial-short':'')+'" data-dial-td="'+c.a+'" rowspan="'+c.span[0]+'" colspan="'+c.span[1]+'" style="'+style+'">'+content+'</td>';
 }).join('')+'</tr>').join('')+'</tbody></table></div>';
 el.querySelectorAll('[data-dial-cell]').forEach(input=>input.addEventListener('change',()=>{
 const raw=input.value.trim();overrides[input.dataset.dialCell]=raw!==''&&Number.isFinite(Number(raw))?Number(raw):raw;save();
 const updated=dialisisCalculate(guide,overrides);if(typeof diUpdateCounter==="function")diUpdateCounter();
 el.querySelectorAll('[data-dial-result]').forEach(n=>n.textContent=updated[n.dataset.dialResult]);
 el.querySelectorAll('[data-dial-td]').forEach(td=>{const color=dialisisColor(guide,updated,td.dataset.dialTd);if(color)td.style.background=color;});
 }));
 if(typeof diUpdateCounter==="function")diUpdateCounter();
}
