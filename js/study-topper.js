/* ============================================================================
 * js/study-topper.js — Itachi AI V172 6-Subject Topper Study Coach
 *   - 6 Independent Subjects (each with own Name, Exam Date, PDF, Chapters)
 *   - Unified Smart Daily Target Generator (prioritizes nearest exams!)
 *   - Supportive Check-in: Total Q, Read Q, Memorized Q, Half/Done status,
 *     Exercise Photo Upload (compressed), and IMP Exercise Questions Bank
 *   - All-In-One Revision Hub: puts Missed, Half-Done, Completed (Spaced Rev),
 *     AND Important Exercise Questions into Revision automatically!
 *   - Gentle "मन नहीं लग रहा?" 5-minute warm-up helper + Maths 5-Type + Toolkit
 * ============================================================================ */
(function () {
  'use strict';

  const STORE_KEY = 'itachi_topper_study_v172';
  const OLD_KEY = 'itachi_topper_study_v170';
  const $ = (id) => document.getElementById(id);

  const SUPPORT_QUOTES = [
    'टेंशन मत लो दोस्त — सब कुछ एक साथ नहीं पढ़ना। बस आज का एक छोटा टारगेट पूरा करो, बाकी याद करवाने की ज़िम्मेदारी मेरी है! 💪',
    'अगर आधा पाठ भी याद हुआ है तो वह ज़ीरो से बहुत बड़ा है। बाकी आधा मैं रिवीजन में डाल दूँगा — आराम से चलो! 🌟',
    'टॉपर एक दिन में नहीं बनते, रोज़ थोड़ा-थोड़ा पढ़कर और छूटा हुआ रिवीजन करके बनते हैं। तुम बिल्कुल सही ट्रैक पर हो! 🔥',
    'थकान लगे तो 5 मिनट पानी पीकर ब्रेक लो — फिर बस 1 सवाल हल करो। शुरू करते ही पढ़ाई में मन लग जाएगा! ✨'
  ];

  const DEFAULT_CARDS = [
    { tag: 'त्रिकोणमिति (Maths)', q: 'तीन मुख्य त्रिकोणमितीय सर्वसमिकाएँ कौन-सी हैं?', a: 'sin²θ + cos²θ = 1  |  1 + tan²θ = sec²θ  |  1 + cot²θ = cosec²θ' },
    { tag: 'द्विघात समीकरण (Maths)', q: 'श्रीधराचार्य सूत्र और विविक्तकर (D) क्या है?', a: 'x = [-b ± √(b² - 4ac)] / 2a  |  D = b² - 4ac (D = 0 ⇒ बराबर मूल)' },
    { tag: 'समांतर श्रेणी (Maths)', q: 'AP का n-वाँ पद और n पदों का योग (Sₙ) सूत्र?', a: 'aₙ = a + (n - 1)d  |  Sₙ = (n/2)[2a + (n - 1)d]' },
    { tag: 'क्षेत्रमिति (Maths)', q: 'बेलन, शंकु और गोले के आयतन का सूत्र?', a: 'बेलन = πr²h  |  शंकु = (1/3)πr²h  |  गोला = (4/3)πr³' },
    { tag: 'आवर्त वर्गीकरण (Chemistry)', q: 'आवर्त (बाएँ→दाएँ) और वर्ग (ऊपर→नीचे) में परमाणु त्रिज्या कैसे बदलती है?', a: 'आवर्त में बाएँ से दाएँ घटती है (नाभिकीय आवेश बढ़ने से)। वर्ग में ऊपर से नीचे बढ़ती है (नए कोश जुड़ने से)।' },
    { tag: 'संयोजकता (Chemistry)', q: 'बाहरी कोश के इलेक्ट्रॉनों से संयोजकता (Valency) कैसे निकालें?', a: '1 से 4 इलेक्ट्रॉन ⇒ संयोजकता वही। 5 से 8 इलेक्ट्रॉन ⇒ संयोजकता = (8 - बाहरी इलेक्ट्रॉन)।' }
  ];

  function makeDefaultSubjects() {
    const names = ['गणित (Maths)', 'विज्ञान (Science)', 'हिंदी (Hindi)', 'अंग्रेज़ी (English)', 'सामाजिक विज्ञान', 'संस्कृत / अन्य'];
    return names.map((nm, i) => ({
      id: 'sub_' + (i + 1),
      name: nm,
      examDate: '',
      pdfName: '',
      pdfExcerpt: '',
      chapters: []
    }));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (!Array.isArray(p.subjects) || !p.subjects.length) p.subjects = makeDefaultSubjects();
        if (!Array.isArray(p.revisions)) p.revisions = [];
        if (!Array.isArray(p.flashcards) || !p.flashcards.length) p.flashcards = DEFAULT_CARDS.slice();
        if (!Array.isArray(p.mistakes)) p.mistakes = [];
        if (!Array.isArray(p.chat) || !p.chat.length) p.chat = [];
        if (typeof p.focusSessions !== 'number') p.focusSessions = 0;
        return p;
      }
      // Graceful migration if user had data in V170/V171
      const oldRaw = localStorage.getItem(OLD_KEY);
      if (oldRaw) {
        const old = JSON.parse(oldRaw);
        const subs = makeDefaultSubjects();
        if (old.subject) subs[0].name = old.subject;
        if (old.examDate) subs[0].examDate = old.examDate;
        if (Array.isArray(old.tasks) && old.tasks.length) {
          subs[0].chapters = old.tasks.map((t, idx) => ({
            id: t.id || ('ch_' + idx),
            title: t.title,
            status: t.done ? 'done' : 'pending',
            totalQ: 0, readQ: 0, memorizedQ: 0,
            impQuestions: [], photos: [],
            dayAssigned: t.day || (idx + 1),
            dateAssigned: t.date || new Date().toISOString().slice(0, 10)
          }));
        }
        return {
          subjects: subs,
          activeSubjectId: subs[0].id,
          dailyHours: old.dailyHours || 4,
          revisions: Array.isArray(old.revisions) ? old.revisions : [],
          flashcards: Array.isArray(old.flashcards) && old.flashcards.length ? old.flashcards : DEFAULT_CARDS.slice(),
          mistakes: Array.isArray(old.mistakes) ? old.mistakes : [],
          focusSessions: old.focusSessions || 0,
          chat: Array.isArray(old.chat) && old.chat.length ? old.chat : [{
            role: 'ai',
            text: 'नमस्ते टॉपर! 🎓😁 अब तुम्हारे सभी 6 विषयों के लिए पूरा स्टडी सिस्टम तैयार है।\n\nहर विषय का PDF और पेपर डेट डालो — मैं रोज़ का टारगेट दूँगा, पूछूँगा कितने याद हुए, अभ्यास के मुख्य प्रश्नों की फ़ोटो लूँगा, और आधा, पूरा व छूटा सब कुछ रिवीजन में सँभालूँगा! 💪'
          }]
        };
      }
    } catch (_) {}

    const subs = makeDefaultSubjects();
    return {
      subjects: subs,
      activeSubjectId: subs[0].id,
      dailyHours: 4,
      revisions: [],
      flashcards: DEFAULT_CARDS.slice(),
      mistakes: [],
      focusSessions: 0,
      chat: [
        {
          role: 'ai',
          text: 'नमस्ते दोस्त! 🎓😁 मैं तुम्हारा पर्सनल स्टडी कोच हूँ — बिलकुल टेंशन मत लेना, हम मिलकर 6 विषयों की पूरी तैयारी आराम से करेंगे।\n\nसबसे पहले "📅 6 विषय" टैब में अपने विषयों की PDF व पेपर की तारीख डालो। फिर जैसे-जैसे पढ़ो, "🗣️ मेंटर" में आकर बताना कि कितना पढ़ा, कितने याद किए और अभ्यास के मुख्य प्रश्न कौन-से थे! 💪'
        }
      ]
    };
  }

  let state = loadState();
  let activeRevFilter = 'due';
  let ciSelectedStatus = 'half';
  let ciPendingPhoto = null;
  let chatPendingPhoto = null;

  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (_) {
      // Safe fallback: trim older chat photos if localStorage is near 5MB
      state.chat.forEach((m, i) => { if (i < state.chat.length - 4) m.img = ''; });
      try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (__) {}
    }
  }

  function escHtml(s) {
    return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }


  // ---- V186: Study Streak Tracker ----
  function touchStudyStreak() {
    const t = todayIso();
    if (!state.streak) state.streak = { count: 0, lastDate: '' };
    if (state.streak.lastDate === t) return;
    const yest = new Date(Date.now() - 86400000);
    const yIso = yest.getFullYear() + '-' + String(yest.getMonth() + 1).padStart(2, '0') + '-' + String(yest.getDate()).padStart(2, '0');
    state.streak.count = (state.streak.lastDate === yIso) ? ((state.streak.count || 0) + 1) : 1;
    state.streak.lastDate = t;
    saveState();
  }

  // ---- V186: 1-3-7 Day Spaced Repetition Date Calculator ----
  const SR_INTERVALS = [1, 3, 7];
  function addDaysIso(baseIso, days) {
    const d = baseIso ? new Date(baseIso + 'T00:00:00') : new Date();
    d.setDate(d.getDate() + days);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function srStageLabel(stage) {
    const st = Number(stage || 0);
    if (st >= 3) return '🏆 पक्का याद (Mastered)';
    return `📅 1-3-7 स्टेज ${st + 1}/3 (+${SR_INTERVALS[st]} दिन)`;
  }

  // ---- V186: Real AI API Bridge (Reads Main App's Configured Gemini / Groq / OpenRouter Keys!) ----
  function getActiveAiSlot() {
    try {
      const raw = localStorage.getItem('mini_agi_v9_state');
      if (!raw) return null;
      const appSt = JSON.parse(raw);
      const slots = Array.isArray(appSt && appSt.slots) ? appSt.slots : [];
      const activeId = appSt && appSt.activeSlotId;
      const active = slots.find(s => s && s.id === activeId && s.apiKey && String(s.apiKey).trim());
      if (active) return active;
      return slots.find(s => s && s.apiKey && String(s.apiKey).trim()) || null;
    } catch (_) { return null; }
  }

  function updateAiModeBadge() {
    const b = $('stAiModeBadge');
    if (!b) return;
    const slot = getActiveAiSlot();
    b.textContent = slot ? ('⚡ Real AI: ' + (slot.name || slot.type || 'Connected')) : '📴 Offline Coach (API Key डालें)';
  }

  async function callRealStudyAI(userText, photoDataUrl) {
    const slot = getActiveAiSlot();
    if (!slot || !slot.apiKey) return null;

    const sub = getActiveSubject();
    const chList = ((sub && sub.chapters) || []).map(c => c.title + ' [' + c.status + ']').slice(0, 10).join(', ');
    const excerpt = (sub && sub.pdfExcerpt) ? sub.pdfExcerpt.slice(0, 1200) : '';
    const sysPrompt =
      'You are Itachi AI Topper Study Coach — a warm, practical, direct Hindi/Hinglish study mentor for an Indian school student. ' +
      'Help them remember keywords, understand tough concepts, and prepare for board exams without lecturing. Keep answers crisp and structured.\n' +
      'Active Subject: ' + (sub ? sub.name : 'General') + (sub && sub.examDate ? (' (Exam: ' + sub.examDate + ')') : '') + '\n' +
      (chList ? ('Chapters: ' + chList + '\n') : '') +
      (excerpt ? ('Syllabus/PDF context:\n' + excerpt) : '');

    const key = String(slot.apiKey).trim();
    const type = String(slot.type || '').toLowerCase();

    try {
      if (type === 'gemini') {
        const model = (slot.model && String(slot.model).trim()) || 'gemini-2.0-flash';
        const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(key);
        const parts = [{ text: sysPrompt + '\n\nStudent: ' + (userText || 'Please explain this study photo and list important keywords.') }];
        if (photoDataUrl && photoDataUrl.startsWith('data:image/')) {
          const m = photoDataUrl.match(/^data:(image\/[a-z+]+);base64,(.+)$/i);
          if (m) parts.push({ inline_data: { mime_type: m[1], data: m[2] } });
        }
        const r = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ role: 'user', parts }] })
        });
        if (!r.ok) return null;
        const d = await r.json();
        const txt = d && d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts
          ? d.candidates[0].content.parts.map(p => p.text || '').join('\n').trim()
          : '';
        return txt || null;
      } else {
        // Groq / OpenRouter / OpenAI-compatible
        const endpoint = (slot.endpoint && String(slot.endpoint).trim()) ||
          (type === 'openrouter' ? 'https://openrouter.ai/api/v1/chat/completions' : 'https://api.groq.com/openai/v1/chat/completions');
        const model = (slot.model && String(slot.model).trim()) ||
          (type === 'openrouter' ? 'meta-llama/llama-3.3-70b-instruct:free' : 'llama-3.3-70b-versatile');
        const r = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: sysPrompt },
              { role: 'user', content: userText || 'मुझे इस पाठ के मुख्य कीवर्ड्स और आसान ट्रिक बताओ।' }
            ],
            temperature: 0.5,
            max_tokens: 550
          })
        });
        if (!r.ok) return null;
        const d = await r.json();
        const txt = d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content;
        return txt ? String(txt).trim() : null;
      }
    } catch (_) {
      return null;
    }
  }

  function daysUntil(dateStr) {
    if (!dateStr) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const target = new Date(dateStr + 'T00:00:00');
    return Math.ceil((target - today) / 86400000);
  }

  function celebrate(emojis, x, y) {
    /* Clean V180: no emoji burst clutter */
  }

  function speakHindi(text) {
    if (!$('stVoiceToggle')?.checked) return;
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text || '').replace(/[*#_`]/g, '').slice(0, 320));
      u.lang = 'hi-IN';
      u.rate = 1.02;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  function playChime() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = new AC();
      [523.25, 659.25, 783.99].forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f, ac.currentTime + i * 0.14);
        g.gain.setValueAtTime(0.12, ac.currentTime + i * 0.14);
        g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + i * 0.14 + 0.45);
        o.connect(g); g.connect(ac.destination);
        o.start(ac.currentTime + i * 0.14); o.stop(ac.currentTime + i * 0.14 + 0.5);
      });
    } catch (_) {}
  }

  function compressPhotoFile(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxSide = 560;
          let w = img.width, h = img.height;
          if (w > maxSide || h > maxSide) {
            const s = maxSide / Math.max(w, h);
            w = Math.round(w * s); h = Math.round(h * s);
          }
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL('image/jpeg', 0.62));
        };
        img.onerror = () => resolve(String(reader.result || '').slice(0, 100000));
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  function getActiveSubject() {
    return state.subjects.find(s => s.id === state.activeSubjectId) || state.subjects[0];
  }

  function switchMainTab(tabName) {
    document.querySelectorAll('.st-nav-tab').forEach(b => b.classList.toggle('active', b.getAttribute('data-tab') === tabName));
    document.querySelectorAll('.st-panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + tabName));
  }

  document.querySelectorAll('.st-nav-tab').forEach(btn => {
    btn.addEventListener('click', () => switchMainTab(btn.getAttribute('data-tab')));
  });

  // Supportive rotating quote + "मन नहीं लग रहा?" helper
  if ($('stSupportQuote')) {
    $('stSupportQuote').textContent = SUPPORT_QUOTES[new Date().getDate() % SUPPORT_QUOTES.length];
  }
  $('stLowMoodBtn')?.addEventListener('click', () => {
    switchMainTab('mentor');
    const msg = 'कोई बात नहीं दोस्त, ऐसा हर टॉपर के साथ होता है! 💙\n\nअभी पूरा पाठ या भारी किताब मत देखो — बस एक काम करो:\n1. "🎒 टूल्स" में जाओ और **5m शुरुआत** वाला छोटा टाइमर चलाओ।\n2. सिर्फ़ 1 छोटा सवाल या 2 फ़ॉर्मूले पढ़ो।\n3. 5 मिनट बाद अपने-आप मन लग जाएगा! और जो भी 1 चीज़ पढ़ो, आकर यहाँ बताना — मैं साथ हूँ! 💪😁';
    pushMentorMsg('ai', msg);
    celebrate(['💙', '🌟', '💪']);
  });

  // ---- Countdown Header (Shows Nearest Exam across all 6 subjects) ----
  function updateHeaderCountdown() {
    const el = $('stCountdown');
    if (!el) return;
    let nearest = null;
    state.subjects.forEach(s => {
      const d = daysUntil(s.examDate);
      if (d !== null && d >= 0) {
        if (!nearest || d < nearest.days) nearest = { name: s.name, days: d };
      }
    });
    if (!nearest) {
      el.textContent = `📚 ${state.subjects.length} विषय`;
    } else if (nearest.days === 0) {
      el.textContent = `🔥 आज ${nearest.name.slice(0, 10)} पेपर!`;
    } else {
      el.textContent = `⏳ ${nearest.days} दिन (${nearest.name.slice(0, 9)})`;
    }
  }

  // ---- Subject Strip & Editor ----
  function loadSubjectIntoEditor() {
    const sub = getActiveSubject();
    if (!sub) return;
    if ($('stSubject')) $('stSubject').value = sub.name || '';
    if ($('stExamDate')) $('stExamDate').value = sub.examDate || '';
    if ($('stDailyHours')) $('stDailyHours').value = state.dailyHours || 4;
    if ($('stChapters')) $('stChapters').value = (sub.chapters || []).map(c => c.title).join('\n');
    if ($('stPdfBtnLabel')) {
      $('stPdfBtnLabel').textContent = sub.pdfName ? ('📄 ' + sub.pdfName.slice(0, 18)) : '📎 PDF / TXT डालें';
    }
  }

  function saveCurrentSubjectFromEditor(silent) {
    const sub = getActiveSubject();
    if (!sub) return;
    const newName = ($('stSubject').value || '').trim() || sub.name;
    const newDate = $('stExamDate').value || '';
    const hours = Math.max(1, Number($('stDailyHours').value || 4));
    const lines = ($('stChapters').value || '').split('\n').map(s => s.trim()).filter(Boolean);

    sub.name = newName;
    sub.examDate = newDate;
    state.dailyHours = hours;

    // Preserve existing progress (status, readQ, memQ, photos, impQuestions) for chapters with matching titles!
    const oldMap = new Map((sub.chapters || []).map(c => [c.title, c]));
    sub.chapters = lines.map((title, idx) => {
      const prev = oldMap.get(title);
      if (prev) return prev;
      return {
        id: sub.id + '_ch_' + Date.now() + '_' + idx,
        title,
        status: 'pending',
        totalQ: 0,
        readQ: 0,
        memorizedQ: 0,
        impQuestions: [],
        photos: [],
        dayAssigned: idx + 1,
        dateAssigned: todayIso()
      };
    });

    saveState();
    if (!silent) {
      $('stPlanStatus').textContent = `✅ "${sub.name}" सेव हो गया (${sub.chapters.length} पाठ · पेपर: ${sub.examDate || 'तारीख नहीं डाली'})। अब दूसरा विषय चुनें या प्लान बनाएँ!`;
      celebrate(['💾', '✅']);
      renderAll();
    }
  }

  $('stSaveSubjectBtn')?.addEventListener('click', () => saveCurrentSubjectFromEditor(false));

  $('stAddSubjectBtn')?.addEventListener('click', () => {
    saveCurrentSubjectFromEditor(true);
    const n = state.subjects.length + 1;
    const sub = { id: 'sub_' + Date.now(), name: 'विषय ' + n, examDate: '', pdfName: '', pdfExcerpt: '', chapters: [] };
    state.subjects.push(sub);
    state.activeSubjectId = sub.id;
    saveState();
    renderAll();
    loadSubjectIntoEditor();
  });

  // ---- PDF / TXT Syllabus Extraction per Subject ----
  function extractChaptersFromText(text) {
    const lines = String(text || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const detected = [];
    for (const ln of lines) {
      if (/^(unit|chapter|अध्याय|पाठ|इकाई|lesson|\d+[\.\)])\s+/i.test(ln) && ln.length >= 4 && ln.length <= 120) {
        detected.push(ln);
      }
    }
    if (detected.length >= 2) return detected.slice(0, 24);
    return lines.filter(l => l.length >= 5 && l.length <= 95).slice(0, 15);
  }

  $('stPdfFile')?.addEventListener('change', async (ev) => {
    const file = ev.target && ev.target.files && ev.target.files[0];
    if (!file) return;
    const sub = getActiveSubject();
    if (!sub) return;
    const status = $('stPlanStatus');
    status.textContent = `📄 "${sub.name}" के लिए फ़ाइल पढ़ी जा रही है: ${file.name}...`;
    try {
      let fullText = '';
      if (file.name.toLowerCase().endsWith('.pdf')) {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
          const buf = await file.arrayBuffer();
          const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
          const maxPages = Math.min(pdf.numPages, 15);
          for (let p = 1; p <= maxPages; p++) {
            const page = await pdf.getPage(p);
            const content = await page.getTextContent();
            fullText += content.items.map(it => it.str).join(' ') + '\n';
          }
        }
      } else {
        fullText = await file.text();
      }
      sub.pdfName = file.name;
      sub.pdfExcerpt = fullText.slice(0, 4000);
      const chs = extractChaptersFromText(fullText);
      if (chs.length) {
        $('stChapters').value = chs.join('\n');
        saveCurrentSubjectFromEditor(true);
        status.textContent = `✅ "${sub.name}" में "${file.name}" से ${chs.length} पाठ जुड़ गए! अब पेपर की तारीख डालकर अगला विषय चुनें।`;
        celebrate(['📄', '✨']);
      } else {
        saveCurrentSubjectFromEditor(true);
        status.textContent = `✅ "${file.name}" अटैच हो गई (स्कैन्ड PDF होने पर नीचे मुख्य पाठ टाइप कर दें)।`;
      }
      renderAll();
      loadSubjectIntoEditor();
    } catch (_) {
      sub.pdfName = file.name;
      saveState();
      status.textContent = '⚠️ यह स्कैन्ड इमेज PDF हो सकती है — नीचे अपने पाठ लिखें या मेंटर में इसकी फ़ोटो 📸 भेजें।';
      loadSubjectIntoEditor();
    }
    ev.target.value = '';
  });

  // ---- Build Unified Daily Target Plan Across ALL 6 Subjects ----
  function buildAllSubjectsPlan() {
    saveCurrentSubjectFromEditor(true);
    const activeSubs = state.subjects.filter(s => (s.chapters || []).length > 0);
    if (!activeSubs.length) {
      $('stPlanStatus').textContent = '⚠️ कम से कम 1 विषय में PDF डालें या पाठ लिखें, फिर प्लान बनाएँ।';
      return;
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let totalChapters = 0;

    // Sort subjects by nearest exam date first so closest paper gets Day 1 priority!
    const sortedSubs = activeSubs.slice().sort((a, b) => {
      const da = daysUntil(a.examDate);
      const db = daysUntil(b.examDate);
      return (da === null ? 999 : da) - (db === null ? 999 : db);
    });

    sortedSubs.forEach((sub) => {
      const dLeft = daysUntil(sub.examDate);
      const usableDays = dLeft !== null && dLeft >= 2 ? Math.max(1, Math.floor(dLeft * 0.8)) : Math.max(3, Math.min(10, sub.chapters.length));
      sub.chapters.forEach((ch, idx) => {
        totalChapters++;
        const dayNum = (idx % usableDays) + 1;
        const dt = new Date(today.getTime() + (dayNum - 1) * 86400000);
        const y = dt.getFullYear(), m = String(dt.getMonth() + 1).padStart(2, '0'), d = String(dt.getDate()).padStart(2, '0');
        ch.dayAssigned = dayNum;
        ch.dateAssigned = `${y}-${m}-${d}`;
      });
    });

    syncEverythingToRevision(true);
    saveState();
    renderAll();
    celebrate(['🚀', '🎯', '🔥', '💯']);

    $('stPlanStatus').textContent = `🎉 सभी ${activeSubs.length} विषयों के ${totalChapters} पाठों का स्मार्ट डेली टारगेट प्लान तैयार है! ऊपर "🎯 आज का डेली टारगेट" देखें।`;
    const firstSub = sortedSubs[0];
    const firstCh = firstSub.chapters[0];
    pushMentorMsg('ai', `बहुत बढ़िया दोस्त! 🎉 मैंने तुम्हारे ${activeSubs.length} विषयों (${totalChapters} पाठ) का स्मार्ट डेली प्लान तैयार कर दिया है।\n\nसबसे पहले "${firstSub.name}" का पाठ "${firstCh.title}" शुरू करते हैं!\nजब इसे पढ़ लो, तो ऊपर "📝 पढ़ाई चेक-इन" में बताना: कितने प्रश्न पढ़े, कितने याद किए, और अभ्यास के मुख्य प्रश्नों की फ़ोटो 📸 भेजना! 💪`);
  }

  $('stBuildPlanBtn')?.addEventListener('click', buildAllSubjectsPlan);

  // ---- ALL-IN-ONE AUTO REVISION SYNC (Missed + Half + Completed + IMP Questions!) ----
  function syncEverythingToRevision(silent) {
    const todayStr = todayIso();
    const existingMap = new Map(state.revisions.map(r => [r.id, r]));
    const nextRevs = [];

    state.subjects.forEach(sub => {
      (sub.chapters || []).forEach(ch => {
        // 1. Half-done chapters -> Revision (Priority!)
        if (ch.status === 'half') {
          const rid = 'rev_half_' + ch.id;
          const prev = existingMap.get(rid);
          nextRevs.push({
            id: rid,
            subjectId: sub.id,
            subjectName: sub.name,
            chapterId: ch.id,
            title: ch.title,
            category: 'half',
            detail: `आधा तैयार · पढ़े: ${ch.readQ || 0}/${ch.totalQ || '?'} · याद: ${ch.memorizedQ || 0} (बाकी पूरा करना है)`,
            photos: ch.photos || [],
            impQuestions: ch.impQuestions || [],
            srStage: prev && typeof prev.srStage === 'number' ? prev.srStage : 0,
            nextReviewDate: prev && prev.nextReviewDate ? prev.nextReviewDate : todayStr,
            doneCount: prev ? prev.doneCount : 0,
            done: prev ? prev.done : false
          });
        }
        // 2. Completed chapters -> Spaced Revision so student never forgets!
        else if (ch.status === 'done') {
          const rid = 'rev_done_' + ch.id;
          const prev = existingMap.get(rid);
          nextRevs.push({
            id: rid,
            subjectId: sub.id,
            subjectName: sub.name,
            chapterId: ch.id,
            title: ch.title,
            category: 'completed',
            detail: `पूरा रेडी ✅ · याद: ${ch.memorizedQ || ch.totalQ || 'सब'} — पेपर से पहले तेज़ रिवीजन`,
            photos: ch.photos || [],
            impQuestions: ch.impQuestions || [],
            srStage: prev && typeof prev.srStage === 'number' ? prev.srStage : 0,
            nextReviewDate: prev && prev.nextReviewDate ? prev.nextReviewDate : todayStr,
            doneCount: prev ? prev.doneCount : 0,
            done: prev ? prev.done : false
          });
        }
        // 3. Pending chapters whose assigned date is today or earlier -> Missed Revision!
        else if (ch.status === 'pending' && ch.dateAssigned && ch.dateAssigned <= todayStr) {
          const rid = 'rev_miss_' + ch.id;
          const prev = existingMap.get(rid);
          nextRevs.push({
            id: rid,
            subjectId: sub.id,
            subjectName: sub.name,
            chapterId: ch.id,
            title: ch.title,
            category: 'missed',
            detail: `छूटा / आज का बाकी टारगेट (${ch.dateAssigned}) — आराम से कवर करें`,
            photos: ch.photos || [],
            impQuestions: ch.impQuestions || [],
            srStage: prev && typeof prev.srStage === 'number' ? prev.srStage : 0,
            nextReviewDate: prev && prev.nextReviewDate ? prev.nextReviewDate : todayStr,
            doneCount: prev ? prev.doneCount : 0,
            done: prev ? prev.done : false
          });
        }

        // 4. Every chapter's Important Exercise Questions -> IMP Revision item!
        if (Array.isArray(ch.impQuestions) && ch.impQuestions.length) {
          const rid = 'rev_imp_' + ch.id;
          const prev = existingMap.get(rid);
          nextRevs.push({
            id: rid,
            subjectId: sub.id,
            subjectName: sub.name,
            chapterId: ch.id,
            title: `⭐ मुख्य अभ्यास प्रश्न (${ch.impQuestions.length}): ${ch.title}`,
            category: 'imp',
            detail: 'अभ्यास के मुख्य चुने हुए प्रश्न',
            photos: ch.photos || [],
            impQuestions: ch.impQuestions,
            srStage: prev && typeof prev.srStage === 'number' ? prev.srStage : 0,
            nextReviewDate: prev && prev.nextReviewDate ? prev.nextReviewDate : todayStr,
            doneCount: prev ? prev.doneCount : 0,
            done: prev ? prev.done : false
          });
        }
      });
    });

    // Keep any Maths 5-Type manual revision items
    state.revisions.forEach(r => {
      if (String(r.id).startsWith('mrev_') || String(r.id).startsWith('kwrev_')) nextRevs.push(r);
    });

    state.revisions = nextRevs;
    saveState();
    if (!silent) {
      renderAll();
      celebrate(['🔁', '✅']);
      if ($('stPlanStatus')) $('stPlanStatus').textContent = `🔁 पूरा सिंक हो गया! आधा, पूरा, छूटा और मुख्य प्रश्न (${state.revisions.length} आइटम) रिवीजन हब में हैं।`;
    }
  }

  $('stSyncAllRevBtn')?.addEventListener('click', () => syncEverythingToRevision(false));
  $('stRevSyncBtn')?.addEventListener('click', () => syncEverythingToRevision(false));

  // ---- Open Guided Check-in directly for a specific chapter ----
  function openCheckInFor(subjectId, chapterId) {
    switchMainTab('mentor');
    populateCheckInSelectors(subjectId, chapterId);
    loadCheckInFields();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function populateCheckInSelectors(forceSubId, forceChId) {
    const subSel = $('stCiSubject');
    const chSel = $('stCiChapter');
    if (!subSel || !chSel) return;

    const curSubId = forceSubId || subSel.value || state.activeSubjectId;
    subSel.innerHTML = state.subjects.map(s => `<option value="${escHtml(s.id)}">${escHtml(s.name)}</option>`).join('');
    if (state.subjects.some(s => s.id === curSubId)) subSel.value = curSubId;

    const sub = state.subjects.find(s => s.id === subSel.value) || state.subjects[0];
    const chs = (sub && sub.chapters) || [];
    if (!chs.length) {
      chSel.innerHTML = '<option value="">(इस विषय में पहले पाठ जोड़ें)</option>';
    } else {
      chSel.innerHTML = chs.map(c => `<option value="${escHtml(c.id)}">${escHtml(c.title)}</option>`).join('');
      if (forceChId && chs.some(c => c.id === forceChId)) chSel.value = forceChId;
    }
  }

  function loadCheckInFields() {
    const sub = state.subjects.find(s => s.id === $('stCiSubject')?.value);
    const ch = sub && (sub.chapters || []).find(c => c.id === $('stCiChapter')?.value);
    if (!ch) return;
    $('stCiTotalQ').value = ch.totalQ || '';
    $('stCiReadQ').value = ch.readQ || '';
    $('stCiMemQ').value = ch.memorizedQ || '';
    $('stCiImpQ').value = (ch.impQuestions || []).join('\n');
    ciSelectedStatus = ch.status || 'half';
    syncCheckInStatusBtns();
  }

  function syncCheckInStatusBtns() {
    document.querySelectorAll('[data-cistatus]').forEach(b => {
      const on = b.getAttribute('data-cistatus') === ciSelectedStatus;
      b.style.borderColor = on ? 'var(--st-accent)' : '';
      b.style.background = on ? 'rgba(32,184,205,0.22)' : '';
    });
  }

  $('stCiSubject')?.addEventListener('change', () => { populateCheckInSelectors($('stCiSubject').value); loadCheckInFields(); });
  $('stCiChapter')?.addEventListener('change', loadCheckInFields);
  document.querySelectorAll('[data-cistatus]').forEach(b => {
    b.addEventListener('click', () => {
      ciSelectedStatus = b.getAttribute('data-cistatus');
      syncCheckInStatusBtns();
    });
  });

  $('stCiPhotoFile')?.addEventListener('change', async (ev) => {
    const f = ev.target && ev.target.files && ev.target.files[0];
    if (!f) return;
    const dataUrl = await compressPhotoFile(f);
    ciPendingPhoto = { name: f.name, dataUrl, ts: Date.now() };
    $('stCiPhotoLbl').textContent = '📸 जुड़ गई: ' + f.name.slice(0, 14);
    ev.target.value = '';
  });

  $('stCiSaveBtn')?.addEventListener('click', () => {
    const sub = state.subjects.find(s => s.id === $('stCiSubject')?.value);
    const ch = sub && (sub.chapters || []).find(c => c.id === $('stCiChapter')?.value);
    const fb = $('stCiFeedback');
    if (!sub || !ch) {
      if (fb) { fb.style.display = 'block'; fb.textContent = '⚠️ पहले "📅 6 विषय" टैब में जाकर इस विषय के पाठ जोड़ें।'; }
      return;
    }

    const totalQ = Math.max(0, Number($('stCiTotalQ').value || 0));
    const readQ = Math.max(0, Number($('stCiReadQ').value || 0));
    const memQ = Math.max(0, Number($('stCiMemQ').value || 0));
    const impLines = ($('stCiImpQ').value || '').split('\n').map(s => s.trim()).filter(Boolean);

    ch.totalQ = totalQ;
    ch.readQ = readQ;
    ch.memorizedQ = memQ;
    ch.status = ciSelectedStatus;
    ch.impQuestions = impLines;
    ch.lastStudiedAt = Date.now();
    if (ciPendingPhoto) {
      ch.photos = [ciPendingPhoto].concat(ch.photos || []).slice(0, 2);
    }

    // Auto-add important questions to flashcards too so student can practice!
    if (impLines.length) {
      impLines.slice(0, 3).forEach(qTxt => {
        if (!state.flashcards.some(fc => fc.q === qTxt)) {
          state.flashcards.unshift({
            tag: `⭐ IMP · ${sub.name}`,
            q: qTxt,
            a: `पाठ: ${ch.title} — बिना देखे मुख्य पॉइंट्स और फ़ॉर्मूला बोलकर दोहराएँ!`
          });
        }
      });
    }

    syncEverythingToRevision(true);
    saveState();
    renderAll();

    const statusHindi = ch.status === 'done' ? 'पूरा रेडी / खत्म ✅' : (ch.status === 'half' ? 'आधा तैयार 🌓' : 'बाकी ⏳');
    const photoAttached = ciPendingPhoto ? ciPendingPhoto.dataUrl : '';
    ciPendingPhoto = null;
    $('stCiPhotoLbl').textContent = '📸 अभ्यास के प्रश्नों की फ़ोटो भेजें';

    // Warm supportive feedback in Mentor Chat!
    const userSummary = `📝 चेक-इन (${sub.name} · ${ch.title}):\n• कुल प्रश्न: ${totalQ || '—'} | पढ़े: ${readQ} | याद किए: ${memQ}\n• स्थिति: ${statusHindi}${impLines.length ? '\n• मुख्य प्रश्न (' + impLines.length + '): ' + impLines.join('; ') : ''}`;
    pushMentorMsg('user', userSummary, photoAttached);

    let aiReply = '';
    if (ch.status === 'done') {
      celebrate(['🏆', '🎉', '🔥', '💯']);
      aiReply = `वाह चैंपियन! 🏆 "${ch.title}" पूरा रेडी हो गया (${memQ} प्रश्न पक्के याद)! मैंने इसे **पूरा रेडी रिवीजन** में भी डाल दिया है ताकि पेपर वाले दिन तक एक भी लाइन न भूलो।${impLines.length ? ' तुम्हारे ' + impLines.length + ' मुख्य अभ्यास प्रश्न भी सेव हो गए हैं!' : ''} अब थोड़ा पानी पियो और अगला छोटा टारगेट उठाओ! 😁`;
    } else if (ch.status === 'half') {
      celebrate(['💪', '🌟', '😁']);
      const rem = totalQ > memQ ? (totalQ - memQ) : 'बाकी';
      aiReply = `शाबाश दोस्त! 💪 आधा पाठ तैयार करना बहुत बढ़िया प्रगति है — बिल्कुल टेंशन मत लो। मैंने "${ch.title}" को **🌓 आधा तैयार रिवीजन** में डाल दिया है ताकि हम ${rem} बचे हुए प्रश्नों को अगली बार आसानी से पूरा कर लें।${photoAttached ? ' तुम्हारी अभ्यास फ़ोटो भी सेव हो गई है!' : ''}`;
    } else {
      aiReply = `कोई बात नहीं यार! शुरुआत करना ही सबसे बड़ी बात है। मैंने इसे रिवीजन में रख दिया है — बस 10 मिनट देकर पहले 2 मुख्य प्रश्न याद करो, फिर मुझे बताना! 💙`;
    }
    setTimeout(() => pushMentorMsg('ai', aiReply), 250);

    if (fb) {
      fb.style.display = 'block';
      fb.textContent = `✅ सेव हो गया! "${ch.title}" (${statusHindi}) और ${impLines.length} मुख्य प्रश्न रिवीजन हब में जुड़ गए।`;
    }
  });

  // ---- Render Plan, 6-Subject Strip, Overview & Revisions ----
  function renderSubjectsAndPlan() {
    updateHeaderCountdown();

    // 1. 6-Subject Strip
    const strip = $('stSubjStrip');
    if (strip) {
      strip.innerHTML = state.subjects.map((s, idx) => {
        const d = daysUntil(s.examDate);
        const dTxt = d === null ? 'डेट डालें' : (d < 0 ? 'हो गया' : (d === 0 ? 'आज!' : d + ' दिन'));
        const chCount = (s.chapters || []).length;
        return `
          <button type="button" class="st-subj-pill ${s.id === state.activeSubjectId ? 'active' : ''}" data-subid="${escHtml(s.id)}">
            <span class="st-subj-pill-name">${idx + 1}. ${escHtml(s.name)}</span>
            <span class="st-subj-pill-meta">${dTxt} · ${chCount} पाठ</span>
          </button>`;
      }).join('');
      strip.querySelectorAll('[data-subid]').forEach(btn => {
        btn.addEventListener('click', () => {
          saveCurrentSubjectFromEditor(true);
          state.activeSubjectId = btn.getAttribute('data-subid');
          saveState();
          renderSubjectsAndPlan();
          loadSubjectIntoEditor();
        });
      });
    }

    // 2. Overview Dashboard of all 6 subjects
    const ov = $('stOverviewGrid');
    if (ov) {
      ov.innerHTML = state.subjects.map(s => {
        const chs = s.chapters || [];
        const done = chs.filter(c => c.status === 'done').length;
        const half = chs.filter(c => c.status === 'half').length;
        const d = daysUntil(s.examDate);
        const urgent = d !== null && d >= 0 && d <= 3;
        const dLabel = d === null ? 'डेट नहीं' : (d === 0 ? '🔥 आज!' : (d < 0 ? 'पूरा' : `⏳ ${d} दिन`));
        return `
          <div class="st-ov-card ${urgent ? 'urgent' : ''}" data-ovsub="${escHtml(s.id)}">
            <div class="st-ov-head">
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(s.name)}</span>
              <span class="st-ov-days">${dLabel}</span>
            </div>
            <div class="st-ov-meta">${s.pdfName ? '📄 ' + escHtml(s.pdfName.slice(0, 18)) : '📎 PDF बाकी'}</div>
            <div class="st-ov-meta">✅ ${done} रेडी · 🌓 ${half} आधा · कुल ${chs.length} पाठ</div>
          </div>`;
      }).join('');
      ov.querySelectorAll('[data-ovsub]').forEach(card => {
        card.addEventListener('click', () => {
          saveCurrentSubjectFromEditor(true);
          state.activeSubjectId = card.getAttribute('data-ovsub');
          saveState();
          renderSubjectsAndPlan();
          loadSubjectIntoEditor();
          $('stSubject')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      });
    }

    // 3. Collect all chapters across all 6 subjects
    const allTasks = [];
    state.subjects.forEach(s => {
      (s.chapters || []).forEach(c => allTasks.push({ sub: s, ch: c }));
    });
    allTasks.sort((a, b) => (a.ch.dateAssigned || '9999').localeCompare(b.ch.dateAssigned || '9999'));

    const total = allTasks.length;
    const doneCnt = allTasks.filter(x => x.ch.status === 'done').length;
    const halfCnt = allTasks.filter(x => x.ch.status === 'half').length;
    const revCnt = state.revisions.filter(r => !r.done).length;
    const pct = total ? Math.round(((doneCnt + halfCnt * 0.5) / total) * 100) : 0;

    if ($('stStatDone')) $('stStatDone').textContent = String(doneCnt);
    if ($('stStatHalf')) $('stStatHalf').textContent = String(halfCnt);
    if ($('stStatRev')) $('stStatRev').textContent = String(revCnt);
    const dueTodayCnt = state.revisions.filter(r => !r.done && (!r.nextReviewDate || r.nextReviewDate <= todayIso())).length;
    if ($('stStatDue')) $('stStatDue').textContent = String(dueTodayCnt);
    if ($('stStatStreak')) $('stStatStreak').textContent = String((state.streak && state.streak.count) || 0) + '🔥';
    if ($('stProgPct')) $('stProgPct').textContent = pct + '%';
    if ($('stProgBar')) $('stProgBar').style.width = pct + '%';

    // 4. Today's Calm Priority List (max 4 non-done urgent items so student never feels overwhelmed!)
    const todayEl = $('stTodayList');
    const todayStr = todayIso();
    if (todayEl) {
      const pendingToday = allTasks.filter(x => x.ch.status !== 'done' && (!x.ch.dateAssigned || x.ch.dateAssigned <= todayStr));
      const focusSlice = (pendingToday.length ? pendingToday : allTasks.filter(x => x.ch.status !== 'done')).slice(0, 4);
      if (!focusSlice.length) {
        todayEl.innerHTML = total
          ? '<div class="st-status">🏆 कमाल कर दिया! सभी विषयों के टारगेट पूरे रेडी हैं — अब "🔁 रिवीजन" टैब में दोहराएँ!</div>'
          : '<div class="st-status">नीचे अपने 6 विषयों का PDF और पेपर डेट डालकर "🚀 सभी 6 विषयों का डेली प्लान बनाएँ" दबाएँ।</div>';
      } else {
        todayEl.innerHTML = focusSlice.map(({ sub, ch }) => `
          <div class="st-task ${ch.status === 'half' ? 'rev' : ''}">
            <div style="flex:1;min-width:0;">
              <div><span class="st-badge-sm ${ch.status === 'half' ? 'st-b-half' : 'st-b-imp'}">${escHtml(sub.name)}</span><strong>${escHtml(ch.title)}</strong></div>
              <div class="st-task-meta">${ch.status === 'half' ? '🌓 आधा तैयार (' + (ch.memorizedQ || 0) + '/' + (ch.totalQ || '?') + ' याद)' : '📌 आज का टारगेट'} ${ch.impQuestions && ch.impQuestions.length ? '· ⭐ ' + ch.impQuestions.length + ' मुख्य प्रश्न' : ''}</div>
            </div>
            <button type="button" class="st-mini-btn" data-checkin="${escHtml(sub.id)}::${escHtml(ch.id)}">📝 चेक-इन</button>
          </div>`).join('');
      }
    }

    // 5. Full Schedule List
    const listEl = $('stTaskList');
    if (listEl) {
      if (!total) {
        listEl.innerHTML = '<div class="st-status">अभी किसी विषय में पाठ नहीं जुड़े हैं। ऊपर PDF डालें या पाठ लिखें।</div>';
      } else {
        listEl.innerHTML = allTasks.map(({ sub, ch }) => {
          const stCls = ch.status === 'done' ? 'done' : (ch.status === 'half' ? 'rev' : '');
          const stBadge = ch.status === 'done'
            ? '<span class="st-badge-sm st-b-done">✅ पूरा रेडी</span>'
            : (ch.status === 'half' ? '<span class="st-badge-sm st-b-half">🌓 आधा</span>' : '<span class="st-badge-sm st-b-missed">⏳ बाकी</span>');
          return `
            <div class="st-task ${stCls}">
              <div style="flex:1;min-width:0;">
                <div>${stBadge}<strong>${escHtml(sub.name)}:</strong> ${escHtml(ch.title)}</div>
                <div class="st-task-meta">Day ${ch.dayAssigned || 1} (${escHtml(ch.dateAssigned || '')}) · पढ़े: ${ch.readQ || 0} · याद: ${ch.memorizedQ || 0}/${ch.totalQ || '?'} · ⭐ मुख्य: ${(ch.impQuestions || []).length}</div>
              </div>
              <div style="display:flex;flex-direction:column;gap:5px;">
                <button type="button" class="st-mini-btn" data-checkin="${escHtml(sub.id)}::${escHtml(ch.id)}">📝 रिपोर्ट</button>
                <button type="button" class="st-mini-btn" data-qcycle="${escHtml(sub.id)}::${escHtml(ch.id)}">${ch.status === 'done' ? '✅ रेडी' : (ch.status === 'half' ? '🌓 आधा' : '⬜ स्टेटस')}</button>
              </div>
            </div>`;
        }).join('');
      }
    }

    // Bind check-in & quick cycle buttons
    document.querySelectorAll('[data-checkin]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [sid, cid] = (btn.getAttribute('data-checkin') || '').split('::');
        openCheckInFor(sid, cid);
      });
    });
    document.querySelectorAll('[data-qcycle]').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        const [sid, cid] = (btn.getAttribute('data-qcycle') || '').split('::');
        const sub = state.subjects.find(s => s.id === sid);
        const ch = sub && sub.chapters.find(c => c.id === cid);
        if (!ch) return;
        ch.status = ch.status === 'pending' ? 'half' : (ch.status === 'half' ? 'done' : 'pending');
        syncEverythingToRevision(true);
        saveState();
        renderAll();
        if (ch.status === 'done') celebrate(['🎉', '✅', '🔥'], ev.clientX, ev.clientY);
      });
    });

    // 6. Render Revision Hub (with Category Filters + Photos + IMP Questions!)
    const revEl = $('stRevList');
    if (revEl) {
      const todayS = todayIso();
      const filtered = activeRevFilter === 'all'
        ? state.revisions
        : (activeRevFilter === 'due'
          ? state.revisions.filter(r => !r.done && (!r.nextReviewDate || r.nextReviewDate <= todayS))
          : state.revisions.filter(r => r.category === activeRevFilter));

      if (!filtered.length) {
        revEl.innerHTML = '<div class="st-status">इस फ़िल्टर में अभी कोई आइटम नहीं है। "🔄 सब सिंक करें" दबाएँ या पाठ चेक-इन करें!</div>';
      } else {
        revEl.innerHTML = filtered.map(r => {
          const badge = r.category === 'half'
            ? '<span class="st-badge-sm st-b-half">🌓 आधा तैयार</span>'
            : (r.category === 'completed'
              ? '<span class="st-badge-sm st-b-done">✅ पूरा रेडी (पक्का रिवीजन)</span>'
              : (r.category === 'imp'
                ? '<span class="st-badge-sm st-b-imp">⭐ मुख्य प्रश्न</span>'
                : '<span class="st-badge-sm st-b-missed">⚠️ छूटा हुआ</span>'));
          const impHtml = (r.impQuestions && r.impQuestions.length)
            ? `<ul class="st-imp-list">${r.impQuestions.map(q => `<li>${escHtml(q)}</li>`).join('')}</ul>`
            : '';
          const phHtml = (r.photos && r.photos.length)
            ? `<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;">${r.photos.map(ph => `<img class="st-photo-thumb" src="${ph.dataUrl}" alt="${escHtml(ph.name || 'Exercise photo')}" />`).join('')}</div>`
            : '';
          return `
            <div class="st-task ${r.done ? 'done' : 'rev'}" style="flex-direction:column;gap:7px;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;width:100%;">
                <div style="flex:1;">
                  <div>${badge}<strong>${escHtml(r.subjectName || r.subject || '')}:</strong> ${escHtml(r.title)}</div>
                  <div class="st-task-meta">${escHtml(r.detail || r.reason || '')} · ${srStageLabel(r.srStage)} · अगला: ${escHtml(r.nextReviewDate || todayIso())}</div>
                </div>
                <button type="button" class="st-mini-btn" data-revtick="${escHtml(r.id)}">${r.done ? '✅ रिवाइज़्ड' : '🎯 रिवाइज़ किया'}</button>
              </div>
              ${impHtml}
              ${phHtml}
            </div>`;
        }).join('');

        revEl.querySelectorAll('[data-revtick]').forEach(b => {
          b.addEventListener('click', (ev) => {
            const r = state.revisions.find(x => x.id === b.getAttribute('data-revtick'));
            if (!r) return;
            touchStudyStreak();
            r.doneCount = (r.doneCount || 0) + 1;
            const curStage = Number(r.srStage || 0);
            if (curStage < SR_INTERVALS.length) {
              const gap = SR_INTERVALS[curStage];
              r.srStage = curStage + 1;
              r.nextReviewDate = addDaysIso(todayIso(), gap);
              r.done = r.srStage >= SR_INTERVALS.length;
            } else {
              r.done = !r.done;
            }
            saveState();
            renderSubjectsAndPlan();
          });
        });
      }
    }
  }

  document.querySelectorAll('#stRevFilters [data-rf]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeRevFilter = btn.getAttribute('data-rf') || 'all';
      document.querySelectorAll('#stRevFilters [data-rf]').forEach(b => b.classList.toggle('active', b === btn));
      renderSubjectsAndPlan();
    });
  });

  // ---- Conversational Supportive Mentor Chat ----
  function pushMentorMsg(role, text, imgDataUrl) {
    state.chat.push({ role, text, img: imgDataUrl || '', ts: Date.now() });
    if (state.chat.length > 40) state.chat = state.chat.slice(-40);
    saveState();
    renderChat();
    if (role === 'ai') speakHindi(text);
  }

  function renderChat() {
    const box = $('stChatBox');
    if (!box) return;
    box.innerHTML = state.chat.map(m => `
      <div class="st-msg ${m.role}">
        <div>${escHtml(m.text)}</div>
        ${m.img ? `<img src="${m.img}" alt="Study photo" />` : ''}
      </div>`).join('');
    box.scrollTop = box.scrollHeight;
  }

  $('stChatPhoto')?.addEventListener('change', async (ev) => {
    const f = ev.target && ev.target.files && ev.target.files[0];
    if (!f) return;
    chatPendingPhoto = await compressPhotoFile(f);
    $('stPhotoName').textContent = f.name;
    $('stPhotoPreviewWrap').style.display = 'block';
    ev.target.value = '';
  });
  $('stClearPhotoBtn')?.addEventListener('click', () => {
    chatPendingPhoto = null;
    $('stPhotoPreviewWrap').style.display = 'none';
  });



  function generateMentorReply(userText, hasPhoto) {
    const raw = String(userText || '').trim();
    const low = raw.toLowerCase();
    const sub = getActiveSubject();
    const pendingCh = sub && (sub.chapters || []).find(c => c.status !== 'done');
    const curCh = pendingCh ? pendingCh.title : (sub ? sub.name : 'आज के पाठ');

    if (/^\[tg-(?:sticker|dyn3d|gif|noto|vgif):[^\]]+\]$/i.test(raw)) {
      const replies = [
        'हाहा बढ़िया स्टिकर है दोस्त! 😁 चलो अब इसी बढ़िया मूड में 1 छोटा सवाल या फ़ॉर्मूला भी पक्का कर लेते हैं! 🔥',
        'मज़ा आ गया! 🎉 ऐसे ही हँसते-हँसते पढ़ोगे तो सब जल्दी याद होगा। बताओ आज का कौन-सा पाठ शुरू करें? 📚'
      ];
      return replies[Math.floor(Math.random() * replies.length)];
    }
    if (hasPhoto) {
      return `📸 बढ़िया दोस्त! मैंने अभ्यास के प्रश्नों की फ़ोटो देख ली है।\n\nअब मुझे लिखकर बताओ — इस फ़ोटो में से **कौन-कौन से प्रश्न सबसे मुख्य (IMP)** लग रहे हैं? उन्हें ऊपर "📝 पढ़ाई चेक-इन" में लिख दो, मैं तुरंत तुम्हारे रिवीजन हब और फ्लैशकार्ड में सेव कर लूँगा! ⭐`;
    }
    const nums = raw.match(/\d+/g);
    if (nums && /(yaad|याद|padh|पढ़|question|प्रश्न|सवाल)/i.test(raw)) {
      return `बहुत अच्छे! 👏 तुमने जो बताया (${raw.slice(0, 60)}), उससे साफ़ है कि तुम मेहनत कर रहे हो।\n\nअब 2 छोटी बातें करो:\n1. क्या "${curCh}" **आधा तैयार** है या **पूरा रेडी/खत्म** हो गया?\n2. अभ्यास के जो 2-3 मुख्य प्रश्न हैं, उन्हें ऊपर चेक-इन बॉक्स में लिखकर सेव कर दो — मैं आधा और पूरा दोनों को रिवीजन में सेट कर दूँगा! 🔁`;
    }
    if (/(man nahi|मन नहीं|bore|thak|थक|dar|डर|stress)/i.test(low)) {
      return `अरे दोस्त, बिल्कुल टेंशन मत लो! 💙 पढ़ाई में कभी-कभी थकान आना नॉर्मल है।\n\nअभी बड़ी किताब बंद करो, पानी पियो, और सिर्फ़ **5 मिनट** के लिए 1 छोटा सवाल या फ़ॉर्मूला देखो। छोटा कदम उठाओगे तो अपने-आप कॉन्फ़िडेंस लौट आएगा — मैं तुम्हारे साथ हूँ! 🌟`;
    }
    if (/(ho gaya|khatam|ready|पूरा|खत्म|हो गया|याद हो गया)/i.test(low)) {
      celebrate(['🎉', '🏆', '💯']);
      return `कमाल कर दिया टॉपर! 🏆🔥 अब किताब बंद करके मुझे अपने शब्दों में इस पाठ का **1 मुख्य सूत्र या मुख्य उत्तर** लिखकर दिखाओ — ताकि पक्का हो जाए कि पेपर में नहीं भूलोगे!`;
    }
    return `बढ़िया! अभी हमारा फोकस "${curCh}" पर है। 📚\n\nमुझे बताओ:\n• आज इसमें तुमने कितना पढ़ा और कितने प्रश्न याद किए?\n• अभ्यास के मुख्य प्रश्न कौन-से थे? चाहो तो फ़ोटो 📸 भेजो या ऊपर चेक-इन फॉर्म में सेव करो!`;
  }

  async function sendMentorChat() {
    const inp = $('stChatInput');
    const txt = (inp.value || '').trim();
    const img = chatPendingPhoto;
    if (!txt && !img) return;
    touchStudyStreak();
    pushMentorMsg('user', txt || '📸 मैंने अभ्यास के प्रश्नों की फ़ोटो भेजी है।', img);
    inp.value = '';
    chatPendingPhoto = null;
    $('stPhotoPreviewWrap').style.display = 'none';

    const btn = $('stChatSendBtn');
    if (btn) { btn.disabled = true; btn.textContent = '...'; }
    const aiReply = await callRealStudyAI(txt, img);
    if (btn) { btn.disabled = false; btn.textContent = 'भेजें'; }
    pushMentorMsg('ai', aiReply || generateMentorReply(txt, Boolean(img)));
  }

  $('stChatSendBtn')?.addEventListener('click', sendMentorChat);
  $('stChatInput')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendMentorChat(); });

  $('stAskChapterBtn')?.addEventListener('click', () => {
    const sub = getActiveSubject();
    const ch = sub && (sub.chapters || []).find(c => c.status !== 'done');
    const title = ch ? `${sub.name} — "${ch.title}"` : 'आज की पढ़ाई';
    pushMentorMsg('ai', `चलो ${title} का चेक-इन करते हैं! 📖\n\n1. तुमने इसमें कितना पढ़ा और कितने प्रश्न पक्के याद किए?\n2. यह पाठ पूरा रेडी खत्म हो गया है या आधा बाकी है?\n3. अभ्यास के प्रश्नों की फ़ोटो 📸 भेजो और बताओ इनमें मुख्य (IMP) प्रश्न कौन-से थे!`);
  });
  $('stMemorizeDrillBtn')?.addEventListener('click', () => {
    pushMentorMsg('ai', `🧠 **3-Step टॉपर मेमोरी ड्रिल:**\n• स्टेप 1 (2 मिनट): अभी सिर्फ़ 1 मुख्य प्रश्न का उत्तर ध्यान से पढ़ो।\n• स्टेप 2 (1 मिनट): आँखें बंद करके उसके 3 कीवर्ड दोहराओ।\n• स्टेप 3 (टेस्ट): बिना देखे यहाँ लिखकर बताओ — मैं तुरंत चेक करूँगा! 💪`);
  });
  $('stDailyCheckBtn')?.addEventListener('click', () => {
    let total = 0, done = 0, half = 0, imp = 0;
    state.subjects.forEach(s => (s.chapters || []).forEach(c => {
      total++;
      if (c.status === 'done') done++;
      else if (c.status === 'half') half++;
      imp += (c.impQuestions || []).length;
    }));
    pushMentorMsg('ai', `📋 **तुम्हारे 6 विषयों की पूरी रिपोर्ट:**\n• कुल पाठ: ${total}\n• पूरे रेडी / खत्म ✅: ${done}\n• आधे तैयार 🌓: ${half}\n• सेव किए गए मुख्य प्रश्न ⭐: ${imp}\n• रिवीजन क्यू में कुल आइटम 🔁: ${state.revisions.length}\n\nबहुत बढ़िया चल रहे हो दोस्त — रोज़ ऐसे ही आगे बढ़ते रहो! 🔥`);
  });

  // ---- Complete 6-Topic Maths 5-Type Variation Trainer ----
  const MATHS_BANK = {
    trigonometry: [
      { type: 'Type 1 · Direct Formula (सीधा सवाल)', q: 'यदि sin θ = 3/5 हो, तो cos θ और tan θ का मान ज्ञात कीजिए।', hint: 'आधार = √(कर्ण² - लंब²)।', sol: 'लंब = 3, कर्ण = 5 ⇒ आधार = 4।\nअतः cos θ = 4/5 और tan θ = 3/4।' },
      { type: 'Type 2 · Twisted / Reverse (घुमाकर पूछा गया)', q: 'यदि 3 cot A = 4 हो, तो जाँच कीजिए कि (1 - tan²A)/(1 + tan²A) = cos²A - sin²A है या नहीं।', hint: 'cot A = 4/3 ⇒ tan A = 3/4, sin A = 3/5, cos A = 4/5 रखें।', sol: 'LHS = 7/25 और RHS = 7/25 ⇒ LHS = RHS (सत्य ✅)।' },
      { type: 'Type 3 · Word Problem (ऊँचाई और दूरी)', q: 'एक मीनार के पाद से 30 मीटर दूर बिंदु से शिखर का उन्नयन कोण 30° है। मीनार की ऊँचाई ज्ञात कीजिए।', hint: 'h / 30 = tan 30° = 1/√3।', sol: 'h = 30/√3 = 10√3 मीटर (≈ 17.32 m)।' },
      { type: 'Type 4 · Proof / Identity (सिद्ध करने वाला)', q: 'सिद्ध कीजिए: √((1 + sin A) / (1 - sin A)) = sec A + tan A', hint: 'अंश व हर में (1 + sin A) से गुणा करें और 1 - sin²A = cos²A रखें।', sol: 'LHS = (1 + sin A) / cos A = sec A + tan A = RHS।' },
      { type: 'Type 5 · Board Exam Trap (MCQ जाल)', q: '9 sec²A - 9 tan²A का मान क्या होगा? (A) 1  (B) 9  (C) 8  (D) 0', hint: '9 कॉमन लें और sec²A - tan²A = 1 लगाएँ।', sol: '9(sec²A - tan²A) = 9 × 1 = 9 (उत्तर: B)।' }
    ],
    quadratic: [
      { type: 'Type 1 · Direct Formula', q: 'गुणनखंड विधि से x² - 5x + 6 = 0 के मूल ज्ञात कीजिए।', hint: 'गुणा = 6, जोड़ = -5 ⇒ (-2, -3)।', sol: '(x - 2)(x - 3) = 0 ⇒ x = 2, 3।' },
      { type: 'Type 2 · Twisted (k का मान)', q: 'k के किस मान के लिए 2x² + kx + 3 = 0 के दो बराबर मूल होंगे?', hint: 'बराबर मूल के लिए D = b² - 4ac = 0।', sol: 'k² - 24 = 0 ⇒ k = ±2√6।' },
      { type: 'Type 3 · Word Problem', q: 'दो क्रमागत धनात्मक पूर्णांकों का गुणनफल 306 है। दोनों पूर्णांक ज्ञात कीजिए।', hint: 'x(x + 1) = 306।', sol: '(x + 18)(x - 17) = 0 ⇒ संख्याएँ 17 और 18।' },
      { type: 'Type 4 · Fractional Multi-Step', q: 'हल कीजिए: 1/(x + 4) - 1/(x - 7) = 11/30 (x ≠ -4, 7)', hint: 'LCM लेकर द्विघात समीकरण बनाएँ।', sol: 'x² - 3x + 2 = 0 ⇒ x = 1, 2।' },
      { type: 'Type 5 · Board Trap', q: '3x² - 2x + 1/3 = 0 के मूलों की प्रकृति क्या है?', hint: 'D = b² - 4ac निकालें।', sol: 'D = 4 - 4 = 0 ⇒ वास्तविक और बराबर मूल।' }
    ],
    ap: [
      { type: 'Type 1 · Direct Formula', q: 'AP: 2, 7, 12, ... का 10वाँ पद ज्ञात कीजिए।', hint: 'aₙ = a + (n-1)d।', sol: 'a₁₀ = 2 + 9(5) = 47।' },
      { type: 'Type 2 · Twisted / Reverse', q: 'AP: 3, 8, 13, 18, ... का कौन-सा पद 78 है?', hint: '78 = 3 + (n-1)5।', sol: 'n = 16वाँ पद।' },
      { type: 'Type 3 · Word Problem', q: 'तीन अंकों वाली कितनी संख्याएँ 7 से विभाज्य हैं?', hint: 'a = 105, l = 994, d = 7।', sol: 'n = 128 संख्याएँ।' },
      { type: 'Type 4 · Multi-Step', q: 'यदि किसी AP का 3रा पद 4 और 9वाँ पद -8 है, तो कौन-सा पद शून्य होगा?', hint: 'a+2d=4 और a+8d=-8 हल करें।', sol: 'd = -2, a = 8 ⇒ n = 5वाँ पद।' },
      { type: 'Type 5 · Board Trap', q: 'यदि aₙ = 3n + 5 है, तो सार्व अंतर (d) क्या होगा?', hint: 'n=1 और n=2 रखकर घटाएँ।', sol: 'a₁ = 8, a₂ = 11 ⇒ d = 3।' }
    ],
    linear: [
      { type: 'Type 1 · Direct (विलोपन विधि)', q: 'रैखिक समीकरण युग्म हल कीजिए: x + y = 14 और x - y = 4', hint: 'दोनों को जोड़ दें ताकि y कट जाए।', sol: '2x = 18 ⇒ x = 9, y = 5।' },
      { type: 'Type 2 · Twisted (k का मान)', q: 'k के किस मान के लिए kx + 3y = k - 3 और 12x + ky = k के अपरिमित रूप से अनेक हल होंगे?', hint: 'a₁/a₂ = b₁/b₂ = c₁/c₂ लगाएँ।', sol: 'k = 6।' },
      { type: 'Type 3 · Word Problem (आयु)', q: '5 वर्ष बाद जैकब की आयु उसके पुत्र से 3 गुनी होगी। 5 वर्ष पूर्व 7 गुनी थी। वर्तमान आयु ज्ञात करें।', hint: 'वर्तमान आयु x और y मानें।', sol: 'पुत्र = 10 वर्ष, जैकब = 40 वर्ष।' },
      { type: 'Type 4 · Multi-Step (नाव व धारा)', q: 'एक नाव अनुकूल 20 km जाने में 2 घंटे और प्रतिकूल 4 km जाने में 2 घंटे लेती है। शांत जल में चाल व धारा की चाल निकालें।', hint: 'x + y = 10 और x - y = 2।', sol: 'नाव = 6 km/h, धारा = 4 km/h।' },
      { type: 'Type 5 · Board Trap', q: 'यदि a₁/a₂ = b₁/b₂ ≠ c₁/c₂ हो, तो कितने हल होंगे?', hint: 'रेखाएँ समांतर (Parallel) होंगी।', sol: 'कोई हल नहीं (असंगत युग्म)।' }
    ],
    mensuration: [
      { type: 'Type 1 · Direct Formula', q: 'त्रिज्या 7 cm और ऊँचाई 10 cm वाले बेलन का आयतन ज्ञात कीजिए।', hint: 'V = πr²h।', sol: 'V = (22/7)×7×7×10 = 1540 cm³।' },
      { type: 'Type 2 · Twisted (पिघलाकर ढालना)', q: 'त्रिज्या 4.2 cm वाले गोले को पिघलाकर त्रिज्या 6 cm वाले बेलन में ढाला गया। ऊँचाई ज्ञात करें।', hint: '(4/3)πR³ = πr²h।', sol: 'h = 2.744 cm।' },
      { type: 'Type 3 · Word Problem', q: 'त्रिज्या 3.5 cm वाला शंकु उसी त्रिज्या के अर्धगोले पर रखा है, कुल ऊँचाई 15.5 cm है; पृष्ठीय क्षेत्रफल निकालें।', hint: 'h = 12 cm ⇒ l = 12.5 cm।', sol: 'CSA = πr(l + 2r) = 214.5 cm²।' },
      { type: 'Type 4 · Multi-Step (कैप्सूल)', q: 'दवा का कैप्सूल बेलन + 2 अर्धगोले का बना है, कुल लंबाई 14 mm व व्यास 5 mm है; पृष्ठीय क्षेत्रफल निकालें।', hint: 'r = 2.5 mm, h = 9 mm।', sol: 'Area = 2πr(h + 2r) = 220 mm²।' },
      { type: 'Type 5 · Board Trap (व्यास vs त्रिज्या)', q: 'व्यास 6 cm वाले गोले का आयतन π के पदों में कितना होगा?', hint: 'त्रिज्या r = 3 cm होगी।', sol: 'V = (4/3)π(3)³ = 36π cm³।' }
    ],
    probability: [
      { type: 'Type 1 · Direct (पासा)', q: 'एक पासे को फेंकने पर अभाज्य संख्या आने की प्रायिकता क्या होगी?', hint: 'अभाज्य = {2, 3, 5}।', sol: 'P = 3/6 = 1/2।' },
      { type: 'Type 2 · Twisted (ताश)', q: '52 पत्तों में से लाल रंग का बादशाह आने की प्रायिकता क्या है?', hint: 'लाल बादशाह = 2।', sol: 'P = 2/52 = 1/26।' },
      { type: 'Type 3 · Word Problem', q: 'थैले में 3 लाल और 5 काली गेंदें हैं। लाल न होने की प्रायिकता क्या है?', hint: 'काली गेंदें / कुल गेंदें।', sol: 'P = 5/8।' },
      { type: 'Type 4 · Multi-Step (दो सिक्के)', q: 'दो सिक्के उछालने पर कम से कम एक चित (Head) आने की प्रायिकता?', hint: '{HH, HT, TH} / 4।', sol: 'P = 3/4।' },
      { type: 'Type 5 · Board Trap', q: 'कौन-सी संख्या प्रायिकता नहीं हो सकती? (A) 2/3  (B) -1.5  (C) 15%  (D) 0.7', hint: '0 ≤ P(E) ≤ 1।', sol: '(B) -1.5 (प्रायिकता कभी ऋणात्मक नहीं होती)।' }
    ]
  };

  function generateCustomMathVars(topicName) {
    const t = String(topicName || 'Maths Concept').trim();
    return [
      { type: 'Type 1 · Direct Formula', q: `"${t}" के मूल सूत्र पर सीधा मान निकालने वाला सवाल हल करें।`, hint: 'पहले Given लिखें और सूत्र में मान रखें।', sol: 'सूत्र लिखें → मान रखें → सही इकाई के साथ उत्तर बॉक्स में लिखें।' },
      { type: 'Type 2 · Twisted / Reverse', q: `यदि "${t}" में अंतिम उत्तर दिया हो और बीच का अज्ञात मान (x या k) निकालना हो, तो कैसे हल करेंगे?`, hint: 'पक्षांतर (Transpose) करके अज्ञात चर को अकेला करें।', sol: 'दोनों पक्ष संतुलित करके x निकालें और वापस सूत्र में रखकर जाँच करें।' },
      { type: 'Type 3 · Word Problem', q: `"${t}" पर आधारित शब्द-समस्या को समीकरण में बदलकर हल करें।`, hint: 'हर वाक्य से एक गणितीय समीकरण बनाएँ।', sol: 'अज्ञात राशि x मानें → समीकरण बनाएँ → इकाई ज़रूर लिखें।' },
      { type: 'Type 4 · Proof / Multi-Step', q: `"${t}" में दो नियमों को मिलाकर LHS = RHS सिद्ध करें।`, hint: 'जटिल पक्ष (LHS) से शुरू करें और सरल रूप में तोड़ें।', sol: 'LHS को बुनियादी रूप में बदलें → कॉमन/सर्वसमिका लगाएँ → RHS पाएँ।' },
      { type: 'Type 5 · Board Exam Trap', q: `"${t}" के सवालों में छात्र सबसे ज़्यादा चिह्न (+/−) या इकाई की गलती कहाँ करते हैं?`, hint: 'वर्गमूल (±), ब्रैकेट के बाहर (−) और व्यास/त्रिज्या पर ध्यान दें।', sol: 'उत्तर के बाद 10 सेकंड में Sign (+/−) और Unit दोबारा चेक करें।' }
    ];
  }

  function renderMathVars() {
    const custom = ($('stCustomMathInp').value || '').trim();
    const key = $('stMathTopicSel').value;
    const items = custom ? generateCustomMathVars(custom) : (MATHS_BANK[key] || generateCustomMathVars(key));
    const el = $('stMathList');
    el.innerHTML = items.map((it, idx) => `
      <div class="st-var-card">
        <span class="st-var-badge">${escHtml(it.type)}</span>
        <div style="font-size:13.5px;font-weight:700;line-height:1.45;">${escHtml(it.q)}</div>
        <div style="font-size:12px;color:#94a3b8;">💡 <b>Hint:</b> ${escHtml(it.hint)}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="st-mini-btn" data-sol="${idx}">👁️ सॉल्यूशन देखें</button>
          <button type="button" class="st-mini-btn" data-mrev="${idx}">🔁 रिवीजन में डालें</button>
        </div>
        <div class="st-var-sol" id="stSol_${idx}">${escHtml(it.sol)}</div>
      </div>`).join('');
    el.querySelectorAll('[data-sol]').forEach(b => b.addEventListener('click', () => $('stSol_' + b.getAttribute('data-sol'))?.classList.toggle('open')));
    el.querySelectorAll('[data-mrev]').forEach(b => {
      b.addEventListener('click', () => {
        const it = items[Number(b.getAttribute('data-mrev'))];
        if (!it) return;
        state.revisions.unshift({
          id: 'mrev_' + Date.now(),
          subjectName: 'गणित (Maths)',
          title: `[${it.type}] ${it.q.slice(0, 75)}`,
          category: 'imp',
          detail: 'गणित प्रैक्टिस — दोबारा हल करें',
          doneCount: 0, done: false
        });
        saveState();
        renderSubjectsAndPlan();
        b.textContent = '✅ रिवीजन में जुड़ा';
      });
    });
  }
  $('stGenMathBtn')?.addEventListener('click', renderMathVars);
  $('stMathTopicSel')?.addEventListener('change', renderMathVars);

  // ---- Student Toolkit (Timer + 3D Flashcards + Formula Sheet + Mistake Diary) ----
  let timerSec = 25 * 60;
  let timerId = null;
  function fmtTime(s) { return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  function syncTimerUI() {
    if ($('stTimerDisplay')) $('stTimerDisplay').textContent = fmtTime(Math.max(0, timerSec));
    if ($('stTimerStartBtn')) $('stTimerStartBtn').textContent = timerId ? '⏸ रोकें' : '▶ शुरू करें';
    if ($('stSessionBadge')) $('stSessionBadge').textContent = `🔥 ${state.focusSessions || 0} सेशन पूरे`;
  }
  function setTimerPreset(mins, label) {
    if (timerId) { clearInterval(timerId); timerId = null; }
    timerSec = mins * 60;
    if ($('stTimerLabel')) $('stTimerLabel').textContent = label;
    syncTimerUI();
  }
  $('stTimerStartBtn')?.addEventListener('click', () => {
    if (timerId) { clearInterval(timerId); timerId = null; syncTimerUI(); return; }
    timerId = setInterval(() => {
      timerSec--;
      if (timerSec <= 0) {
        clearInterval(timerId); timerId = null; timerSec = 25 * 60;
        state.focusSessions = (state.focusSessions || 0) + 1;
        saveState(); playChime(); celebrate(['🏆', '🔥', '🎉', '💯']);
      }
      syncTimerUI();
    }, 1000);
    syncTimerUI();
  });
  $('stTimer5Btn')?.addEventListener('click', () => setTimerPreset(5, '5 मिनट आसान शुरुआत (मन लगाने के लिए)'));
  $('stTimer25Btn')?.addEventListener('click', () => setTimerPreset(25, '25 मिनट पोमोडोरो फोकस मोड'));
  $('stTimer50Btn')?.addEventListener('click', () => setTimerPreset(50, '50 मिनट मैराथन लेक्चर / प्रैक्टिस मोड'));

  let fcIdx = 0;
  function renderFlashcardAndFormulas() {
    const cards = state.flashcards && state.flashcards.length ? state.flashcards : DEFAULT_CARDS;
    const item = cards[fcIdx % cards.length];
    if ($('stFcCounter')) $('stFcCounter').textContent = `${(fcIdx % cards.length) + 1} / ${cards.length}`;
    if ($('stFcFront')) {
      $('stFcFront').innerHTML = `<div style="font-size:11px;color:var(--st-accent);font-weight:800;margin-bottom:6px;">${escHtml(item.tag || 'Flashcard')}</div><div style="font-size:14.5px;font-weight:700;line-height:1.45;">${escHtml(item.q)}</div><div style="font-size:11px;opacity:0.65;margin-top:10px;">👆 जवाब देखने के लिए टैप करें</div>`;
    }
    if ($('stFcBack')) {
      $('stFcBack').innerHTML = `<div style="font-size:11px;color:#4ade80;font-weight:800;margin-bottom:6px;">✅ सही उत्तर / सूत्र</div><div style="font-size:14px;font-weight:700;line-height:1.5;">${escHtml(item.a)}</div>`;
    }
    const fEl = $('stFormulaList');
    if (fEl) {
      fEl.innerHTML = cards.slice(0, 12).map(c => `
        <div class="st-task" style="flex-direction:column;gap:4px;">
          <div style="font-size:11px;color:var(--st-accent);font-weight:800;">${escHtml(c.tag || 'Formula')}</div>
          <div style="font-size:13px;font-weight:700;">${escHtml(c.q)}</div>
          <div style="font-size:12.5px;opacity:0.88;">${escHtml(c.a)}</div>
        </div>`).join('');
    }
  }
  $('stFcScene')?.addEventListener('click', () => $('stFcCard')?.classList.toggle('flipped'));
  $('stFcPrevBtn')?.addEventListener('click', () => { fcIdx = (fcIdx - 1 + state.flashcards.length) % state.flashcards.length; $('stFcCard')?.classList.remove('flipped'); renderFlashcardAndFormulas(); });
  $('stFcNextBtn')?.addEventListener('click', () => { fcIdx = (fcIdx + 1) % state.flashcards.length; $('stFcCard')?.classList.remove('flipped'); renderFlashcardAndFormulas(); });
  $('stFcKnowBtn')?.addEventListener('click', (ev) => { celebrate(['✅', '🧠', '😁'], ev.clientX, ev.clientY); fcIdx = (fcIdx + 1) % state.flashcards.length; $('stFcCard')?.classList.remove('flipped'); renderFlashcardAndFormulas(); });
  $('stFcAddBtn')?.addEventListener('click', () => {
    const q = ($('stFcNewQ')?.value || '').trim(), a = ($('stFcNewA')?.value || '').trim();
    if (!q || !a) return;
    state.flashcards.unshift({ tag: getActiveSubject()?.name || 'My Note', q, a });
    $('stFcNewQ').value = ''; $('stFcNewA').value = '';
    fcIdx = 0; saveState(); $('stFcCard')?.classList.remove('flipped'); renderFlashcardAndFormulas(); celebrate(['🃏', '✨']);
  });

  function renderMistakes() {
    const el = $('stMistakeList');
    if (!el) return;
    if (!state.mistakes.length) {
      el.innerHTML = '<div class="st-status">अभी गलती डायरी खाली है। जो सवाल या नियम बार-बार भूलो, यहाँ सेव करो।</div>';
      return;
    }
    el.innerHTML = state.mistakes.map((m, idx) => `
      <div class="st-task">
        <div style="flex:1;font-size:13px;">• ${escHtml(typeof m === 'string' ? m : m.text)}</div>
        <button type="button" class="st-mini-btn" data-mdel="${idx}">✅ सुधर गई</button>
      </div>`).join('');
    el.querySelectorAll('[data-mdel]').forEach(b => {
      b.addEventListener('click', (ev) => {
        state.mistakes.splice(Number(b.getAttribute('data-mdel')), 1);
        saveState(); renderMistakes(); celebrate(['✅', '🔥'], ev.clientX, ev.clientY);
      });
    });
  }
  $('stMistakeAddBtn')?.addEventListener('click', () => {
    const inp = $('stMistakeInp'); const v = (inp.value || '').trim();
    if (!v) return;
    state.mistakes.unshift(v); inp.value = ''; saveState(); renderMistakes();
  });


  // ---- V186: BLIND KEYWORD ACTIVE RECALL TEST ENGINE ----
  let activeKeywords = [];

  function parseKeywordList(raw) {
    return String(raw || '')
      .split(/[,\n;|•]+/)
      .map(s => s.trim())
      .filter(s => s.length >= 2)
      .slice(0, 25);
  }

  $('stKwExtractBtn')?.addEventListener('click', async () => {
    const sub = getActiveSubject();
    const chs = (sub && sub.chapters) || [];
    const curCh = chs.find(c => c.status !== 'done') || chs[0];
    const sourceText = [
      curCh ? curCh.title : '',
      curCh && curCh.impQuestions ? curCh.impQuestions.join(' ') : '',
      sub && sub.pdfExcerpt ? sub.pdfExcerpt.slice(0, 1200) : ''
    ].join(' ').trim();

    if (!sourceText) {
      $('stKwSource').value = 'आवर्त नियम, परमाणु क्रमांक, संयोजकता, परमाणु त्रिज्या, धातु गुण, अधातु गुण';
      if ($('stKwScoreBadge')) $('stKwScoreBadge').textContent = 'सैंपल कीवर्ड्स लोड';
      return;
    }

    // Try Real AI keyword extraction first; fallback to clean local keyword extractor
    if ($('stKwScoreBadge')) $('stKwScoreBadge').textContent = '⏳ कीवर्ड्स निकाल रहे हैं...';
    const aiKw = await callRealStudyAI('इन नोट्स/चैप्टर से परीक्षा में लिखने लायक 8 सबसे मुख्य कीवर्ड्स सिर्फ़ कॉमा से अलग करके दो (कोई और टेक्स्ट नहीं): ' + sourceText.slice(0, 900), '');
    if (aiKw) {
      const cleaned = parseKeywordList(aiKw.replace(/[*#\-•\d\.]/g, '')).slice(0, 10);
      if (cleaned.length >= 3) {
        $('stKwSource').value = cleaned.join(', ');
        if ($('stKwScoreBadge')) $('stKwScoreBadge').textContent = '⚡ AI से ' + cleaned.length + ' कीवर्ड्स निकले';
        return;
      }
    }
    // Local fallback extractor
    const stop = new Set(['the','and','for','with','that','this','from','chapter','unit','पाठ','और','के','की','का','में','से','को','है','हैं','क्या','कैसे']);
    const words = sourceText.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w.length >= 4 && !stop.has(w.toLowerCase()));
    const uniq = [];
    words.forEach(w => { if (!uniq.includes(w) && uniq.length < 10) uniq.push(w); });
    $('stKwSource').value = uniq.length ? uniq.join(', ') : 'फ़ॉर्मूला, परिभाषा, नियम, उदाहरण, इकाई';
    if ($('stKwScoreBadge')) $('stKwScoreBadge').textContent = uniq.length + ' कीवर्ड्स तैयार';
  });

  $('stKwStartBtn')?.addEventListener('click', () => {
    const list = parseKeywordList($('stKwSource')?.value);
    if (list.length < 2) {
      if ($('stKwScoreBadge')) $('stKwScoreBadge').textContent = '⚠️ कम से कम 2 कीवर्ड लिखें';
      return;
    }
    activeKeywords = list;
    $('stKwSetupBox').style.display = 'none';
    $('stKwTestBox').style.display = 'flex';
    $('stKwResultBox').style.display = 'none';
    $('stKwAnswer').value = '';
    $('stKwPromptMsg').textContent = `🙈 कुल ${list.length} कीवर्ड्स छुपा दिए गए हैं! अब बिना देखे जितने याद हैं, कॉमा या नई लाइन में लिखें:`;
    $('stKwAnswer').focus();
  });

  $('stKwCancelBtn')?.addEventListener('click', () => {
    $('stKwTestBox').style.display = 'none';
    $('stKwSetupBox').style.display = 'flex';
  });

  $('stKwCheckBtn')?.addEventListener('click', () => {
    const ansRaw = ($('stKwAnswer')?.value || '').toLowerCase();
    if (!activeKeywords.length) return;
    touchStudyStreak();

    const matched = [];
    const missed = [];
    activeKeywords.forEach(kw => {
      const kLow = kw.toLowerCase();
      if (ansRaw.includes(kLow) || (window.ItachiStudyFuzzy && window.ItachiStudyFuzzy(ansRaw, kLow))) matched.push(kw);
      else missed.push(kw);
    });

    const pct = Math.round((matched.length / activeKeywords.length) * 100);
    if ($('stKwScoreBadge')) $('stKwScoreBadge').textContent = `स्कोर: ${matched.length}/${activeKeywords.length} (${pct}%)`;

    // Push missed keywords automatically into 1-3-7 Day Spaced Repetition Queue!
    if (missed.length) {
      const sub = getActiveSubject();
      state.revisions.unshift({
        id: 'kwrev_' + Date.now(),
        subjectName: sub ? sub.name : 'कीवर्ड रिकॉल',
        title: '🧠 छूटे कीवर्ड्स: ' + missed.join(', '),
        category: 'missed',
        detail: `ब्लाइंड टेस्ट में ${missed.length} कीवर्ड भूले (स्कोर ${pct}%) — 1-3-7 दिन में दोहराएँ`,
        impQuestions: missed,
        srStage: 0,
        nextReviewDate: todayIso(),
        doneCount: 0,
        done: false
      });
      saveState();
      renderSubjectsAndPlan();
    }

    const resBox = $('stKwResultBox');
    resBox.style.display = 'flex';
    resBox.innerHTML =
      `<div><strong>🎯 स्कोर: ${matched.length}/${activeKeywords.length} (${pct}%)</strong></div>` +
      (matched.length ? `<div style="color:#86efac;">✅ सही याद आए: ${escHtml(matched.join(', '))}</div>` : '') +
      (missed.length ? `<div style="color:#fca5a5;">❌ भूल गए (1-3-7 रिवीजन में जुड़ गए): ${escHtml(missed.join(', '))}</div>` : '<div style="color:#86efac;">🏆 कमाल! एक भी कीवर्ड नहीं भूला!</div>');

    $('stKwTestBox').style.display = 'none';
    $('stKwSetupBox').style.display = 'flex';
  });

  // ---- V186: AUTO-GENERATE FLASHCARDS FROM CHAPTERS / PDF ----
  $('stFcAutoBtn')?.addEventListener('click', async () => {
    const sub = getActiveSubject();
    if (!sub) return;
    const btn = $('stFcAutoBtn');
    if (btn) { btn.disabled = true; btn.textContent = '⏳ बना रहे हैं...'; }

    let added = 0;
    // 1. Add from IMP questions & chapters locally
    (sub.chapters || []).forEach(ch => {
      (ch.impQuestions || []).forEach(q => {
        if (!state.flashcards.some(fc => fc.q === q)) {
          state.flashcards.unshift({ tag: sub.name + ' · IMP', q, a: 'पाठ: ' + ch.title + ' — मुख्य कीवर्ड्स बिना देखे दोहराएँ।' });
          added++;
        }
      });
    });

    // 2. If Real AI is connected and PDF/chapters exist, generate 4 real Q&A flashcards!
    const ctx = (sub.pdfExcerpt || (sub.chapters || []).map(c => c.title).join(', ')).slice(0, 1000);
    if (ctx && getActiveAiSlot()) {
      const aiTxt = await callRealStudyAI('इस सिलेबस से 4 छोटे बोर्ड-एग्ज़ाम फ्लैशकार्ड बनाओ। हर लाइन इस फ़ॉर्मेट में हो: Q: सवाल | A: छोटा उत्तर\n' + ctx, '');
      if (aiTxt) {
        aiTxt.split('\n').forEach(ln => {
          const m = ln.match(/Q:\s*(.+?)\s*\|\s*A:\s*(.+)/i);
          if (m && m[1] && m[2]) {
            state.flashcards.unshift({ tag: '⚡ AI · ' + sub.name, q: m[1].trim(), a: m[2].trim() });
            added++;
          }
        });
      }
    }

    if (btn) { btn.disabled = false; btn.textContent = added ? `✅ ${added} कार्ड जुड़ गए!` : '⚡ पाठ/PDF से ऑटो-कार्ड बनाएँ'; }
    if (added) {
      fcIdx = 0;
      saveState();
      renderFlashcardAndFormulas();
    }
  });

  function renderAll() {
    renderSubjectsAndPlan();
    populateCheckInSelectors();
    loadCheckInFields();
    renderChat();
    syncTimerUI();
    renderFlashcardAndFormulas();
    renderMistakes();
    updateAiModeBadge();
  }

  loadSubjectIntoEditor();
  renderAll();
  renderMathVars();
try { window.ItachiStudy = { get state() { return state; }, saveState: saveState, render: renderAll, todayIso: todayIso, touch: touchStudyStreak }; } catch (_) {}
})();
