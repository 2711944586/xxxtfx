(() => {
  const base = document.currentScript.dataset.base;
  const launcher = document.createElement('div');
  launcher.className = 'demo-launcher';
  launcher.innerHTML = `
    <button class="demo-launcher-toggle" type="button" aria-label="静态演示" aria-expanded="false" aria-controls="demo-launcher-panel">
      <img src="${base}/aperture.svg" alt="" width="28" height="28">
      <span>静态演示</span>
      <svg class="demo-launcher-chevron" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
        <path d="m4 10 4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </button>
    <nav class="demo-launcher-panel" id="demo-launcher-panel" aria-label="静态演示导航" hidden>
      <a href="${base}/catalog/"><strong>顾客端</strong><small>浏览器材与租赁方案</small><span aria-hidden="true">→</span></a>
      <a href="${base}/admin/"><strong>管理端</strong><small>查看员工工作台</small><span aria-hidden="true">→</span></a>
      <a href="${base}/demo/help.html"><strong>演示账号</strong><small>查看账号与登录方式</small><span aria-hidden="true">→</span></a>
    </nav>`;

  const toggle = launcher.querySelector('button');
  const panel = launcher.querySelector('nav');

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
  }

  toggle.addEventListener('click', () => {
    if (panel.hidden) toggle.focus({ preventScroll: true });
    setOpen(panel.hidden);
  });
  document.addEventListener('click', event => {
    if (!panel.hidden && !launcher.contains(event.target)) setOpen(false);
  });
  launcher.addEventListener('focusout', event => {
    if (event.relatedTarget && !launcher.contains(event.relatedTarget)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || panel.hidden) return;
    setOpen(false);
    if (launcher.contains(document.activeElement) || document.activeElement === document.body) {
      toggle.focus({ preventScroll: true });
    }
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) setOpen(false);
  });
  document.body.append(launcher);
})();
