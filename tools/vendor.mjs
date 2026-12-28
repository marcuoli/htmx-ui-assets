import {build} from 'esbuild';
import {readFileSync, writeFileSync, copyFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {copyFrontendAssets} from './frontend-assets.mjs';

const output = resolve('dist/frameworks');
mkdirSync(output,{recursive:true});
const readJSON = file => JSON.parse(readFileSync(file, 'utf8'));
const packageInfo = name => readJSON(join('node_modules', name, 'package.json'));
const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const manifest = readJSON('package.json');
const lock = readJSON('package-lock.json');
const versions = {
  tailwind: packageInfo('tailwindcss').version,
  htmx: packageInfo('htmx.org').version,
  alpine: packageInfo('@alpinejs/csp').version,
  echarts: packageInfo('echarts').version,
  websocket: packageInfo('htmx-ext-ws').version,
};
for (const [name, version] of Object.entries({...manifest.dependencies, ...manifest.devDependencies})) {
  const installed=packageInfo(name);
  const entry=lock.packages["node_modules/"+name];
  const registry="https://registry.npmjs.org/"+installed.name+"/-/"+installed.name.split("/").at(-1)+"-"+installed.version+".tgz";
  if (entry.version!==installed.version || entry.resolved!==registry || !entry.integrity ||
      (name==="htmx4"?"npm:htmx.org@":"")+installed.version !== version) throw new Error('Installed dependency differs from its exact pin: ' + name);
}
const frontend = copyFrontendAssets({webRoot:process.cwd(),modules:'node_modules',output});
writeFileSync('runtime/versions.json', JSON.stringify(versions));
const compiled = {
  'ui-core.js': 'runtime/frameworks.js',
  'ui-core-ws.js': 'runtime/frameworks-ws.js',
};
for (const [filename, entry] of Object.entries(compiled)) {
  await build({
    entryPoints: [entry], bundle: true, minify: true, format: 'iife',
    target: 'es2022', legalComments: 'inline', sourcemap: false,
    outfile: join(output, filename),
  });
}
writeFileSync(join(output, 'frontend-versions.json'), JSON.stringify(versions, null, 2) + '\n');
if (versions.alpine !== packageInfo('alpinejs').version) throw Error('Alpine variants differ');
const text=file=>readFileSync(file,'utf8').replaceAll('\r\n','\n');
let notices='htmx-ui-assets '+manifest.version+'\n'+text('LICENSE')+'\nesbuild\n'+text('dist/esbuild.LICENSE.txt');
for (const name of ['tailwindcss','htmx.org','htmx-ext-ws','@alpinejs/csp','@vue/reactivity','@vue/shared']) {
  const license=name==='@alpinejs/csp'?'third_party/alpinejs.LICENSE.md':join('node_modules',name,'LICENSE');
  notices+='\n'+name+' '+packageInfo(name).version+'\n'+text(license)+'\n';
}
writeFileSync(join(output,'frontend-LICENSES.txt'),notices.trim()+'\n');
const chartFiles = {
  'echarts.min.js': 'echarts/dist/echarts.min.js',
  'echarts.LICENSE.txt': 'echarts/LICENSE',
  'echarts.NOTICE.txt': 'echarts/NOTICE',
  'echarts-d3.LICENSE.txt': 'echarts/licenses/LICENSE-d3',
  'zrender.LICENSE.txt': 'zrender/LICENSE',
  'tslib.LICENSE.txt': 'tslib/LICENSE.txt',
  'tslib.CopyrightNotice.txt': 'tslib/CopyrightNotice.txt',
};
const chartHashes = {};
for (const [filename, source] of Object.entries(chartFiles)) {
  const original = join('node_modules', source);
  copyFileSync(original, join(output, filename));
  chartHashes[filename] = hash(join(output, filename));
  if (chartHashes[filename] !== hash(original)) throw new Error('Upstream asset copy changed bytes');
}
const chartLock = lock.packages['node_modules/echarts'];
writeFileSync(join(output, 'echarts.provenance.json'), JSON.stringify({
  package: 'echarts', version: versions.echarts, source: chartLock.resolved,
  integrity: chartLock.integrity, distribution: 'dist/echarts.min.js', sha256: chartHashes,
}, null, 2) + '\n');

const dependencies = {};
for (const name of Object.keys({...manifest.dependencies, ...manifest.devDependencies})) {
  const entry = lock.packages['node_modules/' + name];
  dependencies[name] = {version: entry.version, source: entry.resolved, integrity: entry.integrity};
}
const names=[...frontend,...Object.keys(compiled),...Object.keys(chartFiles),
  'echarts.provenance.json','frontend-versions.json','frontend-LICENSES.txt'];
const files=Object.fromEntries(names.sort().map(name=>[name,hash(join(output,name))]));
writeFileSync('dist/vendor.json',JSON.stringify({versions,dependencies,files},null,2)+'\n');
