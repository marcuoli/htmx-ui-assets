import {parseArgs} from 'node:util';
import {spawnSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {build} from 'esbuild';

const {values:{input,output,esbuild}}=parseArgs({options:{
  input:{type:'string'},output:{type:'string'},esbuild:{type:'boolean'}
}});
if(!input||!output||resolve(input)===resolve(output))throw Error('Use distinct --input FILE and --output FILE');
if(esbuild){
  await build({entryPoints:[input],bundle:true,minify:true,target:'es2022',legalComments:'inline',sourcemap:false,outfile:output});
}else{
  const cli=join(import.meta.dirname,'../node_modules/@tailwindcss/cli/dist/index.mjs');
  const result=spawnSync(process.execPath,[cli,'-i',input,'-o',output,'--minify'],{stdio:'inherit'});
  if(result.error)throw result.error;
  if(result.status!==0)throw Error('Tailwind build failed');
}
