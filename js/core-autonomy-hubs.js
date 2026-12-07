/* ITACHI AI STUDIO V114 — CORE MODULE: AUTONOMY HUBS, SELF-TEST & BOOT INIT */
    // =========================================================================
    // STEP 6: MEMORY HUB + AUTONOMOUS WORKFLOWS + VERIFICATION LOG + GUARD
    // =========================================================================
    window._nexaTaskLog = window._nexaTaskLog || [];
    if (typeof state.safetyGuard !== 'boolean') state.safetyGuard = true;

    function syncSidebarMemoryBadge() {
      const b = document.getElementById('drawerMemoryBadge');
      if (b) b.textContent = String(ensureMemories().length);
    }

    function renderTempNotesUI() {
      const listEl = document.getElementById('tempNotesList');
      const badgeEl = document.getElementById('tempNotesCountBadge');
      const notes = Array.isArray(window._nexaTempNotes) ? window._nexaTempNotes : [];
      if (badgeEl) badgeEl.textContent = `${notes.length} active`;
      if (!listEl) return;
      if (!notes.length) {
        listEl.innerHTML = `<div style="font-size:11.5px;color:var(--text-muted);padding:4px 2px;">Koi temporary note nahi hai (ye session khatam hone par reset ho jaate hain).</div>`;
        return;
      }
      listEl.innerHTML = notes.map((n, idx) => `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 9px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px solid var(--border);font-size:12px;color:var(--text);">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;">[${escapeHtml(n.savedAt || '')}] ${escapeHtml(n.text)}</span>
          <button type="button" data-act="deleteTempNoteItem" data-arg="${idx}" style="background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:13px;">✕</button>
        </div>
      `).join('');
    }

    window.deleteTempNoteItem = function(idx) {
      if (!Array.isArray(window._nexaTempNotes)) return;
      window._nexaTempNotes.splice(idx, 1);
      renderTempNotesUI();
      showToast('Session note removed');
    };

    window.openMemoryHubModal = function() {
      closeDrawer();
      modeSheet.classList.remove('open');
      settingsSheet.classList.remove('open');
      sideSettingsSheet.classList.remove('open');
      document.getElementById('workflowsSheet')?.classList.remove('open');
      renderMemoryListUI();
      renderTempNotesUI();
      syncSidebarMemoryBadge();
      document.getElementById('memoryHubSheet')?.classList.add('open');
    };

    document.getElementById('closeMemoryHubSheet')?.addEventListener('click', () => {
      document.getElementById('memoryHubSheet')?.classList.remove('open');
    });
    document.getElementById('memoryHubSheet')?.addEventListener('click', (e) => {
      if (e.target.id === 'memoryHubSheet') e.target.classList.remove('open');
    });

    document.getElementById('addTempNoteBtn')?.addEventListener('click', () => {
      const inp = document.getElementById('tempNoteInput');
      const val = (inp?.value || '').trim();
      if (!val) return;
      NEXA_TOOLS.save_temp_note({ text: val });
      if (inp) inp.value = '';
      renderTempNotesUI();
      showToast('Session note saved');
    });

    document.getElementById('clearTempNotesUiBtn')?.addEventListener('click', () => {
      NEXA_TOOLS.clear_temp_notes();
      renderTempNotesUI();
      showToast('Session notes cleared');
    });

    function recordStep6TaskLog(goal, okSteps, totalSteps) {
      window._nexaTaskLog.unshift({
        goal: String(goal || 'Task').slice(0, 60),
        okSteps,
        totalSteps,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
      if (window._nexaTaskLog.length > 12) window._nexaTaskLog.length = 12;
      renderWorkflowLogUI();
    }

    function renderWorkflowLogUI() {
      const listEl = document.getElementById('wfTaskLogList');
      const badgeEl = document.getElementById('wfLogCountBadge');
      const logs = Array.isArray(window._nexaTaskLog) ? window._nexaTaskLog : [];
      if (badgeEl) badgeEl.textContent = `${logs.length} runs`;
      if (!listEl) return;
      if (!logs.length) {
        listEl.innerHTML = `<div style="font-size:11.5px;color:var(--text-muted);padding:4px 2px;">Abhi koi verified workflow run nahi hua hai.</div>`;
        return;
      }
      listEl.innerHTML = logs.map(l => `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 9px;border-radius:10px;background:rgba(255,255,255,0.03);border:1px solid var(--border);font-size:11.5px;color:var(--text-sec);">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;color:var(--text);">${escapeHtml(l.goal)}</span>
          <span style="color:var(--green);white-space:nowrap;">${l.okSteps}/${l.totalSteps} · ${escapeHtml(l.time)}</span>
        </div>
      `).join('');
    }

    window.openWorkflowsModal = function() {
      closeDrawer();
      modeSheet.classList.remove('open');
      settingsSheet.classList.remove('open');
      sideSettingsSheet.classList.remove('open');
      document.getElementById('memoryHubSheet')?.classList.remove('open');
      const tog = document.getElementById('wfSafetyGuardToggle');
      if (tog) tog.checked = state.safetyGuard !== false;
      const gb = document.getElementById('safetyGuardBadge');
      if (gb) gb.textContent = state.safetyGuard !== false ? 'Active' : 'Relaxed';
      renderWorkflowLogUI();
      document.getElementById('workflowsSheet')?.classList.add('open');
    };

    document.getElementById('closeWorkflowsSheet')?.addEventListener('click', () => {
      document.getElementById('workflowsSheet')?.classList.remove('open');
    });
    document.getElementById('workflowsSheet')?.addEventListener('click', (e) => {
      if (e.target.id === 'workflowsSheet') e.target.classList.remove('open');
    });

    document.getElementById('wfSafetyGuardToggle')?.addEventListener('change', (e) => {
      state.safetyGuard = !!e.target.checked;
      saveState();
      const gb = document.getElementById('safetyGuardBadge');
      if (gb) gb.textContent = state.safetyGuard ? 'Active' : 'Relaxed';
      showToast(state.safetyGuard ? 'Safety Guard ON' : 'Safety Guard Relaxed');
    });

    document.querySelectorAll('.wf-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.wf;
        const topic = (document.getElementById('wfTopicInput')?.value || '').trim();
        document.getElementById('workflowsSheet')?.classList.remove('open');
        const prompts = {
          research: topic
            ? `${topic} par research karo, main points summarize karo, aur ek temporary note save kar do.`
            : 'Latest AI agent workflows par research karke key points summarize karo aur temporary note save karo.',
          study: topic
            ? `${topic} ke clean exam-ready study notes aur 3 quick revision questions banao.`
            : 'Chemistry periodic trends ke clean study notes aur 3 quick revision questions banao.',
          build: topic
            ? `${topic} ke liye ek clean, mobile-friendly single-file HTML page banao.`
            : 'Ek clean, mobile-friendly task dashboard ka single-file HTML page banao.',
          daily: topic
            ? `Abhi ka time check karo, mere notes dekho, aur "${topic}" ke liye plan + alarm set karo.`
            : 'Abhi ka time check karo, mere saved notes dekho, aur aaj ka short study plan banao.'
        };
        chatInput.value = prompts[type] || topic;
        chatInput.dispatchEvent(new Event('input'));
        handleSend();
      });
    });

    // Keep sidebar memory badge synced whenever memories render
    const _origRenderMemUI = renderMemoryListUI;
    renderMemoryListUI = function() {
      _origRenderMemUI();
      syncSidebarMemoryBadge();
    };

    // =========================================================================
    // STEP 7: AUTONOMOUS WORKSPACE (MULTI-TASK QUEUE + ARTIFACT MANAGER)
    // =========================================================================
    let _wsQueueRunning = false;

    function ensureWorkspaceQueue() {
      if (!Array.isArray(state.workspaceQueue)) state.workspaceQueue = [];
      return state.workspaceQueue;
    }

    function syncWorkspaceBadge() {
      const q = ensureWorkspaceQueue();
      const pending = q.filter(t => t.status === 'pending' || t.status === 'running').length;
      const b = document.getElementById('drawerWorkspaceBadge');
      if (b) b.textContent = pending ? `${pending} run` : String(q.length);
      const qb = document.getElementById('wsQueueCountBadge');
      if (qb) qb.textContent = `${pending} pending · ${q.length} total`;
    }

    function addWorkspaceTask(text) {
      const clean = String(text || '').trim().slice(0, 220);
      if (!clean) return;
      const q = ensureWorkspaceQueue();
      q.push({ id: 'tsk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5), text: clean, status: 'pending' });
      if (q.length > 20) q.shift();
      saveState();
      renderWorkspaceUI();
    }

    function collectWorkspaceArtifacts() {
      const out = [];
      const chats = Array.isArray(state.chats) ? state.chats : [];
      chats.forEach(c => {
        (c.messages || []).forEach((m, mIdx) => {
          if (m.role !== 'ai') return;
          const code = m.htmlArtifact || extractHtmlArtifact(m.activeTabText || m.text || '');
          if (code && code.length > 40) {
            const tm = code.match(/<title>([^<]+)<\/title>/i);
            const title = tm ? tm[1].trim() : (c.title || 'HTML Artifact');
            out.push({ chatId: c.id, msgIdx: mIdx, title: title.slice(0, 44), code });
          }
        });
      });
      return out.slice(0, 20);
    }

    function renderWorkspaceUI() {
      syncWorkspaceBadge();
      const qList = document.getElementById('wsTaskQueueList');
      const q = ensureWorkspaceQueue();
      if (qList) {
        if (!q.length) {
          qList.innerHTML = `<div style="font-size:11.5px;color:var(--text-muted);padding:4px 2px;">Koi task queue mein nahi hai. Upar add karein aur Run Queue dabayein.</div>`;
        } else {
          qList.innerHTML = q.map((t, idx) => {
            const stColor = t.status === 'done' ? 'var(--green)' : t.status === 'running' ? 'var(--amber)' : 'var(--text-muted)';
            const stIcon = t.status === 'done' ? '✓' : t.status === 'running' ? '●' : '○';
            return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 9px;border-radius:10px;background:rgba(255,255,255,0.035);border:1px solid var(--border);font-size:12px;">
              <span style="color:${stColor};font-weight:700;">${stIcon}</span>
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;color:var(--text);">${escapeHtml(t.text)}</span>
              <button type="button" data-act="removeWorkspaceTask" data-arg="${idx}" style="background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:13px;">✕</button>
            </div>`;
          }).join('');
        }
      }

      const artList = document.getElementById('wsArtifactList');
      const artBadge = document.getElementById('wsArtifactCountBadge');
      const arts = collectWorkspaceArtifacts();
      if (artBadge) artBadge.textContent = `${arts.length} files`;
      if (artList) {
        if (!arts.length) {
          artList.innerHTML = `<div style="font-size:11.5px;color:var(--text-muted);padding:4px 2px;">Chat mein jo bhi HTML app/page banega, woh yahan apne aap dikhega.</div>`;
        } else {
          window._wsCachedArtifacts = arts;
          artList.innerHTML = arts.map((a, idx) => `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 9px;border-radius:10px;background:rgba(255,255,255,0.035);border:1px solid var(--border);font-size:12px;">
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;color:var(--text);">⚡ ${escapeHtml(a.title)}</span>
              <div style="display:flex;gap:5px;flex-shrink:0;">
                <button type="button" class="extracted-btn" data-act="previewWorkspaceArtifact" data-arg="${idx}">▶ Open</button>
                <button type="button" class="extracted-btn" data-act="downloadWorkspaceArtifact" data-arg="${idx}">⬇</button>
              </div>
            </div>
          `).join('');
        }
      }
    }

    window.removeWorkspaceTask = function(idx) {
      const q = ensureWorkspaceQueue();
      q.splice(idx, 1);
      saveState();
      renderWorkspaceUI();
    };

    window.previewWorkspaceArtifact = function(idx) {
      const a = (window._wsCachedArtifacts || [])[idx];
      if (!a) return;
      document.getElementById('workspaceSheet')?.classList.remove('open');
      currentPreviewHtml = a.code;
      currentPreviewFilename = a.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24) + '.html';
      previewTitle.textContent = a.title;
      previewDownloadBtn.style.display = 'inline-flex';
      resetSandboxErrors();
      previewFallbackBar.classList.remove('visible');
      previewFrame.removeAttribute('src');
      previewFrame.srcdoc = wrapHtmlWithSandboxBridge(a.code);
      previewModal.classList.add('open');
    };

    window.downloadWorkspaceArtifact = function(idx) {
      const a = (window._wsCachedArtifacts || [])[idx];
      if (!a) return;
      const fname = a.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24) + '.html';
      downloadHtmlFile(a.code, fname);
    };

    window.openWorkspaceModal = function() {
      closeDrawer();
      modeSheet.classList.remove('open');
      settingsSheet.classList.remove('open');
      sideSettingsSheet.classList.remove('open');
      document.getElementById('memoryHubSheet')?.classList.remove('open');
      document.getElementById('workflowsSheet')?.classList.remove('open');
      renderWorkspaceUI();
      document.getElementById('workspaceSheet')?.classList.add('open');
    };

    document.getElementById('closeWorkspaceSheet')?.addEventListener('click', () => {
      document.getElementById('workspaceSheet')?.classList.remove('open');
    });
    document.getElementById('workspaceSheet')?.addEventListener('click', (e) => {
      if (e.target.id === 'workspaceSheet') e.target.classList.remove('open');
    });

    document.getElementById('wsAddTaskBtn')?.addEventListener('click', () => {
      const inp = document.getElementById('wsTaskInput');
      const val = (inp?.value || '').trim();
      if (!val) return;
      addWorkspaceTask(val);
      if (inp) inp.value = '';
      showToast('Task added to queue');
    });
    document.getElementById('wsTaskInput')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('wsAddTaskBtn')?.click();
      }
    });

    document.getElementById('wsClearQueueBtn')?.addEventListener('click', () => {
      state.workspaceQueue = ensureWorkspaceQueue().filter(t => t.status !== 'done');
      saveState();
      renderWorkspaceUI();
      showToast('Completed tasks cleared');
    });

    document.getElementById('wsExportAllZipBtn')?.addEventListener('click', () => {
      const arts = collectWorkspaceArtifacts();
      if (!arts.length) return showToast('No HTML artifacts to export');
      const files = arts.map((a, i) => ({
        name: `${i + 1}-${a.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 22) || 'page'}.html`,
        content: a.code
      }));
      const blob = buildSimpleZip(files);
      triggerBlobDownload(blob, `itachi-workspace-${Date.now()}.zip`);
      showToast(`Exported ${files.length} files in ZIP`);
    });

    document.getElementById('wsRunQueueBtn')?.addEventListener('click', async () => {
      if (_wsQueueRunning || isGenerating) return showToast('Queue ya AI abhi chal raha hai');
      const q = ensureWorkspaceQueue();
      const pending = q.filter(t => t.status === 'pending');
      if (!pending.length) return showToast('Koi pending task nahi hai');

      document.getElementById('workspaceSheet')?.classList.remove('open');
      _wsQueueRunning = true;
      showToast(`Running ${pending.length} queued task(s)...`);

      try {
        for (let i = 0; i < pending.length; i++) {
          if (generationStopped) break;
          const task = pending[i];
          task.status = 'running';
          saveState();
          syncWorkspaceBadge();

          chatInput.value = task.text;
          chatInput.dispatchEvent(new Event('input'));
          await handleSend();

          task.status = generationStopped ? 'pending' : 'done';
          saveState();
          syncWorkspaceBadge();
          if (generationStopped) break;
          await new Promise(r => setTimeout(r, 350));
        }
      } finally {
        _wsQueueRunning = false;
        syncWorkspaceBadge();
        showToast('Workspace queue finished');
      }
    });

    window.__registerSyncUIHook(syncWorkspaceBadge);

    // =========================================================================
    // STEP 8: AUTONOMOUS GOAL DECOMPOSER + SCHEDULED ROUTINES
    // =========================================================================
    let _wfRoutineTimer = null;

    function ensureRoutines() {
      if (!Array.isArray(state.routines)) state.routines = [];
      return state.routines;
    }

    function renderRoutinesUI() {
      const listEl = document.getElementById('wfRoutineList');
      const badgeEl = document.getElementById('wfRoutineCountBadge');
      const list = ensureRoutines();
      if (badgeEl) badgeEl.textContent = `${list.length} active`;
      if (!listEl) return;
      if (!list.length) {
        listEl.innerHTML = `<div style="font-size:11.5px;color:var(--text-muted);padding:4px 2px;">Koi scheduled routine nahi hai.</div>`;
        return;
      }
      listEl.innerHTML = list.map((r, idx) => {
        const nextStr = new Date(r.nextRunAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 9px;border-radius:10px;background:rgba(255,255,255,0.035);border:1px solid var(--border);font-size:11.5px;">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;color:var(--text);">⏱ ${escapeHtml(r.prompt)}</span>
          <span style="color:var(--text-muted);white-space:nowrap;">${r.everyMin}m · ${nextStr}</span>
          <button type="button" data-act="deleteRoutineItem" data-arg="${idx}" style="background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:13px;">✕</button>
        </div>`;
      }).join('');
    }

    window.deleteRoutineItem = function(idx) {
      const list = ensureRoutines();
      list.splice(idx, 1);
      saveState();
      renderRoutinesUI();
      showToast('Routine removed');
    };

    function getRoutineDailyCount() {
      const today = getTodayDateStr();
      if (!state.routineUsage || state.routineUsage.date !== today) {
        state.routineUsage = { date: today, count: 0 };
      }
      return state.routineUsage;
    }

    async function sendBackgroundPromptWithoutTouchingInput(promptText) {
      const text = String(promptText || '').trim();
      if (!text || isGenerating) return;
      window._lastUserPromptForTools = text;
      let chat = getCurrentChat();
      if (!chat) {
        chat = { id: 'chat_' + Date.now(), title: text.slice(0, 32), messages: [] };
        if (state.incognito) {
          const pList = ensurePrivateChats();
          pList.unshift(chat);
          activePrivateChatId = chat.id;
          incognitoChat = chat;
        } else {
          state.chats.unshift(chat);
          state.currentChatId = chat.id;
        }
      }
      chat.messages.push({ role: 'user', text, attachments: [], tool: null });
      chat.kinds = Array.from(new Set([...(chat.kinds || []), 'auto']));
      saveState();
      renderCurrentChat();
      renderRecents();
      try {
        await executeChatTurn(chat, text, [], null);
      } catch (e) {
        console.warn('Routine run error:', e);
      }
    }

    function startRoutineWatcher() {
      if (_wfRoutineTimer) return;
      _wfRoutineTimer = setInterval(() => {
        // Never interrupt if AI is busy, queue is running, or user is typing in chat box
        if (isGenerating || _wsQueueRunning) return;
        if (chatInput && chatInput.value.trim().length > 0) return;
        const usage = getRoutineDailyCount();
        if (usage.count >= 15) return; // Daily cap (15 runs/day) to protect free API quota
        const now = Date.now();
        const list = ensureRoutines();
        const due = list.find(r => now >= r.nextRunAt);
        if (!due) return;
        const safeMin = Math.max(5, Number(due.everyMin) || 30);
        due.nextRunAt = now + (safeMin * 60000);
        usage.count += 1;
        saveState();
        renderRoutinesUI();
        if (due.notify !== false) scheduleNativeNotification('Itachi Routine', due.name || due.prompt, safeMin * 60);
        showToast(`⏱ Routine (${usage.count}/15): ${due.prompt.slice(0, 24)}`);
        sendBackgroundPromptWithoutTouchingInput(due.prompt);
      }, 15000);
    }

    document.getElementById('wfAddRoutineBtn')?.addEventListener('click', () => {
      const pInp = document.getElementById('wfRoutinePromptInput');
      const mInp = document.getElementById('wfRoutineMinInput');
      const prompt = (pInp?.value || '').trim().slice(0, 180);
      const everyMin = Math.min(1440, Math.max(5, parseInt(mInp?.value, 10) || 30));
      if (!prompt) return showToast('Routine prompt likho');
      const list = ensureRoutines();
      list.unshift({
        id: 'rtn_' + Date.now(),
        prompt,
        everyMin,
        nextRunAt: Date.now() + everyMin * 60000
      });
      if (list.length > 10) list.length = 10;
      if (pInp) pInp.value = '';
      saveState();
      renderRoutinesUI();
      startRoutineWatcher();
      showToast(`Routine set (every ${everyMin} min)`);
    });

    const _origOpenWfModal = window.openWorkflowsModal;
    window.openWorkflowsModal = function() {
      _origOpenWfModal();
      renderRoutinesUI();
    };

    document.getElementById('wsDecomposeBtn')?.addEventListener('click', async () => {
      const inp = document.getElementById('wsGoalInput');
      const btn = document.getElementById('wsDecomposeBtn');
      const goal = (inp?.value || '').trim();
      if (!goal) return showToast('Pehle goal likho');
      const slots = getConnectedSlots();
      if (!slots.length) {
        // Offline fallback decomposition if no API key connected
        [
          `${goal} — step 1: overview aur main points`,
          `${goal} — step 2: detailed plan aur examples`,
          `${goal} — step 3: final summary aur checklist`
        ].forEach(addWorkspaceTask);
        if (inp) inp.value = '';
        return showToast('3 sub-tasks added (offline plan)');
      }

      btn.disabled = true;
      btn.textContent = '...';
      try {
        const res = await callSlot(
          slots[0],
          [{ role: 'user', text: `Break this goal into 3 to 5 clear, actionable sub-tasks. Reply ONLY with a numbered list (one task per line, no intro/outro): ${goal}` }],
          [],
          'You are an autonomous task planner. Output only 3 to 5 short actionable sub-tasks, one per line.',
          false,
          true
        );
        const lines = String(res?.text || '')
          .split('\n')
          .map(l => l.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, '').trim())
          .filter(l => l.length >= 4)
          .slice(0, 5);

        if (lines.length) {
          lines.forEach(addWorkspaceTask);
          if (inp) inp.value = '';
          showToast(`${lines.length} sub-tasks added to queue`);
        } else {
          addWorkspaceTask(goal);
          showToast('Task added to queue');
        }
      } catch {
        addWorkspaceTask(goal);
        showToast('API busy — added goal directly to queue');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Auto-Plan';
      }
    });

    startRoutineWatcher();

    // =========================================================================
    // STEP 9: LIVE SANDBOX SELF-DEBUGGER + ONE-TAP AI AUTO-FIX
    // =========================================================================
    let _sandboxErrors = [];

    function resetSandboxErrors() {
      _sandboxErrors = [];
      const bar = document.getElementById('sandboxDebugBar');
      if (bar) bar.classList.remove('visible');
    }

    function wrapHtmlWithSandboxBridge(rawHtml) {
      const code = String(rawHtml || '');
      const bridge = `<script>(function(){function sendErr(m,l){try{parent.postMessage({type:'itachi_sandbox_error',message:String(m||'Runtime error'),line:l||''},'*');}catch (__e) { __itachiSilent(__e); }}window.addEventListener('error',function(e){sendErr(e.message||(e.error&&e.error.message)||'Script error',e.lineno||'');});window.addEventListener('unhandledrejection',function(e){var r=e.reason;sendErr((r&&r.message)?r.message:String(r||'Promise rejection'),'');});})();<\/script>`;
      if (/<head[^>]*>/i.test(code)) {
        return code.replace(/<head[^>]*>/i, (m) => m + bridge);
      }
      return bridge + code;
    }

    window.addEventListener('message', (ev) => {
      const data = ev && ev.data;
      if (!data || data.type !== 'itachi_sandbox_error') return;
      if (!previewModal.classList.contains('open') || !currentPreviewHtml) return;
      const errLine = data.line ? ` (Line ${data.line})` : '';
      const msg = `${String(data.message || 'Runtime error').slice(0, 140)}${errLine}`;
      if (!_sandboxErrors.includes(msg)) _sandboxErrors.push(msg);
      const bar = document.getElementById('sandboxDebugBar');
      const txt = document.getElementById('sandboxDebugText');
      if (txt) txt.textContent = `⚠ ${_sandboxErrors.length} error(s): ${_sandboxErrors[0]}`;
      if (bar) bar.classList.add('visible');
    });

    document.getElementById('sandboxDismissBtn')?.addEventListener('click', () => {
      document.getElementById('sandboxDebugBar')?.classList.remove('visible');
    });

    document.getElementById('sandboxAutoFixBtn')?.addEventListener('click', () => {
      if (!currentPreviewHtml || !_sandboxErrors.length) return;
      const errSummary = _sandboxErrors.slice(0, 3).join(' | ');
      const fullCode = currentPreviewHtml;
      resetSandboxErrors();
      previewModal.classList.remove('open');
      previewFrame.srcdoc = '';
      if (fullCode.length <= 16000) {
        setToolMode('html');
        chatInput.value = `Fix these runtime error(s) in my HTML app and output the complete fixed single-file HTML:\nErrors: ${errSummary}\n\nCode:\n\`\`\`html\n${fullCode}\n\`\`\``;
      } else {
        // Large app (>16k chars): never ask for a full rewrite from a truncated snippet!
        const scriptMatch = fullCode.match(/<script[^>]*>([\s\S]*?)<\/script>/i);
        const scriptPart = scriptMatch ? scriptMatch[0].slice(-9000) : fullCode.slice(-9000);
        chatInput.value = `My HTML app is large (${fullCode.length} chars) so do NOT rewrite the whole file. Give me ONLY the exact targeted JS/HTML patch to fix these runtime error(s):\nErrors: ${errSummary}\n\nRelevant script section:\n\`\`\`html\n${scriptPart}\n\`\`\``;
      }
      chatInput.dispatchEvent(new Event('input'));
      showToast('Sending error to AI for Auto-Fix...');
      handleSend();
    });

    // =========================================================================
    // V114: AUTONOMOUS CONTROL CENTER
    // =========================================================================
    function renderControlCenterUI() {
      const connected = getConnectedSlots();
      const mems = ensureMemories();
      const tempNotes = Array.isArray(window._nexaTempNotes) ? window._nexaTempNotes : [];
      const queue = ensureWorkspaceQueue();
      const pendingTasks = queue.filter(t => t.status === 'pending' || t.status === 'running').length;
      const arts = collectWorkspaceArtifacts();
      const routines = ensureRoutines();
      const logs = Array.isArray(window._nexaTaskLog) ? window._nexaTaskLog : [];

      const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
      setTxt('ccStatApis', `${connected.length}/${state.slots.length} APIs`);
      setTxt('ccStatMode', `Mode: ${state.mode || 'auto-fallback'}`);
      setTxt('ccStatMemory', `${mems.length} Memories`);
      setTxt('ccStatNotes', `${tempNotes.length} session note(s)`);
      setTxt('ccStatQueue', `${pendingTasks} Pending (${queue.length})`);
      setTxt('ccStatArtifacts', `${arts.length} HTML artifact(s)`);
      setTxt('ccStatRoutines', `${routines.length} Routine(s)`);
      setTxt('ccStatVerified', `${logs.length} verified run(s)`);

      const hb = document.getElementById('ccHealthBadge');
      if (hb) {
        if (isGenerating || _wsQueueRunning) {
          hb.textContent = 'Agent Running';
          hb.style.color = 'var(--amber)';
        } else if (connected.length === 0) {
          hb.textContent = 'Add API Key';
          hb.style.color = 'var(--amber)';
        } else {
          hb.textContent = 'All Systems Ready';
          hb.style.color = 'var(--green)';
        }
      }
    }

    window.openControlCenterModal = function() {
      closeDrawer();
      modeSheet.classList.remove('open');
      settingsSheet.classList.remove('open');
      sideSettingsSheet.classList.remove('open');
      document.getElementById('memoryHubSheet')?.classList.remove('open');
      document.getElementById('workflowsSheet')?.classList.remove('open');
      document.getElementById('workspaceSheet')?.classList.remove('open');
      renderControlCenterUI();
      document.getElementById('controlCenterSheet')?.classList.add('open');
    };

    document.getElementById('closeControlCenterSheet')?.addEventListener('click', () => {
      document.getElementById('controlCenterSheet')?.classList.remove('open');
    });
    document.getElementById('controlCenterSheet')?.addEventListener('click', (e) => {
      if (e.target.id === 'controlCenterSheet') e.target.classList.remove('open');
    });

    document.getElementById('ccCardApis')?.addEventListener('click', () => {
      document.getElementById('controlCenterSheet')?.classList.remove('open');
      openSettingsModal(0);
    });
    document.getElementById('ccCardMemory')?.addEventListener('click', () => {
      document.getElementById('controlCenterSheet')?.classList.remove('open');
      openMemoryHubModal();
    });
    document.getElementById('ccCardQueue')?.addEventListener('click', () => {
      document.getElementById('controlCenterSheet')?.classList.remove('open');
      openWorkspaceModal();
    });
    document.getElementById('ccCardRoutines')?.addEventListener('click', () => {
      document.getElementById('controlCenterSheet')?.classList.remove('open');
      openWorkflowsModal();
    });

    document.getElementById('ccExportFullBtn')?.addEventListener('click', () => {
      runExportBackup();
    });
    document.getElementById('ccImportFullBtn')?.addEventListener('click', () => {
      document.getElementById('restoreBackupInput')?.click();
    });

    document.getElementById('ccRunQueueQuickBtn')?.addEventListener('click', () => {
      document.getElementById('controlCenterSheet')?.classList.remove('open');
      document.getElementById('wsRunQueueBtn')?.click();
    });

    document.getElementById('ccStopAllBtn')?.addEventListener('click', () => {
      if (isGenerating) stopGeneration();
      stopAllSpeech();
      _wsQueueRunning = false;
      _itachiAlarms = [];
      renderControlCenterUI();
      showToast('All active tasks, voice & alarms stopped');
    });

    // =========================================================================
    // V114: SMART TOOL GATE + NATIVE BRIDGE + AES-GCM KEYS + SELF-TEST
    // =========================================================================
    function shouldIncludeToolsPrompt() {
      const t = String(window._lastUserPromptForTools || '').toLowerCase();
      if (!t) return false;
      const hasKeyword = /(alarm|अलार्म|yaad|याद|remember|memory|note|नोट|time|samay|waqt|समय|baje|बजे|calc|calculate|hisab|hisaab|ganit|हिसाब|math|kitna hota|task|queue|टास्क|https?:\/\/|website|url|link|click|scroll|screenshot|render|form|button)/i.test(t);
      const hasMathExpr = /\d+\s*[+\-*\/^%]\s*\d+/.test(t);
      return hasKeyword || hasMathExpr;
    }

    // Native APK Bridge (works with native-bridge.js / Android WebView if present)
    function scheduleNativeNotification(title, body, delaySeconds = 10) {
      try {
        const sec = Math.max(1, Math.round(Number(delaySeconds) || 10));
        if (window.NativeBridge && typeof window.NativeBridge.scheduleNotification === 'function') {
          window.NativeBridge.scheduleNotification(String(title || 'Itachi'), String(body || ''), sec);
          return true;
        }
        if (window.Android && typeof window.Android.scheduleAlarm === 'function') {
          window.Android.scheduleAlarm(String(title || 'Itachi'), String(body || ''), sec);
          return true;
        }
        if ('Notification' in window && Notification.permission === 'granted') {
          setTimeout(() => {
            try { new Notification(String(title || 'Itachi'), { body: String(body || '') }); } catch (__e) { __itachiSilent(__e); }
          }, sec * 1000);
          return true;
        }
      } catch (__e) { __itachiSilent(__e); }
      return false;
    }

    // AES-GCM Passcode Encryption for API Keys + Worker URL/Secret + 24-Hour Unlock Grant
    const ENC_KEYS_STORAGE = 'nexa_enc_keys_v1';
    const UNLOCK_GRANT_KEY = 'nexa_unlock_grant_v1';
    const UNLOCK_TTL_MS = 24 * 60 * 60 * 1000; // 1 full day (24h)
    let _activeSessionPin = '';

    function saveUnlockGrant24h(pin) {
      if (!pin) return;
      try {
        localStorage.setItem(UNLOCK_GRANT_KEY, JSON.stringify({
          exp: Date.now() + UNLOCK_TTL_MS,
          p: btoa(unescape(encodeURIComponent(String(pin))))
        }));
      } catch (__e) { __itachiSilent(__e); }
    }
    function clearUnlockGrant24h() {
      try { localStorage.removeItem(UNLOCK_GRANT_KEY); } catch (__e) { __itachiSilent(__e); }
    }
    function readValidUnlockGrantPin() {
      try {
        const raw = localStorage.getItem(UNLOCK_GRANT_KEY);
        if (!raw) return '';
        const obj = JSON.parse(raw);
        if (!obj || !obj.exp || Date.now() > obj.exp || !obj.p) {
          localStorage.removeItem(UNLOCK_GRANT_KEY);
          return '';
        }
        return decodeURIComponent(escape(atob(obj.p)));
      } catch { return ''; }
    }

    async function deriveAesKeyFromPin(pin, saltBytes) {
      const enc = new TextEncoder();
      const baseKey = await crypto.subtle.importKey('raw', enc.encode(String(pin)), 'PBKDF2', false, ['deriveKey']);
      return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: saltBytes, iterations: 60000, hash: 'SHA-256' },
        baseKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
      );
    }

    async function encryptApiKeysWithPin(pin) {
      if (!window.crypto || !crypto.subtle || !pin) return false;
      try {
        const keyMap = {};
        (state.slots || []).forEach(s => { if (s && s.apiKey) keyMap[s.id] = s.apiKey; });
        const bundle = {
          slots: keyMap,
          workerUrl: _customWorkerUrl || '',
          workerToken: _customWorkerToken || ''
        };
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const aesKey = await deriveAesKeyFromPin(pin, salt);
        const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, new TextEncoder().encode(JSON.stringify(bundle)));
        const toB64 = (u8) => btoa(String.fromCharCode(...u8));
        localStorage.setItem(ENC_KEYS_STORAGE, JSON.stringify({
          v: 2,
          salt: toB64(salt),
          iv: toB64(iv),
          data: toB64(new Uint8Array(cipher))
        }));
        // Scrub plaintext worker keys when passcode lock is active so they stay locked
        try { localStorage.removeItem(WORKER_PROXY_KEY); localStorage.removeItem(WORKER_TOKEN_KEY); } catch (_) {}
        _activeSessionPin = pin;
        saveUnlockGrant24h(pin);
        return true;
      } catch {
        return false;
      }
    }

    async function decryptApiKeysWithPin(pin) {
      if (!window.crypto || !crypto.subtle || !pin) return false;
      try {
        const raw = localStorage.getItem(ENC_KEYS_STORAGE);
        if (!raw) return false;
        const obj = JSON.parse(raw);
        const fromB64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
        const aesKey = await deriveAesKeyFromPin(pin, fromB64(obj.salt));
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(obj.iv) }, aesKey, fromB64(obj.data));
        const parsed = JSON.parse(new TextDecoder().decode(plain));
        const keyMap = (parsed && parsed.slots) ? parsed.slots : parsed;
        (state.slots || []).forEach(s => { if (s && keyMap && keyMap[s.id]) s.apiKey = keyMap[s.id]; });
        if (parsed && typeof parsed.workerUrl === 'string' && parsed.workerUrl) {
          _customWorkerUrl = normalizeWorkerUrlInput(parsed.workerUrl);
        }
        if (parsed && typeof parsed.workerToken === 'string') {
          _customWorkerToken = parsed.workerToken;
        }
        _activeSessionPin = pin;
        saveUnlockGrant24h(pin);
        syncWorkerInputsUI();
        return true;
      } catch {
        return false;
      }
    }

    // Hook saveState so when passcode lock is ON, plaintext keys/worker are scrubbed from localStorage & encrypted copy is updated
    window.__registerSaveStateHook({
      before() {
        if (hasPasscodeLock() && _activeSessionPin) {
          encryptApiKeysWithPin(_activeSessionPin);
          const backupKeys = (state.slots || []).map(s => s.apiKey);
          (state.slots || []).forEach(s => { s.apiKey = ''; });
          return () => { (state.slots || []).forEach((s, i) => { s.apiKey = backupKeys[i] || ''; }); };
        }
      }
    });

    // Auto-unlock for 24h (1 day) on reload if a valid grant exists
    (async function autoUnlock24hIfValid() {
      try {
        if (!hasPasscodeLock()) return;
        const grantPin = readValidUnlockGrantPin();
        if (!grantPin) return;
        _keysUnlockedThisSession = true;
        if (typeof _privateVaultUnlockedThisSession !== 'undefined') _privateVaultUnlockedThisSession = true;
        if (localStorage.getItem(ENC_KEYS_STORAGE)) {
          await decryptApiKeysWithPin(grantPin);
        }
        if (typeof syncUI === 'function') syncUI();
        if (typeof renderApiSheet === 'function') renderApiSheet();
        if (typeof syncLockUI === 'function') syncLockUI();
      } catch (__e) { __itachiSilent(__e); }
    })();

    // Hook unlock & set-passcode buttons to trigger AES-GCM decrypt/encrypt
    document.getElementById('confirmUnlockBtn')?.addEventListener('click', async () => {
      const pin = (document.getElementById('unlockPasscodeInput')?.value || '').trim();
      if (!pin) return;
      if (localStorage.getItem(ENC_KEYS_STORAGE)) {
        const ok = await decryptApiKeysWithPin(pin);
        if (ok) { syncUI(); renderApiSheet(); }
      } else {
        // Auto-migrate existing plaintext keys into AES-GCM encrypted storage on first unlock
        setTimeout(async () => {
          if (_keysUnlockedThisSession) {
            const migrated = await encryptApiKeysWithPin(pin);
            if (migrated) {
              saveState();
              showToast('API keys auto-encrypted with passcode');
            }
          }
        }, 200);
      }
    });
    document.getElementById('savePasscodeBtn')?.addEventListener('click', async () => {
      const pin = (document.getElementById('sidePasscodeInput')?.value || '').trim();
      if (pin.length >= 4) {
        setTimeout(() => { encryptApiKeysWithPin(pin); }, 250);
      }
    });

    // In-App Self-Test Runner (PASS / FAIL diagnostics right on phone)
    window.runInAppSelfTest = async function() {
      const results = [];
      const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail });

      // 1. Tool runner: calculate
      const c1 = await runToolCall({ name: 'calculate', args: { expr: '(12*5)+8' } });
      check('Tool: calculate', c1.ok && String(c1.data || '').includes('68'), c1.data || c1.msg);

      // 2. Tool runner: temp note save & recall
      const n1 = await runToolCall({ name: 'save_temp_note', args: { text: '__selftest_note__' } });
      const n2 = await runToolCall({ name: 'recall_notes', args: { query: 'selftest' } });
      window._nexaTempNotes = (window._nexaTempNotes || []).filter(x => x.text !== '__selftest_note__');
      check('Tool: temp notes', n1.ok && n2.ok && String(n2.data || '').includes('__selftest_note__'), 'save + recall');

      // 3. Tool runner: URL safety guard (blocks localhost)
      const u1 = await runToolCall({ name: 'web_fetch', args: { url: 'http://localhost:8080/test' } });
      check('Safety: localhost blocked', !u1.ok && /not allowed/i.test(u1.msg || ''), u1.msg);

      // 4. Tool runner: get_time
      const t1 = await runToolCall({ name: 'get_time', args: {} });
      check('Tool: get_time (IST)', t1.ok && /IST/i.test(t1.data || ''), t1.msg);

      // 5. Retry classifier check
      check('Retry: transient error', isTransientError('HTTP 503 network timeout'), '503/timeout -> retry');
      check('Retry: auth error skip', !isTransientError('Invalid API Key (401)'), '401 -> no retry');

      // 6. Smart Tool Prompt Gating (including Roman Hinglish + Math)
      window._lastUserPromptForTools = 'Hello bhai';
      const gateOff = !shouldIncludeToolsPrompt();
      window._lastUserPromptForTools = 'abhi kya samay hai';
      const gateSamay = shouldIncludeToolsPrompt();
      window._lastUserPromptForTools = '25*4 kitna hota hai';
      const gateMath = shouldIncludeToolsPrompt();
      window._lastUserPromptForTools = 'hisab lagao';
      const gateHisab = shouldIncludeToolsPrompt();
      window._lastUserPromptForTools = '';
      check('Tool Gate (Hinglish + Math)', gateOff && gateSamay && gateMath && gateHisab, 'samay / hisab / 25*4 OK');

      // 6B. Post-download magic-bytes check (%PDF vs HTML)
      const pdfOk = await verifyDownloadedBlob(new Blob(['%PDF-1.4 sample content...'.repeat(40)]), 'notes.pdf');
      const pdfFake = await verifyDownloadedBlob(new Blob(['<!DOCTYPE html><html>Error</html>'.repeat(40)]), 'notes.pdf');
      check('Download Verification (%PDF)', pdfOk.ok && !pdfFake.ok, 'blocks fake HTML disguised as PDF');

      // 7. Native bridge & Crypto availability
      check('AES-GCM Crypto Ready', !!(window.crypto && crypto.subtle), window.crypto?.subtle ? 'WebCrypto OK' : 'Unavailable');
      check('Native Bridge (optional)', true, (window.NativeBridge || window.Android) ? 'APK Connected' : 'Browser Mode - fallback is OK');

      const passCount = results.filter(r => r.ok).length;
      let ov = document.getElementById('selfTestOverlay');
      if (!ov) {
        ov = document.createElement('div');
        ov.id = 'selfTestOverlay';
        ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.72);display:flex;align-items:flex-end;justify-content:center;padding:10px;';
        ov.innerHTML = `
          <div style="width:100%;max-width:520px;max-height:82vh;display:flex;flex-direction:column;background:var(--bg-elevated);border:1px solid var(--border-strong);border-radius:22px;color:var(--text);overflow:hidden;">
            <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid var(--border);">
              <strong id="stTitle" style="font-size:15px;">Self-Test Results</strong>
              <button type="button" id="stCloseBtn" class="quick-chip" style="padding:5px 11px;">✕</button>
            </div>
            <div id="stBody" style="padding:12px 16px 20px;overflow-y:auto;display:flex;flex-direction:column;gap:7px;"></div>
          </div>`;
        document.body.appendChild(ov);
        ov.querySelector('#stCloseBtn').addEventListener('click', () => { ov.style.display = 'none'; });
        ov.addEventListener('click', (e) => { if (e.target === ov) ov.style.display = 'none'; });
      }
      ov.querySelector('#stTitle').textContent = `Self-Test · ${passCount}/${results.length} PASS`;
      ov.querySelector('#stBody').innerHTML = results.map(r => `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 11px;border-radius:11px;background:rgba(255,255,255,0.035);border:1px solid var(--border);font-size:12.5px;">
          <div style="min-width:0;">
            <div style="font-weight:600;color:var(--text);">${escapeHtml(r.name)}</div>
            <div style="font-size:11px;color:var(--text-muted);">${escapeHtml(r.detail)}</div>
          </div>
          <span style="font-size:11px;font-weight:700;padding:3px 9px;border-radius:999px;background:${r.ok ? 'rgba(52,211,153,0.14)' : 'rgba(248,113,113,0.14)'};color:${r.ok ? 'var(--green)' : 'var(--red)'};">${r.ok ? 'PASS' : 'FAIL'}</span>
        </div>
      `).join('');
      ov.style.display = 'flex';
    };

    document.getElementById('qbSelfTestBtn')?.addEventListener('click', () => window.runInAppSelfTest());

    // =========================================================================
    // STEP 11: DOWNLOAD MAGIC-BYTES VERIFIER + NATIVE DOWNLOAD MANAGER + DRM GUARD
    // =========================================================================
    function isRestrictedMediaDomain(rawUrl) {
      try {
        const h = new URL(String(rawUrl || '')).hostname.toLowerCase();
        return /(youtube\.com|youtu\.be|netflix\.com|primevideo\.com|hotstar\.com|disneyplus\.com|jiocinema\.com|sonyliv\.com|zee5\.com|spotify\.com|crunchyroll\.com)/i.test(h);
      } catch {
        return false;
      }
    }

    function tryNativeDownloadManager(url, filename = 'itachi-file') {
      try {
        if (isRestrictedMediaDomain(url)) return false;
        if (window.NativeBridge && typeof window.NativeBridge.downloadFile === 'function') {
          window.NativeBridge.downloadFile(String(url), String(filename));
          return true;
        }
        if (window.Android && typeof window.Android.downloadFile === 'function') {
          window.Android.downloadFile(String(url), String(filename));
          return true;
        }
      } catch (__e) { __itachiSilent(__e); }
      return false;
    }

    async function verifyDownloadedBlob(blob, filename = '') {
      if (!blob || blob.size < 256) return { ok: false, reason: 'File too small or empty' };
      try {
        const buf = await blob.slice(0, 32).arrayBuffer();
        const bytes = new Uint8Array(buf);
        const ascii = Array.from(bytes).map(b => (b >= 32 && b <= 126) ? String.fromCharCode(b) : '.').join('');
        const lowerName = String(filename || '').toLowerCase();

        // Reject HTML error pages disguised as binary downloads
        if (/^\s*(<!doctype|<html|<head|<script)/i.test(ascii) && !/\.(html?|txt|md|svg)$/i.test(lowerName)) {
          return { ok: false, reason: 'HTML error page received instead of file' };
        }
        if (lowerName.endsWith('.pdf') && !ascii.startsWith('%PDF')) {
          return { ok: false, reason: 'Invalid PDF header (missing %PDF)' };
        }
        if (lowerName.endsWith('.zip') && !(bytes[0] === 0x50 && bytes[1] === 0x4B)) {
          return { ok: false, reason: 'Invalid ZIP header (missing PK)' };
        }
        if (lowerName.endsWith('.mp4') && !ascii.includes('ftyp')) {
          return { ok: false, reason: 'Invalid MP4 header (missing ftyp)' };
        }
        return { ok: true, size: blob.size };
      } catch {
        return { ok: blob.size > 1024, size: blob.size };
      }
    }

    // Init
    initPwaSupport();
    syncPasscodeUI();
    syncUI();
    renderRecents();
    renderCurrentChat();
    updateActionButton();
