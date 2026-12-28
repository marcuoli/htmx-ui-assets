import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import vm from 'node:vm';

const runtimeNames=['echarts-format.js','ui-htmx-charts.js','ui-runtime.js','ui-feedback.js'];
const hash=b=>createHash('sha256').update(b).digest('hex');
test('only isolated compiled scripts and metadata ship',()=>{
 const manifest=JSON.parse(readFileSync('dist/manifest.json'));
 assert.deepEqual(readdirSync('dist').sort(),[...runtimeNames,'frameworks','vendor.json','manifest.json','esbuild.LICENSE.txt'].sort());
 assert.deepEqual(manifest.files.map(f=>f.name),runtimeNames);
 assert.equal(hash(readFileSync('dist/esbuild.LICENSE.txt')),manifest.compiler.license.sha256);
 for(const file of manifest.files){
  const src=readFileSync(file.source,'utf8').replaceAll('\r\n','\n');
  const bytes=readFileSync(join('dist',file.name));
  assert.equal(hash(src),file.sourceSHA256);
  assert.equal(hash(bytes),file.sha256);
  assert.equal(bytes.length,file.size);
  assert.ok(bytes.length<Buffer.byteLength(src));
  assert.doesNotMatch(bytes.toString(),/sourceMappingURL|sourcesContent/);
 }
});
test('compiled runtimes coexist with application lexical bindings and expose no helper globals',()=>{
 const context=vm.createContext({window:{addEventListener(){},matchMedia:()=>({matches:false,addEventListener(){}})},document:{readyState:'loading',addEventListener(){}}});
 const globals=Reflect.ownKeys(context);
 const names=[...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'];
 vm.runInContext('const '+names.map((name,index)=>name+'='+index).join(',')+';',context);
 for(const name of runtimeNames) {
  assert.doesNotThrow(()=>vm.runInContext(readFileSync(join('dist',name),'utf8'),context,{filename:name}));
 }
 assert.deepEqual(Reflect.ownKeys(context),globals,'compiler helpers escaped into global scope');
 assert.deepEqual(Array.from(vm.runInContext('['+names.join(',')+']',context)),names.map((_,index)=>index));
 assert.equal(context.window.GoHTMXUI.echartsFormat.compile({unit:'count'})(0),'0');
 for(const [namespace,method] of [['ui','setAppearance'],['feedback','openModal'],['echarts','render']])assert.equal(typeof context.window.GoHTMXUI[namespace][method],'function');
});
