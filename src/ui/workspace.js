'use strict';
/* CalcLab 1.1 integration enhancements; all math workspaces remain on legacy shared store. */
(()=>{
  const el=id=>document.getElementById(id),show=id=>openPage(id);
  let utilityMode='settings';
  const settingsPanel=el('numberSettings');
  function openUtility(mode){
    utilityMode=mode;
    const o=el('utilityOverlay'),c=el('utilityContent');
    el('utilityTitle').textContent=mode==='history'?'CALCULATION HISTORY':'CALCULATOR SETTINGS';
    if(mode==='history'){
      c.replaceChildren();const list=document.createElement('div');list.className='sheet-hist';
      if(!history.length){const p=document.createElement('p');p.textContent='No calculations yet.';list.append(p)}
      history.slice(0,40).forEach((line,i)=>{
        const b=document.createElement('button');b.className='history-item';const split=line.lastIndexOf(' = ');const expression=document.createElement('span'),result=document.createElement('strong');expression.className='history-expression';result.className='history-result';expression.textContent=split<0?line:line.slice(0,split);result.textContent=split<0?'':line.slice(split+3);b.append(expression,result);b.setAttribute('aria-label','Use calculation '+(i+1));
        b.onclick=()=>{const raw=line.split(' = ')[0];expr=raw.includes(' → ')?raw.split(' → ')[0]:raw;if(window.CalcLabEditCursor)window.CalcLabEditCursor.toEnd();else display();o.hidden=true;show('calculator')};list.append(b)
      });
      const clear=document.createElement('button');clear.textContent='CLEAR ALL HISTORY';clear.onclick=()=>{if(!confirm('Clear all calculation history?'))return;history=[];persist();openUtility('history')};list.append(clear);c.append(list)
    }else{
      c.replaceChildren(settingsPanel);
      const note=document.createElement('p');note.style.fontSize='12px';note.textContent='Results use algebraic entry. AUTO / SCI / ENG / FIX affect display only. Settings and history are stored on this device.';note.hidden=true;c.append(note);
      const cm=document.createElement('p');cm.style.fontSize='12px';cm.textContent=window.CalcLabOfflineMath?'LIMITED OFFLINE ENGINE: basic arithmetic, functions and graphing. For symbolic operations and matrices, open The Cow-culator while online.':'FULL MATH ENGINE: advanced operations available while the math library is loaded.';cm.hidden=true;c.append(cm);
      const update=document.createElement('button');update.textContent='CHECK FOR APP UPDATE';update.onclick=async()=>{note.hidden=false;if(!('serviceWorker'in navigator)){note.textContent='Updates require a supported secure web connection.';return}const r=await navigator.serviceWorker.getRegistration();if(r){await r.update();note.textContent='Update check complete. If a new version is available, use the update banner.'}else note.textContent='Service worker is not installed yet.'};c.append(update)
    }
    o.hidden=false;el('closeUtility').focus()
  }
  const closeUtility=()=>{el('utilityOverlay').hidden=true};
  el('openSettings').onclick=()=>openUtility('settings');el('quickHistory').onclick=()=>openUtility('history');
  el('closeUtility').onclick=closeUtility;
  el('utilityOverlay').addEventListener('click',e=>{if(e.target===el('utilityOverlay'))closeUtility()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeUtility();closeMenu()}});
  el('editLeft').onclick=()=>el('cursorLeft').click();el('editRight').onclick=()=>el('cursorRight').click();
  // Indicate insertion position inside an expression; cursor remains owned by enhancements.js.
  const caretStyles=document.createElement('style');caretStyles.textContent='.cursor-caret{display:inline-block;width:2px;height:1.05em;vertical-align:middle;background:#203f35;animation:caret-blink 1.1s steps(2) infinite}';document.head.append(caretStyles);
  const origOpenPage=openPage;
  openPage=function(id){origOpenPage(id);const titles={calculator:'CALCULATOR',graph:'GRAPH',functions:'FUNCTIONS',table:'TABLE',calculus:'CALCULUS',ode:'DIFFERENTIAL EQ.',matrix:'MATRICES',statistics:'STATISTICS',engineering:'ENGINEERING',history:'HISTORY'};el('workspaceTitle').textContent=titles[id]||id.toUpperCase();const stage={calculator:'STABLE',functions:'BETA',graph:'BETA',table:'BETA',calculus:'BETA',matrix:'BETA',statistics:'EARLY',ode:'EARLY',engineering:'EARLY'}[id]||'EARLY';el('pageStage').textContent=stage;el('pageStage').className='page-stage status-'+stage.toLowerCase();closeUtility()};
  // Restore graph selected function and make selectors reflect all six saved equations.
  function refreshGraphSelectors(){
    for(const id of ['activeFn','compareFn']){
      const box=el(id),old=box.value;box.replaceChildren();functionStore.forEach((f,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=`Y${i+1}${f.enabled?'':' · off'}`;box.append(o)});
      box.value=[...box.options].some(o=>o.value===old)?old:id==='activeFn'?'0':'1'
    }
  }
  refreshGraphSelectors();
  const origSave=saveFunctions;saveFunctions=function(){origSave();refreshGraphSelectors()};
  // Replace fixed-width text table with adaptive accessible columns and a selectable x-value.
  function htmlTable(){
    const target=el('tableOutput');try{
      GraphUI.compile();renderTableChoices();const visible=tableSeries(),start=Number(el('tableStart').value),step=Number(el('tableStep').value);
      if(!Number.isFinite(start)||!Number.isFinite(step)||step===0)throw Error('Invalid starting value or step');
      const table=document.createElement('table');table.className='table-grid';table.setAttribute('aria-label','Function values');
      const heading=document.createElement('thead'),tr=document.createElement('tr');
      ['x',...visible.map(v=>v.name)].forEach((label,i)=>{const th=document.createElement('th');th.scope='col';th.textContent=label;if(i)th.style.color=visible[i-1].color;tr.append(th)});
      heading.append(tr);table.append(heading);const tbody=document.createElement('tbody');
      for(let j=0;j<15;j++){
        const x=start+(j+tableOffset)*step,r=document.createElement('tr');const td=document.createElement('td');const jump=document.createElement('button');jump.textContent=format(x);jump.title='Trace this x on the graph';jump.setAttribute('aria-label',`Trace x equals ${format(x)} on graph`);
        jump.onclick=()=>{GraphUI.trace=true;GraphUI.traceX=x;openPage('graph');GraphUI.draw()};td.append(jump);r.append(td);
        for(const f of visible){const cell=document.createElement('td');let y;try{y=f.fn(x)}catch{y=NaN}cell.textContent=Number.isFinite(y)?format(y):'—';cell.title=cell.textContent;r.append(cell)}tbody.append(r)
      }table.append(tbody);target.replaceChildren(table);el('tableLegend').textContent=visible.length?'Showing '+visible.map(v=>v.name).join(' · '):'Select a function to display'
    }catch(e){target.textContent='TABLE: '+e.message}
  }
  generateTable=htmlTable;
  // Previously registered handlers call the function variable by name, so replacing it is sufficient.
  el('tableGenerate').onclick=()=>{tableOffset=0;generateTable()};
  el('tablePrev').onclick=()=>{tableOffset-=15;generateTable()};
  el('tableNext').onclick=()=>{tableOffset+=15;generateTable()};
  el('tableFit').onclick=()=>{el('tableOutput').classList.toggle('table-condensed');el('tableFit').textContent=el('tableOutput').classList.contains('table-condensed')?'NORMAL COLUMNS':'FIT COLUMNS'};
  const extra=document.createElement('style');extra.textContent='.table-condensed .table-grid{font-size:10px}.table-condensed .table-grid td{padding:4px 1px}';document.head.append(extra);
  // Clear the old inline placeholder in the function editor, and show the mathematical cursor reliably.
  const origRender=renderFunctionEditor;
  renderFunctionEditor=function(){origRender();document.querySelectorAll('.fnrow').forEach((row,i)=>{
    const f=functionStore[i],field=row.querySelector('.fn-field');if(!field)return;
    field.setAttribute('aria-label',`Edit function Y${i+1}: ${f.expr||'empty'}`);
    if(selectedFunction===i){field.replaceChildren(document.createTextNode(f.expr.slice(0,fnCursor)),(()=>{const mark=document.createElement('span');mark.className='cursor-caret';return mark})(),document.createTextNode(f.expr.slice(fnCursor)))}
  })};
  // Make keypad labels more legible and accessible without changing the established primary keys.
  document.querySelectorAll('#fnKeypad button').forEach(button=>{
    button.setAttribute('aria-label',`Function editor ${button.textContent}`);
    const label=button.textContent.trim();if(['DONE','CLEAR','DEL'].includes(label))button.classList.add('fn-edit');
  });
  // Avoid app header/resize jumps when external numeric fields get focus; custom function editor never focuses a text input.
  document.addEventListener('focusin',e=>{if(e.target.matches('input:not([type=checkbox]),textarea')&&!e.target.readOnly)document.body.classList.add('keyboard-open')});
  document.addEventListener('focusout',e=>{if(e.target.matches('input,textarea'))document.body.classList.remove('keyboard-open')});
  // Optional physical keyboard support without opening the iPhone system keyboard.
  document.addEventListener('keydown',event=>{
    if(page!=='calculator'||event.metaKey||event.ctrlKey||event.altKey||event.target.closest('input,textarea,select,button'))return;
    const key=event.key,map={'Enter':'ENTER','Backspace':'DEL','Escape':'CLEAR','*':'×','/':'÷','-':'−'};
    if(/^[0-9x.+^(),]$/.test(key)||key in map){event.preventDefault();action(map[key]||key)}
  });
  // Service worker update prompt. Never reload mid-calculation without a user click.
  if('serviceWorker'in navigator){navigator.serviceWorker.addEventListener('controllerchange',()=>{el('updateBanner').hidden=true});el('applyUpdate').onclick=()=>location.reload()}
  // Offline math: older degree-mode AST rewrite requires Math.js; use an explicit evaluator with degree trigonometry.
  if(window.CalcLabOfflineMath){const base=compute;compute=function(s){if(rad)return base(s);const overrides={sin:v=>Math.sin(v*Math.PI/180),cos:v=>Math.cos(v*Math.PI/180),tan:v=>Math.tan(v*Math.PI/180),asin:v=>Math.asin(v)*180/Math.PI,acos:v=>Math.acos(v)*180/Math.PI,atan:v=>Math.atan(v)*180/Math.PI};return math.evaluate(s.replace(/π/g,'pi').replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-'),{Ans:ans,M:memory,...overrides})};
    const warn=()=>{if(window.CalcLabOfflineMath)note('OFFLINE · Basic math and graphs only')};warn();
  }
  // Make option buttons and nav keyboard-accessible and avoid accidental form submits.
  document.querySelectorAll('button').forEach(btn=>{btn.type='button';if(!btn.getAttribute('aria-label'))btn.setAttribute('aria-label',btn.textContent.trim().replace(/\s+/g,' ').slice(0,100)||'Calculator control')});
  renderFunctionEditor();
})();
