/* Módulo II Nivel independiente. Las guías escaneadas se conservan como referencia. */
/* Acceso directo a las guías ya existentes, sin duplicar respuestas ni identificadores. */
const II_SHARED=[
 {name:'Enfermería',page:'auditPage',services:['Enfermería','Esterilización','Hemodinamia','Limpieza','Lavadero'],interview:'interview',pages:['auditPage','interviewPage','rrhhPage','devPage','planPage','summaryPage','normPage']},
 {name:'Laboratorio',page:'labPage',services:['Laboratorio'],interview:'labInterview',pages:['labPage','labDataPage','labRiskPage','labInterviewPage','labDevPage','labPlanPage','labSummaryPage','labNormPage','labReportPage']},
 {name:'Imágenes',page:'imgPage',services:['Imágenes'],interview:'imagesInterview',pages:['imgPage','imgDevPage','imgInterviewPage','imgPlanPage','imgSummaryPage','imgNormPage']}
];
let iiSharedContext=null;
function iiOpenShared(n){const x=II_SHARED[n];if(!x)return;iiSharedContext=n;if(n===0&&typeof currentService!=='undefined')currentService='Enfermería';showPage(x.page,document.getElementById('iiNav'))}
function iiSharedNavigation(id,btn){
 let current=II_SHARED[iiSharedContext];if(!current||!current.pages.includes(id)){const n=II_SHARED.findIndex(x=>x.pages.includes(id));if(n<0){iiSharedContext=null;return;}iiSharedContext=n;current=II_SHARED[n];}
 const page=document.getElementById(id);if(!page)return;
 let b=page.querySelector('.ii-shared-return');if(!b){b=document.createElement('div');b.className='card no-print ii-shared-return';page.prepend(b);}
 b.innerHTML='<div class="toolbar"><button class="secondary" onclick="showPage(\'iiPage\',document.getElementById(\'iiNav\'))">← Volver a II Nivel</button><b>II NIVEL · '+esc(current.name)+'</b><button class="secondary" onclick="legalOpen(II_SHARED['+iiSharedContext+'].name,\''+id+'\')">Normativa del área</button></div>';
 document.querySelectorAll('.navbtn').forEach(x=>x.classList.remove('active'));document.getElementById('iiNav')?.classList.add('active');
}
function iiDirectSharedExit(){iiSharedContext=null;document.querySelectorAll('.ii-shared-return').forEach(x=>x.remove())}
function iiSharedRecords(){
 if(typeof integralAreaItems!=='function'||typeof answerFor!=='function')return [];
 return II_SHARED.map(g=>{
  const items=g.services.flatMap(s=>integralAreaItems(s)),seen=new Set(),unique=items.filter(x=>!seen.has(x.code)&&seen.add(x.code));
  const evaluated=unique.filter(x=>['SI','NO','NA'].includes(answerFor(x.code).response)),dev=evaluated.filter(x=>answerFor(x.code).response==='NO').map(x=>{const a=answerFor(x.code),t=finalTechnicalFor(x);return {code:x.code,label:x.item,areaName:g.name,subarea:x.service,score:Number(x.score)||0,type:x.riskType||x.domain||'Riesgo a validar',impact:t.why??x.impact??'',finding:t.deviation??a.obs??'',obs:a.obs||'',recommendation:t.rec??'',deadline:[t.plazo,t.resp].filter(Boolean).join(' — '),shared:true}});
  return {...g,items:unique,evaluated,dev,auditor:state[g.interview]?.auditors||'',intro:state[g.interview]?.summary||''};
 });
}
let iiArea=0,iiPage=1,iiView='guia',iiFilter='';
const II_STATUS=['','SI','NO','PARCIAL','NA','NO EVALUADO'];
const II_DOMAINS=['Funcionalidad y trazabilidad','Recursos humanos','Estructura y equipamiento','Materiales y bioseguridad','Administración y documentación'];
function iiState(){const s=state.iiNivel||={};s.answers||={};s.areas||={};s.pages||={};s.added||=[];s.report||={};return s}
function iiAreaState(i=iiArea){return iiState().areas[i]||={}}
function iiPageKey(a=iiArea,p=iiPage){return a+':'+p}
function iiPageState(a=iiArea,p=iiPage){return iiState().pages[iiPageKey(a,p)]||={}}
function iiItems(a=iiArea,p=null){const g=II_LEVEL_GUIDES[a];return [...g.pages.flatMap(x=>x.items),...iiState().added.filter(x=>x.area===a)].filter(x=>p===null||x.page===p)}
function iiAll(){return II_LEVEL_GUIDES.flatMap((_,a)=>iiItems(a).map(x=>({...x,area:a})))}
function iiAnswer(id){return iiState().answers[id]||={}}
function iiItem(x){const a=iiAnswer(x.id);return {...x,code:a.code??x.code,label:a.label??x.label,section:a.section??x.section,domain:a.domain??iiDomain(x)}}
function iiDomain(x){const s=(x.section+' '+x.label).toLowerCase();if(/bioseguridad|residuos|higiene|esteril|infecci|contamin|limpieza/.test(s))return II_DOMAINS[3];if(/recursos humanos|dotaci|m[aá]tricula|personal|profesional|guardia|jefatura/.test(s))return II_DOMAINS[1];if(/estructura|equipamiento|planta|instalaci|habitaci|ventilaci|cama|edilici|matafuego|mantenimiento/.test(s))return II_DOMAINS[2];if(/administraci|habilitaci|seguro|contrato|inscripci|legajo/.test(s))return II_DOMAINS[4];return II_DOMAINS[0]}
function iiProposal(x,a){const text=(a.obs||x.label),z=(x.label+' '+text).toLowerCase();const domain=x.domain||iiDomain(x);let score=3;
 if(/reanimaci|desfibril|carro de paro|ox[ií]geno|ventilador|respirador|transfus|compatibilidad|hemocomponent|cadena de fr[ií]o|emergencia|esterilidad|aislamiento|incendio|medicamentos venc|identificaci[oó]n del paciente/.test(z))score=5;
 else if(/habilitaci|dotaci|guardia|matr[ií]cula|infecci|bioseguridad|medicamento|mantenimiento|acceso vascular|temperatura|historia cl[ií]nica/.test(z))score=4;
 else if(/cartel|señalizaci|administrativ|archivo|listado|iluminaci|revestimiento/.test(z))score=2;
 if(a.response==='PARCIAL'&&score!==5)score=Math.max(1,score-1);
 const group=domain===II_DOMAINS[3]?4:domain===II_DOMAINS[2]?3:domain===II_DOMAINS[1]||domain===II_DOMAINS[4]?2:0;
 const tech=typeof diTechnicalSuggestion==='function'?diTechnicalSuggestion(a.obs,x.label,group):{type:domain,impact:'Puede afectar las condiciones del proceso relevado.'};
 return {score,type:tech.type,impact:tech.impact,recommendation:'Verificar las causas, corregir el desvío y documentar la evidencia de cumplimiento del requisito: '+x.label};
}
function iiRisk(x){x=iiItem(x);const a=iiAnswer(x.id),p=iiProposal(x,a);return {...p,score:a.score??p.score,type:a.type??p.type,impact:a.impact??p.impact,recommendation:a.recommendation??p.recommendation,deadline: a.deadline??'',finding:a.finding??a.obs??''}}
function iiIsDeviation(a){return ['NO','PARCIAL'].includes(a.response)}
function iiStats(items){const records=items.map(x=>({x,a:iiAnswer(x.id)})),evaluated=records.filter(x=>['SI','NO','PARCIAL','NA'].includes(x.a.response)),applicable=evaluated.filter(x=>x.a.response!=='NA'),yes=applicable.filter(x=>x.a.response==='SI').length,dev=applicable.filter(x=>iiIsDeviation(x.a)),high=dev.filter(x=>iiRisk(x.x).score>=4).length;return {total:items.length,evaluated:evaluated.length,dev:dev.length,high,compliance:applicable.length?100*yes/applicable.length:null,iirs:applicable.length?dev.reduce((s,x)=>s+Number(iiRisk(x.x).score),0)/applicable.length:null}}
function iiSet(id,k,v,refresh=false){const a=iiAnswer(id);a[k]=v;save();if(refresh)renderIINivel();else iiKpis()}
function iiSetArea(k,v){iiAreaState()[k]=v;save()}
function iiSetPage(k,v){iiPageState()[k]=v;save()}
function iiSetView(v){if(v==='informe'&&typeof iuOpen==='function'){iuOpen('II Nivel','iiPage');return}iiView=v;renderIINivel()}
function iiSetAreaView(a){iiArea=a;iiPage=1;iiView='guia';iiFilter='';renderIINivel()}
function iiSetPageView(p){iiPage=p;iiFilter='';renderIINivel()}
// Navegación al pie: usa el mismo estado y renderizado que el selector superior.
function iiPageStep(delta){
 const pages=II_LEVEL_GUIDES[iiArea].pages;
 const index=pages.findIndex(x=>x.number===iiPage);
 const target=pages[index+delta];
 if(index<0||!target)return;
 iiSetPageView(target.number);
 const heading=document.getElementById('iiGuidePageHeading');
 if(heading){heading.focus({preventScroll:true});heading.scrollIntoView({block:'start'});}
}
function iiPageFooter(g,p){
 const i=g.pages.findIndex(x=>x.number===p.number),n=g.pages.length;
 return '<nav class="card no-print ii-page-footer" aria-label="Navegación de páginas de la guía"><button type="button" class="secondary" onclick="iiPageStep(-1)" '+(i<=0?'disabled':'')+'>← Anterior</button><strong aria-live="polite">Página '+(i+1)+' / '+n+'</strong><button type="button" onclick="iiPageStep(1)" '+(i>=n-1?'disabled':'')+'>Siguiente →</button></nav>';
}

