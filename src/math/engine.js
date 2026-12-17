/* CalcLab 1.5: deterministic numerical algorithms, exact rational arithmetic,
   dimensional-analysis fallback. No eval(), Function(), or dynamic imports. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.CalcLab15=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
class MathError extends Error {constructor(code,message){super(message);this.name='MathError';this.code=code}}
const finite=(n,name)=>{if(!Number.isFinite(n))throw new MathError('NONFINITE',`${name} must be finite.`);return n};
// Share a single evaluation budget across the original attempt and a finite-endpoint
// smoothing retry. Do not retry arbitrary oscillation or interior discontinuity failures.
function integrate(f,a,b,options={}){
 const maxEvals=options.maxEvals??200000;let calls=0;
 const bounded=x=>{if(++calls>maxEvals)throw new MathError('NO_CONVERGENCE','Integration evaluation limit exceeded.');return f(x)};
 const done=r=>({...r,evaluations:calls});
 try{return done(integrateAttempt(bounded,a,b,options));}catch(e){
  if(!e.endpointDepth||!Number.isFinite(bounded(a))||!Number.isFinite(bounded(b)))throw e;
  const width=b-a;
  const smooth=t=>{if(t===0||t===1)return 0;const u=1-t,x=t<=.5?a+width*t*t*(3-2*t):b-width*u*u*(3-2*u);return bounded(x)*6*t*u*width;};
  const r=integrateAttempt(smooth,0,1,options);return done({...r,method:'endpoint-smoothed '+r.method});
 }
}
function integrateAttempt(f,a,b,{atol=1e-9,rtol=1e-8,maxEvals=200000,maxDepth=24}={}){
 a=finite(a,'Lower bound');b=finite(b,'Upper bound');if(!(atol>0)||!(rtol>=0)||atol<1e-15)throw new MathError('TOLERANCE','Invalid integration tolerance.');
 if(a===b)return {value:0,error:0,evaluations:0,converged:true,method:'adaptive Simpson'};
 // Endpoint transformation for integrable singularities; verify by interior extrapolation.
 const original=f,lo=a,hi=b;
 if(!Number.isFinite(f(a))||!Number.isFinite(f(b))){
  const left=!Number.isFinite(f(a)),right=!Number.isFinite(f(b));
  if(left&&right)throw new MathError('DOMAIN','Both endpoints singular; split the interval.');
  f=t=>{const u=left?t:1-t;const x=left?lo+(hi-lo)*u*u:hi-(hi-lo)*u*u;return original(x)*2*(hi-lo)*u};
  const transformed=f;f=t=>{if((left&&t===0)||(!left&&t===1)){const q=left?1e-5:1-1e-5,r=left?5e-6:1-5e-6;const v=transformed(q),w=transformed(r);if(!Number.isFinite(w)||Math.abs(v-w)>1e-5*Math.max(1,Math.abs(w)))throw new MathError('DOMAIN','Endpoint singularity not resolved.');return w;}return transformed(t)};a=0;b=1;
 }
 let calls=0;function value(x){if(++calls>maxEvals)throw new MathError('NO_CONVERGENCE','Integration evaluation limit exceeded.');const v=Number(f(x));if(!Number.isFinite(v))throw new MathError('DOMAIN',`Nonfinite integrand near x=${x}.`);return v}
 let totalError=0;
 const S=(x,y,fx,fmid,fy)=>(y-x)*(fx+4*fmid+fy)/6;
 // An uneven initial partition reduces Simpson aliasing on oscillatory functions
 // that vanish or repeat at the interval's endpoints and midpoint.
 const splits=Array.from({length:17},(_,i)=>i===0?0:i===16?1:(i+0.21*Math.sin(i*2.399963229728653))/16);
 const cells=[];let combined=0;
 for(let i=0;i<splits.length-1;i++){
  const x=a+(b-a)*splits[i],y=i===splits.length-2?b:a+(b-a)*splits[i+1];
  const fx=value(x),fy=value(y),mid=(x+y)/2,fmid=value(mid),whole=S(x,y,fx,fmid,fy);
  cells.push({x,y,fx,fy,fmid,whole,fraction:splits[i+1]-splits[i]});combined+=whole;
 }
 const tolerance=Math.max(atol,Math.abs(combined)*rtol);
 function recur(x,y,fx,fmid,fy,whole,depth,budget){const center=(x+y)/2,left=(x+center)/2,right=(center+y)/2;
 if(left===x||right===y)throw new MathError('RESOLUTION','Floating-point resolution prevents further subdivision.');
 const fl=value(left),fr=value(right),sl=S(x,center,fx,fl,fmid),sr=S(center,y,fmid,fr,fy),err=Math.abs(sl+sr-whole)/15;
 if(err<=budget){
   // Independent off-grid probes detect many false convergence cases.
   const q=x+(y-x)*0.3819660120001051, z=value(q), u=(q-x)/(y-x);
   const predicted=fx*2*(u-.5)*(u-1)-4*fmid*u*(u-1)+fy*2*u*(u-.5);
   if(Math.abs(z-predicted)*Math.abs(y-x)<=Math.max(budget*64,Math.abs(sl+sr)*1e-7)){totalError+=err;return sl+sr+(sl+sr-whole)/15}
 }
 if(depth>=maxDepth){const e=new MathError('NO_CONVERGENCE','Integration did not meet requested tolerance; possible discontinuity or singularity.');e.endpointDepth=x===a||y===b;throw e;}
 return recur(x,center,fx,fl,fmid,sl,depth+1,budget/2)+recur(center,y,fmid,fr,fy,sr,depth+1,budget/2)}
 const integrated=cells.reduce((sum,c)=>sum+recur(c.x,c.y,c.fx,c.fmid,c.fy,c.whole,0,tolerance*c.fraction),0);
 return {value:integrated,error:totalError,evaluations:calls,converged:true,method:'partitioned adaptive Simpson'}
}
function rk45Step(f,t,y,h,inc){
 const dim=y.length;
 const check=(v)=>{if(!Array.isArray(v)||v.length!==dim||v.some(x=>!Number.isFinite(x)))throw new MathError('ODE_DOMAIN','ODE derivative is nonfinite or has the wrong dimension.');return v};
 const state=(coeff,ks)=>y.map((v,i)=>v+h*coeff.reduce((s,c,j)=>s+c*ks[j][i],0));
 const k1=check(f(t,y.slice()));inc();
 const k2=check(f(t+h/5,state([1/5],[k1])));inc();
 const k3=check(f(t+3*h/10,state([3/40,9/40],[k1,k2])));inc();
 const k4=check(f(t+4*h/5,state([44/45,-56/15,32/9],[k1,k2,k3])));inc();
 const k5=check(f(t+8*h/9,state([19372/6561,-25360/2187,64448/6561,-212/729],[k1,k2,k3,k4])));inc();
 const k6=check(f(t+h,state([9017/3168,-355/33,46732/5247,49/176,-5103/18656],[k1,k2,k3,k4,k5])));inc();
 const high=state([35/384,0,500/1113,125/192,-2187/6784,11/84],[k1,k2,k3,k4,k5,k6]);
 const k7=check(f(t+h,high.slice()));inc();
 const low=state([5179/57600,0,7571/16695,393/640,-92097/339200,187/2150,1/40],[k1,k2,k3,k4,k5,k6,k7]);
 if(high.some(x=>!Number.isFinite(x)))throw new MathError('ODE_DOMAIN','ODE state diverged.');
 return {y:high,err:high.map((v,i)=>v-low[i]),k1,k7}
}
function odeRK45(f,t0,y0,tEnd,options={}){
 const {rtol=1e-6,atol=1e-9,initialStep=0.1,maxSteps=50000,maxPoints=4000,event=null,eventDirection=0}=options;
 finite(t0,'Initial t');finite(tEnd,'Final t');if(!Array.isArray(y0)||!y0.length||y0.length>12||y0.some(x=>!Number.isFinite(x)))throw new MathError('ODE_INPUT','Initial state must contain 1–12 finite numbers.');
 if(!(rtol>0&&rtol<0.5)||!(atol>0)||!(initialStep>0)||!(maxSteps>0)||!(maxPoints>=10))throw new MathError('ODE_INPUT','Invalid tolerances, initial step, or limits.');
 const dir=Math.sign(tEnd-t0)||1,period=Math.abs(tEnd-t0);let h=dir*Math.min(initialStep,period||initialStep),t=t0,y=y0.slice();
 let accepted=0,rejected=0,evaluations=0,maxErrorNorm=0,lastEvent=null;
 const points=[{t,y:y.slice()}];if(!period)return {points,accepted,rejected,evaluations,event:null,status:'finished',method:'Dormand–Prince RK45 (5/4)'};
 let priorEvent=null;if(event){priorEvent=Number(event(t,y.slice()));if(!Number.isFinite(priorEvent))throw new MathError('ODE_EVENT','Event function must be finite.');if(priorEvent===0){const initialEvent={t,y:y.slice(),approximate:false};return {points,accepted,rejected,evaluations,event:initialEvent,status:'event',method:'Dormand–Prince RK45 (5/4)',maxErrorNorm}}}
 for(let tries=0;tries<maxSteps;tries++){
  if(dir*(tEnd-t)<=Math.max(1e-14,Math.abs(tEnd)*1e-14))return {points,accepted,rejected,evaluations,event:lastEvent,status:lastEvent?'event':'finished',method:'Dormand–Prince RK45 (5/4)',maxErrorNorm};
  if(Math.abs(h)>Math.abs(tEnd-t))h=tEnd-t;
  if(t+h===t)throw new MathError('ODE_STEP','Step size fell below floating-point resolution (possible stiffness).');
  let stage;try{stage=rk45Step(f,t,y,h,()=>evaluations++)}catch(e){if(e instanceof MathError)throw e;throw new MathError('ODE_FUNCTION',String(e.message||e))}
  const norm=Math.sqrt(stage.err.reduce((s,v,i)=>s+(v/(atol+rtol*Math.max(Math.abs(y[i]),Math.abs(stage.y[i]))))**2,0)/y.length);
  const factor=norm===0?5:Math.max(0.2,Math.min(5,0.9*Math.pow(norm,-0.2)));
  maxErrorNorm=Math.max(maxErrorNorm,Math.min(norm,1e12));
  if(norm<=1){
   const prevT=t,prevY=y;t+=h;y=stage.y;accepted++;
   if(event){const after=Number(event(t,y.slice()));if(!Number.isFinite(after))throw new MathError('ODE_EVENT','Event function became nonfinite.');
    const crossed=priorEvent!==0&&(after===0||Math.sign(priorEvent)!==Math.sign(after));const slope=after-priorEvent;
    if(crossed&&(!eventDirection||Math.sign(slope/h)===Math.sign(eventDirection))){
      // Locate the crossing by bisection and accurate RK45 substeps, not by
      // linearly interpolating a nonlinear state. Still an approximation.
      let lo=0,hi=1,sLo=priorEvent;
      let best={t,y:y.slice()};
      for(let j=0;j<35;j++){
       const w=(lo+hi)/2;
       const candidate=rk45Step(f,prevT,prevY,h*w,()=>evaluations++).y;
       const v=Number(event(prevT+h*w,candidate.slice()));
       if(!Number.isFinite(v))throw new MathError('ODE_EVENT','Event function became nonfinite.');
       best={t:prevT+h*w,y:candidate};
       if(v===0||Math.abs(hi-lo)*Math.abs(h)<=Math.max(1e-12,Math.abs(h)*1e-11))break;
       if(Math.sign(v)===Math.sign(sLo)){lo=w;sLo=v}else hi=w;
      }
      lastEvent={...best,approximate:true};
      points.push({t:lastEvent.t,y:lastEvent.y.slice()});return {points,accepted,rejected,evaluations,event:lastEvent,status:'event',method:'Dormand–Prince RK45 (5/4)',maxErrorNorm};
    }priorEvent=after;
   }
   // Keep end points and downsample in long runs instead of exhausting phone memory.
   if(points.length<maxPoints-1||dir*(tEnd-t)<=Math.max(1e-14,Math.abs(tEnd)*1e-14))points.push({t,y:y.slice()});
   h*=Math.max(0.2,Math.min(5,factor));
  }else{rejected++;h*=Math.max(0.1,Math.min(0.8,factor));}
 }
 throw new MathError('NO_CONVERGENCE','ODE exceeded the step limit; the system may be stiff or discontinuous. Try a different solver or reduce the interval.');
}
// Rational expression parser. Fractions are exact; decimal representation can be rounded.
function rational(source,{digits=40}={}){
 if(!Number.isInteger(digits)||digits<1||digits>100)throw new MathError('PRECISION','Decimal digits must be 1–100.');
 if(typeof source!=='string'||source.length>250)throw new MathError('INPUT_LIMIT','Precise arithmetic accepts up to 250 characters.');
 const toks=[];const regex=/\s*((?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[()+\-*/^])\s*/gy;let i=0,m;
 while(i<source.length){regex.lastIndex=i;m=regex.exec(source);if(!m)throw new MathError('SYNTAX','Precise arithmetic supports numbers, parentheses, +, −, ×, ÷, and ^ only.');toks.push(m[1]);i=regex.lastIndex;if(toks.length>150)throw new MathError('INPUT_LIMIT','Expression has too many tokens.');}
 if(!toks.length)throw new MathError('EMPTY','Enter an expression.');let at=0;const peek=()=>toks[at];
 const gcd=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b){[a,b]=[b,a%b]}return a||1n};
 const make=(n,d=1n)=>{if(d===0n)throw new MathError('DIV_ZERO','Division by zero.');if(d<0n){n=-n;d=-d}let k=gcd(n,d);n/=k;d/=k;if(n.toString().length>2500||d.toString().length>2500)throw new MathError('INPUT_LIMIT','Exact result exceeds 2,500 digits.');return {n,d}};
 const asNum=(t)=>{const [base,expstr='0']=t.toLowerCase().split('e'),p=base.indexOf('.'),fract=p<0?0:base.length-p-1,ex=Number(expstr);if(!Number.isInteger(ex)||Math.abs(ex)>2000)throw new MathError('INPUT_LIMIT','Exponent exceeds supported range.');const digitsOnly=base.replace('.','');const e=ex-fract;return e>=0?make(BigInt(digitsOnly)*10n**BigInt(e)):make(BigInt(digitsOnly),10n**BigInt(-e))};
 const op=(a,b,sign)=>sign==='+'?make(a.n*b.d+b.n*a.d,a.d*b.d):sign==='-'?make(a.n*b.d-b.n*a.d,a.d*b.d):sign==='*'?make(a.n*b.n,a.d*b.d):make(a.n*b.d,a.d*b.n);
 function primary(){const t=peek();if(t==='('){at++;const v=sum();if(peek()!==')')throw new MathError('SYNTAX','Missing closing parenthesis.');at++;return v}if(t&&/^(\d|\.)/.test(t)){at++;return asNum(t)}throw new MathError('SYNTAX','Unexpected token '+String(t))}
 function power(){let v=primary();if(peek()==='^'){at++;const e=unary();if(e.d!==1n||e.n>1000n||e.n< -1000n)throw new MathError('EXPONENT','Exact exponents must be integers from −1000 to 1000.');v=e.n>=0n?make(v.n**e.n,v.d**e.n):make(v.d**(-e.n),v.n**(-e.n))}return v}
 function unary(){if(peek()==='+'){at++;return unary()}if(peek()==='-'){at++;const v=unary();return make(-v.n,v.d)}return power()}
 function mult(){let v=unary();while(peek()==='*'||peek()==='/'){const s=toks[at++];v=op(v,unary(),s)}return v}
 function sum(){let v=mult();while(peek()==='+'||peek()==='-'){const s=toks[at++];v=op(v,mult(),s)}return v}
 const v=sum();if(at!==toks.length)throw new MathError('SYNTAX','Unexpected token '+peek());
 const negative=v.n<0n,abs=negative?-v.n:v.n,integer=abs/v.d,remainder=abs%v.d;
 let out=(negative?'-':'')+integer.toString(),fraction='';let r=remainder;for(let k=0;k<digits+1&&r;k++){r*=10n;fraction+=(r/v.d).toString();r%=v.d}
 const rounded=r!==0n||fraction.length>digits;let keep=fraction.slice(0,digits);if(fraction.length>digits&&Number(fraction[digits])>=5){let s=BigInt(keep||'0')+1n;keep=s.toString().padStart(digits,'0');if(keep.length>digits){out=(negative?'-':'')+(integer+1n);keep='0'.repeat(digits)}}
 if(keep)out+='.'+keep;return {numerator:v.n.toString(),denominator:v.d.toString(),exact:v.d===1n?v.n.toString():v.n+'/'+v.d,decimal:out,rounded,precision:digits,kind:'rational'}
}
const D=(l=0,m=0,t=0,i=0,k=0)=>[l,m,t,i,k];
const UNITS={
 m:[1,D(1)],cm:[.01,D(1)],mm:[.001,D(1)],km:[1000,D(1)],um:[1e-6,D(1)],'µm':[1e-6,D(1)],inch:[.0254,D(1)],in:[.0254,D(1)],ft:[.3048,D(1)],mi:[1609.344,D(1)],
 s:[1,D(0,0,1)],ms:[.001,D(0,0,1)],minute:[60,D(0,0,1)],min:[60,D(0,0,1)],h:[3600,D(0,0,1)],hr:[3600,D(0,0,1)],
 kg:[1,D(0,1)],g:[.001,D(0,1)],mg:[1e-6,D(0,1)],lb:[.45359237,D(0,1)],
 A:[1,D(0,0,0,1)],mA:[.001,D(0,0,0,1)],uA:[1e-6,D(0,0,0,1)],'µA':[1e-6,D(0,0,0,1)],K:[1,D(0,0,0,0,1)],
 N:[1,D(1,1,-2)],kN:[1000,D(1,1,-2)],J:[1,D(2,1,-2)],kJ:[1000,D(2,1,-2)],W:[1,D(2,1,-3)],kW:[1000,D(2,1,-3)],
 Pa:[1,D(-1,1,-2)],kPa:[1000,D(-1,1,-2)],bar:[1e5,D(-1,1,-2)],psi:[6894.757293168,D(-1,1,-2)],
 Hz:[1,D(0,0,-1)],kHz:[1e3,D(0,0,-1)],MHz:[1e6,D(0,0,-1)],GHz:[1e9,D(0,0,-1)],
 C:[1,D(0,0,1,1)],mC:[.001,D(0,0,1,1)],V:[1,D(2,1,-3,-1)],mV:[.001,D(2,1,-3,-1)],
 ohm:[1,D(2,1,-3,-2)],'Ω':[1,D(2,1,-3,-2)],kohm:[1e3,D(2,1,-3,-2)],'kΩ':[1e3,D(2,1,-3,-2)],
 F:[1,D(-2,-1,4,2)],mF:[1e-3,D(-2,-1,4,2)],uF:[1e-6,D(-2,-1,4,2)],'µF':[1e-6,D(-2,-1,4,2)],nF:[1e-9,D(-2,-1,4,2)],
 rad:[1,D()],deg:[Math.PI/180,D()]
};
function parseUnit(source){source=String(source).trim();if(source.length>80)throw new MathError('UNIT','Unit expression too long.');if(!source||source==='1')return {factor:1,dims:D(),name:''};
 let factor=1,dims=D(),sign=1;const re=/\s*([*/]|(?:[A-Za-zµΩ]+)(?:\^-?\d+)?)\s*/gy;let i=0,m,prior=false;
 while(i<source.length){re.lastIndex=i;m=re.exec(source);if(!m)throw new MathError('UNIT','Invalid unit syntax: '+source.slice(i));const p=m[1];i=re.lastIndex;
 if(p==='*'||p==='/'){if(!prior)throw new MathError('UNIT','Unexpected unit operator.');sign=p==='/'?-1:1;prior=false;continue}
 const arr=/^([A-Za-zµΩ]+)(?:\^(-?\d+))?$/.exec(p),item=UNITS[arr[1]];if(!item)throw new MathError('UNKNOWN_UNIT','Unknown unit '+arr[1]);const e=Number(arr[2]||1)*sign;if(Math.abs(e)>12)throw new MathError('UNIT','Unit power out of range.');factor*=item[0]**e;dims=dims.map((v,j)=>v+item[1][j]*e);sign=1;prior=true
 }if(!prior)throw new MathError('UNIT','Unit expression ends with an operator.');return {factor,dims,name:source}
}
function parseQuantity(s){const m=/^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s+(.+?)\s*$/.exec(s);if(!m)throw new MathError('UNIT_INPUT','Use a quantity such as 5 m or 20 cm.');const value=finite(Number(m[1]),'Quantity'),u=parseUnit(m[2]);return {value,unit:u.name,dims:u.dims,si:finite(value*u.factor,'SI quantity'),factor:u.factor}}
const same=(a,b)=>a.every((v,i)=>v===b[i]);
function unitCalculation(source){source=String(source).trim();if(source.length>180)throw new MathError('INPUT_LIMIT','Unit expression too long.');
 const conversion=/^(.+)\s+to\s+(.+)$/i.exec(source)||/^(.+\s+\S+)\s+in\s+(.+)$/i.exec(source);
 if(conversion){const from=parseQuantity(conversion[1]),dest=parseUnit(conversion[2]);if(!same(from.dims,dest.dims))throw new MathError('DIMENSION_MISMATCH','Incompatible units or dimensions.');return {value:finite(from.si/dest.factor,'Converted quantity'),unit:dest.name,dims:dest.dims,engine:'offline-unit',approximate:true}}
 const operation=/^(.+?)\s+([+*\/-])\s+(.+)$/.exec(source);
 if(operation){const a=parseQuantity(operation[1]),b=parseQuantity(operation[3]),op=operation[2];if((op==='+'||op==='-')&&!same(a.dims,b.dims))throw new MathError('DIMENSION_MISMATCH','Cannot add or subtract different physical dimensions.');
 if(op==='/'&&b.si===0)throw new MathError('DIV_ZERO','Division by a zero-valued quantity.');
 const v=op==='+'?a.si+b.si:op==='-'?a.si-b.si:op==='*'?a.si*b.si:a.si/b.si;if(!Number.isFinite(v))throw new MathError('NONFINITE','Unit result is not finite.');
 const dims=op==='+'||op==='-'?a.dims:a.dims.map((n,j)=>n+(op==='*'?1:-1)*b.dims[j]);
 if(op==='+'||op==='-')return {value:finite(v/a.factor,'Converted quantity'),unit:a.unit,dims,engine:'offline-unit',approximate:true};
 const labels=['m','kg','s','A','K'];const u=labels.map((n,j)=>dims[j]===0?'':n+(dims[j]===1?'':'^'+dims[j])).filter(Boolean).join(' · ')||'1';return {value:v,unit:u,dims,engine:'offline-unit',approximate:true}}
 const q=parseQuantity(source);return {value:q.value,unit:q.unit,dims:q.dims,engine:'offline-unit',approximate:true}
}
// Engineering solvers: scaled partial pivoting and stable quadratic formula.
function solveLinear(A,b){
 const n=A.length;if(n<2||n>8||b.length!==n||A.some(r=>r.length!==n)||[...A.flat(),...b].some(v=>!Number.isFinite(v)))throw new MathError('INPUT','Enter a square 2–8 equation system with finite coefficients.');
 const m=A.map((r,i)=>[...r,b[i]]),scale=A.map(r=>Math.max(...r.map(Math.abs)));
 for(let k=0;k<n;k++){
  let p=k;for(let i=k+1;i<n;i++)if(Math.abs(m[i][k])/(scale[i]||1)>Math.abs(m[p][k])/(scale[p]||1))p=i;
  if(!scale[p]||Math.abs(m[p][k])/scale[p]<1e-13)throw new MathError('SINGULAR','No reliable unique solution; system is singular or nearly singular.');
  [m[k],m[p]]=[m[p],m[k]];[scale[k],scale[p]]=[scale[p],scale[k]];
  for(let i=k+1;i<n;i++){const f=m[i][k]/m[k][k];m[i][k]=0;for(let j=k+1;j<=n;j++)m[i][j]-=f*m[k][j];}
 }
 const x=Array(n).fill(0);for(let i=n-1;i>=0;i--){let v=m[i][n];for(let j=i+1;j<n;j++)v-=m[i][j]*x[j];x[i]=finite(v/m[i][i],'Solution');}
 const residual=finite(Math.max(...A.map((r,i)=>Math.abs(r.reduce((v,a,j)=>v+a*x[j],0)-b[i]))),'Residual');return {x,residual};
}
function quadratic(a,b,c){[a,b,c].forEach(v=>finite(v,'Coefficient'));if(a===0){if(b===0)throw new MathError('INPUT',c===0?'Infinitely many solutions.':'No solution.');return {real:[finite(-c/b,'Root')]};}
 const scale=Math.max(Math.abs(a),Math.abs(b),Math.abs(c));a/=scale;b/=scale;c/=scale;if(a===0)throw new MathError('RANGE','Coefficient range too large.');const d=b*b-4*a*c;
 if(d<0)return {complex:[finite(-b/(2*a),'Real part'),finite(Math.sqrt(-d)/(2*Math.abs(a)),'Imaginary part')]};
 if(d===0)return {real:[finite(-b/(2*a),'Root')]};const q=-0.5*(b+(b<0?-1:1)*Math.sqrt(d));return {real:[finite(q/a,'Root'),finite(c/q,'Root')].sort((x,y)=>x-y)};
}
function engineeringNotation(x,digits=6){finite(x,'Value');if(!Number.isInteger(digits)||digits<1||digits>15)throw new MathError('INPUT','Use 1–15 significant digits.');if(x===0)return {mantissa:0,exponent:0};let e=Math.floor(Math.log10(Math.abs(x))/3)*3; e=Math.max(-321,Math.min(306,e));let m=Number((x/10**e).toPrecision(digits));if(Math.abs(m)>=1000){m/=1000;e+=3;}return {mantissa:m,exponent:e};}
return {MathError,solveLinear,quadratic,engineeringNotation,integrate,odeRK45,rational,parseUnit,unitCalculation,constants:{c:{value:299792458,unit:'m/s',exact:true},g0:{value:9.80665,unit:'m/s^2',exact:true},h:{value:6.62607015e-34,unit:'J*s',exact:true},e:{value:1.602176634e-19,unit:'C',exact:true},kB:{value:1.380649e-23,unit:'J/K',exact:true}}};
});
