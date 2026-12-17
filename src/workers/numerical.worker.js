/* Isolated numerical engine; all inputs are structured data, never executable user code. */
'use strict';self.window=self;
const rev=new URL(self.location.href).searchParams.get('v')||'2011';
importScripts('../../vendor/math-config.js?v='+rev,'../math/foundation.js?v='+rev,'../math/engine.js?v='+rev,'../math/core.js?v='+rev);
let full=false;
function initialize(useFull){if(useFull&&!full){importScripts(self.COW_MATH_LOCAL?'../../vendor/math.min.js?v='+rev:self.COW_MATH_URL);full=!!self.math&&!self.math.__offlineFallback;if(!full)throw Error('Math.js unavailable in worker')}
 if(!useFull&&!self.math){importScripts('../math/offline-core.js?v='+rev)}
 if(useFull!==full)throw Error('Worker engine differs from current calculator; retry.');}
self.onmessage=({data})=>{const {id,job}=data;try{initialize(job.full);const scope=JSON.parse(job.scopeJSON,job.full?self.math.reviver:undefined);const E=CalcFoundation.engine({math:self.math,angle:job.angle,functions:job.functions,scope});const C=self.CalcLab15;
 const evaluate=(s,sc)=>{const r=E.evaluate(s,{scope:sc});if(r.kind!=='number')throw Error('Numerical calculus requires a real number');return r.value};
 const f=x=>{try{return evaluate(job.expression,{x,t:x,[job.variable||'x']:x})}catch(e){if(/NONFINITE|UNDEFINED/.test(e.code||'')||/nonfinite|undefined real result/i.test(e.message))return NaN;throw e}};let result;
 if(job.operation==='integrate')result=C.integrate(f,job.a,job.b);
 else if(job.operation==='derivative')result=CalcCore.derivative(f,job.x,job.order);
 else if(job.operation==='ode'){const rhs=(t,v)=>{const sc={x:t,t,y:v[0],z:v[1]??0};return [evaluate(job.expression,sc),...(job.second?[evaluate(job.second,sc)]:[])]};result=C.odeRK45(rhs,job.t0,job.initial,job.tEnd,{...job.options,event:job.threshold===null?null:(_t,v)=>v[0]-job.threshold})}
 else throw Error('Unknown numerical operation');self.postMessage({id,result});
 }catch(e){self.postMessage({id,error:{code:e.code||'ERROR',message:String(e.message||e)}})}};
