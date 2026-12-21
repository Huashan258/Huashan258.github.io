import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import YAML from 'yaml';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js/lib/common';
import { load } from 'cheerio';

export const read = (file: string) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const yaml = (file: string) => YAML.parse(read(file));
export const config = yaml('_config.yml');
export const garden = yaml('_data/garden.yml');
export const topics: { id: string; name: string; categories: string[]; description: string }[] =
  yaml('_data/topics.yml');
export const featured: string[] = yaml('_data/featured.yml');
const settings = yaml('_data/categories.yml') || {};
const sizes = yaml('_data/image_dimensions.json');
const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
const versions = new Map<string, string>();
export function asset(url: string) {
  if (!versions.has(url)) versions.set(url, hash(fs.readFileSync('.' + url)).slice(0, 12));
  return url + '?v=' + versions.get(url);
}
export function image(url: string, role = 'cover') {
  if (!url?.startsWith('/assets/images/')) return;
  const file = path.resolve('.' + decodeURIComponent(url));
  if (
    !file.startsWith(path.resolve('assets/images') + path.sep) ||
    !/\.(avif|gif|jpe?g|png|svg|webp)$/i.test(file) ||
    !fs.existsSync(file)
  )
    return;
  const thumb = '/assets/thumbnails/' + role + '-' + hash(fs.readFileSync(file)).slice(0, 16) + '.webp';
  return { url, thumb: fs.existsSync('.' + thumb) ? thumb : undefined };
}
export const avatar = image(config.avatar, 'avatar');
const md = new MarkdownIt({
  html: true,
  highlight(code, lang) {
    return hljs.getLanguage(lang) ? hljs.highlight(code, { language: lang }).value : '';
  },
});
function source(file: string) {
  const [, header, body] = read(file).match(/^---\n([\s\S]+?)\n---\s*\n([\s\S]*)$/) || [];
  if (!header || !body) throw Error('缺少文章头部或正文 ' + file);
  return { data: YAML.parse(header), body: body.replace(/\{\{\s*site\.baseurl\s*\}\}/g, '') };
}
export const about = md.render(source('about.markdown').body);
export const intro = source('index.md').body.trim();
export const array = (v: unknown): string[] =>
  !v ? [] : Array.isArray(v) ? v.map(String) : [String(v)];
const norm = (v: string) => v.replace(/[\s*#_]/g, '');
export const slug = (v: string) =>
  v
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '') || hash(v).slice(0, 8);
const files = fs
  .readdirSync('_posts')
  .filter((file) => /\.(md|markdown)$/.test(file))
  .sort();
const raw = files
  .map((file) => {
    const { data, body } = source('_posts/' + file);
    const date = String(data.date || file.slice(0, 10));
    const time = Date.parse(
      date
        .replace(/^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d)\s*([+-]\d\d)(\d\d)$/, '$1T$2$3:$4')
        .replace(/^(\d{4}-\d\d-\d\d)$/, '$1T00:00:00+08:00'),
    );
    if (!Number.isFinite(time) || !data.title) throw Error('无效日期或标题 ' + file);
    const categories = array(data.categories || '其他记录');
    const url: string =
      data.permalink ||
      '/' +
        slug(categories[0]) +
        '/' +
        file.slice(0, 10).replaceAll('-', '/') +
        '/' +
        file.slice(11).replace(/\.[^.]+$/, '.html');
    return {
      file,
      data,
      body,
      time,
      date: new Date(time + 28800000).toISOString().slice(0, 10),
      categories,
      title: String(data.title),
      url,
      listed: data.listed !== false,
      tags: array(data.tags),
    };
  })
  .filter((p) => p.data.published !== false && p.time <= Date.now())
  .sort((a, b) => b.time - a.time || b.file.localeCompare(a.file));

