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
function renderDialisis(){
 const el=document.getElementById('dialisisContent');if(!el)return;
 const guide=DIALISIS_GUIAS[dialisisArea],overrides=dialisisValues(),values=dialisisCalculate(guide,overrides);
 document.getElementById('dialisisAreas').innerHTML=DIALISIS_GUIAS.map((g,i)=>'<button class="'+(i===dialisisArea?'':'secondary')+'" onclick="dialisisArea='+i+';renderDialisis()">'+esc(g.name)+'</button>').join('');
 const notes=['Matriz con fórmulas originales.','Columnas de riesgo originales, sin fórmulas automáticas.','Matriz con fórmulas originales. Los totales sin fórmula mantienen carga manual.','Matriz con fórmulas originales; los valores fijos se conservan.','Guía de verificación original, sin matriz de riesgo.','Matriz con impactos originales; las columnas sin fórmula se completan manualmente.'];
 el.innerHTML='<h2>'+esc(guide.name)+'</h2><p>'+notes[dialisisArea]+'</p><div class="dial-scroll"><table class="dial-table"><tbody>'+guide.rows.map(row=>'<tr>'+row.map(c=>{
 const v=values[c.a],color=dialisisColor(guide,values,c.a)||c.bg||'',style=(color?'background:'+color+';':'')+(c.fg?'color:'+c.fg+';':'')+(c.b?'font-weight:bold;':'');
 let content=c.e?'<input aria-label="'+esc(guide.name+' '+c.a)+'" data-dial-cell="'+c.a+'" value="'+esc(v)+'">':'<span '+(c.f?'data-dial-result="'+c.a+'" title="'+esc(c.v)+'"':'')+'>'+esc(v)+'</span>';
 return '<td data-dial-td="'+c.a+'" rowspan="'+c.span[0]+'" colspan="'+c.span[1]+'" style="'+style+'">'+content+'</td>';
 }).join('')+'</tr>').join('')+'</tbody></table></div>';
 el.querySelectorAll('[data-dial-cell]').forEach(input=>input.addEventListener('change',()=>{
 const raw=input.value.trim();overrides[input.dataset.dialCell]=raw!==''&&Number.isFinite(Number(raw))?Number(raw):raw;save();
 const updated=dialisisCalculate(guide,overrides);
 el.querySelectorAll('[data-dial-result]').forEach(n=>n.textContent=updated[n.dataset.dialResult]);
 el.querySelectorAll('[data-dial-td]').forEach(td=>{const color=dialisisColor(guide,updated,td.dataset.dialTd);if(color)td.style.background=color;});
 }));
}
