const fs=require('fs'),vm=require('vm'),assert=require('assert');const context={window:{}};vm.createContext(context);vm.runInContext(fs.readFileSync(__dirname+'/offline-core.js','utf8'),context);const m=context.window.math;
assert.ok(m.__offlineFallback);const eq=(e,n,tol=1e-10)=>{const r=m.evaluate(e);assert.ok(Math.abs(r-n)<=tol,`${e}: ${r} != ${n}`)};
eq('2+3*4',14);eq('(2+3)*4',20);eq('2^8',256);eq('sqrt(144)',12);eq('sin(pi/2)',1);eq('3!',6);eq('2^3^2',512);eq('-2^2',-4);eq('exp(1)',Math.E);
assert.throws(()=>m.evaluate('randomThing(3)'),/Unknown function/);assert.throws(()=>m.evaluate('2;alert(1)'),/Unsupported expression/);
console.log('PASS: 11 offline parser assertions');
