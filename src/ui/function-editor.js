/* CalcLab 1.7 — staged, keyboard-free function editing.
   Uses the same six saved functions and CalcLabEditor as earlier builds.
   Browse and edit are separate states. No contenteditable or OS keyboard. */
(function(){'use strict';
const $=id=>document.getElementById(id);
const section=$('functions');if(!section||!window.CalcLabEditor||!window.CalcLabMathView)return;
const root=document.createElement('div');root.id='cl17Root';root.innerHTML=`
 <section id="cl17Library" class="cl17-view" aria-label="Saved function library">
  <div class="cl17-heading"><div><strong>Functions</strong><small>Shared across Graph · Table · Calculus</small></div><button id="cl17LibraryReturn" class="cl17-head-action" type="button">← RETURN</button></div>
  <div id="cl17List" class="cl17-list" aria-label="Saved functions"></div>
  <div class="cl17-library-footer"><button id="cl17ToolsOpen" type="button">PARAMETERS & TOOLS</button><button id="cl17Return" type="button" class="cl17-primary">RETURN TO WORK</button></div>
 </section>
 <section id="cl17Editor" class="cl17-view" hidden aria-label="Function editor">
  <div class="cl17-heading"><div><strong id="cl17EditorTitle">Edit Y₁</strong><small>Changes are saved only when you press DONE</small></div><button id="cl17Cancel" type="button" class="cl17-head-action">CANCEL</button></div>
  <div class="cl17-lcd" role="group" aria-label="Function expression">
   <div class="cl17-lcd-top"><span id="cl17EquationName">f(x) =</span><span id="cl17CursorPosition">0 / 0</span></div>
   <div id="cl17Text" class="cl17-expression" role="textbox" aria-label="Expression; tap a character to move cursor" aria-readonly="true" tabindex="0"></div>
   <div id="cl17Math" class="cl17-math" aria-label="Editable mathematical layout"></div>
  </div>
  <div id="cl17Notice" class="cl17-notice" role="status" aria-live="polite">Use the keypad to enter a function.</div>
  <div class="cl17-edit-actions" role="group" aria-label="Editing commands">
   <button data-cl17-command="◀" type="button" aria-label="Move cursor left">◀</button><button data-cl17-command="▶" type="button" aria-label="Move cursor right">▶</button><button data-cl17-command="UNDO" type="button" aria-label="Undo">UNDO</button><button data-cl17-command="REDO" type="button" aria-label="Redo">REDO</button><button id="cl17Clear" type="button">CLEAR</button><button data-cl17-command="DEL" type="button" aria-label="Delete previous character">DEL</button>
  </div>
  <div class="cl17-layers" role="tablist" aria-label="Keyboard layout">
   <button data-cl17-layer="numbers" type="button" role="tab">NUMBERS</button>
   <button data-cl17-layer="functions" type="button" role="tab">FUNCTIONS</button>
   <button data-cl17-layer="symbols" type="button" role="tab">SYMBOLS</button>
  </div>
  <div id="cl17Keys" class="cl17-keys" aria-label="Function keyboard"></div>
  <div class="cl17-editor-footer"><button id="cl17Save" type="button" class="cl17-primary">DONE · SAVE</button></div>
 </section>
 <section id="cl17Extras" class="cl17-view cl17-extras" hidden aria-label="Function parameters and tools">
  <div class="cl17-heading"><div><strong>Function tools</strong><small>Shared parameters and saved-function evaluation</small></div><button id="cl17ToolsReturn" type="button" class="cl17-head-action">← BACK</button></div>
  <div id="cl17ExtrasContent"></div>
 </section>`;
section.append(root);section.classList.add('cl17-upgraded');
// Reuse the existing connected parameter/evaluation controls without duplicating state.
for(const selector of ['.parameter-details','.function-details']){
 const details=section.querySelector(':scope > '+selector);if(details){details.open=false;$('cl17ExtrasContent').append(details)}
}
const colors=['#195ca8','#b63d2b','#237b4b','#7040ad','#a46208','#0a7888'];
const names=['f(x)','g(x)','h(x)','Y₄(x)','Y₅(x)','Y₆(x)'];
const labels=['Y₁','Y₂','Y₃','Y₄','Y₅','Y₆'];
let view='library',slot=0,draft='',cursor=0,layer='numbers',undo=[],redo=[];
const common=[];
const layouts={
 numbers:[['7','7','num'],['8','8','num'],['9','9','num'],['÷','/','op'],['(','(','op'],
 ['4','4','num'],['5','5','num'],['6','6','num'],['×','*','op'],[')',')','op'],
 ['1','1','num'],['2','2','num'],['3','3','num'],['−','-','op'],['xʸ','^','op'],
 ['0','0','num'],['.','.','num'],['x','x','var'],['+','+','op'],[',',',','op']],
 functions:[['sin','sin(','trig'],['cos','cos(','trig'],['tan','tan(','trig'],['log₁₀','log10(','func'],['ln','log(','func'],
 ['asin','asin(','inverse'],['acos','acos(','inverse'],['atan','atan(','inverse'],['exp','exp(','func'],['abs','abs(','func'],
 ['sinh','sinh(','hyperbolic'],['cosh','cosh(','hyperbolic'],['tanh','tanh(','hyperbolic'],['floor','floor(','func'],['ceil','ceil(','func'],
 ['√','sqrt(','op'],['ʸ√x','NTHROOT','op'],['f(','f(','var'],['g(','g(','var'],['h(','h(','var']],
 symbols:[['a/b','FRAC','op'],['x⁻¹','^(-1)','op'],['!','!','op'],['π','pi','var'],['e','e','var'],
 ['t','t','var'],['y','y','var'],['a','a','var'],['b','b','var'],['|','|','op'],['i','i','var'],['Ans','Ans','var']]
};
function show(next){view=next;for(const [name,id] of [['library','cl17Library'],['edit','cl17Editor'],['extras','cl17Extras']])$(id).hidden=name!==next;
 section.dataset.cl17View=next;}
function lint(v){if(/\(\s*(?:,|\))|,\s*(?:,|\))/.test(v))return'Complete every empty math slot.';
 if(!v.trim())return'Enter an expression before saving.';
 if(v.length>240)return'Expression is too long (maximum 240 characters).';
 let level=0;for(const char of v){if(char==='(')level++;if(char===')'&&--level<0)return'Extra closing parenthesis.';}
 if(level>0)return`Add ${level} closing parenthesis${level===1?'':'es'}.`;
 if(/[+\-*/^,|.]$/.test(v.trim()))return'Expression ends with an unfinished operation.';
 if(/[<>;\[\]{}\\]/.test(v))return'Unsupported character. Use supported math keys.';
 if(/[+*/^]{2,}/.test(v))return'Check consecutive operators.';
 try{window.CalcFoundation?.validate(v,{allowParametric:true})}catch(error){return String(error.message||'Invalid expression.')}
 return'';
}
function showLibrary(){const host=$('cl17List');host.replaceChildren();functionStore.forEach((f,i)=>{
 const row=document.createElement('div');row.className='cl17-function-row';row.dataset.slot=String(i);
 const toggle=document.createElement('button');toggle.className='cl17-toggle';toggle.type='button';toggle.setAttribute('aria-label',`Show ${labels[i]} on graph and table`);toggle.setAttribute('aria-pressed',String(!!f.enabled));toggle.textContent=f.enabled?'✓':'○';toggle.onclick=()=>{f.enabled=!f.enabled;saveFunctions();showLibrary()};
 const edit=document.createElement('button');edit.type='button';edit.className='cl17-function-main';edit.dataset.editSlot=String(i);
 const swatch=document.createElement('span');swatch.className='cl17-swatch';swatch.style.background=colors[i];
 const info=document.createElement('span');info.className='cl17-function-info';
 const title=document.createElement('strong');title.textContent=labels[i]+' · '+names[i];
 const description=document.createElement('span');description.className='cl17-formula';description.textContent=f.expr||'Tap to define a function';if(!f.expr)description.classList.add('cl17-empty');
 info.append(title,description);const arrow=document.createElement('span');arrow.textContent='›';arrow.className='cl17-chevron';
 edit.append(swatch,info,arrow);edit.onclick=()=>beginEdit(i);row.append(toggle,edit);host.append(row);
 });show('library');}
function render(){const display=$('cl17Text');display.replaceChildren();
 $('cl17Editor').querySelector('[data-cl17-command=UNDO]').disabled=!undo.length;$('cl17Editor').querySelector('[data-cl17-command=REDO]').disabled=!redo.length;
 if(!draft){const placeholder=document.createElement('span');placeholder.className='cl17-placeholder';placeholder.textContent='Enter an expression';display.append(placeholder)}
 else for(let i=0;i<draft.length;i++){
  if(i===cursor){const caret=document.createElement('span');caret.className='cl17-caret';caret.setAttribute('aria-hidden','true');display.append(caret)}
  const part=document.createElement('span');part.className='cl17-char';part.textContent=draft[i];part.dataset.position=String(i);
  display.append(part);
 }
 if(cursor===draft.length){const caret=document.createElement('span');caret.className='cl17-caret';caret.setAttribute('aria-hidden','true');display.append(caret)}
 display.setAttribute('aria-label',`Expression: ${draft||'empty'}, cursor position ${cursor}`);
 $('cl17CursorPosition').textContent=`${cursor} / ${draft.length}`;
 const math=$('cl17Math');math.replaceChildren();math.append(window.CalcLabMathView.create(draft||'0',cursor));
 const problem=lint(draft);$('cl17Notice').textContent=problem||'Ready to save · all workspaces share this function';
 $('cl17Notice').dataset.invalid=String(Boolean(problem));
}
function beginEdit(i){slot=i;draft=String(functionStore[i].expr||'');cursor=draft.length;undo=[];redo=[];layer='numbers';
 $('cl17EditorTitle').textContent='EDIT '+labels[i];$('cl17EquationName').textContent=names[i]+' =';
 show('edit');buildKeys();render();}
function key(token){if(token==='UNDO'){historyStep('undo');return}if(token==='REDO'){historyStep('redo');return}
 if(token==='HOME'){cursor=0;render();return}if(token==='END'){cursor=draft.length;render();return}
 const state={text:draft,cursor};const next=window.CalcLabEditor.apply(state,token);
 if(next.text!==draft){undo.push(state);if(undo.length>100)undo.shift();redo=[];}
 draft=next.text;cursor=next.cursor;render();}
function historyStep(which){const from=which==='undo'?undo:redo,to=which==='undo'?redo:undo;if(!from.length)return;
 to.push({text:draft,cursor});const old=from.pop();draft=old.text;cursor=old.cursor;render()}
function buildKeys(){const host=$('cl17Keys');host.replaceChildren();[...layouts[layer],...common].forEach(([label,token,kind])=>{
 const btn=document.createElement('button');btn.type='button';btn.textContent=label;btn.className='cl17-key cl17-'+kind;
 btn.dataset.key=token;btn.classList.toggle('imaginary-key',token==='i');btn.setAttribute('aria-label',`Insert ${label}`);if(token==='DEL')btn.setAttribute('aria-label','Delete previous character');
 if(token==='◀'||token==='▶')btn.setAttribute('aria-label',token==='◀'?'Move cursor left':'Move cursor right');
 btn.onclick=()=>key(token);host.append(btn)
 });if(layer==='symbols')for(const name of Object.keys(window.CowVariables?.scope()||{}).filter(name=>!['x','y','t'].includes(name))){const b=document.createElement('button');b.type='button';b.className='cl17-key cl17-var';b.textContent=name;b.setAttribute('aria-label','Insert variable '+name);b.onclick=()=>key(name);host.append(b)}document.querySelectorAll('#cl17Editor [data-cl17-layer]').forEach(btn=>{
 const selected=btn.dataset.cl17Layer===layer;btn.classList.toggle('selected',selected);btn.setAttribute('aria-selected',String(selected));
 });}
function commit(){const error=lint(draft);if(error){$('cl17Notice').textContent=error;$('cl17Notice').dataset.invalid='true';return false}
 functionStore[slot].expr=draft;functionStore[slot].enabled=true;selectedFunction=slot;fnCursor=draft.length;
 saveFunctions();renderFunctionEditor();showLibrary();return true}
function cancel(){showLibrary()}
$('cl17Math').addEventListener('click',e=>{const n=e.target.closest('[data-start]');if(!n)return;const r=n.getBoundingClientRect();cursor=Number(n.dataset.start)+Math.round((Number(n.dataset.end)-Number(n.dataset.start))*Math.max(0,Math.min(1,(e.clientX-r.left)/Math.max(1,r.width))));render()});
$('cl17Text').addEventListener('click',e=>{const target=e.target.closest('[data-position]');if(!target){cursor=draft.length}else{
 const pos=Number(target.dataset.position),rect=target.getBoundingClientRect();cursor=pos+(e.clientX>rect.left+rect.width/2?1:0);
 }render()});
$('cl17Text').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
 e.preventDefault();key(e.key==='ArrowLeft'?'◀':'▶')}else if(e.key==='Backspace'){e.preventDefault();key('DEL')}
 else if(e.key==='Tab'){e.preventDefault();key(e.shiftKey?'PREV':'NEXT')}else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey){e.preventDefault();if(/^[0-9a-zA-Z_+*/^().,\-]$/.test(e.key))key(e.key)}else if(e.key==='Enter'){e.preventDefault()}});
