(() => {
  'use strict';

  const main = document.querySelector('.xh-nav');
  const lists = [main, ...document.querySelectorAll('.xh-pills')];
  const tabs = list => Array.from(list.querySelectorAll('[role="tab"]'));
  const panel = tab => document.getElementById(tab.getAttribute('aria-controls'));
  const routes = new Map();
  const aliases = new Map();
  const hashes = new Map();

  // A group's short URL opens its first view. The second view has its own URL.
  for (const top of tabs(main)) {
    const group = panel(top).querySelector('.xh-pills');
    const children = group ? tabs(group) : [null];
    for (const child of children) {
      const hash = '#' + top.dataset.xhRoute + (child?.dataset.xhRoute || '');
      routes.set(hash, { top, child });
      hashes.set(child || top, hash);
      if (!hashes.has(top)) hashes.set(top, hash);
      aliases.set('#' + panel(child || top).id, hash);
    }
  }

  function select(tab) {
    const list = tab.parentElement;
    for (const button of tabs(list)) {
      const active = button === tab;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      if (list === main) button.classList.toggle('active', active);
      panel(button).classList.toggle('active', active);
    }
    // Keep the selected tab visible in the horizontally scrollable mobile bar.
    if (list === main && list.scrollWidth > list.clientWidth) {
      const rect = tab.getBoundingClientRect();
      const bounds = list.getBoundingClientRect();
      if (rect.left < bounds.left || rect.right > bounds.right) {
        list.scrollLeft += rect.left - bounds.left - (bounds.width - rect.width) / 2;
      }
    }
  }

  function openRoute() {
    const requested = location.hash;
    const hash = routes.has(requested) ? requested : aliases.get(requested) || '#tim-noi-mua';
    // Preserve unrelated anchors, e.g. links to sections within the document.
    if (!requested || aliases.has(requested)) history.replaceState(history.state, '', hash);
    const { top, child } = routes.get(hash);
    select(top);
    if (child) select(child);
  }

  function navigate(tab) {
    const list = tab.parentElement;
    const hash = hashes.get(tab);
    if (hash !== location.hash) history.pushState(null, '', hash);
    openRoute();
    if (list === main && window.scrollY > 0) window.scrollTo(0, 0);
  }

  for (const list of lists) {
    const buttons = tabs(list);
    buttons.forEach((button, index) => {
      button.addEventListener('click', () => navigate(button));
      button.addEventListener('keydown', event => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const count = buttons.length;
        const targets = {
          ArrowLeft: (index + count - 1) % count,
          ArrowRight: (index + 1) % count,
          Home: 0,
          End: count - 1,
        };
        const next = buttons[targets[event.key]];
        if (!next) return;
        event.preventDefault();
        navigate(next);
        next.focus({ preventScroll: true });
      });
    });
  }

  window.addEventListener('hashchange', openRoute);
  openRoute();
})();
