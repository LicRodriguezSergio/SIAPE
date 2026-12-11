/* V3.4.42: modelo común de informes automáticos, con los mismos cuadros y exportador de Diálisis. */
const IU_SHARED=['Enfermería','Esterilización','Hemodinamia','Limpieza','Lavadero','Laboratorio','Imágenes'];
let iuScope='Todas',iuReturn='startPage';
const iuOldTechnical=finalTechnicalFor;
const iuOldEditor=technicalEditorBlock;
function iuClean(s){return String(s??'').trim().replace(/^(?:IMG|LAB|SIA|ENF|II)[-\w]*\s*[·:–—]\s*/i,'')}
function iuImageSuggestion(obs,req,group){
 const s=(obs+' '+req).toLowerCase();
 if(/residu|bolsa roja|patogénic/.test(s))return {type:'Sanitario / bioseguridad',impact:'Exposición a material potencialmente contaminado y riesgo de contaminación cruzada durante la segregación y el retiro.',why:'Los recipientes con tapa y bolsas diferenciadas permiten segregar los residuos patogénicos en origen y reducir la exposición de pacientes y trabajadores.'};
 if(/radioprotec|radiaci|dosimetr|plomad|blindaje|radiof[ií]sica/.test(s))return {type:'Seguridad radiológica / exposición',impact:'Posible exposición radiológica no controlada de pacientes, trabajadores o público.',why:'La protección radiológica y sus controles documentados permiten limitar y verificar la exposición asociada a los procedimientos.'};
 if(/contraste|reacci[oó]n|carro de paro|emergencia|reanimaci/.test(s))return {type:'Asistencial / respuesta a emergencias',impact:'Demora o insuficiencia de respuesta ante una complicación clínica durante el estudio.',why:'La preparación del equipo, la disponibilidad de recursos y la identificación oportuna de complicaciones permiten una respuesta segura durante el procedimiento.'};
 if(/calibraci|mantenimiento|control de calidad|equipo|artefacto/.test(s))return {type:'Tecnológico / calidad diagnóstica',impact:'Posible interrupción del servicio, estudios no confiables o necesidad de repetir procedimientos.',why:'El mantenimiento y los controles de calidad permiten acreditar condiciones de funcionamiento y confiabilidad del equipamiento.'};
 const v=diTechnicalSuggestion(obs,req,group);return {...v,why:'La verificación y documentación del requisito permite acreditar condiciones seguras, trazables y reproducibles del proceso de diagnóstico o tratamiento por imágenes.'};
}
finalTechnicalFor=function(item){
 const a=answerFor(item.code),c=a.customTechnical||{},t=iuOldTechnical(item),obs=String(a.obs||'').trim(),req=item.item||'',g=diGroup(item.service,item.domain||'',obs||req);
 let v=item.service==='Imágenes'?iuImageSuggestion(obs,req,g):diTechnicalSuggestion(obs,req,g);
 if(item.service!=='Imágenes'&&/dializ|dial[ií]tico|renal/i.test(v.impact))v={type: item.domain||'Asistencial / proceso evaluado',impact:t.why};
 let fallback=t.deviation;
 if(item.service==='Imágenes'&&/recipientes? con tapa.*bolsa roja/i.test(req))fallback='No se evidencia la disponibilidad de recipientes con tapa y bolsa roja para residuos patogénicos.';
 else if(item.service==='Imágenes')fallback='No se acredita el cumplimiento del siguiente requisito: '+plain(req)+'.';
 if(item.service==='Imágenes'){t.rec=c.rec??('Regularizar el requisito, documentar la medida correctiva y verificar su eficacia en la modalidad auditada: '+plain(req)+'.');t.ev=c.ev??'Registros, documentación respaldatoria y verificación en terreno.';t.resp=c.resp??'Dirección médica / responsable del servicio de Imágenes';t.plazo=c.plazo??'Según criticidad y validación del auditor';}
 return {...t,deviation:iuClean(c.deviation??(obs||fallback)),type:c.type??v.type,impact:c.impact??v.impact,why:c.why??v.why??t.why};
};
technicalEditorBlock=function(item,base,isLab=false){
 const t=finalTechnicalFor(item);
 const field=(label,key)=>'<label class="auditor-final-label">'+label+'</label><textarea class="auditor-final-text" rows="2" oninput="setTechnicalField(\''+esc(item.code)+'\',\''+key+'\',this.value)">'+esc(t[key])+'</textarea>';
 return iuOldEditor(item,base,isLab)+ '<div class="detail iu-technical">'+field('Riesgo sistémico / tipo','type')+field('Impacto potencial','impact')+'</div>';
};
const iuOldRestore=restoreTechnicalSuggestion;
restoreTechnicalSuggestion=function(code){if(String(code).startsWith('IMG-')){const a={...answerFor(code)};delete a.customTechnical;state.answers[code]=a;save();renderImgAudit();return}iuOldRestore(code)};
/* Módulos con guías históricas no comparten necesariamente el editor de Enfermería.
   Se agrega un acceso técnico por cada desvío de Imágenes, incluso en esas versiones. */
