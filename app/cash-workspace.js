/* Read-only DDS workspace. Native rows, row IDs, editors and bulk controls stay in place. */
(()=>{
 'use strict';
 const section=document.getElementById('cash'),table=document.getElementById('cashTable'),model=window.ArbatCashWorkspace,core=window.ArbatFinanceCore;
 if(!section||!table||!model||!core)return;const card=table.closest('.card');if(!card)return;
 const $=id=>document.getElementById(id),esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=amount=>{const [whole,fraction]=core.rubles(amount).split('.');return whole.replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f')+','+fraction+' ₽'};
 const today=()=>new Date().toISOString().slice(0,10),defaults=()=>({mode:'month',reference:today(),from:'',to:'',type:'all',search:'',articleId:'',walletId:'',partyId:'',projectKey:'',day:'',groupBy:'date',chart:'expanded'});
 const storageKey=()=> 'arbat-cash-workspace-v1:'+String(window.abIdentity?.user_id||window.abIdentity?.id||window.abIdentity?.email||'local');
 let state=defaults(),frame=0,synchronizing=false;let pinTargets=[];function updatePins(){const amount=table.querySelector('thead [data-cash-amount]'),party=table.querySelector('thead [data-cash-party]'),amountFirst=amount&&party&&Number(getComputedStyle(amount).order)<Number(getComputedStyle(party).order);for(const [key,value] of [['--cash-pinned-amount-right',amountFirst?party?.getBoundingClientRect().width||0:0],['--cash-pinned-party-right',amountFirst?0:amount?.getBoundingClientRect().width||0]])if(table.style.getPropertyValue(key)!==value+'px')table.style.setProperty(key,value+'px')}
 const pinObserver=new ResizeObserver(updatePins);function load(){try{const saved=JSON.parse(localStorage.getItem(storageKey())||'{}');state={...defaults(),...Object.fromEntries(Object.entries(saved).filter(([key,value])=>key in defaults()&&typeof value==='string'))}}catch{state=defaults()}}
 load();const persist=()=>{try{localStorage.setItem(storageKey(),JSON.stringify(state))}catch{}};
 card.classList.add('corporate-cash-ledger');const root=document.createElement('div');root.id='cashWorkspace';root.className='cash-workspace';
 root.innerHTML='<div class="cash-workspace-heading"><div><h2>Денежный поток</h2><p id="cashWorkspaceScope"></p></div><div class="cash-workspace-actions"><button type="button" class="primary" data-cash-create="in">+ Поступление</button><button type="button" data-cash-create="out">− Расход</button><button type="button" data-cash-create="transfer">Перевод</button></div></div>'+
  '<div class="cash-workspace-query"><label>Период<select id="cashPeriodMode"><option value="month">Месяц</option><option value="quarter">Квартал</option><option value="year">Год</option><option value="range">Выбрать даты</option><option value="all">За всё время</option></select></label><label data-cash-reference>На дату<input id="cashPeriodReference" type="date"></label><label data-cash-range hidden>С<input id="cashPeriodFrom" type="date"></label><label data-cash-range hidden>По<input id="cashPeriodTo" type="date"></label><label class="cash-workspace-search">Поиск по операциям<input id="cashWorkspaceSearch" type="search" autocomplete="off" placeholder="Контрагент, статья, сумма…"></label></div>'+
  '<div class="cash-workspace-filterline"><div class="cash-workspace-types" role="group" aria-label="Тип денежной операции"><button type="button" data-cash-type="all">Все операции</button><button type="button" data-cash-type="in">Поступления</button><button type="button" data-cash-type="out">Расходы</button><button type="button" data-cash-type="transfer">Переводы</button></div><details class="cash-workspace-more"><summary>Фильтры <span id="cashWorkspaceFilterCount"></span></summary><div class="cash-workspace-dimensions"><label>Статья ДДС<select id="cashWorkspaceArticle"></select></label><label>Счёт или касса<select id="cashWorkspaceWallet"></select></label><label>Контрагент или сотрудник<select id="cashWorkspaceParty"></select></label><label>Сделка<select id="cashWorkspaceProject"></select></label></div></details><button type="button" id="cashWorkspaceReset">Сбросить фильтры</button></div>'+
  '<div class="cash-workspace-result"><span id="cashWorkspaceCount" role="status"></span><button type="button" id="cashWorkspaceDay" hidden></button></div><div id="cashWorkspaceTotals" class="cash-workspace-totals"></div>'+
  '<div class="cash-workspace-analytics"><div class="cash-workspace-charthead"><h3>Структура операций</h3><label>Группировка<select id="cashWorkspaceGroup"><option value="date">По дням</option><option value="month">По месяцам</option><option value="article">По статьям</option><option value="wallet">По счетам списания</option><option value="party">По контрагентам</option></select></label></div><div class="cash-workspace-legend"><span class="cash-series-in">Поступления</span><span class="cash-series-out">Расходы</span><span class="cash-series-transfer">Переводы отдельно</span></div><div id="cashWorkspaceChart" class="cash-workspace-chart" aria-label="Суммы по группам операций"></div><p class="cash-workspace-chartnote">Нажмите на группу, чтобы отобрать операции. Внутренние переводы не входят в денежный поток.</p></div>';
 card.prepend(root);root.querySelector('.cash-workspace-filterline').append(root.querySelector('.cash-workspace-result'));const toggleChart=document.createElement('button');toggleChart.type='button';toggleChart.id='cashWorkspaceToggleChart';toggleChart.setAttribute('aria-controls','cashWorkspaceChart');root.querySelector('.cash-workspace-charthead h3').after(toggleChart);toggleChart.onclick=()=>{state.chart=state.chart==='collapsed'?'expanded':'collapsed';persist();render()};const empty=document.createElement('div');empty.id='cashWorkspaceEmpty';empty.className='cash-workspace-empty';empty.hidden=true;empty.setAttribute('role','status');table.after(empty);
 const registry=$('cashExceptions'),registryCard=registry?.closest('.card');if(registryCard){registryCard.classList.add('cash-workspace-exceptions');const details=document.createElement('details'),summary=document.createElement('summary'),heading=registryCard.querySelector(':scope > h2'),badge=document.createElement('span'),scope=document.createElement('small');details.className='cash-workspace-exception-details';if(heading){heading.textContent='Проверки платежей';summary.append(heading)}badge.className='cash-exception-count';scope.textContent='Все организации · за всё время';summary.append(badge,scope);details.append(summary,...registryCard.childNodes);registryCard.append(details);const note=details.querySelector('p');if(note)note.textContent='Общий контроль данных по всем организациям за всё время. Фильтры журнала не ограничивают этот реестр. Ни одна операция не исправляется автоматически.';const refreshCount=()=>{badge.textContent=[...registry.querySelectorAll('tbody tr')].filter(row=>!row.querySelector('[colspan]')).length+' проверок'};new MutationObserver(refreshCount).observe(registry,{childList:true,subtree:true});refreshCount()}
 const legacyToolbar=section.querySelector(':scope > .ui-page-toolbar');if(legacyToolbar){legacyToolbar.classList.add('cash-workspace-legacy-toolbar');const buttons=[...legacyToolbar.querySelectorAll('.ui-toolbar-actions > button')];for(const button of buttons.slice(1))root.querySelector('.cash-workspace-actions').append(button)}
 const fields={mode:'cashPeriodMode',reference:'cashPeriodReference',from:'cashPeriodFrom',to:'cashPeriodTo',search:'cashWorkspaceSearch',articleId:'cashWorkspaceArticle',walletId:'cashWorkspaceWallet',partyId:'cashWorkspaceParty',projectKey:'cashWorkspaceProject',groupBy:'cashWorkspaceGroup'};
 function syncValue(element,value){if(element.value===value)return;element.value=value;if(element.tagName==='SELECT'){synchronizing=true;element.dispatchEvent(new Event('change',{bubbles:true}));synchronizing=false}}
 function controls(){for(const [key,id] of Object.entries(fields))syncValue($(id),state[key]);for(const button of root.querySelectorAll('[data-cash-type]')){const active=button.dataset.cashType===state.type;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active))}root.querySelector('[data-cash-reference]').hidden=['all','range'].includes(state.mode);for(const label of root.querySelectorAll('[data-cash-range]'))label.hidden=state.mode!=='range'}
 function updateOptions(id,options,value,label){const element=$(id),items=[{id:'',label},...options];if(value&&!items.some(item=>item.id===value))items.push({id:value,label:element.selectedOptions[0]?.value===value?element.selectedOptions[0].textContent:'Выбранное значение недоступно'});const markup=items.map(item=>'<option value="'+esc(item.id)+'">'+esc(item.label)+'</option>').join('');if(element.innerHTML!==markup)element.innerHTML=markup;syncValue(element,value)}
 let columnLabels=[],excludedIds=new Set();
 table.addEventListener('arbat:journal-filter',event=>{
  const next=event.detail;
  if(!next.labels.length&&!columnLabels.length)return;
  if(next.labels.length===columnLabels.length&&next.labels.every((s,i)=>s===columnLabels[i])&&
     next.excluded.length===excludedIds.size&&next.excluded.every(id=>excludedIds.has(id)))return;
  columnLabels=next.labels;excludedIds=new Set(next.excluded);render();
 });
 const magnitude=value=>value<0n?-value:value;
 function drawChart(view){
  const chart=$('cashWorkspaceChart'),groups=view.groups,max=groups.reduce((n,group)=>{const total=magnitude(group.totals.income)+magnitude(group.totals.outgoing)+magnitude(group.totals.transfers);return total>n?total:n},0n);
  const timeline=state.groupBy==='date'||state.groupBy==='month';
  const plottable=timeline&&view.complete&&groups.length>0;
  if(!plottable)window.ArbatTrends.clear(chart);
  root.querySelector('.cash-workspace-legend').hidden=!!plottable;
  root.querySelector('.cash-workspace-chartnote').hidden=!!plottable;
  root.querySelector('.cash-workspace-charthead h3').textContent=timeline?(state.groupBy==='date'?'Дни с операциями':'Месяцы с операциями'):'Структура операций';
  Object.assign(chart.dataset,{income:view.complete?String(view.totals.income):'',outgoing:view.complete?String(view.totals.outgoing):'',transfers:view.complete?String(view.totals.transfers):'',count:String(view.rows.length)});if(!view.complete){chart.innerHTML='<p class="cash-workspace-nochart">'+esc(view.error||'Для построения графика исправьте некорректные суммы и типы операций.')+'</p>';return}
  if(plottable){
   const monthly=state.groupBy==='month';
   const formatDate=new Intl.DateTimeFormat('ru-RU',monthly?{year:'2-digit',month:'short'}:{day:'numeric',month:'short'});
   const points=groups.map(group=>{
    const d=new Date(group.key+(monthly?'-01':'')+'T12:00:00'),valid=Number.isFinite(d.getTime());
    const title=valid?d.toLocaleDateString('ru-RU',{...(monthly?{}:{day:'numeric'}),month:'long',year:'numeric'}):'Без даты';
    return {key:group.key,label:valid?formatDate.format(d).replace(/\.| г$/g,''):'—',title,disabled:!valid,
     values:[group.totals.income,group.totals.outgoing,group.totals.net],note:'Операций '+group.count+(group.totals.transfers?' · Переводы отдельно '+money(group.totals.transfers):'')};
   });
   window.ArbatTrends.draw(chart,{
    key:'journal-'+state.groupBy,name:'Движение денег по выбранным операциям',points,format:money,compact:true,smooth:false,latest:true,
    series:[{name:'Поступления',hue:'in'},{name:'Расходы',hue:'out',dashed:true},{name:'Чистый поток',hue:'net',id:'net',primary:true}],
    action:point=>'Показать за '+point.title,
    describeAction(button,point){button.dataset.cashGroupKey=point.key}
   });
   return;
  }
  chart.innerHTML=groups.length?groups.map(group=>{
   const parts=[['income','in','Поступления'],['outgoing','out','Расходы'],['transfers','transfer','Переводы']],caption=parts.filter(([key])=>group.totals[key]!==0n).map(([key,,label])=>label+': '+money(group.totals[key])).join(' · ')||'Сумма: '+money(0n);
   return '<button type="button" class="cash-workspace-group" data-cash-group-key="'+esc(group.key)+'" title="'+esc(group.label+' · '+caption)+'" aria-label="'+esc(group.label+'. '+caption+'. Операций: '+group.count+'. Отобрать операции')+'"><span class="cash-workspace-group-label">'+esc(group.label)+'<small>'+group.count+' оп.</small></span><span class="cash-workspace-bars" aria-hidden="true">'+parts.map(([key,series])=>'<i class="cash-bar-'+series+'" style="width:'+(max?Number(magnitude(group.totals[key])*10000n/max)/100:0)+'%"></i>').join('')+'</span><span class="cash-workspace-group-values">'+parts.filter(([key])=>group.totals[key]!==0n).map(([key,series])=>'<span class="cash-series-'+series+'">'+esc(money(group.totals[key]))+'</span>').join('')+(parts.every(([key])=>group.totals[key]===0n)?esc(money(0n)):'')+'</span></button>';
  }).join(''):'<p class="cash-workspace-nochart">'+esc(view.error||'За выбранный период и фильтры операций нет.')+'</p>';
 }
 function nativeRows(view){
  const shown=new Set(view.rows.map(row=>String(row._id||row.id))),source=new Map((typeof db==='object'?db.cash||[]:[]).map(row=>[String(row._id||row.id),row])),head=table.querySelector('thead tr');
  const headers=head?[...head.cells]:[],amountIndex=headers.findIndex(cell=>(cell.dataset.tpLabel||cell.textContent).trim()==='Сумма'),partyIndex=headers.findIndex(cell=>/^Контрагент/.test((cell.dataset.tpLabel||cell.textContent).trim()));if(amountIndex>=0)head.cells[amountIndex].dataset.cashAmount='';if(partyIndex>=0)head.cells[partyIndex].dataset.cashParty='';const targets=[amountIndex,partyIndex].filter(index=>index>=0).map(index=>head.cells[index]);if(targets.length!==pinTargets.length||targets.some((cell,index)=>cell!==pinTargets[index])){pinObserver.disconnect();for(const cell of targets)pinObserver.observe(cell);pinTargets=targets}updatePins();
  for(const row of table.querySelectorAll('tbody tr')){
   const id=row.dataset.arbatId;if(!id){if(row.querySelector('td[colspan]')&&!row.hidden)row.hidden=true;continue}const hidden=!shown.has(id);if(row.hidden!==hidden)row.hidden=hidden;
   if(partyIndex>=0&&row.cells[partyIndex])row.cells[partyIndex].dataset.cashParty='';const cell=row.cells[amountIndex],record=source.get(id);if(!cell||!record)continue;cell.dataset.cashAmount='';let value;try{value=money(core.cents(record.amount||0))}catch{value='Требует сверки'}const content=cell.querySelector('.cell-text')||cell;if(content.textContent!==value)content.textContent=value;cell.title=value;
  }
 }
 function render(){
  frame=0;const source=typeof db==='object'?db:{cash:[]},org=$('orgFilter')?.value||'';let bounds,error='';try{bounds=core.ownerPeriodBounds(state.mode,state.reference,state.from,state.to)}catch{bounds={from:'',to:''};error=state.mode==='range'?(state.from&&state.to?'Дата начала не может быть позже даты окончания.':'Укажите обе даты периода.'):'Укажите дату для расчёта периода.'}
  const query={...state,...bounds,org,excludedIds};let view=model.snapshot(error?{...source,cash:[]}:source,query);if(error){view.error=error;view.complete=false}
  updateOptions('cashWorkspaceArticle',view.options.article,state.articleId,'Все статьи');updateOptions('cashWorkspaceWallet',view.options.wallet,state.walletId,'Все счета и кассы');updateOptions('cashWorkspaceParty',view.options.party,state.partyId,'Все контрагенты');updateOptions('cashWorkspaceProject',view.options.project,state.projectKey,'Все сделки');controls();
  $('cashWorkspaceScope').textContent=(org||'Все организации')+' · '+(error?'Проверьте выбранные даты':bounds.from?bounds.from+' — '+bounds.to:'За всё время')+(state.projectKey?' · По сделке показаны полные суммы операций, включая распределённые.':'');
  $('cashWorkspaceCount').classList.toggle('os-invalid-range',!!view.error);
  const status=$('cashWorkspaceCount').parentElement;
  // Keep the result count with the filters. Only a date error needs its own row.
  if(view.error){
   const queryBar=root.querySelector('.cash-workspace-query');
   if(queryBar.nextElementSibling!==status)queryBar.after(status);
  }else{
   const filterBar=root.querySelector('.cash-workspace-filterline');
   if(status.parentElement!==filterBar)filterBar.append(status);
  }
  for(const id of ['cashPeriodFrom','cashPeriodTo','cashPeriodReference']){
   const input=$(id);
   if(view.error&&!input.closest('[hidden]')){
    input.setAttribute('aria-invalid','true');input.setAttribute('aria-describedby','cashWorkspaceCount');
   }else if(input.getAttribute('aria-describedby')==='cashWorkspaceCount'){
    input.removeAttribute('aria-invalid');input.removeAttribute('aria-describedby');
   }
  }
  $('cashWorkspaceCount').textContent=view.error||'Показано '+view.rows.length+' из '+view.scopeCount+' операций'+(columnLabels.length?' · '+columnLabels.join(' · '):'');const active=['articleId','walletId','partyId','projectKey'].filter(key=>state[key]).length;$('cashWorkspaceFilterCount').textContent=active?'('+active+')':'';
  const day=$('cashWorkspaceDay');day.hidden=!state.day;day.textContent='Дата: '+state.day+' ×';const collapsed=state.chart==='collapsed';root.querySelector('.cash-workspace-analytics').classList.toggle('cash-chart-collapsed',collapsed);toggleChart.textContent=collapsed?'Показать график':'Скрыть график';toggleChart.setAttribute('aria-expanded',String(!collapsed));
  $('cashWorkspaceTotals').innerHTML=[['income','Поступления'],['outgoing','Расходы'],['net','Денежный поток'],['transfers','Внутренние переводы']].map(([key,label])=>'<div class="cash-workspace-total cash-total-'+key+'"><span>'+label+'</span><strong data-cash-total="'+key+'" data-cents="'+(view.complete?view.totals[key]:'')+'">'+esc(view.complete?money(view.totals[key]):view.error?'Проверьте период':'Требует сверки')+'</strong>'+(key==='net'?'<small>Поступления − расходы</small>':key==='transfers'?'<small>Справочно, вне потока</small>':'')+'</div>').join('');
  drawChart(view);nativeRows(view);empty.hidden=view.rows.length>0;empty.textContent=view.error||'Нет операций по выбранным условиям. Измените период или сбросьте фильтры.';
  if(view.issues.length){const notice=document.createElement('p');notice.className='cash-workspace-issue';notice.textContent='В '+view.issues.length+' операциях некорректная сумма или тип. Итоги требуют сверки с документами.';$('cashWorkspaceTotals').append(notice)}
 }
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(render)};
 // Native renders replace the journal with unfiltered source rows. Complete the
 // active cash projection in the same turn so no caller sees mixed scopes.
 const refresh=()=>section.classList.contains('active')?render():schedule(),sourceRender=window.render;
 if(typeof sourceRender==='function')window.render=function(...args){const result=sourceRender.apply(this,args);refresh();return result};
 for(const [key,id] of Object.entries(fields))$(id).addEventListener(key==='search'?'input':'change',()=>{if(synchronizing)return;state[key]=$(id).value;if(key==='mode'&&state.mode==='range'&&(!state.from||!state.to)){const bounds=core.ownerPeriodBounds('month',state.reference||today());state.from=bounds.from;state.to=bounds.to}if(['mode','reference','from','to','groupBy'].includes(key))state.day='';persist();render()});
 root.addEventListener('click',event=>{const create=event.target.closest('[data-cash-create]');if(create){const values={type:create.dataset.cashCreate};const org=$('orgFilter')?.value;if(org)values.org=org;window.dispatchEvent(new CustomEvent('arbat:open-document',{detail:{formId:'cashForm',values,trigger:create}}));return}const type=event.target.closest('[data-cash-type]');if(type){state.type=type.dataset.cashType;persist();render();return}const group=event.target.closest('[data-cash-group-key]');if(group){const key=group.dataset.cashGroupKey;if(state.groupBy==='article')state.articleId=key;else if(state.groupBy==='wallet')state.walletId=key;else if(state.groupBy==='party')state.partyId=key;else if(state.groupBy==='month'){state.mode='month';state.reference=key+'-01';state.day=''}else state.day=key;persist();render();const back=$('cashWorkspaceDay');if(!back.hidden)back.focus({preventScroll:true});else $('cashWorkspaceReset').focus({preventScroll:true});table.scrollIntoView({block:'nearest'})}});
 $('cashWorkspaceReset').onclick=()=>{table.dispatchEvent(new Event('arbat:clear-journal-filter'));for(const key of ['search','articleId','walletId','partyId','projectKey','day'])state[key]='';state.type='all';persist();render()};$('cashWorkspaceDay').onclick=()=>{state.day='';persist();render()};
 new MutationObserver(schedule).observe(table,{childList:true,subtree:true});new MutationObserver(updatePins).observe(table,{attributes:true,subtree:true,attributeFilter:['class','style']});$('orgFilter')?.addEventListener('change',refresh);window.addEventListener('arbat:cloud-update',schedule);window.addEventListener('arbat:identity',()=>{load();schedule()});
 for(const name of ['type','org','walletId'])$('cashForm')?.elements.namedItem(name)?.addEventListener('change',refresh);
 document.addEventListener('arbat:navigate',event=>{if(event.detail?.section==='cash')render()});
 window.arbatRenderCashWorkspace=render;render();
})();
