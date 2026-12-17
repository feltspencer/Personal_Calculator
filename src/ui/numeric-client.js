/* One isolated worker per request; cancellation and timeout terminate it. */
(function(){'use strict';let current=null;let serial=0;
function cancel(reason='Calculation cancelled.'){if(current)current.finish(new Error(reason));}
function run(job){cancel('Superseded by a new calculation.');return new Promise((resolve,reject)=>{let worker;try{worker=new Worker('./src/workers/numerical.worker.js?v=2001')}catch(e){reject(e);return}
 const id=++serial;const finish=(error,value)=>{if(current?.id!==id)return;clearTimeout(timer);worker.terminate();current=null;error?reject(error):resolve(value)};
 const timer=setTimeout(()=>finish(new Error('Numerical calculation exceeded 30 seconds.')),30000);current={id,finish};worker.onmessage=({data})=>{if(data.id!==id)return;if(data.error){const e=new Error(data.error.message);e.code=data.error.code;finish(e)}else finish(null,data.result)};worker.onerror=e=>finish(new Error(e.message||'Numerical worker could not start.'));worker.postMessage({id,job});})}
 window.CowNumeric={run,cancel};})();
