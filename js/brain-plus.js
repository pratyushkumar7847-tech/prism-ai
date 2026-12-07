/* ============================================================================
 * js/brain-plus.js — Second Brain upgrades (V159)
 *   1. Hinglish / English / Devanagari date-time parser  ("kal shaam 7 baje")
 *   2. Reminders that actually fire (in-app toast + Notification API)
 *   3. Better search: BM25 + fuzzy + Devanagari->Roman + Hinglish spelling merge
 *   4. Offline Hinglish command router (no API key needed) -> native tools
 *   5. Opt-in local log of (Hinglish command -> tool call) as fine-tuning JSONL
 *   6. Second Brain panel (notes, reminders, voice input, export)
 * Loads after second-brain.js + native-tools.js. Everything stays on-device.
 * Honest limit: reminders fire while the app is open or recently backgrounded;
 * alerts with the app fully closed need a Web Push server (not included).
 * ============================================================================ */
(function () {
  'use strict';
  var brain = (typeof window !== 'undefined') ? window.ItachiBrain : null;
  if (!brain) return;

  var REM_KEY = 'itachi_brain_reminders_v1';
  var LOG_KEY = 'itachi_hinglish_tool_log_v1';
  var LOG_OPT_KEY = 'itachi_hinglish_tool_log_optin';

  /* ---------- storage helpers ---------- */
  function readArr(k) {
    try { var a = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(a) ? a : []; } catch (_) { return []; }
  }
  function writeArr(k, a) {
    try { localStorage.setItem(k, JSON.stringify(a)); } catch (_) {}
    try { if (window.ItachiStateIDB && window.ItachiStateIDB.scheduleSave) window.ItachiStateIDB.scheduleSave(k, a); } catch (_) {}
  }

  /* ============================ 1. DATE PARSER ============================ */
  var DEVA_WORDS = [
    ['परसों', 'parso'], ['परसो', 'parso'], ['कल', 'kal'], ['आज', 'aaj'], ['बजे', 'baje'],
    ['सुबह', 'subah'], ['शाम', 'shaam'], ['दोपहर', 'dopahar'], ['रात', 'raat'],
    ['मिनट', 'minute'], ['घंटे', 'ghante'], ['घंटा', 'ghanta'], ['बाद', 'baad'],
    ['अगले', 'agle'], ['हफ्ते', 'hafte'], ['याद', 'yaad'], ['दिलाओ', 'dilao'], ['दिला', 'dila']
  ];
  function normalizeText(s) {
    s = String(s || '');
    for (var i = 0; i < DEVA_WORDS.length; i++) s = s.split(DEVA_WORDS[i][0]).join(' ' + DEVA_WORDS[i][1] + ' ');
    s = s.replace(/[०-९]/g, function (d) { return String(d.charCodeAt(0) - 0x0966); });
    return s.toLowerCase().replace(/\s+/g, ' ').trim();
  }
  var NUMW = { aadha: 0.5, adha: 0.5, half: 0.5, ek: 1, one: 1, do: 2, two: 2, teen: 3, three: 3, char: 4, four: 4, paanch: 5, panch: 5, five: 5, das: 10, ten: 10 };
  var WEEKDAYS = [
    ['sunday', 'ravivar', 'itvar', 'sun'], ['monday', 'somvar', 'somwar', 'mon'], ['tuesday', 'mangalvar', 'mangalwar', 'tue'],
    ['wednesday', 'budhvar', 'budhwar', 'wed'], ['thursday', 'guruvar', 'veervar', 'brihaspativar', 'thu'],
    ['friday', 'shukravar', 'shukrawar', 'fri'], ['saturday', 'shanivar', 'shaniwar', 'sat']
  ];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DAYN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function labelFor(d, now, hadTime) {
    var sod = function (x) { return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); };
    var diff = Math.round((sod(d) - sod(now)) / 86400000);
    var day = diff === 0 ? 'Aaj' : diff === 1 ? 'Kal' : diff === 2 ? 'Parso' : DAYN[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
    if (!hadTime) return day;
    var h = d.getHours(), m = d.getMinutes();
    return day + ' ' + (h % 12 === 0 ? 12 : h % 12) + ':' + (m < 10 ? '0' : '') + m + ' ' + (h < 12 ? 'AM' : 'PM');
  }

  /* returns { iso, ts, label, consumed:[...] } or null */
  function parseWhen(input, now) {
    now = now instanceof Date ? now : new Date();
    var s = normalizeText(input);
    if (!s) return null;
    var consumed = [];
    var m;

    // (a) relative: "10 minute baad", "in 2 hours", "aadha ghanta baad"
    var rel = /(?:\bin\s+)?\b(\d+(?:\.\d+)?|aadha|adha|half|ek|one|do|two|teen|three|char|four|paanch|panch|five|das|ten)\s*(min(?:ute|utes|s)?|ghant[ea]|hours?|hrs?|din|days?)\b\s*(baad|later)?/;
    m = rel.exec(s);
    if (m && (/^\s*in\s/.test(m[0]) || m[3] || /\bin\s*$/.test(s.slice(0, m.index)))) {
      var n = NUMW.hasOwnProperty(m[1]) ? NUMW[m[1]] : parseFloat(m[1]);
      var u = m[2];
      var ms = /^min/.test(u) ? 60000 : /^(ghant|hour|hr)/.test(u) ? 3600000 : 86400000;
      var d0 = new Date(now.getTime() + n * ms);
      consumed.push(m[0].trim());
      var inM = /\bin\s*$/.exec(s.slice(0, m.index));
      if (inM) consumed.push('in');
      return { iso: d0.toISOString(), ts: d0.getTime(), label: labelFor(d0, now, true), consumed: consumed };
    }

    // (b) day word / weekday
    var dayOffset = null, weekday = -1, nextWeek = false;
    if ((m = /\b(parso|parson|day after tomorrow)\b/.exec(s))) { dayOffset = 2; consumed.push(m[0]); }
    else if ((m = /\b(kal|tomorrow|tmrw|tomorow)\b/.exec(s))) { dayOffset = 1; consumed.push(m[0]); }
    else if ((m = /\b(aaj|aj|today|tonight)\b/.exec(s))) { dayOffset = 0; consumed.push(m[0]); }
    if (dayOffset === null) {
      for (var w = 0; w < 7 && weekday < 0; w++) {
        for (var k = 0; k < WEEKDAYS[w].length; k++) {
          var wm = new RegExp('\\b' + WEEKDAYS[w][k] + '\\b').exec(s);
          if (wm) { weekday = w; consumed.push(wm[0]); break; }
        }
      }
    }
    if ((m = /\b(agle hafte|next week|next)\b/.exec(s))) { nextWeek = true; consumed.push(m[0]); }

    // (c) period of day
    var period = '';
    if ((m = /\b(subah|morning|savere)\b/.exec(s))) { period = 'am'; consumed.push(m[0]); }
    else if ((m = /\b(dopahar|afternoon)\b/.exec(s))) { period = 'noon'; consumed.push(m[0]); }
    else if ((m = /\b(shaam|sham|evening)\b/.exec(s))) { period = 'pm'; consumed.push(m[0]); }
    else if ((m = /\b(raat|night|tonight)\b/.exec(s))) { period = 'night'; consumed.push(m[0]); }

    // (d) clock time
    var hour = -1, min = 0, ambig = -1;
    var tm = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm|baje|bje)\b/.exec(s) || /\b(\d{1,2}):(\d{2})\b()/.exec(s);
    if (tm) {
      hour = parseInt(tm[1], 10); min = tm[2] ? parseInt(tm[2], 10) : 0;
      var suf = tm[3] || '';
      if (hour > 24 || min > 59) { hour = -1; min = 0; }
      else {
        consumed.push(tm[0].trim());
        if (suf === 'am') { if (hour === 12) hour = 0; }
        else if (suf === 'pm') { if (hour < 12) hour += 12; }
        else if (period === 'am') { if (hour === 12) hour = 0; }
        else if (period === 'noon') { hour = hour === 12 ? 12 : (hour <= 6 ? hour + 12 : hour); }
        else if (period === 'pm') { if (hour < 12) hour += 12; }
        else if (period === 'night') { hour = hour === 12 ? 0 : (hour >= 6 && hour < 12 ? hour + 12 : hour); }
        else if (!tm[2] && suf !== 'am' && suf !== 'pm' && hour >= 1 && hour <= 11) {
          // bare "5 baje": with a day word use 1-6 => PM; with no day, pick the next AM/PM occurrence below
          if (dayOffset === null && weekday < 0) ambig = hour; else if (hour <= 6) hour += 12;
        }
      }
    } else if (period) {
      hour = { am: 8, noon: 13, pm: 18, night: 21 }[period];
    }

    if (dayOffset === null && weekday < 0 && hour < 0 && !nextWeek) return null;

    var base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var hadTime = hour >= 0;
    if (dayOffset !== null) base.setDate(base.getDate() + dayOffset);
    else if (weekday >= 0) {
      var add = (weekday - base.getDay() + 7) % 7;
      if (add === 0 || nextWeek) add += (add === 0 ? 7 : 0);
      base.setDate(base.getDate() + add);
    } else if (nextWeek && hour < 0) base.setDate(base.getDate() + 7);
    var out = new Date(base.getFullYear(), base.getMonth(), base.getDate(), hadTime ? hour : 9, hadTime ? min : 0, 0, 0);
    if (ambig >= 0 && out.getTime() <= now.getTime()) out = new Date(base.getFullYear(), base.getMonth(), base.getDate(), ambig + 12, min, 0, 0);
    if (dayOffset === null && weekday < 0 && out.getTime() <= now.getTime()) out.setDate(out.getDate() + 1);
    return { iso: out.toISOString(), ts: out.getTime(), label: labelFor(out, now, true), consumed: consumed };
  }

  /* ===================== 2. REMINDERS THAT FIRE ===================== */
  var _routeNow = null;
  var origAddReminder = brain.addReminder;
  brain.addReminder = function (text, dueDate, nowOpt) {
    var item = origAddReminder.call(brain, text, dueDate);
    if (item && dueDate) {
      var refNow = (nowOpt instanceof Date) ? nowOpt : (_routeNow instanceof Date ? _routeNow : new Date());
      var p = parseWhen(dueDate, refNow);
      if (p) {
        var list = readArr(REM_KEY);
        for (var i = 0; i < list.length; i++) if (list[i].id === item.id) { list[i].dueAt = p.iso; list[i].dueLabel = p.label; item = list[i]; break; }
        writeArr(REM_KEY, list);
        requestNotifyPermissionSoft();
      }
    }
    return item;
  };

  function toast(msg) {
    try {
      if (typeof window.showToast === 'function') { window.showToast(msg); return; }
      var t = document.createElement('div');
      t.className = 'itb-toast'; t.textContent = msg;
      document.body.appendChild(t);
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 6000);
    } catch (_) {}
  }
  function requestNotifyPermissionSoft() { /* permission is asked from the panel button (needs a user gesture) */ }
  function notifyOS(title, body) {
    try {
      if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
        navigator.serviceWorker.getRegistration().then(function (reg) {
          if (reg && reg.showNotification) reg.showNotification(title, { body: body, tag: 'itachi-rem', icon: './icons/icon-192.png' });
          else new Notification(title, { body: body });
        }).catch(function () { try { new Notification(title, { body: body }); } catch (_) {} });
      } else new Notification(title, { body: body });
    } catch (_) {}
  }
  var notifyHook = null; // tests can replace
  function tick(now) {
    now = now instanceof Date ? now : new Date();
    var list = readArr(REM_KEY), fired = [], changed = false;
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.done || r.notified || !r.dueAt) continue;
      if (new Date(r.dueAt).getTime() <= now.getTime()) { r.notified = true; changed = true; fired.push(r); }
    }
    if (changed) writeArr(REM_KEY, list);
    fired.forEach(function (r) {
      if (notifyHook) { notifyHook(r); return; }
      toast('⏰ Yaad dilana tha: ' + r.text);
      notifyOS('⏰ Itachi Reminder', r.text);
    });
    return fired;
  }
  if (typeof document !== 'undefined') {
    setInterval(function () { tick(new Date()); }, 20000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(new Date()); });
    setTimeout(function () { tick(new Date()); }, 1500);
  }

  /* ========================= 3. BETTER SEARCH ========================= */
  var CONS = { 'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n', 'प': 'p', 'फ': 'f', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h', 'ड़': 'r', 'ढ़': 'rh' };
  var VOW = { 'अ': 'a', 'आ': 'a', 'इ': 'i', 'ई': 'i', 'उ': 'u', 'ऊ': 'u', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au' };
  var MATRA = { 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ं': 'n', 'ँ': 'n' };
  function devaToRoman(word) {
    var out = '', chars = Array.from(word);
    for (var i = 0; i < chars.length; i++) {
      var c = chars[i], nx = chars[i + 1];
      if (CONS[c] !== undefined) {
        out += CONS[c];
        if (nx === '्') { i++; continue; }
        if (nx && (MATRA[nx] !== undefined)) continue;
        // inherent schwa mid-word; dropped when the next syllable has a vowel sign (bijli, not bijali)
        if (i < chars.length - 1 && /[\u0900-\u097f]/.test(nx || '') && !(i > 0 && MATRA[chars[i + 2]] !== undefined)) out += 'a';
      } else if (VOW[c] !== undefined) out += VOW[c];
      else if (MATRA[c] !== undefined) out += MATRA[c];
      else if (c !== '्' && c !== '़') out += c;
    }
    return out;
  }
  function skel(w) { // merge common Hinglish spelling variants: bijlee/bijli, paisa/paise
    return w.replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/aa/g, 'a').replace(/w/g, 'v').replace(/ph/g, 'f').replace(/z/g, 'j')
      .replace(/(.)\1+/g, '$1').replace(/[ae]$/, 'a');
  }
  var STOP = {};
  function tokens(str, dropStop) {
    var raw = String(str || '').toLowerCase().split(/[^a-z0-9ऀ-ॿ]+/).filter(Boolean), out = [];
    for (var i = 0; i < raw.length; i++) {
      if (dropStop && STOP[raw[i]]) continue;
      var w = /[ऀ-ॿ]/.test(raw[i]) ? devaToRoman(raw[i]) : raw[i];
      w = skel(w);
      if (w.length >= 2) out.push(w);
    }
    return out;
  }
  function editLe1(a, b) {
    if (a === b) return true;
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    var i = 0, j = 0, e = 0;
    while (i < la && j < lb) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++e > 1) return false;
      if (la > lb) i++; else if (lb > la) j++; else { i++; j++; }
    }
    return e + (la - i) + (lb - j) <= 1;
  }
  function matchWeight(q, t) {
    if (q === t) return 1;
    if (q.length >= 3 && (t.indexOf(q) === 0 || q.indexOf(t) === 0) && Math.min(q.length, t.length) >= 3) return 0.7;
    if (q.length >= 5 && t.length >= 5 && editLe1(q, t)) return 0.6;
    return 0;
  }
  ('mere meri mera mujhe notes note mein me main ke ka ki baare bare about kya tha thi the hai hain ho kitna kitni kaun konsa kab batao bata do dhoondo dhoondh dhundo khojo search find show dikhao dikha please plz zara ek woh wo jo maine save kiya likha likhi mei se par pe ko aur a an is what did i my in of to sab saare yaad hai?')
    .split(' ').forEach(function (w) { STOP[w] = 1; });

  function bm25Search(query, limit) {
    var notes = brain.getNotes();
    var q = tokens(query, true);
    if (!q.length) return notes.slice(0, limit || 5);
    var docs = notes.map(function (n) {
      var t = tokens((n.title + ' ') .repeat(3) + ' ' + n.text + ' ' + (n.url || ''));
      return { n: n, t: t };
    });
    var N = docs.length || 1, avg = docs.reduce(function (a, d) { return a + d.t.length; }, 0) / N || 1;
    var scores = docs.map(function () { return 0; });
    q.forEach(function (qt) {
      var tfs = docs.map(function (d) {
        var tf = 0;
        for (var i = 0; i < d.t.length; i++) tf += matchWeight(qt, d.t[i]);
        return tf;
      });
      var df = tfs.filter(function (x) { return x > 0; }).length;
      if (!df) return;
      var idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      for (var i = 0; i < docs.length; i++) {
        if (!tfs[i]) continue;
        scores[i] += idf * (tfs[i] * 2.5) / (tfs[i] + 1.5 * (0.25 + 0.75 * docs[i].t.length / avg));
      }
    });
    return docs.map(function (d, i) { return { n: d.n, s: scores[i] }; })
      .filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return b.s - a.s; })
      .slice(0, limit || 5).map(function (x) { return x.n; });
  }
  brain.searchNotes = bm25Search;

  /* ================= 4. OFFLINE HINGLISH COMMAND ROUTER ================= */
  var RE_BRIEF = /\b(daily\s*brief|aaj\s*(?:ka\s*)?(?:plan|brief|kaam|schedule)|aaj\s*kya\s*(?:karna|kaam)|kya\s*kya\s*karna|pending|mera\s*din)\b/;
  var RE_REM = /\b(yaad\s*dila\w*|remind(?:er)?(?:\s*me)?|alarm)\b/;
  var RE_SAVE = /\b(note\s*(?:kar|kr|karo|likh|likho|save|bana)\w*|save\s*kar\w*|likh\s*(?:lo|le|do|lena)|yaad\s*rakh\w*|remember(?:\s*that)?|add\s*(?:a\s*)?note)\b/;
  var RE_FIND = /\b(dhoond\w*|dhund\w*|khoj\w*|search|find|dikha\w*|recall|kya\s+(?:likha|tha|bola|save|hai)|kitna\s+tha|kab\s+tha|konsa\s+tha|batao|bata\s*do|show)\b/;

  function cleanup(txt) {
    return txt
      .replace(/\b(mujhe|mereko|mere\s*ko|please|plz|pls|zara|to)\b/g, ' ')
      .replace(/\b(yaad\s*dila\w*|remind(?:er)?(?:\s*me)?(?:\s*to)?|reminder\s*(?:set|laga\w*|lga\w*|add)?|alarm|set\s*kar\w*|laga\w*|lga\w*|kar\s*do|kar\s*dena)\b/g, ' ')
      .replace(/\b(note\s*(?:kar|kr|karo|likh|likho|save|bana)\w*(?:\s*(?:lo|lena|do|dena|le))?|save\s*kar\w*(?:\s*(?:lo|do))?|likh\s*(?:lo|le|do|lena)|yaad\s*rakh\w*|remember(?:\s*that)?|add\s*(?:a\s*)?note)\b/g, ' ')
      .replace(/^[\s,:;.\-]+|[\s,:;.\-]+$/g, '')
      .replace(/^(ki|that)\s+/, '')
      .replace(/\s+(ka|ki|ke|ko|ki)$/g, '')
      .replace(/\s+/g, ' ').trim();
  }
  function stripConsumed(s, consumed) {
    var out = s;
    consumed.slice().sort(function (a, b) { return b.length - a.length; }).forEach(function (c) { out = out.replace(c, ' '); });
    return out;
  }
  function analyze(text, now) {
    var s = normalizeText(text);
    if (!s) return null;
    if (RE_BRIEF.test(s) && !RE_REM.test(s)) return { tool: 'get_daily_brief', args: {} };
    if (RE_REM.test(s)) {
      var p = parseWhen(s, now);
      var body = cleanup(stripConsumed(s, p ? p.consumed : []));
      if (!body) return null;
      return { tool: 'add_reminder', args: { text: body, dueDate: p ? p.consumed.join(' ') : '' } };
    }
    if (RE_SAVE.test(s)) {
      var body2 = cleanup(s);
      if (!body2) return null;
      return { tool: 'save_second_brain_note', args: { title: body2.split(' ').slice(0, 5).join(' '), text: body2 } };
    }
    if (RE_FIND.test(s)) {
      var qt = tokens(s, true);
      return { tool: 'search_second_brain', args: { query: qt.join(' ') } };
    }
    return null;
  }
  function logPair(user, tool, args) {
    try {
      if (localStorage.getItem(LOG_OPT_KEY) !== '1') return;
      var log = readArr(LOG_KEY);
      log.push({ user: String(user).slice(0, 500), tool: tool, args: args, ts: Date.now() });
      if (log.length > 2000) log.splice(0, log.length - 2000);
      writeArr(LOG_KEY, log);
    } catch (_) {}
  }
  function snip(t, n) { t = String(t || ''); return t.length > n ? t.slice(0, n - 1) + '…' : t; }
  async function route(text, now) {
    var refNow = now || new Date();
    var a = analyze(text, refNow);
    if (!a) return { handled: false };
    var NT = window.ItachiNativeTools;
    if (!NT) return { handled: false };
    var prevNow = _routeNow;
    _routeNow = refNow;
    var raw;
    try {
      raw = await NT.executeToolCall(a.tool, a.args, {});
    } finally {
      _routeNow = prevNow;
    }
    var res; try { res = JSON.parse(raw); } catch (_) { res = { ok: false }; }
    logPair(text, a.tool, a.args);
    var reply;
    if (a.tool === 'add_reminder') {
      var r = res.reminder;
      reply = res.ok ? '✅ Reminder set: ' + r.text + (r.dueLabel ? ' — ' + r.dueLabel : (r.dueDate ? ' — ' + r.dueDate : ' (koi time nahi bataya)')) : '⚠️ Reminder save nahi hua.';
    } else if (a.tool === 'save_second_brain_note') {
      reply = res.ok ? '📝 Note save ho gaya: ' + snip(res.note.text, 80) : '⚠️ Note save nahi hua.';
    } else if (a.tool === 'search_second_brain') {
      reply = (res.notes && res.notes.length)
        ? res.count + ' note mile:\n' + res.notes.map(function (n, i) { return (i + 1) + '. ' + n.title + ' — ' + snip(n.text, 90); }).join('\n')
        : '🔍 Kuch nahi mila. Pehle kuch note save karo.';
    } else {
      var b = res.brief || {};
      reply = '📋 Pending: ' + (b.pendingCount || 0) + '\n' + (b.pendingReminders || []).map(function (x, i) { return (i + 1) + '. ' + x.text + (x.dueLabel ? ' (' + x.dueLabel + ')' : ''); }).join('\n');
    }
    return { handled: true, tool: a.tool, args: a.args, result: res, reply: reply };
  }

  /* ============ 5. TRAINING-DATA EXPORT (opt-in, on-device) ============ */
  function exportTrainingJsonl() {
    var NT = window.ItachiNativeTools;
    return readArr(LOG_KEY).map(function (e) {
      return JSON.stringify({
        messages: [
          { role: 'user', content: e.user },
          { role: 'assistant', tool_calls: [{ type: 'function', function: { name: e.tool, arguments: JSON.stringify(e.args) } }] }
        ],
        tools: NT ? NT.getOpenAITools() : undefined
      });
    }).join('\n');
  }

  /* ============================ 6. PANEL UI ============================ */
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function download(name, mime, data) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: mime }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  var panel = null, listsEl = null, outEl = null;

  function renderLists() {
    if (!listsEl) return;
    listsEl.textContent = '';
    var rems = brain.getReminders();
    listsEl.appendChild(h('div', 'itb-h', '⏰ Reminders (' + rems.filter(function (r) { return !r.done; }).length + ' pending)'));
    if (!rems.length) listsEl.appendChild(h('div', 'itb-empty', 'Koi reminder nahi. Upar likho: "kal 5 baje mummy ko call karna yaad dilao"'));
    rems.slice(0, 30).forEach(function (r) {
      var row = h('div', 'itb-row' + (r.done ? ' done' : ''));
      var cb = h('input'); cb.type = 'checkbox'; cb.checked = !!r.done; cb.setAttribute('aria-label', 'Done');
      cb.addEventListener('change', function () { brain.toggleReminder(r.id); renderLists(); });
      var txt = h('span', 'itb-txt', r.text + (r.dueLabel ? '  · ' + r.dueLabel : (r.dueDate ? '  · ' + r.dueDate : '')));
      row.appendChild(cb); row.appendChild(txt); listsEl.appendChild(row);
    });
    var notes = brain.getNotes();
    listsEl.appendChild(h('div', 'itb-h', '📝 Notes (' + notes.length + ')'));
    if (!notes.length) listsEl.appendChild(h('div', 'itb-empty', 'Koi note nahi. WhatsApp/Chrome se Share karo ya likho: "note kar lo ki wifi password abc123 hai"'));
    notes.slice(0, 40).forEach(function (n) {
      var row = h('div', 'itb-row');
      var box = h('div', 'itb-txt');
      box.appendChild(h('b', '', n.title)); box.appendChild(h('div', 'itb-sub', snip(n.text, 140)));
      var del = h('button', 'itb-del', '✕'); del.type = 'button'; del.setAttribute('aria-label', 'Delete note');
      del.addEventListener('click', function () { brain.deleteNote(n.id); renderLists(); });
      row.appendChild(box); row.appendChild(del); listsEl.appendChild(row);
    });
  }

  async function runCommand(text) {
    text = String(text || '').trim();
    if (!text) return;
    outEl.textContent = '…';
    var r = await route(text, new Date());
    outEl.textContent = r.handled ? r.reply : 'Ye command samajh nahi aaya. Try: "note kar lo …", "kal 7 baje … yaad dilao", "… dhoondo".';
    renderLists();
  }

  function buildPanel() {
    panel = h('div', 'itb-backdrop'); panel.style.display = 'none';
    var card = h('div', 'itb-card');
    var head = h('div', 'itb-head');
    head.appendChild(h('strong', '', '🧠 Second Brain'));
    var x = h('button', 'itb-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close');
    x.addEventListener('click', closePanel); head.appendChild(x);
    var bar = h('div', 'itb-bar');
    var inp = h('input', 'itb-in'); inp.type = 'text'; inp.placeholder = 'Bolo ya likho… "kal shaam 7 baje doodh lana yaad dilao"';
    inp.setAttribute('aria-label', 'Command');
    var go = h('button', 'itb-go', '➤'); go.type = 'button'; go.setAttribute('aria-label', 'Run');
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, mic = null;
    if (SR) {
      mic = h('button', 'itb-go', '🎤'); mic.type = 'button'; mic.setAttribute('aria-label', 'Voice input');
      mic.addEventListener('click', function () {
        try {
          var rec = new SR(); rec.lang = 'hi-IN'; rec.interimResults = false;
          rec.onresult = function (ev) { inp.value = ev.results[0][0].transcript; runCommand(inp.value); };
          rec.start();
        } catch (_) {}
      });
    }
    go.addEventListener('click', function () { runCommand(inp.value); inp.value = ''; });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { runCommand(inp.value); inp.value = ''; } });
    bar.appendChild(inp); if (mic) bar.appendChild(mic); bar.appendChild(go);
    outEl = h('div', 'itb-out');
    listsEl = h('div', 'itb-lists');

    var foot = h('div', 'itb-foot');
    var nb = h('button', 'itb-chip', '🔔 Notifications on'); nb.type = 'button';
    nb.addEventListener('click', function () {
      if (typeof Notification === 'undefined') { toast('Is browser mein notifications nahi hain'); return; }
      Notification.requestPermission().then(function (p) { toast(p === 'granted' ? 'Notifications on ✅' : 'Permission nahi mili'); });
    });
    var eb = h('button', 'itb-chip', '⬇ Export notes'); eb.type = 'button';
    eb.addEventListener('click', function () { download('itachi-notes.json', 'application/json', JSON.stringify({ notes: brain.getNotes(), reminders: brain.getReminders() }, null, 2)); });
    var lab = h('label', 'itb-opt');
    var opt = h('input'); opt.type = 'checkbox'; opt.checked = localStorage.getItem(LOG_OPT_KEY) === '1';
    opt.addEventListener('change', function () { try { localStorage.setItem(LOG_OPT_KEY, opt.checked ? '1' : '0'); } catch (_) {} });
    lab.appendChild(opt); lab.appendChild(h('span', '', ' Mere commands is phone mein save karo (model train karne ke liye)'));
    var tb = h('button', 'itb-chip', '⬇ Training JSONL'); tb.type = 'button';
    tb.addEventListener('click', function () {
      var d = exportTrainingJsonl();
      if (!d) { toast('Abhi koi command saved nahi'); return; }
      download('hinglish-tool-calls.jsonl', 'application/jsonl', d);
    });
    foot.appendChild(nb); foot.appendChild(eb); foot.appendChild(tb); foot.appendChild(lab);

    card.appendChild(head); card.appendChild(bar); card.appendChild(outEl); card.appendChild(listsEl); card.appendChild(foot);
    panel.appendChild(card);
    panel.addEventListener('click', function (e) { if (e.target === panel) closePanel(); });
    document.body.appendChild(panel);
  }
  function openPanel() { if (!panel) buildPanel(); renderLists(); panel.style.display = 'flex'; syncFab(); }
  function closePanel() { if (panel) panel.style.display = 'none'; syncFab(); }

  /* V159.3: 🧠 button sirf home/chat par dikhe. Settings, Library, hub, drawer, sheets, modals
     ya apna panel khula ho to chhupa rahe, aur band hote hi wapas aa jaye.
     Visibility logic se tay hoti hai (position naap kar nahi), taaki display:none ke baad (0,0) na phase. */
  var OVERLAYS = ['#pplxRoot.on', '#pplxSheet.on', '.sheet-backdrop.open', '.nav-drawer.open', '.right-drawer.open',
    '.plus-sheet.open', '.v125-modal.open', '.v125-modal-backdrop.open', '#v125Overlay.open', '.pp-vmodal.open', '#ppVModal.open',
    '.ia-modal-backdrop.open', '.ia-theme-picker-backdrop.open', '#iaLiveCallOverlay.open', '.preview-modal.open',
    '#iaSwarmOverlay.open', '#iaMissionOverlay.open'].join(',');
  function fabShouldShow() {
    var main = document.getElementById('mainArea');
    if (main && getComputedStyle(main).display === 'none') return false;   /* chat/home nahi hai (Settings, Library, Agent OS...) */
    if (panel && panel.style.display === 'flex') return false;            /* Brain panel khula */
    try { if (document.querySelector(OVERLAYS)) return false; } catch (_) {}
    return true;
  }
  function syncFab() {
    var b = document.getElementById('itbFab'); if (!b) return;
    var show = fabShouldShow();
    var want = show ? '' : 'none';
    if (b.style.display !== want) b.style.display = want;
  }
  var fabQueued = false;
  function queueSyncFab() {
    if (fabQueued) return; fabQueued = true;
    (window.requestAnimationFrame || setTimeout)(function () { fabQueued = false; syncFab(); });
  }
  function mountFab() {
    if (document.getElementById('itbFab')) return;
    var b = h('button', 'itb-fab', '🧠'); b.id = 'itbFab'; b.type = 'button';
    b.setAttribute('aria-label', 'Open Second Brain');
    b.addEventListener('click', openPanel);
    document.body.appendChild(b);
    try {
      new MutationObserver(queueSyncFab).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    } catch (_) {}
    window.addEventListener('hashchange', queueSyncFab);
    window.addEventListener('popstate', queueSyncFab);
    syncFab();
  }
  if (typeof document !== 'undefined') {
    var init = function () { mountFab(); if (/#brain\b/.test(location.hash)) openPanel(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
  }

  /* ------------------------------ exports ------------------------------ */
  brain.parseWhen = parseWhen;
  brain.route = route;
  brain.analyze = analyze;
  brain.exportTrainingJsonl = exportTrainingJsonl;
  brain.openPanel = openPanel;
  brain._tick = tick;
  brain._setNotifyHook = function (f) { notifyHook = f; };
  brain.version = 'V159';
})();
