const fs = require('node:fs');
const sharp = require('sharp');
fs.cpSync('assets', 'public/assets', {
  recursive: true,
  filter: (path) => !/(?:_本地\.png|search\.json)$/.test(path),
});
Promise.all(
  [192, 512].map((size) =>
    sharp('assets/images/favicon.svg', { density: 900 })
      .resize(size)
      .png()
      .toFile('public/assets/icon-' + size + '.png'),
  ),
).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
