(function(){
  const VAULT_KEY = 'itachi_ve_api_vault_v67';
  const DEFAULT_MODELS = {
    gemini: 'gemini-2.5-flash',
    openrouter: 'openai/gpt-4o-mini',
    groq: 'llama-3.3-70b-versatile',
    openai: 'gpt-4o-mini'
  };

  let _unlockedSecret = null; // { provider, model, apiKey }

  const $id = (id) => document.getElementById(id);
  const provEl = $id('veApiProvider');
  const modelEl = $id('veApiModel');
  const keyEl = $id('veApiKeyInput');
  const passSetEl = $id('veVaultPassSet');
  const passUnlockEl = $id('veVaultPassUnlock');
  const unlockedPanel = $id('veVaultUnlockedPanel');
  const lockedPanel = $id('veVaultLockedPanel');
  const badgeEl = $id('veVaultStatusBadge');
  const reviewBox = $id('veAiReviewBox');

  function notify(msg) {
    if (typeof window.showToast === 'function') window.showToast(msg);
    else {
      const st = $id('veStatusText');
      if (st) st.textContent = msg;
    }
  }

  // Fallback XOR+Base64 obfuscation if WebCrypto unavailable (e.g. file://)
  function xorB64(str, pass) {
    const out = [];
    for (let i = 0; i < str.length; i++) {
      out.push(String.fromCharCode(str.charCodeAt(i) ^ pass.charCodeAt(i % pass.length)));
    }
    return btoa(unescape(encodeURIComponent(out.join(''))));
  }
  function unXorB64(b64, pass) {
    const raw = decodeURIComponent(escape(atob(b64)));
    const out = [];
    for (let i = 0; i < raw.length; i++) {
      out.push(String.fromCharCode(raw.charCodeAt(i) ^ pass.charCodeAt(i % pass.length)));
    }
    return out.join('');
  }

  async function encryptObj(obj, password) {
    const plain = JSON.stringify(obj);
    if (window.crypto && window.crypto.subtle) {
      const enc = new TextEncoder();
      const salt = crypto.getRandomValues(new Uint8Array(12));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const k0 = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
      const k = await crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
        k0, { name: 'AES-GCM', length: 256 }, false, ['encrypt']
      );
      const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, enc.encode(plain)));
      const toB64 = (u8) => btoa(String.fromCharCode(...u8));
      return { mode: 'aes-gcm', salt: toB64(salt), iv: toB64(iv), ct: toB64(ct) };
    }
    return { mode: 'xor', data: xorB64(plain, password) };
  }

  async function decryptObj(payload, password) {
    if (payload.mode === 'aes-gcm' && window.crypto && window.crypto.subtle) {
      const enc = new TextEncoder();
      const fromB64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
      const k0 = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
      const k = await crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: fromB64(payload.salt), iterations: 100000, hash: 'SHA-256' },
        k0, { name: 'AES-GCM', length: 256 }, false, ['decrypt']
      );
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(payload.iv) }, k, fromB64(payload.ct));
      return JSON.parse(new TextDecoder().decode(pt));
    }
    if (payload.mode === 'xor') {
      return JSON.parse(unXorB64(payload.data, password));
    }
    throw new Error('Unsupported vault format');
  }

  function loadVaultState() {
    try {
      const raw = localStorage.getItem(VAULT_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) { return null; }
  }

  function syncVaultUI() {
    const saved = loadVaultState();
    if (!unlockedPanel || !lockedPanel || !badgeEl) return;
    if (saved && saved.locked && !_unlockedSecret) {
      unlockedPanel.style.display = 'none';
      lockedPanel.style.display = 'block';
      badgeEl.textContent = '🔒 Locked';
      badgeEl.style.background = '#fef2f2';
      badgeEl.style.color = '#991b1b';
    } else if (_unlockedSecret && _unlockedSecret.apiKey) {
      unlockedPanel.style.display = 'block';
      lockedPanel.style.display = 'none';
      if (provEl) provEl.value = _unlockedSecret.provider || 'gemini';
      if (modelEl) modelEl.value = _unlockedSecret.model || DEFAULT_MODELS[provEl.value];
      if (keyEl) keyEl.value = _unlockedSecret.apiKey;
      badgeEl.textContent = saved && saved.locked ? '🔓 Unlocked (Protected)' : '✅ Ready';
      badgeEl.style.background = '#ecfdf5';
      badgeEl.style.color = '#065f46';
    } else if (saved && !saved.locked && saved.plain) {
      _unlockedSecret = saved.plain;
      syncVaultUI();
    } else {
      unlockedPanel.style.display = 'block';
      lockedPanel.style.display = 'none';
      badgeEl.textContent = 'Not Set';
      badgeEl.style.background = '#ececef';
      badgeEl.style.color = '#3f3f46';
    }
  }

  provEl?.addEventListener('change', () => {
    if (modelEl) modelEl.value = DEFAULT_MODELS[provEl.value] || 'gemini-2.5-flash';
  });

  $id('veApiKeyToggleVis')?.addEventListener('click', () => {
    if (!keyEl) return;
    keyEl.type = keyEl.type === 'password' ? 'text' : 'password';
  });

  $id('veVaultSaveBtn')?.addEventListener('click', () => {
    const apiKey = (keyEl?.value || '').trim();
    if (!apiKey) { notify('Pehle API Key daalein'); return; }
    const obj = {
      provider: provEl?.value || 'gemini',
      model: (modelEl?.value || '').trim() || DEFAULT_MODELS[provEl?.value || 'gemini'],
      apiKey
    };
    _unlockedSecret = obj;
    localStorage.setItem(VAULT_KEY, JSON.stringify({ locked: false, plain: obj }));
    syncVaultUI();
    notify('API Key save ho gayi');
  });

  $id('veVaultLockBtn')?.addEventListener('click', async () => {
    const apiKey = (keyEl?.value || '').trim();
    const pass = (passSetEl?.value || '').trim();
    if (!apiKey) { notify('Pehle API Key daalein'); return; }
    if (pass.length < 4) { notify('Kam se kam 4 akshar ka password daalein'); return; }
    const obj = {
      provider: provEl?.value || 'gemini',
      model: (modelEl?.value || '').trim() || DEFAULT_MODELS[provEl?.value || 'gemini'],
      apiKey
    };
    try {
      const encPayload = await encryptObj(obj, pass);
      localStorage.setItem(VAULT_KEY, JSON.stringify({ locked: true, enc: encPayload }));
      _unlockedSecret = null;
      if (keyEl) keyEl.value = '';
      if (passSetEl) passSetEl.value = '';
      syncVaultUI();
      notify('🔒 API Key password se lock ho gayi');
    } catch (e) {
      notify('Lock error: ' + (e.message || e));
    }
  });

  $id('veVaultUnlockBtn')?.addEventListener('click', async () => {
    const saved = loadVaultState();
    const pass = (passUnlockEl?.value || '').trim();
    if (!saved || !saved.enc) { notify('Koi locked key nahi mili'); return; }
    if (!pass) { notify('Password daalein'); return; }
    try {
      const obj = await decryptObj(saved.enc, pass);
      if (!obj || !obj.apiKey) throw new Error('Invalid');
      _unlockedSecret = obj;
      if (passUnlockEl) passUnlockEl.value = '';
      syncVaultUI();
      notify('🔓 Vault unlocked — ab AI Auto-Edit chala sakte hain');
    } catch (e) {
      notify('❌ Galat password');
    }
  });

  $id('veVaultResetBtn')?.addEventListener('click', () => {
    localStorage.removeItem(VAULT_KEY);
    _unlockedSecret = null;
    if (keyEl) keyEl.value = '';
    if (passUnlockEl) passUnlockEl.value = '';
    syncVaultUI();
    notify('Vault reset ho gaya');
  });

  async function callVideoAi(secret, promptText) {
    const { provider, model, apiKey } = secret;
    if (provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model || 'gemini-2.5-flash')}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: promptText }] }],
          generationConfig: { temperature: 0.3 }
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || ('HTTP ' + res.status));
      return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }
    const endpoints = {
      openrouter: 'https://openrouter.ai/api/v1/chat/completions',
      groq: 'https://api.groq.com/openai/v1/chat/completions',
      openai: 'https://api.openai.com/v1/chat/completions'
    };
    const ep = endpoints[provider] || endpoints.openai;
    const res = await fetch(ep, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + apiKey
      },
      body: JSON.stringify({
        model: model || DEFAULT_MODELS[provider],
        messages: [{ role: 'user', content: promptText }],
        temperature: 0.3
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error?.message || ('HTTP ' + res.status));
    return data?.choices?.[0]?.message?.content || '';
  }

  async function runAiVideoEdit(autoRender) {
    const saved = loadVaultState();
    if (!_unlockedSecret) {
      if (saved && saved.locked) {
        notify('🔒 Pehle neeche password daal kar API Key unlock karein');
        passUnlockEl?.focus();
        return;
      }
      const typedKey = (keyEl?.value || '').trim();
      if (!typedKey) {
        notify('Neeche API Key Vault mein apni API Key daalein');
        keyEl?.focus();
        return;
      }
      _unlockedSecret = {
        provider: provEl?.value || 'gemini',
        model: (modelEl?.value || '').trim() || DEFAULT_MODELS[provEl?.value || 'gemini'],
        apiKey: typedKey
      };
    }

    const srcVid = $id('vePreviewVideo');
    const fileName = ($id('veFileName')?.textContent || 'No video').trim();
    const duration = (srcVid && srcVid.duration && isFinite(srcVid.duration)) ? Number(srcVid.duration.toFixed(1)) : 15;
    const instruction = ($id('veAiPrompt')?.value || '').trim() || 'Is video ko social media reel ke liye best review aur auto-edit settings do';
    const refUrl = ($id('veAiRefUrl')?.value || '').trim();

    const sysAndTask = [
      'You are an automated AI Video Editor & Reviewer inside a mobile video editor app.',
      'Return ONLY a single valid JSON object (no markdown fences, no extra text) with these exact keys:',
      '{',
      '  "review": "Short 2-line Hindi/Hinglish review of the video and what edits will improve it",',
      '  "startSec": number (>=0, < endSec),',
      '  "endSec": number (<= video duration, 0 means full video),',
      '  "speed": one of [0.75, 1, 1.25, 1.5, 2],',
      '  "filter": one of ["none", "contrast(1.22) saturate(1.25)", "brightness(1.12) contrast(1.06)", "grayscale(1)", "sepia(0.65) contrast(1.08)", "contrast(1.15) saturate(1.3) hue-rotate(-8deg) sepia(.15)", "grayscale(1) contrast(1.35) brightness(.85)", "saturate(1.5) brightness(1.08) contrast(.92)", "sepia(.55) saturate(1.4) contrast(1.1)"] (the last 4 are cinema looks: pick the one that fits the mood),',
      '  "mute": boolean,',
      '  "caption": "Short punchy overlay caption (max 45 chars, or empty string if not needed)",',
      '  "title": "Film-style title, 1-4 words, or empty string",',
      '  "cine": boolean (true for cinema mode: black bars + vignette + grain, best for moody/story/travel clips),',
      '  "cues": array of up to 5 scene lines, each EXACTLY like: 0-4s zoom-in \"caption text\" (effects you may use: zoom-in, zoom-out, pulse, shake, flash, vignette, grain; times inside the video duration)',
      '}',
      'WRITING RULES: write like a skilled human film editor, not a robot. Captions in natural Hinglish (or the user language): a curious or emotional hook first, then payoff. Short, concrete, no cliches, no emoji spam, never repeat a word. Title must feel like a movie title. Every cue caption must be different and fit its scene. Use cinema looks and cine=true for moody or story clips.',
      `Video File: ${fileName}`,
      `Video Duration: ${duration}s`,
      refUrl ? `Reference Style Link: ${refUrl}` : '',
      `User Edit Instruction: ${instruction}`
    ].filter(Boolean).join('\n');

    const btn = $id('veAiEditBtn');
    const rBtn = $id('veAiEditRenderBtn');
    if (btn) btn.disabled = true;
    if (rBtn) rBtn.disabled = true;
    if (reviewBox) {
      reviewBox.style.display = 'block';
      reviewBox.textContent = '✨ AI वीडियो रिव्यू और एडिट प्लान बना रहा है...';
    }

    try {
      const rawReply = await callVideoAi(_unlockedSecret, sysAndTask);
      const m = rawReply.match(/\{[\s\S]*\}/);
      if (!m) throw new Error('AI ne valid JSON edit plan nahi diya');
      const plan = JSON.parse(m[0]);

      // Apply AI plan directly to Video Editor controls
      const startSec = Math.max(0, Number(plan.startSec) || 0);
      const endSec = Math.max(0, Number(plan.endSec) || 0);
      if ($id('veStartSec')) $id('veStartSec').value = String(startSec);
      if ($id('veEndSec')) $id('veEndSec').value = String(endSec);

      const allowedSpeeds = ['0.75', '1', '1.25', '1.5', '2'];
      const spStr = String(plan.speed || '1');
      if ($id('veSpeedSelect') && allowedSpeeds.includes(spStr)) $id('veSpeedSelect').value = spStr;

      const fltSel = $id('veFilterSelect');
      if (fltSel && plan.filter && Array.from(fltSel.options).some(o => o.value === plan.filter)) {
        fltSel.value = plan.filter;
      }
      if ($id('veMuteToggle')) $id('veMuteToggle').checked = !!plan.mute;
      if ($id('veCaptionInput')) $id('veCaptionInput').value = String(plan.caption || '').slice(0, 60);
      if ($id('veTitleInput')) $id('veTitleInput').value = String(plan.title || '').slice(0, 40);
      if ($id('veCineToggle') && typeof plan.cine === 'boolean') $id('veCineToggle').checked = plan.cine;
      if ($id('veScriptTimelineInput') && Array.isArray(plan.cues) && plan.cues.length) {
        $id('veScriptTimelineInput').value = plan.cues.slice(0, 5).map(x => String(x).replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
        if (typeof updateCueBadge === 'function') updateCueBadge();
      }

      // Trigger preview filter update
      if (srcVid && fltSel) srcVid.style.filter = fltSel.value === 'none' ? '' : fltSel.value;

      if (reviewBox) {
        reviewBox.style.display = 'block';
        reviewBox.innerHTML =
          `<div style="font-weight:700;margin-bottom:4px;">✅ AI Review &amp; Applied Plan</div>` +
          `<div style="margin-bottom:6px;color:#3f3f46;">${String(plan.review || 'Edit settings apply ho gayi hain.').replace(/</g, '&lt;')}</div>` +
          `<div style="font-size:11px;color:#52525b;">Trim: <b>${startSec}s–${endSec || duration}s</b> • Speed: <b>${spStr}x</b> • Mute: <b>${plan.mute ? 'Yes' : 'No'}</b>${plan.caption ? ' • Caption: <b>' + String(plan.caption).replace(/</g, '&lt;') + '</b>' : ''}</div>`;
      }
      notify('✨ AI Edit settings apply ho gayi!');

      if (autoRender) {
        if (!srcVid || !srcVid.src) {
          notify('Settings apply ho gayi — render ke liye upar se video file chunein');
        } else {
          $id('veExportBtn')?.click();
        }
      }
    } catch (e) {
      if (reviewBox) {
        reviewBox.style.display = 'block';
        reviewBox.textContent = '❌ AI Edit Error: ' + (e.message || e);
      }
      notify('AI Edit Error: ' + (e.message || e));
    } finally {
      if (btn) btn.disabled = false;
      if (rBtn) rBtn.disabled = false;
    }
  }

  function parseScriptCues(rawText, defaultStart, defaultEnd) {
    const lines = String(rawText || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const cues = [];
    const span = Math.max(2, (defaultEnd || 15) - (defaultStart || 0));
    lines.forEach((line, idx) => {
      const mRange = line.match(/(\d+(?:\.\d+)?)\s*(?:to|-|se)\s*(\d+(?:\.\d+)?)\s*s?/i);
      const start = mRange ? parseFloat(mRange[1]) : Number((defaultStart + (idx * span) / lines.length).toFixed(1));
      const end = mRange ? parseFloat(mRange[2]) : Number((defaultStart + ((idx + 1) * span) / lines.length).toFixed(1));
      let zoom = 'none';
      if (/zoom.?out/i.test(line)) zoom = 'zoom-out';
      else if (/zoom|z-in/i.test(line)) zoom = 'zoom-in';
      else if (/pulse|beat/i.test(line)) zoom = 'pulse';

      let fx = 'none';
      if (/shake/i.test(line)) fx = 'shake';
      else if (/flash/i.test(line)) fx = 'flash';
      else if (/glitch|rgb/i.test(line)) fx = 'glitch';
      else if (/vignette/i.test(line)) fx = 'vignette';
      else if (/grain/i.test(line)) fx = 'grain';

      let filter = '';
      if (/teal|orange|nila/i.test(line)) filter = 'contrast(1.15) saturate(1.3) hue-rotate(-8deg) sepia(.15)';
      else if (/noir/i.test(line)) filter = 'grayscale(1) contrast(1.35) brightness(.85)';
      else if (/dream|pink|gulabi/i.test(line)) filter = 'saturate(1.5) brightness(1.08) contrast(.92)';
      else if (/gold|sunehra/i.test(line)) filter = 'sepia(.55) saturate(1.4) contrast(1.1)';
      else if (/vivid|cinematic|color/i.test(line)) filter = 'contrast(1.22) saturate(1.25)';
      else if (/b&w|black.*white|gray|grey/i.test(line)) filter = 'grayscale(1)';
      else if (/vintage|warm|sepia/i.test(line)) filter = 'sepia(0.65) contrast(1.08)';
      else if (/bright/i.test(line)) filter = 'brightness(1.12) contrast(1.06)';

      const qMatch = line.match(/["“']([^"”']+)["”']/);
      const capMatch = line.match(/caption[:\s]+(.+)$/i);
      const caption = qMatch ? qMatch[1].trim() : (capMatch ? capMatch[1].trim() : '');

      cues.push({ start, end, zoom, fx, filter, caption });
    });
    return cues;
  }
  window.__veParseScriptCues = parseScriptCues;

  function updateCueBadge() {
    const lbl = $id('veCueCountLabel');
    const txt = $id('veScriptTimelineInput')?.value || '';
    const count = txt.split(/\r?\n/).map(l => l.trim()).filter(Boolean).length;
    if (lbl) lbl.textContent = count ? `${count} script cue(s) ready` : '0 script cues active';
  }
  $id('veScriptTimelineInput')?.addEventListener('input', updateCueBadge);

  // Local instant rule parser so typed instructions also apply immediately if AI returns partial fields
  function applyTypedInstructionFallback(instr) {
    const s = String(instr || '').toLowerCase();
    const spMatch = s.match(/(\d+(?:\.\d+)?)\s*x/i);
    if (spMatch && $id('veSpeedSelect')) {
      const targetSp = String(parseFloat(spMatch[1]));
      if (Array.from($id('veSpeedSelect').options).some(o => o.value === targetSp)) {
        $id('veSpeedSelect').value = targetSp;
      }
    }
    const rMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:to|-|se)\s*(\d+(?:\.\d+)?)/i);
    if (rMatch) {
      if ($id('veStartSec')) $id('veStartSec').value = rMatch[1];
      if ($id('veEndSec')) $id('veEndSec').value = rMatch[2];
    }
    if (/mute|awaaz band|silent/i.test(s) && $id('veMuteToggle')) $id('veMuteToggle').checked = true;
    if ($id('veZoomSelect')) {
      if (/zoom.?out/i.test(s)) $id('veZoomSelect').value = 'zoom-out';
      else if (/zoom/i.test(s)) $id('veZoomSelect').value = 'zoom-in';
      else if (/pulse|beat/i.test(s)) $id('veZoomSelect').value = 'pulse';
    }
    if ($id('veFxSelect')) {
      if (/shake/i.test(s)) $id('veFxSelect').value = 'shake';
      else if (/flash/i.test(s)) $id('veFxSelect').value = 'flash';
      else if (/glitch|rgb/i.test(s)) $id('veFxSelect').value = 'glitch';
      else if (/vignette/i.test(s)) $id('veFxSelect').value = 'vignette';
      else if (/grain/i.test(s)) $id('veFxSelect').value = 'grain';
    }
    if ($id('veFilterSelect')) {
      if (/vivid|cinematic|color/i.test(s)) $id('veFilterSelect').value = 'contrast(1.22) saturate(1.25)';
      else if (/b&w|black.*white|gray|grey/i.test(s)) $id('veFilterSelect').value = 'grayscale(1)';
      else if (/vintage|warm|sepia/i.test(s)) $id('veFilterSelect').value = 'sepia(0.65) contrast(1.08)';
      else if (/bright/i.test(s)) $id('veFilterSelect').value = 'brightness(1.12) contrast(1.06)';
    }
    if (/9:16|reel|shorts/i.test(s) && $id('veAspectSelect')) $id('veAspectSelect').value = '9:16';
    else if (/16:9|wide/i.test(s) && $id('veAspectSelect')) $id('veAspectSelect').value = '16:9';
    else if (/1:1|square/i.test(s) && $id('veAspectSelect')) $id('veAspectSelect').value = '1:1';
  }

  $id('veClearPlanBtn')?.addEventListener('click', () => {
    if ($id('veZoomSelect')) $id('veZoomSelect').value = 'none';
    if ($id('veFxSelect')) $id('veFxSelect').value = 'none';
    if ($id('veAspectSelect')) $id('veAspectSelect').value = 'auto';
    if ($id('veScriptTimelineInput')) $id('veScriptTimelineInput').value = '';
    if ($id('veCaptionInput')) $id('veCaptionInput').value = '';
    updateCueBadge();
    notify('FX aur script cues reset ho gaye');
  });

  // Patch runAiVideoEdit via wrapper so AI also populates zoom, fx, aspectRatio & scriptCues
  const _origRunAiVideoEdit = runAiVideoEdit;
  runAiVideoEdit = async function(autoRender) {
    const instrVal = ($id('veAiPrompt')?.value || '').trim();
    applyTypedInstructionFallback(instrVal);
    await _origRunAiVideoEdit(false);
    // Also check if reviewBox has a JSON or let AI response set FX/cues when available
    try {
      const saved = loadVaultState();
      const secret = _unlockedSecret || (saved && !saved.locked && saved.plain ? saved.plain : null);
      if (secret && secret.apiKey) {
        const srcVid = $id('vePreviewVideo');
        const duration = (srcVid && srcVid.duration && isFinite(srcVid.duration)) ? Number(srcVid.duration.toFixed(1)) : 15;
        const fxPrompt = [
          'Return ONLY a single valid JSON object (no markdown) with:',
          '{ "zoom": "none|zoom-in|zoom-out|pulse", "fx": "none|shake|flash|glitch|vignette|grain", "aspectRatio": "auto|9:16|16:9|1:1", "scriptCues": ["0-4s zoom-in caption \"Hook\"", "4-8s shake"] }',
          `Duration: ${duration}s`,
          `User Instruction: ${instrVal || 'Apply best reel effects'}`
        ].join('\n');
        const raw2 = await callVideoAi(secret, fxPrompt);
        const m2 = raw2.match(/\{[\s\S]*\}/);
        if (m2) {
          const p2 = JSON.parse(m2[0]);
          if (p2.zoom && $id('veZoomSelect') && Array.from($id('veZoomSelect').options).some(o => o.value === p2.zoom)) $id('veZoomSelect').value = p2.zoom;
          if (p2.fx && $id('veFxSelect') && Array.from($id('veFxSelect').options).some(o => o.value === p2.fx)) $id('veFxSelect').value = p2.fx;
          if (p2.aspectRatio && $id('veAspectSelect') && Array.from($id('veAspectSelect').options).some(o => o.value === p2.aspectRatio)) $id('veAspectSelect').value = p2.aspectRatio;
          if (Array.isArray(p2.scriptCues) && p2.scriptCues.length && $id('veScriptTimelineInput')) {
            $id('veScriptTimelineInput').value = p2.scriptCues.join('\n');
            updateCueBadge();
          }
        }
      }
    } catch (__e) {}
    if (autoRender) {
      const srcVid = $id('vePreviewVideo');
      if (!srcVid || !srcVid.src) notify('AI FX & cues apply ho gaye — render ke liye video file chunein');
      else $id('veExportBtn')?.click();
    }
  };

    $id('veAiEditBtn')?.addEventListener('click', () => runAiVideoEdit(false));
  $id('veAiEditRenderBtn')?.addEventListener('click', () => runAiVideoEdit(true));

  syncVaultUI();
})();
