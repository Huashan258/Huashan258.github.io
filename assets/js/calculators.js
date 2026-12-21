export function calculate(kind, values, recipe) {
  const [a, b, c, d] = values;
  const round = (n) => Number(n.toFixed(2));
  if (values.some((n) => !Number.isFinite(n))) return '请完整填写数值';
  if (kind === 'recipe' && recipe)
    return Object.entries(recipe.ratios)
      .map(([name, g]) => name + ' ' + round((a * g) / recipe.weight) + ' g')
      .join('　');
  switch (kind) {
    case 'recipe':
      return a > 0 ? round((c * b) / a) + ' g' : '原份数应大于零';
    case 'wood':
      return b > 0 && a >= b
        ? round(((a - b) * 100) / b) + '%'
        : '湿重须不小于绝干质量，且绝干质量大于零';
    case 'pressure':
      return round((a * Math.PI * b * b) / 4000) + ' kN';
    case 'blend':
      return b + c > 0
        ? '甲 ' + round((a * b) / (b + c)) + ' g　乙 ' + round((a * c) / (b + c)) + ' g'
        : '总份数应大于零';
    case 'error':
      return b ? round(((a - b) * 100) / b) + '%' : '参考值不能为零';
    case 'game':
      return d <= 100
        ? round((((a * b) / 100) * 1000) / (1000 + (10 * c + 200) * (1 - d / 100))) + ' 点伤害'
        : '减防不能超过 100%';
  }
}
if (typeof document !== 'undefined') {
  for (const box of document.querySelectorAll('[data-calc]')) {
    const update = () => {
      const fields = [...box.querySelectorAll('input')];
      box.querySelector('output').textContent = fields.every((x) => x.validity.valid)
        ? calculate(
            box.dataset.calc,
            fields.map((x) => x.valueAsNumber),
            JSON.parse(box.dataset.recipe || 'null'),
          )
        : '请填写有效数值';
    };
    box.addEventListener('input', update);
    update();
  }
  for (const plot of document.querySelectorAll('.plot')) {
    const input = plot.querySelector('input');
    const update = () => {
      plot.querySelector('output').textContent = 'a = ' + input.value;
      plot
        .querySelector('.curve')
        .setAttribute(
          'd',
          Array.from(
            { length: 381 },
            (_, x) =>
              (x ? 'L' : 'M') + (x + 10) + ' ' + (105 - (Number(input.value) * (x - 190) ** 2) / 360),
          ).join(' '),
        );
    };
    input.oninput = update;
    update();
  }
}
