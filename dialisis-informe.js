/* Informe ejecutivo de diálisis: modelo GAP, separado del informe general. */
const DI_AREAS=['Administración','Área médica','Enfermería','Nutrición','Recursos físicos','Psicología','Trabajo Social','Equipamiento médico'];
const DI_GROUPS=['5.1.1 MATRIZ DE RIESGO ASOCIADA A REGISTROS DE ATENCIÓN','5.2. MATRIZ DE RIESGO ASOCIADA A LA CAPACIDAD OPERATIVA ASISTENCIAL','5.2.1 MATRIZ DE RIESGO ASOCIADA A DOCUMENTACIÓN RESPALDATORIA HABILITANTE, SEGUROS, SERVICIOS TERCERIZADOS Y RECURSOS HUMANOS','5.3. MATRIZ DE RIESGO ASOCIADA A ESTRUCTURA Y EQUIPAMIENTO','5.4. MATRIZ DE RIESGO ASOCIADA A MATERIALES Y BIOSEGURIDAD'];
const DI_STATUS=['','Cumple','Cumplimiento parcial','No cumple','No aplica','No evaluado'];
const DI_RISK=['','BAJO','MEDIO','ALTO','CRÍTICO'];
// Presentación del informe: no modifica los valores de las matrices.
function reportCriticidad(value){
 const v=String(value??'').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const match=v.match(/^(?:BAJO|MEDIO|MODERADO|ALTO|CRITICO)?\s*(?:[·–—:-]\s*)?([0-5])(?:\s*\/\s*5)?$/);
 if(match){const n=Number(match[1]);return n===5?'CRÍTICO':n===4?'ALTO':n===3?'MEDIO':'BAJO'}
 if(v==='CRITICO')return 'CRÍTICO';if(v==='ALTO')return 'ALTO';if(v==='MEDIO'||v==='MODERADO')return 'MEDIO';if(v==='BAJO')return 'BAJO';return 'Sin calificar';
}
function reportQualitativeModel(model){
 return model.map(b=>{
  if(b.kind==='table'){const cols=b.headers.map(h=>/^(calificaci[oó]n|criticidad)$/i.test(String(h).trim()));return {...b,rows:b.rows.map(row=>row.map((v,i)=>cols[i]?reportCriticidad(v):v))}}
  if(b.kind==='p')return {...b,text:String(b.text??'').replace(/((?:calificaci[oó]n|criticidad)\s*:?\s*)((?:(?:BAJO|MEDIO|MODERADO|ALTO|CR[IÍ]TICO)\s*[·–—:-]\s*)?[0-5]\s*\/\s*5)(?!\d)/gi,(_,prefix,v)=>prefix+reportCriticidad(v))};
  return b;
 });
}
function diState(){const s=state.dialisisInforme ||= {};s.fields ||= {};s.items ||= {};s.manual ||= [];return s}
function diSetField(k,v){diState().fields[k]=v;save();diPreview()}
/* Identificación por especialidad, guardada dentro de la auditoría actual. */
function diAuditorLabel(i){const f=diState().fields,name=String(f['auditor_'+i]||'').trim(),specialty=String(f['especialidad_'+i]||'').trim();return name?(specialty?name+' — '+specialty:name):'Pendiente'}
function diSetAuditor(i,field,value){
 const previous=diAuditorLabel(i),s=diState();s.fields[(field==='especialidad'?'especialidad_':'auditor_')+i]=value;
 // El borrador manual conserva los cambios expresos del auditor; solo se sincronizan filas aún vinculadas.
 if(Array.isArray(s.manualReport)){
  const table=s.manualReport.find(b=>b.kind==='table'&&b.headers[0]==='AUDITOR'&&b.headers[1]==='ÁREA');
  const row=table?.rows.find(r=>r[1]===DI_AREAS[i]);
  if(row&&row[0]===previous)row[0]=diAuditorLabel(i);
 }
 save();diPreview();
}
function diAuditorFields(i){
 const f=diState().fields;
 return '<div class="di-auditor no-print"><h3>Auditor responsable — '+esc(DI_AREAS[i])+'</h3><div class="di-auditor-grid"><label>Nombre y apellido del auditor<input autocomplete="name" value="'+esc(f['auditor_'+i]||'')+'" placeholder="Nombre y apellido" onchange="diSetAuditor('+i+',\'auditor\',this.value)"></label><label>Especialidad / profesión<input value="'+esc(f['especialidad_'+i]||'')+'" placeholder="Ej.: '+esc(DI_AREAS[i])+'" onchange="diSetAuditor('+i+',\'especialidad\',this.value)"></label></div><small>Se incorpora automáticamente al cuadro Auditor por área del Informe Integral de Diálisis.</small></div>';
}
function diAddAreaManual(i){diState().manual.push({a:i,text:'',section:''});save();renderDialisis()}
function diRemoveAreaManual(i){if(!confirm('¿Eliminar este desvío manual?'))return;diState().manual.splice(i,1);save();renderDialisis()}
function diManualAreaHTML(a){
 const rows=diState().manual.map((m,i)=>({m,i})).filter(x=>Number(x.m.a)===a);
 return '<h2>'+esc(DI_AREAS[a])+'</h2>'+diAuditorFields(a)+'<p>Área con carga manual complementaria al informe. No se incorpora una guía ni una matriz de riesgo nueva.</p>'+diField('area_'+a,'Descripción del área',diState().fields['area_'+a])+rows.map(({m,i})=>'<div class="di-manual"><label>Proceso<input value="'+esc(m.section||'')+'" onchange="diManualSet('+i+',\'section\',this.value)"></label><label>Observación (hallazgo)<textarea rows="3" onchange="diManualSet('+i+',\'text\',this.value);diUpdateCounter()">'+esc(m.text||'')+'</textarea></label><label>Calificación, si corresponde<select onchange="diManualSet('+i+',\'severity\',this.value)">'+diOptions(DI_RISK,m.severity||'')+'</select></label><button class="secondary" onclick="diRemoveAreaManual('+i+')">Eliminar desvío</button></div>').join('')+'<button class="secondary" onclick="diAddAreaManual('+a+')">Agregar desvío manual</button>';
}
function diSetItem(k,p,v){(diState().items[k] ||= {})[p]=v;save();diPreview();diUpdateCounter()}
function diOptions(list,v){return list.map(x=>'<option value="'+esc(x)+'" '+(x===v?'selected':'')+'>'+esc(x||'Sin consignar')+'</option>').join('')}
function diGroup(area,section,text){const t=(section+' '+text).toLowerCase();if(/bioseguridad|residu|insumos|efluente|agua|contamina|reproces/.test(t))return 4;if(/estructura|equipamiento|edilici|mantenimiento|electr|infraestructura/.test(t)||area==='Recursos físicos'||area==='Equipamiento médico')return 3;if(area==='Administración'||/recursos humanos|profesionaliza|habilita|seguro|legajo|terceriz/.test(t))return 2;if(/capacidad operativa|dotación|coordinación|turnos|organización/.test(t))return 1;return 0}
/* Área médica: presentación narrativa y criticidad cualitativa sugerida.
   Marco: Ley 22.853 arts. 3, 5, 10; Res. 2224/19 y anexos (directrices, agua y grilla).
   Las categorías ALTO/MEDIO/BAJO son criterios internos de auditoría, no sanciones legales. */