function render(post: (typeof raw)[number]) {
  const links = new Set<string>(array(post.data.related));
  const body = post.body.replace(/\[\[([^\]\n]+)\]\]/g, (_, title) => {
    const target = raw.find((p) => p.listed && p.title === title);
    if (!target) throw Error('未找到双链目标 ' + title);
    links.add(title);
    return '[' + title + '](' + encodeURI(target.url) + ')';
  });
  const $ = load(md.render(body), null, false);
  const headingId = (title: string) =>
    title
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .trim()
      .replace(/\s/g, '-') || 'section';
  const ids = new Set<string>();
  // Reserve the original title anchor so later duplicate headings keep their old suffix.
  $('h1').each((_, el) => {
    if (norm($(el).text()) === norm(post.title)) {
      ids.add(headingId($(el).text().trim()));
      $(el).remove();
    }
  });
  const shift = $('h1').length ? 1 : 0;
  const sections: { id: string; title: string; level: number }[] = [];
  $('h1,h2,h3,h4,h5,h6').each((_, el) => {
    const title = $(el).text().trim(),
      level = Math.min(6, Number(el.tagName[1]) + shift);
    const base = $(el).attr('id') || headingId(title);
    let id = base,
      i = 0;
    while (ids.has(id)) id = base + '-' + ++i;
    ids.add(id);
    el.tagName = 'h' + level;
    $(el).attr('id', id);
    if (level <= 3) sections.push({ id, title, level });
  });
  let count = 0;
  $('img').each((_, el) => {
    const img = $(el),
      src = img.attr('src') || '';
    if (src.startsWith('https://latex.codecogs.com/')) {
      // Markdown removes some TeX escapes. A bare percent starts a KaTeX comment.
      const tex = decodeURIComponent(src.slice(src.indexOf('?') + 1)).replace(/(?<!\\)%/g, '\\%');
      const inline = img.parent().text().trim() !== '';
      img.replaceWith(
        $('<span>')
          .addClass(inline ? 'math-inline' : 'math-block')
          .attr('data-math', tex)
          .append($('<code>').text(tex)),
      );
      return;
    }
    const size = sizes[decodeURIComponent(src.split(/[?#]/)[0])];
    if (size) img.attr({ width: String(size[0]), height: String(size[1]) });
    img.attr({ decoding: 'async', loading: count++ ? 'lazy' : 'eager' });
  });
  const content = $.root().text().replace(/\s+/g, ' ').trim();
  const words = content.replace(/\s/g, '').length;
  const description: string =
    post.data.description ||
    $('p')
      .toArray()
      .map((el) => $(el).text().trim())
      .find((s) => s.length >= 14)
      ?.slice(0, 110) ||
    content.slice(0, 85);
  $('a[href]').each((_, el) => {
    const target = raw.find((p) => p.listed && p.url === decodeURI($(el).attr('href')!.split('#')[0]));
    if (target) links.add(target.title);
  });
  const terms = Object.keys(garden.terms)
    .filter((k) => content.includes(k))
    .sort((a, b) => b.length - a.length);
  return {
    ...post,
    html: $.html(),
    sections,
    words,
    content,
    description,
    minutes: Math.max(1, Math.ceil(words / 500)),
    math: body.includes('latex.codecogs.com') || /\$[^$\s]|\\\(|\\\[/.test(body),
    terms,
    links,
    cover: image(post.data.cover || post.data.image),
  };
}
export const posts = raw.map(render);
export type Post = (typeof posts)[number];
export const visible = posts.filter((p) => p.listed);
const names = [...new Set(visible.flatMap((p) => p.categories))].sort();
const used = new Set<string>();
export const categories = names.map((name) => {
  const opts = settings[name] || {};
  const key = used.has(slug(name)) ? slug(name) + '-' + hash(name).slice(0, 8) : slug(name);
  used.add(key);
  const topic = topics.find((t) => t.categories.includes(name));
  return {
    name,
    url: '/categories/' + key + '/',
    description: String(opts.description || ''),
    cover: image(opts.image),
    aliases: array(opts.aliases),
    group: topic?.id || 'other',
    posts: visible.filter((p) => p.categories.includes(name)).reverse(),
  };
});
if (categories.some((c) => c.group === 'other'))
  topics.push({
    id: 'other',
    name: '其他记录',
    description: '',
    categories: categories.filter((c) => c.group === 'other').map((c) => c.name),
  });
export const category = (p: Post) => categories.find((c) => c.name === p.categories[0]);
for (const [left, right] of garden.connections) visible.find((p) => p.title === left)?.links.add(right);
export function connected(p: Post) {
  return visible.filter((o) => o !== p && (p.links.has(o.title) || o.links.has(p.title)));
}
export function recommend(p: Post) {
  const score = (o: Post) =>
    Number(o.categories.some((c) => p.categories.includes(c))) * 3 +
    o.tags.filter((t) => p.tags.includes(t)).length * 5 +
    o.terms.filter((t) => p.terms.includes(t)).length * 2 +
    Number(p.content.includes(o.title) || o.content.includes(p.title)) * 4;
  return visible
    .filter((o) => o !== p && !connected(p).includes(o) && score(o) > 0)
    .sort((a, b) => score(b) - score(a))
    .slice(0, 3);
}
export const redirects = [
  ...posts.flatMap((p) =>
    array(p.data.redirect_from).map((url) => ({ url, target: p.url, title: p.title })),
  ),
  ...categories.flatMap((c) =>
    c.aliases.map((alias) => ({
      url: '/categories/' + slug(alias) + '/',
      target: c.url,
      title: c.name,
    })),
  ),
];
export const pages: Record<string, string> = {
  '/': '首页',
  '/categories/': '文章分类',
  '/archives/': '全部文章',
  '/about/': '关于华扇',
  '/graph/': '知识图谱',
  '/desk/': '阅读室',
  '/timeline/': '时间轴',
  '/lab/': '实验室',
  '/library/': '藏书阁',
  '/games/': '游戏档案',
  '/kitchen/': '华扇食堂',
  '/stats/': '数据中心',
  '/404.html': '页面未找到',
};
export const routes = [
  ...Object.keys(pages),
  ...categories.map((c) => c.url),
  ...posts.map((p) => p.url),
  ...redirects.map((r) => r.url),
];
const seen = new Set<string>();
for (const url of routes) {
  const key = decodeURIComponent(url).toLowerCase().replace(/\/$/, '/index.html');
  if (!/^\/(?!\/)/.test(key) || /[?#\\]|\/\.\.?\//.test(key) || !key.endsWith('.html') || seen.has(key))
    throw Error('路径冲突或无效 ' + url);
  seen.add(key);
}
export const search = visible.map((p) => ({
  title: p.title,
  url: encodeURI(p.url),
  categories: p.categories,
  date: p.date,
  content: p.content,
}));
