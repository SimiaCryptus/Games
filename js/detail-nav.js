/* ============================================================
   js/detail-nav.js — top-bar Settings & About popout controller
   for standalone game detail, video, and directory pages.
   ============================================================ */

(() => {
  'use strict';

  function boot() {
    const pairs = [
      ['settingsToggle', 'settingsMenu'],
      ['aboutToggle', 'aboutMenu'],
    ]
      .map(([btnId, menuId]) => [document.getElementById(btnId), document.getElementById(menuId)])
      .filter(([btn, menu]) => btn && menu);

    if (!pairs.length) return;

    const closeAll = (refocusBtn) => {
      for (const [btn, menu] of pairs) {
        menu.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
      }
      if (refocusBtn && typeof refocusBtn.focus === 'function') refocusBtn.focus();
    };

    for (const [btn, menu] of pairs) {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const willOpen = menu.hidden;
        closeAll(null);
        if (willOpen) {
          menu.hidden = false;
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    }

    document.addEventListener('click', (ev) => {
      const target = ev.target;
      if (!(target instanceof Node)) return;
      for (const [btn, menu] of pairs) {
        if (!menu.hidden && !menu.contains(target) && !btn.contains(target)) {
          menu.hidden = true;
          btn.setAttribute('aria-expanded', 'false');
        }
      }
    });

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        const openPair = pairs.find(([, menu]) => !menu.hidden);
        if (openPair) closeAll(openPair[0]);
        return;
      }
      if (ev.key === 't' && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
        const tag = document.activeElement ? document.activeElement.tagName : '';
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
        const settingsBtn = document.getElementById('settingsToggle');
        if (settingsBtn) {
          ev.preventDefault();
          settingsBtn.click();
        }
      }
    });

    const shareBtn = document.getElementById('shareSite');
    if (shareBtn) {
      shareBtn.addEventListener('click', async () => {
        const sub = shareBtn.querySelector('.popout-row-sub');
        const origSub = sub ? sub.textContent : '';
        const payload = { title: document.title, url: window.location.href };
        try {
          if (navigator.share) {
            await navigator.share(payload);
            closeAll(null);
            return;
          }
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(payload.url);
            if (sub) {
              sub.textContent = 'Link copied!';
              setTimeout(() => {
                sub.textContent = origSub;
              }, 2000);
            }
          }
        } catch (_) {
          /* user cancelled or clipboard unavailable */
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
