const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../app/interface.js'),'utf8'),start=source.indexOf(' function open(node,name,trigger,form='),end=source.indexOf('\n const legacySelector=',start);
const discardSource=source.slice(source.indexOf(' function confirmDiscard('),source.indexOf(' function cancel(){'));
function harness(){
 const frames=[],field={},dialog={},header={},footer={},document={activeElement:{},body:{classList:{add(){}}},createComment:()=>({})};
 dialog.focus=()=>{document.activeElement=dialog};
 const form={querySelector:()=>null,before(){},classList:{add(){},remove(){}}};
 const sheet={hidden:true,querySelector:s=>({'.ui-sheet-header':header,'.ui-sheet-footer':footer}[s]||dialog),contains:el=>el===field||el===dialog};
 const ctx=vm.createContext({document,requestAnimationFrame:fn=>frames.push(fn),values:()=>[],active:null,sheet,sheetBody:{append(){},scrollTop:0},save:{},discard:{},$:()=>({})});
 vm.runInContext(discardSource+source.slice(start,end),ctx);
 ctx.open(form,'Документ',{},form);
 return {ctx,frames,field,document,header,footer};
}
test('discard confirmation isolates its controls and restores the document actions on return',()=>{
 const {ctx,header,footer}=harness();
 for(const visible of [false,true,false]){
  ctx.confirmDiscard(visible);
  assert.equal(ctx.discard.hidden,!visible);
  assert.equal(ctx.sheetBody.inert,visible);
  assert.equal(header.inert,visible);
  assert.equal(footer.hidden,visible);
 }
});
test('late sheet animation frame must not steal focus after the user begins entering a field',()=>{const h=harness();h.document.activeElement=h.field;h.frames.shift()();assert.equal(h.document.activeElement,h.field)});
test('animation frame from a closed sheet must not refocus a stale dialog',()=>{const h=harness(),before=h.document.activeElement;h.ctx.active=null;h.frames.shift()();assert.equal(h.document.activeElement,before)});
