const fs=require('fs'),vm=require('vm'),assert=require('assert');const win={};vm.runInNewContext(fs.readFileSync(__dirname+'/editor.js','utf8'),{window:win});const apply=(t,c,k)=>win.CalcLabEditor.apply({text:t,cursor:c},k);
let s=apply('12',1,'+');assert.equal(s.text,'1+2');assert.equal(s.cursor,2);
s=apply(s.text,s.cursor,'DEL');assert.equal(s.text,'12');assert.equal(s.cursor,1);
s=apply('123',1,'◀');assert.equal(s.cursor,0);
s=apply('123',0,'▶');assert.equal(s.cursor,1);
s=apply('3.14',4,'CLEAR');assert.equal(s.text,'');assert.equal(s.cursor,0);
s=apply('x^2',3,'+sin(');assert.equal(s.text,'x^2+sin(');
console.log('PASS: 10 shared editing assertions');
