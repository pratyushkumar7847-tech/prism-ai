/* ============================================================================
 * ITACHI AI STUDIO V114 — LIVE SCREEN SHARE & BACKGROUND VOICE CO-PILOT
 *   1. Real-time Screen Share via getDisplayMedia() + Mobile Camera Fallback
 *   2. Picture-in-Picture (PiP) floating mini-window so you can switch tabs/apps
 *   3. Periodic / On-demand Frame Capture -> Vision AI Slot -> Voice Guidance
 * ============================================================================ */
(function () {
  'use strict';

  const STATE = {
    active: false,
    mode: 'idle', // 'screen' | 'camera' | 'idle'
    stream: null,
    timer: null,
    intervalMs: 8000,
    voiceEnabled: true,
    busy: false,
    goal: '',
    lastAdvice: '',
    lastFrameAt: 0,
    framesAnalyzed: 0
  };

  function escHtml(s) {
    return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function speakAdvice(text) {
    if (!STATE.voiceEnabled || !text || typeof speechSynthesis === 'undefined') return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text).slice(0, 320));
      u.rate = 1.04;
      speechSynthesis.speak(u);
    } catch (_) {}
  }

  function captureVideoFrameDataUrl(videoEl, maxWidth = 960) {
    if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) return null;
    if (typeof document === 'undefined') return null;
    const scale = Math.min(1, maxWidth / videoEl.videoWidth);
    const w = Math.max(1, Math.round(videoEl.videoWidth * scale));
    const h = Math.max(1, Math.round(videoEl.videoHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(videoEl, 0, 0, w, h);
    return canvas.toDataURL('image/jpeg', 0.72);
  }

  async function analyzeScreenFrame(frameDataUrl, goalText) {
    const q = String(goalText || STATE.goal || 'Explain what is on the screen and suggest the next helpful step concisely.').trim();
    if (!frameDataUrl) return { ok: false, advice: 'No active screen frame captured yet.' };

    const slots = typeof getConnectedSlots === 'function' ? getConnectedSlots() : [];
    const slot = slots[0] || null;
    let advice = '';

    if (slot && typeof callSlot === 'function') {
      const evolved = (window.ItachiV109Collective && typeof window.ItachiV109Collective.getEvolvedPromptContext === 'function')
        ? window.ItachiV109Collective.getEvolvedPromptContext(2) : '';
      const sys = `You are Itachi Live Screen Co-Pilot. The user is sharing their screen while working on another task. Give concise, actionable 2-3 sentence guidance in the user's language.\n${evolved}`;
      try {
        const out = await callSlot(
          slot,
          [{ role: 'user', text: q }],
          [{ type: 'image', mimeType: 'image/jpeg', dataUrl: frameDataUrl, name: 'screen-frame.jpg' }],
          sys
        );
        advice = String((out && out.text) || '').trim();
      } catch (e) {
        advice = 'Vision slot error: ' + ((e && e.message) || 'failed');
      }
    } else {
      advice = `Screen frame captured (${Math.round(frameDataUrl.length / 1024)} KB) for goal: "${q}". Connect a Vision-capable API slot (Gemini / OpenRouter) for live AI screen narration.`;
    }

    STATE.lastAdvice = advice;
    STATE.lastFrameAt = Date.now();
    STATE.framesAnalyzed += 1;
    updateCopilotStatusUI();
    speakAdvice(advice);
    return { ok: !!advice, advice, framesAnalyzed: STATE.framesAnalyzed };
  }

  async function startScreenShare(opts = {}) {
    stopScreenShare();
    STATE.goal = String(opts.goal || STATE.goal || '').trim();
    STATE.intervalMs = Math.max(3000, Number(opts.intervalMs) || STATE.intervalMs || 8000);
    STATE.voiceEnabled = opts.voiceEnabled !== undefined ? !!opts.voiceEnabled : STATE.voiceEnabled;

    const md = (typeof navigator !== 'undefined' && navigator.mediaDevices) ? navigator.mediaDevices : null;
    if (!md) return { ok: false, msg: 'MediaDevices API unavailable in this browser.' };

    let stream = null;
    let mode = 'screen';
    try {
      if (typeof md.getDisplayMedia === 'function') {
        stream = await md.getDisplayMedia({ video: { frameRate: { ideal: 5, max: 15 } }, audio: false });
      } else {
        throw new Error('getDisplayMedia not supported');
      }
    } catch (screenErr) {
      if (opts.allowCameraFallback !== false && typeof md.getUserMedia === 'function') {
        try {
          stream = await md.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
          mode = 'camera';
        } catch (camErr) {
          return { ok: false, msg: 'Screen Share/Camera permission denied or unsupported: ' + (screenErr.message || camErr.message) };
        }
      } else {
        return { ok: false, msg: 'Screen Share canceled or unsupported on this mobile browser.' };
      }
    }

    STATE.stream = stream;
    STATE.active = true;
    STATE.mode = mode;

    const track = stream.getVideoTracks && stream.getVideoTracks()[0];
    if (track) track.addEventListener('ended', () => stopScreenShare());

    const vid = typeof document !== 'undefined' ? document.getElementById('__KEEP____KEEP____KEEP__iaV114______Video') : null;
    if (vid) {
      vid.srcObject = stream;
      try { await vid.play(); } catch (_) {}
    }

    if (opts.autoWatch !== false) {
      STATE.timer = setInterval(() => {
        if (!STATE.active || STATE.busy) return;
        analyzeNow();
      }, STATE.intervalMs);
    }

    updateCopilotStatusUI();
    return { ok: true, mode };
  }

  async function analyzeNow() {
    if (!STATE.active || STATE.busy) return { ok: false, msg: 'Not active or busy' };
    STATE.busy = true;
    updateCopilotStatusUI();
    try {
      const vid = typeof document !== 'undefined' ? document.getElementById('__KEEP____KEEP____KEEP__iaV114______Video') : null;
      const frame = captureVideoFrameDataUrl(vid);
      if (!frame) return { ok: false, msg: 'Video frame not ready yet.' };
      return await analyzeScreenFrame(frame, STATE.goal);
    } finally {
      STATE.busy = false;
      updateCopilotStatusUI();
    }
  }

  async function togglePiP() {
    if (typeof document === 'undefined') return { ok: false, msg: 'No DOM' };
    const vid = document.getElementById('__KEEP____KEEP____KEEP__iaV114______Video');
    if (!vid || !STATE.active) return { ok: false, msg: 'Start Screen Share first.' };
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        return { ok: true, pip: false };
      }
      if (typeof vid.requestPictureInPicture === 'function') {
        await vid.requestPictureInPicture();
        return { ok: true, pip: true };
      }
      return { ok: false, msg: 'Picture-in-Picture is not supported on this browser.' };
    } catch (e) {
      return { ok: false, msg: (e && e.message) || 'PiP failed' };
    }
  }

  function stopScreenShare() {
    if (STATE.timer) { clearInterval(STATE.timer); STATE.timer = null; }
    if (STATE.stream && typeof STATE.stream.getTracks === 'function') {
      STATE.stream.getTracks().forEach(t => { try { t.stop(); } catch (_) {} });
    }
    STATE.stream = null;
    STATE.active = false;
    STATE.mode = 'idle';
    STATE.busy = false;
    if (typeof document !== 'undefined') {
      const vid = document.getElementById('__KEEP____KEEP____KEEP__iaV114______Video');
      if (vid) vid.srcObject = null;
    }
    updateCopilotStatusUI();
    return { ok: true };
  }

  function getStatus() {
    return {
      active: STATE.active,
      mode: STATE.mode,
      intervalMs: STATE.intervalMs,
      voiceEnabled: STATE.voiceEnabled,
      framesAnalyzed: STATE.framesAnalyzed,
      lastAdvice: STATE.lastAdvice
    };
  }

  function updateCopilotStatusUI() {
    if (typeof document === 'undefined') return;
    const st = document.getElementById('__KEEP____KEEP____KEEP__iaV114______Status');
    const out = document.getElementById('__KEEP____KEEP____KEEP__iaV114______Advice');
    if (st) {
      st.textContent = STATE.active
        ? `🟢 Live (${STATE.mode === 'screen' ? 'Screen Share' : 'Camera Fallback'}) · Frames: ${STATE.framesAnalyzed}${STATE.busy ? ' · Analyzing…' : ''}`
        : '⚪ Idle — Screen Share band hai';
    }
    if (out && STATE.lastAdvice) {
      out.style.display = 'block';
      out.textContent = STATE.lastAdvice;
    }
  }

  function openScreenCopilotHub() {
    if (typeof document === 'undefined') return;
    let mb = document.getElementById('__KEEP____KEEP____KEEP__itachiV114Modal______');
    if (!mb) {
      mb = document.createElement('div');
      mb.id = '__KEEP____KEEP____KEEP__itachiV114Modal______';
      mb.className = 'ia-modal-backdrop';
      mb.style.display = 'none';
      mb.innerHTML = `
        <div class="ia-modal-card ia-board-card">
          <div class="ia-modal-head">
            <div>
              <strong>🖥️ Live Screen Share &amp; Background Co-Pilot (V114)</strong>
              <div style="font-size:11px;opacity:0.7;">Screen Share · Floating PiP Window · Live Vision + Voice Guidance</div>
            </div>
            <button type="button" class="ia-icon-x" id="__KEEP____KEEP____KEEP__iaV114______CloseBtn">✕</button>
          </div>
          <div class="ia-modal-body" style="display:flex;flex-direction:column;gap:10px;">
            <div id="__KEEP____KEEP____KEEP__iaV114______Status" style="font-size:12.5px;padding:8px 12px;border-radius:12px;background:var(--ia-surface-2);border:1px solid var(--ia-border);">⚪ Idle</div>
            <video id="__KEEP____KEEP____KEEP__iaV114______Video" autoplay muted playsinline style="width:100%;max-height:210px;border-radius:14px;background:#0a0b0d;border:1px solid var(--ia-border);object-fit:contain;"></video>
            <textarea id="__KEEP____KEEP____KEEP__iaV114______GoalInp" class="field-input" rows="2" placeholder="Itachi ko kya dekh kar madad karni hai? (e.g. Mera code/form dekh kar agla step bol kar batao)..."></textarea>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="save-btn" id="__KEEP____KEEP____KEEP__iaV114______StartBtn" style="margin-top:0;flex:1;">🖥️ Start Screen Share</button>
              <button type="button" class="save-btn" id="__KEEP____KEEP____KEEP__iaV114______PipBtn" style="margin-top:0;flex:1;background:var(--pp-pill,#222428);color:var(--pp-tx,#e9e9ec);">🪟 Float (PiP)</button>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="save-btn" id="__KEEP____KEEP____KEEP__iaV114______ScanBtn" style="margin-top:0;flex:1;background:var(--pp-pill,#222428);color:var(--pp-tx,#e9e9ec);">👁️ Analyze Now</button>
              <button type="button" class="save-btn" id="__KEEP____KEEP____KEEP__iaV114______StopBtn" style="margin-top:0;flex:1;background:#5c2028;color:#fff;">⏹ Stop</button>
            </div>
            <div id="__KEEP____KEEP____KEEP__iaV114______Advice" style="display:none;padding:12px;border-radius:14px;background:var(--ia-surface-2);border:1px solid var(--ia-border);font-size:12.5px;white-space:pre-wrap;line-height:1.45;"></div>
            <div style="font-size:11.5px;opacity:0.72;line-height:1.4;">Tip: Screen Share chalu karke <b>Float (PiP)</b> dabao aur apna dusra kaam karo — Itachi har 8 second mein screen dekh kar bol kar guide karta rahega. (Agar mobile browser <code>getDisplayMedia</code> block kare, toh Camera fallback automatically chalega.)</div>
          </div>
        </div>`;
      document.body.appendChild(mb);
      mb.addEventListener('click', (e) => { if (e.target === mb) mb.style.display = 'none'; });
      mb.querySelector('#__KEEP____KEEP____KEEP__iaV114______CloseBtn')?.addEventListener('click', () => { mb.style.display = 'none'; });
      mb.querySelector('#__KEEP____KEEP____KEEP__iaV114______StartBtn')?.addEventListener('click', async () => {
        const goal = (document.getElementById('__KEEP____KEEP____KEEP__iaV114______GoalInp')?.value || '').trim();
        const res = await startScreenShare({ goal, autoWatch: true });
        if (!res.ok) {
          const out = document.getElementById('__KEEP____KEEP____KEEP__iaV114______Advice');
          if (out) { out.style.display = 'block'; out.textContent = res.msg; }
        }
      });
      mb.querySelector('#__KEEP____KEEP____KEEP__iaV114______PipBtn')?.addEventListener('click', async () => {
        const r = await togglePiP();
        if (!r.ok) {
          const out = document.getElementById('__KEEP____KEEP____KEEP__iaV114______Advice');
          if (out) { out.style.display = 'block'; out.textContent = r.msg; }
        }
      });
      mb.querySelector('#__KEEP____KEEP____KEEP__iaV114______ScanBtn')?.addEventListener('click', () => analyzeNow());
      mb.querySelector('#__KEEP____KEEP____KEEP__iaV114______StopBtn')?.addEventListener('click', () => stopScreenShare());
    }
    updateCopilotStatusUI();
    mb.style.display = 'flex';
  }

  window.__KEEP__ItachiV114ScreenCopilot__ = {
    version: 'V114',
    startScreenShare,
    stopScreenShare,
    analyzeNow,
    analyzeScreenFrame,
    captureVideoFrameDataUrl,
    togglePiP,
    getStatus,
    openScreenCopilotHub
  };
})();


