// Astro's file output keeps article .html paths. Serve directory pages at index.html.
const fs = require('node:fs');
const path = require('node:path');
for (const name of fs.readdirSync('_site', { recursive: true })) {
  if (path.basename(name) !== 'directory-page.html') continue;
  const source = path.join('_site', name),
    dest = path.join(path.dirname(source), 'index.html');
  if (fs.existsSync(dest)) throw Error('Duplicate index: ' + dest);
  fs.renameSync(source, dest);
}
