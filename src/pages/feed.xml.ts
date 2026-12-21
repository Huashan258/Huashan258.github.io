import { config, visible } from '../lib/content';
const escape = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export const GET = () => {
  const root = config.url;
  const entries = visible.slice(0, 20).map((p) => {
    const url = escape(new URL(p.url, root).href),
      date = new Date(p.time).toISOString();
    return (
      '<entry><title>' +
      escape(p.title) +
      '</title><id>' +
      url +
      '</id><link href="' +
      url +
      '"/><published>' +
      date +
      '</published><updated>' +
      date +
      '</updated><summary>' +
      escape(p.description) +
      '</summary><content type="html" xml:base="' +
      url +
      '">' +
      escape(p.html) +
      '</content></entry>'
    );
  });
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom" xml:lang="zh-CN"><title>' +
      config.title +
      '</title><author><name>' +
      config.author +
      '</name></author><id>' +
      root +
      '/feed.xml</id><link href="' +
      root +
      '/"/><link href="' +
      root +
      '/feed.xml" rel="self"/><updated>' +
      new Date().toISOString() +
      '</updated>' +
      entries.join('') +
      '</feed>',
  );
};
