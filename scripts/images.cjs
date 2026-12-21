'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const sharp = require('sharp');
const yaml = require('yaml');

const root = path.resolve(__dirname, '..');
const images = path.join(root, 'assets', 'images');
const output = path.join(root, 'assets', 'thumbnails');
const readConfig = file => yaml.parse(fs.readFileSync(path.join(root, file), 'utf8'));

async function thumbnail(url, role, width, height) {
  // Keep optional images and unsupported formats on their original files.
  if (typeof url !== 'string' || !url.trim().startsWith('/assets/images/')) return;
  const source = path.resolve(root, '.' + decodeURIComponent(url.trim()));
  if (!source.startsWith(images + path.sep) || !/\.(png|jpe?g)$/i.test(source) || !fs.existsSync(source)) return;
  const bytes = fs.readFileSync(source);
  const buffer = await sharp(bytes).autoOrient().resize(width, height, {withoutEnlargement: true})
    .webp({quality: 84}).toBuffer();
  if (buffer.length >= bytes.length) return;
  const key = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  fs.writeFileSync(path.join(output, role + '-' + key + '.webp'), buffer);
  console.log(path.basename(source), bytes.length, '->', buffer.length, 'bytes');
}

async function build() {
  fs.mkdirSync(output, {recursive: true});
  for (const file of fs.readdirSync('_posts').filter(name=>/\.(md|markdown)$/.test(name))) {
    const header = fs.readFileSync(path.join('_posts', file), 'utf8').split(/^---\s*$/m)[1];
    const data = yaml.parse(header);
    await thumbnail(data.cover || data.image, 'cover', 880, 550);
  }
  await thumbnail(readConfig('_config.yml').avatar, 'avatar', 132, 132);
  for (const category of Object.values(readConfig('_data/categories.yml') || {})) {
    await thumbnail(category?.image, 'cover', 880, 550);
  }
}

build().catch(error => { console.error(error); process.exitCode = 1; });
