import { config, pages, categories, visible } from '../lib/content';
export const GET = () => {
  const urls = [
    ...Object.keys(pages).filter((u) => !['/404.html', '/desk/'].includes(u)),
    ...categories.map((c) => c.url),
    ...visible.filter((p) => p.data.sitemap !== false).map((p) => p.url),
  ];
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      urls
        .map((u) => '<url><loc>' + new URL(u, config.url).href.replaceAll('&', '&amp;') + '</loc></url>')
        .join('') +
      '</urlset>',
  );
};
