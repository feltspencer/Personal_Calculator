/* The Cow-culator 1.30-1.35: progressive interface refinement.
 * Additive UI changes only: preserve original computation, input, and storage APIs.
 * Avoid duplicate event handlers on existing math operation buttons.
 */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const setLabel=(id,label)=>{const x=$(id);if(x){x.setAttribute('aria-label',label);x.title=label}return x};
const wrap=(nodes,title,className)=>{const d=el('details',className||'cow-refine-details');const s=el('summary','',title);d.append(s);for(const n of nodes)if(n)d.append(n);return d};
const screens=['calculator','graph','functions','table','matrix','calculus','ode','statistics','engineering','history','settings','math'];
const report={release:'1.35',stages:{},features:[]};
function done(stage,description){(report.stages[stage]??=[]).push(description);report.features.push(description)}
// v1.30: all four function groups remain visible, now searchable. Keep regular
// keypad stable; do not hide existing inputs that users may rely on.
const panel=$('cowFunctionsDialog');
if(panel){const header=panel.querySelector('.cow-sheet-header'),groups=panel.querySelector('.cow-function-groups');
 const search=el('input','cow-function-search');search.type='search';search.placeholder='Find a function, e.g. sqrt';search.setAttribute('aria-label','Search calculator functions');
 const empty=el('p','cow-function-empty','No matching functions. Try a different search.');empty.hidden=true;
 if(header&&groups){header.after(search);groups.after(empty);}
 const filter=()=>{let total=0;for(const section of groups.querySelectorAll('.cow-function-section')){let visible=0;for(const b of section.querySelectorAll('button')){const term=search.value.toLowerCase().trim();const synonyms={sqrt:'√',root:'√',fraction:'a/b',power:'xʸ',integral:'calculus',derivative:'calculus',convert:'tools'};
 const hay=(b.textContent+' '+b.getAttribute('aria-label')).toLowerCase();const match=!term||hay.includes(term)||(synonyms[term]&&hay.includes(synonyms[term]));b.hidden=!match;if(match)visible++;}section.hidden=visible===0;total+=visible;}empty.hidden=total>0;};
 search.addEventListener('input',filter);const trigger=$('cowFunctionsTrigger');trigger?.addEventListener('click',()=>{search.value='';filter()});
 search.addEventListener('keydown',e=>{if(e.key==='Enter'){const first=groups.querySelector('button:not([hidden])');if(first){e.preventDefault();first.click();}}});
 done('1.30','Search all Functions categories without changing the number keypad');
}
setLabel('quickHistory','Open calculation history');setLabel('editLeft','Move cursor left by one position');setLabel('editRight','Move cursor right by one position');
// Translate raw parser diagnostics into guidance without changing any result.
const calculatorStatus=$('status');if(calculatorStatus){const help=()=>{
 const raw=calculatorStatus.textContent||'';
 const match=raw.match(/(?:undefined symbol|unknown variable|undefined variable)\s+([a-z][a-z0-9_]*)/i);
 if(match){const advice=`${match[1]} is not assigned a value. For y=f(x), choose Use expression in → Graph.`;
  if(raw!==advice)calculatorStatus.textContent=advice;
 }};
 new MutationObserver(help).observe(calculatorStatus,{childList:true,characterData:true,subtree:true});help();
 done('1.30','Explain undefined variables without silently changing the computation');
}
// v1.31: use the SAME safe MathML renderer for the read-only expressions in
// calculus and the function list. The source text input remains authoritative.
const math=window.CalcLabMathView;
function paint(host,source){if(!host||!math)return;const val=String(source||'').trim();host.replaceChildren(math.create(val||'0'));host.dataset.expression=val;}
const calculus=$('calculus'),calcFn=$('calcFn');
if(calculus&&calcFn){const preview=el('div','cow-mini-math');preview.id='cowCalculusPreview';preview.setAttribute('aria-label','Formatted calculus expression');calcFn.closest('label')?.after(preview);
 const refresh=()=>paint(preview,calcFn.value);calcFn.addEventListener('input',refresh);$('calcSelect')?.addEventListener('change',()=>queueMicrotask(refresh));
 const observer=new MutationObserver(refresh);observer.observe(calcFn,{attributes:true,attributeFilter:['value']});refresh();
 // Updates to a readonly input's value property may not fire input events.
 calculus.addEventListener('click',e=>{if(e.target.closest('button'))queueMicrotask(refresh)});
 done('1.31','Consistent MathML calculus expression preview alongside retained editable source');
}
const fnEditor=$('functionEditor');
if(fnEditor&&math){const update=()=>{for(const row of fnEditor.querySelectorAll('.fnrow')){const input=row.querySelector('input[type=text],textarea');if(!input)continue;let target=row.querySelector('.cow-fn-math');if(!target){target=el('div','cow-fn-math');row.append(target)}if(target.dataset.expression!==input.value)paint(target,input.value)}};
 fnEditor.addEventListener('input',update);fnEditor.addEventListener('change',update);new MutationObserver(()=>queueMicrotask(update)).observe(fnEditor,{childList:true,subtree:false});update();
 done('1.31','Readable formatted function previews using existing mathematical notation renderer');
}
// v1.32: graph first. Controls that change the view remain visible; specialized
// root/intersection tools move to one disclosure. Keep node IDs and listeners.
const graph=$('graph');
if(graph){const viewport=graph.querySelector('.graphviewport');const analysisButtons=['graphZero','graphMin','graphMax','graphIntersect'].map($).filter(Boolean);
 if(viewport&&analysisButtons.length){const disclosure=wrap(analysisButtons,'Analyze graph · roots, extrema, intersections','cow-graph-analyze');viewport.after(disclosure);
  const trace=$('graphTrace');if(trace){trace.textContent='Trace point';setLabel('graphTrace','Toggle graph point tracing')}
  setLabel('graphStandard','Reset graph window');$('graphStandard')&&( $('graphStandard').textContent='Reset view');
  setLabel('graphFit','Fit graph to visible functions');$('graphFit')&&( $('graphFit').textContent='Fit curves');
  // The Plot/Functions/Table subnavigation already contains these destinations.
  // Hide only redundant shortcuts, never remove their existing handlers.
  const duplicateTable=$('graphTable');if(duplicateTable)duplicateTable.hidden=true;
  for(const b of graph.querySelectorAll('button[data-functions]'))b.hidden=true;
  const options=graph.querySelector('details.compact-options > summary');if(options)options.textContent='Graph settings · mode, window, parameters';
  done('1.32','Move roots and extrema to a graph-analysis disclosure; remove duplicate graph navigation');}
}
const table=$('table');if(table){let pending;
 const refresh=()=>{clearTimeout(pending);pending=setTimeout(()=>{if(table.classList.contains('active'))$('tableGenerate')?.click()},250)};
 ['tableStart','tableStep'].forEach(id=>$(id)?.addEventListener('change',refresh));
 for(const b of table.querySelectorAll('button[data-functions]'))b.hidden=true;
 const options=table.querySelector('details.compact-options');if(options&&!options.querySelector('#tableFit')){const fit=$('tableFit');if(fit)options.append(fit)}
 done('1.32','Refresh active table after start or step changes; keep layout options secondary');
}
// v1.33: matrix operations and resizing are conditional tasks. Keep the next
// cell action exposed, and preserve matrix result output as an independent area.
const matrix=$('matrix');if(matrix){const ops=$('matActions'),resize=$('matrixResize');
 if(ops){const operations=wrap([ops],'Matrix operations · det, inverse, RREF, eigenvalues','cow-matrix-ops');matrix.querySelector('.matrix-workbench')?.after(operations);}
 if(resize){const dimensions=wrap([resize],'Change matrix dimensions','cow-matrix-dim');matrix.querySelector('.matrix-meta')?.after(dimensions)}
 $('matrixNextCell')&&( $('matrixNextCell').textContent='Next cell →');
 done('1.33','Group matrix operations and dimensions; preserve numeric entry and results');
}
if(calculus){const controls=['derive','deriveAt','integrate','simplify','roots'].map($).filter(Boolean);
 if(controls.length){const d=wrap(controls,'Choose a calculus operation','cow-calculus-operations');const target=calculus.querySelector('.actions');if(target){target.after(d);if(target.children.length===0)target.remove();}else calculus.querySelector('.toolgrid')?.after(d);
 // Display the appropriate inputs after a task is chosen. Do not hide bound
 // values during evaluation, and do not alter the original calculation handlers.
 const boundLabels=['intA','intB'].map(id=>$(id)?.closest('label')).filter(Boolean);const pointLabel=$('atX')?.closest('label');
 const showFor=kind=>{for(const l of boundLabels)l.hidden=kind!=='integrate';if(pointLabel)pointLabel.hidden=kind!=='deriveAt';};showFor('deriveAt');
 for(const b of controls)b.addEventListener('click',()=>{showFor(b.id);d.open=true});
 done('1.33','Group calculus operations and display task-relevant bound inputs');}
}
const ode=$('ode');if(ode){const hint=ode.querySelector('.hint');if(hint)hint.textContent='Solve an initial-value problem: enter the equation, initial conditions and final time. Advanced solver options are below.';done('1.33','Use plain-language initial-value-problem instructions');}
const stats=$('statistics');if(stats){const sort=$('statSort');if(sort){sort.textContent='Sort L1…';sort.addEventListener('click',e=>{if(!window.confirm('Sort L1 in ascending order? This changes the list.')){e.stopImmediatePropagation();e.preventDefault();}},true);done('1.33','Confirm destructive sorting of statistics data');}}
// v1.34: engineering is a collection of distinct tasks. Opening one keeps the
// rest collapsed; the unit picker remains primary. Do not delete old controls.
const engineering=$('engineering');if(engineering){const disclosures=[...engineering.querySelectorAll(':scope > details')];
 for(const d of disclosures)d.addEventListener('toggle',()=>{if(d.open){for(const other of disclosures)if(other!==d)other.open=false;}});
 const output=$('engOutput');if(output)output.setAttribute('aria-label','Engineering computation result');
 const constPanel=disclosures.find(d=>d.querySelector('#showConstant'));if(constPanel){const summary=constPanel.querySelector('summary');if(summary)summary.textContent='Physical constants & advanced display';}
 done('1.34','Use one expanded engineering tool at a time, preserving unit conversion and solvers');
}
const settings=$('settings');if(settings){const host=$('globalSettingsHost');if(host){const heading=el('p','cow-settings-note','These preferences apply across workspaces. Diagnostics and cache tools are under Advanced.');host.prepend(heading);
  const diagnostics=host.querySelector('.cow-diagnostics');if(diagnostics){diagnostics.querySelector('summary').textContent='Advanced · application diagnostics';}
  done('1.34','Clarify global settings; distinguish app diagnostics from calculation preferences');}}
// v1.35: enforce accessibility and a consistent release identity. Runtime
// diagnostics are exposed to smoke tests but never added to user data storage.
for(const id of screens){const section=$(id);if(section){section.setAttribute('aria-label',id==='ode'?'Differential equations workspace':id.charAt(0).toUpperCase()+id.slice(1)+' workspace');}}
const footer=document.querySelector('#calculator .foot');if(footer){footer.textContent='The Cow-culator · v1.35';footer.dataset.release='1.35'}
const about=$('globalSettingsHost');if(about)for(const p of about.querySelectorAll('p')){p.textContent=p.textContent.replace(/v1\.(?:22|27|28|29)/g,'v1.35');}
if(window.CowExperience)window.CowExperience.release='1.35';
window.CowReview=report;
done('1.35','Accessible control names, consistent version metadata and runtime verification hooks');
})();
