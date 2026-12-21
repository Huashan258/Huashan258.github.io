// Keep the original painting available if a smaller WebP fails to load.
const art = document.querySelector('.painting img');
function useOriginal() {
  art.removeEventListener('error', useOriginal);
  art.parentElement.querySelector('source')?.remove();
  art.src = '/assets/images/background.jpg';
}
art.addEventListener('error', useOriginal);
if (art.complete && !art.naturalWidth) useOriginal();

class PostFeed extends HTMLElement {
  connectedCallback() {
    const list = this.querySelector('.article-list');
    const filters = this.querySelector('.filters');
    const more = this.querySelector('.more-posts');
    const cards = [...list.children, ...this.querySelector('template').content.children];
    const random = document.querySelector('#random-post');
    let selected = cards;
    let count = 0;

    function showMore() {
      const batch = selected.slice(count, count + 8);
      list.append(...batch);
      if (count && batch.length) batch[0].querySelector('a').focus({preventScroll: true});
      count += batch.length;
      more.hidden = count >= selected.length;
    }

    filters.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      const group = button.dataset.group;
      for (const option of filters.children) option.setAttribute('aria-pressed', String(option === button));
      selected = cards.filter(card => group === 'all' || card.dataset.group === group);
      count = 0;
      list.replaceChildren();
      showMore();
    });
    more.addEventListener('click', showMore);
    random.addEventListener('click', () => {
      const card = cards[Math.floor(Math.random() * cards.length)];
      location.assign(card.querySelector('a').getAttribute('href'));
    });
    random.hidden = !cards.length;
    filters.hidden = false;
    count = list.children.length;
    more.hidden = count >= selected.length;
  }
}
customElements.define('post-feed', PostFeed);
