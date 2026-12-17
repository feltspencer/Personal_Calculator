/* Pyodide/SymPy computation worker. No user text is executed as Python. */
'use strict';
const CDN='https://cdn.jsdelivr.net/pyodide/v0.29.2/full/';
let loading=null,activeRuntime=null;
function prepare(runtime){
  if(loading&&activeRuntime!==runtime)throw Error('Restart the symbolic worker to change runtime.');
  if(!loading){activeRuntime=runtime;loading=(async()=>{
    const base=runtime==='network'?CDN:new URL('../../cas-runtime/'+(runtime==='offline'?'offline':'online')+'/',self.location.href).href;
    importScripts(base+'pyodide.js');
    const py=await self.loadPyodide({indexURL:base});
    await py.loadPackage('sympy');
    const sourceURL='./symbolic.py?v='+new URL(self.location.href).searchParams.get('v');
    const source=await fetch(sourceURL,{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('Symbolic source failed to load.');return r.text()});
    await py.runPythonAsync(source);
    return py;
  })().catch(e=>{loading=null;activeRuntime=null;throw e});}return loading;
}
self.onmessage=async ({data})=>{const id=data?.id;let stage='runtime';try{const runtime=data.runtime||'network';if(!['network','offline','install'].includes(runtime))throw Error('Invalid runtime mode.');const py=await prepare(runtime);if(data.payload?.operation==='ping'){const version=py.runPython('sp.__version__');const check=py.runPython('str(sp.integrate(sp.Symbol("x")**2, (sp.Symbol("x"), 0, 1)))');if(check!=='1/3')throw Error('Symbolic self-test failed.');self.postMessage({id,response:{ok:true,version,check,runtime}});return;}stage='calculation';py.globals.set('_calclab_payload',JSON.stringify(data.payload));const response=py.runPython('calclab_eval(_calclab_payload)');self.postMessage({id,response:JSON.parse(response)});}catch(e){self.postMessage({id,response:{ok:false,error:String(e?.message||e),stage}})}};
