/* Shared cursor-aware expression editing primitive used by both calculator and Y= editor. */
window.CalcLabEditor={
 apply({text='',cursor=0},token){
  text=String(text);cursor=Math.max(0,Math.min(text.length,Number(cursor)||0));
  if(token==='CLEAR')return{text:'',cursor:0};
  if(token==='DEL')return{ text:cursor?text.slice(0,cursor-1)+text.slice(cursor):text,cursor:Math.max(0,cursor-1)};
  if(token==='◀')return{text,cursor:Math.max(0,cursor-1)};
  if(token==='▶')return{text,cursor:Math.min(text.length,cursor+1)};
  token=String(token);return{text:text.slice(0,cursor)+token+text.slice(cursor),cursor:cursor+token.length};
 }
};
