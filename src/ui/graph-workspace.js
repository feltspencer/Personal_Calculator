/* Cow-culator 2.1 — Plot-first presentation. The connected graph controller owns
   plotting; the existing function store/editor and numerical worker are reused. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const root = $('graph'), G = GraphUI, controller = window.CalcLab14Graph;
  const colors = ['#195ca8','#b63d2b','#237b4b','#7040ad','#a46208','#0a7888'];
  const VIEW_KEY = 'cow-graph-view-v1';
  const defaultBounds = {xmin:-10,xmax:10,ymin:-10,ymax:10};
  const boundsKeys = Object.keys(defaultBounds);
  const make = (tag, cls, text) => {const e = document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
  const button = (text, handler) => {const b=make('button','',text);b.type='button';b.onclick=handler;if(['Apply window','Go to value','Calculate and show'].includes(text))b.classList.add('plot-primary');return b;};
  const group = (...nodes) => {const r=make('div','plot-tool-row');r.append(...nodes);return r;};
  const label = (text,node) => {const l=make('label','',text);l.append(node);return l;};
  const oldOptions = root.querySelector('.compact-options');
  const modeControls = $('graph14Controls'), windowControls = oldOptions.querySelector('.graph-details');
  const dialog = make('dialog','graph-sheet');dialog.id='graphSheet';dialog.setAttribute('aria-labelledby','graphSheetTitle');
  const head = make('div','graph-sheet-head'), title=make('h2','','Graph tools');title.id='graphSheetTitle';
  head.append(title,button('CLOSE',()=>dismiss()));dialog.append(head);
  const body=make('div','graph-sheet-body');dialog.append(body);document.body.append(dialog);
  const panels={};
  function panel(name){const p=make('section','graph-sheet-panel');p.hidden=true;body.append(p);panels[name]=p;return p;}
  let opener, currentPanel='', jobToken=0, running=false;
  function stopJob(){jobToken++;if(running){running=false;calcRun.disabled=false;CowNumeric.cancel();}}
  function dismiss(){stopJob();if(dialog.open)dialog.close();}
  function show(name){
    if(!dialog.open)opener=document.activeElement;
    if(currentPanel==='Graph calculus'&&name!==currentPanel)stopJob();
    currentPanel=name;title.textContent=name;
    dialog.classList.toggle('graph-sheet-docked',name==='Parameters');
    Object.entries(panels).forEach(([k,p])=>p.hidden=k!==name);
    if(name==='Window'){for(const k of boundsKeys)draft[k].value=String(G.bounds[k]);windowStatus.textContent='';}
    if(name==='Functions')renderFunctions();
    if(name==='Analyze'){$('graphAnalysisResults').replaceChildren();updateAnalysisUI();}
    if(name==='Trace'){exact.value=String(G.traceX);traceStatus.textContent='';exactLabel.firstChild.textContent=controller.mode()==='cartesian'?'x coordinate':controller.mode()==='polar'?'Angle θ (radians)':'Parameter t';}
    if(name==='Parameters')controller.syncSliders();
    if(name==='Graph calculus'){calcStatus.textContent='';calcX.value=String(G.traceX);calcMode.disabled=controller.mode()!=='cartesian';updateCalcFields();}
    if(!dialog.open)dialog.showModal();body.scrollTop=0;
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();});
  dialog.addEventListener('close',()=>{stopJob();if(opener?.isConnected&&page==='graph')opener.focus({preventScroll:true});});
  const viewport=root.querySelector('.graphviewport'),legend=$('graphLegend'),readout=$('graphInfo'),graphMode=$('graphMode');
  const canvas=$('graphCanvas');
  function fitEqual(){const b=G.readBounds(),r=canvas.getBoundingClientRect();if(!r.width||!r.height)throw Error('Plot is not visible.');const cx=b.xmin+(b.xmax-b.xmin)/2,cy=b.ymin+(b.ymax-b.ymin)/2,scale=Math.max((b.xmax-b.xmin)/r.width,(b.ymax-b.ymin)/r.height),hx=scale*r.width/2,hy=scale*r.height/2;if(!G.setBounds({xmin:cx-hx,xmax:cx+hx,ymin:cy-hy,ymax:cy+hy}))throw Error('Window is too large or too small.');G.draw();}
  function finiteField(input){if(input.value.trim()==='')throw Error('Complete every field.');const v=Number(input.value);if(!Number.isFinite(v))throw Error('Enter finite numeric values.');return v;}

  // Function list overlays the graph. Full edits reuse the staged mathematical keypad.
  const funcs=panel('Functions'), functionRows=make('div','plot-function-list');
  funcs.append(make('p','hint','Tap the colored control to show or hide a curve; tap its expression to edit. Table can hide individual columns independently. Function definitions are shared with Table and Calculus.'),functionRows);
  function renderFunctions(){
    functionRows.replaceChildren();
    functionStore.forEach((f,i)=>{
      const row=make('div','plot-function-row'),toggle=button(f.enabled?'✓':'○',()=>{f.enabled=!f.enabled;saveFunctions();renderFunctions();G.draw();});
      toggle.disabled=!f.expr.trim();toggle.setAttribute('aria-label',`Show Y${i+1} on graph and table`);toggle.setAttribute('aria-pressed',String(!!f.enabled));toggle.style.setProperty('--curve',colors[i]);
      const edit=button('',()=>{dismiss();openFunctions();window.CalcLab17.openLibrary();window.CalcLab17.edit(i);});edit.className='plot-function-edit';edit.append(make('strong','',`Y${i+1}`),make('span','',f.expr||'Add function'),make('span','','›'));edit.setAttribute('aria-label',`Edit Y${i+1}: ${f.expr||'empty'}`);
      row.append(toggle,edit);functionRows.append(row);
    });
  }

  // Exact window settings are transactional: Cancel/Done without Apply keeps the previous window.
  const windowPanel=panel('Window'), draft={}, range=make('div','graphrange');
  for(const k of boundsKeys){const input=make('input');input.type='number';input.step='any';input.id='graphDraft'+k;draft[k]=input;range.append(label(k[0].toUpperCase()+' '+k.slice(1),input));}
  const windowStatus=make('p','plot-message');windowStatus.id='graphWindowStatus';
  $('graphStandard').onclick=()=>{G.setBounds({...defaultBounds});G.draw();dismiss();};$('graphStandard').textContent='Standard';
  windowPanel.append(group($('graphStandard'),button('Equal axes',()=>{try{fitEqual();dismiss();}catch(e){windowStatus.textContent=e.message;}})),range,
    group(button('Apply window',()=>{try{const b=Object.fromEntries(boundsKeys.map(k=>[k,finiteField(draft[k])]));if(!G.setBounds(b))throw Error('Minimum must be less than maximum on both axes.');G.draw();dismiss();}catch(e){windowStatus.textContent=e.message;}})),windowStatus,
    make('p','hint','Standard is −10 to 10 on both axes. Equal axes keeps the visible region and makes circles look circular. Pinch or drag directly on the plot to change the view.'));

  // Preserve all existing analysis controls; the explicit comparison function now matters.
  const analysis=panel('Analyze');
  analysis.append(make('p','hint','Choose a curve and operation, then find points in the visible window. Select a result to trace it.'),oldOptions.querySelector('.graphselectors'),$('graphAnalysis'),button('Slope / integral…',()=>show('Graph calculus')),$('graphPointSummary'));
  const kind=$('graphAnalysisType');kind.options[0].textContent='All points on active curve';kind.add(new Option('Y-intercept','y-intercept'));
  $('graphAnalyze').textContent='Find points in window';$('graphAnalyze').classList.add('plot-primary');
  const compareLabel=$('compareFn').closest('label');
  function updateAnalysisUI(){compareLabel.hidden=kind.value!=='intersect';}
  kind.addEventListener('change',updateAnalysisUI);
  $('graphAnalysisResults').addEventListener('click',e=>{if(e.target.closest('button'))dismiss();});

  // Exact trace, step and table transfer. Go-to recenters if the requested point is off-screen.
  const trace=panel('Trace'),exact=make('input');exact.id='graphTraceExact';exact.type='number';exact.step='any';
  const traceStatus=make('p','plot-message'),exactLabel=label('x coordinate',exact);
  trace.append(exactLabel,button('Go to value',()=>{try{
    const u=finiteField(exact);G.compile();const s=G.series.find(s=>s.index===Number($('activeFn').value))||G.series[0];
    if(controller.mode()!=='cartesian'&&(u<Number($('graphTMin').value)||u>Number($('graphTMax').value)))throw Error('Value is outside the parameter range. Change the range in Plot settings.');
    const p=controller.point(s,u);if(!p)throw Error('Curve is undefined at this value.');
    $('activeFn').value=String(s.index);G.trace=true;G.traceX=u;
    const b=G.bounds,w=b.xmax-b.xmin,h=b.ymax-b.ymin;let next={...b};
    if(p.x<b.xmin||p.x>b.xmax){next.xmin=p.x-w/2;next.xmax=p.x+w/2;}
    if(p.y<b.ymin||p.y>b.ymax){next.ymin=p.y-h/2;next.ymax=p.y+h/2;}
    if(!G.setBounds(next))throw Error('Point is too far outside a representable window.');G.draw();dismiss();
  }catch(e){traceStatus.textContent=e.message;}}),windowControls.querySelector('.enhance-row'),$('graphFindPOI'),traceStatus,
  make('p','hint','Tap a curve to select and trace it. The arrow keys move the trace by the specified step. Drag the plot to pan; pinch to zoom.'));
  $('traceToTable').addEventListener('click',()=>{if(page==='table')dismiss();});
  $('graphFindPOI').addEventListener('click',()=>dismiss());

  const settings=panel('Plot settings');
  settings.append(modeControls.querySelector('.mode-picks'),$('graphModeHint'),$('graphParamBounds'),$('graphSnap').closest('label'),$('ineqMode').closest('.enhance-row'),make('p','hint','Cartesian graphing follows the calculator angle mode. Polar and parametric curves use radians.'));
  $('graphSnap').closest('label').classList.add('plot-checkbox');
  const params=panel('Parameters');
  const sliderPanel=$('graphSliders'),rangeOptions=make('details','plot-slider-ranges');rangeOptions.append(make('summary','','Slider ranges'),sliderPanel.querySelector('.param-bounds'));sliderPanel.append(rangeOptions);params.append(sliderPanel);

  // Numerical calculus reuses the worker used by the main calculator; plot annotations are invalidated on scope changes.
  const calculus=panel('Graph calculus'),calcMode=make('select'),calcX=make('input'),calcLo=make('input'),calcHi=make('input');
  calcMode.id='graphCalcOperation';calcMode.add(new Option('Slope / tangent','derivative'));calcMode.add(new Option('Signed integral','integrate'));
  for(const [node,id,val] of [[calcX,'graphCalcX','0'],[calcLo,'graphCalcLo','0'],[calcHi,'graphCalcHi','1']]){node.id=id;node.type='number';node.step='any';node.value=val;}
  const atLabel=label('At x',calcX),loLabel=label('From x',calcLo),hiLabel=label('To x',calcHi),calcStatus=make('p','plot-message');calcStatus.id='graphCalcStatus';
  const calcRun=button('Calculate and show',async()=>{
    const token=++jobToken;
    try{
      if(controller.mode()!=='cartesian')throw Error('Graph calculus is available in Cartesian mode.');
      G.compile();const s=G.series.find(s=>s.index===Number($('activeFn').value))||G.series[0];
      if(!s)throw Error('Enable a valid curve first.');const operation=calcMode.value,job={...CalcLabMath.snapshot(),operation,expression:s.text,variable:'x'};
      if(operation==='derivative'){job.x=finiteField(calcX);job.order=1;if(!Number.isFinite(s.fn(job.x)))throw Error('Curve is undefined at this point.');}else{job.a=finiteField(calcLo);job.b=finiteField(calcHi);if(job.a===job.b)throw Error('Choose two different bounds.');}
      const key=G.compileKey;running=true;calcRun.disabled=true;calcStatus.textContent='Calculating…';
      const result=await CowNumeric.run(job);if(token!==jobToken)return;
      running=false;calcRun.disabled=false;
      G.compile();if(key!==G.compileKey)throw Error('Graph changed. Recalculate the result.');
      const value=operation==='derivative'?result:result.value;if(!Number.isFinite(value))throw Error('No finite numerical result.');
      G.annotation={key,index:s.index,operation,value,x:job.x,a:job.a,b:job.b,error:result?.error};G.trace=operation==='derivative';if(G.trace)G.traceX=job.x;
      G.draw();dismiss();
    }catch(e){if(token===jobToken){running=false;calcRun.disabled=false;calcStatus.textContent=e.message;}}
  });calcRun.id='graphCalcRun';
  function updateCalcFields(){const area=calcMode.value==='integrate';atLabel.hidden=area;loLabel.hidden=hiLabel.hidden=!area;calcRun.disabled=controller.mode()!=='cartesian';if(calcRun.disabled)calcStatus.textContent='Switch to Cartesian mode for graph calculus.';}
  calcMode.onchange=updateCalcFields;
  calculus.append(label('Operation on active curve',calcMode),atLabel,loLabel,hiLabel,group(button('Clear overlay',()=>{G.annotation=null;G.draw();dismiss();}),calcRun),calcStatus,make('p','hint','Slope uses the local numerical derivative. The signed integral is estimated by the same engine as the main calculator; shaded portions below the axis contribute negatively.'),button('← Analyze',()=>show('Analyze')));

  // Plot remains visible. The primary controls use two short rows rather than nested options.
  const nav=group(button('Functions',()=>show('Functions')),button('Table',()=>openPage('table')),button('Window',()=>show('Window')),button('Analyze',()=>show('Analyze')));nav.classList.add('plot-nav');
  const top=make('div','plot-title'),modeTitle=make('strong','','PLOT');top.append(modeTitle,graphMode,button('Mode',()=>show('Plot settings')));
  const zoom=make('div','plot-zoom');$('graphZoomIn').textContent='+';$('graphZoomOut').textContent='−';$('graphFit').textContent='Fit';$('graphFit').setAttribute('aria-label','Fit plotted curves');zoom.append($('graphZoomIn'),$('graphZoomOut'),$('graphFit'));viewport.append(zoom);
  $('graphLeft').setAttribute('aria-label','Trace previous point');$('graphRight').setAttribute('aria-label','Trace next point');
  const bottom=group($('graphLeft'),$('graphTrace'),$('graphRight'),button('Go to…',()=>show('Trace')),button('Params',()=>show('Parameters')));bottom.classList.add('plot-bottom');
  const selection=make('button','plot-selection');selection.type='button';selection.onclick=()=>show('Functions');selection.setAttribute('aria-label','Edit plotted functions');selection.id='graphSelection';const resultBox=make('div','plot-result');const send=button('→ Table',()=>controller.goToTable());send.className='plot-send';send.setAttribute('aria-label','Send trace point to table');resultBox.append(selection,readout,send);
  // Compatibility controls retain IDs used by the connected graph/table controllers, but are not displayed twice.
  const legacy=make('div');legacy.hidden=true;for(const id of ['graphZero','graphMin','graphMax','graphIntersect','graphTable','graphModeSwitch','graphFn','graphFn2','graphFn3',...boundsKeys])legacy.append($(id));
  root.replaceChildren(top,nav,viewport,legend,resultBox,bottom,legacy);

  // Restore a valid saved view without affecting previously saved functions or parameters.
  try{const v=JSON.parse(localStorage.getItem(VIEW_KEY)||'null');if(v){if(v.bounds&&boundsKeys.every(k=>typeof v.bounds[k]==='number'))G.setBounds(Object.fromEntries(boundsKeys.map(k=>[k,v.bounds[k]])));if(Number.isInteger(v.active)&&v.active>=0&&v.active<6)$('activeFn').value=String(v.active);if(Number.isFinite(v.step)&&v.step>0)$('traceStep').value=String(v.step);if(['none','above','below'].includes(v.ineq))$('ineqMode').value=v.ineq;}}catch{}
  let saved='',saveTimer;
  function persistView(){const value=JSON.stringify({bounds:G.bounds,active:Number($('activeFn').value),step:Number($('traceStep').value),ineq:$('ineqMode').value});if(saved!==value){try{localStorage.setItem(VIEW_KEY,value);saved=value;}catch{}}}
  function deferSave(){clearTimeout(saveTimer);saveTimer=setTimeout(persistView,180);}
  window.addEventListener('pagehide',persistView);
  $('traceStep').addEventListener('change',persistView);
  let legendKey='';
  function legendButtons(){
    const active=G.series.find(s=>s.index===Number($('activeFn').value))||G.series[0];if(active)$('activeFn').value=String(active.index);
    selection.textContent=active?`${active.name}: ${active.text}`:'No enabled, valid curves';selection.title=selection.textContent;
    const key=JSON.stringify([functionStore,active?.index,G.series.map(s=>s.index)]);
    if(key===legendKey&&legend.querySelector('.plot-curve-chip'))return;legendKey=key;legend.replaceChildren();
    for(const [i,f] of functionStore.entries())if(f.enabled&&f.expr.trim()){
      const valid=G.series.some(s=>s.index===i),b=button(`Y${i+1}`,()=>{if(!valid){show('Functions');return;}$('activeFn').value=String(i);G.trace=true;G.draw();});b.className='plot-curve-chip';b.style.setProperty('--curve',colors[i]);b.setAttribute('aria-pressed',String(active?.index===i));b.title=`${f.expr}${valid?'':' · not valid in this mode'}`;b.setAttribute('aria-label',`Select Y${i+1}: ${f.expr}`);if(!valid)b.textContent+=' !';legend.append(b);
    }
    if(!legend.children.length)legend.append(make('span','hint','Use Functions to add a curve.'));
  }
  // Toggle follows actual bounds: manual pan, zoom or window edits restore Fit.
  const fitButton=$('graphFit');let fittedBounds=null;
  const sameBounds=(a,b)=>a&&b&&boundsKeys.every(k=>a[k]===b[k]);
  function syncFit(){let current;try{current=G.readBounds()}catch{}const fitted=sameBounds(fittedBounds,current);if(!fitted)fittedBounds=null;fitButton.textContent=fitted?'Standard':'Fit';fitButton.setAttribute('aria-label',fitted?'Restore standard window':'Fit plotted curves');fitButton.setAttribute('aria-pressed',String(!!fitted));}
  fitButton.onclick=()=>{if(fittedBounds&&sameBounds(fittedBounds,G.readBounds())){fittedBounds=null;G.setBounds({...defaultBounds});G.draw();}else if(G.fit()){fittedBounds={...G.readBounds()};}syncFit();};
  const original=G.draw;G.draw=function(){original.call(G);if(page==='graph'){modeTitle.textContent=({cartesian:'Cartesian',polar:'Polar',parametric:'Parametric'})[controller.mode()]+' · Graph';if(controller.mode()!=='cartesian')graphMode.textContent='RAD';legendButtons();syncFit();send.disabled=!G.trace||!controller.point(G.series.find(s=>s.index===Number($('activeFn').value))||G.series[0]||{fn:()=>NaN},G.traceX);deferSave();}};
  const priorOpen=openPage;openPage=function(id){if(dialog.open)dismiss();priorOpen(id);if(page==='graph'&&id==='graph')G.draw();};
  let raf=0;window.addEventListener('resize',()=>{if(page==='graph'){cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>G.draw());}});
  window.CowGraphWorkspace={show,dialog};
})();
