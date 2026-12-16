/* Persisted scalar parameters a,b. Shared by foundation evaluator and every compiled view. */
(function(){'use strict';const $=id=>document.getElementById(id),KEY='calclab13-parameters';
let values={a:1,b:1};try{const s=JSON.parse(localStorage.getItem(KEY)||'null');for(const k of ['a','b'])if(s&&typeof s[k]==='number'&&Number.isFinite(s[k]))values[k]=s[k]}catch{}
let active='a',draft=String(values.a),cursor=draft.length;
const numeric=/^[+-]?(?:(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)$/i;
function render(){for(const k of ['a','b'])$('param'+k.toUpperCase()).textContent=k+' = '+values[k];$('parameterDisplay').textContent=`${active} = ${draft.slice(0,cursor)}│${draft.slice(cursor)}`;$('parameterStatus').textContent='Parameter values are shared by the calculator, functions, graphs and calculus.'}
function select(k){active=k;draft=String(values[k]);cursor=draft.length;render()}
function edit(token){if(token==='◀'){cursor=Math.max(0,cursor-1);render();return}if(token==='▶'){cursor=Math.min(draft.length,cursor+1);render();return}if(token==='CLEAR'){draft='';cursor=0;render();return}if(token==='DEL'){if(cursor){draft=draft.slice(0,cursor-1)+draft.slice(cursor);cursor--}render();return}
if(draft.length>=40)return;const value=token==='−'?'-':token;draft=draft.slice(0,cursor)+value+draft.slice(cursor);cursor+=value.length;render()}
$('paramA').onclick=()=>select('a');$('paramB').onclick=()=>select('b');
$('parameterKeypad').querySelectorAll('button[data-param-key]').forEach(b=>b.onclick=()=>edit(b.dataset.paramKey));
$('parameterSave').onclick=()=>{if(!numeric.test(draft)||!Number.isFinite(Number(draft))){$('parameterStatus').textContent='Enter a finite decimal number before saving.';return}values[active]=Number(draft);try{localStorage.setItem(KEY,JSON.stringify(values))}catch{}render();$('parameterStatus').textContent='Saved '+active+' = '+values[active]+' · All workspaces use the updated value.'};
window.CalcLab13Params={scope:()=>({...values}),values:()=>({...values}),set:(k,v)=>{if(!['a','b'].includes(k)||!Number.isFinite(v))throw Error('Invalid scalar parameter');values[k]=v;try{localStorage.setItem(KEY,JSON.stringify(values))}catch{}if(active===k)select(k);else render()}};render();
})();
