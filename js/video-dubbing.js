/* ============================================================================
 * ITACHI AI STUDIO V114 — 3-MINUTE CHUNKED AI VIDEO DUBBING STUDIO
 *   - Handles 20+ minute videos safely on mobile by processing in 3-min chunks
 *   - Uses the app's Kavya / Kabir Neural TTS voice + AI Translator
 *   - Captures canvas video + mixed WebAudio TTS into per-chunk .webm downloads
 *     (clears RAM after each 3-min chunk to prevent mobile OOM crashes)
 * ============================================================================ */
(function () {
  'use strict';

  const DEFAULT_CHUNK_SEC = 180; // 3 minutes per chunk

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toast(msg) {
    try { if (typeof showToast === 'function') showToast(msg); } catch (_) {}
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  // ==========================================================================
  // 1. TIMELINE CHUNKER (Splits 20+ min videos into 3-min segments)
  // ==========================================================================
  function splitIntoChunks(totalDurationSec, chunkSec = DEFAULT_CHUNK_SEC) {
    const total = Math.max(1, Number(totalDurationSec) || 0);
    const step = Math.max(30, Math.min(300, Number(chunkSec) || DEFAULT_CHUNK_SEC));
    const chunks = [];
    let idx = 0;
    for (let start = 0; start < total; start += step) {
      idx += 1;
      const end = Math.min(total, start + step);
      chunks.push({
        index: idx,
        startSec: start,
        endSec: end,
        label: `Chunk ${idx} (${formatMMSS(start)} - ${formatMMSS(end)})`
      });
    }
    return chunks;
  }

  // Parse SRT or "[MM:SS-MM:SS] text" or plain lines into timed cues
  function parseDubbingScript(rawText, totalDurationSec = 180) {
    const txt = String(rawText || '').trim();
    if (!txt) return [];

    // 1. Check SRT format: 00:00:01,000 --> 00:00:04,500
    const srtBlocks = txt.split(/\r?\n\r?\n+/);
    const cues = [];
    const parseHms = (hms) => {
      const m = String(hms || '').trim().match(/(?:(\d+):)?(\d+):(\d+)[,.]?(\d*)/);
      if (!m) return 0;
      const h = m[1] ? Number(m[1]) : 0;
      const mi = Number(m[2]) || 0;
      const se = Number(m[3]) || 0;
      return h * 3600 + mi * 60 + se;
    };

    const splitSpeaker = (lineTxt) => {
      const m = String(lineTxt || '').trim().match(/^(?:\[([^\]]{1,28})\]|([A-Za-z0-9_\u0900-\u097f ]{1,24}))\s*:\s*(.+)$/);
      if (m) {
        const spk = (m[1] || m[2] || '').trim();
        if (spk && !/^\d+$/.test(spk)) return { speaker: spk, text: m[3].trim() };
      }
      return { speaker: 'Narrator', text: String(lineTxt || '').trim() };
    };

    for (const blk of srtBlocks) {
      const lines = blk.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      const timeLineIdx = lines.findIndex(l => l.includes('-->'));
      if (timeLineIdx >= 0) {
        const [a, b] = lines[timeLineIdx].split('-->');
        const rawJoined = lines.slice(timeLineIdx + 1).join(' ').trim();
        if (rawJoined) {
          const sp = splitSpeaker(rawJoined);
          cues.push({ startSec: parseHms(a), endSec: Math.max(parseHms(a) + 1, parseHms(b)), speaker: sp.speaker, text: sp.text });
        }
      }
    }
    if (cues.length) return cues;

    // 2. Check [MM:SS - MM:SS] or MM:SS text lines
    const plainLines = txt.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const step = Math.max(3, Math.floor((Number(totalDurationSec) || (plainLines.length * 5)) / Math.max(1, plainLines.length)));
    plainLines.forEach((line, i) => {
      const m = line.match(/^\[?(\d{1,2}:\d{2})(?:\s*[-–]\s*(\d{1,2}:\d{2}))?\]?\s*[:\-]?\s*(.+)$/);
      if (m) {
        const s = parseHms(m[1]);
        const e = m[2] ? Math.max(s + 1, parseHms(m[2])) : s + 5;
        const sp = splitSpeaker(m[3]);
        cues.push({ startSec: s, endSec: e, speaker: sp.speaker, text: sp.text });
      } else {
        const s = i * step;
        const sp = splitSpeaker(line);
        cues.push({ startSec: s, endSec: s + step, speaker: sp.speaker, text: sp.text });
      }
    });
    return cues;
  }

  function assignSpeakerVoices(cues, defaultVoiceKey = 'kavya') {
    const order = [defaultVoiceKey, ...Object.keys(VOICE_PRESETS).filter(k => k !== defaultVoiceKey)];
    const map = {};
    let idx = 0;
    for (const c of (cues || [])) {
      const spk = String((c && c.speaker) || 'Narrator');
      if (!map[spk]) {
        map[spk] = order[idx % order.length];
        idx += 1;
      }
    }
    return map;
  }

  // ==========================================================================
  // 2. AI TRANSLATOR (Per-Chunk Translation preserving timestamps)
  // ==========================================================================
  async function translateCuesForTarget(cues, targetLang = 'Hindi') {
    if (!Array.isArray(cues) || !cues.length) return [];
    const slots = typeof getConnectedSlots === 'function' ? getConnectedSlots() : [];
    if (!slots.length || typeof callSlot !== 'function') {
      return cues.map(c => ({ ...c, translatedText: c.text }));
    }

    const batchSize = 15;
    const out = [];
    for (let i = 0; i < cues.length; i += batchSize) {
      const slice = cues.slice(i, i + batchSize);
      const numbered = slice.map((c, idx) => `${idx + 1}. ${c.text}`).join('\n');
      const prompt = `Translate these ${slice.length} spoken video lines into natural, conversational ${targetLang} suitable for voice dubbing (keep similar speaking length). Return ONLY a JSON array of strings in exact order:\n\n${numbered}`;
      let translatedList = null;

      for (const slot of slots) {
        try {
          const res = await callSlot(slot, [{ role: 'user', text: prompt }], [], 'You are an expert video dubbing translator. Return strict JSON array of strings only.');
          const raw = String((res && res.text) || '').trim();
          const a = raw.indexOf('['), b = raw.lastIndexOf(']');
          if (a >= 0 && b > a) {
            const arr = JSON.parse(raw.slice(a, b + 1));
            if (Array.isArray(arr) && arr.length) {
              translatedList = arr;
              break;
            }
          }
        } catch (_) {}
      }

      slice.forEach((c, idx) => {
        out.push({
          ...c,
          translatedText: (translatedList && translatedList[idx]) ? String(translatedList[idx]).trim() : c.text
        });
      });
    }
    return out;
  }

  function buildSrtFromCues(cues, useTranslated = true) {
    const fmt = (sec) => {
      const s = Math.max(0, Math.floor(sec));
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const r = s % 60;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')},000`;
    };
    return (cues || []).map((c, i) => `${i + 1}\n${fmt(c.startSec)} --> ${fmt(c.endSec)}\n${useTranslated ? (c.translatedText || c.text) : c.text}`).join('\n\n');
  }

  // ==========================================================================
  // 3. KAVYA / KABIR NEURAL TTS AUDIO FETCH + 3-MIN CHUNKED RECORDING
  // ==========================================================================
  const VOICE_PRESETS = {
    kavya:       { label: 'Kavya (Warm Female)',       rate: 1.04, bassDb: 1,  trebleDb: 2,  workerVoice: 'hi-IN-SwaraNeural' },
    kabir:       { label: 'Kabir (Deep Male)',         rate: 0.94, bassDb: 5,  trebleDb: -1, workerVoice: 'hi-IN-MadhurNeural' },
    anime:       { label: 'Anime Storyteller (Epic)',  rate: 0.91, bassDb: 6,  trebleDb: 2,  workerVoice: 'en-US-AndrewNeural' },
    creator:     { label: 'Energetic Creator (Fast)',  rate: 1.12, bassDb: 2,  trebleDb: 4,  workerVoice: 'en-IN-NeerjaNeural' },
    teacher:     { label: 'Calm Teacher (Clear)',      rate: 0.97, bassDb: 2,  trebleDb: 3,  workerVoice: 'en-IN-PrabhatNeural' },
    documentary: { label: 'Documentary Host (Studio)', rate: 0.89, bassDb: 7,  trebleDb: 1,  workerVoice: 'en-GB-RyanNeural' }
  };

  function getVoicePreset(voiceKey) {
    return VOICE_PRESETS[String(voiceKey || 'kavya').toLowerCase()] || VOICE_PRESETS.kavya;
  }

  function getDubVoiceRate(voiceKey) {
    return getVoicePreset(voiceKey).rate;
  }

  function buildTtsUrl(text, targetLang, voiceKey = 'kavya', customVoiceId = '') {
    const preset = getVoicePreset(voiceKey);
    const tl = /hindi|hinglish/i.test(targetLang) ? 'hi' : (/english/i.test(targetLang) ? 'en-IN' : 'hi');
    try {
      const workerBase = (localStorage.getItem('itachi_worker_url') || localStorage.getItem('nexa_cf_worker_url_v1') || '').trim().replace(/^"|"$/g, '').replace(/\/+$/, '');
      if (workerBase && /^https:\/\//i.test(workerBase)) {
        const vId = String(customVoiceId || preset.workerVoice || '').trim();
        return `${workerBase}/tts?tl=${encodeURIComponent(tl)}&voice=${encodeURIComponent(vId)}&q=${encodeURIComponent(String(text || '').slice(0, 240))}`;
      }
    } catch (_) {}
    return `https://translate.googleapis.com/translate_tts?client=tw-ob&ie=UTF-8&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(String(text || '').slice(0, 180))}`;
  }

  let _dubAborted = false;

  async function recordSingle3MinChunk({ videoEl, chunk, cues, targetLang, gender, speakerVoiceMap, customVoiceId, onProgress }) {
    if (!videoEl || typeof MediaRecorder === 'undefined') {
      throw new Error('Video element or MediaRecorder not supported');
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('Web AudioContext not supported');

    const canvas = document.createElement('canvas');
    canvas.width = Math.min(1280, videoEl.videoWidth || 720);
    canvas.height = Math.min(720, videoEl.videoHeight || 1280);
    const ctx = canvas.getContext('2d');

    const audioCtx = new AC();
    const dest = audioCtx.createMediaStreamDestination();

    // Mix original video audio softly (15% background) if supported
    try {
      const vidSrc = audioCtx.createMediaElementSource(videoEl);
      const bgGain = audioCtx.createGain();
      bgGain.gain.value = 0.15;
      vidSrc.connect(bgGain);
      bgGain.connect(dest);
    } catch (_) {}

    const canvasStream = canvas.captureStream(24);
    const combined = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...dest.stream.getAudioTracks()
    ]);

    const mime = (typeof window.itachiPickRecorderMime === 'function') ? window.itachiPickRecorderMime() : 'video/webm';
    const recorder = new MediaRecorder(combined, mime ? { mimeType: mime } : undefined);
    const blobs = [];
    recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) blobs.push(e.data); };

    const chunkCues = cues.filter(c => c.startSec >= chunk.startSec && c.startSec < chunk.endSec);
    const spokenSet = new Set();
    const preset = getVoicePreset(gender);
    const rate = preset.rate;

    const playCueTts = (cue) => {
      const spkKey = (speakerVoiceMap && cue.speaker && speakerVoiceMap[cue.speaker]) ? speakerVoiceMap[cue.speaker] : gender;
      const cuePreset = getVoicePreset(spkKey);
      const url = buildTtsUrl(cue.translatedText || cue.text, targetLang, spkKey, customVoiceId);
      const aud = new Audio();
      aud.crossOrigin = 'anonymous';
      aud.src = url;
      aud.playbackRate = cuePreset.rate || rate;
      try {
        const srcNode = audioCtx.createMediaElementSource(aud);
        const bass = audioCtx.createBiquadFilter();
        bass.type = 'lowshelf'; bass.frequency.value = 220; bass.gain.value = cuePreset.bassDb || 0;
        const treble = audioCtx.createBiquadFilter();
        treble.type = 'highshelf'; treble.frequency.value = 3200; treble.gain.value = cuePreset.trebleDb || 0;
        const g = audioCtx.createGain();
        g.gain.value = 1.05;
        srcNode.connect(bass);
        bass.connect(treble);
        treble.connect(g);
        g.connect(dest);
        g.connect(audioCtx.destination);
      } catch (_) {}
      aud.play().catch(() => {});
    };

    videoEl.currentTime = chunk.startSec;
    await new Promise(r => { videoEl.onseeked = r; setTimeout(r, 800); });

    return new Promise((resolve) => {
      let rafId = null;
      recorder.onstop = () => {
        if (rafId) cancelAnimationFrame(rafId);
        try { audioCtx.close(); } catch (_) {}
        const finalBlob = new Blob(blobs, { type: mime || 'video/webm' });
        resolve({ blob: finalBlob, chunk });
      };

      recorder.start(1000);
      videoEl.play().catch(() => {});

      const tick = () => {
        if (_dubAborted || videoEl.currentTime >= chunk.endSec || videoEl.ended) {
          videoEl.pause();
          if (recorder.state !== 'inactive') recorder.stop();
          return;
        }
        ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

        // Trigger dubbed TTS cue when timestamp arrives
        const curT = videoEl.currentTime;
        for (let i = 0; i < chunkCues.length; i++) {
          const c = chunkCues[i];
          if (!spokenSet.has(i) && curT >= c.startSec) {
            spokenSet.add(i);
            playCueTts(c);
          }
          // Draw clean subtitle overlay at bottom
          if (curT >= c.startSec && curT <= c.endSec) {
            const sub = String(c.translatedText || c.text || '').slice(0, 90);
            ctx.fillStyle = 'rgba(0,0,0,0.65)';
            ctx.fillRect(20, canvas.height - 54, canvas.width - 40, 36);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 16px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(sub, canvas.width / 2, canvas.height - 30);
          }
        }
        if (typeof onProgress === 'function') {
          const pct = Math.min(100, Math.round(((curT - chunk.startSec) / Math.max(1, chunk.endSec - chunk.startSec)) * 100));
          onProgress(pct, curT);
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    });
  }

  // ==========================================================================
  // 4. DUBBING STUDIO MODAL UI
  // ==========================================================================
  function ensureDubModal() {
    if (typeof document === 'undefined' || !document.body) return null;
    if (document.getElementById('itachiV91DubModal')) return document.getElementById('itachiV91DubModal');
    const m = document.createElement('div');
    m.id = 'itachiV91DubModal';
    m.className = 'ia-modal-backdrop';
    m.style.display = 'none';
    m.innerHTML = `
      <div class="ia-modal-card ia-board-card">
        <div class="ia-modal-head">
          <div>
            <strong>🎬 3-Min Chunked Video Dubbing</strong>
            <div style="font-size:11.5px;opacity:0.72;">6 AI Voices · Auto Translator · Safe 3-Min Chunks for Long Videos</div>
          </div>
          <button type="button" class="ia-icon-x" id="iaDubCloseBtn">✕</button>
        </div>
        <div class="ia-modal-body">
          <div class="ia-launch-box v128-dub-upload-box">
            <div style="font-size:12.5px;font-weight:600;margin-bottom:8px;">1. Apna Video Dalein (Phone ya Link se)</div>
            <input type="file" id="iaDubVideoFile" accept="video/*,.mp4,.webm,.mov,.mkv" hidden />
            <div class="v128-dub-dropzone" id="iaDubDropzone">
              <button type="button" class="v128-dub-pick-btn" id="iaDubPickVideoBtn">📁 Phone se Video Chunein</button>
              <div id="iaDubFileBadge" class="v128-dub-file-badge">Koi video select nahi hai — upar tap karke gallery/files se video chunein</div>
            </div>
            <div class="v127-row-inline" style="margin-top:8px;margin-bottom:6px;">
              <input type="url" id="iaDubUrlInput" placeholder="Ya direct MP4/WebM video URL paste karein..." style="flex:1;" />
              <button type="button" class="v127-btn-sm" id="iaDubLoadUrlBtn">Load URL</button>
            </div>
            <video id="iaDubVideoEl" controls playsinline style="display:none;width:100%;max-height:190px;border-radius:12px;background:#000;margin-top:6px;"></video>
          </div>

          <div class="ia-launch-box" style="display:flex;flex-direction:column;gap:8px;">
            <div style="font-size:12.5px;font-weight:600;">2. Language, Voice &amp; Script / Subtitles</div>
            <div style="display:flex;gap:8px;">
              <select id="iaDubLang" style="flex:1;padding:10px;border-radius:12px;">
                <option value="Hindi">Dub to: Hindi</option>
                <option value="Hinglish">Dub to: Hinglish</option>
                <option value="English">Dub to: English</option>
              </select>
              <select id="iaDubGender" style="flex:1;padding:10px;border-radius:12px;">
                <option value="kavya">Kavya (Warm Female)</option>
                <option value="kabir">Kabir (Deep Male)</option>
                <option value="anime">Anime Storyteller (Epic)</option>
                <option value="creator">Energetic Creator (Fast)</option>
                <option value="teacher">Calm Teacher (Clear)</option>
                <option value="documentary">Documentary Host (Studio)</option>
              </select>
            </div>
            <input type="text" id="iaDubCustomVoice" placeholder="Optional Worker/ElevenLabs Voice ID (blank = preset voice)" />
            <textarea id="iaDubScriptInput" rows="4" placeholder="Script ya SRT lines paste karein (e.g.&#10;[00:00-00:04] Rahul: Namaste doston&#10;[00:04-00:08] Priya: Aaj hum naya video dekhenge)"></textarea>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="ia-mini-btn ia-mini-primary" id="iaDubTranslateBtn" style="flex:1;">1. AI Translate Script</button>
              <button type="button" class="ia-btn ia-btn-approve" id="iaDubStartBtn" style="flex:1.2;">2. Dub &amp; Export</button>
              <button type="button" class="ia-mini-btn ia-mini-danger" id="iaDubStopBtn">Stop</button>
            </div>
          </div>

          <div id="iaDubStatus" style="font-size:12.5px;opacity:0.85;padding:4px 2px;">Step 1: Upar "Phone se Video Chunein" par tap karke apna video load karein.</div>
          <div id="iaDubOutputs" style="display:flex;flex-direction:column;gap:8px;"></div>
        </div>
      </div>
    `;
    document.body.appendChild(m);
    document.getElementById('iaDubCloseBtn')?.addEventListener('click', () => { m.style.display = 'none'; });
    m.addEventListener('click', (e) => { if (e.target === m) m.style.display = 'none'; });

    let _translatedCues = [];

    const fileInput = document.getElementById('iaDubVideoFile');
    const pickBtn = document.getElementById('iaDubPickVideoBtn');
    const dropzone = document.getElementById('iaDubDropzone');
    const badgeEl = document.getElementById('iaDubFileBadge');
    const videoEl = document.getElementById('iaDubVideoEl');
    const statusEl = document.getElementById('iaDubStatus');

    const triggerPick = () => {
      if (fileInput) {
        fileInput.value = '';
        fileInput.click();
      }
    };
    pickBtn?.addEventListener('click', (e) => { e.stopPropagation(); triggerPick(); });
    dropzone?.addEventListener('click', triggerPick);

    function loadVideoSrc(srcUrl, displayName) {
      if (!videoEl) return;
      videoEl.src = srcUrl;
      videoEl.style.display = 'block';
      if (badgeEl) badgeEl.textContent = 'Loaded: ' + displayName + ' (Tap to change video)';
      if (pickBtn) pickBtn.textContent = '🔄 Video Badlein (Change Video)';
      videoEl.onloadedmetadata = () => {
        const chunks = splitIntoChunks(videoEl.duration, DEFAULT_CHUNK_SEC);
        const info = `Loaded "${displayName}" (${formatMMSS(videoEl.duration)}) → ${chunks.length} × 3-min chunk(s) ready.`;
        if (badgeEl) badgeEl.textContent = info;
        if (statusEl) statusEl.textContent = info;
      };
      videoEl.onerror = () => {
        if (statusEl) statusEl.textContent = 'Video load nahi ho paaya — valid MP4/WebM file ya direct video URL use karein.';
      };
    }

    fileInput?.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) {
        loadVideoSrc(URL.createObjectURL(f), f.name);
        toast('Video loaded ✓');
      }
    });

    document.getElementById('iaDubLoadUrlBtn')?.addEventListener('click', () => {
      const u = (document.getElementById('iaDubUrlInput')?.value || '').trim();
      if (!/^https?:\/\//i.test(u)) return toast('Valid https:// MP4/WebM video URL daalein');
      loadVideoSrc(u, u.split('/').pop().slice(0, 32) || 'Remote Video');
      toast('Loading video URL...');
    });

    document.getElementById('iaDubTranslateBtn')?.addEventListener('click', async () => {
      const raw = document.getElementById('iaDubScriptInput')?.value || '';
      const lang = document.getElementById('iaDubLang')?.value || 'Hindi';
      const cues = parseDubbingScript(raw, videoEl && isFinite(videoEl.duration) ? videoEl.duration : 180);
      if (!cues.length) return toast('Pehle script ya SRT lines paste karein');
      if (statusEl) statusEl.textContent = `Translating ${cues.length} lines to ${lang}...`;
      _translatedCues = await translateCuesForTarget(cues, lang);
      const spMap = assignSpeakerVoices(_translatedCues, document.getElementById('iaDubGender')?.value || 'kavya');
      const spTxt = Object.entries(spMap).map(([k, v]) => `${k}→${getVoicePreset(v).label.split(' ')[0]}`).join(', ');
      if (statusEl) statusEl.textContent = `Translated ${_translatedCues.length} lines! Voices: ${spTxt}`;

      const srt = buildSrtFromCues(_translatedCues, true);
      const outEl = document.getElementById('iaDubOutputs');
      if (outEl) {
        const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        outEl.innerHTML = `<a class="ia-mini-btn ia-mini-primary" href="${url}" download="dubbed_${lang.toLowerCase()}.srt">⬇ Download Translated SRT (${_translatedCues.length} lines)</a>`;
      }
    });

    document.getElementById('iaDubStopBtn')?.addEventListener('click', () => {
      _dubAborted = true;
      toast('Stopping after current frame...');
    });

    document.getElementById('iaDubStartBtn')?.addEventListener('click', async () => {
      if (!videoEl || !videoEl.src) {
        toast('Pehle "Phone se Video Chunein" par tap karke video select karein');
        triggerPick();
        return;
      }
      if (!_translatedCues.length) {
        const raw = document.getElementById('iaDubScriptInput')?.value || '';
        const cues = parseDubbingScript(raw, isFinite(videoEl.duration) ? videoEl.duration : 180);
        if (!cues.length) return toast('Pehle script ya SRT lines paste karein');
        _translatedCues = await translateCuesForTarget(cues, document.getElementById('iaDubLang')?.value || 'Hindi');
      }

      _dubAborted = false;
      const chunks = splitIntoChunks(videoEl.duration || 180, DEFAULT_CHUNK_SEC);
      const lang = document.getElementById('iaDubLang')?.value || 'Hindi';
      const gender = document.getElementById('iaDubGender')?.value || 'kavya';
      const speakerVoiceMap = assignSpeakerVoices(_translatedCues, gender);
      const customVoiceId = (document.getElementById('iaDubCustomVoice')?.value || '').trim();
      const outEl = document.getElementById('iaDubOutputs');

      let wakeLock = null;
      try { if (navigator.wakeLock) wakeLock = await navigator.wakeLock.request('screen'); } catch (_) {}

      try {
        for (const ch of chunks) {
          if (_dubAborted) break;
          if (statusEl) statusEl.textContent = `Recording ${ch.label} with ${getVoicePreset(gender).label}...`;
          const res = await recordSingle3MinChunk({
            videoEl,
            chunk: ch,
            cues: _translatedCues,
            targetLang: lang,
            gender,
            speakerVoiceMap,
            customVoiceId,
            onProgress: (pct) => {
              if (statusEl) statusEl.textContent = `${ch.label}: ${pct}%`;
            }
          });
          const url = URL.createObjectURL(res.blob);
          if (outEl) {
            const a = document.createElement('a');
            a.className = 'ia-mini-btn ia-mini-primary';
            a.href = url;
            a.download = `dubbed_part_${ch.index}.webm`;
            a.textContent = `⬇ Download ${ch.label} (${Math.max(1, Math.round(res.blob.size / 1024))} KB)`;
            outEl.appendChild(a);
          }
        }
        if (statusEl) statusEl.textContent = _dubAborted ? 'Dubbing stopped.' : `All ${chunks.length} × 3-min chunk(s) dubbed & ready!`;
      } finally {
        try { if (wakeLock) await wakeLock.release(); } catch (_) {}
      }
    });

    return m;
  }

  function openDubbingStudio() {
    const m = ensureDubModal();
    if (m) m.style.display = 'flex';
  }

  // Register headless tool on NEXA_TOOLS
  function registerV91Tools() {
    if (typeof NEXA_TOOLS === 'undefined') return;
    NEXA_TOOLS.headless_video_dub = async function (args) {
      const raw = String((args && args.script) || '').trim();
      const lang = String((args && args.targetLang) || 'Hindi');
      const dur = Number(args && args.durationSec) || 180;
      const cues = parseDubbingScript(raw, dur);
      if (!cues.length) return { ok: false, msg: 'Provide SRT or dialogue lines in "script"' };
      const translated = await translateCuesForTarget(cues, lang);
      const srt = buildSrtFromCues(translated, true);
      if (window.ItachiAutonomousAgent && typeof window.ItachiAutonomousAgent.wsPutFile === 'function') {
        const fname = `dubbed_${lang.toLowerCase()}_${Date.now()}.srt`;
        await window.ItachiAutonomousAgent.wsPutFile(fname, srt, 'text/plain', 'headless_video_dub');
        return { ok: true, msg: `Translated ${translated.length} cues -> ${fname}`, data: srt.slice(0, 2500) };
      }
      return { ok: true, msg: `Translated ${translated.length} cues`, data: srt.slice(0, 2500) };
    };
  }

  window.ItachiV91Dub = {
    version: 'V114',
    DEFAULT_CHUNK_SEC,
    splitIntoChunks,
    parseDubbingScript,
    assignSpeakerVoices,
    translateCuesForTarget,
    buildSrtFromCues,
    VOICE_PRESETS,
    getVoicePreset,
    buildTtsUrl,
    openDubbingStudio,
    registerV91Tools
  };

  registerV91Tools();
  if (typeof document !== 'undefined') {
    const boot = () => {
      registerV91Tools();
      document.getElementById('openV91DubBtn')?.addEventListener('click', () => {
        try { if (typeof closeDrawer === 'function') closeDrawer(); } catch (_) {}
        openDubbingStudio();
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})();
