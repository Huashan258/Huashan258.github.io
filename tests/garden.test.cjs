const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { load } = require('cheerio');
const yaml = require('yaml');
const garden = yaml.parse(fs.readFileSync('_data/garden.yml', 'utf8'));
const posts = require('../_site/assets/search.json');
const page = (url) => load(fs.readFileSync('_site' + decodeURI(url), 'utf8'));

test('home includes the full painting for both screen sizes without JS', () => {
  const $ = page('/index.html');
  const hero = $('.home-hero .painting');
  assert.equal(hero.length, 1);
  assert.equal(hero.closest('[hidden],template,details,dialog').length, 0);
  const img = hero.find('img');
  assert.equal(img.attr('loading'), 'eager');
  assert.equal(img.attr('src'), '/assets/images/background.webp');
  assert.equal(hero.find('source').attr('srcset'), '/assets/images/background-mobile.webp');
  for (const name of ['background.webp', 'background-mobile.webp', 'background.jpg']) {
    assert.ok(fs.statSync('_site/assets/images/' + name).size > 0);
  }
  assert.equal($('[data-theme],#theme-toggle').length, 0);
});

test('graph includes every published article and both ends link to one another', () => {
  const $ = page('/graph/index.html');
  const nodes = new Set(
    $('#graph a')
      .map((_, el) => $(el).attr('href'))
      .get(),
  );
  const byTitle = new Map(posts.map((p) => [p.title, decodeURI(p.url)]));
  for (const p of posts) assert.ok(nodes.has(decodeURI(p.url)), p.title);
  for (const pair of garden.connections) {
    for (const [from, to] of [pair, pair.slice().reverse()]) {
      assert.ok(byTitle.has(from) && byTitle.has(to), pair.join(' ↔ '));
      const doc = page(byTitle.get(from));
      const links = doc('.related section')
        .filter((_, el) => doc(el).find('h2').text() === '双向链接')
        .find('a')
        .map((_, el) => doc(el).attr('href'))
        .get();
      assert.ok(links.includes(byTitle.get(to)), from + ' → ' + to);
    }
  }
});

test('classroom calculations, recipe scaling and undefined ratios', async () => {
  const { calculate } = await import('../assets/js/calculators.js');
  assert.equal(calculate('wood', [125, 100]), '25%');
  assert.equal(calculate('pressure', [6, 50]), '11.78 kN');
  assert.equal(calculate('error', [102, 100]), '2%');
  assert.equal(calculate('blend', [300, 2, 1]), '甲 200 g　乙 100 g');
  assert.equal(calculate('recipe', [2, 3, 100]), '150 g');
  assert.match(calculate('recipe', [600], garden.recipes['小炒秋葵']), /生抽 40 g/);
  assert.match(calculate('recipe', [0, 1, 100]), /大于零/);
  assert.match(calculate('error', [42, 0]), /不能为零/);
});
