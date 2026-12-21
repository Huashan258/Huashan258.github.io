(function () {
  'use strict';
  var theme = document.querySelector('.theme-toggle');
  if (theme) {
    theme.hidden = false;
    theme.addEventListener('click', function () {
      var root = document.documentElement;
      var dark = root.dataset.theme ? root.dataset.theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.dataset.theme = dark ? 'light' : 'dark';
      try { localStorage.setItem('huashan-theme', root.dataset.theme); } catch {}
    });
  }
  document.querySelectorAll('img[data-fallback-image]').forEach(function (image) {
    function useDefault() {
      var source = image.parentElement && image.parentElement.querySelector('source');
      if (source) { source.remove(); return; }
      var cover = image.closest('[data-optional-cover]');
      (cover || image).hidden = true;
    }
    image.addEventListener('error', useDefault);
    if (image.complete && image.naturalWidth === 0) useDefault();
  });
  var menu = document.querySelector('.menu-toggle');
  var sidebar = document.getElementById('site-navigation');
  function closeMenu() {
    if (!menu || !sidebar) return;
    sidebar.classList.remove('is-open');
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', '展开导航');
  }
  if (menu && sidebar) {
    menu.addEventListener('click', function () {
      var open = !sidebar.classList.contains('is-open');
      sidebar.classList.toggle('is-open', open);
      menu.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-label', open ? '收起导航' : '展开导航');
    });
    sidebar.addEventListener('click', function (event) { if (event.target.closest('a')) closeMenu(); });
    document.addEventListener('click', function (event) {
      if (!sidebar.contains(event.target) && !menu.contains(event.target)) closeMenu();
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 860) closeMenu(); });
  }
  var input = document.getElementById('search-input');
  var panel = document.getElementById('search-results');
  var status = document.getElementById('search-status');
  var list = document.getElementById('search-list');
  var searchRoot = document.querySelector('.site-search');
  var prepared = null;
  var pending = null;
  var timer = null;
  var sequence = 0;
  var composing = false;
  function closeSearch() {
    sequence += 1;
    window.clearTimeout(timer);
    panel.hidden = true;
  }
  function highlighted(className, text, query) {
    var container = document.createElement('span');
    container.className = className;
    window.HuashanSearch.highlightParts(text, query).forEach(function (part) {
      if (!part.match) { container.append(part.text); return; }
      var mark = document.createElement('mark');
      mark.textContent = part.text;
      container.append(mark);
    });
    return container;
  }
  function loadIndex() {
    if (prepared) return Promise.resolve(prepared);
    if (pending) return pending;
    pending = Promise.all([import('./search-engine.js'), fetch(searchRoot.dataset.indexUrl, { credentials: 'same-origin' })]).then(function (resources) {
      var response = resources[1];
      if (!response.ok) throw new Error('Search index unavailable');
      return response.json();
    }).then(function (documents) {
      if (!Array.isArray(documents)) throw new Error('Invalid search index');
      prepared = window.HuashanSearch.prepare(documents);
      return prepared;
    }).catch(function (error) { pending = null; throw error; });
    return pending;
  }
  function render(query, current) {
    if (!query.trim()) { closeSearch(); list.replaceChildren(); return; }
    panel.hidden = false;
    panel.scrollTop = 0;
    status.textContent = '正在搜索…';
    list.replaceChildren();
    loadIndex().then(function (documents) {
      if (current !== sequence || !input.value.trim()) return;
      var results = window.HuashanSearch.search(documents, query);
      status.textContent = results.length ? '找到 ' + results.length + ' 篇文章' : '没有找到相关文章，试试更短的关键词。';
      var fragment = document.createDocumentFragment();
      results.forEach(function (result) {
        var item = document.createElement('li');
        var link = document.createElement('a');
        link.href = result.document.url;
        var meta = (result.document.categories || []).join(' · ') + ' · ' + result.document.date;
        link.append(highlighted('search-result-title', result.document.title, query),
          highlighted('search-result-meta', meta, query),
          highlighted('search-result-snippet', result.snippet, query));
        item.append(link);
        fragment.append(item);
      });
      list.append(fragment);
    }).catch(function () {
      if (current !== sequence) return;
      status.textContent = '搜索暂时不可用，请稍后重试，或从「全部文章」浏览。';
    });
  }
  function schedule() {
    sequence += 1;
    window.clearTimeout(timer);
    list.replaceChildren();
    if (composing) return;
    var current = sequence;
    var query = input.value;
    timer = window.setTimeout(function () { render(query, current); }, 100);
  }
  if (input && panel && searchRoot) {
    input.addEventListener('input', schedule);
    input.addEventListener('compositionstart', function () { composing = true; sequence += 1; window.clearTimeout(timer); });
    input.addEventListener('compositionend', function () { composing = false; schedule(); });
    input.addEventListener('focus', function () {
      closeMenu();
      loadIndex().catch(function () {});
      if (input.value.trim() && panel.hidden) schedule();
    });
    input.addEventListener('keydown', function (event) {
      if (composing || event.isComposing) return;
      if (event.key === 'Escape') {
        input.value = '';
        closeSearch();
      }
      if (event.key === 'ArrowDown' && !panel.hidden && list.querySelector('a')) {
        event.preventDefault();
        list.querySelector('a').focus();
      }
      if (event.key === 'Enter' && !panel.hidden && list.querySelector('a')) {
        event.preventDefault();
        list.querySelector('a').click();
      }
    });
    list.addEventListener('keydown', function (event) {
      var links = Array.from(list.querySelectorAll('a'));
      var index = links.indexOf(document.activeElement);
      if (event.key === 'ArrowDown' && index >= 0) { event.preventDefault(); links[Math.min(index + 1, links.length - 1)].focus(); }
      if (event.key === 'ArrowUp' && index >= 0) { event.preventDefault(); if (index === 0) input.focus(); else links[index - 1].focus(); }
      if (event.key === 'Escape') { input.value = ''; closeSearch(); input.focus(); }
    });
    document.addEventListener('click', function (event) {
      if (!searchRoot.contains(event.target)) closeSearch();
    });
    document.addEventListener('focusin', function (event) {
      if (!searchRoot.contains(event.target)) closeSearch();
    });
    document.addEventListener('keydown', function (event) {
      var target = event.target;
      var editable = target.closest('input, textarea, select, [contenteditable="true"]');
      if (event.key === '/' && !editable) { event.preventDefault(); input.focus(); }
      if (event.key === 'Escape') closeMenu();
    });
  }
  document.querySelectorAll('.article-body table, .page-body table').forEach(function (table) {
    if (table.parentElement.classList.contains('table-scroll')) return;
    var wrapper = document.createElement('div');
    wrapper.className = 'table-scroll';
    wrapper.tabIndex = 0;
    wrapper.setAttribute('role', 'region');
    wrapper.setAttribute('aria-label', '可横向滚动的数据表格');
    table.before(wrapper);
    wrapper.append(table);
  });
}());
