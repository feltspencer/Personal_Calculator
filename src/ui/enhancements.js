'use strict';
(()=>{
const $=id=>document.getElementById(id),output=(id,fn)=>{try{$(id).textContent=fn()}catch(e){$(id).textContent='ERROR: '+e.message}};
let cursor=expr.length,polar=false;
const oldInsert=insert;insert=function(s){const next=CalcLabEditor.apply({text:expr,cursor},s);expr=next.text;cursor=next.cursor;display()};
const oldAction=action;action=function(a){if(a==='DEL'){const next=CalcLabEditor.apply({text:expr,cursor},'DEL');expr=next.text;cursor=next.cursor;display();return}if(a==='CLEAR')cursor=0;const before=expr;oldAction(a);if(a==='±')cursor=expr.length;else if(expr!==before&&a!=='CLEAR')cursor=expr.length};
const oldDisplay=display;display=function(msg){oldDisplay(msg);cursor=Math.min(cursor,expr.length);const field=$('expression'),text=expr||'0',mark=document.createElement('span');mark.className='cursor-caret';mark.setAttribute('aria-label','Cursor');field.replaceChildren(document.createTextNode(text.slice(0,cursor)),mark,document.createTextNode(text.slice(cursor)));const left=mark.offsetLeft-field.offsetLeft;if(left<field.scrollLeft||left>field.scrollLeft+field.clientWidth-12)field.scrollLeft=Math.max(0,left-field.clientWidth/2)};
window.CalcLabEditCursor={toEnd:()=>{cursor=expr.length;display()},position:()=>cursor,setPosition:(n)=>{cursor=Math.min(expr.length,Math.max(0,Number(n)||0));display()}};
$('cursorLeft').onclick=()=>{cursor=Math.max(0,cursor-1);display()};$('cursorRight').onclick=()=>{cursor=Math.min(expr.length,cursor+1);display()};
$('contrastToggle').onclick=()=>{document.body.classList.toggle('high-contrast');localStorage.setItem('calclab-high-contrast',document.body.classList.contains('high-contrast')?'1':'0')};if(localStorage.getItem('calclab-high-contrast')==='1')document.body.classList.add('high-contrast');
$('complexMode').onclick=()=>{polar=!polar;$('complexMode').textContent='COMPLEX: '+(polar?'POLAR':'RECT');display()};
const originalFormat=format;format=function(v){if(typeof math!=='undefined'&&v&&typeof v==='object'&&math.typeOf(v)==='Complex')return CalcCore.complex(v.re,v.im,polar,!rad);return originalFormat(v)};
$('prefixFormat').onclick=()=>{$('answer').textContent=CalcCore.engineering(Number(ans))};
const names=['f','g','h'];
function evaluateSaved(i,x,stack=[]){needMath();if(stack.includes(i))throw Error('Recursive function definition');const s=functionStore[i]?.expr;if(!s)throw Error('Empty function');return CalcLabMath.evaluate(s,{x,t:x}).value}
function namedScope(x,stack=[]){const s={x,Ans:ans,M:memory};names.forEach((name,i)=>s[name]=arg=>evaluateSaved(i,arg,stack));return s}
$('evalSaved').onclick=()=>output('evalResult',()=>{const i=Number($('evalFunction').value),x=Number($('evalX').value);return `${names[i]}(${x}) = ${format(evaluateSaved(i,x))}`});
const originalCompute=compute;compute=function(s){if(/\b[fgh]\s*\(/.test(s)){needMath();return math.evaluate(s.replace(/π/g,'pi').replace(/×/g,'*').replace(/÷/g,'/'),namedScope(0))}return originalCompute(s)};
const originalCompile=GraphUI.compile;GraphUI.compile=function(){originalCompile.call(this);this.series=this.series.map(s=>/\b[fgh]\s*\(/.test(s.text)?{...s,fn:x=>{try{return Number(math.evaluate(s.text,namedScope(x)))}catch{return NaN}}}:s)};
for(const key of ['f(','g(','h(', ',', 'Ans']){const b=document.createElement('button');b.type='button';b.textContent=key;b.setAttribute('aria-label','Insert '+key);b.onclick=()=>editFunction(key);$('fnKeypad').append(b)}
const move=dir=>{const step=Number($('traceStep').value);if(!(step>0)){ $('graphInfo').textContent='Trace step must be positive';return}if(!GraphUI.trace){GraphUI.trace=true;GraphUI.traceX=0}GraphUI.traceX=Math.max(GraphUI.bounds.xmin,Math.min(GraphUI.bounds.xmax,GraphUI.traceX+dir*step));GraphUI.draw()};$('graphLeft').onclick=()=>move(-1);$('graphRight').onclick=()=>move(1);
const toTable=()=>{if(!GraphUI.trace){$('graphInfo').textContent='Activate TRACE first';return}$('tableStart').value=Number(GraphUI.traceX.toPrecision(12));tableOffset=0;openPage('table');generateTable()};$('traceToTable').onclick=toTable;$('tableFromTrace').onclick=toTable;
$('tableFit').onclick=()=>{$('tableOutput').style.fontSize='clamp(10px,2.6vw,15px)';generateTable()};
const originalDraw=GraphUI.draw;GraphUI.draw=function(){originalDraw.call(this);if($('ineqMode').value==='none'||graphModeType!=='cartesian')return;try{const s=this.series.find(v=>v.index===Number($('activeFn').value));if(!s)return;const cv=$('graphCanvas'),ctx=cv.getContext('2d'),b=this.bounds,w=cv.width,h=cv.height;ctx.save();ctx.fillStyle='rgba(40,90,165,0.16)';for(let px=0;px<w;px+=2){const x=b.xmin+px/w*(b.xmax-b.xmin),y=s.fn(x);if(!Number.isFinite(y))continue;const py=Math.max(0,Math.min(h,(b.ymax-y)/(b.ymax-b.ymin)*h));ctx.fillRect(px,$('ineqMode').value==='below'?py:0,2,$('ineqMode').value==='below'?h-py:py)}ctx.restore()}catch(e){$('graphInfo').textContent=e.message}};$('ineqMode').onchange=()=>GraphUI.draw();
function selected(){const i=Number($('calcSelect').value);return x=>Number(evaluateSaved(i,x))}
$('limitEval').onclick=()=>output('advancedCalcOutput',()=>`Limit (${$('limitSide').value}) ≈ ${CalcCore.limit(selected(),Number($('atX').value),$('limitSide').value)}`);
const constants={c:[299792458,'m/s'],g:[9.80665,'m/s²'],h:[6.62607015e-34,'J·s'],e:[1.602176634e-19,'C'],k:[1.380649e-23,'J/K']};
$('showConstant').onclick=()=>{const [v,u]=constants[$('constantSelect').value];$('engAdvancedOutput').textContent=`${v} ${u}\n${CalcCore.engineering(v)} ${u}`};$('engComplex').onclick=()=>{polar=!polar;$('engAdvancedOutput').textContent='Complex mode: '+(polar?'polar':'rectangular')};$('engPrefixes').onclick=()=>{$('engAdvancedOutput').textContent=[.0000012,.0047,1500,2400000,3.5e9].map(v=>CalcCore.engineering(v)).join('\n')};
window.CalcLabComplexIsPolar=()=>polar;
const oldRender=renderKeys;renderKeys=function(){oldRender();$('keydeck').querySelectorAll('button').forEach(b=>b.setAttribute('aria-label','Calculator '+b.textContent.trim().replace(/\s+/g,' ')))};renderKeys();
})();
