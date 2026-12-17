/* The Cow-culator v1.29 — connected workflows and task-first touch controls.
   Loads after the existing editors; preserves all original computation modules. */
(()=>{'use strict';
 const $=id=>document.getElementById(id);
 const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
 const button=(label,fn,cls='')=>{const b=node('button',cls,label);b.type='button';b.addEventListener('click',fn);return b};
 const pick=(label,opts)=>{const wrap=node('label','cow-picker');wrap.append(node('span','',label));const sel=node('select');opts.forEach(([text,value])=>{const o=node('option','',text);o.value=value;sel.append(o)});wrap.append(sel);return [wrap,sel]};
 const message=(host,text,isError=false)=>{host.textContent=text;host.classList.toggle('cow-error',isError)};
 // v1.23: keep conventional arithmetic keys stationary. Contextual functions use
 // a compact strip above the keypad, never hidden replacements for number keys.
 const modes={Scientific:[['sin','sin('],['cos','cos('],['tan','tan('],['log','log10('],['ln','log(']],
 Algebra:[['x','x'],['x²','^2'],['xʸ','^'],['a/b','/'],['√','sqrt(']],
 Calculus:[['Calculus','calculus'],['Graph','graph'],['Table','table']],
 Engineering:[['π','pi'],['e','e'],['×10ⁿ','*10^'],['Tools','engineering']]};
 const calc=$('calculator');
 const bar=node('button','cow-functions-trigger','ƒ  More functions');bar.id='cowFunctionsTrigger';bar.type='button';
 bar.setAttribute('aria-haspopup','dialog');bar.setAttribute('aria-controls','cowFunctionsDialog');
 const sheet=node('dialog','cow-functions-sheet');sheet.id='cowFunctionsDialog';sheet.setAttribute('aria-label','More calculator functions');
 const sheetHeader=node('div','cow-sheet-header'),sheetTitle=node('strong','','All functions');
 sheetTitle.id='cowFunctionsTitle';sheetTitle.tabIndex=-1;
 sheet.setAttribute('aria-labelledby','cowFunctionsTitle');
 const close=button('',()=>sheet.close(),'cow-sheet-close');close.setAttribute('aria-label','Close functions');close.title='Close functions';
 close.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 5 L19 19 M19 5 L5 19"/></svg>';
 sheetHeader.append(sheetTitle,close);
 const groups=node('div','cow-function-groups');
 const hint=node('p','cow-function-hint','Tap a symbol to insert it. Shortcuts marked \u2192 open another workspace.');
 const contextStatus=node('span','sr-only');contextStatus.setAttribute('aria-live','polite');
 sheet.append(sheetHeader,groups,hint,contextStatus);document.body.append(sheet);
 const sectionLabels={Scientific:'Scientific functions',Algebra:'Algebra & notation',Calculus:'Calculus & graph shortcuts',Engineering:'Engineering & constants'};
 function addFunction(label,token,isLink){
   const b=button(label+ (isLink?' \u2192':''),()=>{
    sheet.close();
    if(['graph','table','calculus','engineering'].includes(token)){openPage(token);return;}
    if(typeof window.CalcLabEditCursor?.insert==='function')window.CalcLabEditCursor.insert(token);
    else action(token==='pi'?'\u03c0':token==='e'?'e':token);
    contextStatus.textContent=label+' inserted';
   },isLink?'cow-destination':'cow-insertion');
   b.setAttribute('aria-label',isLink?'Open '+label+' workspace':'Insert '+label);
   return b;
 }
 function drawModes(){
  groups.replaceChildren();
  for(const [name,entries] of Object.entries(modes)){
   const section=node('section','cow-function-section');
   const title=node('h3','cow-function-category',sectionLabels[name]);
   const keys=node('div','cow-context-keys');
   for(const [label,token] of entries)keys.append(addFunction(label,token,['graph','table','calculus','engineering'].includes(token)));
   section.append(title,keys);groups.append(section);
  }
 }
 bar.addEventListener('click',()=>{drawModes();sheet.showModal();sheetTitle.focus({preventScroll:true});});
 sheet.addEventListener('close',()=>bar.focus({preventScroll:true}));
 sheet.addEventListener('click',e=>{if(e.target===sheet)sheet.close()});
 calc.querySelector('.lcd').before(bar);drawModes();
 // SVG icons remain legible at iPhone scale; keyboard accessibility is preserved.
 function setEditIcon(id,kind){const b=$(id);if(!b)return;const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width','24');svg.setAttribute('height','24');svg.setAttribute('aria-hidden','true');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','2');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');const path=document.createElementNS(ns,'path');path.setAttribute('d',kind==='undo'?'M9 14 4 9l5-5 M4 9h10a6 6 0 0 1 0 12h-2':'m15 14 5-5-5-5 M20 9H10a6 6 0 0 0 0 12h2');svg.append(path);b.replaceChildren(svg);b.title=kind==='undo'?'Undo last edit':'Redo last edit';}
 setEditIcon('calcUndo','undo');setEditIcon('calcRedo','redo');
 // Keep placeholder navigation only when an unfinished math template exists.
 const mathTools=$('calcMathTools');
 const updateTemplateTools=()=>{
   const unfinished=/\(\s*\)/.test(expr);
   mathTools.hidden=!unfinished;
   [...mathTools.querySelectorAll('button')].forEach((b,i)=>{b.hidden=i<3});
 };
 const oldDisplayForTemplates=display;
 display=function(...args){const r=oldDisplayForTemplates(...args);updateTemplateTools();return r};
 updateTemplateTools();
 // v1.24: replace the original non-confirming transfer menu with deterministic
 // destination selection, source validation and actionable failure feedback.
 const oldTransfer=calc.querySelector('.transfer-tools');if(oldTransfer)oldTransfer.remove();
 const transfer=node('details','cow-transfer'),head=node('summary','', 'Use expression in…'),body=node('div','cow-transfer-body');
 const transferInfo=node('p','cow-transfer-status','Enter a function such as x² + 1, then choose a destination.');transferInfo.setAttribute('role','status');
 const choices=node('div','cow-transfer-choices');transfer.append(head,body);body.append(transferInfo,choices);
 sheet.append(transfer);
 const normalize=s=>s.replace(/π/g,'pi').replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').trim();
 function transferExpression(destination){
   const source=normalize(expr);
   if(!source)throw Error('Enter an expression before transferring.');
   const lint=window.CalcLab17?.lint?.(source);if(lint)throw Error(lint);
   if(source.length>240)throw Error('The expression exceeds the 240-character function limit.');
   if(/\(\s*\)/.test(source))throw Error('Complete the mathematical placeholders before transferring.');
   if(typeof window.math?.compile==='function')window.math.compile(source);
   if(destination==='calculus'){
    // Sharing with calculus follows the same saved-function path as graph/table.
   }
   let slot=functionStore.findIndex(f=>normalize(f.expr||'')===source);
   if(slot===-1){slot=functionStore.findIndex(f=>!String(f.expr||'').trim());if(slot===-1)throw Error('All six function slots are full. Open Functions and clear an unused slot.');
    functionStore[slot].expr=source;
   }
   functionStore[slot].enabled=true;saveFunctions();
   if(destination==='graph'){openPage('graph');if(typeof window.math?.compile==='function')GraphUI?.draw?.();}
   if(destination==='table'){openPage('table');$('tableGenerate')?.click();}
   if(destination==='calculus'){openPage('calculus');$('calcSelect').value=String(slot);updateMathSource();}
   if(page!==destination)throw Error('The destination could not be opened.');
   transfer.open=false;
   return `Sent to Y${slot+1} · ${destination.charAt(0).toUpperCase()+destination.slice(1)}`;
 }
 for(const [dest,name] of [['graph','Graph'],['table','Table'],['calculus','Calculus']])choices.append(button(name,()=>{
  try{const status=transferExpression(dest);sheet.close();message(transferInfo,status);const target=$(dest==='graph'?'graphInfo':dest==='table'?'tableLegend':'calcOutput');if(target)target.textContent=status;}
  catch(error){message(transferInfo,error.message,true);transfer.open=true;}
 }));
 // v1.25: interactive dimensional units picker, powered by the existing
 // tested local dimensional-analysis engine (never by an ad hoc factor table).
 const catalog={
  Length:[['Meters','m'],['Kilometers','km'],['Centimeters','cm'],['Millimeters','mm'],['Inches','inch'],['Feet','ft'],['Miles','mi']],
  Area:[['Square meters','m^2'],['Square centimeters','cm^2'],['Square feet','ft^2'],['Square inches','inch^2']],
  Volume:[['Cubic meters','m^3'],['Cubic centimeters','cm^3'],['Cubic feet','ft^3'],['Cubic inches','inch^3']],
  Mass:[['Kilograms','kg'],['Grams','g'],['Milligrams','mg'],['Pounds','lb']],
  Time:[['Seconds','s'],['Milliseconds','ms'],['Minutes','min'],['Hours','h']],
  Speed:[['Meters/second','m/s'],['Kilometers/hour','km/h'],['Feet/second','ft/s'],['Miles/hour','mi/h']],
  Acceleration:[['Meters/second²','m/s^2'],['Feet/second²','ft/s^2']],
  Force:[['Newtons','N'],['Kilonewtons','kN']],
  Pressure:[['Pascals','Pa'],['Kilopascals','kPa'],['Bar','bar'],['PSI','psi']],
  Energy:[['Joules','J'],['Kilojoules','kJ'],['Newton-meters','N*m']],
  Power:[['Watts','W'],['Kilowatts','kW']],
  Frequency:[['Hertz','Hz'],['Kilohertz','kHz'],['Megahertz','MHz'],['Gigahertz','GHz']],
  Current:[['Amperes','A'],['Milliamperes','mA']],
  Voltage:[['Volts','V'],['Millivolts','mV']],
  Resistance:[['Ohms','ohm'],['Kilo-ohms','kohm']],
  Capacitance:[['Farads','F'],['Millifarads','mF'],['Microfarads','uF'],['Nanofarads','nF']],
  Angle:[['Radians','rad'],['Degrees','deg']]
 };
 const unitSection=$('units')?.closest('details');
 if(unitSection){
  unitSection.open=true;
  const unitPanel=node('div','cow-unit-panel');const [typeWrap,type]=pick('Unit type',Object.keys(catalog).map(k=>[k,k]));
  const amountWrap=node('label','cow-picker');amountWrap.append(node('span','','Amount'));const amount=node('input');amount.type='number';amount.inputMode='decimal';amount.step='any';amount.value='10';amount.setAttribute('aria-label','Amount to convert');amountWrap.append(amount);
  const choicesRow=node('div','cow-unit-row'),[fromWrap,from]=pick('From',[]),[toWrap,to]=pick('To',[]);
  const swap=button('⇄',()=>{}, 'cow-swap');swap.setAttribute('aria-label','Swap from and to units');
  const result=node('output','cow-unit-result');result.setAttribute('aria-live','polite');
  const advanced=node('details','cow-advanced-units');advanced.append(node('summary','','Advanced expression converter'));
  const legacyLabel=$('units').closest('label'),legacyButton=$('convert');advanced.append(legacyLabel,legacyButton,$('engOutput'));
  const help=unitSection.querySelector('details:not(.cow-advanced-units)');if(help)advanced.append(help);
  choicesRow.append(fromWrap,swap,toWrap);unitPanel.append(typeWrap,amountWrap,choicesRow,result,advanced);unitSection.append(unitPanel);
  function refill(keep){const list=catalog[type.value];const oldFrom=from.value,oldTo=to.value;from.replaceChildren();to.replaceChildren();for(const [name,code] of list){for(const s of [from,to]){const opt=node('option','',name+' ('+code+')');opt.value=code;s.append(opt)}}
   if(keep&&list.some(v=>v[1]===oldFrom))from.value=oldFrom;
   if(keep&&list.some(v=>v[1]===oldTo))to.value=oldTo;else to.selectedIndex=Math.min(1,list.length-1);
   convert();
  }
  function convert(){const raw=amount.value.trim(),v=Number(raw);if(raw===''||!Number.isFinite(v)){message(result,'Enter a finite number.',true);return;}
   try{const calculation=window.CalcLab15.unitCalculation(`${v} ${from.value} to ${to.value}`);message(result,`${Number(calculation.value.toPrecision(12))} ${to.value}`,false);result.dataset.value=String(calculation.value);}
   catch(e){message(result,e.message,true);result.removeAttribute('data-value');}
  }
  type.addEventListener('change',()=>refill(false));from.addEventListener('change',convert);to.addEventListener('change',convert);amount.addEventListener('input',convert);
  swap.addEventListener('click',()=>{[from.value,to.value]=[to.value,from.value];convert()});
  refill(false);from.value='m';to.value='cm';convert();
  // No changes to the old expression path; it is simply opt-in now.
  window.CowUnits={catalog,convert:(value,fromUnit,toUnit)=>window.CalcLab15.unitCalculation(`${value} ${fromUnit} to ${toUnit}`)};
 }
 // v1.25: coefficient-grid entry for the existing simultaneous-equation solver.
 const system=$('linearSystem'),solver=$('linearSolve');
 if(system&&solver){const parent=system.closest('label');const gridWrap=node('section','cow-system-editor');
  const [sizeWrap,size]=pick('Number of unknowns',[['2 unknowns','2'],['3 unknowns','3'],['4 unknowns','4']]);const grid=node('div','cow-coeff-grid');
  const visualResult=node('div','cow-system-note');visualResult.setAttribute('role','status');
  const advanced=node('details','cow-raw-coeff');advanced.append(node('summary','','Edit coefficients as text'));parent.before(gridWrap);advanced.append(parent);gridWrap.append(sizeWrap,grid,button('Solve system',()=>{try{syncSystem();solver.click();message(visualResult,$('linearResult').textContent)}catch(e){message(visualResult,e.message,true)}},'cow-primary'),visualResult,advanced);solver.hidden=true;
  function load(){const rows=system.value.trim().split(/\n/).map(line=>line.split(',').map(s=>s.trim()));if(rows.length!==Number(size.value)||rows.some(r=>r.length!==Number(size.value)+1))return null;return rows}
  function syncSystem(){const n=Number(size.value);const values=[...grid.querySelectorAll('input')].map(i=>{if(i.value.trim()===''||!Number.isFinite(Number(i.value)))throw Error('Fill in every coefficient with a finite number.');return i.value});system.value=Array.from({length:n},(_,i)=>values.slice(i*(n+1),(i+1)*(n+1)).join(',')).join('\n')}
  function build(){const n=Number(size.value),previous=load();grid.replaceChildren();grid.style.setProperty('--cow-cols',String(n+1));const names=['x','y','z','w'];for(let j=0;j<n;j++)grid.append(node('span','cow-coeff-label',names[j]));grid.append(node('span','cow-coeff-label','='));for(let i=0;i<n;i++)for(let j=0;j<=n;j++){const cell=node('input');cell.inputMode='decimal';cell.type='number';cell.step='any';cell.value=previous?previous[i][j]:i===j?'1':j===n?'0':'0';cell.setAttribute('aria-label',`Equation ${i+1} ${j===n?'right-hand side':names[j]+' coefficient'}`);grid.append(cell)}syncSystem()}
  size.addEventListener('change',build);system.addEventListener('input',()=>{if(advanced.open)message(visualResult,'Text matrix changed. Reopen the visual editor or solve using the original button.');});build();
 }
 // v1.26–1.27: preserve per-session view when switching between tabs, expose
 // version/connection diagnostics without injecting unrelated controls into workspaces.
 const footer=calc.querySelector('.foot');if(footer){footer.dataset.release='1.29';footer.textContent='The Cow-culator · v1.29'}
 const about=$('globalSettingsHost');if(about){for(const p of about.querySelectorAll('p'))if(p.textContent.includes('v1.22'))p.textContent=p.textContent.replace('v1.22','v1.29');
   const diag=node('details','cow-diagnostics');diag.append(node('summary','','Application diagnostics'));
   const out=node('pre','cow-diag-output');diag.append(button('Check local assets',async()=>{const paths=['index.html','design-system.js','experience.js','engine.js','graph.js','sw.js'];const rows=[];for(const p of paths){try{const response=await fetch(p,{cache:'no-cache'});rows.push(`${p}: ${response.ok?'OK':'HTTP '+response.status}`)}catch(e){rows.push(`${p}: unavailable (${e.message})`)}}out.textContent=rows.join('\n')}),out);about.append(diag);
 }
 window.CowExperience={release:'1.29',modes:Object.keys(modes),unitCategories:Object.keys(catalog)};
})();
