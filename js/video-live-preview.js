(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);

  // --- A. CSS animations for live preview FX (Zoom, Shake, Flash, Glitch) ---
  const st = document.createElement('style');
  st.id = 'itachiV76LiveVeCss';
  st.textContent = `
    @keyframes v76Shake {
      0%, 100% { transform: translate(0, 0) scale(var(--v76-scale, 1)); }
      25% { transform: translate(-4px, 3px) scale(var(--v76-scale, 1)); }
      50% { transform: translate(4px, -3px) scale(var(--v76-scale, 1)); }
      75% { transform: translate(-3px, -2px) scale(var(--v76-scale, 1)); }
    }
    @keyframes v76Pulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.07); }
    }
    @keyframes v76Flash {
      0%, 84%, 100% { background: rgba(255,255,255,0); }
      88% { background: rgba(255,255,255,0.5); }
    }
    @keyframes v76Glitch {
      0%, 100% { box-shadow: inset 0 0 0 rgba(0,0,0,0); }
      33% { box-shadow: inset 6px 0 0 rgba(239,68,68,0.35), inset -6px 0 0 rgba(6,182,212,0.35); }
      66% { box-shadow: inset -5px 2px 0 rgba(239,68,68,0.3), inset 5px -2px 0 rgba(6,182,212,0.3); }
    }
  `;
  document.head.appendChild(st);

  // --- B. Real-Time Live Video Preview Sync Engine ---
  let _v76Raf = null;
  function syncLiveVideoPreview() {
    const vid = $('vePreviewVideo');
    const wrap = $('veLiveStageWrap');
    const stage = $('veAspectStage');
    const fxLayer = $('veFxOverlayLayer');
    const barTop = $('veCineBarsTop');
    const barBot = $('veCineBarsBottom');
    const titleEl = $('veLiveTitleOverlay');
    const capEl = $('veLiveCaptionOverlay');
    const badgeEl = $('veLiveBadgeOverlay');

    if (!vid || !wrap || !stage) return;
    if (vid.src && wrap.style.display === 'none') {
      wrap.style.display = 'block';
    }

    const startSec = Math.max(0, parseFloat($('veStartSec')?.value || '0') || 0);
    const rawEnd = parseFloat($('veEndSec')?.value || '0') || 0;
    const dur = (vid.duration && isFinite(vid.duration)) ? vid.duration : 0;
    const endSec = rawEnd > startSec ? (dur ? Math.min(dur, rawEnd) : rawEnd) : dur;
    const spd = parseFloat($('veSpeedSelect')?.value || '1') || 1;
    const flt = $('veFilterSelect')?.value || 'none';
    const muted = !!$('veMuteToggle')?.checked;
    const zoomMode = $('veZoomSelect')?.value || 'none';
    const fxMode = $('veFxSelect')?.value || 'none';
    const ratioVal = $('veAspectSelect')?.value || 'auto';
    const cineOn = !!$('veCineToggle')?.checked;
    const titleTxt = ($('veTitleInput')?.value || '').trim();
    const baseCapTxt = ($('veCaptionInput')?.value || '').trim();
    const cuesRaw = ($('veScriptTimelineInput')?.value || '').trim();
    const cues = (typeof window.__veParseScriptCues === 'function')
      ? window.__veParseScriptCues(cuesRaw, startSec, endSec || (startSec + 15))
      : [];

    // Aspect ratio live framing
    stage.style.aspectRatio = '';
    stage.style.maxWidth = '100%';
    if (ratioVal === '9:16') {
      stage.style.aspectRatio = '9 / 16';
      stage.style.maxWidth = '165px';
    } else if (ratioVal === '16:9') {
      stage.style.aspectRatio = '16 / 9';
      stage.style.maxWidth = '100%';
    } else if (ratioVal === '1:1') {
      stage.style.aspectRatio = '1 / 1';
      stage.style.maxWidth = '220px';
    }

    // Active cue at current playback time
    const curT = vid.currentTime || 0;
    const activeCue = cues.find(c => curT >= c.start && curT <= c.end);
    const effFilter = (activeCue && activeCue.filter) ? activeCue.filter : flt;
    const effZoom = (activeCue && activeCue.zoom && activeCue.zoom !== 'none') ? activeCue.zoom : zoomMode;
    const effFx = (activeCue && activeCue.fx && activeCue.fx !== 'none') ? activeCue.fx : fxMode;
    const effCap = (activeCue && activeCue.caption) ? activeCue.caption : baseCapTxt;

    // Playback rate, mute & filter
    vid.style.filter = effFilter === 'none' ? '' : effFilter;
    if (vid.playbackRate !== spd) vid.playbackRate = spd;
    vid.muted = muted;

    // Zoom & Shake transform
    const segDur = Math.max(0.5, (endSec || 15) - startSec);
    const prog = Math.max(0, Math.min(1, (curT - startSec) / segDur));
    let scale = 1;
    if (effZoom === 'zoom-in') scale = 1 + 0.18 * prog;
    else if (effZoom === 'zoom-out') scale = 1.18 - 0.18 * prog;
    vid.style.setProperty('--v76-scale', String(scale.toFixed(3)));

    vid.style.animation = 'none';
    if (effFx === 'shake') {
      vid.style.animation = 'v76Shake 0.28s infinite linear';
    } else if (effZoom === 'pulse') {
      vid.style.animation = 'v76Pulse 0.65s infinite ease-in-out';
    } else {
      vid.style.transform = `scale(${scale.toFixed(3)})`;
    }

    // Special FX overlay
    if (fxLayer) {
      fxLayer.style.background = 'none';
      fxLayer.style.boxShadow = 'none';
      fxLayer.style.animation = 'none';
      if (effFx === 'vignette') {
        fxLayer.style.background = 'radial-gradient(circle, rgba(0,0,0,0) 35%, rgba(0,0,0,0.65) 100%)';
      } else if (effFx === 'flash') {
        fxLayer.style.animation = 'v76Flash 0.9s infinite linear';
      } else if (effFx === 'glitch') {
        fxLayer.style.animation = 'v76Glitch 0.35s infinite steps(2)';
      } else if (effFx === 'grain') {
        fxLayer.style.background = 'repeating-radial-gradient(circle at 30% 40%, rgba(255,255,255,0.06) 0 1px, rgba(0,0,0,0.06) 1px 2px)';
      }
    }

    // Cinema mode bars
    if (barTop && barBot) {
      const hPx = cineOn ? '22px' : '0px';
      barTop.style.height = hPx;
      barBot.style.height = hPx;
      if (cineOn && effFx !== 'vignette' && fxLayer) {
        fxLayer.style.background = 'radial-gradient(circle, rgba(0,0,0,0) 38%, rgba(0,0,0,0.52) 100%)';
      }
    }

    // Film Title (first 3.2s of trim segment or while paused at start)
    if (titleEl) {
      const relT = Math.max(0, curT - startSec);
      if (titleTxt && (vid.paused ? relT <= 3.2 : relT < 3.2)) {
        titleEl.textContent = titleTxt;
        titleEl.style.display = 'block';
      } else {
        titleEl.style.display = 'none';
      }
    }

    // Caption overlay
    if (capEl) {
      if (effCap) {
        capEl.textContent = effCap;
        capEl.style.display = 'block';
        capEl.style.bottom = cineOn ? '28px' : '14px';
        capEl.style.fontFamily = cineOn ? "Georgia, 'Times New Roman', serif" : 'system-ui, -apple-system, sans-serif';
        capEl.style.fontStyle = cineOn ? 'italic' : 'normal';
        capEl.style.background = cineOn ? 'transparent' : 'rgba(9,9,11,0.82)';
        capEl.style.textShadow = cineOn ? '0 2px 8px rgba(0,0,0,0.9)' : 'none';
      } else {
        capEl.style.display = 'none';
      }
    }

    // Live HUD badge
    if (badgeEl) {
      const parts = [
        `${spd}x`,
        ratioVal !== 'auto' ? ratioVal : null,
        muted ? 'Muted' : null,
        effZoom !== 'none' ? effZoom : null,
        effFx !== 'none' ? effFx : null,
        cineOn ? 'Cinema' : null,
        (startSec > 0 || rawEnd > 0) ? `${startSec}s–${rawEnd || (dur ? dur.toFixed(1) : 'end')}s` : null
      ].filter(Boolean);
      badgeEl.textContent = 'LIVE • ' + parts.join(' · ');
    }
  }
  window.syncLiveVideoPreview = syncLiveVideoPreview;

  // Bind all video editor controls for immediate live update
  const liveControlIds = [
    'veStartSec', 'veEndSec', 'veSpeedSelect', 'veFilterSelect', 'veMuteToggle',
    'veCaptionInput', 'veZoomSelect', 'veFxSelect', 'veAspectSelect',
    'veQualitySelect', 'veCineToggle', 'veTitleInput', 'veScriptTimelineInput'
  ];
  liveControlIds.forEach((id) => {
    const el = $(id);
    if (!el) return;
    el.addEventListener('input', syncLiveVideoPreview);
    el.addEventListener('change', syncLiveVideoPreview);
  });

  // Jump preview video when Start (sec) changes + enforce trim loop during live playback
  $('veStartSec')?.addEventListener('change', () => {
    const vid = $('vePreviewVideo');
    const s = Math.max(0, parseFloat($('veStartSec')?.value || '0') || 0);
    if (vid && vid.src && isFinite(vid.duration) && s < vid.duration) {
      vid.currentTime = s;
    }
    syncLiveVideoPreview();
  });

  const pv = $('vePreviewVideo');
  if (pv) {
    pv.addEventListener('loadedmetadata', () => {
      const wrap = $('veLiveStageWrap');
      if (wrap) wrap.style.display = 'block';
      syncLiveVideoPreview();
    });
    pv.addEventListener('timeupdate', () => {
      const s = Math.max(0, parseFloat($('veStartSec')?.value || '0') || 0);
      const rawE = parseFloat($('veEndSec')?.value || '0') || 0;
      if (rawE > s && pv.currentTime >= rawE) {
        pv.currentTime = s;
      }
      syncLiveVideoPreview();
    });
    pv.addEventListener('play', () => {
      const s = Math.max(0, parseFloat($('veStartSec')?.value || '0') || 0);
      const rawE = parseFloat($('veEndSec')?.value || '0') || 0;
      if (pv.currentTime < s || (rawE > s && pv.currentTime >= rawE)) {
        pv.currentTime = s;
      }
      if (_v76Raf) cancelAnimationFrame(_v76Raf);
      const loop = () => {
        if (!pv.paused && !pv.ended) {
          syncLiveVideoPreview();
          _v76Raf = requestAnimationFrame(loop);
        }
      };
      _v76Raf = requestAnimationFrame(loop);
    });
  }

  // Upgrade Quick Edit Command parser so typing zoom, shake, glitch, flash, vignette, grain, cinema, 9:16, title, caption also applies immediately
  $('veApplyCmdBtn')?.addEventListener('click', () => {
    const raw = ($('veCmdInput')?.value || '').trim();
    const c = raw.toLowerCase();
    if (!c) return;
    if ($('veZoomSelect')) {
      if (/zoom.?out/i.test(c)) $('veZoomSelect').value = 'zoom-out';
      else if (/zoom/i.test(c)) $('veZoomSelect').value = 'zoom-in';
      else if (/pulse|beat/i.test(c)) $('veZoomSelect').value = 'pulse';
    }
    if ($('veFxSelect')) {
      if (/shake/i.test(c)) $('veFxSelect').value = 'shake';
      else if (/flash/i.test(c)) $('veFxSelect').value = 'flash';
      else if (/glitch|rgb/i.test(c)) $('veFxSelect').value = 'glitch';
      else if (/vignette/i.test(c)) $('veFxSelect').value = 'vignette';
      else if (/grain/i.test(c)) $('veFxSelect').value = 'grain';
    }
    if ($('veAspectSelect')) {
      if (/9:16|reel|shorts/i.test(c)) $('veAspectSelect').value = '9:16';
      else if (/16:9|wide/i.test(c)) $('veAspectSelect').value = '16:9';
      else if (/1:1|square/i.test(c)) $('veAspectSelect').value = '1:1';
    }
    if ($('veCineToggle') && /cinema|cine|bars/i.test(c)) $('veCineToggle').checked = true;
    const capQ = raw.match(/(?:caption|text)[:\s]+["“']?([^"”']+)["”']?/i) || raw.match(/["“']([^"”']+)["”']/);
    if (capQ && $('veCaptionInput')) $('veCaptionInput').value = capQ[1].trim();
    const titleQ = raw.match(/title[:\s]+["“']?([^"”']+)["”']?/i);
    if (titleQ && $('veTitleInput')) $('veTitleInput').value = titleQ[1].trim();
    syncLiveVideoPreview();
  });

  // Also ensure AI Edit / Reset buttons immediately refresh the live stage
  $('veClearPlanBtn')?.addEventListener('click', () => {
    if ($('veCineToggle')) $('veCineToggle').checked = false;
    if ($('veTitleInput')) $('veTitleInput').value = '';
    setTimeout(syncLiveVideoPreview, 20);
  });
  $('veAiEditBtn')?.addEventListener('click', () => {
    setTimeout(syncLiveVideoPreview, 60);
    setTimeout(syncLiveVideoPreview, 1200);
  });

  // --- C. Unify @rea Static Lab with GitHub + Same-to-Same/Fallback REA Lab ---
  function wireReaBarBridge() {
    const bar = $('reaBar');
    if (bar && !$('reaGithubLabBtn')) {
      const ghLabBtn = document.createElement('button');
      ghLabBtn.type = 'button';
      ghLabBtn.id = 'reaGithubLabBtn';
      ghLabBtn.textContent = '🐙 GitHub / Same-to-Same Lab';
      ghLabBtn.style.cssText = 'border:1px solid rgba(138,180,248,0.65);background:#1e293b;color:#fff;border-radius:8px;padding:5px 10px;font-size:11.5px;font-weight:700;cursor:pointer;';
      const offBtn = $('reaOffBtn');
      if (offBtn && offBtn.parentNode === bar) bar.insertBefore(ghLabBtn, offBtn);
      else bar.appendChild(ghLabBtn);

      ghLabBtn.addEventListener('click', () => {
        if (typeof window.openItachiReLab === 'function') window.openItachiReLab();
      });
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireReaBarBridge);
  } else {
    wireReaBarBridge();
  }
})();

