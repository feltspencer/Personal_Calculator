/* One cancellable symbolic job at a time; reuse the initialized worker. */
(()=>{'use strict';const KEY='cow-cas-offline-v1';let worker=null,mode=null,job=null,serial=0;
function installed(){try{return JSON.parse(localStorage.getItem(KEY)||'null')?.runtime==='0.29.2'}catch{return false}}
function mark(value){try{if(value)localStorage.setItem(KEY,JSON.stringify({runtime:'0.29.2',verified:new Date().toISOString()}));else localStorage.removeItem(KEY)}catch{}}
function cancel(reason='Symbolic calculation cancelled.'){const j=job;job=null;worker?.terminate();worker=null;mode=null;if(j){clearTimeout(j.timer);j.reject(Error(reason));}}
function runOnce(payload,options={}){if(job)cancel('Superseded by a new symbolic calculation.');const runtime=options.runtime||(installed()?'offline':'network');if(runtime!==mode&&worker)cancel();return new Promise((resolve,reject)=>{try{if(!worker){worker=new Worker('./src/workers/cas.worker.js?v=2300');mode=runtime;worker.onmessage=({data})=>{if(!job||data.id!==job.id)return;const j=job;job=null;clearTimeout(j.timer);if(data.response?.ok)j.resolve(data.response);else{const error=Error(data.response?.error||'Symbolic calculation failed.');if(data.response?.stage==='runtime'){error.code='CAS_RUNTIME';cancel();}j.reject(error);}};worker.onerror=e=>cancel(e.message||'Symbolic worker could not start.');}const id=++serial;job={id,resolve,reject,timer:setTimeout(()=>cancel('Symbolic operation timed out; try a simpler expression or check connectivity.'),options.timeout||75000)};worker.postMessage({id,payload,runtime});}catch(e){cancel();reject(e)}})}

// If the browser evicts previously verified assets, recover online without
// pretending that offline installation is still valid. Explicit verification
// always stays cache-only; mathematical errors never trigger a network retry.
async function run(payload,options={}){const cached=!options.runtime&&installed();try{return await runOnce(payload,options);}catch(e){if(!cached||e.code!=='CAS_RUNTIME')throw e;mark(false);if(!navigator.onLine)throw Error('Offline symbolic runtime is missing or damaged. Reinstall it when online.');return runOnce(payload,{...options,runtime:'network'});}}
async function install(){if(!navigator.serviceWorker?.controller)throw Error('First allow the app shell to install online, then reopen the app.');mark(false);cancel();await run({operation:'ping'},{runtime:'install',timeout:240000});cancel();const result=await run({operation:'ping'},{runtime:'offline',timeout:120000});mark(true);return result;}
async function verify(){if(!navigator.serviceWorker?.controller)throw Error('The app shell is not controlled by its service worker.');cancel();try{const r=await run({operation:'ping'},{runtime:'offline',timeout:90000});mark(true);return r;}catch(e){mark(false);throw e;}}
async function remove(){cancel();mark(false);const registration=await navigator.serviceWorker?.getRegistration();if(registration&&'caches' in window)await caches.delete('cow-cas-runtime-'+encodeURIComponent(registration.scope)+'-0.29.2');}
window.CowCAS={run,cancel,installed,install,verify,remove};
})();