const iuOldImgRender=renderImgAudit;
renderImgAudit=function(){
 iuOldImgRender.apply(this,arguments);
 const host=document.getElementById('imgAuditList');if(!host)return;
 const list=imgDeviations();
 const buttons=[...host.querySelectorAll('button[onclick],select[onchange]')];
 list.forEach(i=>{
  const b=buttons.find(e=>(e.getAttribute('onclick')||e.getAttribute('onchange')||'').includes("'"+i.code+"'")||(e.getAttribute('onclick')||'').includes('"'+i.code+'"'));
  const card=b?.closest('.audit-card,article,.card')||host;if(card.querySelector('[data-iu-code="'+i.code+'"]'))return;
  const wrap=document.createElement('div');wrap.dataset.iuCode=i.code;wrap.innerHTML=(card===host?'<h4>'+esc(i.item)+'</h4>':'')+iuTechnicalFields(i);card.appendChild(wrap);
 });
};
function iuTechnicalFields(i){
 const t=finalTechnicalFor(i);
 return '<details open class="detail iu-technical"><summary>Desvío y análisis técnico automático (editable)</summary>'+[['deviation','Hallazgo'],['type','Riesgo sistémico / tipo'],['impact','Impacto potencial'],['why','Justificación técnica']].map(([k,l])=>'<label>'+l+'<textarea data-iu-field="'+k+'" data-iu-item="'+esc(i.code)+'" rows="2" onchange="setTechnicalField(\''+esc(i.code)+'\',\''+k+'\',this.value)">'+esc(t[k])+'</textarea></label>').join('')+'<button class="secondary" onclick="restoreTechnicalSuggestion(\''+esc(i.code)+'\')">Restaurar propuesta</button></details>';
}
const iuOldSetObs=setObs;
setObs=function(code,value){
 iuOldSetObs(code,value);
 const fields=[...document.querySelectorAll('[data-iu-item]')].filter(e=>e.dataset.iuItem===code);
 if(!fields.length)return;
 const area=String(code).startsWith('IMG-')?'Imágenes':String(code).startsWith('LAB-')?'Laboratorio':null;
 const i=area?integralAreaItems(area).find(x=>x.code===code):activeItems().find(x=>x.code===code);
 if(i){const t=finalTechnicalFor(i);fields.forEach(e=>{if(e!==document.activeElement)e.value=t[e.dataset.iuField]??''})}
};
function iuAreaFields(area){return (state.informeUnificado||={})[area]||={}}
function iuSet(area,k,v){iuAreaFields(area)[k]=v;save();iuPreview()}
function iuSharedRecord(area){
 const items=integralAreaItems(area),evaluated=items.filter(i=>['SI','NO','NA','PARCIAL'].includes(answerFor(i.code).response)),dev=evaluated.filter(i=>['NO','PARCIAL'].includes(answerFor(i.code).response)).map(i=>{
  const a=answerFor(i.code),t=finalTechnicalFor(i),score=Number(i.score)||0;return {code:i.code,area,process:[i.subguide,i.modality,i.domain].filter(Boolean).join(' · '),text:t.deviation,type:t.type,impact:t.impact,why:t.why,rec:t.rec,score,grade:score>=4?'ALTO':score===3?'MEDIO':'BAJO',group:diGroup(area,i.domain||'',t.deviation||i.item),item:i};
 });
 const f=iuAreaFields(area),interview=area==='Imágenes'?state.imagesInterview:area==='Laboratorio'?state.labInterview:area==='Enfermería'?state.interview:null;
 const p=area==='Laboratorio'?state.labProfile:null;
 const description=p?[['Dirección técnica',p.directorName],['Matrícula',p.directorLicense],['Especialidad',p.directorSpecialty],['Modalidad',p.ownership],['Ubicación',p.location],['Bioquímicos',p.biochemists],['Técnicos',p.technicians],['Administrativos',p.administrative],['Personal de limpieza',p.cleaningStaff],['Pacientes/día',p.avgPatients],['Guardia',p.guardType],['Cobertura',p.guardBiochemist],['Horario',typeof labScheduleText==='function'?labScheduleText(p.operationSchedule):''],...Object.entries(p.equipment||{}).filter(([k,v])=>v.qty||v.obs).map(([k,v])=>[k,[v.qty,v.obs].filter(Boolean).join(' · ')]),['Otros equipos',p.otherEquipment]].filter(([k,v])=>v).map(([k,v])=>k+': '+v).join('\n'):'';
 return {area,items,description,evaluated:evaluated.length,yes:evaluated.filter(i=>answerFor(i.code).response==='SI').length,na:evaluated.filter(i=>answerFor(i.code).response==='NA').length,dev,f,interview,auditor:f.auditor||interview?.auditors||state.meta.auditor||''};
}
function iuRecords(){
 const out=IU_SHARED.map(iuSharedRecord);
 if(typeof II_LEVEL_GUIDES!=='undefined')II_LEVEL_GUIDES.forEach((g,i)=>{
  const a=iiAreaState(i),items=iiItems(i),s=iiStats(items),f=iuAreaFields(g.name+' (II Nivel)');
  const dev=items.filter(x=>iiIsDeviation(iiAnswer(x.id))).map(x=>{const r=iiRisk(x),ans=iiAnswer(x.id),text=iuClean(r.finding||ans.obs||('No se acredita el cumplimiento del requisito: '+iiItem(x).label)),score=Number(r.score)||0;return {code:x.id,area:g.name+' (II Nivel)',process:x.section,text,type:r.type,impact:r.impact,why:ans.why??('El requisito permite verificar las condiciones del proceso: '+iiItem(x).label+'. La falta de cumplimiento limita su control y trazabilidad.'),rec:r.recommendation,score,grade:score>=4?'ALTO':score===3?'MEDIO':'BAJO',group:diGroup(g.name,x.section||'',text),ii:x}});
  const narratives=g.pages.flatMap(p=>Object.entries(iiPageState(i,p.number)).filter(([k,v])=>k!=='verified'&&v).map(([k,v])=>'Página '+p.number+' · '+k+': '+v));
  out.push({area:g.name+' (II Nivel)',evaluated:s.evaluated,yes:items.filter(x=>iiAnswer(x.id).response==='SI').length,na:items.filter(x=>iiAnswer(x.id).response==='NA').length,dev,f,auditor:f.auditor||a.auditor||'',specialty:a.specialty,description:[a.responsable&&'Responsable: '+a.responsable,a.intro,...narratives].filter(Boolean).join('\n')});
 });
 if(state.dialisisInforme||state.dialisis){
  const cat=diCatalog(),findings=diFindings(),f0=diState().fields;
  DI_AREAS.forEach((name,i)=>{const area='Diálisis · '+name,f=iuAreaFields(area),items=cat.filter(x=>x.a===i),ev=items.filter(x=>x.status&&x.status!=='No evaluado');const dev=findings.filter(x=>x.a===i).map(x=>({area,process:x.section,text:iuClean(x.text),type:x.type,impact:x.impact,why:x.rec.why??('El requisito contribuye a garantizar el control y la seguridad del proceso dialítico: '+x.label),grade:x.severity||'Sin calificar',group:x.group,di:x}));out.push({area,evaluated:ev.length,yes:ev.filter(x=>x.status==='Cumple').length,na:ev.filter(x=>x.status==='No aplica').length,dev,f,auditor:f.auditor||diAuditorLabel(i),description:[i===1?diMedicalIntro().join('\n'):'',f0['area_'+i]].filter(Boolean).join('\n')});});
 }
 return out;
}
function iuRelevant(r){return r.evaluated||r.dev.length||r.description||Object.values(r.f).some(v=>String(v??'').trim())||r.interview?.includeInReport&&r.interview?.summary}
function iuSelected(){return iuRecords().filter(r=>iuScope==='Todas'?iuRelevant(r):iuScope==='Diálisis'?r.area.startsWith('Diálisis · '):iuScope==='II Nivel'?iuRelevant(r)&&!r.area.startsWith('Diálisis · '):r.area===iuScope)}
function iuModel(){
 const records=iuSelected(),all=records.flatMap(x=>x.dev),meta=state.meta||{},out=[],H=(text,level=1)=>out.push({kind:'h',text,level}),P=text=>out.push({kind:'p',text:String(text??'')}),T=(headers,rows)=>out.push({kind:'table',headers,rows});
 out.push({kind:'cover',text:'INFORME INTEGRAL N° '+reportId()+(iuScope==='Todas'?'':' · '+iuScope.toUpperCase()),provider:meta.prestador||'PRESTADOR'});
 H('1. DATOS DEL PRESTADOR Y DEL ECOSISTEMA LOCAL');H('1.1 Datos del prestador',2);T(['Dato','Información'],[['Institución',meta.prestador],['CUIT',meta.cuit],['Domicilio',meta.address],['Jurisdicción',meta.province],['Fecha',meta.date],['Nivel',meta.level],['Tipo',meta.type]].map(([k,v])=>[k,v||'Pendiente']));
 const common=iuAreaFields(iuScope);if(common.ecosistema)P(common.ecosistema);if(records.some(r=>r.area.startsWith('Diálisis · '))){const f=diState().fields;H('Datos prestacionales de Diálisis',2);[['Legajo',f.legajo],['Teléfono',f.telefono],['UGL',f.ugl],['Capacidad',f.capacidad],['Cápita',f.capita],['Descripción',f.descripcion],['Antecedentes',f.antecedentes],['Último seguimiento',f.seguimiento]].forEach(([k,v])=>{if(v)P(k+': '+v)});if(f.turnos)T(['Días','Horario','Afiliados PAMI','Otros pacientes'],diParseRows(f.turnos,4));}H('2. RESUMEN EJECUTIVO');P('Se registran '+records.reduce((n,r)=>n+r.evaluated,0)+' verificaciones y '+all.length+' desvíos, de los cuales '+all.filter(x=>x.grade==='ALTO').length+' tienen calificación alta. La ausencia de desvíos no implica auditoría concluida.');if(common.resumen)P(common.resumen);
 H('3. OBJETO DE LA AUDITORÍA');P(common.objeto||'Evaluar los procesos asistenciales, administrativos y operativos relevados mediante las guías institucionales aplicadas.');
 H('4. ALCANCE');P(records.map(r=>r.area).join(', ')||'Pendiente de carga');H('4.1 Limitaciones al alcance',2);P(common.limitaciones||'Pendiente de consignar');
 H('5. ANÁLISIS SISTÉMICO');DI_GROUPS.forEach((g,i)=>{H(g,2);const grouped=records.filter(r=>r.dev.some(x=>x.group===i));if(!grouped.length)T(['Observación (Hallazgo)','Riesgo Sistémico / Tipo','Impacto','Calificación'],[]);grouped.forEach(r=>{if(['Todas','Diálisis','II Nivel'].includes(iuScope))H(r.area,3);T(['Observación (Hallazgo)','Riesgo Sistémico / Tipo','Impacto','Calificación'],r.dev.filter(x=>x.group===i).map(x=>[x.text,x.type,x.impact,x.grade+(x.score!=null?' · '+x.score+'/5':'')]));});});
 H('6. CONCLUSIONES');records.forEach(r=>{H(r.area,2);P(r.f.conclusion||(IU_SHARED.includes(r.area)?finalAreaConclusion(r.area):'Se registran '+r.evaluated+' verificaciones y '+r.dev.length+' desvíos. Pendiente de validación del auditor.'))});if(common.conclusionGeneral)P(common.conclusionGeneral);
 H('7. ANEXO TÉCNICO LEGAL');P('Referencias de la biblioteca normativa; validar vigencia, jurisdicción y aplicabilidad antes de emitir el informe.');if(typeof legalAll==='function'){const names=records.map(r=>r.area.replace(' (II Nivel)','').replace(/^Diálisis · /,'Diálisis'));const rows=legalAll().filter(n=>n.areas?.some(a=>names.includes(a))&&[meta.province,'Nación'].includes(n.jurisdiction));T(['Referencia','Jurisdicción','Validación'],rows.map(n=>[n.number+' · '+n.title,n.jurisdiction,n.status||'A verificar']));}if(common.legal)P(common.legal);
 H('8. ANEXO TÉCNICO OPERATIVO — DESVÍOS POR ÁREA Y PROCESO');
 records.forEach((r,i)=>{H('8.'+(i+1)+' '+r.area.toUpperCase(),2);if(r.f.descripcion||r.description)P([r.f.descripcion,r.description].filter(Boolean).join('\n'));const x=r.interview;if(x?.includeInReport){for(const [k,l] of [['interviewees','Personas entrevistadas'],['summary','Síntesis'],['documents','Documentación'],['commitments','Compromisos'],['additional','Datos adicionales']])if(x[k])P(l+': '+x[k]);}if(!r.dev.length)P('Sin desvíos registrados.');const sorted=[...r.dev].sort((a,b)=>String(a.process).localeCompare(String(b.process)));let last;sorted.forEach(d=>{if(d.process&&d.process!==last){H(d.process,3);last=d.process}P(d.text);P('Riesgo sistémico: '+d.type+'\nImpacto potencial: '+d.impact+'\nJustificación técnica: '+d.why+'\nCalificación: '+d.grade+(d.score!=null?' · '+d.score+'/5':'')+(d.rec?'\nRecomendación: '+d.rec:''));});});
 H('9. ÍNDICES DE CALIDAD');T(['Área','Verificaciones registradas','Cumple','No aplica','Desvíos'],records.map(r=>[r.area,r.evaluated,r.yes,r.na,r.dev.length]));
 H('10. AUDITOR POR ÁREA');T(['AUDITOR','ÁREA'],records.map(r=>[[r.auditor,r.f.especialidad||r.specialty].filter(Boolean).join(' — ')||'Pendiente',r.area]));P('Firma del auditor');return out;
}
function iuPreview(){const host=document.getElementById('reportContent');if(host)host.innerHTML='<div class="report">'+diRenderModel(iuModel())+'</div>'}
function iuOpen(area,from='startPage'){iuScope=area;iuReturn=from;showPage('reportPage',document.getElementById('iiNav'))}
function iuSetScope(v){iuScope=v;renderReport()}
function renderReport(){
 const controls=document.getElementById('integralConclusionEditors'),options=['Todas','II Nivel',...IU_SHARED,...(typeof II_LEVEL_GUIDES==='undefined'?[]:II_LEVEL_GUIDES.map(g=>g.name+' (II Nivel)')),'Diálisis',...DI_AREAS.map(a=>'Diálisis · '+a)];
 if(controls){const f=iuAreaFields(iuScope),label=(area,k,l,v)=>'<label>'+esc(l)+'<textarea rows="2" onchange="iuSet('+esc(JSON.stringify(area))+',\''+k+'\',this.value)">'+esc(v||'')+'</textarea></label>';
 controls.innerHTML='<label>Informe a visualizar<select onchange="iuSetScope(this.value)">'+options.map(a=>'<option '+(a===iuScope?'selected':'')+'>'+esc(a)+'</option>').join('')+'</select></label><details><summary>Datos y secciones narrativas del informe</summary>'+[['ecosistema','Datos complementarios y ecosistema'],['resumen','Resumen complementario'],['objeto','Objeto'],['limitaciones','Limitaciones'],['legal','Fundamento legal adicional'],['conclusionGeneral','Conclusión general']].map(([k,l])=>label(iuScope,k,l,f[k])).join('')+'</details>'+iuSelected().map(r=>'<details><summary>'+esc(r.area)+' · '+r.dev.length+' desvíos</summary>'+label(r.area,'auditor','Nombre y apellido del auditor',r.auditor)+label(r.area,'especialidad','Especialidad / profesión',r.f.especialidad||r.specialty)+label(r.area,'descripcion','Descripción del área',r.f.descripcion)+label(r.area,'conclusion','Conclusión del área',r.f.conclusion||(IU_SHARED.includes(r.area)?finalAreaConclusion(r.area):''))+r.dev.map(d=>d.item?iuTechnicalFields(d.item):iuEditOther(d)).join('')+'</details>').join('');
 }iuPreview();
}
function iuDownloadWord(){const url=URL.createObjectURL(diWordBlob(iuModel())),a=document.createElement('a');a.href=url;a.download='Informe_Integral_'+iuScope.replace(/[^a-z0-9]/gi,'_')+'_'+reportId().replace(/[^a-z0-9]/gi,'_')+'.docx';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function iuEditOther(d){const field=(l,k,v,handler)=>'<label>'+l+'<textarea rows="2" onchange="'+handler+'">'+esc(v||'')+'</textarea></label>';
 if(d.ii){const id=esc(d.ii.id);return '<details><summary>'+esc(d.text)+'</summary>'+[['finding','Hallazgo',d.text],['type','Riesgo sistémico / tipo',d.type],['impact','Impacto',d.impact],['why','Justificación',d.why]].map(([k,l,v])=>field(l,k,v,"iiSet('"+id+"','"+k+"',this.value);iuPreview()")).join('')+'</details>'}
 if(d.di){const x=d.di,manual=x.key.startsWith('manual:'),handler=k=>manual?"diManualSet("+Number(x.key.split(':')[1])+",'"+k+"',this.value);iuPreview()":"diSetItem('"+esc(x.key)+"','"+k+"',this.value);iuPreview()";return '<details><summary>'+esc(d.text)+'</summary>'+[['text','Hallazgo',d.text],['type','Riesgo sistémico / tipo',d.type],['impact','Impacto',d.impact],['why','Justificación',d.why]].map(([k,l,v])=>field(l,k,v,handler(k))).join('')+'</details>'}
 return '';
}
function iuBack(){showPage(iuReturn,document.getElementById('iiNav'))}
