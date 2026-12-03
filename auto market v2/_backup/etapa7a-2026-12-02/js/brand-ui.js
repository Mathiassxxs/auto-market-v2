(function () {
  const AM = (window.AM = window.AM || {});

  function apply() {
    if (AM.LOGO_SRC) {
      ['intro-logo', 'receipt-logo'].forEach(function (id) {
        const img = document.getElementById(id);
        if (img) img.src = AM.LOGO_SRC;
      });
    }
    if (AM.MARK_SRC) {
      const mark = document.getElementById('hud-mark');
      if (mark) mark.src = AM.MARK_SRC;
      let link = document.querySelector('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = AM.MARK_SRC;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();
})();
