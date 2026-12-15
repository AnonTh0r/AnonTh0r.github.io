/* Theme preference with localStorage ('maple-theme'), OS fallback, and cross-tab sync. */
(() => {
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let saved = null;
  try {
    saved = localStorage.getItem('maple-theme');
  } catch (_) {}
  let preference = saved === 'light' || saved === 'dark' ? saved : null;

  function apply(theme) {
    document.documentElement.dataset.theme = theme;
    const schemeMeta = document.querySelector('meta[name="color-scheme"]');
    if (schemeMeta) {
      schemeMeta.content = preference ? theme : 'light dark';
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.content = theme === 'dark' ? '#161817' : '#f7f5ee';
    }
    const button = document.querySelector('.theme-toggle');
    if (button) {
      const label = theme === 'dark' ? '切换到浅色模式' : '切换到深色模式';
      button.setAttribute('aria-label', label);
      button.title = label;
      button.setAttribute('aria-pressed', String(theme === 'dark'));
    }
  }

  apply(preference || (system.matches ? 'dark' : 'light'));

  system.addEventListener('change', (event) => {
    if (!preference) apply(event.matches ? 'dark' : 'light');
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== 'maple-theme' && event.key !== null) return;
    preference = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : null;
    apply(preference || (system.matches ? 'dark' : 'light'));
  });

  document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('.theme-toggle');
    if (!button) return;
    button.hidden = false;
    apply(document.documentElement.dataset.theme);
    button.addEventListener('click', () => {
      const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      const sysTheme = system.matches ? 'dark' : 'light';
      if (next === sysTheme) {
        preference = null;
        try {
          localStorage.removeItem('maple-theme');
        } catch (_) {}
      } else {
        preference = next;
        try {
          localStorage.setItem('maple-theme', preference);
        } catch (_) {}
      }
      apply(next);
    });
  });
})();