function iiRestore(id){const a=iiAnswer(id);for(const k of ['score','type','impact','recommendation','finding','deadline'])delete a[k];save();renderIINivel()}
function iiAddItem(){const id='II-MAN-'+Date.now()+'-'+Math.random().toString(36).slice(2,6);iiState().added.push({id,area:iiArea,page:iiPage,code:'',label:'Requisito adicional: completar desde la guía original',section:'Complementario'});save();renderIINivel()}
function iiKpis(){const e=document.getElementById('iiKpis');if(!e)return;const s=iiStats(iiItems());e.innerHTML=[['Requisitos',s.total],['Evaluados',s.evaluated],['Desvíos',s.dev],['Altos / críticos',s.high],['Cumplimiento',s.compliance==null?'—':s.compliance.toFixed(1)+' %'],['IIRS',s.iirs==null?'—':s.iirs.toFixed(2)]].map(([k,v])=>'<div class="kpi"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>').join('')}
function iiOptions(arr,v){return arr.map(x=>'<option value="'+esc(x)+'" '+(String(x)===String(v)?'selected':'')+'>'+esc(x===''?'Sin consignar':x)+'</option>').join('')}
function iiField(label,value,handler,large=false){return '<label class="ii-field">'+esc(label)+(large?'<textarea rows="3" onchange="'+handler+'">'+esc(value||'')+'</textarea>':'<input value="'+esc(value||'')+'" onchange="'+handler+'">')+'</label>'}
function iiIdentity(){const a=iiAreaState(),g=II_LEVEL_GUIDES[iiArea];return '<div class="di-auditor"><h3>Auditor responsable — '+esc(g.name)+'</h3><div class="di-auditor-grid">'+iiField('Nombre y apellido',a.auditor,"iiSetArea('auditor',this.value)")+iiField('Especialidad / profesión',a.specialty,"iiSetArea('specialty',this.value)")+'</div>'+iiField('Responsable del servicio / cargo / matrícula',a.responsable,"iiSetArea('responsable',this.value)")+iiField('Descripción, entrevista y observaciones generales del área',a.intro,"iiSetArea('intro',this.value)",true)+'</div>'}
function iiCard(raw){const x=iiItem(raw),a=iiAnswer(x.id),r=iiRisk(x),id=x.id,dev=iiIsDeviation(a),edit=(k,refresh=false)=>"iiSet('"+id+"','"+k+"',this.value,"+refresh+")";
 return '<article class="card audit-card '+(dev?'no':a.response==='SI'?'si':'')+'"><div class="itemtitle">'+esc(x.code||id)+' · '+esc(x.label)+'</div><div class="meta">'+esc(x.section)+' · '+esc(x.domain)+' · Página '+x.page+(dev?' · <span class="badge b'+r.score+'">Riesgo '+r.score+'/5</span>':'')+'</div><div class="responses">'+II_STATUS.slice(1).map(v=>'<button class="resp '+(a.response===v?'sel':'')+'" onclick="iiSet(\''+id+'\',\'response\',\''+v+'\',true)">'+esc(v==='NA'?'NO APLICA':v)+'</button>').join('')+'</div>'+iiField('Observaciones y evidencia',a.obs,edit('obs'),true)+'<div class="photo-tools no-print"><label class="secondary photo-button">📷 Foto<input class="hide" type="file" accept="image/*" capture="environment" onchange="addEvidencePhotos(\''+id+'\',this.files)"></label><label class="secondary photo-button">Elegir fotos<input class="hide" type="file" accept="image/*" multiple onchange="addEvidencePhotos(\''+id+'\',this.files)"></label><button class="secondary" onclick="openEvidenceGallery(\''+id+'\')">Ver fotos <span id="photo-count-'+id+'">0</span></button></div><div id="photo-preview-'+id+'" class="photo-preview"></div><details><summary>Editar texto de la guía / dominio</summary>'+iiField('Código en la fuente (verificar OCR)',x.code,edit('code',true))+iiField('Requisito',x.label,edit('label',true),true)+iiField('Sección',x.section,edit('section',true))+'<label>Dominio<select onchange="'+edit('domain',true)+'">'+iiOptions(II_DOMAINS,x.domain)+'</select></label></details>'+(dev?'<details open><summary>Desvío y evaluación técnica editable</summary><label>Criticidad propuesta / editable (0–5)<select onchange="iiSet(\''+id+'\',\'score\',Number(this.value),true)">'+iiOptions([0,1,2,3,4,5],r.score)+'</select></label>'+iiField('Hallazgo para informe',r.finding,edit('finding'),true)+iiField('Riesgo sistémico / tipo',r.type,edit('type'))+iiField('Impacto potencial',r.impact,edit('impact'),true)+iiField('Justificación técnica',a.why??('El requisito permite verificar las condiciones del proceso: '+x.label+'. La falta de cumplimiento limita su control y trazabilidad.'),edit('why'),true)+iiField('Recomendación',r.recommendation,edit('recommendation'),true)+iiField('Plazo / responsable / evidencia esperada',r.deadline,edit('deadline'),true)+'<button class="secondary" onclick="iiRestore(\''+id+'\')">Restaurar propuestas técnicas</button></details>':'')+'</article>';
}
function iiSourceHTML(g,p){return '<details class="ii-source"><summary>Ver página original de la guía PAMI · '+esc(g.ref)+' · pág. '+p.number+'</summary><img alt="Página '+p.number+' de '+esc(g.name)+'" loading="lazy" data-ii-source="'+g.number+'-'+p.number+'"></details>'}
function iiBindSources(){document.querySelectorAll('[data-ii-source]').forEach(img=>{const d=img.closest('details');d.addEventListener('toggle',()=>{if(d.open&&!img.src)img.src=II_LEVEL_SOURCES[img.dataset.iiSource]||''});if(d.open&&!img.src)img.src=II_LEVEL_SOURCES[img.dataset.iiSource]||''})}
function iiPageFields(g,p){
 const a=iiPageState(),fields=[];
 if(g.number==='1'&&p.number===1)fields.push(['domicilio','Domicilio'],['telefono','Teléfono'],['legajo','Legajo'],['sare','N° SARE'],['email','Correo electrónico'],['fecha','Fecha y hora'],['camas','Dotación de camas: sector, camas, personas internadas y afiliados INSSJP']);
 if(g.number==='2'&&[1,4,8,13,17].includes(p.number))fields.push(['jefe','Jefatura / coordinación — nombre, especialidad, matrícula'],['plantel','Plantel médico: planta y guardia'],['camas','Camas y distribución'],['guardias','Guardias: modalidad y cobertura'],['hc','Historias clínicas: papel / electrónica']);
 if(g.number==='4'&&p.number===1)fields.push(['medico','Responsable médico — nombre, especialidad, matrícula'],['bioquimico','Bioquímico/a — nombre, especialidad, matrícula'],['plantel','Técnicos, administrativos y limpieza'],['clasificacion','Clasificación del servicio y modalidad'],['transfusiones','Promedio de transfusiones / mes'],['donantes','Donantes / mes']);
 return '<div class="card"><h3>Datos y observaciones de esta página</h3><p class="small">Estado de cotejo: '+(a.verified?'Verificada por el auditor':'Pendiente de cotejar con el original')+'</p>'+fields.map(([k,l])=>iiField(l,a[k],"iiSetPage('"+k+"',this.value)",['camas','plantel','clasificacion'].includes(k))).join('')+iiField('Datos adicionales, tablas o información descriptiva de la guía original',a.narrative,"iiSetPage('narrative',this.value)",true)+'<label class="checkline"><input type="checkbox" '+(a.verified?'checked':'')+' onchange="iiSetPage(\'verified\',this.checked)"> Verifiqué esta página contra el original</label></div>';
}
function iiListDevs(){return iiAll().filter(x=>iiIsDeviation(iiAnswer(x.id))).map(x=>({...iiItem(x),...iiRisk(x),areaName:II_LEVEL_GUIDES[x.area].name,obs:iiAnswer(x.id).obs||'',response:iiAnswer(x.id).response}))}
function iiModel(){
 const model=[],H=(text,level=1)=>model.push({kind:'h',text,level}),P=text=>model.push({kind:'p',text}),T=(headers,rows)=>model.push({kind:'table',headers,rows}),m=state.meta||{},all=iiAll(),ownDev=iiListDevs(),shared=iiSharedRecords(),dev=[...ownDev,...shared.flatMap(x=>x.dev)],st=iiStats(all);
 model.push({kind:'cover',text:'INFORME INTEGRAL II NIVEL N° '+reportId(),provider:m.prestador||'PRESTADOR'});
 H('1. DATOS DEL PRESTADOR');P('Institución: '+(m.prestador||'Pendiente'));P('CUIT: '+(m.cuit||'Pendiente'));P('Domicilio: '+(m.address||'Pendiente'));P('Fecha: '+(m.date||'Pendiente'));
 H('2. RESUMEN EJECUTIVO');P('Guías de II Nivel: '+(st.evaluated+shared.reduce((n,x)=>n+x.evaluated.length,0))+' verificaciones registradas, '+dev.length+' desvíos y '+dev.filter(x=>x.score>=4).length+' de riesgo alto/crítico. No se consideran conformes los ítems sin evaluar. Los requisitos transcritos de los PDF requieren cotejo con la fuente antes de validar el informe.');if(iiState().report.summary)P(iiState().report.summary);
 H('3. ANÁLISIS SISTÉMICO');T(['Hallazgo','Riesgo sistémico / Tipo','Impacto','Criticidad'],dev.map(x=>[(x.finding||'Observación pendiente: '+x.label)+' — '+x.areaName+(!x.shared&&!iiPageState(x.area,x.page).verified?' (transcripción pendiente de cotejo)':''),x.type,x.impact,reportCriticidad(x.score)]));
 H('4. PLAN DE MEJORA');T(['Área / requisito','Recomendación','Plazo / responsable'],dev.map(x=>[x.areaName+' — '+(x.code||x.id),x.recommendation,x.deadline]));
 H('5. CONCLUSIONES');P(iiState().report.conclusion||'Pendiente de validación por los auditores.');
 H('6. ANEXO TÉCNICO POR ÁREA');
 II_LEVEL_GUIDES.forEach((g,i)=>{const a=iiAreaState(i),items=iiItems(i),s=iiStats(items);H(g.name.toUpperCase(),2);P('Auditor: '+(a.auditor||'Pendiente')+(a.specialty?' — '+a.specialty:''));if(a.responsable)P('Responsable del servicio: '+a.responsable);if(a.intro)P(a.intro);P('Evaluados: '+s.evaluated+' de '+s.total+'. Desvíos: '+s.dev+'.');g.pages.forEach(p=>{const ps=iiPageState(i,p.number);if(Object.keys(ps).some(k=>k!=='verified'&&ps[k])){H('Página '+p.number+' — datos del relevamiento',3);Object.entries(ps).filter(([k,v])=>k!=='verified'&&v).forEach(([k,v])=>P(k+': '+v))}});const ds=dev.filter(x=>x.area===i);ds.forEach((x,j)=>{P((j+1)+'. '+(x.code||x.id)+' · '+(x.finding||'Observación pendiente: '+x.label)+' (criticidad '+reportCriticidad(x.score)+'; página '+x.page+').'+(!iiPageState(i,x.page).verified?' Transcripción de fuente pendiente de verificar.':''))});if(!ds.length)P('Sin desvíos registrados; no implica evaluación completa.');});
 shared.forEach(g=>{H(g.name.toUpperCase(),2);P('Auditor: '+(g.auditor||'Pendiente'));if(g.intro)P(g.intro);P('Evaluados: '+g.evaluated.length+' de '+g.items.length+'. Desvíos: '+g.dev.length+'.');g.dev.forEach((x,j)=>{P((j+1)+'. '+x.subarea+' · '+x.code+' · '+(x.finding||'Observación pendiente: '+x.label)+(x.obs?' — Evidencia: '+x.obs:'')+' (criticidad '+reportCriticidad(x.score)+').')});if(!g.dev.length)P('Sin desvíos registrados; no implica evaluación completa.');});
 H('7. AUDITOR POR ÁREA');T(['Auditor','Área'],[...II_LEVEL_GUIDES.map((g,i)=>{const a=iiAreaState(i);return [(a.auditor||'Pendiente')+(a.specialty?' — '+a.specialty:''),g.name]}),...shared.map(g=>[g.auditor||'Pendiente',g.name])]);
 return model;
}
function iiReportModel(){const s=iiState();return reportQualitativeModel(s.report.mode==='manual'&&Array.isArray(s.report.manual)?s.report.manual:iiModel())}
function iiMode(mode){const s=iiState().report;if(mode==='manual'&&!Array.isArray(s.manual))s.manual=JSON.parse(JSON.stringify(iiModel()));s.mode=mode;save();renderIINivel()}
function iiManualEdit(i,k,v){iiState().report.manual[i][k]=v;save();iiRenderPreview()}
function iiManualCell(i,r,c,v){const b=iiState().report.manual[i];if(r<0)b.headers[c]=v;else b.rows[r][c]=v;save();iiRenderPreview()}
function iiManualRow(i){iiState().report.manual[i].rows.push(iiState().report.manual[i].headers.map(()=>''));save();renderIINivel()}
function iiManualDelete(i,r){if(!confirm('¿Quitar fila del borrador manual?'))return;iiState().report.manual[i].rows.splice(r,1);save();renderIINivel()}
function iiManualReset(){if(confirm('¿Regenerar borrador manual desde los datos actuales?')){iiState().report.manual=JSON.parse(JSON.stringify(iiModel()));save();renderIINivel()}}
function iiManualEditor(){return iiReportModel().map((b,i)=>b.kind==='table'?'<details><summary>Editar cuadro '+i+'</summary><div class="dial-scroll"><table class="di-edit-table"><thead><tr>'+b.headers.map((h,c)=>'<th>'+iiField('Encabezado',h,"iiManualCell("+i+",-1,"+c+",this.value)")+'</th>').join('')+'<th></th></tr></thead><tbody>'+b.rows.map((r,j)=>'<tr>'+r.map((v,c)=>'<td>'+iiField('Contenido',v,"iiManualCell("+i+","+j+","+c+",this.value)",true)+'</td>').join('')+'<td><button class="secondary" onclick="iiManualDelete('+i+','+j+')">Quitar</button></td></tr>').join('')+'</tbody></table></div><button class="secondary" onclick="iiManualRow('+i+')">Agregar fila</button></details>':iiField(b.kind==='h'?'Título':b.kind==='cover'?'Portada':'Texto',b.text,"iiManualEdit("+i+",'text',this.value)",b.kind==='p')+(b.kind==='cover'?iiField('Prestador',b.provider,"iiManualEdit("+i+",'provider',this.value)"):'')).join('')}
function iiRenderPreview(){const e=document.getElementById('iiReportPreview');if(e)e.innerHTML=diRenderModel(iiReportModel())}
function iiReportHTML(){const s=iiState().report,manual=s.mode==='manual';return '<div class="card no-print"><h3>Informe integral · II Nivel</h3><p>Incluye las siete guías incorporadas y las verificaciones de Enfermería, Laboratorio e Imágenes, reutilizando las respuestas existentes.</p><div class="toolbar"><button class="secondary" onclick="iiMode(\'auto\')">Automático</button><button class="secondary" onclick="iiMode(\'manual\')">Manual / editable</button><button class="secondary" onclick="iiWord()">Descargar Word</button><button class="secondary" onclick="iiPrint()">Imprimir / PDF</button></div><p>Modo actual: '+(manual?'Manual (borrador independiente)':'Automático')+'</p>'+(manual?'<button class="secondary" onclick="iiManualReset()">Regenerar desde guías</button><details><summary>Editar todo el informe</summary>'+iiManualEditor()+'</details>':iiField('Resumen ejecutivo complementario',s.summary,"iiState().report.summary=this.value;save();iiRenderPreview()",true)+iiField('Conclusiones',s.conclusion,"iiState().report.conclusion=this.value;save();iiRenderPreview()",true))+'</div><div class="card report" id="iiReportPreview"></div>'}
function iiWord(){const url=URL.createObjectURL(diWordBlob(iiReportModel())),a=document.createElement('a');a.href=url;a.download='Informe_Integral_II_Nivel_'+reportId().replace(/[^a-z0-9-]/gi,'_')+'.docx';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function iiPrint(){iiRenderPreview();document.body.classList.add('printing-ii');window.addEventListener('afterprint',()=>document.body.classList.remove('printing-ii'),{once:true});window.print()}
function iiDevHTML(){const dev=iiListDevs().filter(x=>x.area===iiArea);return '<div class="card"><h3>Desvíos y plan de mejora — '+esc(II_LEVEL_GUIDES[iiArea].name)+'</h3><p>La propuesta de riesgo es orientativa, no una calificación oficial de la guía. Revise y modifique sus datos en el requisito.</p>'+dev.map(x=>'<div class="di-finding"><b>'+esc(x.code||x.id)+' · '+esc(x.finding||x.label)+'</b><p>'+esc(x.type)+' · '+esc(x.impact)+'</p><p>Criticidad '+x.score+'/5. '+esc(x.recommendation)+'</p><p>'+esc(x.deadline)+'</p><button class="secondary" onclick="iiPage='+x.page+';iiView=\'guia\';renderIINivel()">Ir al requisito</button></div>').join('')+(dev.length?'':'<p>Sin desvíos registrados.</p>')+'</div>'}
function renderIINivel(){
 const host=document.getElementById('iiContent');if(!host)return;
 const g=II_LEVEL_GUIDES[iiArea],p=g.pages.find(x=>x.number===iiPage)||g.pages[0];
 document.getElementById('iiAreas').innerHTML=II_LEVEL_GUIDES.map((v,i)=>'<button class="secondary" aria-pressed="'+(iiArea===i)+'" onclick="iiSetAreaView('+i+')">'+esc(v.name)+'</button>').join('')+II_SHARED.map((v,i)=>'<button class="secondary" onclick="iiOpenShared('+i+')">'+esc(v.name)+'</button>').join('');
 iiKpis();
 if(iiView==='informe'){host.innerHTML=iiReportHTML();iiRenderPreview();return;}
 if(iiView==='desvios'){host.innerHTML=iiDevHTML();return;}
 const items=iiItems(iiArea,p.number).filter(x=>!iiFilter||(iiItem(x).label+' '+iiItem(x).code+' '+iiItem(x).section).toLowerCase().includes(iiFilter.toLowerCase()));
 host.innerHTML=iiIdentity()+'<div class="card"><h3 id="iiGuidePageHeading" tabindex="-1">'+esc(g.name)+' · Guía II Nivel</h3><p>'+esc(g.ref)+' · '+g.pages.length+' páginas. Transcripción inicial de imágenes: verificar cada requisito y código contra la fuente original.</p><div class="toolbar"><label>Página de la guía <select onchange="iiSetPageView(Number(this.value))">'+g.pages.map(x=>'<option value="'+x.number+'" '+(p.number===x.number?'selected':'')+'>Página '+x.number+' / '+g.pages.length+'</option>').join('')+'</select></label><label>Filtrar esta página<input value="'+esc(iiFilter)+'" placeholder="Buscar requisito" onchange="iiFilter=this.value;renderIINivel()"></label><button class="secondary" onclick="iiAddItem()">Agregar requisito omitido</button></div>'+iiSourceHTML(g,p)+'</div>'+iiPageFields(g,p)+items.map(iiCard).join('')+(items.length?'':'<div class="notice">Página descriptiva o sin requisitos detectados. Consulte la fuente y registre sus datos o agregue requisitos manualmente.</div>')+iiPageFooter(g,p);
 iiBindSources();if(typeof refreshVisiblePhotoCounts==='function')refreshVisiblePhotoCounts();
}
function iiGeneralSections(start){
 const names=[],parts=[];const all=iiListDevs();let n=start;
 II_LEVEL_GUIDES.forEach((g,i)=>{const area=iiAreaState(i),items=iiItems(i),s=iiStats(items);if(!s.evaluated&&!area.intro&&!area.responsable)return;names.push(g.name+' (II Nivel)');const dev=all.filter(x=>x.area===i);parts.push('<section class="report-section"><h1>'+n+++'. '+esc(g.name.toUpperCase())+' — II NIVEL</h1><p>Auditor: '+esc(area.auditor||'Pendiente')+' '+esc(area.specialty||'')+'</p>'+(area.intro?'<p>'+esc(area.intro)+'</p>':'')+'<p>Evaluados: '+s.evaluated+' de '+s.total+'. Desvíos: '+s.dev+'.</p>'+dev.map((x,j)=>'<p><b>'+(j+1)+'. '+esc(x.code||x.id)+'</b> '+esc(x.finding||'Observación pendiente: '+x.label)+' · '+esc(x.type)+' · '+esc(x.impact)+' · Riesgo '+reportCriticidad(x.score)+'.</p>').join('')+'</section>')});return {names,html:parts.join('')};
}
