import { library, save, renderProgress, safePath, resumeURL } from './storage.js';
const $ = (s) => document.querySelector(s);
if ($('[data-calc]') || $('.plot')) import('./calculators.js');
if ('serviceWorker' in navigator && window.isSecureContext)
  navigator.serviceWorker.register('/sw.js').catch(() => {});
const more = $('.nav-more'),
  palette = $('#palette'),
  query = palette.querySelector('input');
const quick = $('#quick-results');
document.addEventListener('click', (e) => {
  if (!more.contains(e.target)) more.open = false;
  if (e.target.matches('[data-close]')) e.target.closest('dialog').close();
  if (e.target.matches('dialog') && e.target === palette) palette.close();
});
function commands() {
  palette.showModal();
  query.value = '';
  filter();
  query.focus();
}
$('.commands').onclick = commands;
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (!palette.open) commands();
    else palette.close();
  }
  if (e.key === 'Escape') more.open = false;
});
$('[data-action=search]').onclick = () => {
  palette.close();
  $('#search-input').focus();
};
let index;
let pagefind;
async function filter() {
  const term = query.value.trim().toLowerCase().replaceAll('粘', '黏');
  for (const item of $('.command-items').children) item.hidden = !item.textContent.includes(term);
  quick.replaceChildren();
  if (!term) return;
  try {
    let results = [];
    try {
      pagefind ||= await import('/pagefind/pagefind.js');
      const hits = await pagefind.search(term);
      results = await Promise.all(
        hits.results.slice(0, 12).map(async (hit) => {
          const data = await hit.data();
          return { title: data.meta.title, url: data.url };
        }),
      );
    } catch {}
    if (!results.length) {
      index ||= await (await fetch('/assets/search.json')).json();
      results = index
        .filter((p) => p.title.toLowerCase().includes(term) || p.content.toLowerCase().includes(term))
        .slice(0, 12);
    }
    if (!palette.open || term !== query.value.trim().toLowerCase().replaceAll('粘', '黏')) return;
    quick.replaceChildren();
    for (const post of results) {
      const a = document.createElement('a');
      a.href = post.url;
      a.textContent = post.title;
      quick.append(a);
    }
    if (!quick.childElementCount && !$('.command-items :not([hidden])'))
      quick.textContent = '没有匹配的命令或文章';
  } catch {
    quick.textContent = '暂时无法读取索引';
  }
}
query.oninput = filter;
palette.onkeydown = (e) => {
  const links = [...palette.querySelectorAll('.command-items > :not([hidden]),#quick-results a')];
  const i = links.indexOf(document.activeElement);
  if (e.key === 'Enter' && e.target === query && !e.isComposing) links[0]?.click();
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    (links[i + (e.key === 'ArrowDown' ? 1 : -1)] || query).focus();
  }
};
let before = scrollY;
const header = $('.site-header');
window.addEventListener(
  'scroll',
  () => {
    if (Math.abs(scrollY - before) < 10) return;
    header.classList.toggle(
      'tucked',
      scrollY > 180 &&
        scrollY > before &&
        !more.open &&
        !$('.is-open') &&
        !header.matches(':focus-within'),
    );
    before = scrollY;
  },
  { passive: true },
);
for (const a of document.querySelectorAll('[data-story]'))
  a.addEventListener('click', () => {
    if (document.startViewTransition) a.closest('article').style.viewTransitionName = 'story';
  });
function refresh() {
  renderProgress();
  const resume = $('#resume');
  if (resume) {
    document.querySelectorAll('.article-card').forEach((n) => (n.style.viewTransitionName = ''));
    const latest = Object.entries(library())
      .filter(([url, r]) => safePath(url) && r.seen && !r.done)
      .sort((a, b) => b[1].seen - a[1].seen)[0];
    resume.hidden = !latest;
    if (latest) {
      resume.href = resumeURL(...latest);
      resume.textContent = '续读 · ' + latest[1].title;
    }
  }
}
refresh();
window.addEventListener('pageshow', refresh);
window.addEventListener('storage', refresh);
const hero = $('.home-hero');
if (hero && matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)').matches) {
  hero.onpointermove = (e) => {
    const rect = hero.getBoundingClientRect();
    hero.style.setProperty('--mx', e.clientX - rect.left + 'px');
    hero.style.setProperty('--my', e.clientY - rect.top + 'px');
    hero.style.setProperty('--drift', ((e.clientX - rect.left) / rect.width - 0.5) * 12 + 'px');
  };
}
if ($('#desk')) {
  let tab = 'star';
  const draw = () => {
    const shelf = $('#shelf');
    shelf.replaceChildren();
    $('#clear-history').hidden = tab !== 'seen';
    const records = Object.entries(library())
      .filter(([url, item]) => safePath(url) && item[tab])
      .sort((a, b) => b[1][tab] - a[1][tab]);
    for (const [url, item] of records) {
      const row = document.createElement('div'),
        link = document.createElement('a'),
        remove = document.createElement('button');
      link.href = resumeURL(url, item);
      link.textContent = item.title + (item.done ? '　✓' : '');
      remove.textContent = '移除';
      remove.onclick = async () => {
        if (tab === 'offline' && 'caches' in window) await (await caches.open('hs-books')).delete(url);
        save(url, { [tab]: false, ...(tab === 'seen' ? { anchor: null, scroll: null } : {}) });
        draw();
      };
      row.append(link, remove);
      shelf.append(row);
    }
    if (!records.length) shelf.textContent = '暂时没有记录，打开文章即可开始。';
  };
  $('#clear-history').onclick = () => {
    if (confirm('清空本机阅读历史与阅读位置？收藏、已读和离线文章会保留。')) {
      for (const url of Object.keys(library())) save(url, { seen: 0, scroll: null, anchor: null });
      draw();
    }
  };
  for (const button of document.querySelectorAll('[data-tab]'))
    button.onclick = () => {
      tab = button.dataset.tab;
      document
        .querySelectorAll('[data-tab]')
        .forEach((el) => el.setAttribute('aria-pressed', String(el === button)));
      draw();
    };
  draw();
  window.addEventListener('pageshow', draw);
  window.addEventListener('storage', draw);
}
for (const day of document.querySelectorAll('[data-day]'))
  day.onclick = () => {
    const parent = day.closest('.calendar');
    parent
      .querySelector('.day-output')
      .replaceChildren(
        ...[...parent.querySelector('template').content.children]
          .filter((n) => n.dataset.date === day.dataset.day)
          .map((n) => n.cloneNode(true)),
      );
  };
if ($('#training')) {
  let goals = [];
  try {
    goals = JSON.parse(localStorage.getItem('hs-goals') || '[]');
  } catch {}
  function draw() {
    $('#goals').replaceChildren();
    goals.forEach(([name, goal], i) => {
      const row = document.createElement('div'),
        button = document.createElement('button');
      button.textContent = '移除';
      button.onclick = () => {
        goals.splice(i, 1);
        commit();
      };
      row.append(name + ' · ' + goal, button);
      $('#goals').append(row);
    });
  }
  function commit() {
    try {
      localStorage.setItem('hs-goals', JSON.stringify(goals));
      draw();
    } catch {
      alert('无法写入本机，请检查浏览器存储权限。');
    }
  }
  $('#training').onsubmit = (e) => {
    e.preventDefault();
    goals.push([...new FormData(e.target).values()]);
    commit();
    e.target.reset();
  };
  draw();
}
