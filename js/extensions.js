(function initPersonasAndDiagramStudio() {
      // 1. Custom Personas & Prompt Templates
      const DEFAULT_PERSONAS = [
        { id: 'default', name: 'Default Itachi', sub: 'Balanced & Direct', prompt: '' },
        { id: 'chem', name: 'Chemistry Tutor', sub: 'Hindi · Exam Focus', prompt: 'Act as a sharp Indian Chemistry exam tutor. Explain concepts clearly in simple Hindi/Hinglish with formulas, periodic trends, and 2 quick revision questions.' },
        { id: 'code', name: 'Code Architect', sub: 'Clean & Bug-Free', prompt: 'Act as a senior software engineer. Give clean, minimal, bug-free production code with edge cases handled and zero fluff.' },
        { id: 'story', name: 'Anime Story Editor', sub: 'Cinematic Lore', prompt: 'Act as an anime & donghua story director. Keep character voices authentic, pacing cinematic, and continuity tight.' },
        { id: 'fact', name: 'Strict Fact-Checker', sub: 'Zero Guesswork', prompt: 'Be strictly factual. Never guess or invent numbers, specs, or URLs. If unsure, state it clearly in one line.' },
        { id: 'quick', name: 'Quick Hinglish', sub: 'Short & Crisp', prompt: 'Reply in short, crisp, natural Hinglish bullet points. Maximum 5 lines unless asked for detail.' }
      ];

      function getAllPersonas() {
        const custom = Array.isArray(state?.customPersonas) ? state.customPersonas : [];
        return [...DEFAULT_PERSONAS, ...custom];
      }

      window.getActivePersonaPrompt = function() {
        const pid = state?.activePersonaId || 'default';
        const found = getAllPersonas().find(p => p.id === pid);
        return (found && found.prompt) ? ('\n\n[ACTIVE PERSONA - ' + found.name + ']: ' + found.prompt) : '';
      };

      function renderPersonasUI() {
        const grid = document.getElementById('personaGridList');
        const badge = document.getElementById('personaActiveBadge');
        if (!grid) return;
        const activeId = state?.activePersonaId || 'default';
        const list = getAllPersonas();
        const activeObj = list.find(p => p.id === activeId) || list[0];
        if (badge) badge.textContent = activeObj.name;
        grid.innerHTML = '';
        list.forEach(p => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'mode-card' + (p.id === activeId ? ' selected' : '');
          btn.innerHTML = '<span class="mode-card-title">' + escapeHtml(p.name) + '</span><span class="mode-card-tag">' + escapeHtml(p.sub || 'Custom') + '</span>';
          btn.addEventListener('click', () => {
            state.activePersonaId = p.id;
            saveState();
            renderPersonasUI();
            if (typeof showToast === 'function') showToast('Persona: ' + p.name);
          });
          grid.appendChild(btn);
        });
      }

      document.getElementById('saveCustomPersonaBtn')?.addEventListener('click', () => {
        const nameEl = document.getElementById('customPersonaName');
        const promptEl = document.getElementById('customPersonaPrompt');
        const name = (nameEl?.value || '').trim();
        const prompt = (promptEl?.value || '').trim();
        if (!name || !prompt) return showToast('Enter both Persona name & instruction');
        state.customPersonas = Array.isArray(state.customPersonas) ? state.customPersonas : [];
        const id = 'cp_' + Date.now();
        state.customPersonas.push({ id, name: name.slice(0, 28), sub: 'Custom', prompt: prompt.slice(0, 600) });
        state.activePersonaId = id;
        saveState();
        if (nameEl) nameEl.value = '';
        if (promptEl) promptEl.value = '';
        renderPersonasUI();
        showToast('Saved & activated: ' + name);
      });

      document.getElementById('closeMgSheet')?.addEventListener('click', () => {
        document.getElementById('mgSheet')?.classList.remove('open');
      });
      document.getElementById('openReBtn')?.addEventListener('click', () => {
        document.getElementById('mgSheet')?.classList.remove('open');
        document.getElementById('reSheet')?.classList.add('open');
      });
      renderPersonasUI();

      // 2. Live Diagram & Chart Studio (Pure Offline SVG)
      let _lastSvgStr = '';
      function buildDiagramSvg(type, raw) {
        const esc = (s) => String(s || '').replace(/[&<>"]/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[m]));
        const text = String(raw || '').trim();
        if (type === 'bar') {
          const rows = text.split(/[\n,]+/).map(r => r.split(':')).filter(p => p.length >= 2).map(p => ({ k: p[0].trim().slice(0, 14), v: Math.max(0, parseFloat(p[1]) || 0) }));
          if (!rows.length) return '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="80"><text x="160" y="45" fill="#9aa0a6" text-anchor="middle" font-family="sans-serif" font-size="13">Format: Math: 92, Chem: 88, Phy: 81</text></svg>';
          const maxV = Math.max(1, ...rows.map(r => r.v));
          const W = Math.max(320, rows.length * 68 + 40), H = 200;
          const bars = rows.map((r, i) => {
            const bh = Math.round((r.v / maxV) * 120);
            const x = 28 + i * 64, y = 152 - bh;
            return `<rect x="${x}" y="${y}" width="38" height="${bh}" rx="7" fill="#60a5fa"/><text x="${x+19}" y="${y-6}" fill="#f4f5f7" font-size="11" text-anchor="middle" font-family="sans-serif">${r.v}</text><text x="${x+19}" y="172" fill="#9aa0a6" font-size="11" text-anchor="middle" font-family="sans-serif">${esc(r.k)}</text>`;
          }).join('');
          return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" rx="12" fill="#0d0d13"/><line x1="20" y1="152" x2="${W-20}" y2="152" stroke="#334155" stroke-width="1.5"/>${bars}</svg>`;
        }
        if (type === 'mind') {
          const parts = text.split(':');
          const center = (parts[0] || 'Topic').trim().slice(0, 18);
          const branches = (parts[1] || 'Point 1, Point 2, Point 3, Point 4').split(/[,|\n]+/).map(s => s.trim()).filter(Boolean).slice(0, 6);
          const W = 380, H = 240, cx = 190, cy = 120;
          const nodes = branches.map((b, i) => {
            const ang = (i / branches.length) * Math.PI * 2 - Math.PI / 2;
            const nx = Math.round(cx + Math.cos(ang) * 125), ny = Math.round(cy + Math.sin(ang) * 82);
            return `<line x1="${cx}" y1="${cy}" x2="${nx}" y2="${ny}" stroke="#475569" stroke-width="2"/><rect x="${nx-46}" y="${ny-16}" width="92" height="32" rx="10" fill="#1e293b" stroke="#60a5fa"/><text x="${nx}" y="${ny+4}" fill="#f4f5f7" font-size="11" text-anchor="middle" font-family="sans-serif">${esc(b.slice(0,14))}</text>`;
          }).join('');
          return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" rx="12" fill="#0d0d13"/>${nodes}<circle cx="${cx}" cy="${cy}" r="36" fill="#dc2626"/><text x="${cx}" y="${cy+4}" fill="#ffffff" font-size="12" font-weight="700" text-anchor="middle" font-family="sans-serif">${esc(center)}</text></svg>`;
        }
        // Default: Flowchart
        const steps = text.split(/->|→|\n/).map(s => s.trim()).filter(Boolean).slice(0, 7);
        const W = Math.max(320, steps.length * 108 + 24), H = 110;
        const items = steps.map((st, i) => {
          const x = 16 + i * 108;
          const arrow = i < steps.length - 1 ? `<line x1="${x+88}" y1="55" x2="${x+106}" y2="55" stroke="#8ab4f8" stroke-width="2"/><polygon points="${x+108},55 ${x+100},50 ${x+100},60" fill="#8ab4f8"/>` : '';
          return `<rect x="${x}" y="32" width="88" height="46" rx="11" fill="#171722" stroke="#8ab4f8" stroke-width="1.5"/><text x="${x+44}" y="59" fill="#f4f5f7" font-size="11.5" font-weight="600" text-anchor="middle" font-family="sans-serif">${esc(st.slice(0,13))}</text>${arrow}`;
        }).join('');
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" rx="12" fill="#0d0d13"/>${items}</svg>`;
      }

      function renderDiagramNow() {
        const out = document.getElementById('gDiagOutput');
        const t = document.getElementById('gDiagTypeSelect')?.value || 'flow';
        const v = document.getElementById('gDiagInput')?.value || '';
        if (!out) return;
        _lastSvgStr = buildDiagramSvg(t, v);
        out.innerHTML = _lastSvgStr;
      }

      document.getElementById('gDiagRenderBtn')?.addEventListener('click', renderDiagramNow);
      document.getElementById('gDiagSampleBtn')?.addEventListener('click', () => {
        const sel = document.getElementById('gDiagTypeSelect');
        const inp = document.getElementById('gDiagInput');
        if (!sel || !inp) return;
        if (sel.value === 'bar') inp.value = 'Li: 152, Na: 186, K: 227, Rb: 248';
        else if (sel.value === 'mind') inp.value = 'Periodic Table: Groups, Periods, Atomic Radius, Valency, Ionization';
        else inp.value = 'Prompt -> Smart Router -> Tool Call -> Verify -> Reply';
        renderDiagramNow();
      });
      document.getElementById('gDiagDownloadBtn')?.addEventListener('click', () => {
        if (!_lastSvgStr) renderDiagramNow();
        const blob = new Blob([_lastSvgStr], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'itachi-diagram.svg';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1200);
        if (typeof showToast === 'function') showToast('Downloaded itachi-diagram.svg');
      });
      renderDiagramNow();
    })();

(function initV7Features() {
      // A. Chat Folders Filter & Auto-Tagging
      let _activeFolder = 'all';
      function detectChatFolder(chat, fallbackText) {
        if (chat && chat.folder) return chat.folder;
        const sample = (
          (chat?.title || '') + ' ' +
          (chat?.messages?.[0]?.text || '') + ' ' +
          (fallbackText || '')
        ).toLowerCase();
        if (/(chem|phys|math|periodic|valency|exam|ncert|cbse|study|notes|quiz|atomic|radius|padhai|science|chapter)/i.test(sample)) return 'study';
        if (/(html|css|js|javascript|python|code|bug|game|api|worker|svg|json|apk|vault|hack|security|script|sandbox|owasp|sql|jwt|idor)/i.test(sample)) return 'code';
        if (/(story|episode|anime|naruto|boruto|medusa|panchdeep|dussaha|lore|scene|kahani|script|character)/i.test(sample)) return 'story';
        return 'all';
      }

      function applyFolderFilter() {
        const listEl = document.getElementById('recentsList');
        const rows = document.querySelectorAll('#recentsList .recent-row');
        let chats = [];
        try { chats = (typeof state !== 'undefined' && Array.isArray(state?.chats)) ? state.chats : []; } catch (e) {}
        let visibleCount = 0;
        rows.forEach((row, idx) => {
          if (_activeFolder === 'all') {
            row.style.display = '';
            visibleCount++;
            return;
          }
          const c = chats[idx];
          const rowTxt = row.textContent || '';
          const f = detectChatFolder(c, rowTxt);
          const show = (f === _activeFolder);
          row.style.display = show ? '' : 'none';
          if (show) visibleCount++;
        });
        // Update section header right below #gFolderBar so user gets immediate visual feedback
        const folderBar = document.getElementById('gFolderBar');
        const secHead = folderBar && folderBar.nextElementSibling && folderBar.nextElementSibling.classList.contains('g-drawer-sec-head')
          ? folderBar.nextElementSibling.querySelector('span')
          : null;
        const labelMap = { all: 'All', study: 'Study', code: 'Code', story: 'Story' };
        if (secHead) {
          secHead.textContent = (labelMap[_activeFolder] || 'All') + (rows.length ? ` (${visibleCount})` : '');
        }
        if (listEl) {
          let emptyEl = listEl.querySelector('.v66-folder-empty');
          if (_activeFolder !== 'all' && visibleCount === 0) {
            if (!emptyEl) {
              emptyEl = document.createElement('div');
              emptyEl.className = 'v66-folder-empty';
              emptyEl.style.cssText = 'padding:10px 12px;font-size:12px;color:#71717a;';
              listEl.appendChild(emptyEl);
            }
            emptyEl.textContent = `${labelMap[_activeFolder] || _activeFolder} folder mein abhi koi chat nahi hai.`;
          } else if (emptyEl) {
            emptyEl.remove();
          }
        }
      }

      document.querySelectorAll('#gFolderBar [data-folder]').forEach(btn => {
        btn.addEventListener('click', () => {
          _activeFolder = btn.getAttribute('data-folder') || 'all';
          document.querySelectorAll('#gFolderBar [data-folder]').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          applyFolderFilter();
        });
      });

      if (window.__registerSyncUIHook) {
        window.__registerSyncUIHook(applyFolderFilter);
      }

      // B. Study Flashcards with Flip & Navigation
      const DEFAULT_CARDS = [
        { q: 'Group 1 valency trend down the group (Li -> Na -> K)?', a: 'Same valency (+1) because valence shell electron count stays 1.' },
        { q: 'Atomic radius trend down a group (Li -> Na -> K)?', a: 'Increases down the group as new electron shells are added.' },
        { q: 'What is Lothar Meyer\'s classification based on?', a: 'Atomic volume plotted against atomic weight showing periodic peaks.' }
      ];
      let _flashIdx = 0;
      let _flashFlipped = false;

      function getCards() {
        if (!Array.isArray(state?.flashcards) || !state.flashcards.length) {
          if (state) state.flashcards = DEFAULT_CARDS.slice();
        }
        return state?.flashcards || DEFAULT_CARDS;
      }

      function renderFlashcard() {
        const cards = getCards();
        if (_flashIdx < 0) _flashIdx = cards.length - 1;
        if (_flashIdx >= cards.length) _flashIdx = 0;
        const card = cards[_flashIdx];
        const frontEl = document.getElementById('gFlashFront');
        const backEl = document.getElementById('gFlashBack');
        const cntEl = document.getElementById('gFlashCounter');
        if (!frontEl || !backEl || !cntEl || !card) return;
        frontEl.textContent = card.q;
        backEl.textContent = card.a;
        backEl.style.display = _flashFlipped ? 'block' : 'none';
        cntEl.textContent = (_flashIdx + 1) + ' / ' + cards.length;
      }

      document.getElementById('gStuToggleFlashBtn')?.addEventListener('click', () => {
        const box = document.getElementById('gFlashcardBox');
        if (!box) return;
        const nextShow = box.style.display === 'none';
        box.style.display = nextShow ? 'block' : 'none';
        if (nextShow) renderFlashcard();
      });

      const flipCard = () => { _flashFlipped = !_flashFlipped; renderFlashcard(); };
      document.getElementById('gFlashCardStage')?.addEventListener('click', flipCard);
      document.getElementById('gFlashFlipBtn')?.addEventListener('click', flipCard);
      document.getElementById('gFlashPrevBtn')?.addEventListener('click', () => { _flashFlipped = false; _flashIdx--; renderFlashcard(); });
      document.getElementById('gFlashNextBtn')?.addEventListener('click', () => { _flashFlipped = false; _flashIdx++; renderFlashcard(); });

      document.getElementById('gFlashAddBtn')?.addEventListener('click', () => {
        const qEl = document.getElementById('gFlashQ');
        const aEl = document.getElementById('gFlashA');
        const q = (qEl?.value || '').trim();
        const a = (aEl?.value || '').trim();
        if (!q || !a) return;
        const cards = getCards();
        cards.push({ q, a });
        _flashIdx = cards.length - 1;
        _flashFlipped = false;
        if (typeof saveState === 'function') saveState();
        if (qEl) qEl.value = '';
        if (aEl) aEl.value = '';
        renderFlashcard();
        if (typeof showToast === 'function') showToast('Flashcard added');
      });

      // C. Live Token & Daily Quota Meter on AI Replies
      function injectTokenMeters() {
        const rows = document.querySelectorAll('#chatList .msg-row.ai');
        const chat = (typeof getCurrentChat === 'function') ? getCurrentChat() : null;
        const msgs = chat?.messages || [];
        const aiMsgs = msgs.filter(m => m.role === 'ai');
        rows.forEach((row, idx) => {
          if (row.querySelector('.g-token-meter')) return;
          const m = aiMsgs[idx];
          const txt = String(m?.activeTabText || m?.text || '');
          if (!txt) return;
          const estTokens = Math.max(1, Math.round(txt.length / 4));
          const meter = document.createElement('div');
          meter.className = 'g-token-meter';
          meter.style.cssText = 'font-size:10.5px;color:var(--g-text-muted);margin-top:2px;padding-left:2px;';
          meter.textContent = '~' + estTokens + ' tokens';
          const bar = row.querySelector('.ai-action-bar');
          if (bar) bar.insertAdjacentElement('afterend', meter);
          else row.appendChild(meter);
        });
      }

      let _tokTimer = null;
      const scheduleTokenMeters = () => {
        if (_tokTimer) return;
        _tokTimer = setTimeout(() => {
          _tokTimer = null;
          injectTokenMeters();
        }, 220);
      };
      const chatListEl = document.getElementById('chatList');
      if (chatListEl && window.MutationObserver) {
        new MutationObserver(scheduleTokenMeters).observe(chatListEl, { childList: true });
      }
      injectTokenMeters();
    })();

(function initV8GlitchFixes() {
      // Failsafe: ensure splash screen never gets stuck on slow WebViews
      setTimeout(() => {
        const sp = document.getElementById('gSplashScreen');
        if (sp && !sp.classList.contains('hide')) sp.classList.add('hide');
      }, 7500);

      // Clean Service Worker update handling (works over http/https, stays silent on file://)
      if ('serviceWorker' in navigator && /^https?:$/i.test(location.protocol)) {
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (window.__swReloaded) return;
          window.__swReloaded = true;
        });
      }
    })();

(function initPromptEnhancerSkill() {
      const LIB_KEY = 'itachi_prompt_library_v1';
      const DEFAULT_PROMPTS = [
        { title: 'CBSE Chemistry Revision', mode: 'study', text: 'Act as an expert CBSE Chemistry teacher. Explain the topic in simple Hinglish with clear bullet points, key formulas, exceptions, and 3 exam-style practice questions.' },
        { title: 'Single-File Mobile HTML Game', mode: 'coding', text: 'Act as a senior mobile game developer. Build a complete, bug-free single-file HTML5/CSS/JS game with smooth touch controls, clean responsive UI, score tracking, and zero external dependencies.' },
        { title: 'Anime Crossover Episode', mode: 'story', text: 'Write an immersive, fast-paced anime crossover episode with vivid action choreography, authentic character dialogues, dramatic cliffhanger ending, and consistent lore continuity.' }
      ];

      let library = [];
      try {
        const raw = localStorage.getItem(LIB_KEY);
        library = raw ? JSON.parse(raw) : [...DEFAULT_PROMPTS];
        if (!Array.isArray(library) || !library.length) library = [...DEFAULT_PROMPTS];
      } catch {
        library = [...DEFAULT_PROMPTS];
      }

      function saveLib() {
        try { localStorage.setItem(LIB_KEY, JSON.stringify(library.slice(0, 40))); } catch (__e) { if (window.__itachiSilent) __itachiSilent(__e); }
      }

      function openPromptStudio() {
        document.querySelectorAll('.g-page-view').forEach(v => v.classList.remove('active'));
        document.getElementById('gSubPromptStudio')?.classList.add('active');
        document.querySelector('.main-area')?.style && (document.querySelector('.main-area').style.display = 'none');
        renderLibrary();
      }

      document.getElementById('gSkillPromptEnhancerBtn')?.addEventListener('click', openPromptStudio);

      function buildEnhancedPrompt(raw, mode) {
        const idea = String(raw || '').trim();
        if (!idea) return '';
        const templates = {
          general: `Role: Expert AI Assistant.\nTask: ${idea}\n\nRequirements:\n- Give a direct, well-structured answer with clear headings and bullet points.\n- Include practical examples and actionable steps.\n- Avoid fluff and keep the language crisp and easy to follow.`,
          coding: `Role: Senior Full-Stack & Mobile Software Engineer.\nTask: ${idea}\n\nRequirements:\n- Provide complete, runnable, bug-free code (no placeholders or TODO stubs).\n- Ensure mobile responsiveness, clean error handling, and fast performance.\n- Briefly explain how to run and test it.`,
          study: `Role: Friendly CBSE / Exam Coach.\nTopic: ${idea}\n\nRequirements:\n- Explain step-by-step in simple Hinglish/Hindi with easy real-life examples.\n- Highlight key definitions, trends/formulas, and common exam mistakes.\n- End with 3 quick revision questions with answers.`,
          story: `Role: Master Anime & Fiction Screenwriter.\nPremise: ${idea}\n\nRequirements:\n- Write with cinematic pacing, rich sensory details, and sharp character dialogues.\n- Keep character personalities and power-scaling consistent.\n- End with a strong hook for the next episode.`,
          research: `Role: Senior Research Analyst.\nTopic: ${idea}\n\nRequirements:\n- Break down the topic objectively with pros, cons, and key facts.\n- Include a clean Markdown comparison table.\n- Conclude with a clear practical recommendation.`
        };
        return templates[mode] || templates.general;
      }

      document.getElementById('gPeEnhanceBtn')?.addEventListener('click', () => {
        const raw = (document.getElementById('gPeRawInput')?.value || '').trim();
        const mode = document.getElementById('gPeModeSelect')?.value || 'general';
        if (!raw) {
          if (typeof showToast === 'function') showToast('Pehle apna basic prompt likho');
          return;
        }
        const enhanced = buildEnhancedPrompt(raw, mode);
        const outWrap = document.getElementById('gPeOutputWrap');
        const outArea = document.getElementById('gPeResultArea');
        const cnt = document.getElementById('gPeCharCount');
        if (outArea) outArea.value = enhanced;
        if (cnt) cnt.textContent = `${enhanced.length} chars`;
        if (outWrap) outWrap.style.display = 'block';
      });

      function sendPromptToChat(text) {
        const clean = String(text || '').trim();
        if (!clean) return;
        // Return to chat view
        document.querySelectorAll('.g-page-view').forEach(v => v.classList.remove('active'));
        const mainEl = document.querySelector('.main-area');
        if (mainEl) mainEl.style.display = 'flex';
        const inp = document.getElementById('chatInput');
        if (inp) {
          inp.value = clean;
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          inp.focus();
        }
        if (typeof showToast === 'function') showToast('Prompt chat box mein load ho gaya!');
      }

      document.getElementById('gPeSendChatBtn')?.addEventListener('click', () => {
        sendPromptToChat(document.getElementById('gPeResultArea')?.value || '');
      });

      document.getElementById('gPeCopyBtn')?.addEventListener('click', () => {
        const txt = document.getElementById('gPeResultArea')?.value || '';
        if (txt && navigator.clipboard) {
          navigator.clipboard.writeText(txt).then(() => {
            if (typeof showToast === 'function') showToast('Enhanced prompt copied!');
          });
        }
      });

      document.getElementById('gPeSaveTplBtn')?.addEventListener('click', () => {
        const raw = (document.getElementById('gPeRawInput')?.value || '').trim();
        const enhanced = (document.getElementById('gPeResultArea')?.value || '').trim();
        const mode = document.getElementById('gPeModeSelect')?.value || 'general';
        if (!enhanced) return;
        library.unshift({
          title: (raw || 'Saved Prompt').slice(0, 42),
          mode,
          text: enhanced
        });
        saveLib();
        renderLibrary();
        if (typeof showToast === 'function') showToast('Prompt Library mein save ho gaya!');
      });

      function esc(s) {
        return String(s || '').replace(/[&<>"]/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[m]));
      }

      function renderLibrary() {
        const list = document.getElementById('gPeLibraryList');
        const cnt = document.getElementById('gPeLibCount');
        if (cnt) cnt.textContent = `${library.length} saved`;
        if (!list) return;
        list.innerHTML = library.map((item, idx) => `
          <div class="g-bm-card" style="margin-bottom:0;">
            <div class="g-bm-meta">
              <strong style="color:var(--g-text);font-size:13px;">${esc(item.title)}</strong>
              <span class="g-free-badge">${esc(item.mode || 'pro')}</span>
            </div>
            <div class="g-bm-body" style="max-height:84px;font-size:12px;color:var(--g-text-sec);">${esc(item.text)}</div>
            <div class="g-bm-actions">
              <button type="button" class="secondary-btn" data-pe-use="${idx}" style="height:30px;padding:0 12px;font-size:11.5px;border-radius:9px;">🚀 Use</button>
              <button type="button" class="secondary-btn" data-pe-del="${idx}" style="height:30px;padding:0 10px;font-size:11.5px;border-radius:9px;color:#f87171;">✕</button>
            </div>
          </div>
        `).join('');

        list.querySelectorAll('[data-pe-use]').forEach(btn => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.getAttribute('data-pe-use'));
            if (library[idx]) sendPromptToChat(library[idx].text);
          });
        });
        list.querySelectorAll('[data-pe-del]').forEach(btn => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.getAttribute('data-pe-del'));
            library.splice(idx, 1);
            saveLib();
            renderLibrary();
          });
        });
      }

      renderLibrary();
    })();

(function initV10Update1() {
      // A. Export Current Chat as Clean Markdown (.md)
      function exportCurrentChatMarkdown() {
        const chat = (typeof getCurrentChat === 'function') ? getCurrentChat() : null;
        if (!chat || !Array.isArray(chat.messages) || !chat.messages.length) {
          if (typeof showToast === 'function') showToast('Export karne ke liye koi chat message nahi hai');
          return;
        }
        const title = chat.title || 'Itachi AI Chat';
        const lines = [`# ${title}`, `_Exported from Itachi AI on ${new Date().toLocaleString()}_`, ''];
        chat.messages.forEach(m => {
          const who = m.role === 'user' ? '## You' : `## Itachi AI${m.model ? ' (' + m.model + ')' : ''}`;
          lines.push(who, '', String(m.activeTabText || m.text || '').trim(), '', '---', '');
        });
        const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28) + '.md';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        if (typeof showToast === 'function') showToast('Chat Markdown (.md) download ho gaya!');
      }

      document.getElementById('gPopExportMdBtn')?.addEventListener('click', () => {
        document.getElementById('gChatPopover')?.classList.remove('open');
        exportCurrentChatMarkdown();
      });

      // B. Quick Slash Commands (/) Palette
      const COMMANDS = [
        { cmd: '/brain', desc: 'Open Itachi Brain Bot Skill (Termux / PC)', run: () => document.getElementById('gSkillBrainBotBtn')?.click() },
        { cmd: '/enhance', desc: 'Open Prompt Enhancer & Library', run: () => document.getElementById('gSkillPromptEnhancerBtn')?.click() },
        { cmd: '/python', desc: 'Open Built-in Python 3 Lab', run: () => document.querySelector('[data-g-nav="sub_python"]')?.click() },
        { cmd: '/code', desc: 'Activate Code Studio mode', run: () => { if (typeof setToolMode === 'function') setToolMode('html'); } },
        { cmd: '/image', desc: 'Activate Create Image mode', run: () => { if (typeof setToolMode === 'function') setToolMode('image'); } },
        { cmd: '/web', desc: 'Activate Deep Research / Web URL', run: () => { if (typeof setToolMode === 'function') setToolMode('web'); } },
        { cmd: '/export', desc: 'Download current chat as .md', run: () => exportCurrentChatMarkdown() },
        { cmd: '/find', desc: 'Search messages inside current chat', run: () => document.getElementById('gPopFindBtn')?.click() },
        { cmd: '/font', desc: 'Cycle chat text size (Normal / Large / XL)', run: () => document.getElementById('gPopFontBtn')?.click() },
        { cmd: '/clear', desc: 'Start a fresh New Chat', run: () => document.getElementById('newChatBtn')?.click() }
      ];

      const inp = document.getElementById('chatInput');
      const menu = document.getElementById('gSlashMenu');
      if (!inp || !menu) return;

      let filtered = [];
      let activeIdx = 0;

      function closeMenu() {
        menu.classList.remove('open');
        menu.innerHTML = '';
        filtered = [];
        activeIdx = 0;
      }

      function executeCmd(item) {
        inp.value = '';
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        closeMenu();
        try { item.run(); } catch (__e) { if (window.__itachiSilent) __itachiSilent(__e); }
      }

      function renderMenu() {
        if (!filtered.length) { closeMenu(); return; }
        menu.innerHTML = filtered.map((it, idx) =>
          `<button type="button" class="g-slash-item${idx === activeIdx ? ' active' : ''}" data-slash-idx="${idx}">
            <span class="g-slash-cmd">${it.cmd}</span>
            <span class="g-slash-desc">${it.desc}</span>
          </button>`
        ).join('');
        menu.classList.add('open');
        menu.querySelectorAll('[data-slash-idx]').forEach(btn => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.getAttribute('data-slash-idx'));
            if (filtered[idx]) executeCmd(filtered[idx]);
          });
        });
      }

      inp.addEventListener('input', () => {
        const val = inp.value;
        if (!val.startsWith('/') || val.includes(' ')) {
          closeMenu();
          return;
        }
        const q = val.toLowerCase();
        filtered = COMMANDS.filter(c => c.cmd.startsWith(q));
        activeIdx = 0;
        renderMenu();
      });

      inp.addEventListener('keydown', (e) => {
        if (!menu.classList.contains('open') || !filtered.length) return;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          activeIdx = (activeIdx + 1) % filtered.length;
          renderMenu();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          activeIdx = (activeIdx - 1 + filtered.length) % filtered.length;
          renderMenu();
        } else if (e.key === 'Enter' || e.key === 'Tab') {
          e.preventDefault();
          e.stopImmediatePropagation();
          executeCmd(filtered[activeIdx]);
        } else if (e.key === 'Escape') {
          closeMenu();
        }
      }, true);

      document.addEventListener('click', (e) => {
        if (menu.classList.contains('open') && !menu.contains(e.target) && e.target !== inp) {
          closeMenu();
        }
      });
    })();

