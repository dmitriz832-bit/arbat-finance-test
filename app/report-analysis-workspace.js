/* Native #reports analysis; no financial writes, no dependency on formatted legacy reportData. */
(()=>{
 'use strict';
 if(window.ArbatReportAnalysisUI)return;
 const $=id=>document.getElementById(id),host=$('reportTable'),section=$('reports'),core=window.ArbatFinanceCore,model=window.ArbatReportAnalysis;
 if(!host||!section||!core||!model)return;
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),year=()=>String($('reportYear')?.value||new Date().getFullYear()),kind=()=>$('reportType')?.value==='cash'?'cash':'pnl';
 let storageKey='arbat-report-analysis-v1:'+String(window.abIdentity?.user_id||'local');
 const defaults=()=>({from:year()+'-01-01',to:year()+'-12-31',granularity:'month',groupBy:kind()==='cash'?'article':'category',groupFilter:'',search:'',hideZero:true,percent:false,hideTransfers:false,orders:{}});
 let state=defaults(),view=null,detail=null,pending=0,lastKind=kind(),lastYear=year(),dirty=true,revision=0,searchTimer=0;const queryCache=new Map();
 function loadPreferences(key){let loaded=defaults();try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved){loaded={...loaded,...saved,orders:saved.orders||{}};model.periods(loaded.from,loaded.to,loaded.granularity)}}catch{loaded=defaults()}return loaded}state=loadPreferences(storageKey);
 const persist=()=>{try{localStorage.setItem(storageKey,JSON.stringify(state))}catch{}};
 const bar=document.createElement('div');bar.className='ra-workspace';bar.innerHTML='<div class="ra-filter-grid"><label>С даты<input type="date" id="raFrom"></label><label>По дату<input type="date" id="raTo"></label><label>Столбцы по периодам<select id="raGranularity"><option value="day">Дни</option><option value="week">Недели</option><option value="month">Месяцы</option><option value="quarter">Кварталы</option><option value="year">Годы</option></select></label><label>Группировка строк<select id="raGroup"></select></label><label>Отбор группы<select id="raGroupFilter"></select></label><label class="ra-search">Поиск по строкам<input type="search" id="raSearch" placeholder="Название статьи или группы"></label></div><div class="ra-switches"><label><input type="checkbox" id="raHideZero"> Скрыть нулевые строки</label><label><input type="checkbox" id="raPercent"> Показать доли</label><label id="raTransfersLabel"><input type="checkbox" id="raHideTransfers"> Скрыть переводы</label><button type="button" id="raReset">Сбросить отбор</button><span id="raCount" role="status"></span></div><p id="raError" role="alert" hidden></p>';
 host.before(bar);section.classList.add('ra-analysis');host.classList.add('ra-matrix-host');
 const panel=document.createElement('article');panel.id='raSources';panel.className='ra-source-panel';panel.hidden=true;panel.innerHTML='<button type="button" id="raSourceBack">← К таблице</button><h3 id="raSourceTitle" tabindex="-1"></h3><p id="raSourceScope"></p><div class="ra-source-summary"><strong id="raSourceTotal"></strong><span id="raSourceCount"></span></div><p class="ra-explanation" id="raSourceExplanation"></p><div id="raSourceRows"></div>';host.after(panel);
 const empty=document.createElement('p');empty.id='raEmpty';empty.className='ra-empty';empty.hidden=true;panel.after(empty);
 section.querySelectorAll('.ux-report-sources,.ux-report-period').forEach(node=>node.hidden=true);
 const fields={from:'raFrom',to:'raTo',granularity:'raGranularity',groupBy:'raGroup',groupFilter:'raGroupFilter',search:'raSearch',hideZero:'raHideZero',percent:'raPercent',hideTransfers:'raHideTransfers'};
 function groups(){return kind()==='cash'?[['article','Статьи ДДС'],['direction','Направления'],['wallet','Счета и кассы'],['party','Контрагенты']]:[['category','Категории ОПиУ'],['source','Виды источников'],['direction','Направления']]}
 function controls(){
  const choices=groups();if(!choices.some(([key])=>key===state.groupBy)){state.groupBy=choices[0][0];state.groupFilter=''}
  const signature=choices.map(x=>x[0]).join();if($('raGroup').dataset.choices!==signature){$('raGroup').innerHTML=choices.map(([value,label])=>'<option value="'+value+'">'+label+'</option>').join('');$('raGroup').dataset.choices=signature}
  for(const [key,id] of Object.entries(fields)){const node=$(id);if(node.type==='checkbox')node.checked=!!state[key];else if(node.value!==state[key])node.value=state[key]}
  $('raTransfersLabel').hidden=kind()!=='cash';
 }
 function data(){let warehouse={};try{warehouse=JSON.parse(localStorage.getItem('arbat-warehouse-v1')||'{}')}catch{}const finance=typeof db!=='undefined'?db:window.db||{};return {...finance,warehouse,fifo:window.arbatFifo?.(warehouse),wipAccounting:true}}
 function options(){return {...state,kind:kind(),org:$('orgFilter')?.value||'',rowOrder:state.orders[kind()+':'+state.groupBy]||[]}}
 function active(){return section.classList.contains('active')&&!host.closest('[hidden],.arbat-reports-hidden')}
 function projection(scope){const key=JSON.stringify([revision,scope.kind,scope.org,scope.from,scope.to,scope.granularity,scope.groupBy,scope.groupFilter,scope.search,!!scope.hideZero,!!scope.hideTransfers,scope.rowOrder||[]]);if(queryCache.has(key))return queryCache.get(key);const result=model.snapshot(data(),scope,core);queryCache.set(key,result);if(queryCache.size>8)queryCache.delete(queryCache.keys().next().value);return result}
 function invalidate(){revision++;queryCache.clear();dirty=true;queue()}
 function numberCell(row,column,index){const cell=index==='total'?row.total:row.cells[index],value=model.money(cell.amount),pct=state.percent&&cell.percent?'<small class="ra-share">'+esc(cell.percent)+'</small>':'';return '<td><button type="button" class="ux-text-link ra-value" data-ux-report-cell="'+esc(index==='total'?view.columns.length+1:Number(index)+1)+'" data-ra-row="'+esc(row.id)+'" data-ra-column="'+esc(index)+'" title="Открыть источники: '+esc(column.label||'Итого')+'">'+esc(value)+pct+'</button></td>'}
 function matrix(){
  const label=({article:'Статья',category:'Статья',direction:'Направление',wallet:'Счёт',party:'Контрагент',source:'Источник'})[state.groupBy]||'Статья';
  const table=document.createElement('table');table.dataset.reportMatrix='analysis';table.dataset.raMatrix='1';table.innerHTML='<thead><tr><th data-report-column="article">'+label+'</th>'+view.columns.map(c=>'<th>'+esc(c.label)+'</th>').join('')+'<th>Итого</th></tr></thead><tbody>'+view.rows.map(row=>'<tr class="'+(row.summary?'ra-total':'')+'" data-ra-row-id="'+esc(row.id)+'"><td><span class="ra-row-label">'+esc(row.label)+'</span>'+(row.groupKey?'<span class="ra-row-order"><button type="button" data-ra-move="-1" data-ra-order-id="'+esc(row.id)+'" aria-label="Выше: '+esc(row.label)+'">↑</button><button type="button" data-ra-move="1" data-ra-order-id="'+esc(row.id)+'" aria-label="Ниже: '+esc(row.label)+'">↓</button></span>':'')+'</td>'+view.columns.map((column,index)=>numberCell(row,column,index)).join('')+numberCell(row,{label:'Весь выбранный период'},'total')+'</tr>').join('')+'</tbody>';
  host.replaceChildren(table);
 }
 const graph=document.createElement('details'),caption=document.createElement('summary'),plot=document.createElement('div');
 graph.className='os-report-chart';
 graph.append(caption,plot);host.before(graph);
 graph.addEventListener('toggle',trend);
 function trend(){
  // Keep the table and document links usable when the optional plot is unavailable.
  graph.hidden=!view||!view.sourceCount||!window.ArbatTrends;
  if(graph.hidden){window.ArbatTrends?.clear(plot);return}
  const cash=view.kind==='cash',metric=cash?'net':'result';
  caption.textContent=cash?'Динамика денежного потока':'Динамика результата';
  if(!graph.open)return;
  // Use the matrix cells, including the group/search filters and partial periods.
  const ids=cash?['in','out','net']:['revenue','result'];
  const rows=ids.map(id=>view.rows.find(r=>r.id===id)).filter(Boolean);
  const series=rows.map(row=>({name:row.label,primary:row.id===metric,hue:row.id===metric?'net':row.id==='out'?'out':'in',dashed:row.id==='out'}));
  const dates=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',year:'numeric'});
  const points=view.columns.map((col,colIndex)=>{
   const date=new Date(col.from+'T12:00:00');
   const label=state.granularity==='year'?col.label:state.granularity==='quarter'?col.label.replace(' квартал ',' кв. ’').replace('’20','’'):date.toLocaleDateString('ru-RU',state.granularity==='month'?{month:'short',year:'2-digit'}:{day:'numeric',month:'short'}).replace(/\.| г$/g,'');
   const title=dates.formatRange(date,new Date(col.to+'T12:00:00'));
   return {key:col.id,label,title,values:rows.map(r=>r.cells[colIndex].amount)};
  });
  window.ArbatTrends.draw(plot,{key:'report-'+view.kind+'-'+state.granularity+'-'+view.scope.org,name:caption.textContent,points,series,
   format:model.money,action:p=>(cash?'Чистый поток':'Результат')+' · '+p.title,
   open(point,trigger,i){
    const cell=host.querySelector('[data-ra-row="'+metric+'"][data-ra-column="'+i+'"]');
    if(cell){openSources(cell);detail.chartTrigger=trigger}
   }
  });
 }
 function refreshSources(){
  if(!detail)return;let projected;
  try{projected=projection(detail.scope);if(!projected.rows.some(x=>x.id===detail.rowId))projected=projection({...detail.scope,hideZero:false})}catch(error){$('raSourceRows').textContent=error.message;$('raSourceTotal').textContent='Расчёт недоступен';return}
  const row=projected.rows.find(x=>x.id===detail.rowId),cell=detail.column==='total'?row?.total:row?.cells.find((_,index)=>projected.columns[index].id===detail.columnId),sources=cell?.sources||[];
  $('raSourceTitle').textContent=row?.label||detail.label;$('raSourceScope').textContent=detail.from+' — '+detail.to+' · '+(detail.scope.org||'Весь бизнес')+(detail.scope.groupFilter?' · Отбор: '+(projected.groupOptions.find(x=>x.value===detail.scope.groupFilter)?.label||detail.scope.groupFilter):'');
  $('raSourceTotal').textContent=model.money(cell?.amount||0n);$('raSourceCount').textContent=sources.length+' строк источников';$('raSourceExplanation').textContent=projected.kind==='cash'?'Сумма равна выбранной ячейке. Внутренние переводы показаны отдельно и не входят в чистый денежный поток. При распределении по направлениям показана доля операции.':'Сумма равна выбранной ячейке: доходы со знаком плюс, затраты со знаком минус. НЗП и переклассификации — расчётные строки ядра, они не создают документы.';
  $('raSourceRows').innerHTML=sources.length?sources.map(source=>'<div class="ra-source-row"><div>'+(source.collection&&source.id?'<button type="button" class="ux-text-link" data-ra-open-collection="'+esc(source.collection)+'" data-ra-open-id="'+esc(source.id)+'">'+esc(source.source?.document||source.source?.name||source.source?.payee||source.label)+'</button>':'<strong>'+esc(source.label)+'</strong>')+'<small>'+esc([source.date,source.source?.org||source.org,source.label].filter(Boolean).join(' · '))+'</small>'+(source.allocationStatus?'<small class="ra-allocation">'+esc(source.allocationStatus==='invalid'?'Распределение требует сверки; вся операция без направления. Сумма операции: '+model.money(source.documentAmount):'Доля операции: '+model.money(source.allocatedAmount)+' из '+model.money(source.documentAmount))+'</small>':'')+(source.calculated?'<p>'+esc(source.explanation||'Расчётная переклассификация финансового ядра. Исходный документ не изменяется.')+'</p>':'')+'</div><strong>'+esc(model.money(source.amount))+'</strong></div>').join(''):'<p class="ra-empty">В выбранной ячейке нет исходных операций.</p>';
 }
 function refresh(){
  if(pending)cancelAnimationFrame(pending);pending=0;if(searchTimer)clearTimeout(searchTimer);searchTimer=0;controls();if(!active()){dirty=true;return}
  try{
   view=projection(options());$('raError').hidden=true;
   const selected=state.groupFilter;$('raGroupFilter').innerHTML='<option value="">Все группы</option>'+view.groupOptions.map(x=>'<option value="'+esc(x.value)+'">'+esc(x.label)+'</option>').join('');if(selected&&!view.groupOptions.some(x=>x.value===selected))$('raGroupFilter').add(new Option(selected+' (нет операций)',selected));$('raGroupFilter').value=selected;
   matrix();trend();const totals=kind()==='cash'?[['Поступления',view.totals.income],['Выбытия',view.totals.outgoing],['Чистый поток',view.totals.net]]:[['Выручка без НДС',view.totals.revenue],['Управленческий результат',view.totals.result]];
   $('reportKpis').innerHTML=totals.map(([label,amount])=>'<div class="card"><div class="muted small">'+label+'</div><div class="stat '+(amount<0n?'metric-danger':'')+'">'+esc(model.money(amount))+'</div></div>').join('');
   $('reportHeading').textContent=(kind()==='cash'?'ДДС':'ОПиУ')+' · '+state.from+' — '+state.to;$('reportInfo').textContent=(options().org||'Весь бизнес')+' · Суммы в рублях. Нажмите сумму для перехода к её источникам.';
   $('reportFootnotes').textContent=(kind()==='cash'?'Поступления и выбытия — фактические платежи с НДС. Переводы не увеличивают денежный поток. Доли рассчитываются от поступлений или выбытий выбранного отбора.':'Результат по реализациям и начислениям с предварительным признанием НЗП и внесённым налогом на доход (прибыль). Доли рассчитываются от положительной выручки выбранного отбора; при нулевой или отрицательной базе доля не показывается.')+' Поиск и отбор группы меняют суммы и источники. Пустые периоды означают отсутствие записей, полнота учёта не подтверждена.'+(view.issues.length?' Требуют сверки: '+view.issues.length+'.':'')+(kind()==='pnl'&&view.issues.some(issue=>issue.code==='mixed-sale-service-wip-basis-unassigned'||issue.details?.includes('mixed-sale-service-wip-basis-unassigned'))?' Требует сверки: разделение выручки продажи и монтажа.':'');
   $('raCount').textContent=view.sourceCount+' строк источников';empty.hidden=view.sourceCount>0;empty.textContent='По выбранным условиям нет операций. Измените даты, организацию или отбор.';
   $('reportCsv').onclick=exportCsv;refreshSources();dirty=false;
  }catch(error){view=null;trend();host.replaceChildren();$('reportKpis').replaceChildren();$('raError').hidden=false;$('raError').textContent=error.message||'Не удалось рассчитать отчёт';$('raCount').textContent='';empty.hidden=true;refreshSources();dirty=false}finally{host.setAttribute('aria-busy','false')}
 }
 function queue(){dirty=true;controls();if(!active())return;host.setAttribute('aria-busy','true');if(!pending)pending=requestAnimationFrame(refresh)}
 function exportCsv(){if(!view)return;const url=URL.createObjectURL(new Blob([model.csv(view,core)],{type:'text/csv;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download='ARBAT_'+view.kind+'_'+state.from+'_'+state.to+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 function openSources(button){const row=view?.rows.find(x=>x.id===button.dataset.raRow);if(!row)return;const index=button.dataset.raColumn,column=index==='total'?null:view.columns[Number(index)];detail={scope:{...view.scope},rowId:row.id,label:row.label,column:index,columnId:column?.id,from:column?.from||state.from,to:column?.to||state.to,trigger:button};panel.hidden=false;refreshSources();$('raSourceTitle').focus({preventScroll:true});panel.scrollIntoView({block:'nearest',behavior:'instant'})}
 function sourceScopeKey(scope){return JSON.stringify([scope?.kind,scope?.org||'',scope?.from,scope?.to,scope?.granularity,scope?.groupBy,scope?.groupFilter||'',scope?.search||'',!!scope?.hideZero,!!scope?.hideTransfers])}
 $('raSourceBack').onclick=()=>{const saved=detail;detail=null;panel.hidden=true;const sameScope=saved&&view&&sourceScopeKey(saved.scope)===sourceScopeKey(view.scope),current=sameScope?[...host.querySelectorAll('[data-ra-row][data-ra-column]')].find(button=>button.dataset.raRow===saved.rowId&&button.dataset.raColumn===saved.column):null;if(sameScope&&saved.chartTrigger?.isConnected)saved.chartTrigger.focus();else if(current)current.focus({preventScroll:true});else{const heading=$('reportHeading')||host;heading.tabIndex=-1;heading.focus()}};
 host.addEventListener('click',event=>{const cell=event.target.closest('[data-ra-column]');if(cell){openSources(cell);return}const button=event.target.closest('[data-ra-move]');if(!button||!view)return;const position=view.rows.findIndex(x=>x.id===button.dataset.raOrderId);let first=position,last=position;while(first>0&&view.rows[first-1].groupKey)first--;while(last+1<view.rows.length&&view.rows[last+1].groupKey)last++;const movable=view.rows.slice(first,last+1),index=position-first,next=index+Number(button.dataset.raMove);if(next<0||next>=movable.length)return;[movable[index],movable[next]]=[movable[next],movable[index]];const ids=view.rows.filter(x=>x.groupKey).map(x=>x.id),members=new Set(movable.map(x=>x.id));let cursor=0;state.orders[kind()+':'+state.groupBy]=ids.map(id=>members.has(id)?movable[cursor++].id:id);persist();refresh()});
 panel.addEventListener('click',event=>{const button=event.target.closest('[data-ra-open-collection]');if(!button)return;const collection=button.dataset.raOpenCollection,id=button.dataset.raOpenId;if(collection==='taxPnl')window.ArbatTaxPnlUI?.openDocument(id);else if(collection==='workActs'){if(typeof openWorkEdit==='function')openWorkEdit('act',id)}else if(typeof openRecord==='function')openRecord(collection,id)});
 for(const [key,id] of Object.entries(fields))$(id).addEventListener(key==='search'?'input':'change',()=>{state[key]=$(id).type==='checkbox'?$(id).checked:$(id).value;if(key==='groupBy')state.groupFilter='';persist();if(key==='search'){if(searchTimer)clearTimeout(searchTimer);host.setAttribute('aria-busy','true');searchTimer=setTimeout(()=>{searchTimer=0;queue()},180)}else refresh()});
 $('raReset').onclick=()=>{state.groupFilter='';state.search='';persist();refresh()};
 $('reportType').addEventListener('change',()=>{if(kind()!==lastKind){lastKind=kind();state.groupBy=kind()==='cash'?'article':'category';state.groupFilter='';state.search=''}persist();queue()});
 $('reportYear').addEventListener('change',()=>{lastYear=year();state.from=lastYear+'-01-01';state.to=lastYear+'-12-31';persist();queue()});$('orgFilter')?.addEventListener('change',queue);
 // Observe legacy table replacement only. Preferences, source buttons and our own table never trigger a render loop.
 new MutationObserver(records=>{if(records.some(record=>[...record.addedNodes].some(node=>node.nodeType===1&&node.isConnected&&(node.matches('table:not([data-ra-matrix])')||node.querySelector('table:not([data-ra-matrix])')))))queue()}).observe(host,{childList:true,subtree:true});
 const originalRender=window.render;if(typeof originalRender==='function')window.render=function(){const result=originalRender.apply(this,arguments);invalidate();return result};
 document.addEventListener('arbat:navigate',()=>{if(active()&&dirty)queue()});new MutationObserver(()=>{if(active()&&dirty)queue()}).observe(section,{attributes:true,attributeFilter:['class']});
 // Native render and external-update listeners share one frame. Every source
 // change invalidates the cache immediately; only their final revision is read.
 for(const event of ['arbat:cloud-update','arbat-warehouse-changed','storage'])window.addEventListener(event,invalidate);
 window.addEventListener('arbat:identity',event=>{const key='arbat-report-analysis-v1:'+String(event.detail?.user_id||window.abIdentity?.user_id||'local');if(key===storageKey)return;if(searchTimer)clearTimeout(searchTimer);searchTimer=0;storageKey=key;state=loadPreferences(storageKey);lastKind=kind();lastYear=year();detail=null;panel.hidden=true;controls();invalidate()});
 window.ArbatReportAnalysisUI=Object.freeze({refresh:invalidate,getSnapshot:()=>view});controls();queue();
})();
