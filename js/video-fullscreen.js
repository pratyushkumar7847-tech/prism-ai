/* v145 — video fullscreen + auto-rotate helper.
 * 1) Adds a "⛶ Full" button to the Discover video modal.
 * 2) Locks landscape while a wide video is fullscreen, unlocks on exit.
 * Everything is wrapped in try/catch: unsupported browsers just skip it. */
(function () {
  'use strict';
  var lockOrient = function (mode) {
    try {
      var so = screen.orientation;
      if (so && so.lock) { var p = so.lock(mode); if (p && p.catch) p.catch(function () {}); }
    } catch (e) {}
  };
  var unlockOrient = function () { try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {} };
  var fsEl = function () { return document.fullscreenElement || document.webkitFullscreenElement || null; };
  var reqFs = function (el) {
    var f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!f) return null;
    try { return f.call(el); } catch (e) { return null; }
  };
  var exitFs = function () {
    var f = document.exitFullscreen || document.webkitExitFullscreen;
    try { if (f) f.call(document); } catch (e) {}
  };

  function isWideVideo(el) {
    var v = el && (el.tagName === 'VIDEO' ? el : el.querySelector && el.querySelector('video'));
    if (v && v.videoWidth && v.videoHeight) return v.videoWidth >= v.videoHeight;
    return true; // iframes (YouTube) are 16:9
  }

  function onFsChange() {
    var el = fsEl();
    if (el) { if (isWideVideo(el)) lockOrient('landscape'); }
    else unlockOrient();
  }
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);
  // iOS Safari native player
  document.addEventListener('webkitbeginfullscreen', function (e) { if (isWideVideo(e.target)) lockOrient('landscape'); }, true);
  document.addEventListener('webkitendfullscreen', unlockOrient, true);

  function addButton(modal) {
    var head = modal.querySelector('.pp-vhead');
    if (!head || head.querySelector('#ppVFull')) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'ppVFull'; btn.textContent = '⛶ Full';
    btn.addEventListener('click', function () {
      if (fsEl()) { exitFs(); return; }
      var stage = modal.querySelector('.pp-vstage') || modal.querySelector('.pp-vbox');
      var p = stage && reqFs(stage);
      if (p && p.then) p.then(function () { lockOrient('landscape'); }).catch(function () {});
      else lockOrient('landscape');
    });
    var close = head.querySelector('#ppVClose');
    var wrap = document.createElement('span');
    wrap.className = 'pp-vacts';
    head.appendChild(wrap);
    wrap.appendChild(btn);
    if (close) wrap.appendChild(close);
  }

  function watch() {
    new MutationObserver(function () {
      var m = document.getElementById('ppVideoModal');
      if (m && m.classList.contains('open')) addButton(m);
      else if (!m || !m.classList.contains('open')) { if (!fsEl()) unlockOrient(); }
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }
  if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch);
})();