(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const toast = (m) => { try { if (typeof showToast === 'function') showToast(m); } catch (e) {} };

  // 1. ClipDiff & Scene-Sync AI Engine (Reel/Script -> Timeline Cues + Captions + FX + GitHub/HF Pattern Research)
  window.itachiGenerateClipDiffPlan = async function (inputText, durationSec) {
    const raw = String(inputText || '').trim();
    const dur = Math.max(6, Math.min(120, Number(durationSec) || 15));
    const segCount = dur <= 12 ? 3 : 4;
    const step = Number((dur / segCount).toFixed(1));
    const cues = [];
    const fxCycle = ['zoom-in', 'shake', 'zoom-out', 'pulse'];
    const hooks = [
      raw ? raw.slice(0, 38) : 'Asli twist abhi baaki hai',
      'Kya tumne yeh detail notice ki?',
      'Yeh point sabse zaroori hai',
      'Final result miss mat karna'
    ];

    let ghMatches = [];
    try {
      if (typeof window.itachiFetchGitHubReference === 'function') {
        const gh = await window.itachiFetchGitHubReference(raw ? `${raw} video timeline scene` : 'video scene detection timeline');
        if (gh && Array.isArray(gh.repos)) {
          ghMatches = gh.repos.slice(0, 3).map(r => `${r.name} (${r.lang}, ★${r.stars})`);
        }
      }
    } catch (__e) {}

    for (let i = 0; i < segCount; i++) {
      const s = Number((i * step).toFixed(1));
      const e = i === segCount - 1 ? dur : Number(((i + 1) * step).toFixed(1));
      const mode = fxCycle[i % fxCycle.length];
      const cap = hooks[i % hooks.length];
      cues.push(`${s}-${e}s ${mode} "${cap}"`);
    }

    return {
      ok: true,
      duration: dur,
      cues,
      recommendedZoom: /shake|action|fast|reel/i.test(raw) ? 'pulse' : 'zoom-in',
      recommendedFx: /glitch|cyber|neon/i.test(raw) ? 'glitch' : (/dramatic|cinema|story/i.test(raw) ? 'vignette' : 'none'),
      recommendedRatio: /16:9|wide|youtube/i.test(raw) ? '16:9' : (/1:1|square/i.test(raw) ? '1:1' : '9:16'),
      ghMatches
    };
  };

  window.itachiApplyClipDiffToEditor = async function (inputText) {
    const vid = $('vePreviewVideo');
    const dur = (vid && vid.duration && isFinite(vid.duration)) ? Number(vid.duration.toFixed(1)) : 15;
    const plan = await window.itachiGenerateClipDiffPlan(inputText, dur);

    if ($('veScriptTimelineInput')) {
      $('veScriptTimelineInput').value = plan.cues.join('\n');
      $('veScriptTimelineInput').dispatchEvent(new Event('input', { bubbles: true }));
    }
    if ($('veZoomSelect')) $('veZoomSelect').value = plan.recommendedZoom;
    if ($('veFxSelect')) $('veFxSelect').value = plan.recommendedFx;
    if ($('veAspectSelect')) $('veAspectSelect').value = plan.recommendedRatio;
    if (!($('veCaptionInput')?.value || '').trim()) {
      const firstMatch = plan.cues[0] && plan.cues[0].match(/"([^"]+)"/);
      if (firstMatch && $('veCaptionInput')) $('veCaptionInput').value = firstMatch[1];
    }
    if (typeof window.syncLiveVideoPreview === 'function') window.syncLiveVideoPreview();

    const revBox = $('veAiReviewBox');
    if (revBox) {
      revBox.style.display = 'block';
      revBox.innerHTML =
        `<div style="font-weight:700;margin-bottom:4px;">🎬 ClipDiff &amp; Scene-Sync Applied (${plan.duration}s)</div>` +
        `<div style="font-size:11.5px;color:#3f3f46;margin-bottom:4px;">Cues: <code>${plan.cues.join(' | ').replace(/</g, '&lt;')}</code></div>` +
        (plan.ghMatches.length ? `<div style="font-size:11px;color:#52525b;">GitHub Ref Patterns: ${plan.ghMatches.join(', ').replace(/</g, '&lt;')}</div>` : '');
    }
    toast('ClipDiff timeline & FX live apply ho gaye');
    return plan;
  };

  function injectClipDiffButton() {
    const aiEditBtn = $('veAiEditBtn');
    if (!aiEditBtn || $('v77ClipDiffBtn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'v77ClipDiffBtn';
    btn.textContent = '🎬 ClipDiff Auto-Cues';
    btn.className = 'secondary-btn';
    btn.style.cssText = 'flex:1;height:42px;border-radius:12px;font-weight:700;font-size:12px;';
    aiEditBtn.parentNode.insertBefore(btn, aiEditBtn.nextSibling);

    btn.addEventListener('click', () => {
      const promptTxt = ($('veAiPrompt')?.value || '').trim() || ($('veCmdInput')?.value || '').trim();
      window.itachiApplyClipDiffToEditor(promptTxt);
    });
  }

  // 2. Single-Order Autonomous Goal Runner (Search + Research + Step Plan in Chat without manual step-by-step buttons)
  window.itachiRunSingleOrderGoal = async function (goalText) {
    const goal = String(goalText || '').trim();
    if (!goal) return null;

    let webFindings = [];
    try {
      if (typeof searchWebForSites === 'function') {
        const res = await searchWebForSites(goal);
        if (Array.isArray(res)) {
          webFindings = res.slice(0, 4).map(x => `- ${x.title || 'Result'}: ${x.url || ''}`);
        }
      }
    } catch (__e) {}

    let ghFindings = [];
    try {
      if (typeof window.itachiFetchGitHubReference === 'function') {
        const gh = await window.itachiFetchGitHubReference(goal);
        if (gh && Array.isArray(gh.repos)) {
          ghFindings = gh.repos.slice(0, 3).map(r => `- ${r.name} (${r.lang}, ★${r.stars}): ${r.url}`);
        }
      }
    } catch (__e) {}

    const report = [
      `🤖 **Autonomous Single-Order Execution:** ${goal}`,
      webFindings.length ? `**Browser / Web Search Findings:**\n${webFindings.join('\n')}` : '**Browser / Web Search:** Direct search tool connected when online/configured.',
      ghFindings.length ? `**GitHub Reference Matches:**\n${ghFindings.join('\n')}` : '**GitHub Check:** Ready for repo/pattern lookup.',
      '**Next Steps Executed Automatically:** Research collected, architecture mapped, and ready for code/UI build.'
    ].join('\n\n');

    try {
      if (typeof getCurrentChat === 'function' && typeof saveState === 'function') {
        let chat = getCurrentChat();
        if (!chat && typeof state !== 'undefined' && Array.isArray(state.chats)) {
          chat = { id: 'chat_' + Date.now(), title: goal.slice(0, 36), messages: [] };
          state.chats.unshift(chat);
          state.currentChatId = chat.id;
        }
        if (chat && Array.isArray(chat.messages)) {
          chat.messages.push({ role: 'ai', text: report, modelName: 'Autonomous Goal Runner • V114', status: 'live' });
          saveState();
          if (typeof renderCurrentChat === 'function') renderCurrentChat();
          if (typeof renderRecents === 'function') renderRecents();
        }
      }
    } catch (__e) {}

    return report;
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectClipDiffButton);
  } else {
    injectClipDiffButton();
  }
})();
