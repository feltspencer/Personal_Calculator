/* On-demand isolated SymPy worker. External Pyodide is intentionally opt-in;
   it is not part of the guaranteed offline app shell. */
'use strict';
const PYODIDE_URL='https://cdn.jsdelivr.net/pyodide/v0.29.2/full/';
let loading;
async function prepare(){
  if(!loading)loading=(async()=>{
    importScripts(PYODIDE_URL+'pyodide.js');
    const py=await self.loadPyodide({indexURL:PYODIDE_URL});
    await py.loadPackage('sympy');
    const source=await fetch('./symbolic.py?v='+new URL(self.location.href).searchParams.get('v'),{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('Symbolic source failed to load.');return r.text()});
    await py.runPythonAsync(source);
    return py;
  })().catch(e=>{loading=null;throw e});
  return loading;
}
self.onmessage=async ({data})=>{
 const id=data?.id;
 try{
  const py=await prepare();
  py.globals.set('_calclab_payload',JSON.stringify(data.payload));
  const response=py.runPython('calclab_eval(_calclab_payload)');
  self.postMessage({id,response:JSON.parse(response)});
 }catch(e){self.postMessage({id,response:{ok:false,error:String(e?.message||e)}})}
};
