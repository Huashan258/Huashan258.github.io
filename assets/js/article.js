const article = document.querySelector('.article-body');
const toc = document.querySelector('.article-toc');
const links = [...document.querySelectorAll('#article-toc-list a')];
const headings = links.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1))));
if (toc && matchMedia('(max-width: 580px)').matches) toc.open = false;
if (article && window.katex) {
  article.querySelectorAll('[data-math]').forEach(function (element) {
    window.katex.render(element.dataset.math, element, {
      displayMode: element.classList.contains('math-block'),
      throwOnError: false,
      strict: 'ignore',
      trust: false
    });
  });
}
if (article && typeof window.renderMathInElement === 'function') {
  window.renderMathInElement(article, {
    delimiters: [
      { left: '$$', right: '$$', display: true },
      { left: '$', right: '$', display: false },
      { left: '\\(', right: '\\)', display: false },
      { left: '\\[', right: '\\]', display: true }
    ],
    preProcess: tex => tex.replace(/(?<!\\)%/g, '\\%'),
    ignoredClasses: ['no-math', 'math-inline', 'math-block'],
    throwOnError: false
  });
}


const progress = document.querySelector('.reading-progress');

let current = -1;
let scheduled = false;
function updateReadingPosition() {
  scheduled = false;
  const length = document.documentElement.scrollHeight - innerHeight;
  const ratio = length > 0 ? Math.max(0, Math.min(1, scrollY / length)) : 1;
  progress.style.transform = 'scaleX(' + ratio + ')';
  const index = ratio === 1 ? links.length - 1 : headings.findLastIndex(heading => heading?.getBoundingClientRect().top <= 118);
  if (index === current) return;
  links[current]?.removeAttribute('aria-current');
  current = index;
  const link = links[index];
  if (!link) return;
  link.setAttribute('aria-current', 'location');
  if (toc.open && toc.scrollHeight > toc.clientHeight) {
    const relative = link.getBoundingClientRect().top - toc.getBoundingClientRect().top;
    if (relative < 0 || relative > toc.clientHeight - 32) toc.scrollTop += relative - 60;
  }
}
function scheduleReadingPosition() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(updateReadingPosition);
}
window.addEventListener('scroll', scheduleReadingPosition, {passive: true});
window.addEventListener('resize', scheduleReadingPosition);
new ResizeObserver(scheduleReadingPosition).observe(document.body);
scheduleReadingPosition();
