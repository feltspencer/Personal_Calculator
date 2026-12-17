/* Execute the actual worker script and importScripts dependencies inside an isolated VM. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');const {pathToFileURL,fileURLToPath}=require('node:url');const root=path.resolve(__dirname,'..'),worker=path.join(root,'src/workers/numerical.worker.js'),url=pathToFileURL(worker).href+'?v='+JSON.parse(fs.readFileSync(path.join(root,'asset-manifest.json'))).revision;
let out;const ctx={URL,location:{href:url},postMessage:v=>out=v};ctx.self=ctx;ctx.importScripts=(...urls)=>{for(const u of urls){const f=fileURLToPath(new URL(u,url));vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f})}};vm.createContext(ctx);vm.runInContext(fs.readFileSync(worker,'utf8'),ctx,{filename:worker});let id=0;const run=job=>{out=null;ctx.onmessage({data:{id:++id,job:{full:process.env.COW_FULL==='1',angle:'RAD',scopeJSON:'{}',functions:[],...job}}});assert.equal(out.id,id);return out};const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<t,`${a} vs ${b}`);
near(run({operation:'integrate',expression:'x^2',a:0,b:1}).result.value,1/3);console.log('PASS worker imports and integrates');
near(run({operation:'integrate',expression:'sin(x)',angle:'DEG',a:0,b:180}).result.value,360/Math.PI);console.log('PASS degree angle snapshot');
near(run({operation:'integrate',expression:'f(x)*v_R',functions:[{expr:'x^2',enabled:true}],scopeJSON:'{"v_R":6}',a:0,b:1}).result.value,2);console.log('PASS function and named-variable snapshot');
assert.match(run({operation:'derivative',expression:'abs(x)',x:0,order:1}).error.message,/slopes disagree/);console.log('PASS worker cusp error');
near(run({operation:'integrate',expression:'1/sqrt(1-x)',a:0,b:1}).result.value,2,1e-5);console.log('PASS singular endpoint via worker');
near(run({operation:'ode',expression:'y',initial:[1],t0:0,tEnd:1,options:{initialStep:.1},threshold:null}).result.points.at(-1).y[0],Math.E,1e-5);console.log('PASS worker ODE');
near(run({operation:'ode',expression:'z',second:'-y',initial:[1,0],t0:0,tEnd:Math.PI/2,options:{initialStep:.1},threshold:null}).result.points.at(-1).y[1],-1,1e-5);console.log('PASS two-state worker ODE');
assert.ok(run({operation:'integrate',expression:'not_a_variable',a:0,b:1}).error);console.log('PASS worker invalid expression');
near(run({operation:'derivative',expression:'x^3',variable:'x',x:2,order:1,scopeJSON:'{"x":99}'}).result,12);console.log('PASS stored x shadowed by calculus independent variable');
near(run({operation:'integrate',expression:'x+y',variable:'y',a:0,b:1,scopeJSON:'{"x":5}'}).result.value,5.5);console.log('PASS other stored variables retained during numerical calculus');
near(run({operation:'limit',expression:'sin(x)/x',x:0,side:'both'}).result,1,1e-5);console.log('PASS numerical limit');
near(run({operation:'root',expression:'x^2-2',a:1,b:2}).result,Math.sqrt(2));assert.ok(run({operation:'root',expression:'1/x',a:-1,b:1}).error);console.log('PASS bracketed root and pole rejection');
const rootInt=run({operation:'integrate',expression:'nthRoot(x,2)',a:1,b:4});assert.ok(rootInt.result,JSON.stringify(rootInt));near(rootInt.result.value,14/3,1e-5);console.log('PASS nth-root integration');
near(run({operation:'derivative',expression:'nthRoot(x,3)',x:-8,order:1}).result,1/12);console.log('PASS negative odd root derivative');
assert.ok(run({operation:'integrate',expression:'nthRoot(x,0)',a:1,b:2}).error);console.log('PASS invalid zero root degree rejected');
console.log('15 worker VM tests passed; browser transport not exercised');
