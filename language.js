/* Independent PL/EN links work even without JavaScript. */
(() => {
  const script = document.currentScript;
  const root = Boolean(script && script.hasAttribute('data-default-home'));
  let preferred;
  try { preferred = localStorage.getItem('fisf-language'); } catch {}
  if (root && preferred === 'pl') {
    location.replace(new URL('./pl/' + location.hash, location.href));
    return;
  }
  if (!root) {
    try { localStorage.setItem('fisf-language', document.documentElement.lang); } catch {}
  }
  for (const link of document.querySelectorAll('[data-lang]')) {
    link.addEventListener('click', () => {
      try { localStorage.setItem('fisf-language', link.dataset.lang); } catch {}
      const destination = new URL(link.getAttribute('href'), location.href);
      try {
        if (location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)))) {
          destination.hash = location.hash;
        }
      } catch {}
      link.href = destination.href;
    });
  }
})();
