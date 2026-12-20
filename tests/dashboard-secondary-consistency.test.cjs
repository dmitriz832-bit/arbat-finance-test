const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dashboard=fs.readFileSync(path.join(__dirname,'../app/dashboard.js'),'utf8');
test('executive financial and direction snapshot follows owner period selection',()=>{
 assert.match(dashboard,/financial=core\.ownerPeriodSnapshot\(wipData,bounds,org\)/);
 assert.match(dashboard,/selected=core\.ownerPeriodSnapshot\(wipData,bounds,org\)/);
 assert.match(dashboard,/ownerPeriodFrom/);
 assert.match(dashboard,/ownerPeriodTo/);
});
test('executive wallet total uses consolidation rather than counting shared wallet again',()=>{
 assert.match(dashboard,/core\.walletConsolidation\(db\.wallets\|\|\[\],db\.cash\|\|\[\]\)/);
 assert.match(dashboard,/walletMoney\.total/);
 assert.match(dashboard,/walletRows\(org,walletMoney\)/);
 assert.doesNotMatch(dashboard,/core\.walletBalance\(/);
});
test('executive cash KPI never calls an unreconciled balance confirmed',()=>{
 assert.match(dashboard,/cashCertified:unverified===0&&unreconciled===0/);
 assert.match(dashboard,/Расчётно — требуется сверка/);
 assert.match(dashboard,/Денежные остатки не подтверждены/);
 assert.match(dashboard,/label='Деньги не сверены'/);
});
test('executive result discloses legacy documents without explicit VAT',()=>{
 assert.match(dashboard,/core\.vatControlRegister\(wipData,\{projectKey:key\}\)/);
 assert.match(dashboard,/vatUnconfirmed:vatControl\.count/);
 assert.match(dashboard,/НДС документов не подтверждён/);
 assert.match(dashboard,/label='НДС требует сверки'/);
});
test('negative net cash flow is plotted below zero baseline',()=>{
 const {axis}=require('../app/trends.js');
 for(const amounts of [[-10025,20025,30050],[-1,0],[-100,-1],[0,0],[1,2],[-185000,14150000]]){
   const {y,ticks}=axis(amounts,14,165);
   assert.ok(ticks.includes(0));
   for(const amount of amounts){
     assert.ok(Number.isFinite(y(amount))&&y(amount)>=14&&y(amount)<=165);
     if(amount<0)assert.ok(y(amount)>y(0));
     if(amount>0)assert.ok(y(amount)<y(0));
   }
 }
 assert.doesNotMatch(dashboard,/Math\.max\(0,net\)/);
});
test('executive spending is based on actual categorized accrual ledger, not projects only',()=>{
 assert.match(dashboard,/const spends=data\.financial\.rows/);
 assert.match(dashboard,/x\.category\|\|'Без категории'/);
});
