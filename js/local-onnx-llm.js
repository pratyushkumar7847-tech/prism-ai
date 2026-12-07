/* ============================================================================
 * ITACHI AI V203 — PREMIUM UNLIMITED STORY STUDIO & MODEL MANAGER
 *   - Replaces legacy Hugging Face Qwen2.5-Coder / DeepSeek-R1 ONNX downloads
 *   - Direct 1-tap .gguf download (anchor link, zero popup block) + 1-line Ollama
 *   - Permanent model selection (persists forever in localStorage & restores pill)
 *   - Built-in Unlimited Story Studio (Lorebook, Genre chips, Endless Chapters)
 *   - Sleek Home Page Quick-Launch Pills (Story Studio · Live Browser · RE Lab)
 * ============================================================================ */
(function () {
  'use strict';

  const LS_MODEL = 'itachi_story_model_id_v1';
  const LS_LOCKED = 'itachi_story_model_locked_v1';
  const LS_ENDPOINT = 'itachi_story_endpoint_v1';
  const LS_LORE = 'itachi_story_lore_v1';
  const LS_CHAPTERS = 'itachi_story_chapters_v1';

  const CATALOG = [
    {
      id: 'nemomix-unleashed-12b-iq3_m',
      label: 'NemoMix-Unleashed 12B · Phone 8 GB (IQ3_M)',
      shortLabel: 'NemoMix-12B',
      sizeHint: '5.72 GB',
      ollamaModel: 'hf.co/bartowski/NemoMix-Unleashed-12B-GGUF:IQ3_M',
      downloadUrl: 'https://huggingface.co/bartowski/NemoMix-Unleashed-12B-GGUF/resolve/main/NemoMix-Unleashed-12B-IQ3_M.gguf?download=true',
      fileName: 'NemoMix-Unleashed-12B-IQ3_M.gguf'
    },
    {
      id: 'nemomix-unleashed-12b-q4_k_m',
      label: 'NemoMix-Unleashed 12B · Phone 12 GB+ / PC (Q4_K_M)',
      shortLabel: 'NemoMix-12B',
      sizeHint: '7.48 GB',
      ollamaModel: 'hf.co/bartowski/NemoMix-Unleashed-12B-GGUF:Q4_K_M',
      downloadUrl: 'https://huggingface.co/bartowski/NemoMix-Unleashed-12B-GGUF/resolve/main/NemoMix-Unleashed-12B-Q4_K_M.gguf?download=true',
      fileName: 'NemoMix-Unleashed-12B-Q4_K_M.gguf'
    }
  ];

  const UNLIMITED_STORY_PROMPT =
    'You are an immersive long-form anime & dark-fantasy novelist. ' +
    'Write vivid, cinematic scenes with sharp dialogue and emotional depth (Show, do not tell). ' +
    'NEVER conclude, rush, or summarize the story. End every chapter with an active cliffhanger, mystery, or unresolved tension so the story continues infinitely.';

  const STATE = {
    selectedId: CATALOG[0].id,
    locked: false,
    endpoint: 'http://127.0.0.1:11434/v1',
    genre: 'Dark Anime',
    lore: '',
    chapters: [],
    progressText: 'NemoMix-Unleashed 12B ready — 1 tap me download ya permanently select karein.'
  };

  try {
    const savedId = localStorage.getItem(LS_MODEL);
    if (savedId && CATALOG.some(m => m.id === savedId)) STATE.selectedId = savedId;
    STATE.locked = localStorage.getItem(LS_LOCKED) === '1';
    const savedEp = localStorage.getItem(LS_ENDPOINT);
    if (savedEp) STATE.endpoint = savedEp;
    STATE.lore = localStorage.getItem(LS_LORE) || '';
    const chRaw = localStorage.getItem(LS_CHAPTERS);
    if (chRaw) {
      const parsed = JSON.parse(chRaw);
      if (Array.isArray(parsed)) STATE.chapters = parsed.slice(-30);
    }
  } catch (_) {}

  function escHtml(s) {
    return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function toast(msg) {
    try { if (typeof window.showToast === 'function') window.showToast(msg); } catch (_) {}
  }

  function getSelected() {
    return CATALOG.find(m => m.id === STATE.selectedId) || CATALOG[0];
  }

  function syncModelPill() {
    if (typeof document === 'undefined') return;
    if (!STATE.locked) return;
    const pill = document.getElementById('pplxModelPill');
    if (pill) pill.textContent = getSelected().shortLabel;
  }

  function updateStatusUI(msg) {
    STATE.progressText = msg;
    if (typeof document === 'undefined') return;
    const el = document.getElementById('iaOnnxStatus');
    if (el) el.textContent = msg;
  }

  function selectModel(modelId, endpoint) {
    const entry = CATALOG.find(m => m.id === modelId) || CATALOG[0];
    STATE.selectedId = entry.id;
    STATE.locked = true;
    if (endpoint && /^https?:\/\//i.test(String(endpoint).trim())) {
      STATE.endpoint = String(endpoint).trim().replace(/\/+$/, '');
    }
    try {
      localStorage.setItem(LS_MODEL, entry.id);
      localStorage.setItem(LS_LOCKED, '1');
      localStorage.setItem(LS_ENDPOINT, STATE.endpoint);
      localStorage.setItem('pp_sel_model', entry.shortLabel);
    } catch (_) {}
    syncModelPill();
    updateStatusUI(`Saved Permanently: ${entry.label} · Unlimited Story Mode ON`);
    toast('NemoMix-12B permanently selected ✓');
    return { ok: true, modelId: entry.id, endpoint: STATE.endpoint, locked: true };
  }

  function downloadSelected(modelId) {
    const entry = CATALOG.find(m => m.id === modelId) || getSelected();
    STATE.selectedId = entry.id;
    try { localStorage.setItem(LS_MODEL, entry.id); } catch (_) {}
    updateStatusUI(`Download started: ${entry.fileName} (${entry.sizeHint})`);
    return { ok: true, url: entry.downloadUrl, fileName: entry.fileName };
  }

  function saveStoryState() {
    try {
      localStorage.setItem(LS_LORE, STATE.lore);
      localStorage.setItem(LS_CHAPTERS, JSON.stringify(STATE.chapters.slice(-30)));
    } catch (_) {}
  }

  async function generateReply(promptText, sysPrompt = UNLIMITED_STORY_PROMPT) {
    const q = String(promptText || '').trim();
    if (!q) return { ok: false, text: 'Story ka agla scene ya idea likho.' };
    const entry = getSelected();
    const recent = STATE.chapters.slice(-3).map((c, i) => `Chapter ${c.num}:\n${c.text.slice(0, 1200)}`).join('\n\n');
    const fullSystem = `${sysPrompt}\nGenre: ${STATE.genre}.\n` +
      (STATE.lore ? `World & Character Lore (NEVER forget):\n${STATE.lore}\n` : '') +
      (recent ? `Recent Story Continuity:\n${recent}\n` : '');

    // 1. Try local NemoMix-Unleashed-12B server (Ollama / llama.cpp / KoboldCpp)
    try {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const t = ctrl ? setTimeout(() => ctrl.abort(), 12000) : null;
      const res = await fetch(STATE.endpoint + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl ? ctrl.signal : undefined,
        body: JSON.stringify({
          model: entry.ollamaModel,
          temperature: 1.05,
          top_p: 0.92,
          messages: [
            { role: 'system', content: fullSystem },
            { role: 'user', content: q }
          ]
        })
      });
      if (t) clearTimeout(t);
      if (res.ok) {
        const data = await res.json();
        const text = (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
        if (text.trim()) return { ok: true, text: text.trim(), modelId: entry.id, via: 'local' };
      }
    } catch (_) {}

    // 2. Seamless fallback: send into Itachi AI's active free API chat if local server isn't started yet
    return {
      ok: false,
      via: 'fallback',
      text: `Local server (${STATE.endpoint}) abhi band hai. Phone/PC par Ollama start karein:\nollama run ${entry.ollamaModel}\n\nYa neeche "Send to Main Chat" dabakar apni free Gemini/Groq/OpenRouter API key se turant unlimited story chalayein.`
    };
  }

  function renderChapters(box) {
    if (!box) return;
    if (!STATE.chapters.length) {
      box.innerHTML = '<div class="ia-st-empty">Aapki Unlimited Story yahan dikhegi. Neeche apna pehla scene likh kar <b>Start / Next Chapter</b> dabayein.</div>';
      return;
    }
    box.innerHTML = STATE.chapters.map(c =>
      `<div class="ia-st-ch"><div class="ia-st-ch-head">Chapter ${c.num} · ${escHtml(c.genre || STATE.genre)}</div><div class="ia-st-ch-body">${escHtml(c.text)}</div></div>`
    ).join('');
    box.scrollTop = box.scrollHeight;
  }

  function openLocalOnnxHub() {
    if (typeof document === 'undefined') return;
    let mb = document.getElementById('itachiLocalOnnxModal');
    if (!mb) {
      mb = document.createElement('div');
      mb.id = 'itachiLocalOnnxModal';
      mb.className = 'ia-modal-backdrop ia-story-backdrop';
      mb.style.display = 'none';
      const selEntry = getSelected();
      mb.innerHTML = `
        <div class="ia-modal-card ia-story-card">
          <div class="ia-story-head">
            <div>
              <div class="ia-story-title">Unlimited Story Studio · NemoMix 12B</div>
              <div class="ia-story-sub">1-Tap Download · Permanent Model Lock · Endless Lorebook Chapters</div>
            </div>
            <button type="button" class="ia-icon-x" id="iaOnnxCloseBtn" aria-label="Close">✕</button>
          </div>

          <div class="ia-story-body">
            <div class="ia-story-panel">
              <div class="ia-story-label">1. Model Download &amp; Permanent Select</div>
              <div id="iaOnnxStatus" class="ia-story-status">${escHtml(STATE.progressText)}</div>
              <select id="iaOnnxModelSel" class="field-input ia-story-inp">
                ${CATALOG.map(m => `<option value="${escHtml(m.id)}"${m.id === STATE.selectedId ? ' selected' : ''}>${escHtml(m.label)} (${escHtml(m.sizeHint)})</option>`).join('')}
              </select>
              <div class="ia-story-btn-row">
                <a id="iaOnnxLoadBtn" class="save-btn ia-story-dl-link" href="${escHtml(selEntry.downloadUrl)}" download="${escHtml(selEntry.fileName)}" target="_blank" rel="noopener noreferrer">Download .gguf (${escHtml(selEntry.sizeHint)})</a>
                <button type="button" class="save-btn" id="iaOnnxSelectBtn" style="flex:1;margin-top:0;">Select Forever ✓</button>
              </div>
              <div class="ia-story-btn-row">
                <button type="button" class="secondary-btn" id="iaOnnxCopyCmdBtn" style="flex:1;margin-top:0;">Copy Termux / Ollama Install</button>
                <input type="url" id="iaOnnxEndpointInp" class="field-input ia-story-inp" style="flex:1;" value="${escHtml(STATE.endpoint)}" placeholder="http://127.0.0.1:11434/v1" />
              </div>
            </div>

            <div class="ia-story-panel">
              <div class="ia-story-label">2. Start Unlimited Story (Lorebook + Endless Chapters)</div>
              <div class="ia-story-genres" id="iaStoryGenres">
                ${['Dark Anime', 'Shinobi / Uchiha', 'Dark Fantasy', 'Horror', 'Sci-Fi'].map(g =>
                  `<button type="button" class="ia-story-chip${g === STATE.genre ? ' active' : ''}" data-genre="${escHtml(g)}">${escHtml(g)}</button>`
                ).join('')}
              </div>
              <textarea id="iaStoryLoreInp" class="field-input ia-story-inp" rows="2" placeholder="Lorebook (Characters, powers, world rules — hamesha yaad rahega)...">${escHtml(STATE.lore)}</textarea>
              <div id="iaOnnxOut" class="ia-story-feed"></div>
              <textarea id="iaOnnxPromptInp" class="field-input ia-story-inp" rows="2" placeholder="Chapter ka idea ya agla twist likho (e.g. 'Midnight rain, hero awakens hidden seal...')"></textarea>
              <div class="ia-story-btn-row">
                <button type="button" class="save-btn" id="iaOnnxAskBtn" style="flex:1;margin-top:0;">Start / Next Chapter</button>
                <button type="button" class="secondary-btn" id="iaStoryMainChatBtn" style="margin-top:0;">Send to Main Chat</button>
              </div>
            </div>
          </div>
        </div>`;
      document.body.appendChild(mb);

      const selEl = mb.querySelector('#iaOnnxModelSel');
      const dlLink = mb.querySelector('#iaOnnxLoadBtn');
      const syncDlHref = () => {
        const entry = CATALOG.find(m => m.id === selEl.value) || CATALOG[0];
        dlLink.href = entry.downloadUrl;
        dlLink.setAttribute('download', entry.fileName);
        dlLink.textContent = `Download .gguf (${entry.sizeHint})`;
      };
      selEl.addEventListener('change', syncDlHref);
      dlLink.addEventListener('click', () => downloadSelected(selEl.value));

      mb.addEventListener('click', (e) => { if (e.target === mb) mb.style.display = 'none'; });
      mb.querySelector('#iaOnnxCloseBtn')?.addEventListener('click', () => { mb.style.display = 'none'; });

      mb.querySelector('#iaOnnxSelectBtn')?.addEventListener('click', () => {
        const ep = document.getElementById('iaOnnxEndpointInp')?.value || STATE.endpoint;
        selectModel(selEl.value, ep);
      });

      mb.querySelector('#iaOnnxCopyCmdBtn')?.addEventListener('click', () => {
        const entry = CATALOG.find(m => m.id === selEl.value) || CATALOG[0];
        const cmd = 'ollama run ' + entry.ollamaModel;
        try { navigator.clipboard?.writeText(cmd); } catch (_) {}
        updateStatusUI('Copied: ' + cmd);
        toast('Install command copied ✓');
      });

      mb.querySelectorAll('[data-genre]').forEach(btn => {
        btn.addEventListener('click', () => {
          STATE.genre = btn.getAttribute('data-genre') || 'Dark Anime';
          mb.querySelectorAll('[data-genre]').forEach(b => b.classList.toggle('active', b === btn));
        });
      });

      mb.querySelector('#iaStoryLoreInp')?.addEventListener('input', (e) => {
        STATE.lore = e.target.value;
        saveStoryState();
      });

      const sendToMainChat = () => {
        const q = (document.getElementById('iaOnnxPromptInp')?.value || '').trim() || 'Start Chapter 1 of my unlimited story.';
        const inp = document.getElementById('chatInput');
        if (inp) {
          const loreNote = STATE.lore ? `\n[Lorebook: ${STATE.lore}]` : '';
          inp.value = `[Unlimited Story · ${STATE.genre} · Never end the story, finish with a hook]${loreNote}\n${q}`;
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          mb.style.display = 'none';
          inp.focus();
          toast('Story prompt ready in Chat — tap Send!');
        }
      };
      mb.querySelector('#iaStoryMainChatBtn')?.addEventListener('click', sendToMainChat);

      mb.querySelector('#iaOnnxAskBtn')?.addEventListener('click', async () => {
        const q = (document.getElementById('iaOnnxPromptInp')?.value || '').trim();
        const feed = document.getElementById('iaOnnxOut');
        if (!q || !feed) { toast('Pehle scene ya idea likho'); return; }
        const ep = document.getElementById('iaOnnxEndpointInp')?.value || STATE.endpoint;
        selectModel(selEl.value, ep);
        updateStatusUI('Writing Chapter ' + (STATE.chapters.length + 1) + '...');
        const res = await generateReply(q);
        if (res.ok) {
          STATE.chapters.push({ num: STATE.chapters.length + 1, genre: STATE.genre, text: res.text });
          saveStoryState();
          renderChapters(feed);
          document.getElementById('iaOnnxPromptInp').value = '';
          updateStatusUI(`Chapter ${STATE.chapters.length} ready · Endless mode active`);
        } else {
          feed.innerHTML = `<div class="ia-st-ch"><div class="ia-st-ch-head">Local Server Not Running Yet</div><div class="ia-st-ch-body">${escHtml(res.text)}</div></div>`;
          updateStatusUI('Local server offline — use Ollama ya "Send to Main Chat"');
        }
      });

      renderChapters(mb.querySelector('#iaOnnxOut'));
    }
    updateStatusUI(STATE.progressText);
    mb.style.display = 'flex';
  }

  /* RedNote-Inspired 3D Liquid-Glass Interactive Companion Orb + HMI Home Screen */
  function enhanceHomeHero() {
    if (typeof document === 'undefined') return;
    const center = document.querySelector('#welcomeScreen .g-home-center');
    if (!center || document.getElementById('iaPremiumHomeDock')) return;

    // Hide legacy static watermark image in favor of the living 3D Liquid-Glass Prism Orb
    const oldEmblem = document.getElementById('gHomeItachiEye');
    if (oldEmblem) oldEmblem.style.display = 'none';

    let userName = 'Pratyush';
    try {
      if (typeof state !== 'undefined' && state && state.userName) userName = state.userName;
    } catch (_) {}

    const dock = document.createElement('div');
    dock.id = 'iaPremiumHomeDock';
    dock.className = 'ia-home-hero-dock prism-hmi-hero';
    dock.innerHTML =
      '<div class="prism-orb-stage" id="prismOrbStage" title="Tap to interact · Tap 3× for playful alert">' +
        '<div class="prism-orb-zzz" aria-hidden="true"><span>z</span><span>Z</span></div>' +
        '<div class="prism-orb-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
        '<div class="prism-orb" id="prismLiveOrb" role="button" tabindex="0" aria-label="Prism AI Interactive Companion Orb">' +
          '<div class="prism-orb-liquid"></div>' +
          '<div class="prism-orb-liquid-2"></div>' +
          '<div class="prism-orb-specular"></div>' +
          '<div class="prism-orb-eyes" id="prismOrbEyes">' +
            '<span class="prism-eye left"></span>' +
            '<span class="prism-eye right"></span>' +
          '</div>' +
          '<div class="prism-orb-rim"></div>' +
        '</div>' +
      '</div>' +
      '<div class="prism-hmi-greet" id="prismHmiGreet">Hello ' + escHtml(userName) + '</div>' +
      '<h2 class="prism-hmi-title">How can I assist you?</h2>' +
      '<div class="ia-home-pills">' +
        '<button type="button" class="ia-home-pill" id="iaHomeStoryBtn">' +
          '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>' +
          '<span>Unlimited Story</span>' +
        '</button>' +
        '<button type="button" class="ia-home-pill" id="iaHomeBrowserBtn">' +
          '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18"/></svg>' +
          '<span>Live Browser</span>' +
        '</button>' +
        '<button type="button" class="ia-home-pill" id="iaHomeReaBtn">' +
          '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>' +
          '<span>RE Lab · v7.0</span>' +
        '</button>' +
      '</div>';
    center.insertBefore(dock, center.firstChild);

    dock.querySelector('#iaHomeStoryBtn')?.addEventListener('click', openLocalOnnxHub);
    dock.querySelector('#iaHomeBrowserBtn')?.addEventListener('click', () => window.ItachiBrowserBox?.open());
    dock.querySelector('#iaHomeReaBtn')?.addEventListener('click', () => {
      if (window.ItachiRE && typeof window.ItachiRE.openReaV7Hub === 'function') window.ItachiRE.openReaV7Hub();
    });

    // Interactive Motion States: Eye-Tracking, Blink, Idle Sleep (z Z), Playful 3-Tap Alert (\ /)
    const stage = dock.querySelector('#prismOrbStage');
    const orb = dock.querySelector('#prismLiveOrb');
    const eyes = dock.querySelector('#prismOrbEyes');
    let idleTimer = 0;
    let alertTimer = 0;
    let tapCount = 0;
    let tapReset = 0;

    function setOrbState(st) {
      if (!stage) return;
      stage.classList.remove('is-sleep', 'is-alert', 'is-listen');
      if (st) stage.classList.add('is-' + st);
    }

    function resetIdle() {
      if (stage && stage.classList.contains('is-sleep')) setOrbState('');
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        if (stage && !stage.classList.contains('is-alert') && !stage.classList.contains('is-listen')) {
          setOrbState('sleep');
        }
      }, 14000);
    }

    // Live Eye-Tracking & subtle 3D sphere tilt
    document.addEventListener('pointermove', (e) => {
      if (!orb || !eyes) return;
      resetIdle();
      const r = orb.getBoundingClientRect();
      if (!r.width) return;
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 260));
      const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 260));
      eyes.style.transform = `translate3d(${(dx * 11).toFixed(1)}px, ${(dy * 8).toFixed(1)}px, 0)`;
      orb.style.transform = `perspective(600px) rotateY(${(dx * 9).toFixed(1)}deg) rotateX(${(-dy * 9).toFixed(1)}deg)`;
    }, { passive: true });

    // Natural Blink loop
    setInterval(() => {
      if (!stage || stage.classList.contains('is-sleep') || stage.classList.contains('is-alert')) return;
      stage.classList.add('is-blink');
      setTimeout(() => stage.classList.remove('is-blink'), 150);
    }, 4200);

    // Tap / Poke interaction (1 tap wakes or bounces; 3 rapid taps trigger playful Alert \ / + sparks)
    orb?.addEventListener('click', () => {
      resetIdle();
      tapCount += 1;
      clearTimeout(tapReset);
      tapReset = setTimeout(() => { tapCount = 0; }, 1100);
      if (tapCount >= 3) {
        tapCount = 0;
        setOrbState('alert');
        clearTimeout(alertTimer);
        alertTimer = setTimeout(() => setOrbState(''), 2400);
      } else {
        stage.classList.add('is-blink');
        setTimeout(() => stage.classList.remove('is-blink'), 160);
      }
    });

    // Listen state when user focuses the composer input
    const chatInp = document.getElementById('chatInput');
    if (chatInp) {
      chatInp.addEventListener('focus', () => { clearTimeout(idleTimer); setOrbState('listen'); });
      chatInp.addEventListener('blur', () => { setOrbState(''); resetIdle(); });
    }

    window.PrismOrb = { setState: setOrbState, wake: resetIdle };
    resetIdle();
  }

  function boot() {
    enhanceHomeHero();
    syncModelPill();
    setTimeout(() => { enhanceHomeHero(); syncModelPill(); }, 500);
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }

  window.ItachiLocalOnnxLLM = {
    version: 'V203-NemoMix-Studio',
    CATALOG,
    loadModel: downloadSelected,
    downloadSelected,
    selectModel,
    generateReply,
    openLocalOnnxHub,
    getStatus: () => ({ selectedId: STATE.selectedId, locked: STATE.locked, endpoint: STATE.endpoint, progressText: STATE.progressText })
  };
  window.ItachiStoryStudio = { open: openLocalOnnxHub, selectModel, downloadSelected };
})();
