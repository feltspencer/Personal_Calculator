/* Isolated numerical engine; all inputs are structured data, never executable user code. */
'use strict';self.window=self;
const rev=new URL(self.location.href).searchParams.get('v')||'2130';
importScripts('../../vendor/math-config.js?v='+rev,'../math/foundation.js?v='+rev,'../math/engine.js?v='+rev,'../math/core.js?v='+rev);
let full=false;
function initialize(useFull){if(useFull&&!full){importScripts(self.COW_MATH_LOCAL?'../../vendor/math.min.js?v='+rev:self.COW_MATH_URL);full=!!self.math&&!self.math.__offlineFallback;if(!full)throw Error('Math.js unavailable in worker')}
 if(!useFull&&!self.math){importScripts('../math/offline-core.js?v='+rev)}
 if(useFull!==full)throw Error('Worker engine differs from current calculator; retry.');}
self.onmessage=({data})=>{const {id,job}=data;try{initialize(job.full);const scope=JSON.parse(job.scopeJSON,job.full?self.math.reviver:undefined);const E=CalcFoundation.engine({math:self.math,angle:job.angle,functions:job.functions,scope});const C=self.CalcLab15;
 const evaluate=(s,sc)=>{const r=E.evaluate(s,{scope:sc});if(r.kind!=='number')throw Error('Numerical calculus requires a real number');return r.value};
 const f=x=>{try{return evaluate(job.expression,{[job.variable||'x']:x})}catch(e){if(/NONFINITE|UNDEFINED/.test(e.code||'')||/nonfinite|undefined real result/i.test(e.message))return NaN;throw e}};let result;
 if(job.operation==='integrate')result=C.integrate(f,job.a,job.b);
 else if(job.operation==='derivative')result=CalcCore.derivative(f,job.x,job.order);
 else if(job.operation==='limit')result=CalcCore.limit(f,job.x,job.side);
 else if(job.operation==='root'){let a=job.a,b=job.b,fa=f(a),fb=f(b);if(!(a<b)||![fa,fb].every(Number.isFinite))throw Error('Enter a finite increasing bracket.');if(fa===0)result=a;else if(fb===0)result=b;else{if(Math.sign(fa)===Math.sign(fb))throw Error('Root bracket must have opposite signs.');for(let i=0;i<80;i++){const m=a+(b-a)/2,v=f(m);if(!Number.isFinite(v))throw Error('Nonfinite value inside root bracket.');if(Math.abs(v)<1e-10){result=m;break}if(Math.sign(v)===Math.sign(fa)){a=m;fa=v}else b=m;}if(result===undefined)throw Error('Root residual not established; possible discontinuity.')}}
 else if(job.operation==='ode'){const rhs=(t,v)=>{const sc={x:t,t,y:v[0],z:v[1]??0};return [evaluate(job.expression,sc),...(job.second?[evaluate(job.second,sc)]:[])]};result=C.odeRK45(rhs,job.t0,job.initial,job.tEnd,{...job.options,event:job.threshold===null?null:(_t,v)=>v[0]-job.threshold})}
 else throw Error('Unknown numerical operation');self.postMessage({id,result});
 }catch(e){self.postMessage({id,error:{code:e.code||'ERROR',message:String(e.message||e)}})}};
