/* js/study-plus.js — Study Topper add-on: Progress report, timed Mock Test, spelling-tolerant keyword match. Never throws. */
(function () {
  'use strict';
  try {
    var $ = function (id) { return document.getElementById(id); };
    var api = function () { return window.ItachiStudy; };
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function norm(s) { return String(s || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim(); }
    function lev1(a, b) {
      if (a === b) return true; if (Math.abs(a.length - b.length) > 1) return false;
      var i = 0, j = 0, e = 0;
      while (i < a.length && j < b.length) {
        if (a[i] === b[j]) { i++; j++; continue; }
        if (++e > 1) return false;
        if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
      }
      return e + (a.length - i) + (b.length - j) <= 1;
    }
    function hasWord(words, w) { return words.indexOf(w) > -1 || (w.length >= 5 && words.some(function (x) { return lev1(x, w); })); }
    window.ItachiStudyFuzzy = function (ans, kw) {
      var a = norm(ans).split(' '), k = norm(kw).split(' ').filter(Boolean);
      return k.length > 0 && k.every(function (w) { return hasWord(a, w); });
    };

    var T = null, tick = 0;
    var BTN = 'class="st-mini-btn" style="padding:10px 16px;font-weight:700"';
    function days(d) { return Math.ceil((new Date(d + 'T00:00:00') - new Date(new Date().toDateString())) / 86400000); }

    function progressHtml() {
      var s = api().state, subs = s.subjects || [], rows = '', near = null;
      subs.forEach(function (sub) {
        var ch = sub.chapters || [], d = 0, h = 0;
        ch.forEach(function (c) { if (c.status === 'done') d++; else if (c.status === 'half') h++; });
        var pct = ch.length ? Math.round(d * 100 / ch.length) : 0;
        if (ch.length) rows += '<div style="margin:8px 0"><div style="display:flex;justify-content:space-between;font-size:13px"><b>' + esc(sub.name) + '</b><span>' + d + '/' + ch.length + ' पूरे · ' + h + ' आधे</span></div><div style="height:6px;border-radius:3px;background:#2a2a2a;margin-top:4px"><div style="height:6px;border-radius:3px;width:' + pct + '%;background:#1ed760"></div></div></div>';
        if (sub.examDate) { var n = days(sub.examDate); if (n >= 0 && (near === null || n < near.n)) near = { n: n, name: sub.name }; }
      });
      var seen = {}, red = [];
      (s.revisions || []).forEach(function (r) { if (r && r.category === 'missed' && !r.done) (r.impQuestions || []).forEach(function (k) { if (!seen[k]) { seen[k] = 1; red.push(k); } }); });
      return '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px">' +
        '<span class="st-mini-btn" style="padding:8px 14px">🔥 स्ट्रीक: ' + ((s.streak && s.streak.count) || 0) + ' दिन</span>' +
        (near ? '<span class="st-mini-btn" style="padding:8px 14px">⏳ ' + esc(near.name) + ': ' + near.n + ' दिन बाकी</span>' : '') + '</div>' + rows +
        '<div style="margin-top:10px;font-size:13px"><b>🔴 भूलने वाली लिस्ट (' + red.length + ')</b></div>' +
        '<div style="margin-top:4px;font-size:13px;opacity:.85;line-height:1.7">' + (red.length ? red.slice(0, 15).map(esc).join(' · ') : 'अभी कोई नहीं। कीवर्ड टेस्ट देने पर छूटे शब्द यहाँ आएँगे।') + '</div>';
    }

    function setTest(html) { var t = $('stPlusTest'); if (t) t.innerHTML = html; }
    function startTest() {
      var pool = (api().state.flashcards || []).filter(function (f) { return f && f.q && f.a && String(f.tag || '').indexOf('IMP') < 0; });
      if (pool.length < 3) { setTest('<div class="st-status">टेस्ट के लिए कम से कम 3 फ्लैशकार्ड चाहिए। टूलकिट में फ्लैशकार्ड जोड़ो।</div>'); return; }
      var items = pool.slice().sort(function () { return Math.random() - .5; }).slice(0, 10);
      T = { items: items, i: 0, right: 0, wrong: [], end: Date.now() + items.length * 60000 };
      clearInterval(tick); tick = setInterval(function () {
        var el = $('stPlusClock'); if (!T) return clearInterval(tick);
        var left = Math.max(0, Math.round((T.end - Date.now()) / 1000));
        if (el) el.textContent = '⏱ ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
        if (!left) finish();
      }, 500);
      showQ();
    }
    function showQ() {
      var it = T.items[T.i];
      setTest('<div style="display:flex;justify-content:space-between;font-size:13px"><b>प्रश्न ' + (T.i + 1) + '/' + T.items.length + '</b><b id="stPlusClock"></b></div>' +
        '<div style="margin:10px 0;font-size:15px;line-height:1.5">' + esc(it.q) + '</div>' +
        '<textarea id="stPlusAns" class="st-input" rows="3" placeholder="अपना उत्तर लिखो (बिना देखे)" style="width:100%;box-sizing:border-box"></textarea>' +
        '<div style="margin-top:8px"><button type="button" id="stPlusNext" ' + BTN + '>जमा करो</button></div>');
      $('stPlusNext').addEventListener('click', submit);
    }
    function submit() {
      if (!T) return;
      var it = T.items[T.i], ans = norm(($('stPlusAns') || {}).value), words = norm(it.a).split(' ').filter(function (w) { return w.length >= 3; }).slice(0, 8);
      var a = ans.split(' '), hit = words.filter(function (w) { return hasWord(a, w); }).length;
      if (words.length && hit / words.length >= .5) T.right++; else T.wrong.push(it);
      T.i++; if (T.i >= T.items.length) finish(); else showQ();
    }
    function finish() {
      if (!T) return;
      clearInterval(tick);
      try { api().touch(); } catch (e) {}
      while (T.i < T.items.length) { T.wrong.push(T.items[T.i]); T.i++; }
      var n = T.items.length, pct = Math.round(T.right * 100 / n), wrong = T.wrong, st = api().state;
      if (wrong.length) {
        st.revisions.unshift({ id: 'mock_' + Date.now(), subjectName: 'मॉक टेस्ट', title: '📝 मॉक टेस्ट की गलतियाँ', category: 'missed',
          detail: 'मॉक टेस्ट में ' + wrong.length + ' गलत (स्कोर ' + pct + '%) · 1-3-7 दिन रिवीजन',
          impQuestions: wrong.map(function (w) { return String(w.q).slice(0, 60); }), srStage: 0, nextReviewDate: api().todayIso(), doneCount: 0, done: false });
        api().saveState(); api().render();
      }
      setTest('<div style="font-size:18px;font-weight:800">स्कोर: ' + T.right + '/' + n + ' (' + pct + '%)</div>' +
        (wrong.length ? '<div style="margin-top:8px;font-size:13px"><b>गलत वाले (रिवीजन में जुड़ गए):</b>' + wrong.map(function (w) { return '<div style="margin:6px 0">• ' + esc(w.q) + '<br><span style="color:#86efac">उत्तर: ' + esc(w.a) + '</span></div>'; }).join('') + '</div>' : '<div style="margin-top:8px">🎉 सब सही!</div>') +
        '<div style="margin-top:8px"><button type="button" id="stPlusAgain" ' + BTN + '>फिर से टेस्ट</button></div>');
      T = null; $('stPlusAgain').addEventListener('click', startTest);
      var pg = $('stPlusProg'); if (pg) pg.innerHTML = progressHtml();
    }


    var BK_TS = 'itachi_study_backup_ts';
    function bkInfo() {
      var ts = +localStorage.getItem(BK_TS) || 0;
      if (!ts) return '⚠️ अभी तक बैकअप नहीं लिया। ब्राउज़र का डेटा साफ़ होने पर स्ट्रीक, फ्लैशकार्ड और रिवीजन सब मिट जाएँगे।';
      var d = Math.floor((Date.now() - ts) / 864e5);
      return (d >= 7 ? '⚠️ ' : '✅ ') + 'आखिरी बैकअप: ' + (d ? d + ' दिन पहले' : 'आज') + (d >= 7 ? ' — नया बैकअप ले लो।' : '');
    }
    function bkHtml() {
      return '<h3 style="margin:16px 0 8px">💾 बैकअप</h3><div id="stPlusBkInfo" style="font-size:13px;opacity:.85;margin-bottom:8px;line-height:1.5"></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="stPlusBkOut" ' + BTN + '>⬇️ बैकअप सेव करो</button><button type="button" id="stPlusBkIn" ' + BTN + '>⬆️ बैकअप से वापस लाओ</button></div>' +
        '<input type="file" id="stPlusBkFile" accept=".json,application/json" hidden>';
    }
    function bkWire() {
      var info = $('stPlusBkInfo'); if (info) info.textContent = bkInfo();
      $('stPlusBkOut').addEventListener('click', function () {
        var data = {};
        for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('itachi_topper') === 0) data[k] = localStorage.getItem(k); }
        var blob = new Blob([JSON.stringify({ app: 'itachi-study', v: 1, date: new Date().toISOString(), data: data })], { type: 'application/json' });
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = 'itachi-study-backup-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        try { localStorage.setItem(BK_TS, String(Date.now())); } catch (e) {}
        if (info) info.textContent = bkInfo();
      });
      $('stPlusBkIn').addEventListener('click', function () { $('stPlusBkFile').click(); });
      $('stPlusBkFile').addEventListener('change', function (e) {
        var f = e.target.files && e.target.files[0]; if (!f) return;
        var r = new FileReader();
        r.onload = function () {
          try {
            var o = JSON.parse(r.result);
            if (!o || o.app !== 'itachi-study' || !o.data || typeof o.data !== 'object') throw new Error('bad');
            var keys = Object.keys(o.data).filter(function (k) { return k.indexOf('itachi_topper') === 0 && typeof o.data[k] === 'string'; });
            if (!keys.length) throw new Error('empty');
            if (!confirm('अभी का स्टडी डेटा इस बैकअप से बदल जाएगा। ठीक है?')) return;
            keys.forEach(function (k) { localStorage.setItem(k, o.data[k]); });
            location.reload();
          } catch (err) { alert('यह सही बैकअप फ़ाइल नहीं है।'); }
        };
        r.readAsText(f); e.target.value = '';
      });
    }

    function mount() {
      var p = $('panel-revision');
      if (!p || !api()) return false;
      if ($('stPlusBox')) return true;
      var box = document.createElement('section'); box.id = 'stPlusBox'; box.className = 'st-card'; box.style.marginBottom = '12px';
      box.innerHTML = '<h3 style="margin:0 0 8px">📊 मेरी प्रोग्रेस</h3><div id="stPlusProg"></div>' +
        '<h3 style="margin:16px 0 8px">📝 मॉक टेस्ट</h3><div id="stPlusTest"><div style="font-size:13px;opacity:.85;margin-bottom:8px">तुम्हारे फ्लैशकार्ड से 10 सवाल, हर सवाल 1 मिनट। गलत वाले अपने-आप रिवीजन में जुड़ जाते हैं।</div><button type="button" id="stPlusStart" ' + BTN + '>टेस्ट शुरू करो</button></div>' + bkHtml();
      p.insertBefore(box, p.firstChild);
      $('stPlusStart').addEventListener('click', startTest);
      bkWire();
      $('stPlusProg').innerHTML = progressHtml();
      document.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('.st-nav-tab,#stRevSyncBtn,#stKwCheckBtn') && !T) setTimeout(function () { var pg = $('stPlusProg'); if (pg) pg.innerHTML = progressHtml(); }, 80);
      });
      return true;
    }
    var n = 0; (function t() { try { if (mount() || ++n > 40) return; } catch (e) { return; } setTimeout(t, 150); })();
  } catch (e) { /* never break the page */ }
})();