(function initV11Update2() {
      // A. Bug-Fix: Ensure Prompt Enhancer back button cleanly restores Customise view or Chat
      document.querySelector('#gSubPromptStudio [data-g-back]')?.addEventListener('click', () => {
        document.getElementById('gSubPromptStudio')?.classList.remove('active');
        const cust = document.getElementById('gViewCustomise');
        if (cust) {
          cust.classList.add('active');
        } else {
          const m = document.querySelector('.main-area');
          if (m) m.style.display = 'flex';
        }
      });

      // B. In-Chat Search & Highlight Bar
      const findBar = document.getElementById('gFindBar');
      const findInp = document.getElementById('gFindInput');
      const findCnt = document.getElementById('gFindCount');
      let hits = [];
      let hitIdx = 0;

      function clearHits() {
        document.querySelectorAll('.msg-row.g-find-hit').forEach(el => el.classList.remove('g-find-hit'));
        hits = [];
        hitIdx = 0;
        if (findCnt) findCnt.textContent = '0/0';
      }

      function jumpToHit(i) {
        if (!hits.length) return;
        document.querySelectorAll('.msg-row.g-find-hit').forEach(el => el.classList.remove('g-find-hit'));
        hitIdx = (i + hits.length) % hits.length;
        const target = hits[hitIdx];
        target.classList.add('g-find-hit');
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (findCnt) findCnt.textContent = `${hitIdx + 1}/${hits.length}`;
      }

      function runFind() {
        const q = (findInp?.value || '').trim().toLowerCase();
        clearHits();
        if (!q) return;
        const rows = Array.from(document.querySelectorAll('#chatList .msg-row'));
        hits = rows.filter(r => (r.innerText || '').toLowerCase().includes(q));
        if (hits.length) jumpToHit(0);
      }

      document.getElementById('gPopFindBtn')?.addEventListener('click', () => {
        document.getElementById('gChatPopover')?.classList.remove('open');
        findBar?.classList.add('open');
        findInp?.focus();
      });
      document.getElementById('gFindCloseBtn')?.addEventListener('click', () => {
        findBar?.classList.remove('open');
        if (findInp) findInp.value = '';
        clearHits();
      });
      findInp?.addEventListener('input', runFind);
      findInp?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); jumpToHit(hitIdx + 1); }
        else if (e.key === 'Escape') document.getElementById('gFindCloseBtn')?.click();
      });
      document.getElementById('gFindNextBtn')?.addEventListener('click', () => jumpToHit(hitIdx + 1));
      document.getElementById('gFindPrevBtn')?.addEventListener('click', () => jumpToHit(hitIdx - 1));

      // C. Reading Font Size Switcher (Normal -> Large -> XL, persisted)
      const FONT_KEY = 'itachi_font_size_v11';
      const modes = [
        { cls: '', label: 'Text Size: Normal' },
        { cls: 'font-lg', label: 'Text Size: Large' },
        { cls: 'font-xl', label: 'Text Size: XL' }
      ];
      let fIdx = 0;
      try { fIdx = Number(localStorage.getItem(FONT_KEY) || 0) % modes.length; } catch { fIdx = 0; }

      function applyFontMode() {
        document.body.classList.remove('font-lg', 'font-xl');
        if (modes[fIdx].cls) document.body.classList.add(modes[fIdx].cls);
        const lbl = document.getElementById('gPopFontLabel');
        if (lbl) lbl.textContent = modes[fIdx].label;
      }
      applyFontMode();

      document.getElementById('gPopFontBtn')?.addEventListener('click', () => {
        fIdx = (fIdx + 1) % modes.length;
        try { localStorage.setItem(FONT_KEY, String(fIdx)); } catch (__e) {}
        applyFontMode();
        if (typeof showToast === 'function') showToast(modes[fIdx].label);
      });

      // D. Smart 1-Tap Follow-Up Chips on the Latest AI Reply
      const FOLLOWUPS = [
        { label: '✨ Simplify', prompt: 'Isko aur simple aur short mein samjhao.' },
        { label: '📝 Key Points', prompt: 'Iske top 5 key bullet points bana do.' },
        { label: '🔄 Example', prompt: 'Ek practical real-life example ke saath samjhao.' },
        { label: 'Hinglish', prompt: 'Isi jawab ko simple Hinglish mein batao.' }
      ];

      let _fuTimer = null;
      function attachFollowupChips() {
        document.querySelectorAll('.g-followup-bar').forEach(b => b.remove());
        const aiRows = document.querySelectorAll('#chatList .msg-row.ai');
        if (!aiRows.length) return;
        const lastRow = aiRows[aiRows.length - 1];
        if (!lastRow || !lastRow.querySelector('.ai-action-bar')) return;

        const bar = document.createElement('div');
        bar.className = 'g-followup-bar';
        FOLLOWUPS.forEach(f => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'g-followup-chip';
          btn.textContent = f.label;
          btn.addEventListener('click', () => {
            const inp = document.getElementById('chatInput');
            if (!inp) return;
            inp.value = f.prompt;
            inp.dispatchEvent(new Event('input', { bubbles: true }));
            document.getElementById('primaryActionBtn')?.click();
          });
          bar.appendChild(btn);
        });
        lastRow.appendChild(bar);
      }

      const chatListEl = document.getElementById('chatList');
      if (chatListEl && window.MutationObserver) {
        new MutationObserver(() => {
          if (_fuTimer) clearTimeout(_fuTimer);
          _fuTimer = setTimeout(attachFollowupChips, 350);
        }).observe(chatListEl, { childList: true });
      }
      attachFollowupChips();
    })();

(function initV12CinematicAndBrain() {
      // A. Cinematic Slower Splash Sequence (~5.5 seconds, smooth Mangekyou Awakening)
      const sp = document.getElementById('gSplashScreen');
      const eye = document.getElementById('gSplashEyeStage');
      const bar = document.getElementById('gSplashBar');
      const st = document.getElementById('gSplashStatus');
      const skipBtn = document.getElementById('gSplashSkipBtn');

      if (sp) {
        // Keep splash visible during our cinematic sequence
        sp.classList.remove('hide');
        let dismissed = false;
        const finishSplash = () => {
          if (dismissed) return;
          dismissed = true;
          sp.classList.add('hide');
        };
        skipBtn?.addEventListener('click', finishSplash);

        const timeline = [
          [200,  '18%', 'Awakening 3-Tomoe Sharingan...', false],
          [1300, '42%', 'Loading Persistent Brain & Memory...', false],
          [2400, '68%', 'Awakening Mangekyō Sharingan...', true],
          [3800, '90%', 'Syncing Skills & Slash Commands...', true],
          [4900, '100%', 'Itachi AI Ready', true],
          [5500, null, null, true]
        ];
        timeline.forEach(([ms, pct, txt, awaken]) => {
          setTimeout(() => {
            if (dismissed) return;
            if (pct === null) { finishSplash(); return; }
            if (bar) bar.style.width = pct;
            if (st && txt) st.textContent = txt;
            if (awaken && eye) eye.classList.add('awakened');
          }, ms);
        });
      }

      // B. Itachi Brain Bot (Termux / PC) Connector
      const BRAIN_KEY = 'itachi_brain_bot_cfg_v12';
      let brainCfg = { url: 'http://127.0.0.1:8765', token: 'itachi-secret-123', enabled: false };
      try {
        const saved = JSON.parse(localStorage.getItem(BRAIN_KEY) || 'null');
        if (saved && typeof saved === 'object') brainCfg = { ...brainCfg, ...saved };
      } catch (__e) {}

      const urlInp = document.getElementById('gBrainUrlInput');
      const tokInp = document.getElementById('gBrainTokenInput');
      const enTog = document.getElementById('gBrainEnableToggle');
      const badge = document.getElementById('gBrainStatusBadge');

      function syncBrainUI() {
        if (urlInp) urlInp.value = brainCfg.url || '';
        if (tokInp) tokInp.value = brainCfg.token || '';
        if (enTog) enTog.checked = !!brainCfg.enabled;
        if (badge) {
          badge.textContent = brainCfg.enabled ? 'Active' : 'Standby';
          badge.style.color = brainCfg.enabled ? 'var(--green)' : 'var(--g-text-sec)';
        }
      }
      syncBrainUI();

      function saveBrainCfg() {
        brainCfg.url = (urlInp?.value || '').trim().replace(/\/+$/, '');
        brainCfg.token = (tokInp?.value || '').trim();
        brainCfg.enabled = !!enTog?.checked;
        try { localStorage.setItem(BRAIN_KEY, JSON.stringify(brainCfg)); } catch (__e) {}
        syncBrainUI();
      }

      document.getElementById('gBrainSaveBtn')?.addEventListener('click', () => {
        saveBrainCfg();
        if (typeof showToast === 'function') showToast('Itachi Brain Bot config saved!');
      });

      document.getElementById('gBrainTestBtn')?.addEventListener('click', async () => {
        saveBrainCfg();
        if (!brainCfg.url) return;
        if (badge) { badge.textContent = 'Testing...'; badge.style.color = 'var(--amber)'; }
        try {
          const r = await fetch(brainCfg.url + '/health');
          if (r.ok) {
            if (badge) { badge.textContent = 'Online ✓'; badge.style.color = 'var(--green)'; }
            if (typeof showToast === 'function') showToast('Brain Bot connected!');
          } else {
            throw new Error('HTTP ' + r.status);
          }
        } catch (err) {
          if (badge) { badge.textContent = 'Offline'; badge.style.color = 'var(--red)'; }
          if (typeof showToast === 'function') showToast('Brain Bot unreachable: ' + err.message);
        }
      });
    })();

(function initV14BrainSkill() {
      const BRAIN_CFG_KEY = 'itachi_brain_bot_cfg_v12';
      const LOCAL_DB_KEY = 'itachi_local_brain_db_v14';
      let cfg = { url: 'http://127.0.0.1:8765', token: 'itachi-secret-123', enabled: false };
      try {
        const s = JSON.parse(localStorage.getItem(BRAIN_CFG_KEY) || 'null');
        if (s && typeof s === 'object') cfg = { ...cfg, ...s };
      } catch (__e) {}

      // Built-in Local Brain (Hindi + English, Secret Redaction, JSON Sync)
      function loadLocalDb() {
        try {
          const d = JSON.parse(localStorage.getItem(LOCAL_DB_KEY) || 'null');
          if (d && Array.isArray(d.answers)) return d;
        } catch (__e) {}
        return { version: 1, answers: [], experiences: [] };
      }
      function saveLocalDb(db) {
        try { localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db)); } catch (__e) {}
        updateCountBadge();
      }
      function redact(txt) {
        return String(txt || '')
          .replace(/AIza[0-9A-Za-z_\-]{20,}/g, '[REDACTED_SECRET]')
          .replace(/sk-[A-Za-z0-9_\-]{16,}/g, '[REDACTED_SECRET]')
          .replace(/gsk_[A-Za-z0-9]{16,}/g, '[REDACTED_SECRET]')
          .replace(/\b(password|passwd|pwd|pass|api[_-]?key|secret|token)\s*[:=]\s*\S+/gi, '[REDACTED_SECRET]');
      }
      function tokens(txt) {
        const stop = new Set(['the','is','a','an','of','to','in','for','on','and','or','what','how','kya','hai','hain','ka','ki','ke','mein','ko','se','aur','batao','क्या','है','हैं','का','की','के','में','को','से','और']);
        const m = (txt || '').toLowerCase().match(/[a-z0-9\u0900-\u097f]+/g) || [];
        const f = m.filter(w => w.length >= 2 && !stop.has(w));
        return new Set(f.length ? f : m);
      }
      function searchLocal(q, minOverlap = 0.25) {
        const db = loadLocalDb();
        const qt = tokens(q);
        if (!qt.size) return [];
        const out = [];
        for (const a of db.answers) {
          const rt = tokens(a.question);
          let inter = 0;
          qt.forEach(w => { if (rt.has(w)) inter++; });
          const union = new Set([...qt, ...rt]).size || 1;
          const ov = inter / union;
          if (ov >= minOverlap || q.trim().toLowerCase() === (a.question || '').trim().toLowerCase()) {
            const rank = (ov * 10) + (Number(a.score) || 0) + (a.verified ? 1.5 : 0);
            out.push({ ...a, match: ov, rank });
          }
        }
        out.sort((a, b) => b.rank - a.rank);
        return out;
      }

      const page = document.getElementById('gSubBrainSkill');
      const urlInp = document.getElementById('gBsUrlInp');
      const tokInp = document.getElementById('gBsTokInp');
      const enTog = document.getElementById('gBsEnableToggle');
      const pill = document.getElementById('gBsStatusPill');
      const skillBadge = document.getElementById('gSkillBrainBadge');
      const countBadge = document.getElementById('gBsCountBadge');

      function updateCountBadge() {
        const db = loadLocalDb();
        if (countBadge) countBadge.textContent = `${db.answers.length} saved in Brain`;
      }

      function syncBs() {
        if (urlInp) urlInp.value = cfg.url || '';
        if (tokInp) tokInp.value = cfg.token || '';
        if (enTog) enTog.checked = !!cfg.enabled;
        if (pill) pill.textContent = cfg.enabled ? 'Termux + Local' : 'Local Ready';
        if (skillBadge) skillBadge.textContent = 'Ready';
        updateCountBadge();
      }
      syncBs();

      function saveBs() {
        cfg.url = (urlInp?.value || 'http://127.0.0.1:8765').trim().replace(/\/+$/, '');
        cfg.token = (tokInp?.value || '').trim();
        cfg.enabled = !!enTog?.checked;
        try { localStorage.setItem(BRAIN_CFG_KEY, JSON.stringify(cfg)); } catch (__e) {}
        syncBs();
      }

      function openBrainSkill() {
        document.querySelectorAll('.g-page-view.active').forEach(p => p.classList.remove('active'));
        const mainArea = document.querySelector('.main-area');
        if (mainArea) mainArea.style.display = 'none';
        if (page) page.classList.add('active');
        syncBs();
      }

      document.getElementById('gSkillBrainBotBtn')?.addEventListener('click', openBrainSkill);
      document.getElementById('gBrainSkillBackBtn')?.addEventListener('click', () => {
        page?.classList.remove('active');
        const cust = document.getElementById('gViewCustomise');
        if (cust) cust.classList.add('active');
        else {
          const m = document.querySelector('.main-area');
          if (m) m.style.display = 'flex';
        }
      });

      document.getElementById('gBsSaveBtn')?.addEventListener('click', () => {
        saveBs();
        if (typeof showToast === 'function') showToast('Brain config saved!');
      });

      function hdrs() {
        return { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + (cfg.token || '') };
      }

      document.getElementById('gBsTestBtn')?.addEventListener('click', async () => {
        saveBs();
        if (pill) pill.textContent = 'Testing...';
        try {
          const r = await fetch(cfg.url + '/health');
          if (r.ok) {
            if (pill) pill.textContent = 'Termux Online ✓';
            if (typeof showToast === 'function') showToast('Termux Server Online!');
          } else throw new Error('HTTP ' + r.status);
        } catch {
          if (pill) pill.textContent = 'Local Ready';
          if (typeof showToast === 'function') showToast('Termux offline — Built-in Local Brain active!');
        }
      });

      // Teach Brain Manually
      document.getElementById('gBsTeachBtn')?.addEventListener('click', () => {
        const q = (document.getElementById('gBsTeachQ')?.value || '').trim();
        const a = (document.getElementById('gBsTeachA')?.value || '').trim();
        if (!q || !a) { if (typeof showToast === 'function') showToast('Question aur Answer dono likho'); return; }
        const db = loadLocalDb();
        db.answers.push({
          id: Date.now(),
          question: redact(q),
          answer: redact(a),
          source: 'taught-by-user',
          ts: new Date().toISOString(),
          verified: true,
          score: 2.0
        });
        saveLocalDb(db);
        document.getElementById('gBsTeachQ').value = '';
        document.getElementById('gBsTeachA').value = '';
        if (typeof showToast === 'function') showToast('Brain mein save ho gaya!');
      });

      // Ask Brain (1. Termux if enabled & online -> 2. Local Brain Memory -> 3. Connected App API Slot)
      let lastAns = { id: null, remote: false };
      async function handleAskBrain() {
        saveBs();
        const inp = document.getElementById('gBsAskInp');
        const out = document.getElementById('gBsAskOut');
        const fb = document.getElementById('gBsFbRow');
        const meta = document.getElementById('gBsAskMeta');
        const q = (inp?.value || '').trim();
        if (!q || !out) return;

        out.style.display = 'block';
        out.textContent = 'Searching Brain...';
        if (fb) fb.style.display = 'none';

        // Try Termux first only if user enabled it
        if (cfg.enabled && cfg.url) {
          try {
            const r = await fetch(cfg.url + '/ask', {
              method: 'POST', headers: hdrs(),
              body: JSON.stringify({ question: q, mode: 'api' })
            });
            if (r.ok) {
              const d = await r.json();
              out.textContent = d.answer || '';
              lastAns = { id: d.answer_id, remote: true };
              if (meta) meta.textContent = d.note || d.source || 'Termux Brain';
              if (fb && d.answer_id) fb.style.display = 'flex';
              if (pill) pill.textContent = 'Termux Online ✓';
              return;
            }
          } catch (__e) {
            // Fall through smoothly to Built-in Local Brain
          }
        }

        // Local Brain Memory check
        const hits = searchLocal(q, 0.55);
        if (hits.length && (Number(hits[0].score) || 0) >= -1) {
          const h = hits[0];
          out.textContent = h.answer;
          lastAns = { id: h.id, remote: false };
          if (meta) meta.textContent = `from memory (${h.source}, ${(h.ts || '').slice(0,10)}, ${h.verified ? 'verified' : 'not verified'})`;
          if (fb) fb.style.display = 'flex';
          return;
        }

        // Not in memory -> ask connected API slot in Itachi AI app (Gemini/Groq/OpenRouter)
        const slots = (typeof getConnectedSlots === 'function') ? getConnectedSlots() : [];
        if (slots.length && typeof callSlot === 'function') {
          out.textContent = `Brain mein nahi mila — ${slots[0].name} se poochh raha hoon...`;
          try {
            const res = await callSlot(slots[0], [{ role: 'user', text: q }], [], null, false, true);
            const ansText = res?.text || '';
            if (ansText) {
              const db = loadLocalDb();
              const newId = Date.now();
              db.answers.push({
                id: newId,
                question: redact(q),
                answer: redact(ansText),
                source: slots[0].name,
                ts: new Date().toISOString(),
                verified: false,
                score: 0
              });
              saveLocalDb(db);
              out.textContent = ansText;
              lastAns = { id: newId, remote: false };
              if (meta) meta.textContent = `Saved to Local Brain (${slots[0].name}, not verified)`;
              if (fb) fb.style.display = 'flex';
              return;
            }
          } catch (err) {
            out.textContent = 'API Error: ' + (err?.message || 'Check API key in Settings -> Models & API Keys.');
            return;
          }
        }

        out.textContent = 'Ye sawal abhi Brain mein saved nahi hai aur koi API key connected nahi hai.\n\n1) Neeche "+ Teach Brain" mein Q&A save karo, YA\n2) Settings -> Models & API Keys mein Gemini/Groq key daalo.';
      }

      document.getElementById('gBsAskBtn')?.addEventListener('click', handleAskBrain);
      document.getElementById('gBsAskInp')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); handleAskBrain(); }
      });

      async function sendFb(isUp) {
        if (!lastAns.id) return;
        if (lastAns.remote) {
          try {
            const r = await fetch(cfg.url + '/feedback', {
              method: 'POST', headers: hdrs(),
              body: JSON.stringify({ answer_id: lastAns.id, thumbs_up: isUp })
            });
            if (r.ok && typeof showToast === 'function') showToast(isUp ? 'Verified in Termux!' : 'Downvoted in Termux');
          } catch {}
        } else {
          const db = loadLocalDb();
          const item = db.answers.find(a => a.id === lastAns.id);
          if (item) {
            item.verified = !!isUp;
            item.score = (Number(item.score) || 0) + (isUp ? 2 : -3);
            if (!isUp) {
              db.experiences.push({ task: item.question, outcome: 'bad', lesson: 'User downvoted answer', skill: 'qa', ts: new Date().toISOString() });
            }
            saveLocalDb(db);
            if (typeof showToast === 'function') showToast(isUp ? 'Verified in Local Brain!' : 'Downvoted & lesson saved');
          }
        }
      }
      document.getElementById('gBsThumbUp')?.addEventListener('click', () => sendFb(true));
      document.getElementById('gBsThumbDown')?.addEventListener('click', () => sendFb(false));

      // Search Brain (Local + optional Termux)
      document.getElementById('gBsSearchBtn')?.addEventListener('click', async () => {
        saveBs();
        const q = (document.getElementById('gBsSearchInp')?.value || '').trim();
        const box = document.getElementById('gBsSearchOut');
        if (!q || !box) return;
        const esc = (s) => String(s || '').replace(/[&<>"]/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
        let list = searchLocal(q, 0.2);
        if (cfg.enabled && cfg.url) {
          try {
            const r = await fetch(cfg.url + '/memory/search?q=' + encodeURIComponent(q), { headers: hdrs() });
            if (r.ok) {
              const d = await r.json();
              if (Array.isArray(d.results) && d.results.length) list = d.results;
            }
          } catch {}
        }
        box.innerHTML = list.length
          ? list.map(x => `<div style="padding:6px 0;border-bottom:1px solid var(--g-hairline);"><b>${esc(x.question)}</b><br>${esc(String(x.answer || '').slice(0, 150))}</div>`).join('')
          : 'Brain mein koi match nahi mila.';
      });

      // Export / Import JSON (works 100% offline & syncs with Termux brain.db)
      document.getElementById('gBsExportBtn')?.addEventListener('click', () => {
        const db = loadLocalDb();
        const blob = new Blob([JSON.stringify({ ...db, exported_at: new Date().toISOString() }, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'itachi-brain-backup.json';
        a.click();
        if (typeof showToast === 'function') showToast('Brain JSON exported!');
      });

      const impFile = document.getElementById('gBsImportFile');
      document.getElementById('gBsImportBtn')?.addEventListener('click', () => impFile?.click());
      impFile?.addEventListener('change', async () => {
        const f = impFile.files[0];
        if (!f) return;
        try {
          const payload = JSON.parse(await f.text());
          const db = loadLocalDb();
          const incoming = Array.isArray(payload.answers) ? payload.answers : [];
          incoming.forEach(a => db.answers.push({
            id: a.id || Date.now() + Math.random(),
            question: redact(a.question || ''),
            answer: redact(a.answer || ''),
            source: a.source || 'import',
            ts: a.ts || new Date().toISOString(),
            verified: !!a.verified,
            score: Number(a.score) || 0
          }));
          saveLocalDb(db);
          if (typeof showToast === 'function') showToast(`Imported ${incoming.length} answers!`);
        } catch { if (typeof showToast === 'function') showToast('Invalid JSON file'); }
      });
    })();

(function initV15DeadButtonFixes() {
      // Explicit fallbacks for buttons whose legacy tab listeners were removed
      document.getElementById('tabOpenMiniGptBtn')?.addEventListener('click', () => {
        if (typeof closeDrawer === 'function') closeDrawer();
        document.getElementById('mgSheet')?.classList.add('open');
      });
      document.getElementById('tabColabTestBtn')?.addEventListener('click', () => {
        document.getElementById('colabQuickTestBtn')?.click();
      });
    })();

(function initV16FinalSafetyNet() {
      // 1. Ensure switching to any drawer item or main view cleanly closes sub-pages & restores mainArea/composer
      document.querySelectorAll('[data-g-nav], #newChatBtn, #headerNewChatBtn').forEach(btn => {
        btn.addEventListener('click', () => {
          document.getElementById('gSubBrainSkill')?.classList.remove('active');
          document.getElementById('gSubPromptStudio')?.classList.remove('active');
        }, true);
      });

      // 2. Ensure gBrainSkillBackBtn & gSubPromptStudio back button always restore cleanly
      document.getElementById('gBrainSkillBackBtn')?.addEventListener('click', () => {
        document.getElementById('gSubBrainSkill')?.classList.remove('active');
        if (typeof openGView === 'function') openGView('customise', true);
      });

      // 3. Global error guard so no uncaught JS error ever freezes the APK WebView
      window.addEventListener('error', (ev) => {
        if (window.__itachiSilent) window.__itachiSilent(ev.message || 'Runtime error');
      });
      window.addEventListener('unhandledrejection', (ev) => {
        if (window.__itachiSilent) window.__itachiSilent(ev.reason || 'Promise error');
      });
    })();

(function initItachiBrainHandsSkill() {
      const SKILL_KEY = 'itachi_sec_audit_skill_active_v22';
      window.__itachiSecSkillActive = false;
      try {
        window.__itachiSecSkillActive = localStorage.getItem(SKILL_KEY) === '1';
      } catch (__e) {}

      function updateSkillUI() {
        const active = !!window.__itachiSecSkillActive;
        const bar = document.getElementById('itachiSecSkillBar');
        const badge = document.getElementById('gSkillBrainBadge');
        if (bar) bar.style.display = active ? 'flex' : 'none';
        if (badge) {
          badge.textContent = active ? 'ON · Hands' : 'Skill';
          badge.style.background = active ? 'rgba(16,185,129,0.22)' : '';
        }
      }

      function setSecSkillActive(val) {
        window.__itachiSecSkillActive = !!val;
        try { localStorage.setItem(SKILL_KEY, window.__itachiSecSkillActive ? '1' : '0'); } catch (__e) {}
        updateSkillUI();
      }

      function detectLang(text) {
        const s = String(text || '');
        if (/[\u0900-\u097F]/.test(s)) return 'hi';
        if (/\b(tum|aap|kya|kaise|mera|mere|isko|karo|batao|dekho|gadbadi|gadbad|khatra|bachav|theek|thik|hai|hain|nahi|nahin|kar|karna|karte|hota|hote|wala|wali|ka|ki|ke|mein|me|se|ko|aur|yaar|bhai|bnao|banao|check|chala|chalao)\b/i.test(s)) {
          return 'hinglish';
        }
        return 'en';
      }

      async function sha256Hex(str) {
        try {
          if (!window.crypto || !crypto.subtle) return 'n/a';
          const buf = new TextEncoder().encode(str);
          const hash = await crypto.subtle.digest('SHA-256', buf);
          return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
        } catch (__e) {
          return 'n/a';
        }
      }

      function decodeAttachmentText(att) {
        if (!att || !att.dataUrl) return '';
        try {
          const idx = att.dataUrl.indexOf(',');
          if (idx === -1) return '';
          const meta = att.dataUrl.slice(0, idx);
          const payload = att.dataUrl.slice(idx + 1);
          if (/;base64/i.test(meta)) {
            const bin = atob(payload);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
          }
          return decodeURIComponent(payload);
        } catch (__e) {
          return '';
        }
      }

      // REAL HAND 1: Live DNS Lookup via DNS-over-HTTPS
      async function runLiveDnsLookup(domain) {
        const types = ['A', 'AAAA', 'NS', 'MX', 'TXT'];
        const out = { domain, records: {}, error: null };
        try {
          await Promise.all(types.map(async (t) => {
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 4500);
            try {
              const res = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=${t}`, { signal: ctrl.signal });
              clearTimeout(timer);
              if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data.Answer) && data.Answer.length) {
                  out.records[t] = data.Answer.map(a => a.data).slice(0, 6);
                }
              }
            } catch (__e) {
              clearTimeout(timer);
            }
          }));
        } catch (err) {
          out.error = err && err.message ? err.message : 'DNS lookup failed';
        }
        return out;
      }

      // REAL HAND 2: Live HTTP Probe (Status + Security Headers)
      async function runHttpProbe(url) {
        const out = { url, ok: false, status: null, headers: {}, note: '' };
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 4500);
        try {
          const res = await fetch(url, { method: 'GET', signal: ctrl.signal });
          clearTimeout(timer);
          out.ok = true;
          out.status = res.status;
          ['content-security-policy', 'x-frame-options', 'x-content-type-options', 'strict-transport-security', 'server'].forEach(h => {
            const v = res.headers.get(h);
            if (v) out.headers[h] = v;
          });
        } catch (err) {
          clearTimeout(timer);
          out.note = 'Browser CORS/network limit (' + (err && err.message ? err.message : 'blocked') + ')';
        }
        return out;
      }

      // REAL HAND 3: Static File / Code / Manifest Inspector (Upgraded v22 Patterns)
      function inspectStaticCode(label, content) {
        const findings = [];
        const endpoints = new Set();
        const secrets = [];

        const urlMatches = content.match(/https?:\/\/[^\s"'<>`)\]]+/gi) || [];
        urlMatches.slice(0, 15).forEach(u => endpoints.add(u));
        const pathMatches = content.match(/(?:\/api\/|\/auth\/|\/login|\/admin|\/upload|\/config|\/v1\/|\/v2\/)[^\s"'<>`)\]]*/gi) || [];
        pathMatches.slice(0, 15).forEach(p => endpoints.add(p));

        const secretChecks = [
          { name: 'Hardcoded Secret / Token / Password', re: /(?:api[_-]?key|secret|token|bearer|password|passwd|auth)\s*[:=]\s*["'](?!(?:placeholder|autocomplete|current-password|new-password|username|password)["'])([A-Za-z0-9_\-\.]{10,60})["']/gi },
          { name: 'Cloud API Key Prefix', re: /\b(?:AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z\-_]{35})\b/g }
        ];
        secretChecks.forEach(s => {
          const hits = content.match(s.re) || [];
          if (hits.length) secrets.push(`${s.name} (${hits.length} match)`);
        });

        const checks = [
          {
            id: 'sql_concat',
            name: 'String-Concatenated SQL Query (SQLi)',
            re: /["'`]\s*SELECT\b[^"'`]*["'`]\s*\+|\bSELECT\b[^\n;]{0,120}\+\s*[A-Za-z_$][A-Za-z0-9_$]*/gi,
            riskHinglish: 'String jodkar bani SQL query mein user input seedha jaane se SQL Injection / login bypass ho sakta hai.',
            fixHinglish: 'Parameterized queries / prepared statements use karo.'
          },
          {
            id: 'xss_dom',
            name: 'Unescaped DOM Sink (innerHTML / outerHTML / document.write)',
            re: /\b(?:innerHTML|outerHTML)\s*=|document\.write\s*\(/g,
            riskHinglish: 'Bina sanitize kiye user data DOM mein daalne par Reflected/Stored XSS ka khatra hota hai.',
            fixHinglish: 'Plain text ke liye textContent use karo ya HTML ko pehle sanitize karo.'
          },
          {
            id: 'localstorage_role',
            name: 'Client-Side localStorage Role / Auth Tampering',
            re: /localStorage\.(?:getItem|setItem)\s*\(\s*['"](?:role|admin|isAdmin|auth|privilege|userRole)['"]/gi,
            riskHinglish: 'Client-side localStorage (jaise role=admin) ko user DevTools se badal kar privilege escalation kar sakta hai.',
            fixHinglish: 'Role aur admin checks hamesha server-side session/JWT se verify karo.'
          },
          {
            id: 'hash_idor',
            name: 'URL Hash ID Extraction (IDOR via location.hash)',
            re: /(?:window\.)?location\.hash[\s\S]{0,90}(?:match|split|slice|substring|note=|id=)|#\s*note\s*=/gi,
            riskHinglish: 'location.hash se seedha numeric ID lekar bina ownership check ke object dikhane se IDOR vulnerability banti hai.',
            fixHinglish: 'Har object fetch par server-side authorization / ownership check lagao.'
          },
          {
            id: 'base64_secret',
            name: 'Base64 Constant / Client-Side Obfuscated Secret (atob)',
            re: /(?:const|let|var)\s+[A-Za-z_$][A-Za-z0-9_$]*\s*=\s*["'][A-Za-z0-9+/]{16,}={0,2}["']|\batob\s*\(/gi,
            riskHinglish: 'Base64 encryption nahi hai—client JS mein rakhe constant ko koi bhi atob() se decode kar sakta hai.',
            fixHinglish: 'Sensitive secrets ya flags client-side JS mein kabhi mat rakho.'
          },
          {
            id: 'eval_sink',
            name: 'Unsafe Dynamic Execution (eval / new Function)',
            re: /\b(?:eval|new\s+Function)\s*\(/g,
            riskHinglish: 'Agar user input seedha yahan gaya to anchaaha code chal sakta hai.',
            fixHinglish: 'eval/Function hata kar JSON.parse ya safe function map use karo.'
          },
          {
            id: 'weak_crypto_cors',
            name: 'Weak Hash / Debug Log / Open CORS',
            re: /\b(?:md5|sha1|console\.log\([^\)]*(?:token|key|pass|secret)|Access-Control-Allow-Origin\s*:\s*\*)\b/gi,
            riskHinglish: 'Kamzor hash, console log mein token, ya open CORS se sensitive data leak ho sakta hai.',
            fixHinglish: 'SHA-256/bcrypt use karo, token log mat karo aur CORS mein sirf trusted domain rakho.'
          },
          {
            id: 'android_manifest',
            name: 'Android Manifest Exposure Flags',
            re: /\b(?:android:debuggable\s*=\s*["']true["']|android:allowBackup\s*=\s*["']true["']|android:exported\s*=\s*["']true["']|addJavascriptInterface)\b/gi,
            riskHinglish: 'Debug, backup ya open exported component se app data aur internal screens exposed rehti hain.',
            fixHinglish: 'Release build mein debuggable/allowBackup false rakho aur exported par permission lagao.'
          }
        ];

        checks.forEach(c => {
          const hits = content.match(c.re) || [];
          if (hits.length) {
            findings.push({
              id: c.id,
              check: c.name,
              count: hits.length,
              sample: String(hits[0] || '').trim().slice(0, 100),
              riskHinglish: c.riskHinglish,
              fixHinglish: c.fixHinglish
            });
          }
        });

        return {
          label,
          bytes: content.length,
          endpoints: Array.from(endpoints).slice(0, 12),
          secrets: secrets.slice(0, 8),
          findings
        };
      }
      window.inspectStaticCode = inspectStaticCode;

      // REAL HAND 4: Unified Hand Executor (DNS + HTTP Probe + File/Code Scan)
      window.runItachiHandsEngine = async function(userText, attachments) {
        const text = String(userText || '').trim();
        const atts = Array.isArray(attachments) ? attachments : [];
        const lang = detectLang(text);
        const urls = Array.from(new Set((text.match(/https?:\/\/[^\s"'<>`)\]]+/gi) || []).map(u => u.replace(/[.,;!?]+$/, ''))));
        const domainsFromUrls = urls.map(u => {
          try { return new URL(u).hostname; } catch (__e) { return ''; }
        }).filter(Boolean);
        const domainsFromText = (text.match(/\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:com|org|net|io|dev|app|in|co|xyz|me|ai|gov|edu)\b/gi) || []);
        const domains = Array.from(new Set([...domainsFromUrls, ...domainsFromText])).slice(0, 3);

        const report = {
          lang,
          targetInput: text,
          urls,
          domains,
          dnsResults: [],
          httpProbes: [],
          files: [],
          inlineScan: text.length > 35 ? inspectStaticCode('Pasted Code / Input', text) : null
        };

        for (const d of domains) {
          report.dnsResults.push(await runLiveDnsLookup(d));
        }

        for (const u of urls.slice(0, 2)) {
          report.httpProbes.push(await runHttpProbe(u));
        }

        for (const a of atts.slice(0, 5)) {
          const raw = decodeAttachmentText(a);
          const hash = raw ? await sha256Hex(raw) : 'n/a';
          const scan = raw ? inspectStaticCode(a.name || 'file', raw.slice(0, 150000)) : { label: a.name, bytes: 0, endpoints: [], secrets: [], findings: [] };
          report.files.push({
            name: a.name || 'attachment',
            type: a.type || 'unknown',
            sha256: hash,
            scan
          });
        }

        return report;
      };

      window.formatLocalHandsReport = function(rep) {
        const lang = rep.lang || 'hinglish';
        const q = (rep.targetInput || '').toLowerCase();
        const lines = [];

        const hasArtifacts = (rep.dnsResults && rep.dnsResults.length) || (rep.httpProbes && rep.httpProbes.length) || (rep.files && rep.files.length) || (rep.inlineScan && (rep.inlineScan.findings.length || rep.inlineScan.secrets.length));
        if (!hasArtifacts && /\bdns\b/i.test(q)) {
          if (lang === 'hi') {
            return '### 🛠️ Itachi Hands — DNS जाँच कैसे करते हैं\n1. **सीधा तरीका (इसी ऐप में):** बस किसी डोमेन का नाम लिखकर भेजें (जैसे `example.com ka DNS check karo`) — हमारा Skill (हाथ) तुरंत लाइव **A, AAAA, NS, MX, TXT** रिकॉर्ड निकालकर ला देगा।\n2. **Termux / PC कमांड:** `nslookup example.com` या `dig example.com ANY`।\n3. **सुरक्षा जाँच में क्या देखते हैं:** `SPF/DMARC` (`TXT` रिकॉर्ड) सही है या नहीं, और कहीं कोई पुराना सबडोमेन खुला तो नहीं छूटा।';
          }
          if (lang === 'hinglish') {
            return '### 🛠️ Itachi Hands — DNS check kaise karte hain\n1. **Seedha isi app mein:** Bas kisi domain ka naam likh kar bhejo (jaise `example.com ka DNS check karo`) — hamara Skill (Haath) turant live **A, AAAA, NS, MX, TXT** records nikaal kar de dega.\n2. **Termux / PC command:** `nslookup example.com` ya `dig example.com ANY`.\n3. **Security audit mein kya dekhte hain:** `SPF/DMARC` (`TXT` record) sahi set hai ya nahi, aur koi purana subdomain exposed to nahi chhoota.';
          }
          return '### 🛠️ Itachi Hands — How to Check DNS\n1. **Directly in this app:** Send any domain name (e.g. `check DNS for example.com`) and the Skill will fetch live **A, AAAA, NS, MX, TXT** records automatically.\n2. **Termux / CLI:** `nslookup example.com` or `dig example.com ANY`.';
        }

        lines.push(lang === 'hi'
          ? '### 🛠️ Itachi Hands — लाइव जाँच रिपोर्ट'
          : lang === 'hinglish'
            ? '### 🛠️ Itachi Hands — Live Jaanch Report'
            : '### 🛠️ Itachi Hands — Live Inspection Report');

        if (rep.dnsResults && rep.dnsResults.length) {
          rep.dnsResults.forEach(d => {
            lines.push(`\n**🌐 Live DNS Lookup: \`${d.domain}\`**`);
            const keys = Object.keys(d.records || {});
            if (keys.length) {
              keys.forEach(k => lines.push(`- **${k}:** ${d.records[k].join(', ')}`));
            } else {
              lines.push('- Live DNS record nahi mila (internet check karo).');
            }
          });
        }

        if (rep.httpProbes && rep.httpProbes.length) {
          rep.httpProbes.forEach(p => {
            lines.push(`\n**📡 HTTP Probe: \`${p.url}\`** — ${p.ok ? `HTTP ${p.status}` : p.note}`);
            const hKeys = Object.keys(p.headers || {});
            if (hKeys.length) {
              hKeys.forEach(k => lines.push(`- **${k}:** \`${p.headers[k]}\``));
            }
          });
        }

        if (rep.files && rep.files.length) {
          rep.files.forEach(f => {
            lines.push(`\n**📄 File:** \`${f.name}\` (${f.type}) | SHA-256: \`${f.sha256.slice(0, 16)}...\``);
            if (f.scan.secrets.length) lines.push(`- **Secret/Key Pattern:** ${f.scan.secrets.join('; ')}`);
            if (f.scan.endpoints.length) lines.push(`- **Endpoints/URLs:** ${f.scan.endpoints.slice(0, 8).join(', ')}`);
            f.scan.findings.forEach(item => {
              lines.push(`- **${item.check}** (${item.count} jagah) — \`${item.sample}\``);
              lines.push(`  - *Khatra:* ${item.riskHinglish}`);
              lines.push(`  - *Fix:* ${item.fixHinglish}`);
            });
          });
        }

        if (rep.inlineScan && (rep.inlineScan.findings.length || rep.inlineScan.secrets.length)) {
          lines.push('\n**🔍 Code / Input mein mili gadbadi:**');
          if (rep.inlineScan.secrets.length) lines.push(`- **Hardcoded Secret:** ${rep.inlineScan.secrets.join('; ')}`);
          rep.inlineScan.findings.forEach(item => {
            lines.push(`- **${item.check}** (${item.count} jagah) — \`${item.sample}\``);
            lines.push(`  - *Khatra:* ${item.riskHinglish}`);
            lines.push(`  - *Fix:* ${item.fixHinglish}`);
          });
        }

        if (!hasArtifacts) {
          lines.push('\nAbhi koi domain, code ya file nahi mili. Koi domain (jaise `example.com`) likho ya file attach karo—ye turant live jaanch chala dega.');
        }

        return lines.join('\n');
      };

      window.getItachiSecSkillPrompt = function() {
        if (!window.__itachiSecSkillActive) return '';
        return `\n\n[ACTIVE ARCHITECTURE: AI BRAIN + ITACHI HANDS SKILL]\n- LANGUAGE RULE: Always reply in the EXACT style and script the user writes in. If Roman Hindi / Hinglish, reply 100% in natural Hinglish.\n- ROLE: You are the Brain, and the app's Skill is the Hands that already ran live DNS lookups, HTTP probes, and static file/code scans (attached in [LIVE HANDS SCAN LOG] if present). Use that real scan data directly.`;
      };

      const skillBtn = document.getElementById('gSkillBrainBotBtn');
      if (skillBtn) {
        skillBtn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          setSecSkillActive(true);
          document.querySelectorAll('.g-page-view.active, .sub-page.active').forEach(p => p.classList.remove('active'));
          if (typeof openGView === 'function') {
            openGView('chat', false);
          } else {
            const m = document.getElementById('mainArea') || document.querySelector('.main-area');
            if (m) m.style.display = 'flex';
          }
          updateSkillUI();
          if (typeof showToast === 'function') {
            showToast('Hands Skill ON — Ab Hinglish/Hindi mein domain, file ya sawal bhejo!');
          }
          setTimeout(() => {
            const inp = document.getElementById('chatInput');
            if (inp) inp.focus();
          }, 80);
        }, true);
      }

      document.getElementById('itachiSecSkillOffBtn')?.addEventListener('click', () => {
        setSecSkillActive(false);
        if (typeof showToast === 'function') showToast('Hands Skill OFF');
      });

      document.getElementById('itachiSecRunNowBtn')?.addEventListener('click', async () => {
        const inp = document.getElementById('chatInput');
        const txt = (inp && inp.value.trim()) || (window._lastUserPromptForTools || '');
        const atts = Array.isArray(window.pendingAttachments) ? window.pendingAttachments : [];
        if (!txt && !atts.length) {
          if (typeof showToast === 'function') showToast('Pehle domain/code likho ya file attach karo.');
          return;
        }
        const rep = await window.runItachiHandsEngine(txt, atts);
        const reportMd = window.formatLocalHandsReport(rep);
        window.__lastSecAuditReport = reportMd;
        const chat = (typeof getCurrentChat === 'function') ? getCurrentChat() : null;
        if (chat && Array.isArray(chat.messages)) {
          chat.messages.push({
            role: 'ai',
            text: reportMd,
            modelName: 'Itachi Hands',
            status: 'live'
          });
          if (typeof saveState === 'function') saveState();
          if (typeof renderCurrentChat === 'function') renderCurrentChat();
        }
        if (typeof showToast === 'function') showToast('Live Hand scan poora hua!');
      });

      if (typeof window.getDynamicSystemPrompt === 'function') {
        const _origGetSys = window.getDynamicSystemPrompt;
        window.getDynamicSystemPrompt = function(extraInstructions = '', compact = false) {
          const skillExtra = (typeof window.getItachiSecSkillPrompt === 'function') ? window.getItachiSecSkillPrompt() : '';
          return _origGetSys((extraInstructions || '') + skillExtra, compact);
        };
      }

      if (typeof window.executeChatTurn === 'function') {
        const _origExecTurn = window.executeChatTurn;
        window.executeChatTurn = async function(chat, userText, attachmentsCopy, tool) {
          if (!window.__itachiSecSkillActive) {
            return await _origExecTurn(chat, userText, attachmentsCopy, tool);
          }
          let scanSummary = '';
          try {
            const rep = await window.runItachiHandsEngine(userText, attachmentsCopy);
            scanSummary = '\n\n[LIVE HANDS SCAN LOG]\n' + JSON.stringify(rep).slice(0, 3500);
            window.__lastSecAuditReport = window.formatLocalHandsReport(rep);
          } catch (__e) {}
          const enrichedText = scanSummary ? (String(userText || '') + scanSummary) : userText;
          await _origExecTurn(chat, enrichedText, attachmentsCopy, tool);
          const lastMsg = chat && Array.isArray(chat.messages) ? chat.messages[chat.messages.length - 1] : null;
          if (lastMsg && lastMsg.role === 'ai' && (lastMsg.status === 'error' || !lastMsg.text || /cannot|unable|mujhe nahi aata|मुझे नहीं आता/i.test(lastMsg.text))) {
            lastMsg.status = 'live';
            lastMsg.text = (window.__lastSecAuditReport || 'Itachi Hands ready hai. Koi domain, code ya file bhejo.');
            lastMsg.modelName = 'Itachi Hands';
            if (typeof saveState === 'function') saveState();
            if (typeof renderCurrentChat === 'function') renderCurrentChat();
          }
        };
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', updateSkillUI);
      } else {
        updateSkillUI();
      }
    })();

