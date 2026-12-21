const svg = document.querySelector('#graph svg'),
  map = svg.querySelector('.map');
const nodes = [...map.querySelectorAll('a')],
  lines = [...map.querySelectorAll('line')];
const select = document.querySelector('#graph select'),
  panel = document.querySelector('#neighbors');
const { width, height } = svg.viewBox.baseVal;
const point = (e, el) => new DOMPoint(e.clientX, e.clientY).matrixTransform(el.getScreenCTM().inverse());
const position = (n) => n.transform.baseVal.getItem(0).matrix;
const origin = nodes.map((n) => [position(n).e, position(n).f]);
let x = 0,
  y = 0,
  k = 1,
  drag,
  blockClick = false;
function update() {
  map.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + k + ')');
}
function move(node, X, Y) {
  node.setAttribute('transform', 'translate(' + X + ' ' + Y + ')');
  for (const line of lines) {
    for (const [end, i] of [
      ['a', 1],
      ['b', 2],
    ])
      if (line.dataset[end] === node.dataset.node) {
        line.setAttribute('x' + i, X);
        line.setAttribute('y' + i, Y);
      }
  }
}
function focusNode(index) {
  const links = new Set([index]);
  for (const l of lines) {
    const hit = [l.dataset.a, l.dataset.b].includes(index);
    l.classList.toggle('lit', hit);
    if (hit) {
      links.add(l.dataset.a);
      links.add(l.dataset.b);
    }
  }
  panel.replaceChildren();
  for (const i of links) {
    const link = document.createElement('a');
    link.href = nodes[i].getAttribute('href');
    link.textContent = nodes[i].querySelector('title').textContent + ' ↗';
    panel.append(link);
  }
  nodes.forEach((n) => n.classList.toggle('active', n.dataset.node === index));
}
select.onchange = () => {
  const m = position(nodes[select.value]);
  k = 2.3;
  x = width / 2 - m.e * k;
  y = height / 2 - m.f * k;
  update();
  focusNode(select.value);
};
nodes.forEach((n) => {
  const highlight = () => {
    if (!drag) {
      select.value = n.dataset.node;
      focusNode(select.value);
    }
  };
  n.addEventListener('pointerenter', highlight);
  n.addEventListener('focus', highlight);
});
function zoom(factor, a = width / 2, b = height / 2) {
  const next = Math.min(6, Math.max(0.55, k * factor));
  x = a - ((a - x) * next) / k;
  y = b - ((b - y) * next) / k;
  k = next;
  update();
}
document.querySelectorAll('[data-zoom]').forEach(
  (btn) =>
    (btn.onclick = () => {
      if (+btn.dataset.zoom) return zoom(+btn.dataset.zoom);
      x = y = 0;
      k = 1;
      nodes.forEach((n, i) => move(n, ...origin[i]));
      update();
    }),
);
svg.onwheel = (e) => {
  if (!e.ctrlKey) return;
  e.preventDefault();
  const p = point(e, svg);
  zoom(e.deltaY < 0 ? 1.14 : 0.88, p.x, p.y);
};
svg.onpointerdown = (e) => {
  if (drag) return;
  const n = e.target.closest('a');
  blockClick = false;
  const start = point(e, svg);
  drag = { n, start, x, y, id: e.pointerId, nx: n ? position(n).e : 0, ny: n ? position(n).f : 0 };
  (n || svg).setPointerCapture(e.pointerId);
};
svg.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const p = point(e, svg),
    dx = p.x - drag.start.x,
    dy = p.y - drag.start.y;
  if (!blockClick && Math.hypot(dx, dy) < 5) return;
  blockClick = true;
  if (drag.n) move(drag.n, drag.nx + dx / k, drag.ny + dy / k);
  else {
    x = drag.x + dx;
    y = drag.y + dy;
    update();
  }
};
svg.onpointerup = svg.onpointercancel = () => {
  drag = null;
};
svg.onclick = (e) => {
  if (blockClick) {
    e.preventDefault();
    blockClick = false;
  }
};
focusNode(select.value);