/* ============================================================================
 * js/live-browser-box.js — Itachi AI Live Browser Viewport ("चारकोण डिब्बा")
 *   - Rectangular floating/docked Live Browser Screen inside Itachi AI
 *   - 3 Modes:
 *       1. Live Web (Direct iframe sandbox for embeddable sites)
 *       2. Agent Stream (noVNC / browser-use web-ui / CDP live browser screen)
 *       3. Clean Preview (Safe sandboxed HTML / snapshot view)
 *   - Controls: URL bar, Back/Reload, Desktop/Mobile viewport, Fullscreen,
 *     "Send Page to AI", and @browse <url> chat trigger.
 *   - 100% Pure Black & Pure White Monochrome Glass UI.
 * ============================================================================ */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;

  const LS_STREAM = 'itachi_browser_stream_url_v1';
  const state = {
    open: false,
    mode: 'web', // 'web' | 'stream'
    url: 'https://example.com',
    streamUrl: '',
    librechatUrl: 'http://127.0.0.1:3080',
    viewport: 'desktop', // 'desktop' | 'mobile'
    expanded: false,
    history: [],
    histIdx: -1
  };

  try { state.streamUrl = localStorage.getItem(LS_STREAM) || 'http://127.0.0.1:6080/vnc.html?autoconnect=true&resize=scale'; } catch (_) {
    state.streamUrl = 'http://127.0.0.1:6080/vnc.html?autoconnect=true&resize=scale';
  }

  function safeUrl(raw) {
    let u = String(raw || '').trim();
    if (!u) return '';
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    try {
      const parsed = new URL(u);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
      return parsed.href;
    } catch (_) {
      return '';
    }
  }

  function toast(msg) {
    try { if (typeof window.showToast === 'function') window.showToast(msg); } catch (_) {}
  }

  function ensureModal() {
    let ov = document.getElementById('iaLiveBrowserModal');
    if (ov) return ov;

    ov = document.createElement('div');
    ov.id = 'iaLiveBrowserModal';
    ov.className = 'ia-lbb-backdrop';
    ov.innerHTML =
      '<div class="ia-lbb-box" id="iaLbbBox">' +
        '<div class="ia-lbb-topbar">' +
          '<div class="ia-lbb-dots">' +
            '<span class="ia-lbb-dot"></span><span class="ia-lbb-dot"></span><span class="ia-lbb-dot"></span>' +
            '<span class="ia-lbb-badge" id="iaLbbStatus"><span class="ia-lbb-pulse"></span> LIVE VIEW</span>' +
          '</div>' +
          '<div class="ia-lbb-tabs">' +
            '<button type="button" class="ia-lbb-tab active" data-lbb-mode="web">Web Frame</button>' +
            '<button type="button" class="ia-lbb-tab" data-lbb-mode="stream">Agent Stream</button>' +
            '<button type="button" class="ia-lbb-tab" data-lbb-mode="librechat">LibreChat v0.8.9</button>' +
          '</div>' +
          '<div class="ia-lbb-actions">' +
            '<button type="button" class="ia-lbb-ico" id="iaLbbVpBtn" title="Toggle Desktop / Mobile Viewport" aria-label="Viewport">' +
              '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>' +
            '</button>' +
            '<button type="button" class="ia-lbb-ico" id="iaLbbExpandBtn" title="Expand / Compact" aria-label="Expand">' +
              '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>' +
            '</button>' +
            '<button type="button" class="ia-lbb-ico" id="iaLbbCloseBtn" title="Close" aria-label="Close">✕</button>' +
          '</div>' +
        '</div>' +

        '<form class="ia-lbb-urlbar" id="iaLbbForm">' +
          '<button type="button" class="ia-lbb-ico" id="iaLbbBackBtn" title="Back" aria-label="Back">←</button>' +
          '<button type="button" class="ia-lbb-ico" id="iaLbbReloadBtn" title="Reload" aria-label="Reload">↻</button>' +
          '<input type="text" id="iaLbbUrlInput" class="ia-lbb-url-input" placeholder="https://example.com ya Agent Stream URL daalo..." autocomplete="off" spellcheck="false" />' +
          '<button type="submit" class="ia-lbb-go-btn">Open</button>' +
          '<a class="ia-lbb-ico" id="iaLbbExtLink" target="_blank" rel="noopener noreferrer" title="Open in New Tab" aria-label="Open external">↗</a>' +
        '</form>' +

        '<div class="ia-lbb-stage" id="iaLbbStage">' +
          '<div class="ia-lbb-viewport desktop" id="iaLbbViewport">' +
            '<iframe id="iaLbbFrame" class="ia-lbb-iframe" sandbox="allow-scripts allow-forms allow-same-origin allow-popups" referrerpolicy="no-referrer" title="Prism Live Browser"></iframe>' +
          '</div>' +
          '<div class="ia-lbb-hint" id="iaLbbHint">' +
            'Note: Kuch sites (Google, GitHub) iframe block karti hain. Un par live AI screen dekhne ke liye <b>Agent Stream (noVNC)</b> tab me bundled <code>browser-agent/web-ui/</code> (noVNC port 6080 / Gradio 7788) &amp; <code>browser-agent/playwright-mcp/</code> connect karein.' +
          '</div>' +
        '</div>' +

        '<div class="ia-lbb-footer">' +
          '<input type="text" id="iaLbbTaskInput" class="ia-lbb-task-input" placeholder="AI ko bolo is website par kya karna hai..." />' +
          '<button type="button" class="ia-lbb-ask-btn" id="iaLbbAskBtn">Ask AI</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(ov);

    ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    ov.querySelector('#iaLbbCloseBtn').addEventListener('click', close);

    ov.querySelectorAll('[data-lbb-mode]').forEach((b) => {
      b.addEventListener('click', () => setMode(b.getAttribute('data-lbb-mode')));
    });

    ov.querySelector('#iaLbbForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = ov.querySelector('#iaLbbUrlInput').value;
      navigate(val);
    });

    ov.querySelector('#iaLbbBackBtn').addEventListener('click', () => {
      if (state.histIdx > 0) {
        state.histIdx -= 1;
        loadFrame(state.history[state.histIdx], false);
      }
    });

    ov.querySelector('#iaLbbReloadBtn').addEventListener('click', () => {
      const cur = state.mode === 'stream' ? state.streamUrl : state.url;
      loadFrame(cur, false);
    });

    ov.querySelector('#iaLbbVpBtn').addEventListener('click', () => {
      state.viewport = state.viewport === 'desktop' ? 'mobile' : 'desktop';
      const vp = ov.querySelector('#iaLbbViewport');
      vp.classList.toggle('mobile', state.viewport === 'mobile');
      vp.classList.toggle('desktop', state.viewport === 'desktop');
      toast(state.viewport === 'mobile' ? 'Mobile Viewport (390px)' : 'Desktop Viewport');
    });

    ov.querySelector('#iaLbbExpandBtn').addEventListener('click', () => {
      state.expanded = !state.expanded;
      ov.querySelector('#iaLbbBox').classList.toggle('expanded', state.expanded);
    });

    ov.querySelector('#iaLbbAskBtn').addEventListener('click', () => {
      const task = ov.querySelector('#iaLbbTaskInput').value.trim();
      const curUrl = state.mode === 'stream' ? state.streamUrl : state.url;
      const inp = document.getElementById('chatInput');
      if (inp) {
        inp.value = (task ? task + ' — ' : 'Analyze this page: ') + curUrl;
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        close();
        inp.focus();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.open) close();
    });

    return ov;
  }

  function setMode(m) {
    state.mode = (m === 'stream' || m === 'librechat') ? m : 'web';
    const ov = ensureModal();
    ov.querySelectorAll('[data-lbb-mode]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-lbb-mode') === state.mode);
    });
    const badge = ov.querySelector('#iaLbbStatus');
    if (badge) {
      badge.innerHTML = state.mode === 'stream'
        ? '<span class="ia-lbb-pulse"></span> AGENT STREAM'
        : (state.mode === 'librechat'
          ? '<span class="ia-lbb-pulse"></span> LIBRECHAT v0.8.9'
          : '<span class="ia-lbb-pulse"></span> LIVE VIEW');
    }
    const hint = ov.querySelector('#iaLbbHint');
    if (hint) {
      hint.innerHTML = state.mode === 'librechat'
        ? 'Bundled in <code>assistant/librechat/</code> (v0.8.9 + <code>librechat.itachi.yaml</code>). Start locally on port 3080 (<code>docker compose up -d</code>) to load full LibreChat Agents, MCP &amp; Artifacts live here.'
        : 'Note: Kuch sites (Google, GitHub) iframe block karti hain. Un par live AI screen dekhne ke liye <b>Agent Stream</b> tab me bundled <code>browser-agent/web-ui/</code> (noVNC port 6080 / Gradio 7788) &amp; <code>browser-agent/playwright-mcp/</code> connect karein.';
    }
    const target = state.mode === 'stream' ? state.streamUrl : (state.mode === 'librechat' ? state.librechatUrl : state.url);
    ov.querySelector('#iaLbbUrlInput').value = target;
    loadFrame(target, false);
  }

  function loadFrame(url, pushHist) {
    const clean = safeUrl(url);
    if (!clean) { toast('Valid http/https URL daalo'); return; }
    const ov = ensureModal();
    if (state.mode === 'stream') {
      state.streamUrl = clean;
      try { localStorage.setItem(LS_STREAM, clean); } catch (_) {}
    } else if (state.mode === 'librechat') {
      state.librechatUrl = clean;
    } else {
      state.url = clean;
      if (pushHist) {
        state.history = state.history.slice(0, state.histIdx + 1);
        state.history.push(clean);
        state.histIdx = state.history.length - 1;
      }
    }
    ov.querySelector('#iaLbbUrlInput').value = clean;
    const ext = ov.querySelector('#iaLbbExtLink');
    if (ext) ext.href = clean;
    const frame = ov.querySelector('#iaLbbFrame');
    if (frame) frame.src = clean;
  }

  function navigate(raw) {
    loadFrame(raw, true);
  }

  function open(url, mode) {
    const ov = ensureModal();
    state.open = true;
    ov.style.display = 'flex';
    if (mode === 'stream') {
      if (url) state.streamUrl = safeUrl(url) || state.streamUrl;
      setMode('stream');
    } else {
      if (url) state.url = safeUrl(url) || state.url;
      setMode('web');
    }
  }

  function close() {
    const ov = document.getElementById('iaLiveBrowserModal');
    if (ov) ov.style.display = 'none';
    state.open = false;
  }

  // Inject sleek 1-tap Live Browser Box button in top-right header
  function wireHeaderButton() {
    const R = document.querySelector('.header-right');
    if (!R || document.getElementById('pplxBrowserBtn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pp-circ';
    btn.id = 'pplxBrowserBtn';
    btn.title = 'Live Browser Box';
    btn.setAttribute('aria-label', 'Open Live Browser Box');
    btn.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18"/><circle cx="6.5" cy="6.5" r=".7" fill="currentColor"/><circle cx="9.5" cy="6.5" r=".7" fill="currentColor"/></svg>';
    btn.addEventListener('click', () => open());
    const tb = document.getElementById('pplxThemeBtn');
    if (tb && tb.parentNode === R) R.insertBefore(btn, tb);
    else R.insertBefore(btn, R.firstChild);
  }

  function init() {
    wireHeaderButton();
    setTimeout(wireHeaderButton, 400);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.ItachiBrowserBox = { open, close, navigate, setMode };
})();