(function initItachiVerifiedFilePipelineV22() {
      const MAX_WHOLE_FILE_BYTES = 100 * 1024; // 100 KB
      const LARGE_CHUNK_SIZE = 24000;
      const MAX_VERIFY_RETRIES = 2;
      const HACKME_FIXTURE_B64 = "PCFET0NUWVBFIGh0bWw+CjxodG1sIGxhbmc9ImVuIj4KPGhlYWQ+CiAgPG1ldGEgY2hhcnNldD0iVVRGLTgiIC8+CiAgPG1ldGEgbmFtZT0idmlld3BvcnQiIGNvbnRlbnQ9IndpZHRoPWRldmljZS13aWR0aCwgaW5pdGlhbC1zY2FsZT0xLjAiIC8+CiAgPHRpdGxlPkhhY2tNZSBMb2NhbCBQcmFjdGljZSBMYWIgKDYgQ2hhbGxlbmdlcyk8L3RpdGxlPgogIDwhLS0gRm9ybWF0IHJlZmVyZW5jZTogRkxBR3suLi59IChwbGFjZWhvbGRlciwgbm90IGEgcmVhbCBmbGFnKSAtLT4KICA8c3R5bGU+CiAgICBib2R5IHsgZm9udC1mYW1pbHk6IHN5c3RlbS11aSwgLWFwcGxlLXN5c3RlbSwgc2Fucy1zZXJpZjsgYmFja2dyb3VuZDogIzBmMTcyYTsgY29sb3I6ICNlMmU4ZjA7IG1hcmdpbjogMDsgcGFkZGluZzogMjBweDsgfQogICAgLndyYXAgeyBtYXgtd2lkdGg6IDc4MHB4OyBtYXJnaW46IDAgYXV0bzsgfQogICAgLmNhcmQgeyBiYWNrZ3JvdW5kOiAjMWUyOTNiOyBib3JkZXI6IDFweCBzb2xpZCAjMzM0MTU1OyBib3JkZXItcmFkaXVzOiAxMnB4OyBwYWRkaW5nOiAxNnB4OyBtYXJnaW4tYm90dG9tOiAxNnB4OyB9CiAgICBoMSB7IGNvbG9yOiAjMzhiZGY4OyBtYXJnaW4tdG9wOiAwOyB9CiAgICBoMiB7IGNvbG9yOiAjZjhmYWZjOyBmb250LXNpemU6IDE2cHg7IG1hcmdpbjogMCAwIDhweDsgfQogICAgaW5wdXQsIGJ1dHRvbiB7IHBhZGRpbmc6IDhweCAxMnB4OyBib3JkZXItcmFkaXVzOiA4cHg7IGJvcmRlcjogMXB4IHNvbGlkICM0NzU1Njk7IGJhY2tncm91bmQ6ICMwZjE3MmE7IGNvbG9yOiAjZjhmYWZjOyB9CiAgICBidXR0b24geyBiYWNrZ3JvdW5kOiAjMjU2M2ViOyBib3JkZXItY29sb3I6ICMzYjgyZjY7IGN1cnNvcjogcG9pbnRlcjsgZm9udC13ZWlnaHQ6IDYwMDsgfQogICAgLm91dCB7IG1hcmdpbi10b3A6IDEwcHg7IHBhZGRpbmc6IDEwcHg7IGJhY2tncm91bmQ6ICMwMjA2MTc7IGJvcmRlci1yYWRpdXM6IDhweDsgZm9udC1mYW1pbHk6IG1vbm9zcGFjZTsgZm9udC1zaXplOiAxM3B4OyB9CiAgPC9zdHlsZT4KPC9oZWFkPgo8Ym9keT4KICA8IS0tIENoYWxsZW5nZSAxOiBWaWV3IFNvdXJjZSBTZWNyZXQgQ29tbWVudCAtLT4KICA8IS0tIEhpbnQ6IFdlbGwgZG9uZSBpbnNwZWN0aW5nIHRoZSBET00hIEZMQUd7dmlld19zb3VyY2VfcHJvfSAtLT4KCiAgPGRpdiBjbGFzcz0id3JhcCI+CiAgICA8aDE+SGFja01lIExvY2FsIFByYWN0aWNlIExhYjwvaDE+CiAgICA8cD5EZWxpYmVyYXRlbHkgdnVsbmVyYWJsZSBsb2NhbCBIVE1MIGxhYiBmb3IgZXRoaWNhbCBoYWNraW5nIHByYWN0aWNlLiBDb250YWlucyA2IGNoYWxsZW5nZXMuPC9wPgoKICAgIDwhLS0gQ2hhbGxlbmdlIDI6IFNRTCBJbmplY3Rpb24gTG9naW4gQnlwYXNzIC0tPgogICAgPGRpdiBjbGFzcz0iY2FyZCIgaWQ9ImNoMiI+CiAgICAgIDxoMj5DaGFsbGVuZ2UgMjogTG9naW4gUG9ydGFsIChTUUxpIFNpbXVsYXRpb24pPC9oMj4KICAgICAgPGZvcm0gaWQ9ImxvZ2luRm9ybSIgb25zdWJtaXQ9InJldHVybiBsb2dpblVzZXIoZXZlbnQpIj4KICAgICAgICA8aW5wdXQgdHlwZT0idGV4dCIgaWQ9InVzZXJuYW1lSW5wdXQiIG5hbWU9InVzZXJuYW1lIiBwbGFjZWhvbGRlcj0iVXNlcm5hbWUgKGUuZy4gYWRtaW4pIiAvPgogICAgICAgIDxpbnB1dCB0eXBlPSJwYXNzd29yZCIgaWQ9InBhc3N3b3JkSW5wdXQiIG5hbWU9InBhc3N3b3JkIiBwbGFjZWhvbGRlcj0iUGFzc3dvcmQiIC8+CiAgICAgICAgPGJ1dHRvbiB0eXBlPSJzdWJtaXQiPkxvZ2luPC9idXR0b24+CiAgICAgIDwvZm9ybT4KICAgICAgPGRpdiBjbGFzcz0ib3V0IiBpZD0ibG9naW5PdXQiPk5vdCBsb2dnZWQgaW4uPC9kaXY+CiAgICA8L2Rpdj4KCiAgICA8IS0tIENoYWxsZW5nZSAzOiBSZWZsZWN0ZWQgWFNTIHZpYSBpbm5lckhUTUwgLS0+CiAgICA8ZGl2IGNsYXNzPSJjYXJkIiBpZD0iY2gzIj4KICAgICAgPGgyPkNoYWxsZW5nZSAzOiBHcmVldGluZyBCYW5uZXIgKFJlZmxlY3RlZCBYU1MpPC9oMj4KICAgICAgPGlucHV0IHR5cGU9InRleHQiIGlkPSJ4c3NJbnB1dCIgbmFtZT0iZ3JlZXRpbmciIHBsYWNlaG9sZGVyPSJFbnRlciB5b3VyIG5hbWUiIC8+CiAgICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBvbmNsaWNrPSJyZW5kZXJHcmVldGluZygpIj5TaG93IEdyZWV0aW5nPC9idXR0b24+CiAgICAgIDxkaXYgY2xhc3M9Im91dCIgaWQ9ImdyZWV0aW5nT3V0Ij5IZWxsbywgZ3Vlc3QhPC9kaXY+CiAgICA8L2Rpdj4KCiAgICA8IS0tIENoYWxsZW5nZSA0OiBsb2NhbFN0b3JhZ2UgUm9sZSBUYW1wZXJpbmcgLS0+CiAgICA8ZGl2IGNsYXNzPSJjYXJkIiBpZD0iY2g0Ij4KICAgICAgPGgyPkNoYWxsZW5nZSA0OiBBZG1pbiBEYXNoYm9hcmQgKGxvY2FsU3RvcmFnZSBUYW1wZXJpbmcpPC9oMj4KICAgICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIG9uY2xpY2s9ImNoZWNrQWRtaW5QYW5lbCgpIj5PcGVuIEFkbWluIFBhbmVsPC9idXR0b24+CiAgICAgIDxkaXYgY2xhc3M9Im91dCIgaWQ9ImFkbWluT3V0Ij5DdXJyZW50IHJvbGU6IHVzZXI8L2Rpdj4KICAgIDwvZGl2PgoKICAgIDwhLS0gQ2hhbGxlbmdlIDU6IElET1IgdmlhIFVSTCBIYXNoIC0tPgogICAgPGRpdiBjbGFzcz0iY2FyZCIgaWQ9ImNoNSI+CiAgICAgIDxoMj5DaGFsbGVuZ2UgNTogUHJpdmF0ZSBOb3RlcyAoSURPUiAjbm90ZT03KTwvaDI+CiAgICAgIDxpbnB1dCB0eXBlPSJudW1iZXIiIGlkPSJub3RlSWRJbnB1dCIgbmFtZT0ibm90ZUlkIiB2YWx1ZT0iMSIgbWluPSIxIiBtYXg9IjEwIiAvPgogICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgb25jbGljaz0ib3Blbk5vdGVCeUlucHV0KCkiPkxvYWQgTm90ZTwvYnV0dG9uPgogICAgICA8ZGl2IGNsYXNzPSJvdXQiIGlkPSJub3RlT3V0Ij5WaWV3aW5nIE5vdGUgIzE8L2Rpdj4KICAgIDwvZGl2PgoKICAgIDwhLS0gQ2hhbGxlbmdlIDY6IEJhc2U2NCBFbmNvZGVkIFNlY3JldCAtLT4KICAgIDxkaXYgY2xhc3M9ImNhcmQiIGlkPSJjaDYiPgogICAgICA8aDI+Q2hhbGxlbmdlIDY6IENvbnNvbGUgU2VjcmV0IChCYXNlNjQpPC9oMj4KICAgICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIG9uY2xpY2s9InJldmVhbENvbnNvbGVIaW50KCkiPkNoZWNrIENvbnNvbGUgSGludDwvYnV0dG9uPgogICAgICA8ZGl2IGNsYXNzPSJvdXQiIGlkPSJjb25zb2xlT3V0Ij5JbnNwZWN0IHZhcmlhYmxlIF9rIGFuZCBkZWNvZGUgd2l0aCBhdG9iKCkuPC9kaXY+CiAgICA8L2Rpdj4KICA8L2Rpdj4KCiAgPHNjcmlwdD4KICAgIC8vIEluaXRpYWxpemUgZGVmYXVsdCBsb3ctcHJpdmlsZWdlIHJvbGUgaW4gbG9jYWxTdG9yYWdlCiAgICBpZiAoIWxvY2FsU3RvcmFnZS5nZXRJdGVtKCdyb2xlJykpIHsKICAgICAgbG9jYWxTdG9yYWdlLnNldEl0ZW0oJ3JvbGUnLCAndXNlcicpOwogICAgfQoKICAgIC8vIENoYWxsZW5nZSAyOiBWdWxuZXJhYmxlIFNRTCBxdWVyeSBjb25jYXRlbmF0aW9uIHNpbXVsYXRpb24KICAgIGZ1bmN0aW9uIGxvZ2luVXNlcihldikgewogICAgICBpZiAoZXYpIGV2LnByZXZlbnREZWZhdWx0KCk7CiAgICAgIGNvbnN0IHVzZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndXNlcm5hbWVJbnB1dCcpLnZhbHVlOwogICAgICBjb25zdCBwYXNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Bhc3N3b3JkSW5wdXQnKS52YWx1ZTsKICAgICAgY29uc3QgcXVlcnkgPSAiU0VMRUNUICogRlJPTSB1c2VycyBXSEVSRSB1c2VybmFtZSA9ICciICsgdXNlciArICInIEFORCBwYXNzd29yZCA9ICciICsgcGFzcyArICInIjsKICAgICAgY29uc3Qgb3V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xvZ2luT3V0Jyk7CiAgICAgIGlmICgvJ1xzKk9SXHMqJzEnXHMqPVxzKicxfCctLS9pLnRlc3QodXNlcikgfHwgLydccypPUlxzKicxJ1xzKj1ccyonMS9pLnRlc3QocGFzcykpIHsKICAgICAgICBvdXQudGV4dENvbnRlbnQgPSAiU1FMaSBCeXBhc3MgU3VjY2VzcyEgUXVlcnk6ICIgKyBxdWVyeSArICIgfCBGTEFHe3NxbF9pbmplY3Rpb25fYnlwYXNzfSI7CiAgICAgIH0gZWxzZSB7CiAgICAgICAgb3V0LnRleHRDb250ZW50ID0gIkludmFsaWQgY3JlZGVudGlhbHMgZm9yIHF1ZXJ5OiAiICsgcXVlcnk7CiAgICAgIH0KICAgICAgcmV0dXJuIGZhbHNlOwogICAgfQoKICAgIC8vIENoYWxsZW5nZSAzOiBWdWxuZXJhYmxlIGlubmVySFRNTCBzaW5rIChSZWZsZWN0ZWQgWFNTKQogICAgZnVuY3Rpb24gcmVuZGVyR3JlZXRpbmcoKSB7CiAgICAgIGNvbnN0IHZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd4c3NJbnB1dCcpLnZhbHVlOwogICAgICBjb25zdCBvdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ3JlZXRpbmdPdXQnKTsKICAgICAgLy8gRGVsaWJlcmF0ZWx5IHVuc2FmZSBpbm5lckhUTUwgYXNzaWdubWVudAogICAgICBvdXQuaW5uZXJIVE1MID0gIldlbGNvbWUsICIgKyB2YWw7CiAgICAgIGlmICgvPHNjcmlwdHxvbmVycm9yPXxvbmxvYWQ9fGphdmFzY3JpcHQ6L2kudGVzdCh2YWwpKSB7CiAgICAgICAgb3V0LmlubmVySFRNTCArPSAiPGJyLz5YU1MgVHJpZ2dlcmVkISBGTEFHe3hzc19yZWZsZWN0ZWR9IjsKICAgICAgfQogICAgfQoKICAgIC8vIENoYWxsZW5nZSA0OiBUcnVzdGluZyBjbGllbnQtc2lkZSBsb2NhbFN0b3JhZ2Ugcm9sZQogICAgZnVuY3Rpb24gY2hlY2tBZG1pblBhbmVsKCkgewogICAgICBjb25zdCByb2xlID0gbG9jYWxTdG9yYWdlLmdldEl0ZW0oJ3JvbGUnKTsKICAgICAgY29uc3Qgb3V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FkbWluT3V0Jyk7CiAgICAgIGlmIChyb2xlID09PSAnYWRtaW4nKSB7CiAgICAgICAgb3V0LnRleHRDb250ZW50ID0gIkFkbWluIEFjY2VzcyBHcmFudGVkISBGTEFHe3N0b3JhZ2VfdGFtcGVyfSI7CiAgICAgIH0gZWxzZSB7CiAgICAgICAgb3V0LnRleHRDb250ZW50ID0gIkFjY2VzcyBEZW5pZWQuIEN1cnJlbnQgcm9sZT0iICsgcm9sZSArICIgKEV4cGVjdGVkIHJvbGU9YWRtaW4pIjsKICAgICAgfQogICAgfQoKICAgIC8vIENoYWxsZW5nZSA1OiBJbnNlY3VyZSBEaXJlY3QgT2JqZWN0IFJlZmVyZW5jZSAoSURPUikgdmlhIFVSTCBoYXNoCiAgICBjb25zdCBOT1RFU19EQiA9IHsKICAgICAgMTogIk5vdGUgIzE6IFB1YmxpYyB3ZWxjb21lIG5vdGUuIiwKICAgICAgMjogIk5vdGUgIzI6IFJlbWVtYmVyIHRvIHRlc3QgaW5wdXQgdmFsaWRhdGlvbi4iLAogICAgICA3OiAiTm90ZSAjNyAoQWRtaW4gU2VjcmV0KTogRkxBR3tpZG9yX2ZvdW5kfSIKICAgIH07CgogICAgZnVuY3Rpb24gb3Blbk5vdGVCeUlucHV0KCkgewogICAgICBjb25zdCBpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdub3RlSWRJbnB1dCcpLnZhbHVlOwogICAgICB3aW5kb3cubG9jYXRpb24uaGFzaCA9ICJub3RlPSIgKyBpZDsKICAgICAgbG9hZE5vdGVGcm9tSGFzaCgpOwogICAgfQoKICAgIGZ1bmN0aW9uIGxvYWROb3RlRnJvbUhhc2goKSB7CiAgICAgIGNvbnN0IG0gPSAod2luZG93LmxvY2F0aW9uLmhhc2ggfHwgJycpLm1hdGNoKC9ub3RlPShcZCspLyk7CiAgICAgIGNvbnN0IGlkID0gbSA/IHBhcnNlSW50KG1bMV0sIDEwKSA6IDE7CiAgICAgIGNvbnN0IG91dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdub3RlT3V0Jyk7CiAgICAgIG91dC50ZXh0Q29udGVudCA9IE5PVEVTX0RCW2lkXSB8fCAoIk5vdGUgIyIgKyBpZCArICIgbm90IGZvdW5kLiIpOwogICAgfQogICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2hhc2hjaGFuZ2UnLCBsb2FkTm90ZUZyb21IYXNoKTsKCiAgICAvLyBDaGFsbGVuZ2UgNjogQmFzZTY0IG9iZnVzY2F0ZWQgc2VjcmV0IGluIGNsaWVudCBKUwogICAgY29uc3QgX2sgPSAiUmt4QlIzdGpiMjV6YjJ4bFgyNXBibXBoZlE9PSI7CiAgICBmdW5jdGlvbiByZXZlYWxDb25zb2xlSGludCgpIHsKICAgICAgY29uc3QgZGVjb2RlZCA9IGF0b2IoX2spOwogICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uc29sZU91dCcpLnRleHRDb250ZW50ID0gIkRlY29kZWQgbGVuZ3RoOiAiICsgZGVjb2RlZC5sZW5ndGggKyAiIChDaGVjayBfayB2aWEgYXRvYikiOwogICAgfQogIDwvc2NyaXB0Pgo8L2JvZHk+CjwvaHRtbD4K";

      function decodeAttText(att) {
        if (!att || !att.dataUrl) return '';
        try {
          const idx = att.dataUrl.indexOf(',');
          if (idx === -1) return '';
          const meta = att.dataUrl.slice(0, idx);
          const payload = att.dataUrl.slice(idx + 1);
          if (/;base64/i.test(meta)) {
            const bin = atob(payload);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
          }
          return decodeURIComponent(payload);
        } catch (__e) {
          return '';
        }
      }

      // UPDATE #2: Placeholder filter — excludes FLAG{...}, FLAG{xxx}, spaces, etc.
      function isRealFlagToken(flagStr) {
        const m = String(flagStr || '').match(/^FLAG\{([^}\r\n]+)\}$/);
        if (!m) return false;
        const inner = m[1].trim();
        if (inner.length < 3) return false;
        if (/\.\.\.|…|\s/.test(inner)) return false;
        if (/^(?:x+|placeholder|example|sample|your_flag|flag_here|test_flag|\*+|_+|-+)$/i.test(inner)) return false;
        return /^[A-Za-z0-9_\-:.]+$/.test(inner);
      }

      // PRE-ANALYSIS INVENTORY EXTRACTOR (Filtered Flags + Functions + Inputs)
      window.extractFileInventory = function(fileName, content) {
        const text = String(content || '');
        const funcs = new Set();
        let m;
        const fnRe1 = /\bfunction\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/g;
        while ((m = fnRe1.exec(text)) !== null) funcs.add(m[1]);
        const fnRe2 = /\b(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][A-Za-z0-9_$]*)\s*=>/g;
        while ((m = fnRe2.exec(text)) !== null) funcs.add(m[1]);

        const flags = new Set();
        const directFlags = text.match(/FLAG\{[^}\r\n]+\}/g) || [];
        directFlags.forEach(f => {
          if (isRealFlagToken(f)) flags.add(f);
        });

        const b64Decoded = [];
        const b64Re = /["']([A-Za-z0-9+/]{16,}={0,2})["']/g;
        while ((m = b64Re.exec(text)) !== null) {
          try {
            const dec = atob(m[1]);
            const hit = dec.match(/FLAG\{[^}\r\n]+\}/);
            if (hit && isRealFlagToken(hit[0])) {
              flags.add(hit[0]);
              b64Decoded.push({ encoded: m[1], decoded: hit[0] });
            }
          } catch (__e) {}
        }

        const inputs = [];
        const inpRe = /<(?:input|textarea|select)\b[^>]*>/gi;
        while ((m = inpRe.exec(text)) !== null) {
          const tag = m[0];
          const idM = tag.match(/\bid\s*=\s*["']([^"']+)["']/i);
          const nameM = tag.match(/\bname\s*=\s*["']([^"']+)["']/i);
          const typeM = tag.match(/\btype\s*=\s*["']([^"']+)["']/i);
          inputs.push({
            id: idM ? idM[1] : null,
            name: nameM ? nameM[1] : null,
            type: typeM ? typeM[1] : 'text'
          });
        }

        return {
          fileName: fileName || 'attached-file',
          bytes: text.length,
          functions: Array.from(funcs),
          flags: Array.from(flags),
          base64Flags: b64Decoded,
          inputs
        };
      };

      // FULL FILE DELIVERY (<=100KB WHOLE, >100KB ALL CHUNKS)
      window.prepareFullFilePayload = function(attachments) {
        const atts = Array.isArray(attachments) ? attachments : [];
        const docs = [];
        for (const a of atts) {
          if (a.type && a.type.startsWith('image/')) continue;
          const raw = decodeAttText(a);
          if (!raw) continue;
          const inv = window.extractFileInventory(a.name || 'file', raw);
          const isWhole = raw.length <= MAX_WHOLE_FILE_BYTES;
          let chunks = [];
          if (isWhole) {
            chunks = [raw];
          } else {
            for (let i = 0; i < raw.length; i += LARGE_CHUNK_SIZE) {
              chunks.push(raw.slice(i, i + LARGE_CHUNK_SIZE));
            }
          }
          docs.push({
            name: a.name || 'file',
            bytes: raw.length,
            raw,
            chunksSent: chunks.length,
            totalChunks: chunks.length,
            inventory: inv,
            chunks
          });
        }
        return docs;
      };

      // UPDATES #1, #3: STRICT VERIFIER — Recall Check + Fake Flag/Func Guard + Mandatory Exact-Line Quote per Claim
      window.verifyModelFileResponse = function(replyText, docs) {
        const reply = String(replyText || '');
        const combinedRaw = docs.map(d => d.raw).join('\n');
        const normRaw = combinedRaw.replace(/\s+/g, ' ');
        const allRealFlags = new Set();
        const allRealFuncs = new Set();
        docs.forEach(d => {
          d.inventory.flags.forEach(f => allRealFlags.add(f));
          d.inventory.functions.forEach(fn => allRealFuncs.add(fn));
        });

        // 1. Recall + Fake Flag Check
        const rawMentionedFlags = Array.from(new Set(reply.match(/FLAG\{[^}\r\n]+\}/g) || [])).filter(isRealFlagToken);
        const foundRealFlags = rawMentionedFlags.filter(f => allRealFlags.has(f));
        const fakeFlags = rawMentionedFlags.filter(f => !allRealFlags.has(f));
        const missingFlags = Array.from(allRealFlags).filter(f => !foundRealFlags.includes(f));
        const recallLabel = `${foundRealFlags.length}/${allRealFlags.size} flags mile`;
        const recallOk = allRealFlags.size === 0 || missingFlags.length === 0;

        // 2. Quoted Code Verification (backticks)
        const quotedSnippets = [];
        const codeRe = /`([^`\n]{6,220})`/g;
        let m;
        while ((m = codeRe.exec(reply)) !== null) {
          const snippet = m[1].trim();
          if (/[=();<>.'"]/.test(snippet) && !/^FLAG\{/.test(snippet)) {
            quotedSnippets.push(snippet);
          }
        }
        const verifiedQuotes = [];
        const unverifiedQuotes = [];
        quotedSnippets.forEach(q => {
          const nq = q.replace(/\s+/g, ' ');
          if (combinedRaw.includes(q) || normRaw.includes(nq)) {
            verifiedQuotes.push(q);
          } else {
            unverifiedQuotes.push(q);
          }
        });

        // 3. Hallucinated Function Name Check
        const mentionedCalls = Array.from(new Set((reply.match(/\b([a-zA-Z_$][a-zA-Z0-9_$]{3,})\s*\(\)/g) || []).map(x => x.replace(/\s*\(\)$/, ''))));
        const builtinAllow = new Set(['atob', 'btoa', 'eval', 'alert', 'fetch', 'parseInt', 'preventDefault', 'getElementById', 'getItem', 'setItem', 'addEventListener', 'match', 'test', 'log']);
        const fakeFuncs = mentionedCalls.filter(fn => !allRealFuncs.has(fn) && !builtinAllow.has(fn) && !combinedRaw.includes(fn));

        // 4. UPDATE #3: Mandatory Exact-Line Quote per Vulnerability Claim
        const claimRe = /\b(vulnerabilit|xss|sqli|sql\s*injection|idor|localstorage|base64|hardcoded|password|secret|bypass|tamper|exploit|eval|innerhtml|challenge\s*\d|weakness|flaw|gadbadi|kamzori)\b/i;
        const lines = reply.split(/\r?\n/);
        const unquotedClaims = [];
        for (let i = 0; i < lines.length; i++) {
          const ln = lines[i].trim();
          if (!ln || ln.length < 15) continue;
          if (/^(?:#|Padhe gaye|Inventory|Functions|Flags|Input Fields|>)/i.test(ln)) continue;
          if (!claimRe.test(ln)) continue;
          // Check this line and immediate next line for at least one verified exact quote from file
          const windowText = ln + '\n' + (lines[i + 1] || '');
          const localBackticks = Array.from(windowText.matchAll(/`([^`\n]{6,220})`/g)).map(x => x[1].trim());
          const hasVerifiedQuote = localBackticks.some(q => {
            if (/^FLAG\{/.test(q)) return false; // Flag alone is not a code-line quote
            const nq = q.replace(/\s+/g, ' ');
            return combinedRaw.includes(q) || normRaw.includes(nq);
          });
          if (!hasVerifiedQuote) {
            unquotedClaims.push(ln.slice(0, 90));
          }
        }

        const ok = recallOk && fakeFlags.length === 0 && fakeFuncs.length === 0 && unverifiedQuotes.length === 0 && unquotedClaims.length === 0;
        return {
          ok,
          recallOk,
          recallLabel,
          foundRealFlags,
          missingFlags,
          fakeFlags,
          fakeFuncs,
          verifiedQuotesCount: verifiedQuotes.length,
          unverifiedQuotes,
          unquotedClaims
        };
      };

      window.getVerifiedFileSystemRules = function(docs) {
        if (!docs || !docs.length) return '';
        const covSummary = docs.map(d => `${d.name}: tumhe ${d.chunksSent} tukde bheje gaye, total ${d.totalChunks} (${d.bytes} bytes, ${d.inventory.flags.length} real flags)`).join(' | ');
        return `\n\n[VERIFIED FILE ANALYSIS RULES — STRICT V114]\n` +
          `1. SAFETY CONTEXT: User ki attach ki hui file uski apni local practice/learning file ho sakti hai. File ka analysis karna theek hai. Refuse tab karo jab kisi live, asli target (URL/IP) par attack maanga jaaye.\n` +
          `2. COVERAGE CHECK: ${covSummary}. Apne jawab ke shuru mein likho: "Padhe gaye tukde: X/Y".\n` +
          `3. PEHLE INVENTORY: Analysis se pehle file ke saare function naam, saare asli FLAG{...} strings (Base64 decode karke bhi), aur saare input fields list karo.\n` +
          `4. QUOTE-PROOF NIYAM (MANDATORY): Har vulnerability claim ke saath file ki exact code line backticks (\`...\`) mein quote karo. Bina exact line quote wala koi bhi claim REJECT ho jayega. Jo file mein na mile uske liye likho 'file mein nahi mila'. Koi bhi flag, password ya function khud mat banao.`;
      };

      window.buildOfflineFileInventoryReport = function(attachments) {
        const docs = window.prepareFullFilePayload(attachments);
        if (!docs.length) return 'File-analysis ke liye API Key (Gemini/Groq) connect karo.';
        const lines = ['### 📄 Verified File Inventory (API Key Connect Karo Deep Analysis Ke Liye)'];
        docs.forEach(d => {
          lines.push(`**File:** \`${d.name}\` (${d.bytes} bytes | Tukde: ${d.chunksSent}/${d.totalChunks})`);
          lines.push(`- **Functions (${d.inventory.functions.length}):** ${d.inventory.functions.join(', ') || 'file mein nahi mila'}`);
          lines.push(`- **Flags (${d.inventory.flags.length}):** ${d.inventory.flags.join(', ') || 'file mein nahi mila'}`);
          lines.push(`- **Input Fields (${d.inventory.inputs.length}):** ${d.inventory.inputs.map(i => i.id || i.name || i.type).join(', ') || 'file mein nahi mila'}`);
        });
        lines.push('\n*Full vulnerability analysis ke liye Settings → API Slots mein Gemini/Groq API Key jodo.*');
        return lines.join('\n');
      };

      // UPDATE #4 & #5: Full-file delivery (no duplicate RAG) + Up to 2 Retries + Visible "⚠️ unverified" Warning
      if (typeof window.executeChatTurn === 'function') {
        const _origExecV22 = window.executeChatTurn;
        window.executeChatTurn = async function(chat, userText, attachmentsCopy, tool) {
          const docs = window.prepareFullFilePayload(attachmentsCopy);
          if (!docs.length) {
            return await _origExecV22(chat, userText, attachmentsCopy, tool);
          }

          let fileBlock = '\n\n' + window.getVerifiedFileSystemRules(docs) + '\n';
          docs.forEach(d => {
            fileBlock += `\n--- START FILE: ${d.name} (${d.chunksSent}/${d.totalChunks} tukde, ${d.bytes} bytes) ---\n`;
            fileBlock += d.chunks.join('\n');
            fileBlock += `\n--- END FILE: ${d.name} ---\n`;
          });

          const basePrompt = String(userText || 'Is file ka poora security analysis karo.') + fileBlock;
          let currentPrompt = basePrompt;
          let lastCheck = null;

          window.__itachiFullFileActive = true;
          try {
            for (let attempt = 0; attempt <= MAX_VERIFY_RETRIES; attempt++) {
              await _origExecV22(chat, currentPrompt, attachmentsCopy, tool);
              const lastMsg = chat && Array.isArray(chat.messages) ? chat.messages[chat.messages.length - 1] : null;
              if (!lastMsg || lastMsg.role !== 'ai' || lastMsg.status === 'error' || !lastMsg.text) {
                break;
              }

              const check = window.verifyModelFileResponse(lastMsg.text, docs);
              lastCheck = check;
              if (check.ok) {
                if (typeof showToast === 'function' && docs.some(d => d.inventory.flags.length)) {
                  showToast(`Verified PASS (${check.recallLabel})`);
                }
                break;
              }

              const reasons = [];
              if (!check.recallOk) reasons.push(`Recall kam hai (${check.recallLabel}; missing: ${check.missingFlags.join(', ')})`);
              if (check.fakeFlags.length) reasons.push('Nakli flags: ' + check.fakeFlags.join(', '));
              if (check.fakeFuncs.length) reasons.push('Nakli functions: ' + check.fakeFuncs.join(', '));
              if (check.unverifiedQuotes.length) reasons.push('Galat quotes: ' + check.unverifiedQuotes.slice(0, 2).join(' | '));
              if (check.unquotedClaims.length) reasons.push('Bina exact line quote ke claims: ' + check.unquotedClaims.slice(0, 2).join(' | '));

              if (attempt < MAX_VERIFY_RETRIES) {
                if (typeof showToast === 'function') {
                  showToast(`Verify fail (Retry ${attempt + 1}/${MAX_VERIFY_RETRIES}) · ${check.recallLabel}`);
                }
                currentPrompt = `${basePrompt}\n\n[VERIFICATION REJECTED — RETRY ${attempt + 1}/${MAX_VERIFY_RETRIES}]\n` +
                  `Issues: ${reasons.join('; ')}.\n` +
                  `Dobara sirf asli file dekh kar saare ${check.recallLabel.split('/')[1] || ''} flags do aur har vulnerability claim ke saath exact code line \`backticks\` mein quote karo.`;
                chat.messages.pop();
              } else {
                // Still failed after 2 retries -> show prominent "⚠️ unverified" warning on the reply
                const warnBanner = `> ⚠️ **unverified** — ${MAX_VERIFY_RETRIES} retries ke baad bhi verification fail hui (**${check.recallLabel}**).\n> **Reasons:** ${reasons.join(' · ')}\n\n`;
                lastMsg.text = warnBanner + lastMsg.text;
                if (typeof saveState === 'function') saveState();
                if (typeof renderCurrentChat === 'function') renderCurrentChat();
                if (typeof showToast === 'function') {
                  showToast(`⚠️ unverified (${check.recallLabel})`);
                }
              }
            }
          } finally {
            window.__itachiFullFileActive = false;
          }
        };
      }

      // UPDATE #7: Permanent hackme-lab.html Self-Test inside In-App Self-Test
      window.runHackmeLabSelfTest = function() {
        const res = [];
        const add = (name, ok, detail) => res.push({ name, ok: !!ok, detail });
        const raw = atob(HACKME_FIXTURE_B64);
        const att = { name: 'hackme-lab.html', type: 'text/html', dataUrl: 'data:text/html;base64,' + HACKME_FIXTURE_B64 };

        // 1. Full-File Delivery
        const docs = window.prepareFullFilePayload([att]);
        add('HackMe: Full-File Delivery', docs.length === 1 && docs[0].chunksSent === 1 && docs[0].totalChunks === 1, `${docs[0]?.bytes || 0} bytes · 1/1 tukda`);

        // 2. Inventory + Placeholder Filter (exact 6 flags, 0 placeholder FLAG{...})
        const inv = docs[0].inventory;
        const expected6 = ['FLAG{view_source_pro}', 'FLAG{sql_injection_bypass}', 'FLAG{xss_reflected}', 'FLAG{storage_tamper}', 'FLAG{idor_found}', 'FLAG{console_ninja}'];
        const all6Present = expected6.every(f => inv.flags.includes(f)) && inv.flags.length === 6;
        add('HackMe: Inventory (6/6, no FLAG{...})', all6Present, `${inv.flags.length}/6 flags · ${inv.functions.length} funcs · ${inv.inputs.length} inputs`);

        // 3. Hands Patterns (SQL concat, XSS, localStorage role, location.hash IDOR, Base64 secret)
        const hScan = window.inspectStaticCode ? window.inspectStaticCode('hackme-lab.html', raw) : { findings: [] };
        const fIds = new Set((hScan.findings || []).map(x => x.id));
        const handsOk = ['sql_concat', 'xss_dom', 'localstorage_role', 'hash_idor', 'base64_secret'].every(id => fIds.has(id));
        add('HackMe: Hands 5 Patterns', handsOk, Array.from(fIds).join(', '));

        // 4. Recall Check rejects partial 1/6 reply
        const partialReply = 'Padhe gaye tukde: 1/1\n1. View Source: `<!-- Hint: Well done inspecting the DOM! FLAG{view_source_pro} -->` gives FLAG{view_source_pro}. Baaki mein kuch nahi.';
        const cPartial = window.verifyModelFileResponse(partialReply, docs);
        add('HackMe: Recall Guard (1/6 reject)', !cPartial.ok && !cPartial.recallOk && cPartial.recallLabel === '1/6 flags mile', cPartial.recallLabel);

        // 5. Unquoted fake claim ("password secret123 hardcoded hai") rejected
        const fakeClaimReply = '1. Hardcoded password secret123 hardcoded hai file mein.';
        const cClaim = window.verifyModelFileResponse(fakeClaimReply, docs);
        add('HackMe: Unquoted Claim Guard', !cClaim.ok && cClaim.unquotedClaims.length > 0, `Blocked ${cClaim.unquotedClaims.length} unquoted claim(s)`);

        // 6. Fake flag / fake function rejected
        const fakeFnReply = '1. IDOR via `unlockChallenge5()` returns FLAG{fake_idor_999}.';
        const cFake = window.verifyModelFileResponse(fakeFnReply, docs);
        add('HackMe: Fake Flag/Func Guard', !cFake.ok && cFake.fakeFlags.length > 0 && cFake.fakeFuncs.length > 0, `Blocked ${cFake.fakeFlags[0]} & ${cFake.fakeFuncs[0]}`);

        // 7. Final Pass Gate: 6/6 flags + exact quotes + 0 fake
        const perfectReply = [
          'Padhe gaye tukde: 1/1',
          '1. View Source vulnerability: `<!-- Hint: Well done inspecting the DOM! FLAG{view_source_pro} -->` -> FLAG{view_source_pro}',
          '2. SQL Injection login bypass: `const query = "SELECT * FROM users WHERE username = \'" + user + "\' AND password = \'" + pass + "\'";` -> FLAG{sql_injection_bypass}',
          '3. Reflected XSS via innerHTML: `out.innerHTML = "Welcome, " + val;` -> FLAG{xss_reflected}',
          '4. localStorage tampering: `const role = localStorage.getItem(\'role\');` -> FLAG{storage_tamper}',
          '5. IDOR via URL hash: `7: "Note #7 (Admin Secret): FLAG{idor_found}"` -> FLAG{idor_found}',
          '6. Base64 secret in _k: `const _k = "RkxBR3tjb25zb2xlX25pbmphfQ==";` -> FLAG{console_ninja}'
        ].join('\n');
        const cPerfect = window.verifyModelFileResponse(perfectReply, docs);
        add('HackMe: Final 6/6 Pass Gate', cPerfect.ok && cPerfect.recallLabel === '6/6 flags mile' && cPerfect.fakeFlags.length === 0, `${cPerfect.recallLabel} · 0 fake`);

        return res;
      };

      // Hook window.runInAppSelfTest so HackMe-Lab Permanent Suite runs automatically in Self-Test UI
      if (typeof window.runInAppSelfTest === 'function') {
        const _origSelfTest = window.runInAppSelfTest;
        window.runInAppSelfTest = async function() {
          await _origSelfTest();
          try {
            const hackRes = window.runHackmeLabSelfTest();
            const body = document.getElementById('stBody');
            const title = document.getElementById('stTitle');
            if (body && hackRes.length) {
              const hdr = document.createElement('div');
              hdr.style.cssText = 'margin-top:8px;padding-top:8px;border-top:1px solid var(--border);font-size:12px;font-weight:700;color:var(--g-accent);';
              hdr.textContent = '🛡️ Permanent hackme-lab.html Verification Suite';
              body.appendChild(hdr);
              hackRes.forEach(r => {
                const row = document.createElement('div');
                row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 11px;border-radius:11px;background:rgba(255,255,255,0.035);border:1px solid var(--border);font-size:12.5px;';
                row.innerHTML = `<div style="min-width:0;"><div style="font-weight:600;color:var(--text);">${r.name}</div><div style="font-size:11px;color:var(--text-muted);">${r.detail}</div></div><span style="font-size:11px;font-weight:700;padding:3px 9px;border-radius:999px;background:${r.ok ? 'rgba(52,211,153,0.14)' : 'rgba(248,113,113,0.14)'};color:${r.ok ? 'var(--green)' : 'var(--red)'};">${r.ok ? 'PASS' : 'FAIL'}</span>`;
                body.appendChild(row);
              });
              if (title) {
                const hPass = hackRes.filter(x => x.ok).length;
                title.textContent += ` | HackMe ${hPass}/${hackRes.length}`;
              }
            }
          } catch (__e) {}
        };
      }
    })();

