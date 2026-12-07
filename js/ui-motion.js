/* ui-motion.js (v203): dependency-free motion helpers + cross-page Black/White theme sync.
 * Ripple on buttons, staggered scroll-reveal for cards, theme cross-fade,
 * and 1-tap Black/White toggle on standalone pages (Study Topper & Video Studio). */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;

  var root = document.documentElement;

  /* 0. Always sync Pure Black / Pure White theme across all pages (even under reduced-motion) */
  function readSavedTheme() {
    try {
      return localStorage.getItem('itachi_theme_mode_v109')
        || localStorage.getItem('itachi_theme_mode')
        || localStorage.getItem('ia_theme')
        || 'dark';
    } catch (_) {
      return 'dark';
    }
  }
  function applyStandaloneTheme(mode) {
    var m = mode === 'light' ? 'light' : 'dark';
    var isL = m === 'light';
    root.setAttribute('data-ia-theme', m);
    root.classList.toggle('light-theme', isL);
    if (document.body) {
      document.body.setAttribute('data-ia-theme', m);
      document.body.classList.toggle('light-theme', isL);
    }
    try {
      localStorage.setItem('itachi_theme_mode_v109', m);
      localStorage.setItem('itachi_theme_mode', m);
    } catch (_) {}
  }

  var initialTheme = readSavedTheme();
  if (initialTheme === 'light' || (document.body && document.body.classList.contains('v171-standalone'))) {
    applyStandaloneTheme(initialTheme === 'light' ? 'light' : 'dark');
  } else if (!root.getAttribute('data-ia-theme')) {
    root.setAttribute('data-ia-theme', initialTheme === 'light' ? 'light' : 'dark');
  }

  function injectStandaloneThemeToggle() {
    if (!document.body || !document.body.classList.contains('v171-standalone')) return;
    applyStandaloneTheme(readSavedTheme() === 'light' ? 'light' : 'dark');
    if (document.getElementById('iaStandaloneThemeBtn')) return;
    var hdr = document.querySelector('.st-header, .vs-header');
    if (!hdr) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'iaStandaloneThemeBtn';
    btn.className = 'ia-standalone-theme-btn';
    function syncBtn() {
      var isL = root.getAttribute('data-ia-theme') === 'light';
      btn.setAttribute('aria-label', isL ? 'Switch to Pure Black Mode' : 'Switch to Pure White Mode');
      btn.title = isL ? 'Black Mode' : 'White Mode';
      btn.innerHTML = isL
        ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>'
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
    }
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-ia-theme') === 'light' ? 'dark' : 'light';
      applyStandaloneTheme(next);
      syncBtn();
    });
    syncBtn();
    hdr.appendChild(btn);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectStandaloneThemeToggle);
  else injectStandaloneThemeToggle();

  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {}
  if (reduce) return;

  /* 1. Ripple */
  var RIPPLE_SEL = '.save-btn,.pp-btn,.secondary-btn,.backup-action-btn,.art-btn';
  document.addEventListener('pointerdown', function (e) {
    var t = e.target && e.target.closest ? e.target.closest(RIPPLE_SEL) : null;
    if (!t || t.disabled) return;
    var r = t.getBoundingClientRect();
    var d = document.createElement('span');
    d.className = 'mo-ripple';
    d.style.setProperty('--mo-x', (e.clientX - r.left) + 'px');
    d.style.setProperty('--mo-y', (e.clientY - r.top) + 'px');
    d.style.setProperty('--mo-s', String(Math.ceil(Math.max(r.width, r.height) / 6) + 6));
    t.appendChild(d);
    var rm = function () { if (d.parentNode) d.parentNode.removeChild(d); };
    d.addEventListener('animationend', rm);
    setTimeout(rm, 900);
  }, { passive: true });

  /* 2. Theme cross-fade */
  var themeTimer = 0;
  function flashTheme() {
    root.classList.add('mo-theming');
    clearTimeout(themeTimer);
    themeTimer = setTimeout(function () { root.classList.remove('mo-theming'); }, 320);
  }
  try {
    new MutationObserver(flashTheme).observe(root, { attributes: true, attributeFilter: ['data-ia-theme', 'data-theme'] });
    if (document.body) new MutationObserver(flashTheme).observe(document.body, { attributes: true, attributeFilter: ['data-ia-theme', 'class'] });
  } catch (_) {}

  /* 3. Staggered reveal for cards as they scroll / open into view */
  var CARD_SEL = '.pp-card,.g-card-group,.ia-studio-card,.mode-card,.voice-card';
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    var i = 0;
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target;
      el.style.setProperty('--mo-d', Math.min(i++, 8) * 45 + 'ms');
      el.classList.add('mo-in');
      io.unobserve(el);
    });
  }, { threshold: 0.01 });

  function scan() {
    var list = document.querySelectorAll(CARD_SEL);
    var vh = window.innerHeight || 800;
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.__mo) continue;
      el.__mo = 1;
      var rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      if (rect && rect.height > vh * 0.9) {
        el.classList.add('mo-in');
        continue;
      }
      el.classList.add('mo-reveal');
      io.observe(el);
      (function (target) {
        setTimeout(function () {
          if (!target.classList.contains('mo-in')) target.classList.add('mo-in');
        }, 650);
      })(el);
    }
  }
  var scanTimer = 0;
  function schedule() { clearTimeout(scanTimer); scanTimer = setTimeout(scan, 120); }
  try {
    new MutationObserver(schedule).observe(document.body || root, { childList: true, subtree: true });
  } catch (_) {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule);
  else schedule();

  /* 4. Subtle 3D Tilt + Specular Sheen on desktop cards (zero scroll interference) */
  var TILT_SEL = '.ia-el-pill,.pp-proj,.ia-studio-card,.mode-card,.voice-card,.st-ov-card,.vs-card,.ia-board-card .ia-modal-head';
  var activeTilt = null;
  function resetTilt(el) {
    if (!el) return;
    el.style.transform = '';
    el.style.setProperty('--mo-sheen', '0');
  }
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var el = e.target && e.target.closest ? e.target.closest(TILT_SEL) : null;
    if (activeTilt && activeTilt !== el) { resetTilt(activeTilt); activeTilt = null; }
    if (!el) return;
    activeTilt = el;
    el.classList.add('mo-tilt-3d');
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    var py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    var rx = (0.5 - py) * 5.0;
    var ry = (px - 0.5) * 5.0;
    el.style.transform = 'perspective(760px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-2px)';
    el.style.setProperty('--mo-gx', (px * 100).toFixed(1) + '%');
    el.style.setProperty('--mo-gy', (py * 100).toFixed(1) + '%');
    el.style.setProperty('--mo-sheen', '1');
  }, { passive: true });

  document.addEventListener('pointerdown', function (e) {
    var el = e.target && e.target.closest ? e.target.closest(TILT_SEL) : null;
    if (!el) return;
    el.classList.add('mo-tilt-3d');
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    var py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    el.style.setProperty('--mo-gx', (px * 100).toFixed(1) + '%');
    el.style.setProperty('--mo-gy', (py * 100).toFixed(1) + '%');
    el.style.setProperty('--mo-sheen', '0.85');
    setTimeout(function () { resetTilt(el); }, 240);
  }, { passive: true });

  document.addEventListener('pointerleave', function () {
    if (activeTilt) { resetTilt(activeTilt); activeTilt = null; }
  }, { passive: true });
})();
