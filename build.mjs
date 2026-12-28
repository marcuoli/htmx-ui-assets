import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {join} from 'node:path';

const require=createRequire(import.meta.url);
export const runtimeNames=['echarts-format.js','ui-htmx-charts.js','ui-runtime.js','ui-feedback.js'];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');

// Authored inputs never enter the embedded directory. Consumers execute these
// reproducible minified outputs; the manifest records inputs without their text.
const webRoot=process.cwd();
const modules=process.env.HTMX_UI_MODULES||join(webRoot,"node_modules");
const output=join(webRoot,"dist");
mkdirSync(output,{recursive:true});
const manifest=JSON.parse(readFileSync(join(webRoot,'package.json'),'utf8'));
const lock=JSON.parse(readFileSync(join(webRoot,'package-lock.json'),'utf8'));
const compiler=require(join(modules,'esbuild'));
const locked=lock.packages['node_modules/esbuild'];
if(compiler.version!==manifest.devDependencies.esbuild||compiler.version!==locked?.version||!locked.integrity||locked.resolved!==`https://registry.npmjs.org/esbuild/-/esbuild-${compiler.version}.tgz`)throw new Error('Use the exact locked official esbuild compiler.');
// keepNames emits compiler helpers outside authored closures. Isolate the
// entire output so application lexical bindings cannot collide with them (#41).
const options={format:'iife',minify:true,keepNames:true,target:'es2020',legalComments:'none',sourcemap:false,charset:'utf8'};
const records=[];
for(const name of runtimeNames) {
  const input=readFileSync(join(webRoot,'src',name),'utf8').replaceAll('\r\n','\n');
  const result=compiler.transformSync(input,options).code;
  if(result===input||result.includes('sourceMappingURL')||result.includes('sourcesContent'))throw new Error('Runtime compilation must omit source/maps: '+name);
  writeFileSync(join(output,name),result);
  records.push({name,source:'src/'+name,sourceSHA256:sha(input),sha256:sha(result),size:Buffer.byteLength(result)});
}
const license=readFileSync(join(modules,'esbuild/LICENSE.md'));
writeFileSync(join(output,'esbuild.LICENSE.txt'),license);
const compilerInfo={package:'esbuild',version:compiler.version,source:locked.resolved,integrity:locked.integrity,license:{source:'esbuild/LICENSE.md',sha256:sha(license)}};
writeFileSync(join(output,'manifest.json'),JSON.stringify({compiler:compilerInfo,options,files:records},null,2)+'\n');