const DI_MED_GROUPS=[
 {title:'Tratamiento del paciente',rows:[8,9,10,11,12]},
 {title:'INCUCAI / SINTRA — acceso y seguimiento del trasplante',rows:[13,14,15,16,17]},
 {title:'Cobertura médica',rows:[18]},
 {title:'Calidad dialítica e indicadores',rows:[21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,43,44,45,46,48,49,50,51,52,53,54]},
 {title:'Procesamiento de dializadores',rows:[58,61,62,63,64]},
 {title:'Sistema de tratamiento del agua',rows:[67,68,69,70,71,72,73,74,75,76,77,78,79]},
 {title:'Bioseguridad',rows:[82,83,84]},
 {title:'Equipamiento',rows:[86]},
 {title:'Recursos humanos',rows:[89,90]}
];
const DI_MED_LABELS={13:'Inscripción de los pacientes en el registro INCUCAI / SINTRA',14:'Lista de espera de trasplante renal — indicación de estudios pretrasplante',15:'Lista de espera de trasplante renal — pacientes en evaluación pretrasplante',16:'Lista de espera de trasplante renal — pacientes inscriptos',17:'Exclusión de lista de espera de trasplante renal',44:'Implantes vasculares — implantes transitorios < del 10%',46:'Índices nutricionales — urea mitad de semana: 1 a <1.7 g/l; V.R.: 80% de los pacientes',48:'Índices nutricionales — informe nutricional en historia clínica',50:'Variaciones del peso corporal — < del 5% fin de semana; V.R.: 80% de los pacientes',67:'Tratamiento para obtener agua conforme a la Resolución 2224/2019 (anexo de agua y líquido para diálisis).',74:'Controles y registros diarios de conductividad post ósmosis',75:'Registro complementario del recuento bacteriológico a la salida de ósmosis. El valor <30 UFC/ml de la guía anterior requiere validación; no constituye por sí solo el límite normativo de la Resolución 2224/2019.',79:'Responsable de validación del sistema de producción de agua y su calidad (nombre y apellido)'};
const DI_MED_HIGH=new Set([10,11,12,18,29,34,39,40,41,43,44,51,52,62,63,64,67,68,69,70,71,72,73,74,75,77,78,82,83,84,86,89,90]);
const DI_MED_LOW=new Set([21,22,23,24,25,26,27,28,30,31,32,45,46,49,50,53,54,58,61,76,79]);
function diMedicalSeverity(r,status){
 if(!['No cumple','Cumplimiento parcial','Desvío por puntaje'].includes(status))return '';
 if(DI_MED_HIGH.has(r))return 'ALTO';
 if(DI_MED_LOW.has(r))return status==='No cumple'?'MEDIO':'BAJO';
 return status==='No cumple'?'ALTO':'MEDIO';
}
function diMedicalCatalog(){
 const g=DIALISIS_GUIAS[1],s=diState(),old=state.dialisis?.[1]||{},rows=[];
 for(const group of DI_MED_GROUPS)for(const r of group.rows){
  const raw=g.rows[r-1]||[],label=DI_MED_LABELS[r]||raw.filter(c=>/^[ABC]/.test(c.a)&&String(c.v??'').trim()).map(c=>String(c.v).trim()).join(' — ');
  const key='1:'+r,rec=s.items[key]||{},status=rec.status||'',oldSeverity=String(old['G'+r]||'').trim().toUpperCase(),suggested=diMedicalSeverity(r,status);
  const severity=suggested?(Object.hasOwn(rec,'severity')&&DI_RISK.includes(rec.severity)?rec.severity:DI_RISK.includes(oldSeverity)&&oldSeverity?oldSeverity:suggested):'';
  rows.push({key,a:1,r,first:'A'+r,area:'Área médica',section:group.title,label,status,severity,suggested,rec,group:rec.group!==undefined?Number(rec.group):diGroup('Área médica',group.title,label),risk:'',impactValue:'',scoreEntered:false,legacy:[old['D'+r],old['E'+r]].filter(v=>v!==undefined&&String(v).trim()!=='').join(' / ')});
 }
 // Retener cualquier observación o desvío previamente grabado en renglones de referencia de la versión anterior.
 Object.entries(s.items).forEach(([key,rec])=>{
  if(!key.startsWith('1:')||rows.some(x=>x.key===key)||!(rec.status||rec.text))return;
  const r=Number(key.split(':')[1]),label=(g.rows[r-1]||[]).filter(c=>/^[ABC]/.test(c.a)&&String(c.v??'').trim()).map(c=>String(c.v).trim()).join(' — ')||'Ítem previo '+r;
  rows.push({key,a:1,r,first:'A'+r,area:'Área médica',section:'Registros previos conservados',label,status:rec.status||'',severity:rec.severity||diMedicalSeverity(r,rec.status),suggested:diMedicalSeverity(r,rec.status),rec,group:rec.group!==undefined?Number(rec.group):diGroup('Área médica','',label),risk:'',impactValue:'',scoreEntered:false,legacy:''});
 });
 return rows;
}
function diMedicalSetResult(key,value){
 const rec=diState().items[key]||{},r=Number(key.split(':')[1]);
 // Un cambio de verificación recalcula la propuesta; una elección expresa del auditor se conserva.
 rec.status=value;diState().items[key]=rec;save();diPreview();diUpdateCounter();
 const node=document.getElementById('diMedSeverity_'+r),line=document.getElementById('diMedSuggested_'+r),x=diMedicalCatalog().find(x=>x.key===key);
 if(node&&x){node.innerHTML=diOptions(DI_RISK,x.severity);node.disabled=!x.suggested}
 if(line&&x)line.textContent=x.suggested?'Propuesta automática: '+x.suggested+' (editable).':'Sin criticidad de desvío para este resultado.';
}
function diMedResetSeverity(key){const r=diState().items[key];if(r){delete r.severity;save();diPreview();renderDialisis()}}
function diMedicalIntro(){
 const f=diState().fields,parts=[];
 if(f.med_director)parts.push('Director/a médico/a nefrólogo/a: '+f.med_director);
 if(f.med_mn)parts.push('Matrícula nacional: '+f.med_mn);
 if(f.med_mp)parts.push('Matrícula provincial: '+f.med_mp+(f.med_jurisdiction?' ('+f.med_jurisdiction+')':''));
 if(f.area_1)parts.push(f.area_1);
 const rows=diMedicalCatalog();
 for(const x of rows){const data=x.rec.medData??x.legacy,obs=x.rec.text?.trim(),dev=['No cumple','Cumplimiento parcial','Desvío por puntaje'].includes(x.status);if(data||(!dev&&obs))parts.push(x.label+': '+[data,!dev?obs:''].filter(Boolean).join(' — '));}
 return parts;
}
function diMedicalHTML(){
 const f=diState().fields,catalog=diMedicalCatalog();
 const field=(k,label,placeholder='')=>'<label>'+esc(label)+'<input value="'+esc(f[k]||'')+'" placeholder="'+esc(placeholder)+'" onchange="diSetField(\''+k+'\',this.value)"></label>';
 const row=x=>{
  const key=x.key,sev=x.severity||'',suggest=x.suggested||'',count=x.r>=13&&x.r<=17;
  return '<article class="di-med-item"><h4>'+esc(x.label)+'</h4><div class="di-med-check"><label>Resultado de la verificación<select onchange="diMedicalSetResult(\''+key+'\',this.value)">'+diOptions(x.status==='Desvío por puntaje'?[...DI_STATUS,'Desvío por puntaje']:DI_STATUS,x.status)+'</select></label><label>Criticidad sugerida / editable<select id="diMedSeverity_'+x.r+'" '+(!suggest?'disabled':'')+' onchange="diSetItem(\''+key+'\',\'severity\',this.value)">'+diOptions(DI_RISK,sev)+'</select><small id="diMedSuggested_'+x.r+'">'+esc(suggest?'Propuesta automática: '+suggest+' (editable).':'Sin criticidad de desvío para este resultado.')+'</small></label></div>'+ (count?'<label>Cantidad de pacientes / dato constatado<input value="'+esc(x.rec.medData??x.legacy??'')+'" placeholder="Cantidad o información verificada" onchange="diSetItem(\''+key+'\',\'medData\',this.value)"></label>':'')+(x.legacy&&!count?'<small>Datos previos conservados: '+esc(x.legacy)+'</small>':'')+'<label>Observaciones / hallazgo<textarea rows="4" onchange="diSetItem(\''+key+'\',\'text\',this.value)" placeholder="Describa libremente la información clínica, el hallazgo y su contexto.">'+esc(x.rec.text||'')+'</textarea></label></article>';
 };
 let groups=DI_MED_GROUPS.map(g=>'<section class="di-med-group"><h3>'+esc(g.title)+'</h3>'+catalog.filter(x=>g.rows.includes(x.r)).map(row).join('')+'</section>').join('');
 const prev=catalog.filter(x=>x.section==='Registros previos conservados');if(prev.length)groups+='<section class="di-med-group"><h3>Registros previos conservados</h3>'+prev.map(row).join('')+'</section>';
 const refs=DIALISIS_GUIAS[1].rows.slice(91).map(r=>r.filter(c=>String(c.v??'').trim()).map(c=>String(c.v).trim()).join(' | ')).filter(Boolean);
 return '<h2>Área médica</h2>'+diAuditorFields(1)+'<div class="di-med-head"><h3>Dirección médica</h3><div class="di-med-fields">'+field('med_director','Director/a médico/a nefrólogo/a — nombre y apellido')+field('med_mn','Matrícula nacional (MN)','Número, si corresponde')+field('med_mp','Matrícula provincial (MP)','Número, si corresponde')+field('med_jurisdiction','Jurisdicción de la matrícula provincial','Provincia / jurisdicción')+'</div><small>Puede consignar matrícula nacional, provincial o ambas, según corresponda.</small></div><div class="di-med-head"><h3>Introducción / descripción del Área Médica</h3><label>Observaciones generales de la médica auditora<textarea rows="7" placeholder="Describa la organización asistencial, entrevista, población, procesos, fortalezas y demás observaciones..." onchange="diSetField(\'area_1\',this.value)">'+esc(f.area_1||'')+'</textarea></label><small>Este texto y los datos del director se trasladan automáticamente al inicio del apartado ÁREA MÉDICA del informe.</small></div><p class="di-med-norm">Marco de referencia: Ley 22.853 y Resolución 2224/2019. La criticidad es una propuesta técnica interna editable, no la clasificación de sanciones de la ley. Los indicadores y valores históricos de la guía deben verificarse contra la normativa y las condiciones aplicables. <a href="https://www.argentina.gob.ar/salud/calidadatencionmedica/directrices" target="_blank" rel="noopener">Consultar directrices oficiales</a>.</p>'+groups+'<details class="di-med-group"><summary>Referencias y valores originales de la guía (consulta; validar vigencia)</summary>'+refs.map(x=>'<p>'+esc(x)+'</p>').join('')+'</details>';
}
function diCatalog(){
 const rows=[];
 DIALISIS_GUIAS.forEach((g,a)=>{
  if(a===1){rows.push(...diMedicalCatalog());return;}
  let section=''; const overrides=state.dialisis?.[a]||{},values=dialisisCalculate(g,overrides);
  g.rows.forEach(row=>{
   const labelCells=row.filter(c=>!c.e&&!c.f&&/^[ABC]/.test(c.a)&&String(c.v??'').trim());
   const label=labelCells.map(c=>String(c.v).trim()).join(' — ');
   const first=labelCells[0],r=Number((row[0]?.a||'0').match(/\d+/)?.[0]);
   const header=row.some(c=>/^(Puntaje|Criticidad|Impacto|SI|NO)$/i.test(String(c.v).trim()));
   if(header){if(label)section=label;return}
   if(!first||!label||/^(total|puntaje|rojo|amarillo|verde|nota aclaratoria|definicion|aclaración|se suman)/i.test(label))return;
   const scoreCol=['C','F','F','B','','F'][a],critCol=['D','G','G','C','','G'][a],riskCol=['F','I','I','E','','I'][a],impactCol=['E','H','H','D','','H'][a];
   const score=row.find(c=>c.a===scoreCol+r&&c.e);
   const eligible=a===0||a===2||a===3?!!score:a===1?r>=8&&r<136&&row.some(c=>c.e):a===4?r>=8&&r<145&&row.some(c=>c.e):r>=23&&row.some(c=>c.e);
   if(!eligible)return;
   const key=a+':'+r,rec=diState().items[key]||{},scoreEntered=score&&Object.hasOwn(overrides,score.a)&&overrides[score.a]!==''&&Number.isFinite(Number(overrides[score.a]));
   let inferred='';
   if([0,2,3].includes(a)&&scoreEntered&&Number(overrides[score.a])>0)inferred='Desvío por puntaje';
   if(a===4){const yes=String(overrides['D'+r]??'').trim().toLowerCase(),no=String(overrides['E'+r]??'').trim().toLowerCase();if(no&&!yes&&['x','no','1','sí','si','✓'].includes(no))inferred='No cumple';}
   const status=Object.hasOwn(rec,'status')?rec.status:inferred;
   const critic=String(values[critCol+r]??'').trim().toUpperCase(),severity=rec.severity|| (DI_RISK.includes(critic)?critic:'');
   const risk=riskCol&&values[riskCol+r]!==''?values[riskCol+r]:'';
   rows.push({key,a,r,first:first.a,area:g.name,section,label,status,severity,risk,impactValue:impactCol?values[impactCol+r]:'',group:rec.group!==undefined?Number(rec.group):diGroup(g.name,section,label),rec,scoreEntered});
  });
 });
 return rows;
}
/* Propuestas técnicas locales, basadas en el hallazgo informado; no inventan resultados. */
const DI_RISK_RULES=[
 [/desfibril|cardiodesfibril|\bdea\b|carro de paro|carro de reanim|amiodarona|laringoscop|ambu|reanimaci[oó]n|paro cardiorresp/,'Asistencial / respuesta ante emergencias','Compromete la capacidad de respuesta oportuna ante una emergencia durante la prestación dialítica, con potencial demora en la asistencia inmediata.'],
 [/nitrit|endotoxin|bacteriol[oó]g|fisicoqu[ií]mic|microbiol[oó]g|conductividad|osmosis|[óo]smosis|pretratamiento|tratamiento de agua|cloraci[oó]n|cloro residual|calidad del agua|tanque de agua/,'Sanitario / calidad del agua para diálisis','Limita la garantía y trazabilidad de la calidad del agua empleada en el proceso dialítico y puede comprometer la seguridad de la prestación.'],
 [/efluente|ecualizaci[oó]n|vertido|manifiesto de transporte/,'Ambiental / gestión de efluentes','Dificulta verificar el tratamiento, transporte o disposición final controlada de los efluentes y aumenta la vulnerabilidad ambiental e institucional.'],
 [/reuso|reprocesamiento|dializador|filtros.*lavado|bocas de lavado/,'Bioseguridad / reprocesamiento de dializadores','Compromete la trazabilidad y el control de las condiciones del reprocesamiento, con posibilidad de contaminación o errores en la reutilización.'],
 [/limpio.{0,12}sucio|sucio.{0,12}limpio|sectorizaci[oó]n|contaminaci[oó]n cruzada/,'Sanitario / bioseguridad','Dificulta la separación de circuitos y la prevención de contaminación cruzada entre materiales, sectores y procedimientos.'],
 [/residuos|bolsas negras|bolsas rojas|cortopunz|segregaci[oó]n/,'Sanitario / gestión de residuos','Dificulta la segregación y disposición segura de residuos en el punto de generación, con exposición potencial del personal y del entorno asistencial.'],
 [/pinchazo|salpicadura|accidente|incidente/,'Asistencial y laboral / seguridad y prevención','Limita la prevención, registro o seguimiento de eventos e incidentes y la implementación de medidas correctivas para pacientes y trabajadores.'],
 [/grupo electr[oó]geno|energ[ií]a el[eé]ctrica|corte el[eé]ctrico|tablero el[eé]ctrico/,'Operativo / continuidad de la prestación','Compromete la capacidad de garantizar continuidad operativa frente a una interrupción del suministro eléctrico.'],
 [/mantenimiento|calibraci[oó]n|equipo.{0,20}fuera de servicio|equipamiento.{0,20}inoperativ/,'Operativo y asistencial / equipamiento médico','Limita la garantía de disponibilidad, funcionamiento y trazabilidad técnica del equipamiento, con posibilidad de interrupciones en la prestación.'],
 [/satur[oó]metro|term[oó]metro|tensi[oó]metro|signos vitales|balanza|monitoreo/,'Asistencial / vigilancia clínica','Dificulta la valoración y el seguimiento clínico oportunos, con riesgo de demorar la detección de alteraciones durante la atención.'],
 [/habilitaci[oó]n|matr[ií]cula|inscripci[oó]n.{0,30}(sss|superintendencia)|legajos? (de )?profesionales|t[ií]tulo profesional/,'Legal y profesional / habilitación documental','Limita la acreditación de las condiciones habilitantes y de la idoneidad o autorización profesional requeridas, generando vulnerabilidad institucional.'],
 [/seguro|p[oó]liza/,'Legal / cobertura institucional','Compromete la acreditación de la cobertura correspondiente y aumenta la exposición institucional ante contingencias.'],
 [/terceriz|contrato|convenio|vigencia de contrataci[oó]n/,'Legal y operativo / servicios contratados','Dificulta verificar la vigencia, responsabilidades y controles de los servicios contratados, con posible afectación de la continuidad y calidad prestacional.'],
 [/interdisciplin|reuniones? de equipo|equipo profesional|coordinaci[oó]n/,'Asistencial / abordaje interdisciplinario','Limita la integración de valoraciones, decisiones y estrategias terapéuticas entre los profesionales, afectando la continuidad del abordaje integral.'],
 [/dotaci[oó]n|cantidad de enfermer|relaci[oó]n.{0,20}paciente|falta de personal|auxiliar|guardias? pasiv|horario fijo|asistencia.{0,20}profesional/,'Asistencial / recursos humanos y capacidad operativa','Puede comprometer la disponibilidad oportuna de personal competente para cubrir las necesidades asistenciales y la continuidad de la atención.'],
 [/capacitaci[oó]n|especializaci[oó]n|formaci[oó]n|experiencia/,'Profesional y asistencial / competencias','Limita la acreditación de competencias específicas y la uniformidad de prácticas requeridas en la prestación.'],
 [/historia[s]? cl[ií]nica[s]?|evoluci[oó]n|registro[s]? de ingreso|registro[s]? de egreso|protocolo.{0,20}sesi[oó]n|firma del paciente/,'Asistencial / trazabilidad clínica','Dificulta reconstruir la atención brindada, verificar decisiones terapéuticas y asegurar la continuidad del seguimiento del paciente.'],
 [/incucai|sintra|lista de espera|trasplante/,'Prestacional / continuidad y acceso al trasplante','Limita la trazabilidad de la evaluación y las gestiones vinculadas al acceso al trasplante renal.'],
 [/padr[oó]n|ugl|registro.{0,20}internad/,'Administrativo y prestacional / trazabilidad','Dificulta verificar la información prestacional y efectuar el seguimiento institucional de los afiliados.'],
 [/serolog|vacunaci[oó]n|hepatitis/,'Sanitario / prevención de infecciones','Limita la verificación de medidas preventivas y del seguimiento serológico de los pacientes, con posibles brechas en el control de infecciones.'],
 [/dieta|dietoter|nutrici|alimentos|colaci[oó]n|manipulaci[oó]n|bromatol|alimentaci[oó]n/,'Asistencial y sanitario / prestación nutricional','Compromete la verificación de la adecuación, seguimiento o seguridad de la prestación alimentaria conforme a las necesidades del paciente dializado.'],
 [/depresi[oó]n|ansiedad|psicol[oó]g|ps[ií]quic|proceso adaptativo|adherencia|entrevista.{0,25}familiar/,'Asistencial / salud mental y adherencia','Limita la valoración y el seguimiento de factores psicosociales que pueden interferir con la adaptación y adherencia al tratamiento dialítico.'],
 [/trabajo social|diagn[oó]stico social|informe social|recursos familiares|gestiones sociales|domiciliari/,'Social y prestacional / continuidad asistencial','Dificulta identificar necesidades y barreras sociales, organizar apoyos y garantizar seguimiento de las gestiones vinculadas al tratamiento.'],
 [/incendio|evacuaci[oó]n|extintor|cat[aá]strofe|salida de emergencia/,'Seguridad operativa / contingencias','Reduce la capacidad de acreditar medidas de prevención y respuesta frente a contingencias, con posible exposición de pacientes y personal.'],
 [/accesibilidad|discapac|ascensor|sanitario|rampa/,'Estructural y prestacional / accesibilidad','Puede limitar el acceso seguro y autónomo a los sectores de atención y dificultar la circulación de los pacientes.'],
 [/infraestructura|edilici|climatizaci[oó]n|ventilaci[oó]n|superficie|locales|vestuario/,'Estructural y operativo / condiciones físicas','Limita la garantía de condiciones físicas adecuadas para desarrollar la prestación de manera segura y organizada.'],
 [/normas? de procedimiento|protocolos?|control de calidad|manual de operaciones/,'Asistencial / estandarización y control de calidad','Dificulta la uniformidad de los procedimientos, la supervisión y la identificación de oportunidades de mejora del proceso prestacional.']
];
const DI_CONTEXT_DEFAULTS=[
 ['Asistencial / funcionalidad y trazabilidad','Puede dificultar la verificación y continuidad del proceso de atención.'],
 ['Asistencial / capacidad operativa','Puede afectar la disponibilidad y coordinación de recursos requeridos para brindar la prestación en forma oportuna.'],
 ['Legal y organizativo / documentación y recursos humanos','Puede limitar la acreditación de las condiciones documentales, organizativas o profesionales de la prestación.'],
 ['Operativo / estructura y equipamiento','Puede comprometer las condiciones de funcionamiento y continuidad segura de la prestación.'],
 ['Sanitario / materiales y bioseguridad','Puede debilitar las barreras preventivas y la seguridad del proceso asistencial.']
];
function diTechnicalSuggestion(observation,requirement,group){
 const normalize=s=>String(s||'').trim().toLowerCase();
 const actual=normalize(observation),ref=normalize(requirement);
 // Prioridad al hecho escrito por el auditor. La guía solo aporta contexto cuando el texto es inespecífico.
 const match=DI_RISK_RULES.find(r=>r[0].test(actual))||DI_RISK_RULES.find(r=>r[0].test(ref));
 const [type,impact]=match?match.slice(1):DI_CONTEXT_DEFAULTS[group]||DI_CONTEXT_DEFAULTS[0];
 return {type,impact};
}
function diFindings(){
 const list=diCatalog().filter(x=>['No cumple','Cumplimiento parcial','Desvío por puntaje'].includes(x.status)).map(x=>{
 const observation=x.rec.text?.trim()||'',suggestion=diTechnicalSuggestion(observation,x.label,x.group);
 return {...x,text:observation||'Observación pendiente de consignar — requisito: '+x.label,inExecutive:x.rec.executive!==undefined?x.rec.executive:['ALTO','CRÍTICO'].includes(x.severity),type:x.rec.type??suggestion.type,impact:x.rec.impact??suggestion.impact};
 });
 diState().manual.forEach((m,i)=>{if(m.text?.trim()){
 const group=m.group===undefined?diGroup(DI_AREAS[m.a],m.section||'',m.text):Number(m.group),suggestion=diTechnicalSuggestion(m.text,m.section,group);
 list.push({key:'manual:'+i,a:Number(m.a),area:DI_AREAS[m.a],section:m.section||'',label:m.text,status:'Desvío documentado',severity:m.severity||'',risk:'',text:m.text,group,inExecutive:m.executive!==undefined?m.executive:['ALTO','CRÍTICO'].includes(m.severity),type:m.type??suggestion.type,impact:m.impact??suggestion.impact,rec:m});
 }});
 return list;
}
function diRestoreTechnical(key){const s=diState(),r=key.startsWith('manual:')?s.manual[Number(key.split(':')[1])]:s.items[key];if(r){delete r.type;delete r.impact;save();renderDialisisReport()}}
function diInlineHTML(area,cell,catalog){const x=catalog.find(r=>r.a===area&&r.first===cell.a);if(!x)return '';return '<div class="di-inline no-print"><label>Resultado de la verificación <select data-di-status="'+x.key+'" aria-label="Resultado '+esc(x.label)+'" onchange="diSetItem(\''+x.key+'\',\'status\',this.value);renderDialisis()">'+diOptions(x.status==='Desvío por puntaje'?[...DI_STATUS,'Desvío por puntaje']:DI_STATUS,x.status)+'</select></label><label>Hallazgo / observación <textarea rows="2" placeholder="Detalle comprobado en terreno" onchange="diSetItem(\''+x.key+'\',\'text\',this.value)">'+esc(x.rec.text||'')+'</textarea></label></div>'}
function diUpdateCounter(){const e=document.getElementById('diReportCount');if(e)e.textContent=diFindings().length+' desvíos registrados';const host=document.getElementById('dialisisContent');if(host){const catalog=diCatalog();host.querySelectorAll('[data-di-status]').forEach(sel=>{const row=catalog.find(x=>x.key===sel.dataset.diStatus);if(row&&!Object.hasOwn(row.rec,'status')&&sel.value!==row.status)sel.innerHTML=diOptions(row.status==='Desvío por puntaje'?[...DI_STATUS,'Desvío por puntaje']:DI_STATUS,row.status)})}}
const DI_FIELDS=[
 ['cp','CP'],['legajo','Legajo'],['telefono','Teléfono institucional'],['contratacion','Tipo de contratación'],['email','Correo electrónico'],['capacidad','Capacidad prestacional'],['capita','Cápita asignada'],['adenda','Posee adenda'],['ugl','UGL'],['antecedentes','Antecedentes'],['seguimiento','Fecha de último seguimiento'],['descripcion','Descripción del prestador'],['resumen','Resumen ejecutivo complementario'],['objeto','Objeto de la auditoría'],['alcance','Alcance y metodología'],['limitaciones','Limitaciones al alcance'],['sistemico','Análisis sistémico complementario'],['conclusiones','Conclusiones y plazo de subsanación'],['legal','Referencias adicionales / normativa aplicable']
];
const DI_LEGAL=[
 ['7.1 Leyes nacionales',['Ley N° 22.853 – Ley de Diálisis.','Ley N° 27.447 – Trasplante de órganos, tejidos y células.','Ley N° 26.529 – Derechos del Paciente.','Ley N° 24.004 – Ejercicio de la Enfermería.','Ley N° 27.712 – Formación de Calidad y Desarrollo Profesional de los Enfermeros.','Ley N° 27.797 – Seguridad del paciente.']],
 ['7.2 Resoluciones y disposiciones ministeriales y de organismos de control',['Resolución MS N° 2224/19 – Directrices de Organización y Funcionamiento para Centros, Servicios y Unidades de Diálisis.','Resolución N° 1348/2023 – Programa Nacional de Abordaje Integral de Enfermedades Renales.','Resolución N° 2013/2023 – Programa ERCA.','Resolución MS N° 938/2023 – Gestión de enfermería y cuidados progresivos; deroga Res. 194/1995. Verificar adhesión y aplicabilidad jurisdiccional.']],
 ['7.3 Resoluciones y disposiciones INSSJP',['Resolución INSSJP N° 514/02 – Normas de Detección Precoz de Patología Renal.','Resolución INSSJP N° 968/17 – Módulo de diálisis del INSSJP.']]
];
function diParseRows(v,n){return String(v||'').split('\n').filter(x=>x.trim()).map(x=>{const cells=x.split('|').map(x=>x.trim());return Array.from({length:n},(_,i)=>cells[i]||'')})}
function diAutomaticReportModel(){
 const f=diState().fields,m=state.meta||{},findings=diFindings(),catalog=diCatalog(),out=[];
 const H=(text,level=1)=>out.push({kind:'h',text,level});const P=(text)=>out.push({kind:'p',text:String(text||'')});const T=(headers,rows)=>out.push({kind:'table',headers,rows});const V=v=>v||'Pendiente de consignar';
 out.push({kind:'cover',text:'INFORME INTEGRAL N° '+reportId(),provider:m.prestador||'PRESTADOR'});
 H('1. DATOS DEL PRESTADOR Y DEL ECOSISTEMA LOCAL');H('1.1 Datos del prestador',2);
 [['Institución',m.prestador],['Domicilio',m.address],['Jurisdicción',m.province],['CP',f.cp],['CUIT',m.cuit],['Legajo',f.legajo],['Teléfono institucional',f.telefono],['Tipo de contratación',f.contratacion],['Correo electrónico',f.email]].forEach(([k,v])=>P(k+': '+V(v)));
 H('1.2 Datos prestacionales',2);[['Capacidad prestacional',f.capacidad],['Cápita asignada',f.capita],['Posee adenda',f.adenda]].forEach(([k,v])=>P(k+': '+V(v)));
 H('1.3 Datos vinculados a GAP-PAMI',2);[['UGL',f.ugl],['Fecha de auditoría',m.date],['Antecedentes',f.antecedentes],['Fecha de último seguimiento',f.seguimiento]].forEach(([k,v])=>P(k+': '+V(v)));
 P('Prestadores del mismo nivel en el ámbito de la UGL:');T(['HD','Calle','Puerta','Código postal','Teléfono','Email','Modalidad'],diParseRows(f.ecosistema,7));
 H('1.4 Descripción',2);P(V(f.descripcion));P('Días y horarios de atención con cantidad de pacientes por turno:');
 const turns=diParseRows(f.turnos,4).map(r=>[...r,r[2]!==''&&r[3]!==''&&Number.isFinite(Number(r[2]))&&Number.isFinite(Number(r[3]))?Number(r[2])+Number(r[3]):'']);T(['Días','Horario','Afiliados PAMI','Otros pacientes','Total'],turns);
 H('2. RESUMEN EJECUTIVO');P('Al momento de emitir este borrador se registran '+findings.length+' desvíos, de los cuales '+findings.filter(x=>x.inExecutive).length+' fueron seleccionados para el análisis sistémico ejecutivo. '+findings.filter(x=>['ALTO','CRÍTICO'].includes(x.severity)).length+' presentan calificación ALTO o CRÍTICO consignada.');if(!findings.length)P('La ausencia de desvíos registrados no implica cumplimiento ni auditoría finalizada.');if(f.resumen)P(f.resumen);
 H('3. OBJETO DE LA AUDITORÍA');P(f.objeto||'Valorar la prestación integral del afiliado en tratamiento dialítico, considerando los procesos asistenciales, administrativos y operativos relevados mediante las guías aplicadas.');
 H('4. ALCANCE');P(f.alcance||'Áreas con verificaciones registradas: '+(DI_AREAS.filter((_,i)=>catalog.some(x=>x.a===i&&(x.status||x.scoreEntered))||findings.some(x=>x.a===i)).join(', ')||'Pendiente de carga')+'.');H('4.1 Limitaciones al alcance',2);P(V(f.limitaciones));
 H('5. ANÁLISIS SISTÉMICO');H('5.1 FUNCIONALIDAD Y TRAZABILIDAD',2);if(f.sistemico)P(f.sistemico);
 DI_GROUPS.forEach((g,i)=>{H(g,2);T(['Observación (Hallazgo)','Riesgo Sistémico / Tipo','Impacto','Calificación'],findings.filter(x=>x.inExecutive&&x.group===i).map(x=>[x.text,x.type||'Pendiente',x.impact||'Pendiente',reportCriticidad(x.severity)]))});
 H('6. CONCLUSIONES');P(V(f.conclusiones));
 H('7. ANEXO TÉCNICO LEGAL');P('Referencias del modelo institucional. Su aplicabilidad y vigencia deben ser validadas por el auditor.');DI_LEGAL.forEach(([h,ls])=>{H(h,2);ls.forEach(P)});if(f.legal)P(f.legal);
 H('8. ANEXO TÉCNICO OPERATIVO - DESVÍOS POR ÁREA Y PROCESO');
 const sections=[['8.1. ADMINISTRACIÓN',[0]],['8.2. ÁREA MÉDICA Y ENFERMERÍA',[1,2]],['8.3. NUTRICIÓN',[3]],['8.4. PSICOLOGÍA',[5]],['8.5. TRABAJO SOCIAL',[6]],['8.6. EQUIPAMIENTO MÉDICO Y RECURSOS FÍSICOS',[7,4]]];
 sections.forEach(([h,areas],i)=>{H(h,2);let k=0;areas.forEach(a=>{H(DI_AREAS[a].toUpperCase(),3);if(a===1){diMedicalIntro().forEach(P)}else if(f['area_'+a])P(f['area_'+a]);const list=findings.filter(x=>x.a===a);if(!list.length)P('Sin desvíos registrados al momento de la emisión.');let sect=null;list.forEach(x=>{if(x.section&&x.section!==sect){H(x.section,3);sect=x.section}P('8.'+(i+1)+'.'+(++k)+' '+x.text+(x.severity?' (Calificación: '+reportCriticidad(x.severity)+')':'')+(x.rec.statusNote?' — '+x.rec.statusNote:''));P('Riesgo sistémico: '+x.type+'\nImpacto potencial: '+x.impact+'\nJustificación técnica: '+(x.rec.why??('El requisito contribuye a garantizar el control y la seguridad del proceso dialítico: '+x.label)));})})});
 H('8.7 ÍNDICES DE CALIDAD',2);T(['Área','Verificaciones registradas','Cumple','Parcial','No cumple / desvío','No aplica'],DI_AREAS.map((name,a)=>{let r=catalog.filter(x=>x.a===a);return [name,r.filter(x=>x.status&&x.status!=='No evaluado').length,r.filter(x=>x.status==='Cumple').length,r.filter(x=>x.status==='Cumplimiento parcial').length,r.filter(x=>['No cumple','Desvío por puntaje'].includes(x.status)).length,r.filter(x=>x.status==='No aplica').length]}));
 H('AUDITOR POR ÁREA',2);T(['AUDITOR','ÁREA'],DI_AREAS.map((a,i)=>[diAuditorLabel(i),a]));
 return out;
}
/* Dos versiones independientes: generación automática y borrador editable del auditor. */
function diCloneModel(model){return JSON.parse(JSON.stringify(model))}
function diReportModel(){const s=diState();return reportQualitativeModel(s.mode==='manual'&&Array.isArray(s.manualReport)?s.manualReport:diAutomaticReportModel())}
function diSetMode(mode){
 const s=diState();
 if(mode==='manual'&&!Array.isArray(s.manualReport))s.manualReport=diCloneModel(diAutomaticReportModel());
 s.mode=mode;save();renderDialisisReport();
}
function diResetManual(){
 if(!confirm('¿Reemplazar el borrador manual por el informe automático actual? Se perderán únicamente las modificaciones manuales del informe. Las guías y los desvíos originales se conservan.'))return;
 diState().manualReport=diCloneModel(diAutomaticReportModel());save();renderDialisisReport();
}
function diEditBlock(i,k,v){const b=diState().manualReport?.[i];if(!b)return;b[k]=v;save();diPreview()}
function diEditCell(i,r,c,v){const b=diState().manualReport?.[i];if(b?.kind!=='table')return;if(r===-1)b.headers[c]=v;else b.rows[r][c]=v;save();diPreview()}
function diAddTableRow(i){const b=diState().manualReport[i];b.rows.push(b.headers.map(()=>''));save();renderDialisisReport()}
function diDeleteTableRow(i,r){if(!confirm('¿Quitar esta fila del borrador manual?'))return;diState().manualReport[i].rows.splice(r,1);save();renderDialisisReport()}
function diAddParagraph(i){diState().manualReport.splice(i+1,0,{kind:'p',text:''});save();renderDialisisReport()}
function diDeleteParagraph(i){if(!confirm('¿Quitar este párrafo del borrador manual?'))return;diState().manualReport.splice(i,1);save();renderDialisisReport()}
function diModeHTML(){const s=diState(),manual=s.mode==='manual';return '<div class="di-mode"><h3>Modo de elaboración del informe</h3><div class="toolbar"><button class="secondary" aria-pressed="'+(!manual)+'" onclick="diSetMode(\'auto\')">Automático</button><button class="secondary" aria-pressed="'+manual+'" onclick="diSetMode(\'manual\')">Manual / editable</button></div><p>'+(manual?'Estás editando un borrador independiente. Los nuevos relevamientos de las guías no sobrescriben tus cambios. Word y PDF exportan esta versión.':'El auditor consigna el hallazgo; SIAPE propone automáticamente el tipo de riesgo sistémico y su impacto. Estas propuestas son editables y deben validarse. El informe se actualiza con las guías y los desvíos.')+'</p>'+(manual?'<button class="secondary" onclick="diResetManual()">Regenerar borrador desde las guías</button>':'')+'</div>'}
function diManualEditor(){
 const model=diState().manualReport||[],sections=[];let current=null;
 model.forEach((b,i)=>{if(!current||b.kind==='cover'||(b.kind==='h'&&b.level===1)){current={title:b.kind==='cover'?'Portada':b.text,items:[]};sections.push(current)}current.items.push([b,i])});
 const input=(value,handler,large=false)=>large?'<textarea rows="3" onchange="'+handler+'">'+esc(value)+'</textarea>':'<input value="'+esc(value)+'" onchange="'+handler+'">';
 return sections.map((section,n)=>'<details '+(n===0?'open':'')+'><summary>'+esc(section.title)+'</summary>'+section.items.map(([b,i])=>{
  if(b.kind==='cover')return '<div class="di-manual"><label>Título de portada'+input(b.text,'diEditBlock('+i+',\'text\',this.value)')+'</label><label>Prestador'+input(b.provider,'diEditBlock('+i+',\'provider\',this.value)')+'</label></div>';
  if(b.kind==='table')return '<div class="di-manual"><b>Cuadro editable</b><div class="dial-scroll"><table class="di-edit-table"><thead><tr>'+b.headers.map((h,c)=>'<th>'+input(h,'diEditCell('+i+',-1,'+c+',this.value)')+'</th>').join('')+'<th>Acción</th></tr></thead><tbody>'+b.rows.map((r,j)=>'<tr>'+r.map((v,c)=>'<td>'+input(v,'diEditCell('+i+','+j+','+c+',this.value)',true)+'</td>').join('')+'<td><button class="secondary" onclick="diDeleteTableRow('+i+','+j+')">Quitar</button></td></tr>').join('')+'</tbody></table></div><button class="secondary" onclick="diAddTableRow('+i+')">Agregar fila</button><button class="secondary" onclick="diAddParagraph('+i+')">Agregar párrafo debajo</button></div>';
  return '<div class="di-manual"><label>'+(b.kind==='h'?'Título / subtítulo':'Texto del informe')+input(b.text,'diEditBlock('+i+',\'text\',this.value)',b.kind==='p')+'</label><button class="secondary" onclick="diAddParagraph('+i+')">Agregar párrafo debajo</button>'+(b.kind==='p'?'<button class="secondary" onclick="diDeleteParagraph('+i+')">Quitar párrafo</button>':'')+'</div>';
 }).join('')+'</details>').join('');
}
function diRenderModel(model){return model.map(b=>{if(b.kind==='cover')return '<section class="cover"><h1>'+esc(b.text)+'</h1><h2>AUDITORÍA INTEGRAL PRESTACIONAL</h2><div class="institution">INSSJP GERENCIA DE AUDITORÍA PRESTACIONAL</div><div class="provider">'+esc(b.provider)+'</div></section>';if(b.kind==='h')return '<h'+b.level+'>'+esc(b.text)+'</h'+b.level+'>';if(b.kind==='p')return '<p>'+esc(b.text).replace(/\n/g,'<br>')+'</p>';return '<table class="di-report-table"><thead><tr>'+b.headers.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+(b.rows.length?b.rows.map(r=>'<tr>'+r.map(x=>'<td class="'+(DI_RISK.includes(x)&&x?'di-risk-'+x.toLowerCase():'')+'">'+esc(x)+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+b.headers.length+'">Sin datos registrados</td></tr>')+'</tbody></table>'}).join('')}
function diPreview(){const el=document.getElementById('diReportPreview');if(el)el.innerHTML=diRenderModel(diReportModel())}
function diField(k,label,value,large=true){return '<label class="di-field">'+esc(label)+(large?'<textarea rows="3" onchange="diSetField(\''+k+'\',this.value)">'+esc(value||'')+'</textarea>':'<input value="'+esc(value||'')+'" onchange="diSetField(\''+k+'\',this.value)">')+'</label>'}
function diManualSet(i,k,v){diState().manual[i][k]=v;save();diPreview()}
function diAddManual(){diState().manual.push({a:6,text:'',section:''});save();renderDialisisReport()}
function diRemoveManual(i){if(!confirm('¿Eliminar este desvío manual?'))return;diState().manual.splice(i,1);save();renderDialisisReport()}
function renderDialisisReport(){
 const host=document.getElementById('diReportEditor');if(!host)return;const f=diState().fields;
 if(diState().mode==='manual'){host.innerHTML=diModeHTML()+diManualEditor();diPreview();return;}
 const fields=DI_FIELDS.map(([k,l],i)=>diField(k,l,f[k],i>=8)).join('');
 const manual=diState().manual.map((m,i)=>'<div class="di-manual"><label>Área<select onchange="diManualSet('+i+',\'a\',Number(this.value));renderDialisisReport()">'+DI_AREAS.map((a,n)=>'<option value="'+n+'" '+(m.a===n?'selected':'')+'>'+esc(a)+'</option>').join('')+'</select></label><label>Proceso<input value="'+esc(m.section||'')+'" onchange="diManualSet('+i+',\'section\',this.value)"></label><label>Hallazgo<textarea onchange="diManualSet('+i+',\'text\',this.value);renderDialisisReport()">'+esc(m.text||'')+'</textarea></label><button class="secondary" onclick="diRemoveManual('+i+')">Eliminar desvío manual</button></div>').join('');
 function edit(x,k,v){return x.key.startsWith('manual:')?'diManualSet('+x.key.split(':')[1]+',\''+k+'\','+v+')':'diSetItem(\''+x.key+'\',\''+k+'\','+v+')'}
 const list=diFindings().map(x=>'<div class="di-finding"><b>'+esc(x.area+' · '+x.label)+'</b><label>Hallazgo redactado<textarea onchange="'+edit(x,'text','this.value')+'">'+esc(x.text)+'</textarea></label><div class="di-finding-grid"><label>Calificación<select onchange="'+edit(x,'severity','this.value')+';renderDialisisReport()">'+diOptions(DI_RISK,x.severity)+'</select></label><label>Cuadro sistémico<select onchange="'+edit(x,'group','Number(this.value)')+'">'+DI_GROUPS.map((g,i)=>'<option value="'+i+'" '+(i===x.group?'selected':'')+'>'+esc(g)+'</option>').join('')+'</select></label><label>Riesgo sistémico / tipo<input value="'+esc(x.type)+'" onchange="'+edit(x,'type','this.value')+'"></label><label>Impacto<textarea rows="2" onchange="'+edit(x,'impact','this.value')+'">'+esc(x.impact)+'</textarea></label><label>Justificación técnica<textarea rows="2" onchange="'+edit(x,'why','this.value')+'">'+esc(x.rec.why??('El requisito contribuye a garantizar el control y la seguridad del proceso dialítico: '+x.label))+'</textarea></label></div><button class="secondary" onclick="diRestoreTechnical(\''+x.key+'\')">Restaurar propuesta técnica automática</button><label class="checkline"><input type="checkbox" '+(x.inExecutive?'checked':'')+' onchange="'+edit(x,'executive','this.checked')+'"> Incluir en cuadros ejecutivos (todos los desvíos permanecen en el anexo)</label></div>').join('');
 host.innerHTML=diModeHTML()+'<details open><summary>Datos del informe y secciones narrativas</summary><div class="di-fields">'+fields+'</div>'+diField('ecosistema','Prestadores del mismo nivel: una fila por prestador, separar HD | Calle | Puerta | CP | Teléfono | Email | Modalidad',f.ecosistema)+diField('turnos','Turnos: una fila por turno, separar Días | Horario | Afiliados PAMI | Otros pacientes',f.turnos)+'</details><details><summary>Descripción y auditor por área</summary>'+DI_AREAS.map((a,i)=>diField('area_'+i,'Descripción: '+a,f['area_'+i])+diAuditorFields(i)).join('')+'</details><details><summary>Desvíos adicionales / Trabajo Social y Equipamiento</summary>'+manual+'<button class="secondary" onclick="diAddManual()">Agregar desvío manual</button></details><details open><summary>Desvíos y selección de cuadros ejecutivos</summary>'+(list||'<p>Sin desvíos registrados. Marcá el resultado de cada ítem en las guías.</p>')+'</details>';
 diPreview();
}
function printDialisisReport(){diPreview();document.body.classList.add('printing-dialisis');window.addEventListener('afterprint',()=>document.body.classList.remove('printing-dialisis'),{once:true});window.print()}
/* Exporta Word nativo (.docx), sin depender de servicios externos. */
function diWordXml(model){
 const X=s=>String(s??'').replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[t])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
 const run=(s,b=false,size=22)=>'<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/>'+ (b?'<w:b/>':'')+'<w:sz w:val="'+size+'"/></w:rPr><w:t xml:space="preserve">'+X(s)+'</w:t></w:r>';
 const p=(s,style='',b=false,sz=22,center=false)=>'<w:p><w:pPr>'+(style?'<w:pStyle w:val="'+style+'"/>':'')+(center?'<w:jc w:val="center"/>':'')+'<w:spacing w:after="100"/></w:pPr>'+String(s??'').split('\n').map((v,i)=>(i?'<w:r><w:br/></w:r>':'')+run(v,b,sz)).join('')+'</w:p>';
 const table=b=>{const n=b.headers.length,wide=b.headers[0]==='Observación (Hallazgo)'?[43,19,27,11]:Array(n).fill(100/n);const widths=wide.map(w=>Math.round(8500*w/100));const rows=[b.headers,...(b.rows.length?b.rows:[Array.from({length:n},(_,i)=>i===0?'Sin datos registrados':'')])];return '<w:tbl><w:tblPr><w:tblW w:w="8500" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(x=>'<w:'+x+' w:val="single" w:sz="4" w:color="888888"/>').join('')+'</w:tblBorders></w:tblPr><w:tblGrid>'+widths.map(w=>'<w:gridCol w:w="'+w+'"/>').join('')+'</w:tblGrid>'+rows.map((r,i)=>'<w:tr>'+(i===0?'<w:trPr><w:tblHeader/></w:trPr>':'')+r.map((c,j)=>'<w:tc><w:tcPr><w:tcW w:w="'+widths[j]+'" w:type="dxa"/>'+(i===0?'<w:shd w:fill="D9E5EE"/>':DI_RISK.includes(c)&&c?'<w:shd w:fill="'+({ALTO:'F4CCCC',MEDIO:'FFF2CC',BAJO:'D9EAD3'}[c])+'"/>':'')+'</w:tcPr>'+p(c,'',i===0,18)+'</w:tc>').join('')+'</w:tr>').join('')+'</w:tbl>'+p('')};
 return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+model.map(b=>b.kind==='cover'?p('','',false,22)+p(b.text,'',true,36,true)+p('AUDITORÍA INTEGRAL PRESTACIONAL','',true,30,true)+p('INSSJP GERENCIA DE AUDITORÍA PRESTACIONAL','',true,22,true)+p(b.provider,'',true,26,true)+'<w:p><w:r><w:br w:type="page"/></w:r></w:p>':b.kind==='h'?p(b.text,'Heading'+Math.min(3,b.level),true,b.level===1?26:24):b.kind==='p'?p(b.text):table(b)).join('')+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1417" w:right="1700" w:bottom="1417" w:left="1700" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>';
}
function diZip(files){
 const enc=new TextEncoder(),parts=[],central=[];let offset=0;
 const crc=bytes=>{let v=0xffffffff;for(const b of bytes){v^=b;for(let i=0;i<8;i++)v=(v>>>1)^((v&1)?0xedb88320:0)}return (v^0xffffffff)>>>0};
 const bytes=(n,set)=>{const a=new Uint8Array(n);set(new DataView(a.buffer));return a};
 for(const [name,source] of Object.entries(files)){let n=enc.encode(name),d=enc.encode(source),c=crc(d);
 const local=bytes(30,v=>{v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint32(14,c,true);v.setUint32(18,d.length,true);v.setUint32(22,d.length,true);v.setUint16(26,n.length,true)});
 const rec=bytes(46,v=>{v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint32(16,c,true);v.setUint32(20,d.length,true);v.setUint32(24,d.length,true);v.setUint16(28,n.length,true);v.setUint32(42,offset,true)});
 parts.push(local,n,d);central.push(rec,n);offset+=local.length+n.length+d.length;
 }
 const size=central.reduce((n,a)=>n+a.length,0),total=Object.keys(files).length;
 const end=bytes(22,v=>{v.setUint32(0,0x06054b50,true);v.setUint16(8,total,true);v.setUint16(10,total,true);v.setUint32(12,size,true);v.setUint32(16,offset,true)});return new Blob([...parts,...central,end],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
function diWordBlob(model){return diZip({
 '[Content_Types].xml':'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
 '_rels/.rels':'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
 'word/document.xml':diWordXml(model),
 'word/_rels/document.xml.rels':'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
 'word/styles.xml':'<?xml version="1.0"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="22"/></w:rPr></w:style>'+[1,2,3].map(i=>'<w:style w:type="paragraph" w:styleId="Heading'+i+'"><w:name w:val="heading '+i+'"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:outlineLvl w:val="'+(i-1)+'"/></w:pPr><w:rPr><w:b/><w:sz w:val="'+(i===1?26:24)+'"/></w:rPr></w:style>').join('')+'</w:styles>'
 })}
function downloadDialisisWord(){const u=URL.createObjectURL(diWordBlob(diReportModel())),a=document.createElement('a');a.href=u;a.download='Informe_Integral_Dialisis_'+reportId().replace(/[^0-9A-Za-z-]/g,'_')+'.docx';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
