/* CalcLab 1.3: safe, dependency-free structural mathematics display.
 * Supports common arithmetic AST nodes; never evaluates or injects input HTML.
 * Unknown expressions are rendered as plain text, not misleading math.
 */
(function(global){'use strict';
const NS='http://www.w3.org/1998/Math/MathML';
const M=(tag,...children)=>{const n=document.createElementNS(NS,tag);children.forEach(c=>n.append(typeof c==='string'?document.createTextNode(c):c));return n};
const tokens=s=>{const re=/\s*(\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?|[A-Za-z_π][A-Za-z_0-9]*|[+\-−*/÷×^(),])\s*/gy;let p=0,out=[];while(p<s.length){re.lastIndex=p;const v=re.exec(s);if(!v)throw Error('Unsupported notation');out.push(v[1]);p=re.lastIndex;if(out.length>160)throw Error('Expression too long')}return out};
function parse(s){const t=tokens(s),P={i:0},peek=()=>t[P.i],take=()=>t[P.i++];
function atom(){let v=take();if(!v)throw Error('Incomplete expression');if(v==='-'||v==='−'||v==='+'){return {type:'unary',op:v,value:expression(30)}}if(v==='('){const x=expression(0);if(take()!==')')throw Error('Missing closing parenthesis');return {type:'group',inner:x}}if(/^\d|^\./.test(v))return{type:'number',value:v};if(/^[A-Za-z_π]/.test(v)){if(peek()==='('){take();const args=[];if(peek()!==')')while(true){args.push(expression(0));if(peek()!==',')break;take()}if(take()!==')')throw Error('Incomplete function');return{type:'call',name:v,args}}return{type:'symbol',value:v}}throw Error('Invalid token')}
function expression(min){let left=atom();while(true){const op=peek(),bp={'+' :10,'-':10,'−':10,'*':20,'×':20,'/':20,'÷':20,'^':40}[op];if(!bp||bp<min)break;take();const right=expression(bp+(op==='^'?0:1));left={type:'binary',op,left,right}}return left}const tree=expression(0);if(P.i!==t.length)throw Error('Unexpected expression');return tree}
function draw(n){if(n.type==='number')return M('mn',n.value);if(n.type==='symbol')return M('mi',n.value==='pi'||n.value==='π'?'π':n.value);if(n.type==='group')return M('mrow',M('mo','('),draw(n.inner),M('mo',')'));if(n.type==='unary')return M('mrow',M('mo',n.op),draw(n.value));if(n.type==='binary'){if(n.op==='^')return M('msup',draw(n.left),draw(n.right));if(n.op==='/'||n.op==='÷')return M('mfrac',draw(n.left),draw(n.right));return M('mrow',draw(n.left),M('mo',n.op==='*'?'×':n.op),draw(n.right))}if(n.type==='call'){if(n.name==='sqrt'&&n.args.length===1)return M('msqrt',draw(n.args[0]));if(n.name==='abs'&&n.args.length===1)return M('mrow',M('mo','|'),draw(n.args[0]),M('mo','|'));if(n.name==='exp'&&n.args.length===1)return M('msup',M('mi','e'),draw(n.args[0]));return M('mrow',M('mi',n.name),M('mo','('),...n.args.flatMap((v,i)=>i?[M('mo',','),draw(v)]:[draw(v)]),M('mo',')'))}throw Error('Unknown expression')}
function create(s){const math=M('math');math.setAttribute('display','inline');try{math.append(draw(parse(String(s))))}catch{math.append(M('mtext',String(s)||'0'))}return math}
global.CalcLabMathView={create,parse};
})(window);
