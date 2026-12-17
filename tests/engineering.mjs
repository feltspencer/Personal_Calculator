import assert from 'node:assert/strict';import {createRequire} from 'node:module';import vm from 'node:vm';import fs from 'node:fs';import {vector,complex,polar,phasor,bode,nonlinear,uncertainty,worksheet,parseLines,csv,numbers} from '../src/math/engineering.mjs';import {snapshot,restore} from '../src/storage/backup.mjs';
const require=createRequire(import.meta.url),C=require('../src/math/engine.js'),F=require('../src/math/foundation.js');const sandbox={};sandbox.window=sandbox;vm.createContext(sandbox);vm.runInContext(fs.readFileSync(new URL('../src/math/offline-core.js',import.meta.url),'utf8'),sandbox);const engine=F.engine({math:sandbox.math,scope:{v_R:1000}});const near=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);let count=0;const test=(name,f)=>{f();console.log('PASS '+name);count++};
test('cross product and dot product',()=>{const r=vector([1,2,3],[4,5,6]);assert.equal(r.dot,32);assert.deepEqual(r.cross,[-3,6,-3]);});
test('zero vector has undefined angle',()=>assert.equal(vector([0,0],[1,2]).angle,null));
test('phasor rectangular multiplication',()=>{const r=phasor(complex(1,2),complex(3,4),'multiply');assert.deepEqual(r,{re:-5,im:10})});
test('phasor division and polar angle',()=>{const r=phasor(polar(10,30),polar(5,30),'divide');near(r.re,2);near(r.im,0)});
test('zero phasor division rejected',()=>assert.throws(()=>phasor(complex(1),complex(0),'divide')));
test('RC Bode cutoff',()=>{const fc=1/(2*Math.PI*.1);const r=bode([1],[.1,1],fc,fc*10,2)[0];near(r.mag,-10*Math.log10(2));near(r.phase,-45)});
test('Bode rejects invalid denominator',()=>assert.throws(()=>bode([1],[0],1,10)));
test('nonlinear Newton solve',()=>{const r=nonlinear(([x,y])=>[x*x+y*y-5,x+y-3],[.7,2.4],C.solveLinear);near(r.x[0],1);near(r.x[1],2);assert.ok(r.residual<1e-9)});
test('nonlinear no real root rejected',()=>assert.throws(()=>nonlinear(([x])=>[x*x+1],[1],C.solveLinear)));
test('independent uncertainty propagation',()=>{const r=uncertainty(([R,I])=>R*I,[100,.02],[1,.001]);near(r.value,2);near(r.uncertainty,Math.hypot(.02,.1))});
test('worksheet sequential formula evaluation and persistent variables',()=>{const r=worksheet('v_C = 100e-6\nv_tau = v_R*v_C\nv_fc = 1/(2*pi*v_tau)',(e,s)=>engine.evaluate(e,{scope:s}));near(r[1].value,.1);near(r[2].value,1/(.2*Math.PI))});
test('duplicate worksheet names rejected',()=>assert.throws(()=>parseLines('v_A = 1\nv_A = 2')));
test('worksheet forbidden identifier rejected',()=>assert.throws(()=>parseLines('sin = 2')));
test('invalid number list rejected',()=>assert.throws(()=>numbers('1, Infinity')));
test('CSV escapes delimiters and neutralizes formula cells',()=>assert.equal(csv([['a,b','"quoted"','=1+2',-2]]),'"a,b","""quoted""",\'=1+2,-2\r\n'));
const store=(initial={})=>{const m=new Map(Object.entries(initial));return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
test('backup round trip preserves unrelated storage',()=>{const a=store({'cow-variables-v1':'{"v_R":1000}','unrelated':'keep'}),b=store({'unrelated':'other'});const snap=snapshot(a);assert.equal(Object.keys(snap.entries).length,1);assert.equal(restore(b,snap),1);assert.equal(b.getItem('cow-variables-v1'),'{"v_R":1000}');assert.equal(b.getItem('unrelated'),'other')});
test('malformed backup is rejected without writes',()=>{const a=store({'cow-variables-v1':'{}'});assert.throws(()=>restore(a,{format:'cow-culator-backup',version:1,entries:{'cow-variables-v1':'{"v_A":1}','calclab-table-visible':'null'}}));assert.equal(a.getItem('cow-variables-v1'),'{}')});
// New variable aliases must survive backup validation as well as ordinary storage.
{
 const data=new Map([['cow-variables-v1',JSON.stringify({x:5,A:25,v_R:1000})]]);
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const saved=snapshot(storage);data.clear();restore(storage,saved);assert.deepEqual(JSON.parse(data.get('cow-variables-v1')),{x:5,A:25,v_R:1000});console.log('PASS calculator-letter variable backup round trip');count++;
}

console.log(count+' tests passed');
