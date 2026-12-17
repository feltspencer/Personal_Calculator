"use strict";
const CalcCore={
 engineering(value,digits=7){if(!Number.isFinite(value))return 'Overflow';if(value===0)return '0';let exp=Math.floor(Math.log10(Math.abs(value))/3)*3;const prefixes={'-12':'p','-9':'n','-6':'µ','-3':'m','0':'','3':'k','6':'M','9':'G','12':'T'};let mant=Number((value/10**exp).toPrecision(digits));if(Math.abs(mant)>=1000){mant/=1000;exp+=3}return String(mant)+(Object.hasOwn(prefixes,exp)?' '+prefixes[exp]:' ×10^'+exp)},
 complex(re,im,polar=false,deg=false){if(![re,im].every(Number.isFinite))throw Error('Nonfinite complex value');if(!polar)return `${re}${im<0?' − ':' + '}${Math.abs(im)}i`;const r=Math.hypot(re,im),theta=Math.atan2(im,re)*(deg?180/Math.PI:1);return `${Number(r.toPrecision(10))} ∠ ${Number(theta.toPrecision(10))}${deg?'°':' rad'}`},
 integrate(f,a,b,tol=1e-8){const engine=typeof window!=='undefined'?window.CalcLab15:require('./engine.js');return engine.integrate(f,a,b,{atol:tol,rtol:tol})},
 derivative(f,x,order=1){
 if(!Number.isInteger(order)||order<0||order>6||!Number.isFinite(x))throw Error('Invalid derivative input');if(!order)return f(x);
 // Centered finite difference with Richardson extrapolation and stability check.
 const bin=(n,k)=>{let v=1;for(let i=1;i<=k;i++)v=v*(n-i+1)/i;return v};
 const estimate=h=>{let sum=0;for(let k=0;k<=order;k++){const v=f(x+(order/2-k)*h);if(!Number.isFinite(v))throw Error('Derivative domain error');sum+=(-1)**k*bin(order,k)*v}return sum/h**order};
 let prev=null,best=null,err=Infinity;for(let i=0;i<9;i++){const h=.5*Math.max(1,Math.abs(x))/2**i;const a=estimate(h),b=estimate(h/2),r=(4*b-a)/3;if(prev!==null){const e=Math.abs(r-prev);if(e<err){err=e;best=r}}prev=r;}if(best===null||err>1e-5*Math.max(1,Math.abs(best)))throw Error('Derivative accuracy not established');
 // Compare one-sided first derivatives at every point, including higher-order requests.
 const h=1e-5*Math.max(1,Math.abs(x)),v=f(x),l=(3*v-4*f(x-h)+f(x-2*h))/(2*h),r=(-3*v+4*f(x+h)-f(x+2*h))/(2*h);
 if(![l,r].every(Number.isFinite)||Math.abs(l-r)>1e-4*Math.max(1,Math.abs(l),Math.abs(r)))throw Error('Derivative not established: one-sided slopes disagree');return best;
 },
 limit(f,x,side='both'){if(!Number.isFinite(x))throw Error('Invalid limit point');const sample=sgn=>{let prev=null,best=null,err=Infinity;for(let i=2;i<=7;i++){const h=10**(-i)*Math.max(1,Math.abs(x)),v=f(x+sgn*h);if(!Number.isFinite(v))throw Error('Limit not established');if(prev!==null){const e=Math.abs(v-prev);if(e<err){err=e;best=v}}prev=v;}if(best===null||err>1e-6*Math.max(1,Math.abs(best)))throw Error('Limit not established; use symbolic limit');return best};if(side==='left')return sample(-1);if(side==='right')return sample(1);const l=sample(-1),r=sample(1);if(Math.abs(l-r)>1e-5*Math.max(1,Math.abs(l),Math.abs(r)))throw Error('Two-sided limit not established');return (l+r)/2},

};
if(typeof module!=='undefined')module.exports=CalcCore;