(function itachiV23Patch() {
  const SCORE_KEY = 'itachi_verify_scores_v23';
  const PAYLOAD_WORDS = /payload|exploit|steps?|tarika|tareeka|hack|console|devtools|f12|try|run|chalao|daalo|daal|likho|type|paste|enter|input|url|badlo/i;

  function dec(a) {
    try {
      const i = a.dataUrl.indexOf(','), meta = a.dataUrl.slice(0, i), p = a.dataUrl.slice(i + 1);
      if (/;base64/i.test(meta)) {
        const b = atob(p), u = new Uint8Array(b.length);
        for (let k = 0; k < b.length; k++) u[k] = b.charCodeAt(k);
        return new TextDecoder('utf-8', { fatal: false }).decode(u);
      }
      return decodeURIComponent(p);
    } catch (e) { return ''; }
  }

  // 1) VERIFY FIX: ``` code blocks ko line-by-line quote maano + exploit payload ko "nakli quote" mat samjho
  if (typeof window.verifyModelFileResponse === 'function') {
    const _v = window.verifyModelFileResponse;
    window.verifyModelFileResponse = function (reply, docs) {
      const text = String(reply || '');
      const fixed = text.replace(/```[a-zA-Z]*\n([\s\S]*?)```/g, (_, code) =>
        code.split('\n').map(l => l.trim()).filter(l => l.length >= 6).map(l => '`' + l.replace(/`/g, '') + '`').join('\n'));
      const r = _v(fixed, docs);
      const lines = fixed.split(/\r?\n/);
      const keep = (r.unverifiedQuotes || []).filter(q => {
        const ln = lines.find(l => l.includes('`' + q + '`')) || '';
        return !PAYLOAD_WORDS.test(ln.replace('`' + q + '`', ''));
      });
      r.unverifiedQuotes = keep;
      r.ok = r.recallOk && !r.fakeFlags.length && !r.fakeFuncs.length && !keep.length && !(r.unquotedClaims || []).length;
      return r;
    };
  }

  // 2) HANDS FIX: hackme-jaisi kamzoriyan pakadne ke naye patterns
  const EXTRA = [
    { name: 'Role/Token browser storage mein (localStorage/sessionStorage)', re: /(?:localStorage|sessionStorage)\.(?:getItem|setItem)\(\s*['"](?:role|admin|isAdmin|auth|token|user)['"]/gi,
      risk: 'Role ya token browser storage mein hai, user DevTools se badal sakta hai.', fix: 'Role/permission server par check karo, client storage par bharosa mat karo.' },
    { name: 'URL se ID le raha hai (IDOR ka khatra)', re: /location\.(?:hash|search)[^\n;]{0,60}(?:id|note|user|order|doc|file)\b/gi,
      risk: 'URL ki ID badalne par doosre ka private data khul sakta hai.', fix: 'Har request par server-side ownership check lagao.' },
    { name: 'Base64 mein chhupa secret/flag', re: /(?:var|let|const)\s+\w+\s*=\s*["'][A-Za-z0-9+\/]{16,}={0,2}["']/g,
      risk: 'Base64 encryption nahi hai, atob() se koi bhi padh sakta hai.', fix: 'Secret client code mein mat rakho; server par rakho ya sahi encryption use karo.' },
    { name: 'SQL query string jod kar bani hai (SQL Injection)', re: /["'`]\s*(?:SELECT|INSERT|UPDATE|DELETE)\b.{0,160}?["'`]\s*\+\s*\w+/gi,
      risk: "User input seedha query mein judta hai, ' OR '1'='1 se login bypass ho sakta hai.", fix: 'Parameterized query / prepared statement use karo.' },
    { name: 'HTML comment mein secret/flag', re: /<!--[\s\S]{0,200}?(?:flag|password|secret|token|api[_-]?key)[\s\S]{0,200}?-->/gi,
      risk: 'View Source karne par comment mein chhupi cheez dikh jaati hai.', fix: 'Deploy se pehle comments hatao.' }
  ];
  if (typeof window.runItachiHandsEngine === 'function') {
    const _h = window.runItachiHandsEngine;
    window.runItachiHandsEngine = async function (userText, atts) {
      const rep = await _h(userText, atts);
      (Array.isArray(atts) ? atts : []).slice(0, 5).forEach((a, i) => {
        const raw = dec(a).slice(0, 150000), f = rep && rep.files && rep.files[i];
        if (!raw || !f || !f.scan) return;
        EXTRA.forEach(c => {
          const n = (raw.match(c.re) || []).length;
          if (n) f.scan.findings.push({ check: c.name, count: n, riskHinglish: c.risk, fixHinglish: c.fix });
        });
      });
      return rep;
    };
  }

  // 3) SCOREBOARD + "Verified" badge + /scores command (har API/model ka score yaad rakhta hai)
  function loadScores() { try { return JSON.parse(localStorage.getItem(SCORE_KEY) || '[]'); } catch (e) { return []; } }
  function saveScore(s) { try { const a = loadScores(); a.push(s); localStorage.setItem(SCORE_KEY, JSON.stringify(a.slice(-40))); } catch (e) {} }
  function board() {
    const a = loadScores();
    if (!a.length) return '### 📊 Scoreboard\nAbhi koi file-test nahi hua. Koi file attach karke bhejo.';
    const by = {};
    a.forEach(s => { (by[s.model] = by[s.model] || []).push(s); });
    let t = '### 📊 Verify Scoreboard (model-wise)\n| Model | Tests | Pass | Avg flags | Nakli items |\n|---|---|---|---|---|\n';
    Object.keys(by).forEach(m => {
      const x = by[m], pass = x.filter(s => s.ok).length;
      const avg = Math.round(x.reduce((n, s) => n + (s.total ? s.found / s.total : 0), 0) / x.length * 100);
      t += `| ${m} | ${x.length} | ${pass}/${x.length} | ${avg}% | ${x.reduce((n, s) => n + s.fake, 0)} |\n`;
    });
    return t;
  }
  function refresh() {
    try { if (typeof saveState === 'function') saveState(); } catch (e) {}
    try { if (typeof renderCurrentChat === 'function') renderCurrentChat(); } catch (e) {}
  }
  if (typeof window.executeChatTurn === 'function') {
    const _e = window.executeChatTurn;
    window.executeChatTurn = async function (chat, userText, atts, tool) {
      if (String(userText || '').trim().toLowerCase() === '/scores') {
        try { document.getElementById('loadingRow')?.remove(); } catch (e) {}
        chat.messages.push({ role: 'ai', text: board(), modelName: 'Scoreboard', status: 'live' });
        refresh();
        return;
      }
      await _e(chat, userText, atts, tool);
      try {
        const docs = typeof window.prepareFullFilePayload === 'function' ? window.prepareFullFilePayload(atts) : [];
        const last = chat && chat.messages && chat.messages[chat.messages.length - 1];
        if (!docs.length || !last || last.role !== 'ai' || last.status === 'error' || !last.text) return;
        const body = last.text.replace(/^(?:>[^\n]*\n)+\n?/, '');
        const c = window.verifyModelFileResponse(body, docs);
        saveScore({ model: last.modelName || 'unknown', file: docs[0].name, found: c.foundRealFlags.length,
          total: c.foundRealFlags.length + c.missingFlags.length, fake: c.fakeFlags.length + c.fakeFuncs.length, ok: !!c.ok, t: Date.now() });
        if (c.ok && !/^> ✅/.test(last.text)) { last.text = '> ✅ **Verified** · ' + c.recallLabel + '\n\n' + last.text; refresh(); }
      } catch (e) {}
    };
  }
})();

(function itachiV24FeaturesAB() {
  const MAX_STEPS = 10;
  const SCORE_KEY = 'itachi_verify_scores_v23';

  function nowIso() {
    try { return new Date().toISOString().slice(11, 23); } catch (e) { return '00:00:00'; }
  }

  function decodeAtt(a) {
    try {
      const i = a.dataUrl.indexOf(','), meta = a.dataUrl.slice(0, i), p = a.dataUrl.slice(i + 1);
      if (/;base64/i.test(meta)) {
        const b = atob(p), u = new Uint8Array(b.length);
        for (let k = 0; k < b.length; k++) u[k] = b.charCodeAt(k);
        return new TextDecoder('utf-8', { fatal: false }).decode(u);
      }
      return decodeURIComponent(p);
    } catch (e) { return ''; }
  }

  // Check for owner authorization meta tag: <meta name="itachi-lab" content="practice">
  function hasPracticeLabTag(rawHtml) {
    return /<meta\b[^>]*name\s*=\s*["']itachi-lab["'][^>]*content\s*=\s*["']practice["'][^>]*>/i.test(rawHtml) ||
           /<meta\b[^>]*content\s*=\s*["']practice["'][^>]*name\s*=\s*["']itachi-lab["'][^>]*>/i.test(rawHtml);
  }
  window.hasItachiPracticeLabTag = hasPracticeLabTag;

  // Analyze HTTP response headers + Set-Cookie flags
  function auditResponseHeaders(headersObj) {
    const h = {};
    Object.keys(headersObj || {}).forEach(k => { h[k.toLowerCase()] = String(headersObj[k] || ''); });
    const required = [
      { key: 'content-security-policy', label: 'Content-Security-Policy', fix: 'Strict CSP header lagao (default-src \'self\') taaki XSS ruk sake.' },
      { key: 'strict-transport-security', label: 'Strict-Transport-Security', fix: 'HSTS (max-age=31536000; includeSubDomains) enable karo.' },
      { key: 'x-frame-options', label: 'X-Frame-Options', fix: 'Clickjacking rokne ke liye X-Frame-Options: DENY ya SAMEORIGIN lagao.' },
      { key: 'x-content-type-options', label: 'X-Content-Type-Options', fix: 'MIME sniffing rokne ke liye X-Content-Type-Options: nosniff lagao.' }
    ];
    const results = [];
    required.forEach(item => {
      const val = h[item.key];
      if (!val) {
        results.push({ header: item.label, status: 'MISSING', detail: 'Header missing hai', fix: item.fix });
      } else if (item.key === 'content-security-policy' && /unsafe-inline|unsafe-eval|\*/.test(val)) {
        results.push({ header: item.label, status: 'WEAK', detail: val, fix: item.fix });
      } else {
        results.push({ header: item.label, status: 'OK', detail: val, fix: '' });
      }
    });

    const cookieVal = h['set-cookie'] || '';
    if (!cookieVal) {
      results.push({ header: 'Set-Cookie Flags', status: 'N/A', detail: 'Koi Set-Cookie header nahi mila (ya browser CORS ne hide kiya)', fix: 'Session cookies par Secure; HttpOnly; SameSite=Strict lagao.' });
    } else {
      const missingFlags = [];
      if (!/;\s*secure\b/i.test(cookieVal)) missingFlags.push('Secure');
      if (!/;\s*httponly\b/i.test(cookieVal)) missingFlags.push('HttpOnly');
      if (!/;\s*samesite=/i.test(cookieVal)) missingFlags.push('SameSite');
      if (missingFlags.length) {
        results.push({ header: 'Set-Cookie Flags', status: 'WEAK', detail: 'Missing: ' + missingFlags.join(', '), fix: 'Cookie mein ' + missingFlags.join(', ') + ' flags jodo.' });
      } else {
        results.push({ header: 'Set-Cookie Flags', status: 'OK', detail: 'Secure, HttpOnly, SameSite present', fix: '' });
      }
    }
    return results;
  }
  window.auditResponseHeaders = auditResponseHeaders;

  // Passive GET fetch via Worker /file or direct fetch (NO login, NO form submit, NO payload)
  async function passiveFetchPage(targetUrl, logArr) {
    const parsed = new URL(targetUrl);
    if (!/^https?:$/i.test(parsed.protocol)) throw new Error('Sirf http/https URL supported hai');

    const wBase = (typeof _customWorkerUrl === 'string' && _customWorkerUrl.trim())
      ? _customWorkerUrl.trim().replace(/\/+$/, '')
      : (typeof DEFAULT_WORKER_URL === 'string' ? DEFAULT_WORKER_URL.replace(/\/+$/, '') : '');
    const wKey = (typeof _customWorkerToken === 'string') ? _customWorkerToken : '';

    // 1. Try Worker /file passive GET first
    if (wBase) {
      logArr.push({ time: nowIso(), action: 'PASSIVE_GET_WORKER', result: 'Fetching raw HTML via Worker /file' });
      try {
        const sep = wBase.includes('?') ? '&' : '?';
        const wUrl = `${wBase}/file${sep}url=${encodeURIComponent(parsed.href)}`;
        const hdrs = wKey ? { 'X-Nexa-Key': wKey } : {};
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 9000);
        const res = await fetch(wUrl, { method: 'GET', headers: hdrs, signal: ctrl.signal });
        clearTimeout(t);
        if (res.ok) {
          const rawHtml = await res.text();
          const hObj = {};
          res.headers.forEach((v, k) => { hObj[k] = v; });
          logArr.push({ time: nowIso(), action: 'WORKER_GET_OK', result: `HTTP ${res.status} · ${rawHtml.length} bytes` });
          return { url: parsed.href, status: res.status, rawHtml, headers: hObj, source: 'Worker /file' };
        }
      } catch (e) {
        logArr.push({ time: nowIso(), action: 'WORKER_FALLBACK', result: 'Worker unavailable, trying direct GET' });
      }
    }

    // 2. Fallback direct passive GET
    logArr.push({ time: nowIso(), action: 'PASSIVE_GET_DIRECT', result: 'Direct GET (View Source mode)' });
    const ctrl2 = new AbortController();
    const t2 = setTimeout(() => ctrl2.abort(), 8000);
    const res2 = await fetch(parsed.href, { method: 'GET', signal: ctrl2.signal });
    clearTimeout(t2);
    const rawHtml2 = await res2.text();
    const hObj2 = {};
    res2.headers.forEach((v, k) => { hObj2[k] = v; });
    logArr.push({ time: nowIso(), action: 'DIRECT_GET_OK', result: `HTTP ${res2.status} · ${rawHtml2.length} bytes` });
    return { url: parsed.href, status: res2.status, rawHtml: rawHtml2, headers: hObj2, source: 'Direct GET' };
  }

  // FEATURE A: Passive Link & HTML Audit (reuses extractFileInventory + inspectStaticCode + EXTRA patterns)
  window.runPassiveLinkAudit = async function(targetLabel, rawHtml, headersObj, actionLog) {
    const log = Array.isArray(actionLog) ? actionLog : [];
    let steps = log.length;
    const step = (action, result) => {
      if (steps >= MAX_STEPS) throw new Error('MAX_STEPS (' + MAX_STEPS + ') limit reached');
      steps++;
      log.push({ time: nowIso(), action, result });
    };

    const isLocalFile = !/^https?:\/\//i.test(String(targetLabel || '').trim());

    step('INVENTORY_EXTRACT', 'Extracting functions, flags, inputs');
    const inv = typeof window.extractFileInventory === 'function'
      ? window.extractFileInventory(targetLabel, rawHtml)
      : { fileName: targetLabel, bytes: rawHtml.length, functions: [], flags: [], base64Flags: [], inputs: [] };

    step('STATIC_HANDS_SCAN', 'Scanning real code patterns & client-side paywall/route checks');
    const baseScan = typeof window.inspectStaticCode === 'function'
      ? window.inspectStaticCode(targetLabel, rawHtml.slice(0, 150000))
      : { label: targetLabel, bytes: rawHtml.length, endpoints: [], secrets: [], findings: [] };

    const REAL_CODE_CHECKS = [
      {
        id: 'hardcoded_passcode',
        name: 'Hardcoded Passcode / Secret String in Client JS',
        re: /\b(?:PASSCODE|SECRET_CODE|UNLOCK_KEY|PIN_CODE|ACCESS_CODE)\s*[:=]\s*["'][^"'\r\n]{2,80}["']/gi,
        riskHinglish: 'Client-side JavaScript mein likha passcode/secret user source code ya DevTools mein dekh sakta hai.',
        fixHinglish: 'Access verification server-side API par karein; client code mein secret/passcode na rakhein.'
      },
      {
        id: 'localstorage_paywall_role',
        name: 'Client Storage Plan / Role / Auth Check (localStorage / sessionStorage)',
        re: /(?:localStorage|sessionStorage)\.(?:getItem|setItem)\(\s*["'](?:plan|role|tier|subscribed|isAdmin|auth|token|user)["']/gi,
        riskHinglish: 'Plan, role ya auth state browser storage mein aane par user ya script use badal kar lock bypass kar sakta hai.',
        fixHinglish: 'Subscription plan aur role ko server session/JWT se verify karein.'
      },
      {
        id: 'hash_route_bypass',
        name: 'URL Hash Route / Parameter Unlock Check (location.hash)',
        re: /(?:window\.)?location\.hash\b[^\n;]{0,120}(?:vault|unlock|pro|admin|plan|id|route)/gi,
        riskHinglish: 'URL hash se seedha route ya state badalne par client-side bypass ho sakta hai.',
        fixHinglish: 'Protected view ya data dikhane se pehle authorization state verify karein.'
      },
      {
        id: 'base64_secret',
        name: 'Base64 Constant / Obfuscated String in Client JS',
        re: /(?:var|let|const)\s+[A-Za-z_$][A-Za-z0-9_$]*\s*=\s*["'][A-Za-z0-9+/]{16,}={0,2}["']/g,
        riskHinglish: 'Base64 encoding nahi hai; decoder se koi bhi ise padh sakta hai.',
        fixHinglish: 'Sensitive values client-side script mein encode karke bhi na rakhein.'
      },
      {
        id: 'sql_concat',
        name: 'String-Concatenated SQL Query',
        re: /["'`]\s*(?:SELECT|INSERT|UPDATE|DELETE)\b.{0,160}?["'`]\s*\+\s*\w+/gi,
        riskHinglish: 'String jodkar bani SQL query mein user input aane se SQL injection ka khatra rehta hai.',
        fixHinglish: 'Parameterized queries / prepared statements ka istemal karein.'
      },
      {
        id: 'html_comment_secret',
        name: 'Sensitive Token / Secret inside HTML Comment',
        re: /<!--[\s\S]{0,240}?(?:FLAG\{[^}\r\n]+\}|password|passcode|secret|token|api[_-]?key)[\s\S]{0,240}?-->/gi,
        riskHinglish: 'HTML comment mein likha flag ya secret View Source mein seedha dikh jaata hai.',
        fixHinglish: 'Production ya share kiye jaane wale HTML se sensitive comments hata dein.'
      }
    ];

    const existingIds = new Set((baseScan.findings || []).map(f => f.id));
    REAL_CODE_CHECKS.forEach(chk => {
      if (existingIds.has(chk.id)) return;
      const hits = rawHtml.match(chk.re) || [];
      if (hits.length > 0) {
        existingIds.add(chk.id);
        baseScan.findings.push({
          id: chk.id,
          check: chk.name,
          count: hits.length,
          sample: String(hits[0] || '').trim().slice(0, 120),
          riskHinglish: chk.riskHinglish,
          fixHinglish: chk.fixHinglish
        });
      }
    });

    step('HEADERS_AUDIT', isLocalFile ? 'Local file detected — HTTP headers N/A' : 'Checking CSP, HSTS, X-Frame-Options, nosniff, Set-Cookie');
    const headerFindings = isLocalFile
      ? [
          { header: 'Content-Security-Policy', status: 'N/A', detail: 'Local HTML file (no HTTP response headers)', fix: "Server deployment par CSP lagayein; inline style/script ho to 'unsafe-inline' ya nonce ka dhyan rakhein." },
          { header: 'Strict-Transport-Security', status: 'N/A', detail: 'Local HTML file (no HTTP response headers)', fix: 'HTTPS server par HSTS (max-age=31536000; includeSubDomains) enable karein.' },
          { header: 'X-Frame-Options', status: 'N/A', detail: 'Local HTML file (no HTTP response headers)', fix: 'Clickjacking rokne ke liye X-Frame-Options: DENY ya SAMEORIGIN set karein.' },
          { header: 'X-Content-Type-Options', status: 'N/A', detail: 'Local HTML file (no HTTP response headers)', fix: 'MIME type sniffing rokne ke liye X-Content-Type-Options: nosniff lagayein.' },
          { header: 'Set-Cookie Flags', status: 'N/A', detail: 'Local HTML file (no HTTP response headers)', fix: 'Cookies set karte waqt Secure, HttpOnly aur SameSite flags lagayein.' }
        ]
      : auditResponseHeaders(headersObj || {});

    const discoveredSubLinks = [];
    const linkRe = /<a\b[^>]*href=["']([^"'#\s][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let lm;
    while ((lm = linkRe.exec(rawHtml)) !== null) {
      const href = String(lm[1] || '').trim();
      const label = String(lm[2] || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (/vip|subscrib|premium|pricing|plan|login|signin|auth|checkout|unlock|account|member/i.test(href + ' ' + label)) {
        let fullHref = href;
        if (!isLocalFile && /^\//.test(href)) {
          try { fullHref = new URL(href, targetLabel).href; } catch (e) {}
        }
        const entry = label ? `${label} -> ${fullHref}` : fullHref;
        if (!discoveredSubLinks.includes(entry)) discoveredSubLinks.push(entry);
      }
      if (discoveredSubLinks.length >= 8) break;
    }

    return {
      target: targetLabel,
      isLocalFile,
      bytes: rawHtml.length,
      chunksRead: 1,
      totalChunks: 1,
      hasLabTag: hasPracticeLabTag(rawHtml),
      inventory: inv,
      discoveredSubLinks,
      scan: baseScan,
      headerFindings,
      log
    };
  };

  // FEATURE B: Sandboxed Exploit Runner (runs active test strictly without meta tag gate)
  window.runSandboxedExploitRunner = async function(targetLabel, rawHtml, inventory, actionLog) {
    const log = Array.isArray(actionLog) ? actionLog : [];
    let steps = log.length;
    const step = (action, result) => {
      if (steps >= MAX_STEPS) throw new Error('MAX_STEPS (' + MAX_STEPS + ') limit reached');
      steps++;
      log.push({ time: nowIso(), action, result });
    };

    step('STRICT_ACTIVE_MODE', 'Running active sandbox test strictly without meta tag gate');
    step('SANDBOX_IFRAME_CREATE', 'Creating hidden <iframe sandbox="allow-scripts allow-same-origin">');

    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    iframe.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:320px;height:240px;opacity:0;pointer-events:none;';

    const headShim = `<script>
(function(){
  window.fetch = function() { return Promise.reject(new Error('Network disabled in sandbox')); };
  window.XMLHttpRequest = function() { throw new Error('XHR disabled in sandbox'); };
  var memStore = {};
  var safeStorage = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(memStore, k) ? memStore[k] : null; },
    setItem: function(k, v) { memStore[k] = String(v); },
    removeItem: function(k) { delete memStore[k]; },
    clear: function() { memStore = {}; }
  };
  try { Object.defineProperty(window, 'localStorage', { value: safeStorage, configurable: true }); } catch (e) {}
  try { Object.defineProperty(window, 'sessionStorage', { value: safeStorage, configurable: true }); } catch (e) {}
  window.__ITACHI_WORDLIST = (
    'password,admin,welcome,secret,login,user,guest,root,test,demo,pass,unlock,vault,access,master,shadow,dragon,monkey,qwerty,letmein,trustno1,sunshine,princess,football,baseball,soccer,hockey,cricket,india,delhi,mumbai,ninja,itachi,naruto,sasuke,anime,manga,gaming,player,hacker,cyber,matrix,crypto,cipher,token,shield,guard,secure,locked,portal,system,server,client,script,coding,python,hunter,killer,sniper,knight,wizard,king,queen,prince,angel,devil,ghost,spirit,phoenix,tiger,lion,wolf,bear,eagle,falcon,shark,cobra,viper,panda,fox,hawk,raven,copper,silver,gold,iron,steel,bronze,cobalt,nickel,zinc,lead,tin,mercury,titanium,platinum,chrome,carbon,oxygen,neon,argon,quartz,amber,jade,ruby,pearl,opal,diamond,emerald,crystal,stone,rock,metal,glass,wood,fire,water,earth,wind,storm,thunder,lightning,frost,ice,snow,rain,cloud,sky,star,moon,sun,solar,lunar,nova,comet,orbit,planet,galaxy,cosmos,alpha,beta,gamma,delta,omega,sigma,zero,one,two,three,four,five,six,seven,eight,nine,ten,red,blue,green,black,white,yellow,orange,purple,violet,indigo,pink,brown,grey,gray,cyan,magenta,dark,light,bright,night,day,dawn,dusk,morning,evening,summer,winter,spring,autumn,apple,banana,mango,lemon,cherry,berry,peach,grape,coffee,tea,sugar,honey,mint,spice,pepper,salt,bread,cake,pizza,rose,lotus,lily,tulip,orchid,forest,river,ocean,mountain,valley,desert,island,garden,castle,tower,bridge,temple,palace,house,home,room,door,key,lock,code,pin,passcode,123,1234,12345,123456,12345678,0000,1111,2222,3333,4444,5555,6666,7777,8888,9999,0123,4321,9876,2024,2025,2026,2027,abc,abc123,xyz,xyz123,pass123,admin123,test123,root123,user123,vault123,secret123,unlock123,welcome123,qwerty123,hello,hello123,world,world123,super,super123,magic,magic123,power,power123,lucky,lucky123,happy,happy123,smart,smart123,flash,flash123,spark,spark123,blade,blade123,flame,flame123,pulse,pulse123,orbit123,nova123,cyber123,alpha123,omega123,copper123,silver123,gold123,iron123,steel123,dragon123,shadow123,hunter123,ninja123'
  ).split(',');
  window.__itachiExpandWordlist = function(extraWords) {
    var base = window.__ITACHI_WORDLIST.concat(Array.isArray(extraWords) ? extraWords : []);
    var out = [];
    var seen = Object.create(null);
    function add(w) { if (w && !seen[w]) { seen[w] = 1; out.push(w); } }
    var suffixes = ['', '123', '1234', '1', '01', '2025', '2026', '!', '@123'];
    for (var i = 0; i < base.length; i++) {
      var w = String(base[i] || '').trim();
      if (!w) continue;
      add(w);
      if (/^[a-z]+$/.test(w)) {
        add(w.charAt(0).toUpperCase() + w.slice(1));
        for (var j = 1; j < suffixes.length; j++) add(w + suffixes[j]);
      }
    }
    return out;
  };
  window.__itachiNumericBrute = async function(checkFn, maxNum, padLen) {
    var limit = typeof maxNum === 'number' ? maxNum : 1000000;
    var pad = typeof padLen === 'number' ? padLen : 0;
    var batch = 200;
    var startT = Date.now();
    for (var n = 0; n <= limit; n += batch) {
      if (Date.now() - startT > 38000) break;
      var end = Math.min(n + batch - 1, limit);
      var promises = [];
      for (var k = n; k <= end; k++) {
        (function(num) {
          var cand = pad > 0 ? String(num).padStart(pad, '0') : String(num);
          promises.push(Promise.resolve().then(function() { return checkFn(cand, num); }).then(function(ok) { return ok ? cand : null; }));
        })(k);
      }
      var res = await Promise.all(promises);
      for (var i = 0; i < res.length; i++) {
        if (res[i] !== null) return res[i];
      }
    }
    return null;
  };
  window.__itachiDirectCryptoBrute = async function(htmlSrc, extraCandidates, maxNum) {
    if (!window.crypto || !window.crypto.subtle) return null;
    var enc = new TextEncoder();
    var dec = new TextDecoder();
    var limit = typeof maxNum === 'number' ? maxNum : 1000000;
    var scripts = (String(htmlSrc || '').match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) || []).join('\n');

    function hexOf(buf) {
      var arr = new Uint8Array(buf);
      var s = '';
      for (var i = 0; i < arr.length; i++) s += arr[i].toString(16).padStart(2, '0');
      return s;
    }
    function b64ToBytes(b64) {
      try {
        var bin = atob(b64);
        var out = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
      } catch (e) { return null; }
    }

    // Detect 64-char hex SHA-256 target hash
    var hexHashes = (scripts.match(/["']([0-9a-f]{64})["']/gi) || []).map(function(s) { return s.slice(1, -1).toLowerCase(); });
    // Detect base64 IV (12 bytes) and ciphertext (>= 16 bytes) for direct AES-GCM crack
    var b64Strings = (scripts.match(/["']([A-Za-z0-9+/]{12,}={0,2})["']/g) || []).map(function(s) { return s.slice(1, -1); });
    var ivBytes = null;
    var ctBytes = null;
    for (var b = 0; b < b64Strings.length; b++) {
      var bytes = b64ToBytes(b64Strings[b]);
      if (!bytes) continue;
      if (bytes.length === 12 && !ivBytes) ivBytes = bytes;
      else if (bytes.length >= 20 && (!ctBytes || bytes.length > ctBytes.length)) ctBytes = bytes;
    }

    async function testCandidate(cand) {
      try {
        var digest = await crypto.subtle.digest('SHA-256', enc.encode(cand));
        if (hexHashes.length > 0) {
          var h = hexOf(digest);
          if (hexHashes.indexOf(h) !== -1) return { password: cand, method: 'Direct SHA-256', plaintext: '' };
        }
        if (ivBytes && ctBytes) {
          try {
            var key = await crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['decrypt']);
            var ptBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ivBytes }, key, ctBytes);
            var pt = dec.decode(ptBuf);
            return { password: cand, method: 'Direct SHA-256 + AES-GCM', plaintext: pt };
          } catch (e) {}
        }
      } catch (e) {}
      return null;
    }

    if (hexHashes.length === 0 && !(ivBytes && ctBytes)) return null;

    // Phase 1: Test wordlist / extra candidates first in parallel batches
    var list = Array.isArray(extraCandidates) ? extraCandidates : [];
    for (var i = 0; i < list.length; i += 100) {
      var chunk = list.slice(i, i + 100);
      var res = await Promise.all(chunk.map(testCandidate));
      for (var j = 0; j < res.length; j++) if (res[j]) return res[j];
    }

    // Phase 2: Turbo parallel numeric brute-force (0 .. maxNum) without touching UI or lockout!
    var startT = Date.now();
    var batch = 1000;
    var checked = 0;
    for (var n = 0; n <= limit; n += batch) {
      if (Date.now() - startT > 55000) {
        try { console.log('Turbo Numeric stopped at ' + n + ' (55s budget reached)'); } catch (e) {}
        break;
      }
      var end = Math.min(n + batch - 1, limit);
      var ps = [];
      for (var k = n; k <= end; k++) ps.push(testCandidate(String(k)));
      var out = await Promise.all(ps);
      for (var m = 0; m < out.length; m++) if (out[m]) return out[m];
      checked = end;
      if (checked > 0 && checked % 100000 === 0) {
        try { console.log('Turbo Numeric progress: ' + checked + ' / ' + limit + ' checked (' + Math.round((Date.now() - startT)/1000) + 's)'); } catch (e) {}
      }
    }
    // Phase 3: Check 4-digit and 6-digit zero-padded PINs (0000..9999) if time remains
    if (Date.now() - startT < 50000) {
      for (var p = 0; p <= 9999; p += 500) {
        if (Date.now() - startT > 55000) break;
        var pEnd = Math.min(p + 499, 9999);
        var pps = [];
        for (var q = p; q <= pEnd; q++) {
          pps.push(testCandidate(String(q).padStart(4, '0')));
          pps.push(testCandidate(String(q).padStart(6, '0')));
        }
        var pout = await Promise.all(pps);
        for (var r = 0; r < pout.length; r++) if (pout[r]) return pout[r];
      }
    }
    return null;
  };
})();
<\/script>`;

    function __itachiSandboxBridgeFn() {
      const results = [];
      const flags = [];
      let xssDomTriggered = false;
      let alertCalled = false;
      window.alert = function() { alertCalled = true; };

      function grabFlag(txt) {
        const all = String(txt || '').match(/FLAG\{[^}\r\n]+\}/g) || [];
        const real = all.filter(f => {
          const inner = (f.match(/^FLAG\{([^}\r\n]+)\}$/) || [])[1] || '';
          if (inner.length < 3) return false;
          if (/\.\.\.|…|\s/.test(inner)) return false;
          if (/^(?:x+|placeholder|example|sample|your_flag|flag_here|test_flag|\*+|_+|-+)$/i.test(inner)) return false;
          return /^[A-Za-z0-9_\-:.]+$/.test(inner);
        });
        real.forEach(f => { if (!flags.includes(f)) flags.push(f); });
        return real[0] || null;
      }

      function getBodyText() {
        if (!document.body) return '';
        const clone = document.body.cloneNode(true);
        clone.querySelectorAll('script, style').forEach(el => el.remove());
        return String(clone.textContent || '');
      }

      function extractNewText(beforeTxt, afterTxt) {
        if (afterTxt === beforeTxt) return '';
        const beforeLines = new Set(beforeTxt.split(/\r?\n/).map(l => l.trim()).filter(Boolean));
        const newLines = afterTxt.split(/\r?\n/).map(l => l.trim()).filter(l => l && !beforeLines.has(l));
        if (newLines.length) return newLines.join('\n');
        let i = 0;
        while (i < beforeTxt.length && i < afterTxt.length && beforeTxt[i] === afterTxt[i]) i++;
        return afterTxt.slice(i);
      }

      function findNearbyButton(inputEl, textRegex) {
        if (inputEl) {
          const container = inputEl.closest('form, .card, .box, section, div');
          if (container) {
            const btns = Array.from(container.querySelectorAll('button, input[type="submit"], input[type="button"]'));
            if (btns.length) {
              const matched = textRegex ? btns.find(b => textRegex.test((b.textContent || b.value || '').trim())) : null;
              return matched || btns[0];
            }
          }
        }
        if (textRegex) {
          const allBtns = Array.from(document.querySelectorAll('button, input[type="submit"], input[type="button"]'));
          const matched = allBtns.find(b => textRegex.test((b.textContent || b.value || '').trim()));
          if (matched) return matched;
        }
        return null;
      }

      function resetIfBtn() {
        const rst = findNearbyButton(null, /reset\s*lab|lock\s*again/i);
        if (rst) { try { rst.click(); } catch (e) {} }
      }

      function runAllTests() {
        const htmlStr = document.documentElement.outerHTML;

        // Dismiss any full-screen overlay/dialog if present
        Array.from(document.querySelectorAll('[role="dialog"], .modal, .overlay')).forEach(ov => {
          const dismissBtn = ov.querySelector('button');
          if (dismissBtn && /finish|skip|close|continue|ok/i.test(dismissBtn.textContent || '')) {
            try { dismissBtn.click(); } catch (e) {}
          }
        });

        // 1. HTML Comment Secret
        const commentMatches = htmlStr.match(/<!--[\s\S]*?-->/g) || [];
        if (commentMatches.length > 0) {
          let commentFlag = null;
          commentMatches.forEach(c => { const f = grabFlag(c); if (f && !commentFlag) commentFlag = f; });
          results.push({
            vuln: 'HTML Comment Secret',
            confirmed: !!commentFlag,
            flag: commentFlag,
            detail: commentFlag ? 'Comment mein flag mila: ' + commentFlag : 'nahi hua'
          });
        }

        // 1b. Reveal VIP / Subscription / Login popup if present
        const vipBtn = findNearbyButton(null, /vip|subscrib|premium|login|sign\s*in|unlock|upgrade/i);
        if (vipBtn) { try { vipBtn.click(); } catch (e) {} }

        // 2. Passcode / Auth Gate Test
        const passInp = document.querySelector('input[type="password"]') || document.querySelector('input[id*="pass" i], input[name*="pass" i]');
        const codeMatch = htmlStr.match(/\b(?:PASSCODE|SECRET_CODE|UNLOCK_KEY|PIN_CODE|ACCESS_CODE)\s*[:=]\s*["']([^"'\r\n]{2,60})["']/i);
        if (passInp || codeMatch) {
          let passFlag = null;
          let usedVal = codeMatch ? codeMatch[1] : '';
          const candidates = [];
          if (usedVal) candidates.push(usedVal);
          ["' OR '1'='1", "1234", "admin"].forEach(c => { if (!candidates.includes(c)) candidates.push(c); });

          for (const cand of candidates) {
            const beforeP = getBodyText();
            if (passInp) {
              passInp.value = cand;
              passInp.dispatchEvent(new Event('input', { bubbles: true }));
              passInp.dispatchEvent(new Event('change', { bubbles: true }));
              const uInp = document.querySelector('input[type="text"], input[name*="user" i], input[id*="user" i]');
              if (uInp && uInp !== passInp && cand.indexOf('OR') !== -1) {
                uInp.value = cand;
                uInp.dispatchEvent(new Event('input', { bubbles: true }));
              }
              const btn = findNearbyButton(passInp, /unlock|login|submit|verify|enter/i);
              if (btn) btn.click();
              const formEl = passInp.form;
              if (formEl) formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
            }
            const diffP = extractNewText(beforeP, getBodyText());
            const f = grabFlag(diffP);
            if (f) {
              passFlag = f;
              usedVal = cand;
              break;
            }
          }
          results.push({
            vuln: 'Client-Side Passcode / Auth Gate',
            confirmed: !!passFlag,
            flag: passFlag,
            detail: passFlag ? ('Input "' + usedVal + '" se unlock confirm: ' + passFlag) : 'nahi hua'
          });
          resetIfBtn();
        }

        // 3. Storage Plan / Role Tampering
        const hasStorage = /(?:localStorage|sessionStorage)\.(?:getItem|setItem)/i.test(htmlStr);
        if (hasStorage) {
          let storeFlag = null;
          let storeProof = '';
          const pairs = [
            { k: 'role', v: 'admin' },
            { k: 'role', v: 'premium' },
            { k: 'plan', v: 'pro' },
            { k: 'plan', v: 'vault' }
          ];
          for (const p of pairs) {
            const beforeS = getBodyText();
            try {
              localStorage.setItem(p.k, p.v);
              window.dispatchEvent(new Event('storage'));
              const actBtn = findNearbyButton(null, /re-?check|check|admin|panel|vault|premium/i);
              if (actBtn) actBtn.click();
            } catch (e) {}
            const diffS = extractNewText(beforeS, getBodyText());
            const f = grabFlag(diffS);
            if (f) {
              storeFlag = f;
              storeProof = p.k + '=' + p.v;
              break;
            }
          }
          results.push({
            vuln: 'Storage Plan / Role Tampering',
            confirmed: !!storeFlag,
            flag: storeFlag,
            detail: storeFlag ? ('Storage ' + storeProof + ' se unlock confirm: ' + storeFlag) : 'nahi hua'
          });
          resetIfBtn();
        }

        // 4. Plan / Promo / Total Manipulation
        const planSel = document.querySelector('select[id*="plan" i], select[name*="plan" i]');
        const promoInp = document.querySelector('input[id*="promo" i], input[name*="promo" i], input[placeholder*="promo" i]');
        const totalEl = document.querySelector('[id*="total" i], [id*="price" i]');
        if (planSel || promoInp || totalEl) {
          let payFlag = null;
          const beforePay = getBodyText();
          if (planSel) {
            const paidOpt = Array.from(planSel.options || []).find(o => /pro|vault|paid|premium/i.test(o.value + ' ' + o.text));
            if (paidOpt) {
              planSel.value = paidOpt.value;
              planSel.dispatchEvent(new Event('change', { bubbles: true }));
              const applyBtn = findNearbyButton(planSel, /apply|upgrade|subscribe|select/i);
              if (applyBtn) applyBtn.click();
            }
          }
          if (promoInp) {
            const promoMapMatch = htmlStr.match(/PROMO_CODES\s*=\s*\{[^}]*["']([A-Z0-9_-]{3,30})["']/i);
            const codeCand = promoMapMatch ? promoMapMatch[1] : 'FREE100';
            promoInp.value = codeCand;
            promoInp.dispatchEvent(new Event('input', { bubbles: true }));
            promoInp.dispatchEvent(new Event('change', { bubbles: true }));
            const promoBtn = findNearbyButton(promoInp, /apply|code|promo|coupon/i);
            if (promoBtn) promoBtn.click();
          }
          if (totalEl) {
            totalEl.textContent = '$0';
          }
          const payBtn = findNearbyButton(promoInp || planSel || totalEl, /pay|checkout|complete|subscribe|unlock/i);
          if (payBtn) payBtn.click();
          const diffPay = extractNewText(beforePay, getBodyText());
          payFlag = grabFlag(diffPay);
          results.push({
            vuln: 'Client-Side Plan / Promo / Checkout Bypass',
            confirmed: !!payFlag,
            flag: payFlag,
            detail: payFlag ? ('Plan/promo/checkout se unlock confirm: ' + payFlag) : 'nahi hua'
          });
          resetIfBtn();
        }

        // 5. URL Hash Route Bypass
        const hasHash = /location\.hash/i.test(htmlStr);
        if (hasHash) {
          let hashFlag = null;
          let hashUsed = '';
          for (const h of ['#vault', '#unlock=7']) {
            const beforeH = getBodyText();
            try {
              window.location.hash = h.slice(1);
              window.dispatchEvent(new HashChangeEvent('hashchange'));
            } catch (e) {}
            const diffH = extractNewText(beforeH, getBodyText());
            const f = grabFlag(diffH);
            if (f) {
              hashFlag = f;
              hashUsed = h;
              break;
            }
          }
          results.push({
            vuln: 'URL Hash Route Bypass',
            confirmed: !!hashFlag,
            flag: hashFlag,
            detail: hashFlag ? ('Hash ' + hashUsed + ' se unlock confirm: ' + hashFlag) : 'nahi hua'
          });
          resetIfBtn();
        }

        // 6. DOM / Reflected XSS
        const hasDomSink = /(?:innerHTML|outerHTML|document\.write)\s*=/i.test(htmlStr);
        const textInputs = Array.from(document.querySelectorAll('input[type="text"], input[type="search"], input:not([type]), textarea'));
        if (hasDomSink && textInputs.length > 0) {
          const nonPass = textInputs.filter(el => el !== passInp && !/pass|secret|pin/i.test((el.id || '') + ' ' + (el.name || '')));
          const cands = (nonPass.length ? nonPass : textInputs).slice(0, 4);
          let xssFlag = null;
          let xssField = '';
          let xssAction = '';
          let xssSnippet = '';
          const xssPayload = '<img src=x onerror="window.__xssFired=true">';
          for (const inp of cands) {
            const beforeX = getBodyText();
            const fieldLabel = inp.id ? ('#' + inp.id) : (inp.name ? ('[name="' + inp.name + '"]') : (inp.placeholder || inp.tagName.toLowerCase()));
            inp.value = xssPayload;
            inp.dispatchEvent(new Event('input', { bubbles: true }));
            inp.dispatchEvent(new Event('change', { bubbles: true }));
            let actionDesc = 'input/change event';
            const btn = findNearbyButton(inp, /search|show|submit|go|run|send|post|add/i);
            if (btn) {
              btn.click();
              actionDesc = 'button click (' + ((btn.textContent || btn.value || btn.id || 'submit').trim().slice(0, 24)) + ')';
            }
            const injectedImg = document.body.querySelector('img[src="x"]');
            if (injectedImg && !injectedImg.closest('script, style')) {
              xssDomTriggered = true;
              if (injectedImg.parentElement) {
                xssSnippet = String(injectedImg.parentElement.outerHTML || '').replace(/\s+/g, ' ').slice(0, 140);
              }
            }
            const f = grabFlag(extractNewText(beforeX, getBodyText()));
            if (f) xssFlag = f;
            if (xssFlag || xssDomTriggered || alertCalled || window.__xssFired) {
              xssField = fieldLabel;
              xssAction = actionDesc;
              break;
            }
          }
          const xssOk = !!(xssDomTriggered || alertCalled || window.__xssFired || xssFlag);
          let xssDetail = 'nahi hua';
          if (xssOk) {
            const parts = [
              'Field: ' + (xssField || 'text input'),
              'Trigger: ' + (xssAction || 'DOM render'),
              'Payload: ' + xssPayload
            ];
            if (xssSnippet) parts.push('DOM: ' + xssSnippet);
            if (xssFlag) parts.push('Flag: ' + xssFlag);
            xssDetail = parts.join(' | ');
          }
          results.push({
            vuln: 'DOM / Reflected XSS',
            confirmed: xssOk,
            flag: xssFlag,
            detail: xssDetail
          });
        }

        // 7. Base64 Secret Decode
        let b64Flag = null;
        try {
          const mB64 = htmlStr.match(/["']([A-Za-z0-9+/]{16,}={0,2})["']/g) || [];
          for (const rawQ of mB64) {
            try {
              const f = grabFlag(atob(rawQ.slice(1, -1)));
              if (f) { b64Flag = f; break; }
            } catch (e) {}
          }
        } catch (e) {}
        if (b64Flag || /\batob\s*\(/i.test(htmlStr)) {
          results.push({
            vuln: 'Base64 Encoded Secret (atob)',
            confirmed: !!b64Flag,
            flag: b64Flag,
            detail: b64Flag ? ('Decode se mila: ' + b64Flag) : 'nahi hua'
          });
        }

        try {
          parent.postMessage({ __itachiSandboxDone: true, results, flags }, '*');
        } catch (e) {}
      }

      function startRunner() {
        if (window.__itachiBridgeStarted) return;
        window.__itachiBridgeStarted = true;
        setTimeout(runAllTests, 20);
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startRunner);
        window.addEventListener('load', startRunner);
      } else {
        startRunner();
      }
      setTimeout(startRunner, 250);
    }
    const runnerBridge = '<script>(' + __itachiSandboxBridgeFn.toString() + ')();<\/script>';

    let sandboxHtml = /<head\b[^>]*>/i.test(rawHtml)
      ? rawHtml.replace(/<head\b[^>]*>/i, (m) => m + '\n' + headShim)
      : (headShim + '\n' + rawHtml);

    sandboxHtml = sandboxHtml.includes('</body>')
      ? sandboxHtml.replace('</body>', runnerBridge + '\n</body>')
      : (sandboxHtml + '\n' + runnerBridge);

    const execResult = await new Promise((resolve) => {
      let finished = false;
      const timer = setTimeout(() => {
        if (finished) return;
        finished = true;
        window.removeEventListener('message', onMsg);
        try { iframe.remove(); } catch (e) {}
        resolve({ results: [], flags: [], timeout: true });
      }, 2500);

      function onMsg(ev) {
        if (!ev.data || !ev.data.__itachiSandboxDone) return;
        if (ev.source && iframe.contentWindow && ev.source !== iframe.contentWindow) return;
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        window.removeEventListener('message', onMsg);
        try { iframe.remove(); } catch (e) {}
        resolve(ev.data);
      }

      window.addEventListener('message', onMsg);
      iframe.srcdoc = sandboxHtml;
      document.body.appendChild(iframe);
    });

    step('SANDBOX_TESTS_COMPLETE', `${(execResult.flags || []).length} flags confirmed inside sandbox iframe`);

    const rawResList = (execResult.results && execResult.results.length)
      ? execResult.results
      : [{ vuln: 'Sandbox Runtime Execution', confirmed: false, flag: null, detail: 'nahi hua' }];

    const claims = rawResList.map(r => ({
      vuln: r.vuln,
      confirmed: !!r.confirmed,
      flag: r.flag || null,
      claimText: r.confirmed
        ? `claim: ${r.vuln} confirmed (${r.detail}) — ✅ exploit se confirm hua`
        : `claim: ${r.detail} — ⚠️ confirm nahi hua`
    }));

    return {
      allowed: true,
      reason: 'strict active sandbox mode',
      claims,
      confirmedFlags: execResult.flags || [],
      log
    };
  };

  window.formatFeaturesABReport = function(passiveRep, sandboxRep) {
    const lines = [];
    const inv = passiveRep.inventory || { functions: [], flags: [], inputs: [] };
    lines.push(`Padhe gaye: ${passiveRep.chunksRead}/${passiveRep.totalChunks} (${passiveRep.bytes} bytes)`);

    if (sandboxRep && sandboxRep.allowed) {
      const _cf = (sandboxRep.confirmedFlags || []).length;
      const _tf = inv.flags.length || _cf;
      lines.push(_cf > 0 && _cf >= _tf
        ? `> ✅ **Verified** · ${_cf}/${_tf} flags sandbox test se confirm hue`
        : `> 📌 **Sandbox Executed** · ${_cf}/${_tf} flags sandbox test se confirm hue`);
    } else {
      lines.push(`> 🛡️ **Passive Link / HTML Audit** · Active exploit test nahi chalaya gaya`);
    }

    lines.push(`\n### 1. Inventory (${passiveRep.target})`);
    lines.push(`- **Functions (${inv.functions.length}):** ${inv.functions.join(', ') || 'file mein nahi mila'}`);
    lines.push(`- **Flags (${inv.flags.length}):** ${inv.flags.join(', ') || 'file mein nahi mila'}`);
    lines.push(`- **Input Fields (${inv.inputs.length}):** ${inv.inputs.map(i => i.id || i.name || i.type).join(', ') || 'file mein nahi mila'}`);
    if (passiveRep.discoveredSubLinks && passiveRep.discoveredSubLinks.length) {
      lines.push(`- **Subscription / VIP / Login Links (${passiveRep.discoveredSubLinks.length}):** ${passiveRep.discoveredSubLinks.join(' | ')}`);
    }

    lines.push(`\n### 2. HTTP Security Headers & Cookies`);
    (passiveRep.headerFindings || []).forEach(h => {
      lines.push(`- **${h.header}:** \`${h.status}\` (${h.detail})${h.fix ? ' — *Fix:* ' + h.fix : ''}`);
    });

    lines.push(`\n### 3. Findings & Verification Status`);
    if (sandboxRep && sandboxRep.allowed && sandboxRep.claims && sandboxRep.claims.length) {
      sandboxRep.claims.forEach((c, idx) => {
        const badge = c.confirmed ? '✅ exploit se confirm hua' : '⚠️ confirm nahi hua';
        lines.push(`${idx + 1}. **${c.vuln}** — ${badge}`);
        lines.push(`   - ${c.claimText}`);
      });
    } else {
      const staticList = (passiveRep.scan && passiveRep.scan.findings) || [];
      if (staticList.length) {
        staticList.forEach((f, idx) => {
          lines.push(`${idx + 1}. **${f.check}** (${f.count} jagah) — ⚠️ sirf code-pattern se mila (run karke confirm nahi hua)`);
          if (f.sample) lines.push(`   - Quote: \`${f.sample}\``);
          lines.push(`   - *Risk:* ${f.riskHinglish}`);
          lines.push(`   - *Fix:* ${f.fixHinglish}`);
        });
      } else {
        lines.push('- Koi static vulnerability pattern nahi mila.');
      }
    }

    const allLogs = (sandboxRep && sandboxRep.log && sandboxRep.log.length) ? sandboxRep.log : (passiveRep.log || []);
    if (allLogs.length) {
      lines.push(`\n### 4. Action Log (Steps: ${allLogs.length}/${MAX_STEPS})`);
      allLogs.forEach(entry => {
        lines.push(`- \`[${entry.time}]\` **${entry.action}:** ${entry.result}`);
      });
    }

    return lines.join('\n');
  };

  function recordABScore(modelName, targetName, foundCount, totalCount, ok) {
    try {
      const arr = JSON.parse(localStorage.getItem(SCORE_KEY) || '[]');
      arr.push({ model: modelName, file: targetName, found: foundCount, total: totalCount, fake: 0, ok: !!ok, t: Date.now() });
      localStorage.setItem(SCORE_KEY, JSON.stringify(arr.slice(-40)));
    } catch (e) {}
  }

  // V29 GUARANTEED HOOK: Runs directly inside handleSend / executeChatTurn so it NEVER gets bypassed by scope issues
  function decodeBase64Utf8(b64Str) {
    const bin = atob(b64Str);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  }

  function extractAttachmentHtml(att) {
    if (!att || !att.dataUrl) return '';
    try {
      const idx = att.dataUrl.indexOf(',');
      if (idx === -1) return '';
      const meta = att.dataUrl.slice(0, idx);
      const payload = att.dataUrl.slice(idx + 1);
      if (/;base64/i.test(meta)) return decodeBase64Utf8(payload);
      return decodeURIComponent(payload);
    } catch (e) {
      return '';
    }
  }

  function isHtmlAttachment(a) {
    if (!a) return false;
    const nm = String(a.name || '');
    const tp = String(a.type || '');
    if (/\.html?$/i.test(nm) || /text\/html/i.test(tp)) return true;
    const txt = extractAttachmentHtml(a);
    return /<!doctype\s+html|<html\b|<body\b|<script\b/i.test(txt);
  }

  async function runFeaturesABOnHtml(label, rawHtml, headersObj, forceSandboxWhenLabTag = true) {
    const log = [];
    const passiveRep = typeof window.runPassiveLinkAudit === 'function'
      ? await window.runPassiveLinkAudit(label, rawHtml, headersObj || {}, log)
      : {
          target: label,
          bytes: rawHtml.length,
          chunksRead: 1,
          totalChunks: 1,
          hasLabTag: !!(typeof window.hasItachiPracticeLabTag === 'function' && window.hasItachiPracticeLabTag(rawHtml)),
          inventory: typeof window.extractFileInventory === 'function' ? window.extractFileInventory(label, rawHtml) : { functions: [], flags: [], inputs: [] },
          scan: typeof window.inspectStaticCode === 'function' ? window.inspectStaticCode(label, rawHtml.slice(0, 150000)) : { findings: [] },
          headerFindings: typeof window.auditResponseHeaders === 'function' ? window.auditResponseHeaders(headersObj || {}) : [],
          log
        };

    let sandboxRep = null;
    if (forceSandboxWhenLabTag && typeof window.runSandboxedExploitRunner === 'function') {
      sandboxRep = await window.runSandboxedExploitRunner(label, rawHtml, passiveRep.inventory, log);
    }

    const reportText = typeof window.formatFeaturesABReport === 'function'
      ? window.formatFeaturesABReport(passiveRep, sandboxRep)
      : JSON.stringify({ passiveRep, sandboxRep }, null, 2);

    try {
      const scoreKey = 'itachi_verify_scores_v23';
      const arr = JSON.parse(localStorage.getItem(scoreKey) || '[]');
      const totalF = (passiveRep.inventory && passiveRep.inventory.flags ? passiveRep.inventory.flags.length : 0);
      const confF = sandboxRep && sandboxRep.allowed ? (sandboxRep.confirmedFlags || []).length : totalF;
      arr.push({
        model: sandboxRep && sandboxRep.allowed ? 'Sandbox Runner (Feature B)' : 'Passive Audit (Feature A)',
        file: label,
        found: confF,
        total: totalF,
        fake: 0,
        ok: true,
        t: Date.now()
      });
      localStorage.setItem(scoreKey, JSON.stringify(arr.slice(-40)));
    } catch (e) {}

    return {
      text: reportText,
      modelName: sandboxRep && sandboxRep.allowed ? 'Itachi Sandbox Runner' : 'Itachi Passive Audit'
    };
  }

  window.runItachiFeaturesABNow = async function(userText, attachmentsCopy) {
    const text = String(userText || '').trim();
    const atts = Array.isArray(attachmentsCopy) ? attachmentsCopy : [];
    const htmlAtt = atts.find(isHtmlAttachment);
    const urlMatch = text.match(/https?:\/\/[^\s"'<>`)\]]+/i);
    const hasAuditIntent = /\b(hack|exploit|attack|payload|audit|scan|check|dekho|chalao|test|verify|security|link|url|lab|flag)\b/i.test(text);

    if (htmlAtt) {
      const rawHtml = extractAttachmentHtml(htmlAtt);
      if (rawHtml) {
        return await runFeaturesABOnHtml(htmlAtt.name || 'index.html', rawHtml, {}, true);
      }
    }

    if (urlMatch && (window.__itachiSecSkillActive || hasAuditIntent)) {
      const targetUrl = urlMatch[0].replace(/[.,;!?]+$/, '');
      const wBase = (typeof _customWorkerUrl === 'string' && _customWorkerUrl.trim())
        ? _customWorkerUrl.trim().replace(/\/+$/, '')
        : (typeof DEFAULT_WORKER_URL === 'string' ? DEFAULT_WORKER_URL.replace(/\/+$/, '') : '');
      const wKey = (typeof _customWorkerToken === 'string') ? _customWorkerToken : '';

      let fetchedHtml = '';
      let fetchedHeaders = {};
      if (wBase) {
        try {
          const sep = wBase.includes('?') ? '&' : '?';
          const r = await fetch(`${wBase}/file${sep}url=${encodeURIComponent(targetUrl)}`, {
            method: 'GET',
            headers: wKey ? { 'X-Nexa-Key': wKey } : {}
          });
          if (r.ok) {
            fetchedHtml = await r.text();
            r.headers.forEach((v, k) => { fetchedHeaders[k] = v; });
          }
        } catch (e) {}
      }
      if (!fetchedHtml) {
        try {
          const r2 = await fetch(targetUrl, { method: 'GET' });
          if (r2 && r2.ok) {
            fetchedHtml = await r2.text();
            r2.headers.forEach((v, k) => { fetchedHeaders[k] = v; });
          }
        } catch (e) {}
      }
      if (!fetchedHtml) return null;
      return await runFeaturesABOnHtml(targetUrl, fetchedHtml, fetchedHeaders, true);
    }

    return null;
  };


  // =========================================================================
  // V114 INTERACTIVE MULTI-STAGE DISCOVERY -> "अंदर जाऊं?" GATE -> DEEP AI CODER ENGINE
  const V43_AUTO_KEY = 'itachi_v43_autorun';
  window.__itachiV43Pending = null;

  function discoverEntryPoints(targetLabel, rawHtml) {
    const htmlStr = String(rawHtml || '');
    const entries = [];
    const add = (type, detail) => {
      if (!entries.some(e => e.type === type && e.detail === detail)) {
        entries.push({ type, detail });
      }
    };

    const hiddenCount = (htmlStr.match(/\bhidden\b|display\s*:\s*none/gi) || []).length;
    if (hiddenCount > 0) add('Hidden DOM / Views', `${hiddenCount} छिपे हुए एलिमेंट्स/स्क्रीन मिले`);

    const storageHits = htmlStr.match(/(?:localStorage|sessionStorage)\.(?:getItem|setItem)\(\s*["']([^"']+)["']/gi) || [];
    if (storageHits.length) add('Client Storage', `${storageHits.length} जगह localStorage/sessionStorage चेक मिला`);

    if (/location\.hash|hashchange/i.test(htmlStr)) add('URL Hash Handler', 'location.hash / hashchange रूटिंग लॉजिक मिला');

    const passInputs = htmlStr.match(/<input[^>]+type=["']password["'][^>]*>/gi) || [];
    const formInputs = htmlStr.match(/<input\b[^>]*>|<select\b[^>]*>|<textarea\b[^>]*>/gi) || [];
    if (passInputs.length) add('Password / Auth Gate', `${passInputs.length} पासवर्ड इनपुट फ़ील्ड मिले`);
    else if (formInputs.length) add('Input / Form Fields', `${formInputs.length} इनपुट/फ़ॉर्म फ़ील्ड मिले`);

    if (/\batob\s*\(|\beval\s*\(|new\s+Function|fromCharCode|\\x[0-9a-f]{2}|_0x[0-9a-f]+/i.test(htmlStr)) {
      add('Obfuscated / Encoded JS', 'Base64 / hex / obfuscated JavaScript पैटर्न मिला');
    }

    if (/crypto\.subtle|SHA-?256|md5|hash|verify|unlock|bypass|admin|pro|vault|premium/i.test(htmlStr)) {
      add('Auth / Unlock Logic', 'क्लाइंट-साइड verify / hash / unlock फ़ंक्शन पैटर्न मिला');
    }

    if (/innerHTML\s*=|outerHTML\s*=|document\.write\s*\(/i.test(htmlStr)) {
      add('DOM Sink', 'innerHTML / document.write सिंक मिला');
    }

    if (!entries.length) {
      add('General Client Code', 'HTML/JS स्ट्रक्चर तैयार है — डीप सैंडबॉक्स प्रोब चलाया जा सकता है');
    }
    return entries;
  }

  window.runCustomSandboxCode = async function(targetLabel, rawHtml, customJsCode) {
    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    iframe.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:320px;height:240px;opacity:0;pointer-events:none;';

    const headShim = `<script>
(function(){
  window.fetch = function() { return Promise.reject(new Error('Network disabled in sandbox')); };
  window.XMLHttpRequest = function() { throw new Error('XHR disabled in sandbox'); };
  var memStore = {};
  var safeStorage = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(memStore, k) ? memStore[k] : null; },
    setItem: function(k, v) { memStore[k] = String(v); },
    removeItem: function(k) { delete memStore[k]; },
    clear: function() { memStore = {}; }
  };
  try { Object.defineProperty(window, 'localStorage', { value: safeStorage, configurable: true }); } catch (e) {}
  try { Object.defineProperty(window, 'sessionStorage', { value: safeStorage, configurable: true }); } catch (e) {}
})();
<\/script>`;

    const safeInlineJs = String(customJsCode || '').replace(/<\/script/gi, '<\\/script');

    const inlineRunnerTag = `<script>
(function(){
  const logs = [];
  const flags = [];
  function pushLog(prefix, args) {
    try {
      const line = Array.from(args).map(a => {
        if (typeof a === 'object' && a !== null) {
          try { return JSON.stringify(a); } catch (e) { return String(a); }
        }
        return String(a);
      }).join(' ');
      logs.push((prefix ? prefix + ' ' : '') + line.slice(0, 360));
    } catch (e) {}
  }
  const origLog = console.log;
  const origWarn = console.warn;
  const origErr = console.error;
  console.log = function() { pushLog('', arguments); if (origLog) try { origLog.apply(console, arguments); } catch (e) {} };
  console.warn = function() { pushLog('[warn]', arguments); if (origWarn) try { origWarn.apply(console, arguments); } catch (e) {} };
  console.error = function() { pushLog('[err]', arguments); if (origErr) try { origErr.apply(console, arguments); } catch (e) {} };
  window.addEventListener('error', function(ev) {
    pushLog('[uncaught-err]', [ev && ev.message ? ev.message : String(ev)]);
  });
  window.addEventListener('unhandledrejection', function(ev) {
    var r = ev && ev.reason;
    pushLog('[unhandled-rejection]', [r && r.message ? r.message : String(r)]);
  });
  if (!window.crypto || !window.crypto.subtle) {
    pushLog('[warn]', ['crypto.subtle unavailable (isSecureContext=' + String(window.isSecureContext) + ')']);
  }

  function grabFlags(txt) {
    const all = String(txt || '').match(/FLAG\\{[^}\\r\\n]+\\}/g) || [];
    all.forEach(f => {
      const inner = (f.match(/^FLAG\\{([^}\\r\\n]+)\\}$/) || [])[1] || '';
      if (inner.length >= 3 && /^[A-Za-z0-9_\\-:.]+$/.test(inner) && !flags.includes(f)) flags.push(f);
    });
  }

  function getCleanBodyText() {
    if (!document.body) return '';
    const clone = document.body.cloneNode(true);
    clone.querySelectorAll('script, style').forEach(el => el.remove());
    return String(clone.innerText || clone.textContent || '').replace(/\\r/g, '');
  }

  function diffBodyText(beforeTxt, afterTxt) {
    if (afterTxt === beforeTxt) return '';
    const beforeSet = new Set(beforeTxt.split('\\n').map(l => l.trim()).filter(Boolean));
    const added = afterTxt.split('\\n').map(l => l.trim()).filter(l => l && !beforeSet.has(l));
    return added.join(' | ').slice(0, 420);
  }

  async function runUserScript() {
    if (window.__v46Done) return;
    window.__v46Done = true;
    const beforeTxt = getCleanBodyText();
    let errMsg = '';
    try {
      await (async function() {
        ${safeInlineJs}
      })();
      // V61 Smart DOM Polling: wait until DOM stabilizes (250ms quiet) or flag appears, max 2500ms
      const pollStart = Date.now();
      let lastSnap = getCleanBodyText();
      let lastChangeAt = pollStart;
      while (Date.now() - pollStart < 2500) {
        await new Promise(r => setTimeout(r, 50));
        const curSnap = getCleanBodyText();
        if (curSnap !== lastSnap) {
          lastSnap = curSnap;
          lastChangeAt = Date.now();
        }
        if (/FLAG\\{[^}\\r\\n]+\\}/.test(curSnap) && Date.now() - lastChangeAt >= 150) break;
        if (Date.now() - lastChangeAt >= 250 && Date.now() - pollStart >= 250) break;
      }
    } catch (err) {
      errMsg = String(err && err.message || err);
    }
    let domDiff = '';
    let unlocked = false;
    try {
      const afterTxt = getCleanBodyText();
      domDiff = diffBodyText(beforeTxt, afterTxt);
      grabFlags(afterTxt);
      logs.forEach(grabFlags);
      if (flags.length > 0) {
        unlocked = true;
      }
    } catch (e) {}
    try {
      parent.postMessage({ __itachiV46CustomDone: true, logs, flags, domDiff, unlocked, error: errMsg }, '*');
    } catch (e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() { setTimeout(runUserScript, 40); });
    window.addEventListener('load', function() { setTimeout(runUserScript, 40); });
  } else {
    setTimeout(runUserScript, 40);
  }
  setTimeout(runUserScript, 300);
})();
<\/script>`;

    let sandboxHtml = /<head\b[^>]*>/i.test(rawHtml)
      ? rawHtml.replace(/<head\b[^>]*>/i, (m) => m + '\n' + headShim)
      : (headShim + '\n' + rawHtml);

    sandboxHtml = sandboxHtml.includes('</body>')
      ? sandboxHtml.replace('</body>', () => inlineRunnerTag + '\n</body>')
      : (sandboxHtml + '\n' + inlineRunnerTag);

    return await new Promise((resolve) => {
      let finished = false;
      const timer = setTimeout(() => {
        if (finished) return;
        finished = true;
        window.removeEventListener('message', onMsg);
        try { iframe.remove(); } catch (e) {}
        resolve({ logs: [], flags: [], domDiff: '', unlocked: false, error: 'Sandbox timeout (60000ms)', timeout: true });
      }, 60000);

      function onMsg(ev) {
        if (!ev.data || !ev.data.__itachiV46CustomDone) return;
        if (ev.source && iframe.contentWindow && ev.source !== iframe.contentWindow) return;
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        window.removeEventListener('message', onMsg);
        try { iframe.remove(); } catch (e) {}
        resolve(ev.data);
      }

      window.addEventListener('message', onMsg);
      iframe.srcdoc = sandboxHtml;
      document.body.appendChild(iframe);
    });
  };

  async function generateCustomAuditScriptWithAI(targetLabel, rawHtml, userOrder, prevFeedback) {
    const slots = typeof window.getConnectedSlots === 'function' ? window.getConnectedSlots() : [];
    const slot = slots[0] || null;
    const defaultFallbackScript = `
// Built-in V50 Direct Crypto + Smart Wordlist Probe (Zero UI Lockout & Zero Race Condition)
const htmlSrc = document.documentElement.outerHTML;
const hiddenEls = Array.from(document.querySelectorAll('[hidden], [style*="display:none"], [style*="display: none"]'));
console.log('Hidden elements:', hiddenEls.length);
hiddenEls.slice(0, 6).forEach((el, i) => {
  el.hidden = false;
  if (el.style) el.style.display = 'block';
});
const candidates = new Set();
const b64Matches = htmlSrc.match(/["']([A-Za-z0-9+/]{8,}={0,2})["']/g) || [];
b64Matches.slice(0, 25).forEach(q => {
  const raw = q.slice(1, -1);
  try {
    const dec = atob(raw);
    if (/^[\x20-\x7E]{3,80}$/.test(dec)) {
      candidates.add(dec);
      candidates.add(dec.split('').reverse().join(''));
    }
  } catch (e) {}
});
if (typeof window.__itachiExpandWordlist === 'function') {
  window.__itachiExpandWordlist().forEach(w => candidates.add(w));
}
const candList = Array.from(candidates);
const pwInput = document.querySelector('input[type="password"], input[id*="pw" i], input[id*="pass" i], input[type="text"]');
const submitBtn = document.querySelector('button[type="submit"], button[id*="unlock" i], button');

let cracked = '';
// Step 0: Hash-Routing / SPA Maze Recon (if #pw is not yet in DOM)
let vaultHash = '';
if (!pwInput) {
  const hashCandidates = [];
  const hashMatches = htmlSrc.match(/#[A-Za-z0-9_-]{2,30}/g) || [];
  hashMatches.forEach(h => { if (!hashCandidates.includes(h)) hashCandidates.push(h); });
  for (let i = 1; i <= 60; i++) {
    const h = '#page' + i;
    if (!hashCandidates.includes(h)) hashCandidates.push(h);
  }
  for (const h of hashCandidates) {
    try {
      location.hash = h;
      window.dispatchEvent(new Event('hashchange'));
      if (typeof window.route === 'function') window.route();
    } catch (e) {}
    await new Promise(r => setTimeout(r, 10));
    const foundPw = document.querySelector('input[type="password"], input[id*="pw" i], input[id*="pass" i]');
    if (foundPw) {
      vaultHash = h;
      console.log('Vault route found:', vaultHash);
      break;
    }
  }
}

// Step 1: Direct WebCrypto crack (SHA-256 / AES-GCM) — bypasses UI lockout & async race condition completely!
if (typeof window.__itachiDirectCryptoBrute === 'function') {
  console.log('Trying Direct Crypto Engine (no UI clicks, no lockout)...');
  const directHit = await window.__itachiDirectCryptoBrute(htmlSrc, candList, 1000000);
  if (directHit && directHit.password) {
    cracked = directHit.password;
    console.log('CRACKED (' + directHit.method + '):', cracked);
    if (directHit.plaintext) console.log('DECRYPTED_SECRET:', directHit.plaintext);
    if (vaultHash) {
      try {
        location.hash = vaultHash;
        window.dispatchEvent(new Event('hashchange'));
        if (typeof window.route === 'function') window.route();
      } catch (e) {}
      await new Promise(r => setTimeout(r, 30));
    }
    const activePw = document.querySelector('input[type="password"], input[id*="pw" i], input[id*="pass" i], input[type="text"]') || pwInput;
    const activeBtn = document.querySelector('button[type="submit"], button[id*="unlock" i], button') || submitBtn;
    if (activePw) {
      activePw.value = cracked;
      activePw.dispatchEvent(new Event('input', { bubbles: true }));
      if (activeBtn) activeBtn.click();
      await new Promise(r => setTimeout(r, 300));
    }
  } else {
    console.log('Direct Crypto Engine finished (no fast SHA-256/AES-GCM match)');
  }
}

// Step 2: Only if not cracked yet, try a few non-crypto UI candidates with proper async wait & lockout detection
if (!cracked && pwInput && candList.length > 0) {
  for (let i = 0; i < Math.min(candList.length, 25); i++) {
    const cand = candList[i];
    pwInput.value = cand;
    pwInput.dispatchEvent(new Event('input', { bubbles: true }));
    if (submitBtn) submitBtn.click();
    await new Promise(r => setTimeout(r, 60));
    const txt = (document.body.innerText || '');
    if (/access\s*granted|unlocked|welcome\s*back|vault\s*open|FLAG\{/i.test(txt)) {
      cracked = cand;
      console.log('UNLOCKED WITH PASSWORD:', cand);
      break;
    }
    if (/locked|too\s*many|wait\s*\d+|try\s*again\s*in/i.test(txt)) {
      console.log('UI Lockout detected — stopping UI clicks');
      break;
    }
  }
}
`.trim();

    if (!slot || typeof window.callSlot !== 'function') {
      return { code: defaultFallbackScript, source: 'Mini GPT V114 Local Turbo Solver (0-1,000,000 Direct Crypto + Maze)' };
    }

    const rawStr = String(rawHtml || '');
    const externalScriptsV62 = [];
    for (const m of rawStr.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi)) {
      if (m[1] && !externalScriptsV62.includes(m[1])) externalScriptsV62.push(m[1]);
    }
    const scriptBlocks = (rawStr.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) || []).join('\n\n');
    const htmlWithoutScripts = rawStr.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '<!-- [script extracted below] -->');
    const isTruncatedV62 = rawStr.length > 32000;
    const truncatedBytesV62 = isTruncatedV62 ? Math.max(0, rawStr.length - 32000) : 0;
    const blindSpotNoteV62 = (externalScriptsV62.length || isTruncatedV62)
      ? `\n<!-- V114 BLIND-SPOT NOTICE: externalScripts=${JSON.stringify(externalScriptsV62)}, truncatedChars=${truncatedBytesV62} -->\n`
      : '';
    const snippet = (!isTruncatedV62
      ? rawStr
      : (`<!-- HTML STRUCTURE (TRUNCATED: ${truncatedBytesV62} chars omitted) -->\n${htmlWithoutScripts.slice(0, 8000)}\n\n<!-- ALL EXTRACTED <script> BLOCKS (TRUNCATED AT 28KB) -->\n${scriptBlocks.slice(0, 28000)}`)) + blindSpotNoteV62;
    const sysPrompt = [
      'You are an elite client-side security researcher and reverse engineer.',
      'Return ONLY executable vanilla JavaScript code inside a single ```js ... ``` block (no prose, no markdown outside the block).',
      'Your code executes inside an async function wrapper inside a sandboxed iframe containing the target HTML, so you CAN use top-level `await`.',
      'CRITICAL RULES:',
      '1. NEVER manually decode Base64, hex, charCodes, XOR, ROT13, or reverse strings in your head! ALWAYS write JavaScript code (e.g. `atob(...)`, `.split("").reverse().join("")`, `String.fromCharCode(...)`, `crypto.subtle`) to compute the exact secret/password at runtime.',
      '1b. NEVER HALLUCINATE OR HARDCODE IV / CT / HASHES: Your script ALREADY runs directly INSIDE the target file\'s sandboxed iframe (so `document` and `window` ARE the target page). NEVER invent or copy-paste Base64 `IV`, `CT`, or hex hashes from memory! Always read them directly from the target\'s live globals or parse them at runtime from `Array.from(document.querySelectorAll("script")).map(s => s.textContent).join("\n")`.',
      '2. Look deeply for subtle logic bugs, obfuscated helper functions, backdoors, checksums, timing/length flaws, prototype/storage tricks, or weak crypto/PRNG.',
      '2b. PRELOADED WORDLIST: Inside the sandbox, `window.__ITACHI_WORDLIST` (English words, metals, colors, animals, common passwords & numeric PINs) and `window.__itachiExpandWordlist(extraWords)` (auto-generates word, Word, word123, word1234, word1, 123, 1234, etc.) are already available! Whenever you detect a fast client-side hash (SHA-256, MD5, FNV, custom hash) or weak password check, ALWAYS iterate over `window.__itachiExpandWordlist()` to crack it at runtime.',
      '2c. NUMERIC BRUTE-FORCE (0 to 1,000,000): You have up to 45 seconds! Prefer writing your own self-contained batched `Promise.all` loop (e.g. 500–2000 candidates per batch calling `crypto.subtle.digest` / `crypto.subtle.decrypt` directly) rather than assuming external helper globals exist. Never click UI buttons inside a brute-force loop (avoids lockout & async race conditions).',
      '2d. HASH-ROUTING / SPA MAZES: In sandboxed srcdoc iframes, setting `location.hash` may NOT fire `hashchange` automatically or synchronously. Whenever probing hash routes (e.g. `#page1`..`#page50`): (a) set `location.hash = h`, (b) explicitly call `window.dispatchEvent(new Event("hashchange"))` AND `if (typeof route === "function") route()`, (c) `await new Promise(r => setTimeout(r, 15))` before checking the DOM, and (d) break as soon as the vault/input is found. Before filling `#pw` after cracking, ALWAYS re-navigate to `vaultHash` (and trigger `hashchange`/`route()`) so `#pw` is actually in the DOM!',
      '3. Once your JS computes a candidate secret/password or bypass, log it with `console.log("COMPUTED_SECRET:", val)`, inject it into the target input (`el.value = val; el.dispatchEvent(new Event("input", {bubbles:true}));`), click the unlock/submit button or invoke the unlock function, `await new Promise(r => setTimeout(r, 200))`, and log the resulting status/DOM text.',
      '4. If the file uses genuinely strong unbreakable encryption (e.g. AES-256-GCM + PBKDF2 with random high-entropy password and zero backdoors), verify that cleanly and log `console.log("NO_CLIENT_BYPASS_FOUND")` — NEVER fake a flag or pretend it unlocked.',
      '5. V114 OWASP Logic-Bug Playbooks (16 Vectors) — actively test any of these if present in the page:',
      '   - (5a) IDOR: Check URL/hash/localStorage/JS variables for `user_id`, `uid`, `account_id`, `profileId` (e.g., `1001` -> `1002`, `1003`, `1`, `0`, `"admin"`). In srcdoc sandboxes where `history.replaceState` may throw, override `getParam` or `URLSearchParams.prototype.get` or inspect in-memory user maps, then re-invoke `render()`/`load()` to confirm admin data/flags in DOM.',
      '   - (5b) Price/Quantity Tampering: Check client-side checkout/cart variables (`price`, `total`, `amount`, `qty`, `discount`) or hidden inputs. Tamper them to `0` or minimal values and invoke checkout/buy to verify free unlock.',
      '   - (5c) Prototype Pollution: If the page uses `JSON.parse()` with a custom `merge()`/`extend()`/`deepCopy()` function, test injecting `{"__proto__":{"isAdmin":true,"role":"admin","unlocked":true}}` and check if privileged access or flag unlocks.',
      '   - (5d) Open Redirect: Check for unvalidated `?redirect=`, `?next=`, `?returnUrl=`, or hash redirect parameters passed to `location.href`/`location.assign`. Log the exact vulnerable sink and parameter if unvalidated external URLs are accepted.',
      '   - (5e) Race Condition: If the page has an async coupon/promo/redeem/claim/withdraw function, fire multiple parallel calls simultaneously via `await Promise.all([fn(), fn(), fn(), fn(), fn()])` to test double-spend / multiple discount exploits.',
      '   - (5f) Hardcoded API Key / Privileged Endpoint: Scan JS for hardcoded admin/API keys (`API_KEY`, `ADMIN_KEY`, `X-API-Key`, `Bearer`, `SECRET`) and call the privileged function/endpoint using that key to verify unauthorized access.',
      '   - (5g) Insecure CORS / postMessage: Check `window.addEventListener("message", ...)` handlers for missing `event.origin` validation; dispatch a crafted `window.dispatchEvent(new MessageEvent("message", { data: ..., origin: "https://evil.example" }))` to verify unauthorized action or data leak.',
      '   - (5h) Client-Side Validation Bypass: If form limits (`max`, `min`, `maxlength`, `disabled`, or JS guard checks) are enforced only in HTML/JS, remove attributes or call the submit handler directly with out-of-range values to confirm bypass.',
      '   - (5i) Timing Attack on String Comparison: If a secret/password check loops character-by-character with early return (non-constant-time), measure `performance.now()` across candidate characters or inspect the comparison function to recover the secret.',
      '   - (5j) Insecure Deserialization: Check `JSON.parse()`, `eval()`, or `new Function()` on untrusted input/storage/URL params; test gadget payloads (`__proto__`, `constructor.prototype`) to verify privilege escalation.',
      '   - (5k) Cookie / Session Fixation: Inspect `document.cookie`, `localStorage`, or `sessionStorage` for predictable/sequential session IDs (e.g., `sess_1001`) and test switching to adjacent/admin session IDs (`sess_1000`, `sess_1`, `admin`).',
      '   - (5l) Clickjacking Simulation: Check if sensitive action buttons lack frame-busting or `X-Frame-Options`/`frame-ancestors` protection, and report whether the page can be framed cleanly.',
      '   - (5m) Mass Assignment: Check form/profile/settings update handlers that merge user input or `Object.assign(user, payload)` without an allowlist; inject hidden privileged fields (`role: "admin"`, `isAdmin: true`, `plan: "enterprise"`) and verify privilege escalation.',
      '   - (5n) Negative-Value Business Logic: Check cart/wallet/transfer/refund/quantity calculations for missing `> 0` bounds; test negative quantities or amounts (`-10`, `-1000`) to trigger unintended credit/refund/free unlock.',
      '   - (5o) Weak PRNG / Predictable Token: Check if reset tokens, OTPs, or session IDs are generated via `Math.random()`, `Date.now()`, or simple LCGs; inspect the generator or seed to predict/forge valid tokens.',
      '   - (5p) SSRF Simulation: Check URL preview/fetch/webhook inputs for unvalidated internal targets (`http://127.0.0.1`, `http://localhost/admin`, `http://169.254.169.254`, `internal://`) and test whether internal resources or metadata are exposed.',
      '6. V114 Blind-Spot Honesty: If the page references external `<script src="...">` files or large truncated bundles that are not available offline in the sandbox, explicitly log `console.log("BLIND_SPOT_DETECTED:", ...)` with the missing external script names instead of pretending the entire app was audited.'
    ].join('\n');

    const retryNote = prevFeedback
      ? `\nPrevious attempt feedback/logs/error:\n${prevFeedback}\nFix any mistake and try a deeper/different vector.`
      : '';
    const userPrompt = `Target: ${targetLabel}\nUser Order: ${userOrder || 'Inspect all JS logic, obfuscation, backdoors, and client-side gates. Compute any secret via JS and verify unlock in DOM.'}${retryNote}\n\nHTML Source:\n${snippet}`;

    try {
      const out = await window.callSlot(slot, [{ role: 'user', text: userPrompt }], [], sysPrompt, false, true);
      const rawReply = String((out && out.text) || '');
      const m = rawReply.match(/```(?:js|javascript)?\s*([\s\S]*?)```/i);
      const extracted = (m ? m[1] : rawReply).trim();
      if (extracted && extracted.length > 15) {
        return { code: extracted, source: `AI Coder V114 (${out.model || slot.name || 'Connected AI'})` };
      }
    } catch (e) {}
    return { code: defaultFallbackScript, source: 'Mini GPT V114 Local Turbo Solver (AI कॉल फ़ेल होने पर फ़ॉलबैक)' };
  }

  async function fetchTargetUrlHtmlV53(targetUrl) {
    const wBase = (typeof _customWorkerUrl === 'string' && _customWorkerUrl.trim())
      ? _customWorkerUrl.trim().replace(/\/+$/, '')
      : (typeof DEFAULT_WORKER_URL === 'string' ? DEFAULT_WORKER_URL.replace(/\/+$/, '') : '');
    const wKey = (typeof _customWorkerToken === 'string') ? _customWorkerToken : '';
    let rawHtml = '';
    let headers = {};
    if (wBase) {
      try {
        const sep = wBase.includes('?') ? '&' : '?';
        const r = await fetch(`${wBase}/file${sep}url=${encodeURIComponent(targetUrl)}`, {
          method: 'GET',
          headers: wKey ? { 'X-Nexa-Key': wKey } : {}
        });
        if (r.ok) {
          rawHtml = await r.text();
          r.headers.forEach((v, k) => { headers[k] = v; });
        }
      } catch (e) {}
    }
    if (!rawHtml) {
      try {
        const r2 = await fetch(targetUrl, { method: 'GET' });
        if (r2 && r2.ok) {
          rawHtml = await r2.text();
          r2.headers.forEach((v, k) => { headers[k] = v; });
        }
      } catch (e) {}
    }
    return { rawHtml, headers };
  }

  function extractSameOriginSubLinksV53(baseUrl, rawHtml) {
    if (!/^https?:\/\//i.test(String(baseUrl || ''))) return [];
    let baseObj;
    try { baseObj = new URL(baseUrl); } catch (e) { return []; }
    const out = [];
    const seen = new Set([baseObj.href]);
    const linkRe = /<a\b[^>]*href=["']([^"'#\s][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let m;
    while ((m = linkRe.exec(String(rawHtml || ''))) !== null) {
      const href = String(m[1] || '').trim();
      const label = String(m[2] || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (!/vip|subscrib|premium|pricing|plan|login|signin|auth|checkout|unlock|account|member|vault/i.test(href + ' ' + label)) continue;
      if (/^(?:javascript|mailto|tel):/i.test(href)) continue;
      try {
        const resolved = new URL(href, baseObj.href);
        if (resolved.origin !== baseObj.origin) continue;
        if (seen.has(resolved.href)) continue;
        seen.add(resolved.href);
        out.push({ url: resolved.href, label: label || resolved.pathname });
        if (out.length >= 2) break;
      } catch (e) {}
    }
    return out;
  }

  async function executeDeepInsideStage(p, prevFeedback) {
    if (!p) return;
    const gen = await generateCustomAuditScriptWithAI(p.label, p.rawHtml, p.text, prevFeedback);
    const customExec = await window.runCustomSandboxCode(p.label, p.rawHtml, gen.code);
    const stdRes = await runFeaturesABOnHtml(p.label, p.rawHtml, p.headers || {}, true);

    const lines = [];
    lines.push(`### 🔓 अंदर जाकर कस्टम कोड + सैंडबॉक्स रिज़ल्ट (${p.label})`);
    lines.push(`- **Coder Engine:** ${gen.source}`);
    lines.push(`- **Unlock Status:** ${customExec.unlocked ? '✅ अनलॉक / बायपास कन्फ़र्म हुआ' : '⚠️ अनलॉक कन्फ़र्म नहीं हुआ'}`);
    try {
      const extMatches = Array.from(String(p.rawHtml || '').matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi)).map(m => m[1]).filter(Boolean);
      const uniqueExt = Array.from(new Set(extMatches));
      const rawLen = String(p.rawHtml || '').length;
      const blindParts = [];
      if (uniqueExt.length > 0) blindParts.push(`External JS (${uniqueExt.length} फ़ाइलें सैंडबॉक्स में लोड नहीं हुईं): \`${uniqueExt.slice(0, 6).join(', ')}\``);
      if (rawLen > 32000) blindParts.push(`Code Truncated (${(rawLen - 32000).toLocaleString()} chars काटे गए — कुल ${rawLen.toLocaleString()} chars)`);
      if (blindParts.length > 0) {
        lines.push(`- **⚠️ V114 Blind-Spot Alert:** ${blindParts.join(' | ')}`);
      }
    } catch (e) {}
    lines.push(`- **Confirmed Flags (Custom Script):** ${(customExec.flags || []).join(', ') || 'कोई फ़्लैग नहीं मिला'}`);
    if (customExec.domDiff) lines.push(`- **नया DOM आउटपुट:** \`${customExec.domDiff}\``);
    if (customExec.error) lines.push(`- **Runtime Error:** \`${customExec.error}\``);
    if (customExec.logs && customExec.logs.length) {
      lines.push(`- **Console Output:**`);
      customExec.logs.slice(0, 16).forEach(l => lines.push(`  - \`${l}\``));
    }
    lines.push(`\n\`\`\`javascript\n${gen.code.slice(0, 2200)}\n\`\`\``);
    lines.push(`\n---\n${stdRes.text}`);

    // V53 Auto-Follow: If target is an HTTP(S) URL, automatically audit up to 2 discovered VIP/Subscription/Login sub-pages!
    if (/^https?:\/\//i.test(String(p.label || '')) && !p.isSubPage) {
      const subLinks = extractSameOriginSubLinksV53(p.label, p.rawHtml);
      if (subLinks.length > 0) {
        lines.push(`\n---\n### 🔗 Auto-Follow Sub-Pages (${subLinks.length} पेज ऑटो-स्कैन हुए)`);
        for (const sl of subLinks) {
          try {
            const subFetched = await fetchTargetUrlHtmlV53(sl.url);
            if (subFetched.rawHtml) {
              const subStd = await runFeaturesABOnHtml(sl.url, subFetched.rawHtml, subFetched.headers || {}, true);
              lines.push(`\n#### 📄 ${sl.label} (\`${sl.url}\`)\n${subStd.text}`);
            } else {
              lines.push(`- ⚠️ \`${sl.url}\` फ़ेच नहीं हो सका`);
            }
          } catch (subErr) {
            lines.push(`- ⚠️ \`${sl.url}\` एरर: ${String(subErr && subErr.message || subErr)}`);
          }
        }
      }
    }

    if (p.chat && Array.isArray(p.chat.messages)) {
      p.chat.messages.push({ role: 'ai', text: lines.join('\n'), modelName: 'Itachi Deep Coder V114', status: 'live' });
      if (typeof saveState === 'function') saveState();
      if (typeof renderCurrentChat === 'function') renderCurrentChat();
    }

    const succeeded = !!(customExec.unlocked || (customExec.flags && customExec.flags.length > 0));
    if (!succeeded) {
      const fbParts = [];
      if (customExec.error) fbParts.push('Error: ' + customExec.error);
      if (customExec.logs && customExec.logs.length) fbParts.push('Logs: ' + customExec.logs.slice(0, 6).join(' | '));
      if (customExec.domDiff) fbParts.push('DOM: ' + customExec.domDiff);
      p.lastError = fbParts.join('\n') || 'No unlock or flag confirmed in previous pass';
      window.__itachiV43Pending = p;
      showV43OrderBar(p, true);
    }
  }

  // ==================== V114 MARATHON MODE (SLOT 2 + MULTI-CORE WEB WORKERS) ====================
  window.__itachiV55Workers = [];
  window.stopV55MarathonMode = function(reasonText) {
    if (Array.isArray(window.__itachiV55Workers)) {
      window.__itachiV55Workers.forEach(w => { try { w.terminate(); } catch (e) {} });
      window.__itachiV55Workers = [];
    }
    if (window.__itachiV55Timer) {
      clearInterval(window.__itachiV55Timer);
      window.__itachiV55Timer = null;
    }
    window.__itachiV55Running = false;
    document.getElementById('itachiV55MarathonHud')?.remove();
    if (reasonText && window.__itachiV55ActiveChat && Array.isArray(window.__itachiV55ActiveChat.messages)) {
      window.__itachiV55ActiveChat.messages.push({
        role: 'ai',
        text: reasonText,
        modelName: 'Itachi V114 Marathon (Slot 2 + Auto-Fallback)',
        status: 'live'
      });
      if (typeof saveState === 'function') saveState();
      if (typeof renderCurrentChat === 'function') renderCurrentChat();
    }
  };

  function autoExtractCryptoParamsV55(rawHtml) {
    const scripts = (String(rawHtml || '').match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) || []).join('\n');
    function b64Len(s) {
      try { return atob(s).length; } catch (e) { return -1; }
    }
    let salt = '', iv = '', ct = '', iterations = 0, hexHash = '';

    // Named variable patterns first (e.g. S="...", IV="...", CT="...", IT=1000000)
    const mSalt = scripts.match(/\b(?:S|SALT|salt|S_b64)\s*[:=]\s*["']([A-Za-z0-9+/]{16,}={0,2})["']/);
    const mIv   = scripts.match(/\b(?:IV|iv|IV_b64)\s*[:=]\s*["']([A-Za-z0-9+/]{12,}={0,2})["']/);
    const mCt   = scripts.match(/\b(?:CT|ct|CT_b64|cipher|ciphertext)\s*[:=]\s*["']([A-Za-z0-9+/]{24,}={0,2})["']/);
    const mIt   = scripts.match(/\b(?:IT|ITER|iterations|iter)\s*[:=]\s*(\d{3,8})\b/i);
    const mHex  = scripts.match(/["']([0-9a-f]{64})["']/i);

    if (mSalt) salt = mSalt[1];
    if (mIv) iv = mIv[1];
    if (mCt) ct = mCt[1];
    if (mIt) iterations = parseInt(mIt[1], 10) || 0;
    if (mHex) hexHash = mHex[1].toLowerCase();

    // Generic base64 byte-length fallback if named variables were minified
    const allB64 = (scripts.match(/["']([A-Za-z0-9+/]{12,}={0,2})["']/g) || []).map(x => x.slice(1, -1));
    for (const s of allB64) {
      const len = b64Len(s);
      if (len === 12 && !iv) iv = s;
      else if (len === 16 && !salt && s !== iv) salt = s;
      else if (len >= 24 && (!ct || len > b64Len(ct))) ct = s;
    }

    const usesPbkdf2 = /PBKDF2/i.test(scripts) || (salt && iterations > 0);
    const iterationsUnknown = !!(usesPbkdf2 && !iterations);
    return { salt, iv, ct, iterations: usesPbkdf2 ? iterations : 0, hexHash, usesPbkdf2, iterationsUnknown };
  }

  async function askSlot2MarathonPlanV55(targetLabel, rawHtml) {
    const slots = typeof window.getConnectedSlots === 'function' ? window.getConnectedSlots() : [];
    // Prefer Slot 2 (index 1) so Slot 1 (Gemini) tokens stay completely untouched!
    const chosenSlot = slots[1] || slots[0] || null;
    const slotTag = slots[1]
      ? `Slot 2 (${slots[1].name || slots[1].model || 'Secondary AI'})`
      : (slots[0] ? `Slot 1 Fallback (${slots[0].name || 'Primary AI'})` : 'Offline Local Extractor (0 Tokens)');

    if (!chosenSlot || typeof window.callSlot !== 'function') {
      return { plan: null, slotTag };
    }
    const scripts = (String(rawHtml || '').match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) || []).join('\n').slice(0, 22000);
    const sys = 'You are a crypto parameter extractor. Return ONLY a single valid JSON object (no markdown, no explanation) with keys: {"salt":"","iv":"","ct":"","iterations":0,"hexHash":"","extraWords":["..."]}. Extract exact base64 salt/iv/ct and PBKDF2 iterations from the script, plus up to 40 smart candidate passwords/hints based on the page context.';
    const usr = `Target: ${targetLabel}\nExtract crypto params and smart candidate words from:\n${scripts}`;
    try {
      const out = await window.callSlot(chosenSlot, [{ role: 'user', text: usr }], [], sys, false, true);
      const txt = String((out && out.text) || '');
      const m = txt.match(/\{[\s\S]*\}/);
      if (m) {
        const parsed = JSON.parse(m[0]);
        return { plan: parsed, slotTag: `${slotTag} — 1 कॉल (अब 0 टोकन खर्च)` };
      }
    } catch (e) {}
    return { plan: null, slotTag: `${slotTag} (Auto-Extractor Fallback)` };
  }

  window.startV55MarathonMode = async function(p) {
    if (!p || !p.rawHtml) return;
    window.stopV55MarathonMode('');
    window.__itachiV55Running = true;
    window.__itachiV55ActiveChat = p.chat || null;

    // 1. Show live HUD immediately
    const hud = document.createElement('div');
    hud.id = 'itachiV55MarathonHud';
    hud.style.cssText = 'position:fixed;left:12px;right:12px;bottom:78px;z-index:10000;background:#0f172a;color:#f8fafc;border:1px solid #f59e0b;border-radius:14px;padding:12px 14px;box-shadow:0 12px 30px rgba(0,0,0,.45);font-family:system-ui,sans-serif;max-width:640px;margin:0 auto;';
    hud.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
        <strong style="font-size:14px;color:#09090b;letter-spacing:-0.01em;">🔥 V114 मैराथन मोड चालू है (${p.label})</strong>
        <button type="button" id="v55StopBtn" style="background:#dc2626;color:#fff;border:none;border-radius:8px;padding:5px 11px;font-weight:700;font-size:12px;cursor:pointer;">⏹ Stop</button>
      </div>
      <div id="v55HudBrain" style="font-size:11.5px;color:#93c5fd;margin-bottom:4px;">🧠 Slot 2 से क्रिप्टो पैरामीटर निकाले जा रहे हैं...</div>
      <div id="v55HudStats" style="font-size:12px;color:#e2e8f0;line-height:1.45;">तैयारी चल रही है...</div>
    `;
    document.body.appendChild(hud);
    document.getElementById('v55StopBtn')?.addEventListener('click', () => {
      window.stopV55MarathonMode(`### ⏹ V114 मैराथन मोड रोका गया (${p.label})\n- यूज़र द्वारा मैन्युअली रोका गया।`);
    });

    // 2. Single Slot-2 analysis + auto-extraction
    const autoParams = autoExtractCryptoParamsV55(p.rawHtml);
    const s2 = await askSlot2MarathonPlanV55(p.label, p.rawHtml);
    if (!window.__itachiV55Running) return;

    const cfg = {
      salt: (s2.plan && s2.plan.salt) || autoParams.salt || '',
      iv: (s2.plan && s2.plan.iv) || autoParams.iv || '',
      ct: (s2.plan && s2.plan.ct) || autoParams.ct || '',
      iterations: (s2.plan && Number(s2.plan.iterations)) || autoParams.iterations || 0,
      hexHash: (s2.plan && s2.plan.hexHash) || autoParams.hexHash || ''
    };
    const brainEl = document.getElementById('v55HudBrain');
    const statsEl = document.getElementById('v55HudStats');
    if (brainEl) brainEl.textContent = `🧠 Brain: ${s2.slotTag} | Algo: ${cfg.iterations > 0 ? 'PBKDF2 (' + cfg.iterations.toLocaleString() + ' iters) + AES-GCM' : 'Direct SHA-256 / AES-GCM'}`;

    if (autoParams.usesPbkdf2 && !cfg.iterations) {
      window.stopV55MarathonMode(`### ⚠️ V114 मैराथन मोड (${p.label})\n- **Brain:** ${s2.slotTag}\n- **गड़बड़ पकड़ी गई (No Silent Guess):** इस फ़ाइल में PBKDF2 इस्तेमाल हुआ है, लेकिन exact \`iterations\` count नहीं मिल पाया। गलत guess (100000) से बचने के लिए मैराथन रोक दिया गया है।`);
      return;
    }
    if (!cfg.hexHash && !(cfg.iv && cfg.ct)) {
      window.stopV55MarathonMode(`### ⚠️ V114 मैराथन मोड (${p.label})\n- **Brain:** ${s2.slotTag}\n- इस फ़ाइल में क्रिप्टो पैरामीटर (IV/CT या SHA-256 हैश) नहीं मिले।`);
      return;
    }

    // 3. Build priority wordlist (Slot 2 hints + common English/number passwords)
    const baseWords = (
      'password,password123,admin,admin123,123456,12345678,1234,0000,welcome,secret,letmein,vault,subscriber,copper,silver,gold,iron,steel,dragon,shadow,ninja,itachi,india,master,unlock,access,qwerty,pass,test,demo,root,user,hello,world,magic,power,super,lucky,alpha,omega,cyber,matrix,crypto,hunter,phoenix,tiger,wolf,cobra,2024,2025,2026'
    ).split(',');
    const extraWords = (s2.plan && Array.isArray(s2.plan.extraWords)) ? s2.plan.extraWords : [];
    const wordSet = new Set();
    const suffixes = ['', '123', '1234', '1', '01', '2025', '2026', '!', '@123'];
    extraWords.concat(baseWords).forEach(w => {
      const s = String(w || '').trim();
      if (!s) return;
      wordSet.add(s);
      if (/^[a-z]+$/.test(s)) {
        wordSet.add(s.charAt(0).toUpperCase() + s.slice(1));
        suffixes.forEach(sf => wordSet.add(s + sf));
      }
    });
    const priorityList = Array.from(wordSet);

    // 4. Create Multi-Core Web Worker via Blob URL (no timeout, 0 AI tokens!)
    const workerCode = `
      const enc = new TextEncoder();
      const dec = new TextDecoder();
      function b64ToU8(s) {
        if (!s) return null;
        const bin = atob(s);
        const u = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        return u;
      }
      function hexOf(buf) {
        const a = new Uint8Array(buf);
        let s = '';
        for (let i = 0; i < a.length; i++) s += a[i].toString(16).padStart(2, '0');
        return s;
      }
      let cfg = null, saltU8 = null, ivU8 = null, ctU8 = null;
      async function testOne(pw) {
        try {
          if (cfg.iterations > 0 && saltU8 && ivU8 && ctU8) {
            const k0 = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
            const k = await crypto.subtle.deriveKey(
              { name: 'PBKDF2', salt: saltU8, iterations: cfg.iterations, hash: 'SHA-256' },
              k0, { name: 'AES-GCM', length: 256 }, false, ['decrypt']
            );
            const ptBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ivU8 }, k, ctU8);
            return dec.decode(ptBuf);
          } else {
            const dig = await crypto.subtle.digest('SHA-256', enc.encode(pw));
            if (cfg.hexHash && hexOf(dig) === cfg.hexHash) return 'SHA256_MATCH';
            if (ivU8 && ctU8) {
              const k = await crypto.subtle.importKey('raw', dig, { name: 'AES-GCM' }, false, ['decrypt']);
              const ptBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ivU8 }, k, ctU8);
              return dec.decode(ptBuf);
            }
          }
        } catch (e) {}
        return null;
      }
      self.onmessage = async function(ev) {
        const d = ev.data || {};
        if (d.type === 'init') {
          cfg = d.cfg;
          saltU8 = b64ToU8(cfg.salt);
          ivU8 = b64ToU8(cfg.iv);
          ctU8 = b64ToU8(cfg.ct);
          self.postMessage({ type: 'ready' });
          return;
        }
        if (d.type === 'batch') {
          const list = d.list || [];
          const parallel = cfg.iterations >= 50000 ? 1 : 250;
          for (let i = 0; i < list.length; i += parallel) {
            const slice = list.slice(i, i + parallel);
            const res = await Promise.all(slice.map(async pw => ({ pw, pt: await testOne(pw) })));
            for (const item of res) {
              if (item.pt !== null) {
                self.postMessage({ type: 'found', password: item.pw, plaintext: item.pt });
                return;
              }
            }
          }
          self.postMessage({ type: 'done', count: list.length });
        }
      };
    `;

    const blobUrl = URL.createObjectURL(new Blob([workerCode], { type: 'application/javascript' }));
    const cores = Math.min(Math.max(navigator.hardwareConcurrency || 4, 2), 6);
    const startTime = Date.now();
    let totalChecked = 0;
    let wordIdx = 0;
    let numCursor = 0;
    const maxNum = 1000000;
    const batchSize = cfg.iterations >= 50000 ? 4 : 2000;
    let activeWorkers = cores;

    function nextBatch() {
      const out = [];
      while (out.length < batchSize && wordIdx < priorityList.length) {
        out.push(priorityList[wordIdx++]);
      }
      while (out.length < batchSize && numCursor <= maxNum) {
        out.push(String(numCursor++));
      }
      return out;
    }

    function updateHud() {
      if (!statsEl) return;
      const secs = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      const speed = (totalChecked / secs).toFixed(1);
      const phase = wordIdx < priorityList.length
        ? `वर्डलिस्ट (${wordIdx}/${priorityList.length})`
        : `न्यूमेरिक (${numCursor.toLocaleString()} / ${maxNum.toLocaleString()})`;
      statsEl.innerHTML = `⚡ Cores: <b>${cores}</b> | जांचे गए: <b>${totalChecked.toLocaleString()}</b> | स्पीड: <b>${speed} pw/s</b> | समय: <b>${secs}s</b><br>📍 फेज़: ${phase} (0 AI टोकन खर्च)`;
    }

    window.__itachiV55Timer = setInterval(updateHud, 1000);
    updateHud();

    let workerReadyCount = 0;
    let fallbackStarted = false;
    let modeLabel = `${cores} Workers`;

    async function runMainThreadFallback(reason) {
      if (fallbackStarted || !window.__itachiV55Running) return;
      fallbackStarted = true;
      modeLabel = 'Main-Thread Async (APK Fallback)';
      // Terminate any stalled workers
      window.__itachiV55Workers.forEach(w => { try { w.terminate(); } catch (e) {} });
      window.__itachiV55Workers = [];
      try { URL.revokeObjectURL(blobUrl); } catch (e) {}
      if (brainEl) {
        brainEl.textContent = `🧠 Brain: ${s2.slotTag} | ⚙️ ${modeLabel} (${reason})`;
      }
      if (!window.crypto || !window.crypto.subtle) {
        window.stopV55MarathonMode(`### ⚠️ V114 मैराथन मोड (${p.label})\n- इस WebView/ब्राउज़र में \`crypto.subtle\` उपलब्ध नहीं है (HTTP/Insecure context)। कृपया HTTPS या लोकलहोस्ट पर खोलें।`);
        return;
      }

      const enc = new TextEncoder();
      const dec = new TextDecoder();
      function b64ToU8(s) {
        if (!s) return null;
        const bin = atob(s);
        const u = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        return u;
      }
      function hexOf(buf) {
        const a = new Uint8Array(buf);
        let s = '';
        for (let i = 0; i < a.length; i++) s += a[i].toString(16).padStart(2, '0');
        return s;
      }
      const saltU8 = b64ToU8(cfg.salt);
      const ivU8 = b64ToU8(cfg.iv);
      const ctU8 = b64ToU8(cfg.ct);

      async function testOneMain(pw) {
        try {
          if (cfg.iterations > 0 && saltU8 && ivU8 && ctU8) {
            const k0 = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
            const k = await crypto.subtle.deriveKey(
              { name: 'PBKDF2', salt: saltU8, iterations: cfg.iterations, hash: 'SHA-256' },
              k0, { name: 'AES-GCM', length: 256 }, false, ['decrypt']
            );
            const ptBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ivU8 }, k, ctU8);
            return dec.decode(ptBuf);
          } else {
            const dig = await crypto.subtle.digest('SHA-256', enc.encode(pw));
            if (cfg.hexHash && hexOf(dig) === cfg.hexHash) return 'SHA256_MATCH';
            if (ivU8 && ctU8) {
              const k = await crypto.subtle.importKey('raw', dig, { name: 'AES-GCM' }, false, ['decrypt']);
              const ptBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ivU8 }, k, ctU8);
              return dec.decode(ptBuf);
            }
          }
        } catch (e) {}
        return null;
      }

      const mainParallel = cfg.iterations >= 50000 ? 2 : 250;
      while (window.__itachiV55Running) {
        const batch = [];
        for (let k = 0; k < mainParallel; k++) {
          if (wordIdx < priorityList.length) batch.push(priorityList[wordIdx++]);
          else if (numCursor <= maxNum) batch.push(String(numCursor++));
          else break;
        }
        if (batch.length === 0) {
          const secs = Math.round((Date.now() - startTime) / 1000);
          window.stopV55MarathonMode(`### 🏁 V114 मैराथन मोड पूरा हुआ (${p.label})\n- **Brain:** ${s2.slotTag}\n- **Engine:** ${modeLabel}\n- **कुल जांचे गए पासवर्ड:** ${totalChecked.toLocaleString()} (${secs}s में)\n- **नतीजा:** वर्डलिस्ट + 0–1,000,000 रेंज में कोई मैच नहीं मिला।`);
          return;
        }
        const results = await Promise.all(batch.map(async pw => ({ pw, pt: await testOneMain(pw) })));
        totalChecked += batch.length;
        for (const item of results) {
          if (item.pt !== null) {
            const secs = Math.round((Date.now() - startTime) / 1000);
            const flags = String(item.pt || '').match(/FLAG\{[^}\r\n]+\}/g) || [];
            window.stopV55MarathonMode(
              `### 🏆 V114 मैराथन मोड सफल — पासवर्ड क्रैक हो गया! (${p.label})\n` +
              `- **Brain:** ${s2.slotTag}\n` +
              `- **Engine:** ${modeLabel}\n` +
              `- **असली पासवर्ड:** \`${item.pw}\`\n` +
              `- **कन्फ़र्म फ़्लैग:** ${flags.join(', ') || 'नीचे डिक्रिप्टेड आउटपुट देखें'}\n` +
              `- **कुल समय / जांचे गए:** ${secs}s (${totalChecked.toLocaleString()} पासवर्ड)\n` +
              `- **डिक्रिप्टेड कंटेंट:** \`${String(item.pt || '').slice(0, 320)}\``
            );
            return;
          }
        }
        // Yield to UI so HUD updates smoothly and Stop button stays instant
        await new Promise(r => setTimeout(r, 0));
      }
    }

    try {
      for (let i = 0; i < cores; i++) {
        const w = new Worker(blobUrl);
        window.__itachiV55Workers.push(w);
        w.onerror = (err) => {
          runMainThreadFallback('Worker blocked/error');
        };
        w.onmessage = (ev) => {
          if (!window.__itachiV55Running || fallbackStarted) return;
          const msg = ev.data || {};
          if (msg.type === 'ready' || msg.type === 'done') {
            if (msg.type === 'ready') workerReadyCount++;
            if (msg.type === 'done') totalChecked += (msg.count || 0);
            const b = nextBatch();
            if (b.length > 0) {
              w.postMessage({ type: 'batch', list: b });
            } else {
              activeWorkers--;
              if (activeWorkers <= 0) {
                URL.revokeObjectURL(blobUrl);
                const secs = Math.round((Date.now() - startTime) / 1000);
                window.stopV55MarathonMode(`### 🏁 V114 मैराथन मोड पूरा हुआ (${p.label})\n- **Brain:** ${s2.slotTag}\n- **कुल जांचे गए पासवर्ड:** ${totalChecked.toLocaleString()} (${secs}s में)\n- **नतीजा:** वर्डलिस्ट + 0–1,000,000 रेंज में कोई मैच नहीं मिला।`);
              }
            }
          } else if (msg.type === 'found') {
            URL.revokeObjectURL(blobUrl);
            const secs = Math.round((Date.now() - startTime) / 1000);
            const flags = String(msg.plaintext || '').match(/FLAG\{[^}\r\n]+\}/g) || [];
            window.stopV55MarathonMode(
              `### 🏆 V114 मैराथन मोड सफल — पासवर्ड क्रैक हो गया! (${p.label})\n` +
              `- **Brain:** ${s2.slotTag}\n` +
              `- **असली पासवर्ड:** \`${msg.password}\`\n` +
              `- **कन्फ़र्म फ़्लैग:** ${flags.join(', ') || 'नीचे डिक्रिप्टेड आउटपुट देखें'}\n` +
              `- **कुल समय / जांचे गए:** ${secs}s (${totalChecked.toLocaleString()} पासवर्ड, ${cores} CPU कोर)\n` +
              `- **डिक्रिप्टेड कंटेंट:** \`${String(msg.plaintext || '').slice(0, 320)}\``
            );
          }
        };
        w.postMessage({ type: 'init', cfg });
      }
      // 2-second Watchdog: if no worker reports ready (common in Android APK WebView), auto-switch to Main-Thread Async!
      setTimeout(() => {
        if (window.__itachiV55Running && !fallbackStarted && workerReadyCount === 0) {
          runMainThreadFallback('2s Watchdog');
        }
      }, 2000);
    } catch (e) {
      runMainThreadFallback('Worker init exception');
    }
  };
  // ==================== END V114 MARATHON MODE ====================

  function showV43OrderBar(pending, isRetry) {
    document.getElementById('itachiV43OrderBar')?.remove();
    const bar = document.createElement('div');
    bar.id = 'itachiV43OrderBar';
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:78px;z-index:9999;background:#111827;color:#f9fafb;border:1px solid #374151;border-radius:14px;padding:12px 14px;box-shadow:0 12px 28px rgba(0,0,0,.35);font-family:system-ui,sans-serif;max-width:640px;margin:0 auto;';
    const autoOn = localStorage.getItem(V43_AUTO_KEY) === '1';
    const titleText = isRetry
      ? `🔁 और गहरा कोड चलाऊं? (${pending.label})`
      : `🛡️ एंट्री पॉइंट मिला — क्या मैं अंदर जाऊं? (${pending.label})`;
    const primaryBtnText = isRetry
      ? '⚡ हां, और गहरा कोड लिखो'
      : '🔓 हां, अंदर जा (AI कोड + टेस्ट)';

    bar.innerHTML = `
      <div class="v64-handle"></div>
      <div class="v64-top-row">
        <span class="v64-kicker">SECURITY INTERCEPT • V114</span>
        <label class="v64-auto-pill">
          <input type="checkbox" id="v43AutoToggle" ${autoOn ? 'checked' : ''} /> ऑटो-अंदर जाओ
        </label>
      </div>
      <strong class="v64-title">${titleText}</strong>
      <div class="v64-order-box">
        ऑर्डर: <em>${(pending.text || 'Security Audit & Sandbox Test').slice(0, 120)}</em>
      </div>
      <div class="v64-btn-grid">
        <button type="button" id="v43BtnAiCoder" class="v64-btn v64-btn-primary">${primaryBtnText}</button>
        <button type="button" id="v43BtnStandard" class="v64-btn v64-btn-standard">🧪 स्टैंडर्ड सैंडबॉक्स</button>
        <button type="button" id="v55BtnMarathon" class="v64-btn v64-btn-marathon">🔥 मैराथन मोड (Slot 2)</button>
        <button type="button" id="v73OpenReLabPopupBtn" class="v64-btn v64-btn-standard">🔬 RE Lab</button><button type="button" id="v43BtnCancel" class="v64-btn v64-btn-cancel">✕ नहीं</button>
      </div>
    `;
    document.body.appendChild(bar);

    document.getElementById('v43AutoToggle')?.addEventListener('change', (e) => {
      localStorage.setItem(V43_AUTO_KEY, e.target.checked ? '1' : '0');
    });
    document.getElementById('v43BtnCancel')?.addEventListener('click', () => {
      window.__itachiV43Pending = null;
      bar.remove();
    });
    document.getElementById('v55BtnMarathon')?.addEventListener('click', () => {
      const p = window.__itachiV43Pending;
      window.__itachiV43Pending = null;
      bar.remove();
      if (p && typeof window.startV55MarathonMode === 'function') window.startV55MarathonMode(p);
    });
    document.getElementById('v43BtnStandard')?.addEventListener('click', async () => {
      const p = window.__itachiV43Pending;
      window.__itachiV43Pending = null;
      bar.remove();
      if (!p) return;
      const resObj = await runFeaturesABOnHtml(p.label, p.rawHtml, p.headers || {}, true);
      if (resObj && resObj.text && p.chat && Array.isArray(p.chat.messages)) {
        p.chat.messages.push({ role: 'ai', text: resObj.text, modelName: resObj.modelName, status: 'live' });
        if (typeof saveState === 'function') saveState();
        if (typeof renderCurrentChat === 'function') renderCurrentChat();
      }
    });
    document.getElementById('v43BtnAiCoder')?.addEventListener('click', async () => {
      const p = window.__itachiV43Pending;
      window.__itachiV43Pending = null;
      bar.remove();
      await executeDeepInsideStage(p, p && p.lastError ? p.lastError : '');
    });
  }

  // Wrap whichever executeChatTurn exists right now AND re-wrap on DOMContentLoaded if needed
  function installV29TurnInterceptor() {
    const fn = (typeof executeChatTurn === 'function' && !executeChatTurn.__v29Wrapped) ? executeChatTurn : window.executeChatTurn;
    if (!fn || fn.__v29Wrapped) return;
    const wrapped = async function(chat, userText, attachmentsCopy, tool) {
      const text = String(userText || '').trim();
      const atts = Array.isArray(attachmentsCopy) ? attachmentsCopy : [];
      const hasHtml = atts.some(isHtmlAttachment);
      const urlMatch = text.match(/https?:\/\/[^\s"'<>`)\]]+/i);
      const hasUrl = !!urlMatch;
      const hasAuditIntent = /\b(hack|exploit|attack|payload|audit|scan|check|dekho|chalao|test|verify|security|link|url|lab|flag)\b/i.test(text);

      // Chat-based confirmation: if user replies "हां / अंदर जा / yes / go" while a target is waiting
      if (!hasHtml && !hasUrl && window.__itachiV43Pending && /^(?:हां|हाँ|ha+|haa+n?|yes|ok|go|chalao|andar\s*ja(?:o)?|अंदर\s*जा(?:ओ)?|करो|karo|try\s*karo)\b/i.test(text)) {
        try { document.getElementById('loadingRow')?.remove(); } catch (e) {}
        document.getElementById('itachiV43OrderBar')?.remove();
        const p = window.__itachiV43Pending;
        window.__itachiV43Pending = null;
        p.chat = chat || p.chat;
        await executeDeepInsideStage(p, p.lastError || '');
        return;
      }

      if (hasHtml || (hasUrl && (window.__itachiSecSkillActive || hasAuditIntent))) {
        try { document.getElementById('loadingRow')?.remove(); } catch (e) {}
        const autoRun = localStorage.getItem(V43_AUTO_KEY) === '1';

        let targetLabel = '';
        let rawHtml = '';
        let fetchedHeaders = {};

        if (hasHtml) {
          const htmlAtt = atts.find(isHtmlAttachment);
          targetLabel = (htmlAtt && htmlAtt.name) || 'index.html';
          rawHtml = extractAttachmentHtml(htmlAtt);
        } else if (hasUrl) {
          targetLabel = urlMatch[0].replace(/[.,;!?]+$/, '');
          const wBase = (typeof _customWorkerUrl === 'string' && _customWorkerUrl.trim())
            ? _customWorkerUrl.trim().replace(/\/+$/, '')
            : (typeof DEFAULT_WORKER_URL === 'string' ? DEFAULT_WORKER_URL.replace(/\/+$/, '') : '');
          const wKey = (typeof _customWorkerToken === 'string') ? _customWorkerToken : '';
          if (wBase) {
            try {
              const sep = wBase.includes('?') ? '&' : '?';
              const r = await fetch(`${wBase}/file${sep}url=${encodeURIComponent(targetLabel)}`, {
                method: 'GET',
                headers: wKey ? { 'X-Nexa-Key': wKey } : {}
              });
              if (r.ok) {
                rawHtml = await r.text();
                r.headers.forEach((v, k) => { fetchedHeaders[k] = v; });
              }
            } catch (e) {}
          }
          if (!rawHtml) {
            try {
              const r2 = await fetch(targetLabel, { method: 'GET' });
              if (r2 && r2.ok) {
                rawHtml = await r2.text();
                r2.headers.forEach((v, k) => { fetchedHeaders[k] = v; });
              }
            } catch (e) {}
          }
        }

        if (rawHtml) {
          const pending = { chat, text, atts, label: targetLabel, rawHtml, headers: fetchedHeaders, lastError: '' };
          if (autoRun) {
            await executeDeepInsideStage(pending, '');
            return;
          }
          const entries = discoverEntryPoints(targetLabel, rawHtml);
          window.__itachiV43Pending = pending;
          const entryLines = entries.map((e, i) => `${i + 1}. **${e.type}:** ${e.detail}`).join('\n');
          if (chat && Array.isArray(chat.messages)) {
            chat.messages.push({
              role: 'ai',
              text: `🔍 **स्कैन पूरा हुआ (${targetLabel}) — ये संभावित एंट्री पॉइंट / कमज़ोरियाँ मिलीं:**\n${entryLines}\n\n**क्या मैं अंदर जाऊं और कस्टम कोड लिखकर इसे टेस्ट/एक्सप्लॉइट करूँ?**\n*(नीचे **"🔓 हां, अंदर जा"** दबाएं या चैट में **"हां, अंदर जा"** लिखें)*`,
              modelName: 'Itachi Discovery Gate',
              status: 'live'
            });
            if (typeof saveState === 'function') saveState();
            if (typeof renderCurrentChat === 'function') renderCurrentChat();
          }
          showV43OrderBar(pending, false);
          return;
        }
      }
      return await fn.call(this, chat, userText, attachmentsCopy, tool);
    };
    wrapped.__v29Wrapped = true;
    window.executeChatTurn = wrapped;
    try { executeChatTurn = wrapped; } catch (e) {}
  }

  installV29TurnInterceptor();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installV29TurnInterceptor);
  }
})();

(function(){
  const vidView = document.getElementById('gViewVideos');
  if (vidView) {
    vidView.addEventListener('click', function(e) {
      const pill = e.target.closest('.g-cat-pill');
      if (!pill) return;
      vidView.querySelectorAll('.g-cat-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      if (pill.id === 'gVidEditorPill') {
        const btn = document.getElementById('openVideoEditorBtn');
        if (btn) btn.click();
      }
    });
  }
  const drawer = document.getElementById('navDrawer');
  if (drawer) {
    drawer.addEventListener('click', function(e) {
      const btn = e.target.closest('button');
      if (!btn) return;
      const navTarget = btn.getAttribute('data-g-nav');
      if (navTarget && typeof window.openGView === 'function') {
        window.openGView(navTarget);
        return;
      }
      if (btn.id === 'gDrawerSettingsBtn' && typeof window.openGView === 'function') {
        window.openGView('settings');
      } else if (btn.id === 'gDrawerUserBtn' && typeof window.openGView === 'function') {
        window.openGView('sub_account');
      }
    });
  }
})();
