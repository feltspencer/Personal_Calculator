/* Limited offline fallback. This does not replace Math.js/SymPy. No eval/Function. */
(function(){
if(typeof window.math?.evaluate==='function')return;
const fn={sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,sqrt:Math.sqrt,cbrt:Math.cbrt,nthRoot:(x,y)=>{if(!Number.isFinite(x)||!Number.isFinite(y)||y===0||(x===0&&y<0)||(x<0&&(!Number.isInteger(y)||Math.abs(y%2)!==1)))throw Error("Undefined real root");return x<0?-Math.pow(-x,1/y):Math.pow(x,1/y)},abs:Math.abs,exp:Math.exp,log:Math.log,ln:Math.log,log10:Math.log10,floor:Math.floor,ceil:Math.ceil,round:Math.round,min:Math.min,max:Math.max};
function evaluate(source,scope={}){
 const src=String(source).trim().replace(/π/g,'pi').replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-');
 const tokens=[];const re=/\s*([A-Za-z_][A-Za-z_0-9]*|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[()+\-*/^!,])\s*/gy;
 let i=0,m;while(i<src.length){re.lastIndex=i;m=re.exec(src);if(!m)throw Error('Unsupported expression near: '+src.slice(i,i+10));tokens.push(m[1]);i=re.lastIndex}let at=0;
 const peek=()=>tokens[at],take=t=>{if(peek()!==t)throw Error('Expected '+t);at++};
 function atom(){const t=peek();if(t===undefined)throw Error('Incomplete expression');if(t==='('){at++;const v=add();take(')');return v}if(t==='+'){at++;return atom()}if(t==='-'){at++;return -powerPrefix()}if(/^(?:\d|\.)/.test(t)){at++;return Number(t)}if(/^[A-Za-z_]/.test(t)){at++;if(peek()==='('){at++;const args=[];if(peek()!==')'){args.push(add());while(peek()===','){at++;args.push(add())}}take(')');const f=scope[t]??fn[t];if(typeof f!=='function')throw Error('Unknown function: '+t);return f(...args)}if(Object.prototype.hasOwnProperty.call(scope,t))return scope[t];if(t==='pi')return Math.PI;if(t==='e')return Math.E;throw Error('Unknown variable: '+t)}throw Error('Unexpected token: '+t)}
 function powerPrefix(){return exponent()}function exponent(){let a=atom();while(peek()==='!'){at++;if(!Number.isInteger(a)||a<0||a>170)throw Error('Factorial out of range');let z=1;for(let n=2;n<=a;n++)z*=n;a=z}if(peek()==='^'){at++;a=Math.pow(a,unary())}return a}
 function unary(){if(peek()==='-'){at++;return -unary()}if(peek()==='+'){at++;return unary()}return exponent()}
 function mul(){let a=unary();while(peek()==='*'||peek()==='/'||peek()==='('||/^[A-Za-z_]/.test(peek()||'')){const op=peek()==='*'||peek()==='/'?tokens[at++]:'*',b=unary();a=op==='*'?a*b:a/b}return a}
 function add(){let a=mul();while(peek()==='+'||peek()==='-'){const op=tokens[at++],b=mul();a=op==='+'?a+b:a-b}return a}
 const out=add();if(at!==tokens.length)throw Error('Unexpected token: '+peek());if(!Number.isFinite(out))throw Error('Nonfinite or undefined real result');return out
}
const mini={__offlineFallback:true,pi:Math.PI, sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,add:(a,b)=>a+b,subtract:(a,b)=>a-b,
 evaluate,compile:s=>({evaluate:scope=>evaluate(s,scope)}),parse:s=>({compile:()=>({evaluate:scope=>evaluate(s,scope)})}),format:n=>String(n),typeOf:v=>typeof v,
 derivative(){throw Error('Symbolic calculus needs the online math engine')},simplify(){throw Error('Symbolic simplification needs the online math engine')},
 det(){throw Error('Matrix tools need the full math engine')},inv(){throw Error('Matrix tools need the full math engine')},eigs(){throw Error('Matrix tools need the full math engine')},multiply(){throw Error('Matrix tools need the full math engine')},transpose(){throw Error('Matrix tools need the full math engine')}
};
window.math=mini;window.CalcLabOfflineMath=true;
})();
