const key = 'hs-library-v1';
export function library() {
  try {
    return JSON.parse(localStorage.getItem(key) || '{}') || {};
  } catch {
    return {};
  }
}
export function save(url, fields) {
  try {
    const records = library();
    records[url] = { ...records[url], ...fields };
    localStorage.setItem(key, JSON.stringify(records));
    return true;
  } catch {
    return false;
  }
}
export const safePath = (url) =>
  typeof url === 'string' && url.startsWith('/') && !url.startsWith('//') && !url.includes('\\');
export const resumeURL = (url, record) =>
  url + (record?.anchor && !record.done ? '#' + encodeURIComponent(record.anchor) : '');
export function renderProgress() {
  const records = library();
  for (const course of document.querySelectorAll('.course')) {
    const chapters = [...course.querySelectorAll('[data-chapter]')];
    if (!chapters.length) continue;
    let done = 0,
      last = 0,
      link;
    for (const a of chapters) {
      const item = records[a.dataset.chapter];
      a.classList.toggle('completed', !!item?.done);
      if (item?.done) done++;
      else if (!link || item?.seen > last) {
        link = a;
        last = item?.seen || 0;
      }
    }
    course.querySelector('progress').value = done;
    course.querySelector('.progress-box span').textContent =
      '已读 ' +
      done +
      ' / ' +
      chapters.length +
      ' 篇 · ' +
      Math.round((100 * done) / chapters.length) +
      '%';
    const button = course.querySelector('.continue');
    if (button) {
      const url = (link || chapters[0]).dataset.chapter;
      button.href = resumeURL(url, records[url]);
      button.textContent =
        (done === chapters.length ? '重读首篇' : last || done ? '继续阅读' : '开始阅读') + ' →';
    }
    const current = course.querySelector('[aria-current=page]');
    if (current && course.classList.contains('chapters'))
      course.scrollTop = Math.max(0, current.offsetTop - course.clientHeight / 2);
  }
}
