/* CalcLab 1.5 integration layer. Preserves 1.4 graph, function, and matrix workflows. */
(function(){'use strict';
const $=id=>document.getElementById(id),C=window.CalcLab15;
const num=(id,name)=>{const raw=$(id).value.trim(),v=Number(raw);if(!raw||!Number.isFinite(v))throw new C.MathError('INPUT',name+' must be a finite number.');return v};
const error=(e)=>`${e.code||'ERROR'}: ${e.message||String(e)}`;
const fmt=(n)=>typeof format==='function'?format(n):String(n);
const result=(id,operation)=>{try{$(id).textContent=operation()}catch(e){$(id).textContent=error(e)}};

// Explicit opt-in computer algebra in a worker, avoiding long calculations on the UI thread.
let casWorker=null,casSeq=0,casJobs=new Map();
function requestCAS(payload){
  if(window.CowCAS)return window.CowCAS.run(payload);
  if(!window.Worker) return Promise.reject(new Error('This browser does not support symbolic worker calculations.'));
  if(!casWorker){
   casWorker=new Worker('./src/workers/cas.worker.js?v=2300');
   casWorker.onmessage=({data})=>{const job=casJobs.get(data.id);if(!job)return;clearTimeout(job.timer);casJobs.delete(data.id);job.resolve(data.response)};
   casWorker.onerror=(ev)=>{for(const job of casJobs.values()){clearTimeout(job.timer);job.reject(new Error('SymPy worker failed to initialize.'))}casJobs.clear();casWorker.terminate();casWorker=null};
  }
  return new Promise((resolve,reject)=>{
   const id=++casSeq,timer=setTimeout(()=>{casJobs.delete(id);casWorker?.terminate();casWorker=null;reject(new Error('Symbolic calculation timed out after 45 seconds. Try a simpler expression.'))},45000);
   casJobs.set(id,{resolve,reject,timer});casWorker.postMessage({id,payload});
  });
}
const casCancel=document.createElement('button');casCancel.textContent='CANCEL SYMBOLIC';casCancel.type='button';$('casRun').after(casCancel);casCancel.onclick=()=>{window.CowCAS?.cancel();casWorker?.terminate();casWorker=null;for(const job of casJobs.values()){clearTimeout(job.timer);job.reject(new Error('Symbolic calculation cancelled.'))}casJobs.clear()};
$('casRun').onclick=async ()=>{
 const button=$('casRun'),status=$('casStatus'),out=$('casOutput'),mathBox=$('casMath');
 button.disabled=true;status.textContent='Initializing symbolic engine / calculating…';out.textContent='';mathBox.replaceChildren();
 try{
  if(!rad)throw Error('Symbolic calculus uses radians. Switch to RAD before calculating.');
  const op=$('casOperation').value,params=window.CalcLab13Params?.values?.()||{};
  const payload={operation:op,expression:$('cowCASExpression').value.trim()||$('calcFn').value,variable:$('cowCASVariable').value||$('variable').value,
    lower:$('intA').value,upper:$('intB').value,point:$('atX').value,
    side:$('limitSide').value,order:Number($('derivativeOrder').value),
    useParameters:$('casApplyParams').checked,parameters:params};
  const response=await requestCAS(payload);
  if(!response?.ok)throw new Error(response?.error||'Symbolic calculation failed.');
  out.textContent=`Exact: ${response.exact}`+(response.approximate!==null?`\nNumerical ≈ ${response.approximate}`:'')+(response.warning?`\n${response.warning}`:'');
  if(response.exact&&window.CalcLabMathView){const normalized=response.exact.replace(/\*\*/g,'^');mathBox.replaceChildren(window.CalcLabMathView.create(normalized))}
  status.textContent=response.status==='ok'?'SYMPY · symbolic result':response.status==='unevaluated'?'SYMPY · unevaluated operation':'SYMPY · one-sided limits disagree';
 }catch(e){status.textContent='SYMBOLIC CALCULATION NOT COMPLETED';out.textContent=error(e)+'\nSymbolic math needs an initial internet download. Numerical calculus remains available.'}
 finally{button.disabled=false}
};

// An explicit precision panel avoids changing the floating-point value used by graphs/ODEs.
$('exactCalculate').onclick=()=>result('exactOutput',()=>{
 const source=expr.trim()||String(ans);
 const r=C.rational(source,{digits:Number($('exactDigits').value)});
 return `EXACT  ${r.exact}\nDECIMAL ${r.rounded?'≈ ':'= '}${r.decimal}\n${r.rounded?'Rounded to requested decimal places.':'Exact terminating decimal.'}\nThis view does not replace Ans with a rounded value.`
});

// Advanced numerical integration with convergence and singularity diagnostics.
let activeOutput=null, jobSequence=0;
async function runNumerical(id,job,render){const seq=++jobSequence;if(activeOutput&&activeOutput!==id)$(activeOutput).textContent='Superseded by a new calculation.';activeOutput=id;$(id).textContent='Calculating in background…';
 try{const r=await CowNumeric.run({...CalcLabMath.snapshot(),...job});if(seq===jobSequence)$(id).textContent=render(r)}catch(e){if(seq===jobSequence)$(id).textContent=error(e)}finally{if(seq===jobSequence)activeOutput=null}}
function launch(id,fn){try{fn()}catch(e){$(id).textContent=error(e)}}
function cancelButton(anchor){const b=document.createElement('button');b.type='button';b.textContent='CANCEL CALCULATION';b.onclick=()=>CowNumeric.cancel();$(anchor).after(b)}
cancelButton('integrate');cancelButton('odeSolve');cancelButton('higherDerivative');cancelButton('adaptiveOde');
function integral(id){launch(id,()=>runNumerical(id,{operation:'integrate',expression:$('calcFn').value,variable:$('variable').value,a:num('intA','Lower bound'),b:num('intB','Upper bound')},r=>`∫ ≈ ${fmt(r.value)}\nEstimated absolute error: ${r.error.toExponential(2)}\n${r.evaluations} evaluations · ${r.method}\nSampling estimate only; not a rigorous error bound.`))}
$('integrate').onclick=()=>integral('calcOutput');$('accurateIntegral').onclick=()=>integral('advancedCalcOutput');
function derivative(id,order){launch(id,()=>runNumerical(id,{operation:'derivative',expression:$('calcFn').value,variable:$('variable').value,x:num('atX','Point'),order},r=>`Derivative order ${order} ≈ ${fmt(r)}\nNumerical estimate; not proof of differentiability.`))}
$('deriveAt').onclick=()=>derivative('calcOutput',1);$('higherDerivative').onclick=()=>derivative('advancedCalcOutput',Number($('derivativeOrder').value));
let odeSolution=null;
function solveODE(id){odeSolution=null;launch(id,()=>{const system=$('odeUseSecond').checked,second=$('odeSecond').value.trim();if(system&&!second)throw Error('Enter a second equation.');
 const initial=system?[num('y0','Initial y'),num('odeZ0','Initial z')]:[num('y0','Initial y')];
 const rtol=num('odeTolerance','Relative tolerance'),atol=num('odeAbsTol','Absolute tolerance');
 const job={operation:'ode',expression:$('odeFn').value,second:system?second:null,initial,t0:num('t0','Initial t'),tEnd:num('tEnd','Final t'),threshold:$('odeEvent').value.trim()===''?null:num('odeEvent','Event threshold'),options:{rtol,atol,initialStep:num('step','Initial step'),maxSteps:20000,eventDirection:Number($('odeEventDir').value)}};
 runNumerical(id,job,r=>{odeSolution=r;plotODE(false);const last=r.points.at(-1);return `Method: Dormand–Prince RK45 (5/4)\nStatus: ${r.status}\nEnd: t=${fmt(last.t)}, state=[${last.y.map(fmt).join(', ')}]\nAccepted: ${r.accepted}; rejected: ${r.rejected}; derivative evaluations: ${r.evaluations}\nLocal error targets: rtol=${rtol}, atol=${atol}`+(r.event?`\nEvent near t=${fmt(r.event.t)} (approximate)`:'')+'\nNonstiff systems only. Numerical results are approximate.'});});}
window.CowODE={invalidate:()=>{odeSolution=null;if(['odeOutput','adaptiveOutput'].includes(activeOutput)){jobSequence++;activeOutput=null;CowNumeric.cancel('ODE setup changed.');}const canvas=$('odePlot');canvas.getContext('2d')?.clearRect(0,0,canvas.width,canvas.height);},points:()=>odeSolution?.points.map(p=>({t:p.t,y:[...p.y]}))||[]};
function plotODE(phase){
 if(!odeSolution)return;const canvas=$('odePlot'),ctx=canvas.getContext('2d');if(!ctx)return;
 const points=odeSolution.points;if(phase&&points[0].y.length<2)throw new C.MathError('ODE_INPUT','Phase portrait requires the two-state system option.');
 const pairs=points.map(p=>phase?[p.y[0],p.y[1]]:[p.t,p.y[0]]);
 const xx=pairs.map(p=>p[0]),yy=pairs.map(p=>p[1]);let xmin=Math.min(...xx),xmax=Math.max(...xx),ymin=Math.min(...yy),ymax=Math.max(...yy);
 if(xmax===xmin){xmax++;xmin--}if(ymax===ymin){ymax++;ymin--}
 const w=canvas.width,h=canvas.height,pad=16;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#b8cdb9';ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#5c7969';ctx.lineWidth=1;ctx.beginPath();if(xmin<=0&&xmax>=0){const px=pad+(0-xmin)/(xmax-xmin)*(w-2*pad);ctx.moveTo(px,pad);ctx.lineTo(px,h-pad)}if(ymin<=0&&ymax>=0){const py=h-pad-(0-ymin)/(ymax-ymin)*(h-2*pad);ctx.moveTo(pad,py);ctx.lineTo(w-pad,py)}ctx.stroke();
 ctx.strokeStyle='#173e83';ctx.lineWidth=3;ctx.beginPath();pairs.forEach(([x,y],i)=>{const px=pad+(x-xmin)/(xmax-xmin)*(w-2*pad),py=h-pad-(y-ymin)/(ymax-ymin)*(h-2*pad);if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)});ctx.stroke();
 ctx.fillStyle='#143827';ctx.font='12px sans-serif';ctx.fillText(phase?'y vs z':'y vs t',8,13)
}
$('adaptiveOde').onclick=()=>solveODE('adaptiveOutput');
$('odeSolve').onclick=()=>solveODE('odeOutput');
$('phaseOde').onclick=()=>result('adaptiveOutput',()=>{if(!odeSolution)throw Error('Solve an ODE first.');plotODE(true);return 'PHASE: horizontal y, vertical z · ' + odeSolution.points.length+' plotted states (approximate)'});

// Unit-aware arithmetic: Math.js is authoritative when fully loaded;
// our local dimensional fallback supports a documented subset offline.
$('convert').onclick=()=>result('engOutput',()=>{
 const source=$('units').value;
 if(!window.CalcLabOfflineMath){
   try{const r=CalcLabMath.evaluate(source);if(r.kind!=='unit')throw new Error('Input did not evaluate to a quantity with units.');return `RESULT · ${format(r.value)}\nEngine: Math.js · physical dimensions checked.`}
   catch(e){throw e}
 }
 const r=C.unitCalculation(source);return `RESULT · ${fmt(r.value)} ${r.unit}\nEngine: local dimensional analysis (limited units).\nEstimated from SI conversion factors.`
});

// Offline state reports actual cache evidence; never claims an untested install is complete.
$('offlineCheck').onclick=async ()=>{
 const out=$('offlineOutput');
 if(!('caches' in window)){out.textContent='Cache Storage unavailable. Use HTTPS or localhost.';return}
 try{const manifest=await fetch('./asset-manifest.json').then(r=>r.json());
 const key='cow-'+encodeURIComponent(new URL('./',location.href).href)+'-'+manifest.revision;
 const exists=await caches.has(key), cache=exists?await caches.open(key):null;
 const cached=await Promise.all(manifest.assets.map(async u=>!!(cache&&await cache.match(new URL(u,location.href).href))));
 const mathURL=self.COW_MATH_LOCAL?`./vendor/math.min.js?v=${manifest.revision}`:self.COW_MATH_URL;
 const mathCached=!!(cache&&await cache.match(new URL(mathURL,location.href).href));
 out.textContent=`Release ${manifest.revision} · App files: ${cached.filter(Boolean).length}/${cached.length} cached\nMath.js: ${mathCached?'cached':'not cached'} (${self.COW_MATH_LOCAL?'local vendor':'CDN'})\nCurrent engine: ${window.CalcLabOfflineMath?'limited fallback':'Math.js'}\nSymPy/Pyodide: optional offline runtime; check Symbolic math in Settings.\nVerify by reopening in airplane mode.`;
 }catch(e){out.textContent=error(e)}
};
const version=$('foundationEngineStatus');if(version)version.textContent=(window.CalcLabOfflineMath?'BASIC ENGINE · offline fallback':'ADVANCED ENGINE · Math.js');
})();

