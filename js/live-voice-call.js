/* ============================================================================
 * ITACHI AI STUDIO V114 — LIVE VOICE CALL MODE (GUARANTEED SPEECH + REAL CALL UI)
 *   - Unlocks Android/iOS speechSynthesis on tap + greets aloud immediately
 *   - Suppresses duplicate autoSpeak during handleSend() so audio never collides
 *   - Chunked native speechSynthesis (150-char sentences) + Kavya/Kabir voice picker
 *   - Live call timer, 7-bar audio wave visualizer, barge-in interrupt, mute & HI/EN
 * ============================================================================ */
(function () {
  'use strict';

  let _callActive = false;
  let _muted = false;
  let _speakerOn = true;
  let _lang = 'hi-IN';
  let _voiceGender = 'female'; // female = Kavya, male = Kabir
  let _phase = 'idle'; // idle | listening | thinking | speaking
  let _rec = null;
  let _silenceTimer = null;
  let _pendingSpeech = '';
  let _callTimerId = null;
  let _callStartTs = 0;
  let _speakSession = 0;

  function getEl(id) { return typeof document !== 'undefined' ? document.getElementById(id) : null; }

  function fmtDuration(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function startCallTimer() {
    if (_callTimerId) clearInterval(_callTimerId);
    _callStartTs = Date.now();
    const tEl = getEl('iaLiveCallTimer');
    if (tEl) tEl.textContent = '00:00';
    _callTimerId = setInterval(() => {
      if (!_callActive) return;
      const sec = Math.floor((Date.now() - _callStartTs) / 1000);
      const el = getEl('iaLiveCallTimer');
      if (el) el.textContent = fmtDuration(sec);
    }, 1000);
  }

  function stopCallTimer() {
    if (_callTimerId) { clearInterval(_callTimerId); _callTimerId = null; }
  }

  function setPhase(nextPhase, statusText) {
    _phase = nextPhase;
    const ov = getEl('iaLiveCallOverlay');
    const st = getEl('iaLiveCallStatus');
    const orb = getEl('iaLiveCallOrb');
    const wave = getEl('iaLiveCallWave');
    if (ov) ov.setAttribute('data-phase', nextPhase);
    if (orb) orb.setAttribute('data-phase', nextPhase);
    if (wave) wave.setAttribute('data-phase', nextPhase);
    if (st && statusText) st.textContent = statusText;
  }

  function setTranscript(who, text) {
    const uEl = getEl('iaLiveCallUserTxt');
    const aEl = getEl('iaLiveCallAiTxt');
    if (who === 'user' && uEl) uEl.textContent = text || '...';
    if (who === 'ai' && aEl) aEl.textContent = text || '...';
  }

  function unlockAudioOnGesture() {
    try {
      if (typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined') {
        speechSynthesis.cancel();
        const warm = new SpeechSynthesisUtterance(' ');
        warm.volume = 0;
        warm.rate = 1;
        speechSynthesis.speak(warm);
      }
    } catch (_) {}
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        const ctx = new AC();
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        setTimeout(() => { try { ctx.close(); } catch (_) {} }, 300);
      }
    } catch (_) {}
  }

  function cleanForSpeech(raw) {
    return String(raw || '')
      .replace(/```[\s\S]*?```/g, ' code block ')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/[*_`#<>~|\[\]]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function splitSpeechChunks(text, maxLen = 155) {
    const parts = text.split(/(?<=[।.!?])\s+/);
    const chunks = [];
    let cur = '';
    for (const p of parts) {
      if (!p) continue;
      if ((cur + ' ' + p).trim().length <= maxLen) {
        cur = (cur ? cur + ' ' : '') + p;
      } else {
        if (cur) chunks.push(cur);
        if (p.length <= maxLen) cur = p;
        else {
          for (let i = 0; i < p.length; i += maxLen) chunks.push(p.slice(i, i + maxLen));
          cur = '';
        }
      }
    }
    if (cur) chunks.push(cur);
    return chunks.length ? chunks : [text.slice(0, maxLen)];
  }

  function pickCallVoice(isHindi) {
    if (typeof speechSynthesis === 'undefined' || !speechSynthesis.getVoices) return null;
    const voices = speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    const targetLang = isHindi ? 'hi' : 'en';
    const langMatches = voices.filter(v => (v.lang || '').toLowerCase().startsWith(targetLang));
    const pool = langMatches.length ? langMatches : voices.filter(v => /en-in|hi-in|en/i.test(v.lang || ''));
    const femRe = /female|kavya|swara|heera|kalpana|samantha|aria|jenny|zira|google.*hi/i;
    const maleRe = /male|kabir|madhur|prabhat|hemant|rishi|david|guy|daniel/i;
    const match = pool.find(v => _voiceGender === 'male' ? maleRe.test(v.name) : femRe.test(v.name));
    return match || pool[0] || voices[0];
  }

  function stopListeningOnly() {
    if (_silenceTimer) { clearTimeout(_silenceTimer); _silenceTimer = null; }
    if (_rec) {
      try { _rec.onresult = null; _rec.onend = null; _rec.onerror = null; _rec.stop(); } catch (_) {}
      _rec = null;
    }
  }

  function stopSpeakingOnly() {
    _speakSession++;
    try { if (typeof stopAllSpeech === 'function') stopAllSpeech(); } catch (_) {}
    try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); } catch (_) {}
  }

  async function speakGuaranteed(rawText, onDone) {
    if (!_speakerOn || !_callActive) { if (onDone) onDone(); return; }
    const clean = cleanForSpeech(rawText);
    if (!clean) { if (onDone) onDone(); return; }

    const mySid = ++_speakSession;
    try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); } catch (_) {}

    if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') {
      if (onDone) onDone();
      return;
    }

    const chunks = splitSpeechChunks(clean.slice(0, 900), 155);
    const isHindi = /[\u0900-\u097f]/.test(clean);
    const voice = pickCallVoice(isHindi);

    for (let i = 0; i < chunks.length; i++) {
      if (!_callActive || mySid !== _speakSession || !_speakerOn) return;
      await new Promise((resolve) => {
        let settled = false;
        const finish = () => { if (!settled) { settled = true; resolve(); } };
        const safetyMs = Math.max(4500, chunks[i].length * 110);
        const wd = setTimeout(finish, safetyMs);
        try {
          const u = new SpeechSynthesisUtterance(chunks[i]);
          if (voice) u.voice = voice;
          u.lang = isHindi ? 'hi-IN' : (_lang || 'en-IN');
          u.pitch = _voiceGender === 'male' ? 0.92 : 1.06;
          u.rate = 1.03;
          u.volume = 1;
          u.onend = () => { clearTimeout(wd); finish(); };
          u.onerror = () => { clearTimeout(wd); finish(); };
          speechSynthesis.speak(u);
          if (speechSynthesis.paused) speechSynthesis.resume();
        } catch (_) {
          clearTimeout(wd);
          finish();
        }
      });
    }
    if (_callActive && mySid === _speakSession && onDone) onDone();
  }

  async function sendSpokenTurn(text) {
    const clean = String(text || '').trim();
    if (!clean || !_callActive) {
      if (_callActive && !_muted) startListening();
      return;
    }
    stopListeningOnly();
    stopSpeakingOnly();
    setTranscript('user', clean);
    setPhase('thinking', 'Soch raha hoon...');

    const prevCount = (typeof getCurrentChat === 'function' && getCurrentChat()?.messages?.length) || 0;
    const inp = getEl('chatInput');
    const hadState = typeof state !== 'undefined' && state;
    const prevAutoSpeak = hadState ? !!state.autoSpeak : false;

    if (inp && typeof handleSend === 'function') {
      inp.value = clean;
      if (typeof updateActionButton === 'function') updateActionButton();
      const prevMode = hadState ? state.mode : null;
      const prevSingleId = hadState ? state.singleId : null;
      if (hadState) {
        state.autoSpeak = false; // Live Call owns speech output!
        // Respect user's explicitly selected single model first; only use slot2 fast-route in Best (auto-fallback) mode
        const userSelectedSingle = prevMode === 'single' && prevSingleId;
        if (!userSelectedSingle) {
          const slot2 = (state.slots || []).find(s => (s.id === 'slot2' || s.num === 2 || s.type === 'groq') && s.apiKey && String(s.apiKey).trim());
          if (slot2 && clean.length < 180) {
            state.mode = 'single';
            state.singleId = slot2.id;
          }
        }
      }
      try {
        await handleSend();
      } catch (e) {
        if (hadState) state.autoSpeak = prevAutoSpeak;
        const errMsg = 'Maaf kijiye, network ya API error aaya.';
        setTranscript('ai', errMsg);
        setPhase('speaking', 'Bol raha hoon...');
        await speakGuaranteed(errMsg, () => { if (_callActive && !_muted) setTimeout(startListening, 300); });
        return;
      } finally {
        if (hadState) { state.autoSpeak = prevAutoSpeak; if (prevMode) state.mode = prevMode; if (prevSingleId) state.singleId = prevSingleId; }
      }
    }

    if (!_callActive) return;
    const chat = typeof getCurrentChat === 'function' ? getCurrentChat() : null;
    const msgs = chat && Array.isArray(chat.messages) ? chat.messages : [];
    let aiMsg = null;
    for (let i = msgs.length - 1; i >= Math.max(0, prevCount); i--) {
      if (msgs[i] && msgs[i].role === 'ai') { aiMsg = msgs[i]; break; }
    }
    const replyText = aiMsg ? String(aiMsg.text || '').trim() : '';
    if (!replyText) {
      const noReply = 'Koi jawab nahi mila, kripya phir se bolein.';
      setTranscript('ai', noReply);
      setPhase('speaking', 'Bol raha hoon...');
      await speakGuaranteed(noReply, () => { if (_callActive && !_muted) setTimeout(startListening, 350); });
      return;
    }

    const preview = cleanForSpeech(replyText);
    setTranscript('ai', preview.slice(0, 240) + (preview.length > 240 ? '...' : ''));
    setPhase('speaking', `${_voiceGender === 'male' ? 'Kabir bol raha hai' : 'Kavya bol rahi hai'}... (Tap orb to interrupt)`);

    await speakGuaranteed(replyText, () => {
      if (_callActive && !_muted) setTimeout(startListening, 280);
      else if (_callActive) setPhase('idle', 'Mic Muted — tap Unmute');
    });
  }

  function startListening() {
    if (!_callActive || _muted) return;
    stopListeningOnly();
    const SR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
    if (!SR) {
      setPhase('idle', 'Mic Speech API supported nahi — neeche type karein');
      const fb = getEl('iaLiveCallFallbackWrap');
      if (fb) fb.style.display = 'flex';
      return;
    }
    try {
      const rec = new SR();
      rec.lang = _lang;
      rec.interimResults = true;
      rec.continuous = false;
      _pendingSpeech = '';
      setPhase('listening', _lang === 'hi-IN' ? 'Sun raha hoon... Boliye' : 'Listening... Speak now');

      rec.onresult = (ev) => {
        if (!_callActive) return;
        let interim = '';
        let finalTxt = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const t = ev.results[i][0] ? ev.results[i][0].transcript : '';
          if (ev.results[i].isFinal) finalTxt += t + ' ';
          else interim += t;
        }
        const combined = (finalTxt || interim).trim();
        if (combined) {
          _pendingSpeech = combined;
          setTranscript('user', combined);
        }
        if (finalTxt.trim()) {
          stopListeningOnly();
          sendSpokenTurn(finalTxt.trim());
        } else {
          if (_silenceTimer) clearTimeout(_silenceTimer);
          _silenceTimer = setTimeout(() => {
            if (_callActive && _pendingSpeech.trim()) {
              const txt = _pendingSpeech.trim();
              _pendingSpeech = '';
              stopListeningOnly();
              sendSpokenTurn(txt);
            }
          }, 1500);
        }
      };

      rec.onerror = (ev) => {
        if (!_callActive) return;
        const err = ev && ev.error ? ev.error : '';
        if (err === 'not-allowed' || err === 'service-not-allowed') {
          setPhase('idle', 'Mic permission denied — browser mein allow karein');
          return;
        }
        if (err === 'audio-capture') { setPhase('idle', 'Mic nahi mila — mic check karein'); return; }
        if (err === 'network') { setPhase('idle', 'Speech service ke liye internet chahiye'); const f2 = getEl('iaLiveCallFallbackWrap'); if (f2) f2.style.display = 'flex'; return; }
        // Stop cleanly on no-speech/aborted so Android does NOT beep repeatedly in a loop!
        if (err === 'no-speech' || err === 'aborted') {
          stopListeningOnly();
          setPhase('idle', 'Shant hai — bolne ke liye Orb par tap karein');
        }
      };

      rec.onend = () => {
        if (_callActive && !_muted && _phase === 'listening') {
          if (_pendingSpeech.trim()) {
            const txt = _pendingSpeech.trim();
            _pendingSpeech = '';
            sendSpokenTurn(txt);
          } else {
            // Do NOT auto-restart on empty silence (prevents Android mic beep-beep loop!)
            _rec = null;
            setPhase('idle', 'Bolne ke liye Orb par tap karein');
          }
        }
      };

      _rec = rec;
      rec.start();
    } catch (e) {
      setPhase('idle', 'Tap orb to start listening');
    }
  }

  const VI = {
    globe: '<svg class="ia-vi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>',
    mic: '<svg class="ia-vi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/></svg>',
    micoff: '<svg class="ia-vi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M4 4l16 16"/></svg>',
    spk: '<svg class="ia-vi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h4l5 4V6L8 10zM16.5 9a4 4 0 010 6M19 6.5a7.5 7.5 0 010 11"/></svg>',
    spkoff: '<svg class="ia-vi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h4l5 4V6L8 10zM17 9.5l4 5M21 9.5l-4 5"/></svg>',
    x: '<svg class="ia-vi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };

  function ensureOverlay() {
    if (typeof document === 'undefined' || getEl('iaLiveCallOverlay')) return;
    const ov = document.createElement('div');
    ov.id = 'iaLiveCallOverlay';
    ov.className = 'ia-live-call-overlay';
    ov.style.display = 'none';
    ov.innerHTML = `
      <div class="ia-px-sheet">
        <div class="ia-px-handle"></div>
        <div class="ia-px-head">
          <span class="ia-px-pill"><span class="ia-lc-dot"></span><span>Itachi Voice</span><span id="iaLiveCallTimer" style="opacity:0.65;font-variant-numeric:tabular-nums;">00:00</span></span>
          <button type="button" class="ia-px-mini-btn" id="iaLiveCallVoiceBtn"><svg class="it-vec-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/></svg> Kavya</button>
        </div>
        <div class="ia-px-captions">
          <div class="ia-px-ai-txt" id="iaLiveCallAiTxt">Namaste! Boliye, kya madad karoon?</div>
          <div class="ia-px-user-txt" id="iaLiveCallUserTxt"></div>
        </div>
        <div class="ia-px-hint" id="iaLiveCallStatus">Say something...</div>
        <div class="ia-lc-fallback" id="iaLiveCallFallbackWrap" style="display:none;">
          <input type="text" class="field-input" id="iaLiveCallFallbackInp" placeholder="Type here if mic unavailable..." style="flex:1;" />
          <button type="button" class="save-btn" id="iaLiveCallFallbackSend" style="margin-top:0;width:auto;padding:0 14px;">Send</button>
        </div>
        <div class="ia-px-bar">
          <button type="button" class="ia-px-orb" id="iaLiveCallOrb" aria-label="Voice Orb">
            <span class="ia-px-orb-glow"></span>
          </button>
          <div class="ia-px-center-pill">
            <button type="button" class="ia-px-ic-btn" id="iaLiveCallLangBtn" title="Language">${VI.globe}</button>
            <button type="button" class="ia-px-ic-btn" id="iaLiveCallMuteBtn" title="Mute / Unmute">${VI.mic}</button>
            <button type="button" class="ia-px-ic-btn" id="iaLiveCallSpkBtn" title="Speaker On/Off">${VI.spk}</button>
          </div>
          <button type="button" class="ia-px-close-btn" id="iaLiveCallEndBtn" aria-label="End Call">${VI.x}</button>
        </div>
      </div>
    `;
    document.body.appendChild(ov);

    ov.addEventListener('click', (e) => { if (e.target === ov) closeLiveCall(); });
    getEl('iaLiveCallEndBtn')?.addEventListener('click', closeLiveCall);
    getEl('iaLiveCallMuteBtn')?.addEventListener('click', () => {
      _muted = !_muted;
      const mb = getEl('iaLiveCallMuteBtn');
      if (mb) mb.innerHTML = _muted ? VI.micoff : VI.mic;
      if (_muted) {
        stopListeningOnly();
        setPhase('idle', 'Mic Muted');
      } else {
        startListening();
      }
    });
    getEl('iaLiveCallSpkBtn')?.addEventListener('click', () => {
      _speakerOn = !_speakerOn;
      const sb = getEl('iaLiveCallSpkBtn');
      if (sb) sb.innerHTML = _speakerOn ? VI.spk : VI.spkoff;
      if (!_speakerOn) stopSpeakingOnly();
    });
    getEl('iaLiveCallVoiceBtn')?.addEventListener('click', () => {
      _voiceGender = _voiceGender === 'female' ? 'male' : 'female';
      const vb = getEl('iaLiveCallVoiceBtn');
      if (vb) vb.innerHTML = '<svg class="it-vec-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/></svg> ' + (_voiceGender === 'male' ? 'Kabir' : 'Kavya');
      if (typeof state !== 'undefined' && state) { state.voiceGender = _voiceGender; if (typeof saveState === 'function') saveState(); }
    });
    getEl('iaLiveCallLangBtn')?.addEventListener('click', () => {
      _lang = _lang === 'hi-IN' ? 'en-IN' : 'hi-IN';
      const lb = getEl('iaLiveCallLangBtn');
      if (lb) lb.textContent = _lang === 'hi-IN' ? 'HI' : 'EN';
      if (_phase === 'listening' && !_muted) startListening();
    });
    getEl('iaLiveCallOrb')?.addEventListener('click', () => {
      if (_phase === 'speaking') {
        stopSpeakingOnly();
        if (!_muted) startListening();
      } else if (_phase === 'idle' && !_muted) {
        startListening();
      }
    });
    getEl('iaLiveCallFallbackSend')?.addEventListener('click', () => {
      const fi = getEl('iaLiveCallFallbackInp');
      const v = fi ? fi.value.trim() : '';
      if (v && fi) { fi.value = ''; sendSpokenTurn(v); }
    });
  }

  function openLiveCall() {
    ensureOverlay();
    unlockAudioOnGesture();
    if (typeof state !== 'undefined' && state && state.voiceGender) {
      _voiceGender = state.voiceGender;
    }
    const vb = getEl('iaLiveCallVoiceBtn');
    if (vb) vb.innerHTML = '<svg class="it-vec-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/></svg> ' + (_voiceGender === 'male' ? 'Kabir' : 'Kavya');
    const ov = getEl('iaLiveCallOverlay');
    if (!ov) return;
    _callActive = true;
    _muted = false;
    _speakerOn = true;
    const mb = getEl('iaLiveCallMuteBtn');
    if (mb) mb.innerHTML = VI.mic;
    ov.classList.add('open');
    ov.style.display = 'flex';
    startCallTimer();
    setTranscript('user', 'Boliye, main sun raha hoon...');
    setTranscript('ai', 'Namaste! Boliye, kya madad karoon?');
    setPhase('listening', 'Say something…');
    // start mic inside the user's tap: ask permission first, then listen (no greeting race with TTS)
    const go = () => { if (_callActive && !_muted) startListening(); };
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({ audio: true }).then((st) => { st.getTracks().forEach((t) => t.stop()); setTimeout(go, 150); }).catch(() => { setPhase('idle', 'Mic permission denied — browser/app settings mein allow karein'); const fb = getEl('iaLiveCallFallbackWrap'); if (fb) fb.style.display = 'flex'; });
      } else go();
    } catch (_) { go(); }
  }

  function closeLiveCall() {
    _callActive = false;
    stopCallTimer();
    stopListeningOnly();
    stopSpeakingOnly();
    setPhase('idle', 'Call Ended');
    const ov = getEl('iaLiveCallOverlay');
    if (ov) { ov.classList.remove('open'); ov.style.display = 'none'; }
  }

  window.ItachiLiveCall = {
    version: 'V114',
    open: openLiveCall,
    close: closeLiveCall,
    isActive: () => _callActive,
    getPhase: () => _phase,
    speakGuaranteed
  };

  if (typeof document !== 'undefined') {
    const boot = () => {
      getEl('liveCallBtn')?.addEventListener('click', openLiveCall);
      getEl('gAgentOsLiveCallCard')?.addEventListener('click', openLiveCall);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})();
