/* ITACHI AI STUDIO V114 — CORE MODULE: MEMORY & DOCUMENT EXPORTS (DOC / PDF / ZIP) */
    // =========================================================================
    // MEMORY (YAADDASHT) + FILE EXPORTS (WORD .DOC, PDF, ZIP)
    // =========================================================================
    // ---- memory_records (IndexedDB): memory survives refresh / reload / localStorage wipe ----
    let _memPersistTimer = null;
    function _scheduleMemoryIdbPersist() {
      if (!window.__memIdbReady) return;          // never write before restore finished
      clearTimeout(_memPersistTimer);
      _memPersistTimer = setTimeout(persistMemoriesToIdb, 150);
    }
    async function persistMemoriesToIdb() {
      try {
        const db = await openNexaIdb();
        const list = Array.isArray(state.memories) ? state.memories.slice() : [];
        await new Promise((resolve, reject) => {
          const tx = db.transaction(NEXA_MEMORY_STORE, 'readwrite');
          const st = tx.objectStore(NEXA_MEMORY_STORE);
          st.clear();
          list.forEach((text, i) => st.put({ text: String(text), order: i, savedAt: Date.now() }));
          tx.oncomplete = resolve;
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        });
      } catch (e) { console.warn('memory_records save failed', e); }
    }
    async function restoreMemoriesFromIdb() {
      try {
        const db = await openNexaIdb();
        const rows = await new Promise((resolve, reject) => {
          const req = db.transaction(NEXA_MEMORY_STORE, 'readonly').objectStore(NEXA_MEMORY_STORE).getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => reject(req.error);
        });
        rows.sort((a, b) => (a.order || 0) - (b.order || 0));
        const mems = ensureMemories();
        let changed = false;
        rows.forEach(r => { if (r && r.text && !mems.includes(r.text)) { mems.push(r.text); changed = true; } });
        if (mems.length > 25) mems.length = 25;
        window.__memIdbReady = true;
        if (changed) { saveState(); }
        renderMemoryListUI();
        persistMemoriesToIdb();
      } catch (e) {
        console.warn('memory_records restore failed', e);   // __memIdbReady stays false -> no writes
      }
    }
    window.addEventListener('pagehide', () => { try { if (window.__memIdbReady) persistMemoriesToIdb(); } catch (__e) { __itachiSilent(__e); } });

    function ensureMemories() {
      if (!Array.isArray(state.memories)) state.memories = [];
      return state.memories;
    }

    function renderMemoryListUI() {
      const listEl = document.getElementById('sideMemoryList');
      const badgeEl = document.getElementById('memoryCountBadge');
      const mems = ensureMemories();
      if (badgeEl) badgeEl.textContent = `${mems.length} saved`;
      if (!listEl) return;
      if (!mems.length) {
        listEl.innerHTML = `<div style="font-size:11.5px;color:var(--text-muted);padding:4px 2px;">Koi memory saved nahi hai. Upar add karein ya chat mein "yaad rakhna ..." bolein.</div>`;
        return;
      }
      listEl.innerHTML = mems.map((m, idx) => `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 9px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px solid var(--border);font-size:12px;color:var(--text);">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;">${escapeHtml(m)}</span>
          <button type="button" data-act="deleteMemoryItem" data-arg="${idx}" style="background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:13px;">✕</button>
        </div>
      `).join('');
    }

    window.deleteMemoryItem = function(idx) {
      const mems = ensureMemories();
      mems.splice(idx, 1);
      saveState();
      renderMemoryListUI();
      showToast('Memory removed');
    };

    document.getElementById('addMemoryBtn')?.addEventListener('click', () => {
      const inp = document.getElementById('sideMemoryInput');
      const val = (inp?.value || '').trim();
      if (!val) return;
      const mems = ensureMemories();
      if (!mems.includes(val)) mems.unshift(val.slice(0, 180));
      if (mems.length > 25) mems.length = 25;
      if (inp) inp.value = '';
      saveState();
      renderMemoryListUI();
      showToast('Memory saved');
    });

    function maybeAutoSaveMemory(userText) {
      const txt = String(userText || '').trim();
      const m = txt.match(/^(?:yaad rakhna|याद रखना|remember that|remember)\s*[:,-]?\s*(.+)$/i);
      if (m && m[1] && m[1].trim().length >= 4) {
        const mems = ensureMemories();
        const note = m[1].trim().slice(0, 180);
        if (!mems.includes(note)) {
          mems.unshift(note);
          if (mems.length > 25) mems.length = 25;
          saveState();
          showToast('Memory saved');
        }
      }
    }

    restoreMemoriesFromIdb();

    // ---- Header Quick Voice Play/Stop + Welcome Quick Bar ----
    function quickVoiceToggle() {
      if (isSpeechActive()) { stopAllSpeech(); showToast('Voice stopped'); return; }
      const chat = getCurrentChat();
      const msgs = (chat && chat.messages) || [];
      for (let i = msgs.length - 1; i >= 0; i--) {
        const m = msgs[i];
        if (m && m.role === 'ai' && m.status !== 'error' && (m.activeTabText || m.text)) {
          window.speakReply(i);
          return;
        }
      }
      showToast('Koi AI message nahi mila');
    }
    document.getElementById('quickVoiceBtn')?.addEventListener('click', quickVoiceToggle);

    document.getElementById('qbMemoryBtn')?.addEventListener('click', () => {
      openMemoryHubModal();
      setTimeout(() => {
        const el = document.getElementById('sideMemoryInput');
        if (el) el.focus();
      }, 200);
    });
    document.getElementById('qbAlarmBtn')?.addEventListener('click', () => window.quickTestAlarm(5));
    document.getElementById('qbVoiceBtn')?.addEventListener('click', async () => {
      if (isSpeechActive()) { stopAllSpeech(); showToast('Voice stopped'); return; }
      try { await speakTextWithCharacter('Namaste! Yeh awaaz ka test hai. Agar aap mujhe sun pa rahe hain, toh voice sahi kaam kar rahi hai.'); }
      catch { stopAllSpeech(); showToast('Voice playback issue'); }
    });
    document.getElementById('qbSlotsBtn')?.addEventListener('click', () => openSettingsModal(0));

    // ---- 1-Tap Google Colab URL Quick Updater ----
    function getColabSlot() {
      return state.slots.find(s => s.id === 'slot10' || /colab|qwen/i.test((s.name || '') + ' ' + (s.model || ''))) || state.slots[state.slots.length - 1];
    }
    function normalizeColabUrl(raw) {
      let u = normalizeEndpoint(raw);
      if (!u) return '';
      u = u.replace(/\/+$/, '');
      if (!/\/v1\/chat\/completions$/i.test(u)) {
        if (/\/v1$/i.test(u)) u += '/chat/completions';
        else u += '/v1/chat/completions';
      }
      return u;
    }
    function openColabQuickSheet() {
      const slot = getColabSlot();
      const inp = document.getElementById('colabQuickUrlInput');
      const modInp = document.getElementById('colabQuickModelInput');
      const badge = document.getElementById('colabQuickBadge');
      const resBox = document.getElementById('colabQuickTestResult');
      if (inp) inp.value = (slot && slot.endpoint && /trycloudflare|ngrok|colab/i.test(slot.endpoint)) ? slot.endpoint : '';
      if (modInp) modInp.value = (slot && slot.model && !/gpt-4o-mini/i.test(slot.model)) ? slot.model : 'Qwen/Qwen3.5-2B';
      if (badge) badge.textContent = (slot && isSlotReady(slot) && /trycloudflare|ngrok/i.test(slot.endpoint || '')) ? 'Connected ✓' : 'Paste new link';
      if (resBox) { resBox.className = 'test-conn-result'; resBox.style.display = 'none'; }
      document.getElementById('colabQuickSheet')?.classList.add('open');
      setTimeout(() => inp?.focus(), 80);
    }
    // Auto-detect or prepare Qwen endpoint (Colab tunnel, local OpenAI-compatible/Ollama server, or custom URL)
    window.itachiConnectQwen = function(customUrl, customModel) {
      const slot = typeof getColabSlot === 'function' ? getColabSlot() : null;
      const modelId = String(customModel || document.getElementById('colabQuickModelInput')?.value || 'Qwen/Qwen3.5-2B').trim() || 'Qwen/Qwen3.5-2B';
      const rawUrl = String(customUrl || document.getElementById('colabQuickUrlInput')?.value || '').trim();
      const normalized = rawUrl
        ? (typeof normalizeColabUrl === 'function' ? normalizeColabUrl(rawUrl) : rawUrl)
        : 'http://127.0.0.1:8000/v1/chat/completions';
      if (slot) {
        slot.name = 'Colab Qwen';
        slot.type = 'custom';
        slot.endpoint = normalized;
        slot.apiKey = slot.apiKey || 'qwen-local';
        slot.model = modelId;
        if (typeof _slotCooldowns === 'object' && _slotCooldowns) delete _slotCooldowns[slot.id];
        if (typeof state === 'object' && state) {
          if (state.quota?.slots?.[slot.id]) state.quota.slots[slot.id].limitHit = false;
          if (!Array.isArray(state.teamIds)) state.teamIds = [];
          if (!state.teamIds.includes(slot.id)) state.teamIds.push(slot.id);
          if (typeof getConnectedSlots === 'function' && getConnectedSlots().length === 1) {
            state.mode = 'single';
            state.singleId = slot.id;
          }
        }
        if (typeof saveState === 'function') saveState();
        if (typeof syncUI === 'function') syncUI();
      }
      const modInp = document.getElementById('colabQuickModelInput');
      if (modInp && !modInp.value.trim()) modInp.value = modelId;
      const urlInp = document.getElementById('colabQuickUrlInput');
      if (urlInp && !urlInp.value.trim() && rawUrl) urlInp.value = normalized;
      return { connected: !!slot, endpoint: normalized, model: modelId };
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function() {
        const modInp = document.getElementById('colabQuickModelInput');
        if (modInp && !modInp.value.trim()) modInp.value = 'Qwen/Qwen3.5-2B';
      });
    } else {
      const modInp = document.getElementById('colabQuickModelInput');
      if (modInp && !modInp.value.trim()) modInp.value = 'Qwen/Qwen3.5-2B';
    }

    function applyColabQuickSlot() {
      const slot = getColabSlot();
      if (!slot) return null;
      const rawUrl = (document.getElementById('colabQuickUrlInput')?.value || '').trim();
      const cleanUrl = normalizeColabUrl(rawUrl);
      if (!/^https?:\/\//i.test(cleanUrl)) {
        showToast('Valid https:// Colab URL paste karein');
        return null;
      }
      const modVal = (document.getElementById('colabQuickModelInput')?.value || '').trim() || 'Qwen/Qwen3.5-2B';
      slot.name = 'Colab Qwen';
      slot.type = 'custom';
      slot.endpoint = cleanUrl;
      slot.apiKey = slot.apiKey || 'colab';
      slot.model = modVal;
      delete _slotCooldowns[slot.id];
      if (state.quota?.slots?.[slot.id]) state.quota.slots[slot.id].limitHit = false;
      if (!Array.isArray(state.teamIds)) state.teamIds = [];
      if (!state.teamIds.includes(slot.id)) state.teamIds.push(slot.id);
      if (getConnectedSlots().length === 1) {
        state.mode = 'single';
        state.singleId = slot.id;
      }
      saveState();
      syncUI();
      return slot;
    }
    document.getElementById('qbColabBtn')?.addEventListener('click', openColabQuickSheet);
    document.getElementById('headerColabBtn')?.addEventListener('click', openColabQuickSheet);
    document.getElementById('closeColabQuickSheet')?.addEventListener('click', () => document.getElementById('colabQuickSheet')?.classList.remove('open'));
    document.getElementById('colabQuickSheet')?.addEventListener('click', (e) => { if (e.target.id === 'colabQuickSheet') e.target.classList.remove('open'); });
    document.getElementById('colabQuickPasteBtn')?.addEventListener('click', async () => {
      try {
        const clip = await navigator.clipboard.readText();
        if (clip && clip.trim()) {
          const inp = document.getElementById('colabQuickUrlInput');
          if (inp) inp.value = clip.trim();
          showToast('Link pasted');
        }
      } catch { showToast('Input box par long-press karke paste karein'); }
    });
    document.getElementById('colabQuickSaveBtn')?.addEventListener('click', () => {
      const slot = applyColabQuickSlot();
      if (!slot) return;
      document.getElementById('colabQuickSheet')?.classList.remove('open');
      showToast('✅ Colab Qwen Connected!');
    });
    document.getElementById('colabQuickTestBtn')?.addEventListener('click', async () => {
      const slot = applyColabQuickSlot();
      if (!slot) return;
      const btn = document.getElementById('colabQuickTestBtn');
      const resBox = document.getElementById('colabQuickTestResult');
      btn.disabled = true; btn.textContent = 'Testing...';
      resBox.style.display = 'none';
      try {
        const out = await callSlot(slot, [{ role: 'user', text: 'Reply with only: OK' }], [], 'Reply with only OK.', false, true);
        resBox.style.display = 'block'; resBox.className = 'test-conn-result ok';
        resBox.textContent = `✓ Live! (${out.model}) — "${(out.text || '').slice(0, 40)}"`;
      } catch (err) {
        resBox.style.display = 'block'; resBox.className = 'test-conn-result err';
        resBox.textContent = `✕ ${err.message || 'Connection failed'}`;
      } finally {
        btn.disabled = false; btn.textContent = '⚡ Test';
      }
    });

    // ---- Native 4-Tab App Navigation Controller ----
    let _activeAppTab = 'chat';
    function syncAppTabsUI() {
      const brandEl = document.getElementById('headerBrandTitle');
      const chat = getCurrentChat();
      const inChat = !!(chat && chat.messages.length);
      if (brandEl) {
        if (_activeAppTab === 'chat') {
          brandEl.style.display = inChat ? 'none' : 'block';
          brandEl.textContent = 'Itachi AI';
        } else {
          brandEl.style.display = 'block';
          brandEl.textContent = _activeAppTab === 'models' ? 'Models & Colab'
            : _activeAppTab === 'studio' ? 'Studio & Tools' : 'Settings';
        }
      }
      if (_activeAppTab !== 'chat') {
        headerChatTitle.classList.remove('visible');
        headerModeMini.classList.remove('visible');
      }

      // Sync Models tab values
      const cSlot = getColabSlot();
      const tUrl = document.getElementById('tabColabUrlInput');
      const tBadge = document.getElementById('tabColabBadge');
      if (tUrl && document.activeElement !== tUrl && cSlot && /trycloudflare|ngrok|colab/i.test(cSlot.endpoint || '')) {
        tUrl.value = cSlot.endpoint;
      }
      if (tBadge) {
        const colabLive = !!(cSlot && isSlotReady(cSlot) && /trycloudflare|ngrok|colab/i.test(cSlot.endpoint || ''));
        tBadge.textContent = colabLive ? 'Connected ✓' : 'Paste URL';
        tBadge.style.color = colabLive ? 'var(--green)' : 'var(--text-muted)';
      }
      const mTitle = document.getElementById('tabActiveModeTitle');
      const mSub = document.getElementById('tabActiveSlotsSub');
      const connected = getConnectedSlots();
      const modeNamesMap = {
        'all': 'All-In Sync', 'team': 'Team Mode', 'single': 'Single Model',
        'auto-fallback': 'Smart Router', 'critic': 'Critic Mode',
        'voting': 'Voting Mode', 'agent': 'Agent Loop'
      };
      if (mTitle) mTitle.textContent = modeNamesMap[state.mode] || 'Smart Router';
      if (mSub) mSub.textContent = `${connected.length}/${state.slots.length} API Slots ready`;

      // Sync Settings tab values
      const sName = document.getElementById('setTabUserName');
      const sTheme = document.getElementById('setTabThemeVal');
      const sVoice = document.getElementById('setTabVoiceVal');
      const sLock = document.getElementById('setTabLockVal');
      if (sName) sName.textContent = state.userName || 'Pratyush';
      if (sTheme) sTheme.textContent = (state.themeMode === 'light' ? 'White' : 'Dark') + ' ›';
      if (sVoice) sVoice.textContent = (state.voiceGender === 'male' ? 'Kabir' : 'Kavya') + ' ›';
      if (sLock) sLock.textContent = (hasPasscodeLock() ? 'On' : 'Off') + ' ›';
    }

    function switchAppTab(tabName) {
      _activeAppTab = tabName || 'chat';
      const isChat = _activeAppTab === 'chat';
      mainArea.style.display = isChat ? 'flex' : 'none';
      const dock = document.querySelector('.composer-dock');
      if (dock) dock.style.display = isChat ? 'block' : 'none';
      if (!isChat) scrollBottomBtn.classList.remove('visible');

      document.getElementById('tabModels')?.classList.toggle('active', _activeAppTab === 'models');
      document.getElementById('tabStudio')?.classList.toggle('active', _activeAppTab === 'studio');
      document.getElementById('tabSettings')?.classList.toggle('active', _activeAppTab === 'settings');
      document.querySelectorAll('.bnav-btn').forEach(b => b.classList.toggle('active', b.dataset.appTab === _activeAppTab));
      syncUI();
      syncAppTabsUI();
    }

    document.querySelectorAll('.bnav-btn').forEach(btn => {
      btn.addEventListener('click', () => switchAppTab(btn.dataset.appTab));
    });

    window.__registerSyncUIHook(syncAppTabsUI);

    // Welcome starter shortcuts
    document.getElementById('starter5mBtn')?.addEventListener('click', () => {
      document.getElementById('openReBtn')?.click();
    });
    document.getElementById('starterCodeBtn')?.addEventListener('click', () => {
      setToolMode('html');
    });

    // Models Tab handlers
    document.getElementById('tabColabPasteBtn')?.addEventListener('click', async () => {
      try {
        const clip = await navigator.clipboard.readText();
        if (clip && clip.trim()) {
          const _tcu = document.getElementById('tabColabUrlInput'); if (_tcu) _tcu.value = clip.trim();
          showToast('Link pasted');
        }
      } catch { showToast('Box par long-press karke paste karein'); }
    });
    function saveColabFromModelsTab() {
      const inp = document.getElementById('tabColabUrlInput');
      const quickInp = document.getElementById('colabQuickUrlInput');
      if (quickInp && inp) quickInp.value = inp.value;
      return applyColabQuickSlot();
    }
    document.getElementById('tabColabSaveBtn')?.addEventListener('click', () => {
      const slot = saveColabFromModelsTab();
      if (!slot) return;
      syncAppTabsUI();
      showToast('✅ Colab Qwen Connected!');
    });
    document.getElementById('tabColabTestBtn')?.addEventListener('click', async () => {
      const slot = saveColabFromModelsTab();
      if (!slot) return;
      const btn = document.getElementById('tabColabTestBtn');
      const resBox = document.getElementById('tabColabTestResult');
      btn.disabled = true; btn.textContent = 'Testing...';
      resBox.style.display = 'none';
      try {
        const out = await callSlot(slot, [{ role: 'user', text: 'Reply with only: OK' }], [], 'Reply with only OK.', false, true);
        resBox.style.display = 'block'; resBox.className = 'test-conn-result ok';
        resBox.textContent = `✓ Live! (${out.model}) — "${(out.text || '').slice(0, 40)}"`;
      } catch (err) {
        resBox.style.display = 'block'; resBox.className = 'test-conn-result err';
        resBox.textContent = `✕ ${err.message || 'Connection failed'}`;
      } finally {
        btn.disabled = false; btn.textContent = '⚡ Test';
        syncAppTabsUI();
      }
    });
    document.getElementById('tabSwitchModeBtn')?.addEventListener('click', () => { renderModeSheet(); modeSheet.classList.add('open'); });
    document.getElementById('tabOpenApisBtn')?.addEventListener('click', () => openSettingsModal(0));
    document.getElementById('tabOpenQuotaBtn')?.addEventListener('click', () => openQuotaModal());
    document.getElementById('tabOpen5mBtn')?.addEventListener('click', () => {
      document.getElementById('openReBtn')?.click();
    });
    document.getElementById('tabOpenMiniGptBtn')?.addEventListener('click', () => {
      if (typeof openMiniGpt === 'function') openMiniGpt();
    });

    // Studio Tab handlers
    document.querySelectorAll('[data-studio]').forEach(btn => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.studio;
        if (act === 'control-center') openControlCenterModal();
        else if (act === 'workspace') openWorkspaceModal();
        else if (act === 'workflows') openWorkflowsModal();
        else if (act === 'knowledge-lab') openKnowledgeLab();
        else if (act === 'memory-hub') openMemoryHubModal();
        else if (act === 'private-chats') { switchAppTab('chat'); openPrivateVaultFlow(null); }
      });
    });

    // Settings Tab handlers
    document.getElementById('setTabThemeBtn')?.addEventListener('click', () => {
      state.themeMode = state.themeMode === 'light' ? 'dark' : 'light';
      applyThemeMode(state.themeMode);
      saveState();
      syncAppTabsUI();
      showToast(state.themeMode === 'light' ? 'White Mode ON' : 'Dark Mode ON');
    });
    ['setTabProfileBtn', 'setTabVoiceBtn', 'setTabWorkerBtn', 'setTabLockBtn', 'setTabBackupBtn'].forEach(id => {
      document.getElementById(id)?.addEventListener('click', () => openSideSettingsModal());
    });

    // Switch back to Chat tab when picking a chat from left drawer or starting new chat
    const _origStartNewChat = startNewChat;
    startNewChat = function() {
      _origStartNewChat();
      switchAppTab('chat');
    };
    recentsList?.addEventListener('click', (e) => {
      if (e.target.closest('.recent-title')) switchAppTab('chat');
    });

    syncAppTabsUI();


    // ---- In-app Test Guide viewer ----
    const NEXA_TEST_GUIDE_TEXT = "ITACHI AI STUDIO V114 - UPDATED GUIDE\n==========================================\n1. HOME & QUICK BAR: Clean 3-line launcher (Series Writer, Code Fusion & Missions, 10M Offline Engine) + 1-tap Pure Black/White theme toggle.\n2. SELF-TEST BUTTON: Runs automated in-app PASS/FAIL diagnostics for CSP-Safe Calculator, Temp Notes, SSRF URL Guard, IST Time, Retry Classifier, and Hinglish Tool Gate.\n3. AUTONOMOUS AGENT OS (V114):\n   - Autonomous Mission Hub: Thought-Action-Observation loop, IndexedDB pause/resume, 3-Tier Safety Checkpoints, and Double-Layer Iframe+Worker JS Sandbox.\n   - Swarm & Evolution Hub: Parallel specialist agents, Self-Learning Skills, Token/Call Budgets & Report Export.\n   - A2A, Graph & DAG Hub: Agent-to-Agent discovery, Shared Knowledge Graph & Dynamic DAG Orchestrator.\n   - Evals, Time-Travel & Sync: 6-D Trajectory Evals, Mission Branching & AES-GCM-256 Encrypted Brain Sync.\n   - MCP, Memory & Context Hub: Multi-server MCP, Tool-Poisoning Defense, 3-Tier Memory & Context Packer.\n   - Coding CLI, Voice Autonomy & 3-Min Video Dubbing Studio: Virtual CLI, Verify Gate, Kavya/Kabir Voice Narration & Multi-Speaker Video Dubbing.\n4. SECURITY & PRIVACY: Pinned DOMPurify 3.5.0 + fallback sanitizer, strict CSP (zero unsafe-eval), hardened SSRF guard, and AES-GCM API Key Vault.\n";
    function openTestGuide() {
      let ov = document.getElementById('testGuideOverlay');
      if (!ov) {
        ov = document.createElement('div');
        ov.id = 'testGuideOverlay';
        ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);display:flex;align-items:flex-end;justify-content:center;';
        ov.innerHTML = `
          <div style="width:100%;max-width:640px;max-height:88vh;display:flex;flex-direction:column;background:var(--bg-elevated);border:1px solid var(--border-strong);border-radius:20px 20px 0 0;color:var(--text);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:14px 16px;border-bottom:1px solid var(--border);">
              <strong style="font-size:15px;">📋 Test Guide</strong>
              <div style="display:flex;gap:8px;">
                <button type="button" id="tgDownloadBtn" class="quick-chip" style="padding:6px 11px;">⬇ TXT</button>
                <button type="button" id="tgCloseBtn" class="quick-chip" style="padding:6px 11px;">✕</button>
              </div>
            </div>
            <pre id="tgBody" style="margin:0;padding:14px 16px 28px;overflow:auto;white-space:pre-wrap;word-break:break-word;font-size:12.5px;line-height:1.55;font-family:inherit;"></pre>
          </div>`;
        document.body.appendChild(ov);
        ov.querySelector('#tgBody').textContent = NEXA_TEST_GUIDE_TEXT;
        ov.querySelector('#tgCloseBtn').addEventListener('click', () => { ov.style.display = 'none'; });
        ov.addEventListener('click', (e) => { if (e.target === ov) ov.style.display = 'none'; });
        ov.querySelector('#tgDownloadBtn').addEventListener('click', () => {
          triggerBlobDownload(new Blob([NEXA_TEST_GUIDE_TEXT], { type: 'text/plain;charset=utf-8' }), 'TEST_GUIDE.txt');
        });
      }
      ov.style.display = 'flex';
    }
    window.openTestGuide = openTestGuide;
    document.getElementById('qbGuideBtn')?.addEventListener('click', openTestGuide);

    function triggerBlobDownload(blob, filename) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }

    window.exportReplyAsWord = function(idx) {
      const chat = getCurrentChat();
      const msg = chat?.messages?.[idx];
      const text = msg?.activeTabText || msg?.text || '';
      if (!text) return showToast('Nothing to export');
      const docHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Itachi AI Notes</title></head><body style="font-family:Calibri,Arial,sans-serif;line-height:1.6;">${renderMarkdown(text)}</body></html>`;
      const blob = new Blob([docHtml], { type: 'application/msword;charset=utf-8' });
      triggerBlobDownload(blob, `nexa-reply-${Date.now()}.doc`);
      showToast('Word (.doc) downloaded');
    };

    window.exportReplyAsPdf = function(idx) {
      const chat = getCurrentChat();
      const msg = chat?.messages?.[idx];
      const text = msg?.activeTabText || msg?.text || '';
      if (!text) return showToast('Nothing to export');
      const printableHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Itachi AI PDF</title><style>body{font-family:system-ui,-apple-system,sans-serif;padding:24px;color:#111;line-height:1.65;max-width:760px;margin:0 auto;}pre{background:#f3f4f6;padding:12px;border-radius:8px;overflow:auto;}code{font-family:monospace;}.print-btn{position:sticky;top:8px;float:right;padding:8px 14px;border-radius:8px;border:none;background:#111;color:#fff;font-weight:600;cursor:pointer;}@media print{.print-btn{display:none;}}</style></head><body><button class="print-btn" id="printBtn">Print / Save PDF</button>${renderMarkdown(text)}<script>document.getElementById('printBtn').addEventListener('click',function(){window.print();});<\/script></body></html>`;
      const w = window.open('', '_blank');
      if (!w) {
        currentPreviewHtml = printableHtml;
        currentPreviewFilename = `nexa-reply-${Date.now()}.html`;
        previewTitle.textContent = 'Print / Save PDF';
        previewDownloadBtn.style.display = 'inline-flex';
        previewFallbackBar.classList.remove('visible');
        previewFrame.removeAttribute('src');
        previewFrame.srcdoc = printableHtml;
        previewModal.classList.add('open');
        showToast('Tap Print / Save PDF inside preview');
        return;
      }
      w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Itachi AI PDF</title><style>body{font-family:system-ui,-apple-system,sans-serif;padding:24px;color:#111;line-height:1.65;max-width:760px;margin:0 auto;}pre{background:#f3f4f6;padding:12px;border-radius:8px;overflow:auto;}code{font-family:monospace;}</style></head><body>${renderMarkdown(text)}</body></html>`);
      w.document.close();
      setTimeout(() => { try { w.focus(); w.print(); } catch (__e) { __itachiSilent(__e); } }, 300);
      showToast('Save as PDF opened');
    };

    // Pure-JS Store-Only ZIP builder (zero external libraries, works offline)
    function buildSimpleZip(files) {
      const enc = new TextEncoder();
      const crcTable = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        crcTable[n] = c >>> 0;
      }
      const crc32 = (bytes) => {
        let c = 0xffffffff;
        for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
        return (c ^ 0xffffffff) >>> 0;
      };
      const localParts = [];
      const centralParts = [];
      let offset = 0;
      files.forEach(f => {
        const nameBytes = enc.encode(f.name);
        const dataBytes = enc.encode(f.content);
        const crc = crc32(dataBytes);
        const lh = new DataView(new ArrayBuffer(30));
        lh.setUint32(0, 0x04034b50, true);
        lh.setUint16(4, 20, true);
        lh.setUint16(8, 0, true);
        lh.setUint32(14, crc, true);
        lh.setUint32(18, dataBytes.length, true);
        lh.setUint32(22, dataBytes.length, true);
        lh.setUint16(26, nameBytes.length, true);
        localParts.push(new Uint8Array(lh.buffer), nameBytes, dataBytes);

        const ch = new DataView(new ArrayBuffer(46));
        ch.setUint32(0, 0x02014b50, true);
        ch.setUint16(4, 20, true);
        ch.setUint16(6, 20, true);
        ch.setUint32(16, crc, true);
        ch.setUint32(20, dataBytes.length, true);
        ch.setUint32(24, dataBytes.length, true);
        ch.setUint16(28, nameBytes.length, true);
        ch.setUint32(42, offset, true);
        centralParts.push(new Uint8Array(ch.buffer), nameBytes);
        offset += 30 + nameBytes.length + dataBytes.length;
      });
      const centralSize = centralParts.reduce((s, b) => s + b.length, 0);
      const eocd = new DataView(new ArrayBuffer(22));
      eocd.setUint32(0, 0x06054b50, true);
      eocd.setUint16(8, files.length, true);
      eocd.setUint16(10, files.length, true);
      eocd.setUint32(12, centralSize, true);
      eocd.setUint32(16, offset, true);
      return new Blob([...localParts, ...centralParts, new Uint8Array(eocd.buffer)], { type: 'application/zip' });
    }

    function buildVideoDownloadCandidates(rawUrl) {
      const variants = [];
      const addVar = (u) => {
        const s = String(u || '').trim();
        if (!s || !/^https?:\/\//i.test(s)) return;
        if (!variants.includes(s)) variants.push(s);
      };
      addVar(rawUrl);
      try {
        const parsed = new URL(String(rawUrl || '').trim());
        const noTrailingSlashHref = parsed.href.replace(/\/+(\?|$)/, '$1');
        addVar(noTrailingSlashHref);

        // If URL has decoy suffix after video extension (e.g., video.mp4.download / video.mp4.html)
        const decoyMatch = parsed.pathname.match(/^(.*\.(?:mp4|webm|m3u8|mkv))\.[a-z0-9]+$/i);
        if (decoyMatch) {
          const fixed1 = new URL(parsed.href);
          fixed1.pathname = decoyMatch[1];
          addVar(fixed1.href);
        }

        // If URL has no video extension or swapped extension, try standard video extensions
        if (!/\.(mp4|webm|m3u8|mkv)$/i.test(parsed.pathname)) {
          ['.mp4', '.webm'].forEach(ext => {
            const uExt = new URL(parsed.href);
            uExt.pathname = uExt.pathname.replace(/\/+$/, '') + ext;
            addVar(uExt.href);
          });
        } else {
          ['.mp4', '.webm'].forEach(ext => {
            const uSwap = new URL(parsed.href);
            uSwap.pathname = uSwap.pathname.replace(/\.(mp4|webm|m3u8|mkv)$/i, ext);
            addVar(uSwap.href);
          });
        }
      } catch (__e) { __itachiSilent(__e); }
      return variants.slice(0, 5);
    }

    window.directDownloadVideo = async function(videoUrl, labelText = 'video') {
      const cleanUrl = String(videoUrl || '').trim();
      if (!cleanUrl) return showToast('No video URL');
      if (isRestrictedMediaDomain(cleanUrl)) {
        return showToast('Protected/DRM site — open in browser/app directly');
      }
      const safeName = (() => {
        try {
          const u = new URL(cleanUrl);
          let base = decodeURIComponent((u.pathname.split('/').pop() || '').trim());
          base = base.replace(/\.(mp4|webm|m3u8|mkv)\.[a-z0-9]+$/i, '$1');
          base = base.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').slice(0, 64);
          if (!base || !/\.[a-z0-9]{2,5}$/i.test(base)) {
            base = (base || 'itachi-video') + (cleanUrl.includes('.webm') ? '.webm' : '.mp4');
          }
          return base;
        } catch {
          return 'itachi-video.mp4';
        }
      })();

      const candidates = buildVideoDownloadCandidates(cleanUrl);
      const workerBase = (_customWorkerUrl || DEFAULT_WORKER_URL || '').trim().replace(/\/+$/, '');
      const headers = _customWorkerToken ? { 'X-Nexa-Key': _customWorkerToken } : {};

      showToast('Downloading video in chat...');
      for (const cand of candidates) {
        try {
          const r1 = await fetchWithTimeout(cand, {}, 22000);
          if (r1.ok) {
            const ct = (r1.headers.get('content-type') || '').toLowerCase();
            if (!ct.includes('text/html')) {
              const b1 = await r1.blob();
              const chk1 = await verifyDownloadedBlob(b1, safeName);
              if (chk1.ok) {
                triggerBlobDownload(b1, safeName);
                return showToast(`Saved & verified ${safeName}`);
              }
            }
          }
        } catch (__e) { __itachiSilent(__e); }

        if (workerBase) {
          try {
            const sep = workerBase.includes('?') ? '&' : '?';
            const wUrl = `${workerBase}/file${sep}url=${encodeURIComponent(cand)}`;
            const r2 = await fetchWithTimeout(wUrl, { headers }, 30000);
            if (r2.ok) {
              const ct2 = (r2.headers.get('content-type') || '').toLowerCase();
              if (!ct2.includes('text/html')) {
                const b2 = await r2.blob();
                const chk2 = await verifyDownloadedBlob(b2, safeName);
                if (chk2.ok) {
                  triggerBlobDownload(b2, safeName);
                  return showToast(`Saved & verified ${safeName}`);
                }
              }
            }
          } catch (__e) { __itachiSilent(__e); }
        }
      }

      try {
        const bestTarget = candidates[0] || cleanUrl;
        const a = document.createElement('a');
        a.href = bestTarget;
        a.download = safeName;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        a.remove();
        showToast('Download started in chat');
      } catch {
        showToast('Use Play or Watch Inside App');
      }
    };

    window.exportReplyAsZip = function(idx) {
      const chat = getCurrentChat();
      const msg = chat?.messages?.[idx];
      const text = msg?.activeTabText || msg?.text || '';
      if (!text) return showToast('Nothing to export');
      const files = [{ name: 'nexa-reply.md', content: text }];
      const htmlArt = msg?.htmlArtifact || extractHtmlArtifact(text);
      if (htmlArt) files.push({ name: 'index.html', content: htmlArt });
      const blob = buildSimpleZip(files);
      triggerBlobDownload(blob, `nexa-export-${Date.now()}.zip`);
      showToast('ZIP downloaded');
    };

    // Global Safety Net (prevents silent WebView hangs/resets)
    window.addEventListener('unhandledrejection', (e) => {
      console.warn('Nexa caught rejection:', e.reason);
      if (isGenerating) {
        _liveStepReporter = null;
        isGenerating = false;
        activeAbortController = null;
        document.getElementById('loadingRow')?.remove();
        updateActionButton();
      }
    });

    // Android WebView / Mobile Keyboard Footer Stability Sync
    if (window.visualViewport) {
      const appShell = document.querySelector('.app-shell');
      const syncViewportHeight = () => {
        if (!appShell) return;
        appShell.style.height = window.visualViewport.height + 'px';
        window.scrollTo(0, 0);
      };
      window.visualViewport.addEventListener('resize', syncViewportHeight);
      window.visualViewport.addEventListener('scroll', () => window.scrollTo(0, 0));
      syncViewportHeight();
    }

    // Strict Pull-to-Refresh Lock (Scroll karne par page kabhi refresh nahi hoga)
    (() => {
      let startX = 0, startY = 0;
      // v153: Pull-to-refresh is handled purely by CSS overscroll-behavior-y: contain
      // (Zero non-passive touchmove listeners on document => native 60/120fps compositor scrolling)
    })();

/* ============================================================================
 * V154: IndexedDB Full State Mirror (Breaks 5MB localStorage limit for chats)
 * ============================================================================ */
(function () {
  'use strict';
  const DB_NAME = 'itachi_ai_state_idb_v1';
  const STORE = 'kv';
  let _dbPromise = null;
  let _saveTimer = null;

  function openDb() {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    if (_dbPromise) return _dbPromise;
    _dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) { resolve(null); }
    });
    return _dbPromise;
  }

  async function saveStateSnapshot(key, dataObj) {
    const db = await openDb();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put({ ts: Date.now(), data: dataObj }, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) { resolve(false); }
    });
  }

  async function loadStateSnapshot(key) {
    const db = await openDb();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).get(key);
        req.onsuccess = () => resolve(req.result ? req.result.data : null);
        req.onerror = () => resolve(null);
      } catch (_) { resolve(null); }
    });
  }

  function scheduleSave(key, dataObj) {
    clearTimeout(_saveTimer);
    _saveTimer = setTimeout(() => { saveStateSnapshot(key, dataObj).catch(() => {}); }, 250);
  }

  window.ItachiStateIDB = { saveStateSnapshot, loadStateSnapshot, scheduleSave };
})();