$('cl17Editor').querySelectorAll('[data-cl17-command]').forEach(btn=>btn.onclick=()=>key(btn.dataset.cl17Command));
$('cl17Editor').querySelectorAll('[data-cl17-layer]').forEach(btn=>btn.onclick=()=>{layer=btn.dataset.cl17Layer;buildKeys()});
$('cl17Save').onclick=commit;$('cl17Clear').onclick=()=>key('CLEAR');$('cl17Cancel').onclick=cancel;
const returnToWork=()=>$('functionsDone').click();
$('cl17LibraryReturn').onclick=returnToWork;$('cl17Return').onclick=returnToWork;
$('cl17ToolsOpen').onclick=()=>show('extras');$('cl17ToolsReturn').onclick=showLibrary;
// Preserve unsaved edits if the sidebar opens; confirmation before leaving them.
const previousOpenPage=window.openPage;
window.openPage=function(id){if(page==='functions'&&id!=='functions'&&view==='edit'&&draft!==functionStore[slot].expr){
 if(!window.confirm('Discard unsaved changes to '+labels[slot]+'?'))return;
 }
 const r=previousOpenPage(id);if(id==='functions'&&view!=='edit')showLibrary();return r;
};
showLibrary();
window.CalcLab17={openLibrary:showLibrary,edit:beginEdit,commit,cancel,key,lint,view:()=>view,draft:()=>draft,cursor:()=>cursor};
})();
