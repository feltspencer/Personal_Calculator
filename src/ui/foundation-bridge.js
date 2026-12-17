/* Connect the 1.2 math foundation to legacy CalcLab UI, preserving old storage. */
'use strict';
(function(){
  const F=window.CalcFoundation,$=id=>document.getElementById(id);
  const OLD_NUMBER_KEY='calclab-number-mode',PREF_KEY='calclab12-format',HISTORY_KEY='calclab12-results';
  let config;try{config=F.settings(JSON.parse(localStorage.getItem(PREF_KEY)||'null')||{mode:localStorage.getItem(OLD_NUMBER_KEY)||'AUTO',digits:10})}catch{config=F.settings({mode:'AUTO',digits:10})}
  let results=[];try{const v=JSON.parse(localStorage.getItem(HISTORY_KEY)||'[]');if(Array.isArray(v))results=v.slice(0,80)}catch{}
  const lastLegacyFormat=format;
  let lastResult=null;
  function runtimeScope(){return {Ans:ans,M:memory,...(window.CalcLab13Params?.scope()||{}),...(window.CowVariables?.scope()||{})}}
  function currentEngine(){return F.engine({math,functions:functionStore,angle:rad?'RAD':'DEG',scope:runtimeScope()})}
  function result(source,scope={}){return currentEngine().evaluate(source,{scope})}
  function calc(source){const r=result(source);lastResult=r;return r.value}
  // Single public evaluation path: calculator, graph, table and named functions all use this.
  compute=calc;
  format=function(value){if(value!==null&&typeof value==='object'&&math?.typeOf?.(value)==='Complex'&&window.CalcLabComplexIsPolar?.())return CalcCore.complex(value.re,value.im,true,!rad);return F.formatValue(value,config,math)};
  // Preserve previously saved legacy history while adding structured metadata for new results.
  const previousEvaluate=evaluate;
  evaluate=function(){const source=expr,oldCount=history.length;lastResult=null;previousEvaluate();if(lastResult&&history.length>oldCount){const serialized=F.serialize(lastResult,format);results.unshift(serialized);results=results.slice(0,80);try{localStorage.setItem(HISTORY_KEY,JSON.stringify(results))}catch{}}};
  function styleError(error,target){const code=error?.code||'ERROR';if(target)target.textContent=code+': '+(error?.message||String(error));return error}
  // All six slots can be referenced by Y1(x)...Y6(x); f/g/h alias the first three.
  const colors=['#173e83','#9d3535','#2b753d','#6b3c9e','#b47812','#247d82'];
  GraphUI.compile=function(){
    const mode=typeof graphModeType==='undefined'?'cartesian':graphModeType;
    $('graphMode').textContent=rad?'RAD':'DEG';
    this.series=functionStore.map((def,i)=>{
      if(!def.enabled||!def.expr?.trim())return null;
      const text=def.expr.trim();let left=null,right=text;
      if(mode==='parametric'&&text.includes('|')){const parts=text.split('|');if(parts.length!==2)throw new F.CalcError('SYNTAX','Parametric expression requires x(t)|y(t).');[left,right]=parts}
      F.validate(right);
      if(left!==null)F.validate(left);
      // Validate dependencies only for the selected expression to avoid making all graphs fail due to an unused slot.
      const evaluateAt=(s,x)=>{try{const r=result(s,{x,t:x});if(r.kind!=='number')return NaN;return r.value}catch{return NaN}};
      return {index:i,name:'Y'+(i+1),text,color:colors[i],fn:x=>evaluateAt(right,x),paramX:left===null?null:t=>evaluateAt(left,t)};
    }).filter(Boolean);
    if(!this.series.length)throw new F.CalcError('FUNCTIONS','Enter at least one enabled function.');
  };
  // Explicit preference controls: formatting is presentation, not a loss of calculation precision.
  const host=$('numberSettings');
  const box=document.createElement('div');box.className='foundation-settings';box.innerHTML='<strong>DISPLAY FORMAT · v1.2</strong><div class="foundation-options"><label>Mode<select id="foundationMode"><option>AUTO</option><option>SCI</option><option>ENG</option><option>FIX</option></select></label><label>Digits<select id="foundationDigits"></select></label></div><label class="foundation-prefix"><input type="checkbox" id="foundationPrefix"> SI prefixes in engineering mode</label><p id="foundationPrecisionHelp">Display digits do not change the stored result.</p>';
  host.append(box);
  for(let i=0;i<=12;i++){const opt=document.createElement('option');opt.value=i;opt.textContent=i;$('foundationDigits').append(opt)}
  function saveConfig(){config=F.settings({mode:$('foundationMode').value,digits:+$('foundationDigits').value,siPrefix:$('foundationPrefix').checked});numberMode=config.mode;try{localStorage.setItem(PREF_KEY,JSON.stringify(config));localStorage.setItem(OLD_NUMBER_KEY,config.mode)}catch{}display();$('foundationPrecisionHelp').textContent=config.mode==='FIX'?'FIX digits specify decimal places. Stored values are unchanged.':'Digits specify significant figures. Stored values are unchanged.'}
  $('foundationMode').value=config.mode;$('foundationDigits').value=config.digits;$('foundationPrefix').checked=config.siPrefix;
  ['foundationMode','foundationDigits','foundationPrefix'].forEach(id=>$(id).addEventListener('change',saveConfig));
  $('prefixFormat').textContent='TOGGLE SI PREFIX';$('prefixFormat').onclick=()=>{$('foundationPrefix').checked=!$('foundationPrefix').checked;saveConfig()};
  // Existing FORMAT key continues to cycle modes but must also update persisted settings.
  const previousAction=action;
  action=function(which){previousAction(which);if(which==='FORMAT'){$('foundationMode').value=numberMode;saveConfig()}};
  // Do not interpret EE as Euler's constant. Insert an exponent-entry token instead.
  const prevAction2=action;action=function(which){if(which==='EE'){insert('e');return}prevAction2(which)};
  // Updated status and result information, including approximate numeric outcomes.
  const oldDisplay=display;
  display=function(message){oldDisplay(message);$('lcdMode').textContent=(rad?'RAD':'DEG')+' · '+config.mode;};
  // Compiling and reporting a function's dependency failures now uses the shared validator.
  const oldSaveFunctions=saveFunctions;
  saveFunctions=function(){oldSaveFunctions();try{F.checkFunctions(functionStore);$('functionsStatus').textContent='Saved · Definitions validated · Shared across workspaces.'}catch(e){styleError(e,$('functionsStatus'))}};
  // Non-invasive diagnostic panel for exactness, current runtime capability and error conditions.
  const info=document.createElement('p');info.id='foundationEngineStatus';info.className='foundation-engine-status';info.setAttribute('role','status');info.textContent=window.CalcLabOfflineMath?'BASIC ENGINE · Limited offline mathematics':'ADVANCED ENGINE · Math.js loaded';host.append(info);
  const help=document.createElement('p');help.className='foundation-engine-status';help.textContent='Expressions share one evaluator. Result precision is separate from display precision. In limited offline mode, symbolic and matrix capabilities are unavailable.';host.append(help);
  window.CalcLabMath={snapshot:()=>({full:!window.CalcLabOfflineMath,angle:rad?'RAD':'DEG',functions:functionStore.map(f=>({...f})),scopeJSON:JSON.stringify(runtimeScope())}),evaluate:result,compile:(source)=>currentEngine().compile(source),validate:F.validate,dependencies:()=>F.checkFunctions(functionStore),config:()=>({...config}),history:()=>results.slice(),capabilities:()=>currentEngine().capabilities};
  display();
})();