;(()=>{'use strict';const $=id=>document.getElementById(id),C=window.CalcLab15;
const read=s=>{if(!s.trim()||!Number.isFinite(Number(s)))throw Error('Enter a finite number in every field.');return Number(s)};
const show=(id,fn)=>{try{$(id).textContent=fn()}catch(e){$(id).textContent=e.message}};
const fmt=x=>Number(x.toPrecision(12)).toString();
$('linearSolve').onclick=()=>show('linearResult',()=>{const rows=$('linearSystem').value.trim().split(/\n|;/).map(r=>r.split(',').map(read));const r=C.solveLinear(rows.map(r=>r.slice(0,-1)),rows.map(r=>r.at(-1)));return r.x.map((v,i)=>`x${i+1} = ${fmt(v)}`).join(' · ')+` | Maximum residual: ${r.residual.toExponential(3)}`});
$('quadSolve').onclick=()=>show('quadResult',()=>{const r=C.quadratic(...['quadA','quadB','quadC'].map(id=>read($(id).value)));return r.real?r.real.map((v,i)=>`x${i+1} = ${fmt(v)}`).join(' · '):`x = ${fmt(r.complex[0])} ± ${fmt(r.complex[1])}i`});
$('notationRun').onclick=()=>show('notationResult',()=>{const r=C.engineeringNotation(read($('notationValue').value),read($('notationDigits').value));return `${r.mantissa} × 10^${r.exponent}`});})();
