/* Local browser only, using production forms and disposable financial fixtures. */
const test=require('node:test'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
const {chromium,webkit}=require('playwright'),root=path.resolve(__dirname,'..');
test('fractional warehouse document chain conserves source kopecks in native balances, journal, expense and project actual',{timeout:180000},async()=>{
 const server=http.createServer(async(req,res)=>{try{const pathname=new URL(req.url,'http://localhost').pathname,file=path.resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));if(!file.startsWith(root+path.sep))throw Error('Path');res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(await fs.readFile(file))}catch{res.writeHead(404);res.end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 try{for(const engine of(process.env.ARBAT_BROWSER==='chromium'?[chromium]:[chromium,webkit])){const browser=await engine.launch();try{for(const width of[390,1440]){const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage(),errors=[];page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(u.pathname==='/app/auth.js')return r.fulfill({contentType:'text/javascript',body:'document.body.classList.add("ab-ready")'});if(['/app/sync.js','/app/profile.js'].includes(u.pathname))return r.fulfill({contentType:'text/javascript',body:''});return r.continue()});
 await context.addInitScript(()=>{if(localStorage.getItem('audit-warehouse-seeded'))return;const org='АИР-КЛИМАТ',state=Object.fromEntries(['cash','costs','crews','deals','labor','people','wallets','articles','calendar','expenses','workActs','materials','workBatches','costArticles','priceCatalog','priceHistory','priceImports','realizations','counterparties','employeeEvents','crewSettlements','pnlArticles'].map(k=>[k,[]]));state.deals=[{_id:'p',name:'Дробные материалы',org,order1c:'WH-CENTS',contractTotal:1000,vatRate:0}];state.dealPlans={};localStorage.setItem('arbat-finance-demo-live',JSON.stringify(state));localStorage.setItem('arbat-warehouse-v1',JSON.stringify({items:[{id:'a',name:'Дробная труба',unit:'м',min:0}],places:[{id:'w',name:'Склад',org,type:'warehouse'},{id:'c',name:'Бригада',org,type:'crew'}],moves:[{id:'r',n:1,date:'2026-10-01',kind:'receipt',org,itemId:'a',to:'w',qty:3,price:10.01,documentId:'UPD-CENTS'}],projectIssues:[],plans:[],imports:[],folders:[]}));localStorage.setItem('audit-warehouse-seeded','1')});
 try{await page.goto(origin+'/app/');await page.waitForFunction(()=>typeof window.arbatNavigate==='function'&&typeof window.arbatFifo==='function');
 const select=(selector,value)=>page.locator(selector).selectOption(value,{force:true});
 async function document(kind,from,to,q,note){
  // Stay on the receipt screen between successive entries. The summary rebuilds this toolbar.
  const create=page.locator('#arbatWarehouseIntro').getByRole('button',{name:/Оформить приход/i});
  if(!await create.isVisible())await page.evaluate(()=>arbatNavigate('materials:receipt'));
  await create.scrollIntoViewIfNeeded();
  await create.click();
  const dialog=page.locator('#whDialog.open');
  await dialog.waitFor();
  await select('#whDlgForm [name=kind]',kind);
  if(from)await select('#whDlgForm [name=from]',from);
  if(to)await select('#whDlgForm [name=to]',to);
  if(kind==='consume')await select('#whDlgForm [name=dealId]','p');
  // Record the movements in the same month as the receipt and WIP assertion.
  await dialog.locator('[name=date]').fill('2026-10-28');
  await select('#whDlgForm [data-line-item]','a');
  await dialog.locator('[data-line-qty]').fill(String(q));
  await dialog.locator('[name=note]').fill(note);
  await dialog.locator('button[type=submit]').click();
  await dialog.waitFor({state:'hidden'});
 }
 await document('consume','w','',.5,'Первый расход');
 assert.match(await page.locator('#whBalances').innerText(),/25,02/,'native balance must show residual kopecks');assert.match(await page.locator('#whSummary').innerText(),/25,02/);
 await page.evaluate(()=>arbatNavigate('materials:summary'));assert.match(await page.locator('#warehouseWorkspaceHost').innerText(),/25,02/);
 await document('transfer','w','c',1.5,'Пополнение бригады');await document('return','c','w',.5,'Частичный возврат');await document('consume','c','',1,'Расход бригады');await document('consume','w','',1.5,'Окончательный расход');
 const actual=await page.evaluate(()=>{const w=JSON.parse(localStorage.getItem('arbat-warehouse-v1')),f=JSON.parse(localStorage.getItem('arbat-finance-demo-live')),fifo=arbatFifo(w),core=ArbatFinanceCore,key=core.dealKey(f.deals[0]),data={...f,warehouse:w,fifo},owner=core.ownerWarehouseSnapshot(w,fifo),project=core.projectSnapshot(data,f.deals[0],key),wip=core.projectWipSnapshot(data,f.deals[0],key,'2026-10');return {expenses:f.expenses.map(e=>Math.round(e.amount*100)),ids:f.expenses.map(e=>e.warehouseMoveId),sourceIds:w.moves.filter(m=>m.kind==='consume').map(m=>m.id),stock:String(owner.totalValue),cost:String(project.cost),wip:String(wip.wip),warnings:fifo.warnings,parts:w.moves.filter(m=>m.kind==='consume').map(m=>fifo.byMove[m.id].parts.map(p=>p.source)),audit:arbatAudit(w,f).errors}});
 assert.deepEqual(actual.expenses,[501,1001,1501]);assert.deepEqual(actual.ids,actual.sourceIds);assert.equal(actual.stock,'0');assert.equal(actual.cost,'3003');assert.equal(actual.wip,'3003');assert.equal(actual.audit,0);assert.deepEqual(actual.warnings,[]);assert.deepEqual(actual.parts,[['r'],['r'],['r','r']]);
 await page.reload();await page.waitForFunction(()=>typeof window.arbatFifo==='function');const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('arbat-finance-demo-live')).expenses.map(e=>Math.round(e.amount*100)));assert.deepEqual(saved,[501,1001,1501]);
 // The external XLSX decoder is replaced with a deterministic workbook; the
 // production parser, review DOM, confirmation, hash and commit remain real.
 await page.evaluate(()=>{window.XLSX={read:()=>({SheetNames:['Invoice'],Sheets:{Invoice:{}}}),utils:{sheet_to_json:()=>[['Наименование','Количество','Ед изм','Цена','Сумма'],['Импорт НДС',2,'м',100,244],['Округление УПД',3,'м',33.33,100]]}};arbatNavigate('materials:receipt')});
 await select('#whImportMode','receipt');await select('#whImportPlace','w');await page.locator('#whImportDate').fill('2026-10-02');await page.locator('#whImportFile').setInputFiles({name:'audit-gross.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from('deterministic-warehouse-invoice-decoder-fixture')});await page.locator('#whAnalyze').click();await page.waitForFunction(()=>document.getElementById('whImportStatus').textContent.includes('Распознано 2'));
 assert.equal(await page.locator('#whImportRows [data-k=price]').first().inputValue(),'122');await page.locator('#whImportCommit').click();await page.locator('.ft-confirm-dialog [data-popup-action=confirm]').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('arbat-warehouse-v1')).imports.length===1);
 const imported=await page.evaluate(()=>{const w=JSON.parse(localStorage.getItem('arbat-warehouse-v1')),f=JSON.parse(localStorage.getItem('arbat-finance-demo-live')),fifo=arbatFifo(w),moves=w.moves.filter(m=>m.importId),doc=ArbatPayables.snapshot(f,w).documents.find(d=>d.sources.some(m=>m.importId));return {gross:moves.map(m=>m.amountGross),total:String(doc.total),stock:String(ArbatFinanceCore.ownerWarehouseSnapshot(w,fifo).totalValue),ids:moves.map(m=>[m.documentId,m.importId,m.documentLine,m.documentLines]),metadata:moves.map(m=>[m.vatRate,m.vatDeductible]),expenseTotal:f.expenses.reduce((n,e)=>n+Math.round(e.amount*100),0)}});
 assert.deepEqual(imported.gross,[244,100]);assert.equal(imported.total,'34400');assert.equal(imported.stock,'34400');assert.equal(imported.expenseTotal,3003);assert.equal(imported.ids[0][0],imported.ids[0][1]);assert.equal(imported.ids[1][0],imported.ids[0][0]);assert.deepEqual(imported.ids.map(x=>x.slice(2)),[[1,2],[2,2]]);assert.deepEqual(imported.metadata,[[undefined,undefined],[undefined,undefined]]);
 await page.locator('#whAnalyze').click();await page.waitForFunction(()=>document.getElementById('whImportStatus').textContent.includes('Повторный импорт заблокирован'));assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('arbat-warehouse-v1')).imports.length),1);
 assert.deepEqual(errors,[]);await fs.mkdir(path.join(root,'test-results'),{recursive:true});await page.screenshot({path:path.join(root,'test-results',`warehouse-audit-cents-${engine.name()}-${width}.png`),fullPage:true});
 }finally{await context.close()}}}finally{await browser.close()}}}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
});
