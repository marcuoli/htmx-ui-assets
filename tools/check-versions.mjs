import {readFileSync} from 'node:fs';
const manifest=JSON.parse(readFileSync(new URL('../package.json',import.meta.url)));
for(const [name,pin] of Object.entries({...manifest.dependencies,...manifest.devDependencies})){
  const pkg=name==='htmx4'?'htmx.org':name;
  const response=await fetch('https://registry.npmjs.org/'+pkg,{signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw Error('Registry lookup failed for '+pkg);
  const info=await response.json();
  // Track each supported HTMX major independently.
  const major=name==='htmx4'?4:name==='htmx.org'?2:null;
  const latest=major ? Object.keys(info.versions).filter(v=>/^\d+\.\d+\.\d+$/.test(v)&&v.startsWith(major+'.'))
    .sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).at(-1) : info['dist-tags'].latest;
  console.log(name,pin,latest);
  if(pin!==(name==='htmx4'?'npm:htmx.org@':'')+latest)process.exitCode=1;
}
