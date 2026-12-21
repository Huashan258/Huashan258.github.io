import { library, save, renderProgress } from './storage.js';
const $ = (selector) => document.querySelector(selector);
const { url, title, listed } = $('.post').dataset;
if (matchMedia('(max-width: 1150px)').matches && $('.chapters details'))
  $('.chapters details').open = false;
const box = $('#lightbox'),
  zoom = box.querySelector('img');
for (const image of document.querySelectorAll('.article-body img,.story-cover img')) {
  if (image.closest('a')) continue;
  image.tabIndex = 0;
  image.setAttribute('role', 'button');
  image.setAttribute('aria-label', '放大查看 ' + (image.alt || '封面'));
  image.onclick = () => {
    zoom.src = image.currentSrc || image.src;
    zoom.alt = image.alt;
    zoom.classList.remove('full');
    box.showModal();
  };
  image.onkeydown = (e) => {
    if (['Enter', ' '].includes(e.key)) {
      e.preventDefault();
      image.click();
    }
  };
}
$('#zoom-image').onclick = zoom.onclick = () => zoom.classList.toggle('full');
box.onclick = (e) => {
  if (e.target === box) box.close();
};
for (const code of document.querySelectorAll('.article-body pre code')) {
  const copy = document.createElement('button');
  copy.className = 'copy';
  copy.textContent = '复制代码';
  code.parentNode.before(copy);
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.innerText);
      copy.textContent = '已复制';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      copy.textContent = '已选中，请手动复制';
    }
    setTimeout(() => (copy.textContent = '复制代码'), 2000);
  };
}
const tooltip = document.createElement('aside');
tooltip.className = 'term-tip';
tooltip.hidden = true;
document.body.append(tooltip);
for (const term of document.querySelectorAll('.glossary dt')) {
  const word = term.textContent;
  const nodes = document.createTreeWalker($('.article-body'), NodeFilter.SHOW_TEXT);
  while (nodes.nextNode()) {
    const n = nodes.currentNode;
    if (
      !n.parentElement.closest('p,li,td') ||
      n.parentElement.closest('button,pre,a,code,.katex') ||
      !n.data.includes(word)
    )
      continue;
    const label = document.createElement('button');
    label.className = 'term';
    label.textContent = word;
    label.setAttribute('aria-label', word + ' · ' + term.nextElementSibling.textContent);
    const rest = n.splitText(n.data.indexOf(word));
    rest.splitText(word.length);
    rest.replaceWith(label);
    const hide = () => (tooltip.hidden = true);
    label.onmouseenter =
      label.onfocus =
      label.onclick =
        () => {
          tooltip.textContent = word + ' · ' + term.nextElementSibling.textContent;
          tooltip.hidden = false;
          const r = label.getBoundingClientRect();
          tooltip.style.left =
            Math.max(8, Math.min(r.left, innerWidth - tooltip.offsetWidth - 14)) + 'px';
          tooltip.style.top =
            (r.bottom + tooltip.offsetHeight + 14 > innerHeight
              ? r.top - tooltip.offsetHeight - 6
              : r.bottom + 6) + 'px';
        };
    label.onblur = label.onmouseleave = hide;
    break;
  }
}
window.addEventListener('scroll', () => (tooltip.hidden = true), { passive: true });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') tooltip.hidden = true;
});
if (listed === 'true') {
  const notice = $('#save-note');
  const record = () => library()[url] || {};
  function write(fields) {
    if (!save(url, { title, ...fields })) {
      notice.textContent = '浏览器未允许本机存储';
      return false;
    }
    return true;
  }
  const last = record();
  write({ seen: Date.now() });
  if (
    !location.hash &&
    last.scroll > 0 &&
    !last.done &&
    performance.getEntriesByType('navigation')[0]?.type === 'navigate'
  ) {
    const resume = document.createElement('button');
    resume.textContent = '上次位置 ↓';
    resume.onclick = () => scrollTo({ top: last.scroll });
    notice.before(resume);
  }
  function checkpoint() {
    const link = $('#article-toc-list a[aria-current]');
    write({
      scroll: Math.round(scrollY),
      anchor: scrollY > 120 && link ? decodeURIComponent(link.hash.slice(1)) : null,
    });
  }
  window.addEventListener('pagehide', checkpoint);
  let timer;
  window.addEventListener(
    'scroll',
    () => {
      clearTimeout(timer);
      timer = setTimeout(checkpoint, 450);
    },
    { passive: true },
  );
  function refresh() {
    const item = record();
    for (const [key, on, off] of [
      ['star', '★ 已收藏', '☆ 收藏'],
      ['done', '✓ 已读', '标为已读'],
      ['offline', '移除离线', '离线保存'],
    ]) {
      const b = $('#' + key);
      b.textContent = item[key] ? on : off;
      b.setAttribute('aria-pressed', String(!!item[key]));
    }
    renderProgress();
  }
  refresh();
  window.addEventListener('storage', refresh);
  for (const key of ['star', 'done'])
    $('#' + key).onclick = () => {
      write({ [key]: record()[key] ? 0 : Date.now() });
      refresh();
    };
  const offline = $('#offline');
  offline.onclick = async () => {
    offline.disabled = true;
    try {
      if (!('serviceWorker' in navigator) || !('caches' in window)) throw Error();
      const books = await caches.open('hs-books');
      if (record().offline) {
        await books.delete(url);
        write({ offline: 0 });
        notice.textContent = '已移除离线版本';
      } else {
        notice.textContent = '正在保存正文与配图…';
        await navigator.serviceWorker.register('/sw.js');
        await navigator.serviceWorker.ready;
        const files = new Set([
          url,
          '/desk/',
          '/assets/js/storage.js',
          '/assets/js/calculators.js',
          '/assets/js/search-engine.js',
          '/assets/search.json',
        ]);
        for (const n of document.querySelectorAll(
          'link[rel=stylesheet],script[src],img[src],picture source',
        )) {
          const path = n.getAttribute('srcset') || n.getAttribute('href') || n.getAttribute('src');
          if (path?.startsWith('/') && !path.startsWith('//')) files.add(path);
        }
        if (window.katex) {
          const css = await (await fetch('/assets/vendor/katex/katex.min.css')).text();
          for (const match of css.matchAll(/fonts\/[\w.-]+\.woff2/g))
            files.add('/assets/vendor/katex/' + match[0]);
        }
        await books.addAll([...files]);
        if (write({ offline: Date.now() })) notice.textContent = '已保存，可在阅读室离线打开';
      }
    } catch {
      notice.textContent = '保存失败，请检查 HTTPS、网络和浏览器存储空间。';
    } finally {
      offline.disabled = false;
      refresh();
    }
  };
  $('#pdf').onclick = () => window.print();
  for (const input of document.querySelectorAll('[data-setting]')) {
    const key = input.dataset.setting;
    const apply = () => {
      const suffix = key === 'line-height' ? '' : 'px';
      document.documentElement.style.setProperty('--' + key, input.value + suffix);
      input.nextElementSibling.textContent = input.value + suffix;
      try {
        localStorage.setItem('hs-' + key, input.value);
      } catch {}
    };
    try {
      input.value = localStorage.getItem('hs-' + key) || input.defaultValue;
    } catch {}
    input.oninput = apply;
    apply();
    $('#reset-type').addEventListener('click', () => {
      input.value = input.defaultValue;
      apply();
    });
  }
}
