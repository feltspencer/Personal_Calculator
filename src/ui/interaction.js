/* CalcLab 1.3: history-aware cursor controls, native MathML preview, graphical matrix cells. */
(function(){'use strict';const $=id=>document.getElementById(id);
const calcUndo=[],calcRedo=[],fnUndo=Array.from({length:6},()=>[]),fnRedo=Array.from({length:6},()=>[]);let restoring=false;
function syncEditHistory(){$('calcUndo').disabled=!calcUndo.length;$('calcRedo').disabled=!calcRedo.length}
const snapshot=()=>({text:expr,cursor:window.CalcLabEditCursor?.position?.()??expr.length});
function pushCalc(before){if(restoring)return;const last=calcUndo.at(-1);if(last?.text===before.text&&last?.cursor===before.cursor)return;calcUndo.push(before);if(calcUndo.length>90)calcUndo.shift();calcRedo.length=0;syncEditHistory()}
function fitPreview(){const t=$('mathPreview'),m=t?.firstElementChild;if(!m||t.hidden||!t.clientHeight)return;m.style.fontSize='';const available=t.clientHeight-6;const natural=m.getBoundingClientRect().height;if(natural>available&&available>0)m.style.fontSize=Math.max(8,parseFloat(getComputedStyle(m).fontSize)*available/natural)+'px';const active=m.querySelector('[data-active=true]');if(active){const a=active.getBoundingClientRect(),b=t.getBoundingClientRect();if(a.left<b.left)t.scrollLeft-=b.left-a.left;else if(a.right>b.right)t.scrollLeft+=a.right-b.right}}
new ResizeObserver(fitPreview).observe($('mathPreview'));
function renderPreview(){const t=$('mathPreview');if(!t)return;t.hidden=!expr || /^[0-9.]+$/.test(expr);t.replaceChildren(CalcLabMathView.create(expr||'0',window.CalcLabEditCursor?.position?.()??expr.length));t.setAttribute('aria-label','Mathematical preview: '+(expr||'0'));fitPreview()}
$('mathPreview').addEventListener('click',e=>{const n=e.target.closest('[data-start]');if(!n)return;const r=n.getBoundingClientRect();window.CalcLabEditCursor?.setPosition?.(Number(e.clientX<r.left+r.width/2?n.dataset.start:n.dataset.end))});
const initialDisplay=display;display=function(message){initialDisplay(message);renderPreview()};
const initialInsert=insert;insert=function(token){const before=snapshot();initialInsert(token);if(expr!==before.text)pushCalc(before)};
const initialAction=action;action=function(token){const before=snapshot();initialAction(token);if(expr!==before.text)pushCalc(before)};
const initialEvaluate=evaluate;evaluate=function(){const before=snapshot();if(/\(\s*\)/.test(expr)){note('Complete every empty math slot');return}initialEvaluate();if(expr!==before.text)pushCalc(before)};
function restoreCalc(state){restoring=true;expr=state.text;window.CalcLabEditCursor?.setPosition?.(state.cursor);display();restoring=false;syncEditHistory()}
function undoCalc(reverse){const a=reverse?calcRedo:calcUndo,b=reverse?calcUndo:calcRedo;if(!a.length)return;const current=snapshot(),state=a.pop();b.push(current);restoreCalc(state)}
$('calcUndo').onclick=()=>undoCalc(false);$('calcRedo').onclick=()=>undoCalc(true);syncEditHistory();
// Remember each function's complete expression and cursor, preserving current slot.
const originalEdit=editFunction;editFunction=function(token){if(token==='UNDO'||token==='REDO'){const from=token==='UNDO'?fnUndo[selectedFunction]:fnRedo[selectedFunction],to=token==='UNDO'?fnRedo[selectedFunction]:fnUndo[selectedFunction];if(!from.length)return;to.push({text:functionStore[selectedFunction].expr,cursor:fnCursor});const n=from.pop();functionStore[selectedFunction].expr=n.text;fnCursor=n.cursor;saveFunctions();renderFunctionEditor();return}const f=functionStore[selectedFunction],prior={text:f.expr,cursor:fnCursor};originalEdit(token);if(prior.text!==f.expr){fnUndo[selectedFunction].push(prior);if(fnUndo[selectedFunction].length>90)fnUndo[selectedFunction].shift();fnRedo[selectedFunction].length=0}};
const oldRenderFn=renderFunctionEditor;renderFunctionEditor=function(){oldRenderFn();$('functionEditor').querySelectorAll('.fnrow').forEach((row,i)=>{const f=functionStore[i],field=row.querySelector('.fn-field');if(!field)return;field.setAttribute('aria-label',`Edit Y${i+1}: ${f.expr||'empty'}`);if(i===selectedFunction){const preview=document.createElement('span');preview.className='fn-math-preview';preview.append(CalcLabMathView.create(f.expr||'0'));row.append(preview)}})};
for(const [label,cmd] of [['↶','UNDO'],['↷','REDO']]){const b=document.createElement('button');b.textContent=label;b.title=cmd;b.setAttribute('aria-label',cmd+' function edit');b.className='fn-edit';b.onclick=()=>editFunction(cmd);$('fnKeypad').prepend(b)};
// Graphical matrix cells drive the legacy computational inputs. No iOS keyboard is opened.
const models={A:[[1,2],[3,4]],B:[[5,6],[7,8]]};let chosen='A',cell=[0,0],cellCursor=1;const matrixUndo=[],matrixRedo=[];
function decode(text){const r=String(text).split(';').map(line=>line.split(',').map(s=>s.trim()));if(!r.length||r.length>5||r[0].length>5||r.some(x=>x.length!==r[0].length))throw Error('Invalid matrix dimensions');return r}
for(const n of ['A','B'])try{models[n]=decode($('mat'+n).value)}catch{}
try{const s=JSON.parse(localStorage.getItem('calclab13-matrices')||'null');if(s&&['A','B'].every(n=>Array.isArray(s[n])&&s[n].length>0&&s[n].length<=5&&s[n].every(row=>Array.isArray(row)&&row.length===s[n][0].length&&row.length<=5&&row.every(v=>typeof v==='string'&&v.length<80)))){models.A=s.A;models.B=s.B}}catch{}
const deep=()=>JSON.parse(JSON.stringify(models));
function record(){matrixUndo.push(deep());if(matrixUndo.length>80)matrixUndo.shift();matrixRedo.length=0}
function sync(){for(const n of ['A','B'])$('mat'+n).value=models[n].map(row=>row.join(',')).join(';');try{localStorage.setItem('calclab13-matrices',JSON.stringify(models))}catch{}}
function select(n){chosen=n;cell=[Math.min(cell[0],models[n].length-1),Math.min(cell[1],models[n][0].length-1)];cellCursor=String(models[n][cell[0]][cell[1]]).length;drawGrid()}
function drawGrid(){sync();const host=$('matrixCells');host.replaceChildren();const data=models[chosen];$('matrixActive').textContent='MATRIX '+chosen;for(let i=0;i<data.length;i++){const row=document.createElement('div');row.className='matrix-row';for(let j=0;j<data[i].length;j++){const b=document.createElement('button');b.className='matrix-cell'+(cell[0]===i&&cell[1]===j?' selected':'');b.textContent=data[i][j]||'0';b.setAttribute('aria-label',`Matrix ${chosen} row ${i+1}, column ${j+1}, value ${data[i][j]||'0'}`);b.onclick=()=>{cell=[i,j];cellCursor=String(data[i][j]).length;drawGrid()};row.append(b)}host.append(row)}$('matrixDimensions').textContent=data.length+' × '+data[0].length;$('matrixCellPosition').textContent=`${chosen}[${cell[0]+1},${cell[1]+1}]`;}
function editMatrix(token){let val=String(models[chosen][cell[0]][cell[1]]),next;if(token==='◀'){cellCursor=Math.max(0,cellCursor-1);return}if(token==='▶'){cellCursor=Math.min(val.length,cellCursor+1);return}if(token==='DEL'){next=val.slice(0,Math.max(0,cellCursor-1))+val.slice(cellCursor);cellCursor=Math.max(0,cellCursor-1)}else if(token==='CLEAR'){next='';cellCursor=0}else{if(val.length>=48)return;next=val.slice(0,cellCursor)+token+val.slice(cellCursor);cellCursor+=token.length}record();models[chosen][cell[0]][cell[1]]=next;drawGrid()}
function resize(axis,change){const d=models[chosen],rows=d.length,cols=d[0].length;const count=(axis==='row'?rows:cols)+change;if(count<1||count>5)return;record();if(axis==='row'){if(change>0)d.push(Array(cols).fill('0'));else d.pop()}else d.forEach(row=>{if(change>0)row.push('0');else row.pop()});cell=[Math.min(cell[0],d.length-1),Math.min(cell[1],d[0].length-1)];drawGrid()}
// Reject incomplete and nonnumeric cells before invoking legacy numerical algorithms.
$('matActions').addEventListener('click',ev=>{if(!ev.target.closest('[data-mat]'))return;
 for(const id of ['A','B']){if(id==='B'&&!['multiply','add'].includes(ev.target.closest('[data-mat]').dataset.mat))continue;
 const values=models[id].flat();const numeric=/^[+-]?(?:(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)$/i;
 if(values.some(v=>!numeric.test(String(v).trim())||!Number.isFinite(Number(v)))){ev.stopImmediatePropagation();ev.preventDefault();$('matOutput').textContent='MATRIX INPUT: Complete every selected matrix cell with a finite number before calculating.';return}}
},true);
$('matrixTabs').querySelectorAll('[data-matrix]').forEach(b=>b.onclick=()=>select(b.dataset.matrix));
$('matrixResize').querySelectorAll('[data-axis]').forEach(b=>b.onclick=()=>resize(b.dataset.axis,Number(b.dataset.change)));
$('matrixKeypad').querySelectorAll('[data-value]').forEach(b=>b.onclick=()=>editMatrix(b.dataset.value));
function restoreMatrix(reverse){const from=reverse?matrixRedo:matrixUndo,to=reverse?matrixUndo:matrixRedo;if(!from.length)return;to.push(deep());const s=from.pop();models.A=s.A;models.B=s.B;select(chosen)}
$('matrixUndo').onclick=()=>restoreMatrix(false);$('matrixRedo').onclick=()=>restoreMatrix(true);
$('matrixNextCell').onclick=()=>{const d=models[chosen],i=cell[0],j=cell[1];cell=j+1<d[0].length?[i,j+1]:[(i+1)%d.length,0];cellCursor=String(d[cell[0]][cell[1]]).length;drawGrid()};
select('A');renderPreview();renderFunctionEditor();
window.CalcLab13={matrix:()=>deep(),undoCalc:()=>undoCalc(false),redoCalc:()=>undoCalc(true),editMatrix,resize,select,preview:renderPreview};
})();
