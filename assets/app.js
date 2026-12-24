/* DocPrune 论文精读站 · 共享交互、导航、总图定位弹窗、原图灯箱与本机进度 */
(function () {
  'use strict';

  const STORAGE_KEY = 'docprune-study-progress-v1';
  const SIDEBAR_KEY = 'docprune-study-sidebar-v1';
  const RETURN_KEY = 'docprune-study-return-pos';

  function loadProgress() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function saveProgress(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {
      /* Storage disabled or private mode: fail silently without breaking reading */
    }
  }

  function syncProgressUI() {
    const data = loadProgress();
    const total = 6;
    let done = 0;
    for (let i = 1; i <= total; i++) {
      if (data['ch' + i]) done++;
    }
    const pct = Math.round((done / total) * 100);

    document.querySelectorAll('[data-progress-count]').forEach(el => {
      el.textContent = done + ' / ' + total + ' 章已掌握';
    });
    document.querySelectorAll('[data-progress-pct]').forEach(el => {
      el.textContent = pct + '%';
    });
    document.querySelectorAll('[data-progress-bar]').forEach(el => {
      el.style.width = pct + '%';
    });
    document.querySelectorAll('.toc-list a[data-ch]').forEach(a => {
      const ch = a.getAttribute('data-ch');
      a.classList.toggle('is-done', Boolean(data[ch]));
    });
    document.querySelectorAll('.roadmap-card[data-ch]').forEach(card => {
      const ch = card.getAttribute('data-ch');
      const badge = card.querySelector('[data-ch-status]');
      if (badge) {
        badge.textContent = data[ch] ? '已标记掌握' : '开始学习';
        card.classList.toggle('is-done', Boolean(data[ch]));
      }
    });
    document.querySelectorAll('[data-mark-chapter]').forEach(btn => {
      const ch = btn.getAttribute('data-mark-chapter');
      const isDone = Boolean(data[ch]);
      btn.setAttribute('aria-pressed', String(isDone));
      btn.textContent = isDone ? '已掌握本章（点击取消）' : '标记本章已掌握';
    });
  }

  function initProgressButtons() {
    document.querySelectorAll('[data-mark-chapter]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ch = btn.getAttribute('data-mark-chapter');
        const data = loadProgress();
        data[ch] = !data[ch];
        saveProgress(data);
        syncProgressUI();
      });
    });

    const resetBtn = document.getElementById('reset-all-progress');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        saveProgress({});
        syncProgressUI();
      });
    }
    syncProgressUI();
  }

  /* Collapsible sidebar (desktop collapse + mobile drawer) */
  function initSidebar() {
    const shell = document.getElementById('page-shell');
    const sidebar = document.getElementById('sidebar');
    const mainWrap = document.getElementById('main-content');
    const toggleBtn = document.getElementById('sidebar-toggle');
    const closeBtn = document.getElementById('sidebar-close');
    const backdrop = document.getElementById('drawer-backdrop');
    if (!shell || !toggleBtn) return;

    const mobileQuery = window.matchMedia('(max-width: 960px)');
    const isMobile = () => mobileQuery.matches;

    function syncResponsiveRole() {
      if (!sidebar) return;
      if (isMobile()) {
        sidebar.setAttribute('role', 'dialog');
        const isOpen = shell.classList.contains('drawer-open');
        toggleBtn.setAttribute('aria-expanded', String(isOpen));
      } else {
        sidebar.removeAttribute('role');
        sidebar.removeAttribute('aria-modal');
        if (mainWrap) mainWrap.inert = false;
        shell.classList.remove('drawer-open');
        if (backdrop) backdrop.hidden = true;
        const collapsed = shell.classList.contains('sidebar-collapsed');
        toggleBtn.setAttribute('aria-expanded', String(!collapsed));
      }
    }

    if (!isMobile()) {
      try {
        if (localStorage.getItem(SIDEBAR_KEY) === 'collapsed') {
          shell.classList.add('sidebar-collapsed');
        }
      } catch (_) {}
    }
    syncResponsiveRole();

    function setDesktopCollapsed(collapsed) {
      shell.classList.toggle('sidebar-collapsed', collapsed);
      toggleBtn.setAttribute('aria-expanded', String(!collapsed));
      try {
        localStorage.setItem(SIDEBAR_KEY, collapsed ? 'collapsed' : 'open');
      } catch (_) {}
      if (collapsed) toggleBtn.focus();
    }

    function setMobileOpen(open, restoreFocus) {
      shell.classList.toggle('drawer-open', open);
      toggleBtn.setAttribute('aria-expanded', String(open));
      if (backdrop) backdrop.hidden = !open;
      if (sidebar) {
        if (open) sidebar.setAttribute('aria-modal', 'true');
        else sidebar.removeAttribute('aria-modal');
      }
      if (mainWrap) mainWrap.inert = open;
      if (open && closeBtn) closeBtn.focus({ preventScroll: true });
      else if (!open && restoreFocus) toggleBtn.focus();
    }

    toggleBtn.addEventListener('click', () => {
      if (isMobile()) {
        const opening = !shell.classList.contains('drawer-open');
        setMobileOpen(opening, !opening);
      } else {
        setDesktopCollapsed(!shell.classList.contains('sidebar-collapsed'));
      }
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        if (isMobile()) setMobileOpen(false, true);
        else setDesktopCollapsed(true);
      });
    }
    if (backdrop) backdrop.addEventListener('click', () => setMobileOpen(false, true));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && shell.classList.contains('drawer-open')) setMobileOpen(false, true);
    });
    if (typeof mobileQuery.addEventListener === 'function') {
      mobileQuery.addEventListener('change', syncResponsiveRole);
    }
    shell.querySelectorAll('.sidebar a').forEach(a => {
      a.addEventListener('click', () => {
        if (isMobile()) setMobileOpen(false, false);
      });
    });
  }

  /* Light-dismiss fallback for browsers without native closedby="any" (Safari) */
  function attachDialogBackdropDismiss(dialog) {
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    });
  }

  /* Native <dialog> Lightbox for original paper figures & teaching SVGs */
  function initLightbox() {
    const dialog = document.getElementById('figure-lightbox');
    if (!dialog) return;
    attachDialogBackdropDismiss(dialog);

    const imgEl = document.getElementById('lightbox-img');
    const capEl = document.getElementById('lightbox-caption');
    const zoomBtn = document.getElementById('lightbox-zoom-toggle');
    const closeBtn = document.getElementById('lightbox-close');

    function openFigure(src, alt, caption) {
      imgEl.src = src;
      imgEl.alt = alt || '';
      capEl.textContent = caption || alt || '图表放大预览';
      dialog.classList.remove('is-expanded');
      if (zoomBtn) zoomBtn.textContent = '100% 原尺寸';
      dialog.showModal();
    }

    document.querySelectorAll('[data-zoom-src], figure img[data-zoom]').forEach(el => {
      el.addEventListener('click', () => {
        const src = el.getAttribute('data-zoom-src') || el.getAttribute('src');
        const alt = el.getAttribute('data-zoom-alt') || el.getAttribute('alt') || '';
        const fig = el.closest('figure');
        const cap = el.getAttribute('data-zoom-caption') || (fig && fig.querySelector('figcaption') ? fig.querySelector('figcaption').textContent.trim() : alt);
        if (src) openFigure(src, alt, cap);
      });
    });

    if (zoomBtn) {
      zoomBtn.addEventListener('click', () => {
        const expanded = dialog.classList.toggle('is-expanded');
        zoomBtn.textContent = expanded ? '适配窗口' : '100% 原尺寸';
      });
    }
    if (closeBtn) closeBtn.addEventListener('click', () => dialog.close());
  }

  /* Fig. 7 Overview Navigation Modal: jump to any stage or return to reading */
  function initOverviewModal() {
    const dialog = document.getElementById('fig7-modal');
    if (!dialog) return;
    attachDialogBackdropDismiss(dialog);

    const openBtns = document.querySelectorAll('[data-open-fig7]');
    const closeBtn = document.getElementById('fig7-modal-close');
    const currentStage = document.body.getAttribute('data-stage') || 'overview';

    dialog.querySelectorAll('[data-stage-node]').forEach(node => {
      const match = node.getAttribute('data-stage-node') === currentStage;
      node.classList.toggle('is-current-stage', match);
      if (match) node.setAttribute('aria-current', 'location');
    });

    openBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        dialog.showModal();
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', () => dialog.close());

    dialog.querySelectorAll('a[data-jump-stage]').forEach(link => {
      link.addEventListener('click', () => {
        try {
          sessionStorage.setItem(
            RETURN_KEY,
            JSON.stringify({
              href: window.location.href,
              title: document.title.split('｜')[0].trim(),
              scrollY: window.scrollY
            })
          );
        } catch (_) {}
        dialog.close();
      });
    });
  }

  /* Return-to-previous-spot banner when jumping across pages via Fig. 7 modal */
  function initReturnBanner() {
    const slot = document.getElementById('return-reading-banner');
    if (!slot) return;
    try {
      const raw = sessionStorage.getItem(RETURN_KEY);
      if (!raw) return;
      const info = JSON.parse(raw);
      if (!info || !info.href) return;
      const here = window.location.href.split('#')[0];
      const prev = String(info.href).split('#')[0];
      if (prev === here) return;
      slot.hidden = false;
      const link = slot.querySelector('a');
      const dismiss = slot.querySelector('button');
      if (link) {
        link.href = info.href;
        link.textContent = '回到刚才阅读处（' + (info.title || '上一页') + '）';
        link.addEventListener('click', () => {
          try { sessionStorage.removeItem(RETURN_KEY); } catch (_) {}
        });
      }
      if (dismiss) {
        dismiss.addEventListener('click', () => {
          slot.hidden = true;
          sessionStorage.removeItem(RETURN_KEY);
        });
      }
    } catch (_) {}
  }

  /* Scrollspy fallback for browsers without CSS scroll-target-group */
  function initScrollspy() {
    const tocLinks = Array.from(document.querySelectorAll('.toc-sub a[href^="#"]'));
    if (!tocLinks.length) return;

    if (CSS.supports('scroll-target-group: auto')) {
      const syncAria = () => {
        const current = document.querySelector('.toc-sub a:target-current');
        tocLinks.forEach(a => a.setAttribute('aria-current', a === current ? 'true' : 'false'));
      };
      syncAria();
      document.addEventListener('scrollend', syncAria);
      return;
    }

    const targets = tocLinks
      .map(a => document.getElementById(a.getAttribute('href').slice(1)))
      .filter(Boolean);
    if (!targets.length) return;

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          tocLinks.forEach(a => {
            const active = a.getAttribute('href') === '#' + id;
            a.classList.toggle('target-current', active);
            a.setAttribute('aria-current', active ? 'true' : 'false');
          });
        });
      },
      { rootMargin: '-20% 0px -65% 0px', threshold: 0 }
    );
    targets.forEach(el => observer.observe(el));
  }

  /* Chapter Check-Your-Understanding Quiz Engine */
  function initQuizzes() {
    document.querySelectorAll('[data-quiz]').forEach(box => {
      const form = box.querySelector('form');
      const feedback = box.querySelector('[data-quiz-feedback]');
      const resetBtn = box.querySelector('[data-quiz-reset]');
      const correctVal = box.getAttribute('data-answer');
      if (!form || !feedback) return;

      form.addEventListener('submit', e => {
        e.preventDefault();
        const picked = form.querySelector('input[type="radio"]:checked');
        if (!picked) {
          feedback.className = 'quiz-feedback is-warn';
          feedback.textContent = '请先选择一个判断，再核对解析。';
          return;
        }
        const ok = picked.value === correctVal;
        const msg = picked.getAttribute('data-explain') || '';
        feedback.className = 'quiz-feedback ' + (ok ? 'is-ok' : 'is-err');
        feedback.innerHTML = '<strong>' + (ok ? '判断正确。' : '再想一步。') + '</strong> ' + msg;
      });

      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          form.reset();
          feedback.className = 'quiz-feedback';
          feedback.textContent = '';
        });
      }
    });
  }

  /* Reliable image fallback when local asset missing */
  function initImageFallbacks() {
    document.querySelectorAll('img[data-fallback-url]').forEach(img => {
      img.addEventListener('error', () => {
        const url = img.getAttribute('data-fallback-url');
        const label = img.getAttribute('alt') || '论文原图';
        const wrap = img.parentElement;
        if (!wrap) return;
        const box = document.createElement('div');
        box.className = 'figure-fallback';
        box.innerHTML = '本地图片暂未加载：' + label + '。可前往 <a href="' + url + '" target="_blank" rel="noopener noreferrer">CVF 官方论文页面查看原图 ↗</a>';
        img.replaceWith(box);
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initProgressButtons();
    initSidebar();
    initLightbox();
    initOverviewModal();
    initReturnBanner();
    initScrollspy();
    initQuizzes();
    initImageFallbacks();
  });
})();
