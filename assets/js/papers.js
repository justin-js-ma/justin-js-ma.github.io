// Filters for the list of papers. Without this script, every paper is shown.
const buttons = [...document.querySelectorAll('[data-f]')], count = document.getElementById('count');
const groups = [...document.querySelectorAll('.yr-g')], closer = document.getElementById('closer');
function show(f) {
  let n = 0;
  for (const g of groups) {
    let any = false;
    for (const li of g.querySelectorAll('li')) {
      const on = f === 'all' || li.dataset.t.split(' ').includes(f);
      li.hidden = !on; any ||= on; n += on;
    }
    g.hidden = !any;
  }
  closer.hidden = f !== 'all';
  buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
  count.textContent = `${n} shown`;
}
buttons.forEach(b => b.addEventListener('click', () => show(b.dataset.f)));
show('all');
