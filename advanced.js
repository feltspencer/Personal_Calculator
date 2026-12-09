 'use strict';
// Shared function definitions are the single source of truth for every workspace.
let graphModeType='cartesian';
function refreshMathSelectors(){
 for(const [id,selected] of [['calcSelect',0],['odeSelect',0]]){
  const el=$(id),old=el.value;el.replaceChildren();
  if(id==='odeSelect'){const o=document.createElement('option');o.value='custom';o.textContent='Custom RHS';el.append(o)}
  functionStore.forEach((f,i)=>{if(!f.expr.trim())return;const o=document.createElement('option');o.value=String(i);o.textContent='Y'+(i+1)+' = '+f.expr;el.append(o)});
  el.value=[...el.options].some(o=>o.value===old)?old:id==='odeSelect'?'custom':String(functionStore.findIndex(f=>f.expr.trim()));
 }
 updateMathSource();
}
function updateMathSource(){const c=Number($('calcSelect').value);if(Number.isInteger(c)&&functionStore[c])$('calcFn').value=functionStore[c].expr;const o=$('odeSelect').value;if(o!=='custom'&&functionStore[Number(o)])$('odeFn').value=functionStore[Number(o)].expr.replace(/\bx\b/g,'t');else if(o==='custom'){$('odeFn').readOnly=false;$('odeFn').value=$('odeFn').dataset.custom||'t-y'}$('odeFn').readOnly=o!=='custom'}
$('calcSelect').addEventListener('change',updateMathSource);$('odeSelect').addEventListener('change',updateMathSource);
$('odeFn').addEventListener('input',()=>{$('odeFn').dataset.custom=$('odeFn').value});
const originalSave=saveFunctions;saveFunctions=function(){originalSave();refreshMathSelectors()};
// Numerical analysis at the selected trace location.
function activeSeries(){GraphUI.compile();const s=GraphUI.series.find(v=>v.index===Number($('activeFn').value));if(!s)throw Error('Select an enabled function');return s}
$('graphSlope').onclick=()=>{try{if(graphModeType!=='cartesian')throw Error('Slope currently supports Y(x) mode');const s=activeSeries(),x=GraphUI.trace?GraphUI.traceX:0,h=1e-5*Math.max(1,Math.abs(x));$('graphInfo').textContent=`${s.name}: dy/dx at x=${format(x)} ≈ ${format((s.fn(x+h)-s.fn(x-h))/(2*h))}`}catch(e){$('graphInfo').textContent=e.message}};
function simpson(f,a,b,n=800){if(!Number.isFinite(a)||!Number.isFinite(b)||a===b)throw Error('Choose two different finite bounds');const h=(b-a)/n;let sum=f(a)+f(b);for(let i=1;i<n;i++){const y=f(a+i*h);if(!Number.isFinite(y))throw Error('Undefined function inside integration bounds');sum+=(i%2?4:2)*y}return sum*h/3}
$('graphArea').onclick=()=>{try{if(graphModeType!=='cartesian')throw Error('Area currently supports Y(x) mode');const s=activeSeries(),b=GraphUI.readBounds(),a=GraphUI.trace?GraphUI.traceX:b.xmin,end=b.xmax;$('graphInfo').textContent=`∫ ${s.name} dx from ${format(a)} to ${format(end)} ≈ ${format(simpson(s.fn,a,end))} (signed area)`}catch(e){$('graphInfo').textContent=e.message}};
$('graphModeSwitch').onclick=()=>{graphModeType=graphModeType==='cartesian'?'polar':graphModeType==='polar'?'parametric':'cartesian';$('graphModeSwitch').textContent='MODE: '+({cartesian:'Y(x)',polar:'r(θ)',parametric:'x(t),y(t)'}[graphModeType]);$('graphInfo').textContent=graphModeType==='polar'?'Functions now represent r(θ), with θ from 0 to 2π.':graphModeType==='parametric'?'Use functions as y(t); x(t)=t by default. Enter x(t)|y(t) for a pair.':'Cartesian Y(x) graphing';GraphUI.draw()};
const baseCompile=GraphUI.compile;
GraphUI.compile=function(){if(graphModeType!=='parametric'){baseCompile.call(this);return}baseCompile.call(this);this.series=this.series.map(s=>{const text=s.text;if(!text.includes('|'))return s;const [xs,ys]=text.split('|');if(!xs.trim()||!ys.trim())return s;try{const xc=math.compile(xs),yc=math.compile(ys);const ev=(compiled,t)=>{try{const v=compiled.evaluate({t,x:t,Ans:ans,M:memory});return typeof v==='number'&&Number.isFinite(v)?v:NaN}catch{return NaN}};return {...s,fn:t=>ev(yc,t),paramX:t=>ev(xc,t)}}catch{return s}})};
// Trace cursor moves along the active function instead of moving the viewport.
const baseInitTrace=GraphUI.updateTrace;GraphUI.updateTrace=function(){baseInitTrace.call(this);if(this.trace&&graphModeType==='cartesian')$('graphInfo').textContent+='   ◀ ▶ to trace'};
$('graphLeft').onclick=()=>{if(GraphUI.trace){GraphUI.traceX=Math.max(GraphUI.bounds.xmin,GraphUI.traceX-(GraphUI.bounds.xmax-GraphUI.bounds.xmin)/100);GraphUI.draw()}else GraphUI.pan(-.25)};
$('graphRight').onclick=()=>{if(GraphUI.trace){GraphUI.traceX=Math.min(GraphUI.bounds.xmax,GraphUI.traceX+(GraphUI.bounds.xmax-GraphUI.bounds.xmin)/100);GraphUI.draw()}else GraphUI.pan(.25)};
// Keep six functions selectable in graphing.
for(const id of ['activeFn','compareFn']){const el=$(id);el.replaceChildren();for(let i=0;i<6;i++){const o=document.createElement('option');o.value=i;o.textContent='Y'+(i+1);el.append(o)}if(id==='compareFn')el.value='1'}
refreshMathSelectors();
