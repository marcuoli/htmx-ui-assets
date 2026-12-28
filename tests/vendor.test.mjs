import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read=path=>JSON.parse(readFileSync(path));
test('native compiler pins match the shared toolchain',()=>{
  const {devDependencies:tools}=read('package.json');
  assert.equal(read('frontendbuild/tailwind.json').version,tools.tailwindcss);
  assert.equal(tools.tailwindcss,tools['@tailwindcss/cli']);
  assert.equal(readFileSync('go.mod','utf8').match(/github\.com\/evanw\/esbuild v(\S+)/)[1],tools.esbuild);
});
test('framework distribution contains only approved and hashed outputs',()=>{
  const {files,dependencies,versions}=read('dist/vendor.json');
  const approved=[
    'alpine-vue-reactivity.LICENSE.txt','alpine-vue-shared.LICENSE.txt','alpine.LICENSE.txt','alpine.min.js',
    'echarts-d3.LICENSE.txt','echarts.LICENSE.txt','echarts.NOTICE.txt','echarts.min.js','echarts.provenance.json',
    'frontend.provenance.json','frontend-versions.json','frontend-LICENSES.txt',
    'htmx-ws.LICENSE.txt','htmx-ws.min.js','htmx.LICENSE.txt','htmx.min.js','htmx4-alpine-compat.min.js',
    'htmx4.LICENSE.txt','htmx4.min.js','tailwindcss.LICENSE.txt','tslib.CopyrightNotice.txt',
    'tslib.LICENSE.txt','ui-core.js','ui-core-ws.js','zrender.LICENSE.txt'
  ].sort();
  assert.deepEqual(Object.keys(files).sort(),approved);
  assert.deepEqual(readdirSync('dist/frameworks').sort(),approved);
  for(const name of approved){
    const bytes=readFileSync('dist/frameworks/'+name);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),files[name],name);
    if(name.endsWith('.js'))assert.doesNotMatch(bytes.toString(),/sourceMappingURL|sourcesContent/);
  }
  assert.equal(versions.alpine,dependencies.alpinejs.version);
  assert.equal(versions.alpine,dependencies['@alpinejs/csp'].version);
  assert.equal(versions.htmx,dependencies['htmx.org'].version);
  assert.match(versions.htmx,/^2\./);
  assert.match(dependencies.htmx4.version,/^4\./);
  assert.notEqual(files['ui-core.js'],files['ui-core-ws.js']);
});
