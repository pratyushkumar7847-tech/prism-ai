/* ============================================================================
 * ITACHI AI STUDIO V114 — HANDS-FREE VOICE AUTONOMY (TTS NARRATION + VOICE GATE)
 *   - 1-Tap Voice Autonomy Toggle (🎙️ Voice Auto)
 *   - Narrates mission steps, Swarm/DAG progress, and final answer via Kavya/Kabir TTS
 *   - Narrates Safety Checkpoints and listens for voice confirmation ("Approve / Haan / Reject / Stop")
 * ============================================================================ */
(function () {
  'use strict';

  const VOICE_AUTO_KEY = 'itachi_v89_voice_auto_v1';

  function isVoiceAutoEnabled() {
    try { return localStorage.getItem(VOICE_AUTO_KEY) === '1'; } catch { return false; }
  }

  function setVoiceAutoEnabled(val) {
    try { localStorage.setItem(VOICE_AUTO_KEY, val ? '1' : '0'); } catch (_) {}
    syncVoiceAutoPill();
    return !!val;
  }

  function syncVoiceAutoPill() {
    if (typeof document === 'undefined') return;
    const btn = document.getElementById('iaVoiceAutoBtn');
    if (!btn) return;
    const on = isVoiceAutoEnabled();
    btn.textContent = on ? '🔊 Voice On' : '🎙️ Voice';
    btn.style.borderColor = on ? 'var(--ia-accent, #3b82f6)' : '';
    btn.style.boxShadow = on ? '0 0 0 2px var(--ia-accent-glow, rgba(59,130,246,0.25))' : '';
  }

  function toast(msg) {
    try { if (typeof showToast === 'function') showToast(msg); } catch (_) {}
  }

  function speakShort(text) {
    if (!isVoiceAutoEnabled()) return;
    const clean = String(text || '').replace(/[*_`#<>]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!clean) return;
    if (typeof speakTextWithCharacter === 'function') {
      try { speakTextWithCharacter(clean.slice(0, 420)); return; } catch (_) {}
    }
    if (typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined') {
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean.slice(0, 320));
        u.lang = /[\u0900-\u097f]/.test(clean) ? 'hi-IN' : 'en-IN';
        speechSynthesis.speak(u);
      } catch (_) {}
    }
  }

  function parseVoiceDecision(transcript) {
    const t = String(transcript || '').toLowerCase().trim();
    if (!t) return null;
    if (/\b(abort|stop|band|ruk|cancel)\b/.test(t)) return 'abort';
    if (/\b(reject|no|nahi|nahin|mat|deny|skip|cancel)\b/.test(t)) return 'reject';
    if (/\b(approve|yes|haan|han|ok|okay|kar do|chala do|confirm|allow)\b/.test(t)) return 'approve';
    return null;
  }

  function listenForVoiceDecision(onDecision, timeoutMs = 9000) {
    if (!isVoiceAutoEnabled() || typeof window === 'undefined') return null;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    try {
      const rec = new SR();
      rec.lang = 'hi-IN';
      rec.interimResults = false;
      let done = false;
      const timer = setTimeout(() => {
        if (!done) { done = true; try { rec.stop(); } catch (_) {} }
      }, timeoutMs);

      rec.onresult = (ev) => {
        if (done) return;
        const txt = ev.results && ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : '';
        const choice = parseVoiceDecision(txt);
        if (choice) {
          done = true;
          clearTimeout(timer);
          toast(`🎙️ Voice command: ${choice.toUpperCase()}`);
          onDecision(choice);
        }
      };
      rec.onerror = () => { clearTimeout(timer); };
      rec.start();
      return rec;
    } catch { return null; }
  }

  function narrateStep(text) {
    if (!isVoiceAutoEnabled()) return;
    speakShort(text);
  }

  function narrateCheckpoint(info, resolveFn) {
    if (!isVoiceAutoEnabled()) return null;
    const msg = `Safety Checkpoint. Agent ${info && info.tool ? info.tool : 'action'} chalana chahta hai. Approve, Reject, ya Stop bolein.`;
    speakShort(msg);
    // Start listening briefly after prompt starts
    setTimeout(() => {
      if (typeof resolveFn === 'function') listenForVoiceDecision(resolveFn, 9000);
    }, 1800);
    return msg;
  }

  window.ItachiV89Voice = {
    version: 'V114',
    isVoiceAutoEnabled,
    setVoiceAutoEnabled,
    speakShort,
    narrateStep,
    narrateCheckpoint,
    parseVoiceDecision,
    listenForVoiceDecision
  };

  if (typeof document !== 'undefined') {
    const boot = () => {
      syncVoiceAutoPill();
      const btn = document.getElementById('iaVoiceAutoBtn');
      if (btn && !btn.dataset.v89Wired) {
        btn.dataset.v89Wired = '1';
        btn.addEventListener('click', () => {
          const next = setVoiceAutoEnabled(!isVoiceAutoEnabled());
          toast(next ? '🔊 Voice-First Autonomy ON (steps & results bolkar batayega)' : '🎙️ Voice-First Autonomy OFF');
          if (next) speakShort('Voice autonomy active hai. Ab main har mission ka step aur result bolkar bataunga.');
        });
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})();
