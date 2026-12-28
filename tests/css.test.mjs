import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

test('both adapter CSS modes compile from a separate directory',t=>{
  const dir=mkdtempSync(join(tmpdir(),'adapter css '));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const cli=join(import.meta.dirname,'../tools/css.mjs');
  const input=join(dir,'style.css'),output=join(dir,'output.css');
  for(const options of [[],['--esbuild']]){
    writeFileSync(input,'/* remove */ .adapter { display: block; }');
    execFileSync(process.execPath,[cli,'--input',input,'--output',output,...options],{cwd:dir});
    assert.match(readFileSync(output,'utf8'),/\.adapter\{display:block\}/);
  }
});
