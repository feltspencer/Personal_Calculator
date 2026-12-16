/* CalcLab 1.5 integration layer. Preserves 1.4 graph, function, and matrix workflows. */
(function(){'use strict';
const $=id=>document.getElementById(id),C=window.CalcLab15;
const num=(id,name)=>{const v=Number($(id).value);if(!Number.isFinite(v))throw new C.MathError('INPUT',name+' must be a finite number.');return v};
const error=(e)=>`${e.code||'ERROR'}: ${e.message||String(e)}`;
const fmt=(n)=>typeof format==='function'?format(n):String(n);
const result=(id,operation)=>{try{$(id).textContent=operation()}catch(e){$(id).textContent=error(e)}};

// Explicit opt-in computer algebra in a worker, avoiding long calculations on the UI thread.
let casWorker=null,casSeq=0,casJobs=new Map();
function requestCAS(payload){
  if(!window.Worker) return Promise.reject(new Error('This browser does not support symbolic worker calculations.'));
  if(!casWorker){
   casWorker=new Worker('./cas.worker.js');
   casWorker.onmessage=({data})=>{const job=casJobs.get(data.id);if(!job)return;clearTimeout(job.timer);casJobs.delete(data.id);job.resolve(data.response)};
   casWorker.onerror=(ev)=>{for(const job of casJobs.values()){clearTimeout(job.timer);job.reject(new Error('SymPy worker failed to initialize.'))}casJobs.clear();casWorker.terminate();casWorker=null};
  }
  return new Promise((resolve,reject)=>{
   const id=++casSeq,timer=setTimeout(()=>{casJobs.delete(id);casWorker?.terminate();casWorker=null;reject(new Error('Symbolic calculation timed out after 45 seconds. Try a simpler expression.'))},45000);
   casJobs.set(id,{resolve,reject,timer});casWorker.postMessage({id,payload});
  });
}
$('casRun').onclick=async ()=>{
 const button=$('casRun'),status=$('casStatus'),out=$('casOutput'),mathBox=$('casMath');
 button.disabled=true;status.textContent='Initializing symbolic engine / calculating…';out.textContent='';mathBox.replaceChildren();
 try{
  const op=$('casOperation').value,params=window.CalcLab13Params?.values?.()||{};
  const payload={operation:op,expression:$('calcFn').value,variable:$('variable').value,
    lower:$('intA').value,upper:$('intB').value,point:$('atX').value,
    side:$('limitSide').value,order:Number($('derivativeOrder').value),
    useParameters:$('casApplyParams').checked,parameters:params};
  const response=await requestCAS(payload);
  if(!response?.ok)throw new Error(response?.error||'Symbolic calculation failed.');
  out.textContent=`Exact: ${response.exact}`+(response.approximate!==null?`\nNumerical ≈ ${response.approximate}`:'')+(response.warning?`\n${response.warning}`:'');
  if(response.exact&&window.CalcLabMathView){const normalized=response.exact.replace(/\*\*/g,'^');mathBox.replaceChildren(window.CalcLabMathView.create(normalized))}
  status.textContent=response.status==='ok'?'SYMPY · symbolic result':response.status==='unevaluated'?'SYMPY · unevaluated integral':'SYMPY · one-sided limits disagree';
 }catch(e){status.textContent='SYMPY UNAVAILABLE';out.textContent=error(e)+'\nSymbolic math needs an initial internet download. Numerical calculus remains available.'}
 finally{button.disabled=false}
};

// An explicit precision panel avoids changing the floating-point value used by graphs/ODEs.
$('exactCalculate').onclick=()=>result('exactOutput',()=>{
 const source=expr.trim()||String(ans);
 const r=C.rational(source,{digits:Number($('exactDigits').value)});
 return `EXACT  ${r.exact}\nDECIMAL ${r.rounded?'≈ ':'= '}${r.decimal}\n${r.rounded?'Rounded to requested decimal places.':'Exact terminating decimal.'}\nThis view does not replace Ans with a rounded value.`
});

// Advanced numerical integration with convergence and singularity diagnostics.
const integral=()=>{
 const f=CalcLabMath.compile($('calcFn').value),a=num('intA','Lower bound'),b=num('intB','Upper bound');
 const r=C.integrate(x=>Number(f.evaluate({x,t:x})),a,b,{atol:1e-9,rtol:1e-8});
 return `∫ ≈ ${fmt(r.value)}\nEstimated absolute error ≤ ${r.error.toExponential(2)}\n${r.evaluations} evaluations · ${r.method}\nEstimate is numerical, not a rigorous error bound.`;
};
$('integrate').onclick=()=>result('calcOutput',integral);
$('accurateIntegral').onclick=()=>result('advancedCalcOutput',integral);

let odeSolution=null;
function solveODE(){
 const first=CalcLabMath.compile($('odeFn').value);
 const system=$('odeUseSecond').checked,secondText=$('odeSecond').value.trim();
 if(system&&!secondText)throw new C.MathError('ODE_INPUT','Enter a second equation for the two-state system.');
 const second=system?CalcLabMath.compile(secondText):null;
 const initial=system?[num('y0','Initial y'),num('odeZ0','Initial z')]:[num('y0','Initial y')];
 const t0=num('t0','Initial t'),tEnd=num('tEnd','Final t'),initStep=num('step','Initial step'),rtol=num('odeTolerance','Relative tolerance'),atol=num('odeAbsTol','Absolute tolerance');
 const threshold=$('odeEvent').value.trim()===''?null:num('odeEvent','Event threshold');
 const dir=Number($('odeEventDir').value);
 const fn=(t,v)=>{
   const scope={t,x:t,y:v[0],z:v[1]??0};
   const out=[Number(first.evaluate(scope))];if(second)out.push(Number(second.evaluate(scope)));
   return out
 };
 odeSolution=C.odeRK45(fn,t0,initial,tEnd,{rtol,atol,initialStep:initStep,maxSteps:20000,
   event:threshold===null?null:(_t,v)=>v[0]-threshold,eventDirection:dir});
 plotODE(false);
 const last=odeSolution.points.at(-1);
 const message=`Method: Dormand–Prince RK45 (5/4)\nStatus: ${odeSolution.status}\nEnd: t=${fmt(last.t)}, state=[${last.y.map(fmt).join(', ')}]\nAccepted: ${odeSolution.accepted}; rejected: ${odeSolution.rejected}; derivative evaluations: ${odeSolution.evaluations}\nLocal error targets: rtol=${rtol}, atol=${atol}`+(odeSolution.event?`\nEvent near t=${fmt(odeSolution.event.t)} (RK45-refined, approximate)`:'')+'\nNonstiff systems only. Numerical results are approximate.';
 return message
}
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
$('adaptiveOde').onclick=()=>result('adaptiveOutput',solveODE);
$('odeSolve').onclick=()=>result('odeOutput',solveODE);
$('phaseOde').onclick=()=>result('adaptiveOutput',()=>{plotODE(true);return 'PHASE: horizontal y, vertical z · ' + odeSolution.points.length+' plotted states (approximate)'});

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
 const out=$('offlineOutput'),local=['./index.html','./engine.js','./engine-integration.js','./symbolic.py','./cas.worker.js'];
 if(!('caches' in window)){out.textContent='Cache Storage unavailable here. Install via HTTPS on GitHub Pages.';return}
 try{const cached=await Promise.all(local.map(async u=>!!(await caches.match(new URL(u,location.href).href))));
   const remote=await caches.match('https://cdnjs.cloudflare.com/ajax/libs/mathjs/13.2.0/math.min.js');
   out.textContent=`App files: ${cached.filter(Boolean).length}/${local.length} cached\nMath.js: ${remote?'cached from a prior online visit':'not yet cached'}\nSymPy/Pyodide: online on-demand (not guaranteed offline)\nCurrent engine: ${window.CalcLabOfflineMath?'basic fallback':'Math.js advanced'}\nTest in airplane mode for actual offline availability.`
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
