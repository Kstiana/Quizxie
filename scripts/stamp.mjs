// Stamps a cache version and the precache list into the service worker on every deploy.
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const pub = new URL('../public/', import.meta.url).pathname;
const sub = async dir => {
  const out = [];
  for (const d of await readdir(join(pub, dir), { withFileTypes: true })) {
    if (d.isDirectory()) out.push(...await sub(`${dir}/${d.name}`));
    else out.push(`/${dir}/${d.name}`);
  }
  return out;
};

const assets = ['/', '/index.html', '/manifest.webmanifest', ...await sub('css'), ...await sub('js'), '/icons/icon.svg', '/icons/icon-192.png'].sort();
const build = (process.env.VERCEL_GIT_COMMIT_SHA || Date.now().toString(36)).slice(0, 10);
const file = join(pub, 'sw.js');
let src = await readFile(file, 'utf8');
src = src.replace(/const BUILD = '[^']*';/, `const BUILD = '${build}';`)
         .replace(/\/\*assets\*\/[\s\S]*?\/\*end\*\//, `/*assets*/${JSON.stringify(assets)}/*end*/`);
await writeFile(file, src);
console.log(`sw.js stamped: build ${build}, ${assets.length} precached files`);
