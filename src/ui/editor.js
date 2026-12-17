/* Shared cursor-aware expression editing primitive used by both calculator and Y= editor. */
window.CalcLabEditor={
 apply({text='',cursor=0},token){
  text=String(text);cursor=Math.max(0,Math.min(text.length,Number(cursor)||0));
  if(token==='CLEAR')return{text:'',cursor:0};
  if(token==='DEL')return{ text:cursor?text.slice(0,cursor-1)+text.slice(cursor):text,cursor:Math.max(0,cursor-1)};
  if(token==='◀')return{text,cursor:Math.max(0,cursor-1)};
  if(token==='▶')return{text,cursor:Math.min(text.length,cursor+1)};
  if(token==='NEXT'||token==='PREV'){const slots=[...text.matchAll(/\(\)/g)].map(m=>m.index+1);const next=token==='NEXT'?slots.find(n=>n>cursor):slots.reverse().find(n=>n<cursor);return{text,cursor:next??(token==='NEXT'?text.length:0)}}
  const templates={FRAC:['()/()',1],ROOT:['sqrt()',5],POWER:['^()',2],NTHROOT:['nthRoot(,)',8]};if(templates[token]){const [value,offset]=templates[token];return{text:text.slice(0,cursor)+value+text.slice(cursor),cursor:cursor+offset}}
  token=String(token);return{text:text.slice(0,cursor)+token+text.slice(cursor),cursor:cursor+token.length};
 }
};
