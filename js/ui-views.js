(function(){try{
  // 1) Offline indicator
  var n=document.getElementById('upg1Net');
  function net(){n.classList.toggle('show',!navigator.onLine)}
  addEventListener('online',net);addEventListener('offline',net);net();
  // 2) Chat search in sidebar recents
  var list=document.getElementById('recentsList');
  if(list&&!document.getElementById('upg1Search')){
    var q=document.createElement('input');q.id='upg1Search';q.type='search';q.placeholder='🔍 Chats mein dhundho…';
    list.parentNode.insertBefore(q,list);
    function filt(){var v=q.value.trim().toLowerCase();
      list.querySelectorAll('.recent-row').forEach(function(r){r.style.display=(!v||r.textContent.toLowerCase().indexOf(v)>-1)?'':'none'})}
    q.addEventListener('input',filt);
    new MutationObserver(filt).observe(list,{childList:true});
  }
  // 3) Export all chats (JSON backup of readable chats)
  window.itachiExportChats=function(){try{
    var data=(typeof state!=='undefined'&&state.chats)?state.chats:[];
    var b=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    var a=document.createElement('a');a.href=URL.createObjectURL(b);
    a.download='itachi-chats-'+new Date().toISOString().slice(0,10)+'.json';a.click();
  }catch(e){alert('Export fail: '+e.message)}};
  if(list){var eb=document.createElement('button');eb.type='button';eb.textContent='⬇ Export chats';
    eb.style.cssText='margin:2px 12px 8px;padding:7px 12px;border-radius:10px;border:1px solid var(--border);background:var(--bg-card);color:var(--text-sec);font:600 12px var(--font-sans);cursor:pointer';
    eb.onclick=window.itachiExportChats;list.parentNode.insertBefore(eb,list.nextSibling)}
}catch(e){console.warn('upg1',e)}})();

(function(){
  var NM={deep:'Gehri soch',logic:'Logic',multi:'Multi-step',reflect:'Self-reflection',critic:'Critical thinking',causal:'Karan-parinam',plan:'Planning',solve:'Problem solving',retrieve:'Knowledge retrieval',context:'Context',uncertain:'Uncertainty',feedback:'Feedback seekhna'};
  function col(p){return p>=80?'#34d399':p>=50?'#fbbf24':'#f87171'}
  window.__upgBoard=function(res,final){
    var t=document.getElementById('reTable'); if(!t||!res||!res.length)return;
    var b=document.getElementById('reBoard');
    if(!b){b=document.createElement('div');b.id='reBoard';b.style.cssText='margin:10px 0;padding:12px;border-radius:14px;background:var(--bg-card);border:1px solid var(--border)';t.parentNode.insertBefore(b,t)}
    var K=0,R=0,V=0,weak=null,nm=!!(res[0]&&res[0].noModel);
    var rows=res.map(function(r){K+=r.k;R+=r.raw;V+=r.ver;
      var mp=r.k?Math.round(100*r.raw/r.k):0,vp=r.k?Math.round(100*r.ver/r.k):0;
      if(!weak||vp<weak.vp)weak={c:r.c,vp:vp};
      return '<div style="margin:7px 0"><div style="display:flex;justify-content:space-between;font:600 12px var(--font-sans);color:var(--text-sec)"><span>'+(NM[r.c]||r.c)+'</span><span style="color:'+col(vp)+'">'+vp+'%</span></div>'+
      '<div style="position:relative;height:8px;border-radius:6px;background:rgba(255,255,255,.07);overflow:hidden"><div style="position:absolute;inset:0 auto 0 0;width:'+vp+'%;background:'+col(vp)+';opacity:.45"></div><div style="position:absolute;inset:0 auto 0 0;width:'+mp+'%;background:'+col(vp)+'"></div></div></div>'}).join('');
    var op=K?Math.round(100*V/K):0,om=K?Math.round(100*R/K):0;
    b.innerHTML='<div style="display:flex;align-items:baseline;justify-content:space-between"><div style="font:700 13px var(--font-sans)">🎯 Skill Scoreboard'+(final?'':' <span style="color:var(--text-muted);font-weight:500">(chal raha hai…)</span>')+'</div><div style="text-align:right"><div style="font:700 26px var(--font-display);color:'+col(nm?op:om)+'">'+(nm?op:om)+'%</div><div style="font:500 10px var(--font-sans);color:var(--text-muted)">'+(nm?'sirf calculator/rules':'sirf model')+'</div></div></div>'+
    '<div style="font:500 11px var(--font-sans);color:var(--text-muted)">'+(nm?'Bar = calculator/rules ('+op+'%)':'Dark bar = sirf model · halka bar = model + verifier ('+op+'%)')+'</div>'+(nm?'<div style="margin-top:8px;font:500 12px var(--font-sans);color:#fbbf24">ℹ Koi model load nahi hai. Ye score app ke likhe hue niyamon ka hai, model ki samajh ka nahi.</div>':om<10&&final?'<div style="margin-top:8px;padding:9px 11px;border-radius:10px;background:rgba(251,191,36,.1);border:1px solid rgba(251,191,36,.3);font:500 12px var(--font-sans);color:#fbbf24">ℹ Neural model ne abhi lagbhag kuch nahi seekha '+op+'% score verifier ka hai. Colab par train karke import karo.</div>':'')+rows+
    (weak&&final?'<div style="margin-top:10px;padding:9px 11px;border-radius:10px;background:rgba(248,113,113,.1);border:1px solid rgba(248,113,113,.3);font:500 12px var(--font-sans);color:#fca5a5">⚠ Sabse kamzor: <b>'+(NM[weak.c]||weak.c)+'</b> ('+weak.vp+'%) — agli Colab training mein is skill ka data badhao.</div>':'');
  };
})();

(function(){try{
  var KEY='itachi_feedback_v1';
  function load(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return[]}}
  function save(a){try{localStorage.setItem(KEY,JSON.stringify(a.slice(-300)))}catch (__e) { __itachiSilent(__e); }}
  function txt(r){return (r.innerText||'').replace(/[\u{1F44D}\u{1F44E}]/gu,'').trim()}
  function attach(row){
    if(row.querySelector('[data-upg3]'))return;
    var box=document.createElement('div');box.setAttribute('data-upg3','1');
    box.style.cssText='display:flex;gap:6px;margin-top:6px';
    ['\u{1F44D}','\u{1F44E}'].forEach(function(e,i){
      var b=document.createElement('button');b.type='button';b.textContent=e;
      b.style.cssText='padding:3px 9px;border-radius:9px;border:1px solid var(--border);background:transparent;color:var(--text-sec);cursor:pointer;font-size:13px';
      b.onclick=function(){
        var p=row.previousElementSibling;while(p&&p.classList.contains('ai'))p=p.previousElementSibling;
        var a=load();a.push({ts:Date.now(),label:i?'bad':'good',prompt:p?txt(p).slice(0,800):'',reply:txt(row).slice(0,1500)});save(a);
        box.querySelectorAll('button').forEach(function(x){x.disabled=true;x.style.opacity='.35'});
        b.style.opacity='1';b.style.background='var(--accent-soft)';
      };box.appendChild(b)});
    row.appendChild(box)}
  function scan(){document.querySelectorAll('.msg-row.ai:not([data-upg3-done])').forEach(function(r){r.setAttribute('data-upg3-done','1');attach(r);})}
  var cl=document.getElementById('chatList');
  if(cl){new MutationObserver(function(muts){var hit=false;for(var i=0;i<muts.length;i++){if(muts[i].addedNodes&&muts[i].addedNodes.length){hit=true;break;}}if(!hit)return;clearTimeout(scan._t);scan._t=setTimeout(scan,250)}).observe(cl,{childList:true});scan()}
  window.itachiExportFeedback=function(){
    var a=load();if(!a.length){alert('Abhi koi feedback nahi hai');return}
    var t=a.map(function(x){return JSON.stringify({prompt:x.prompt,reply:x.reply,label:x.label})}).join('\n');
    var l=document.createElement('a');l.href=URL.createObjectURL(new Blob([t],{type:'application/jsonl'}));
    l.download='itachi-feedback-'+new Date().toISOString().slice(0,10)+'.jsonl';l.click()};
  var list=document.getElementById('recentsList');
  if(list&&list.nextSibling){var fb=document.createElement('button');fb.type='button';fb.textContent='\u2B07 Feedback (training)';
    fb.style.cssText='margin:2px 12px 8px;padding:7px 12px;border-radius:10px;border:1px solid var(--border);background:var(--bg-card);color:var(--text-sec);font:600 12px var(--font-sans);cursor:pointer';
    fb.onclick=window.itachiExportFeedback;list.parentNode.insertBefore(fb,list.nextSibling.nextSibling)}
}catch(e){console.warn('upg3',e)}})();

(function(){try{
  /* ---------- Math-lite: $..$ , \(..\) , \[..\] -> readable unicode ---------- */
  var SYM={'\\times':'×','\\div':'÷','\\pi':'π','\\theta':'θ','\\alpha':'α','\\beta':'β','\\lambda':'λ','\\le':'≤','\\ge':'≥','\\neq':'≠','\\approx':'≈','\\cdot':'·','\\pm':'±','\\infty':'∞','\\rightarrow':'→','\\Rightarrow':'⇒','\\sum':'Σ','\\sqrt':'√','\\degree':'°'};
  var SUP={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','n':'ⁿ','+':'⁺','-':'⁻'};
  function sup(t){return t.split('').map(function(c){return SUP[c]||c}).join('')}
  function conv(s){
    s=s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g,'($1)⁄($2)');
    s=s.replace(/\\sqrt\{([^{}]+)\}/g,'√($1)');
    s=s.replace(/\^\{([0-9n+\-]+)\}/g,function(_,a){return sup(a)}).replace(/\^([0-9n])/g,function(_,a){return sup(a)});
    s=s.replace(/\\[a-zA-Z]+/g,function(m){return SYM[m]||m});
    return s.replace(/[{}]/g,'');
  }
  window.__upgConv=conv;
  var RX=/\$([^$\n]{1,200})\$|\\\(([^\n]{1,200}?)\\\)|\\\[([^\n]{1,200}?)\\\]/g;
  function math(root){
    var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),n,list=[];
    while((n=w.nextNode())){
      if(n.nodeValue.indexOf('\\')<0&&n.nodeValue.indexOf('$')<0)continue;
      if(n.parentNode&&n.parentNode.closest&&n.parentNode.closest('pre,code,textarea'))continue;
      list.push(n)}
    list.forEach(function(t){var v=t.nodeValue,o=v.replace(RX,function(_,a,b,c){return conv(a||b||c||'')});if(o!==v)t.nodeValue=o});
  }
  var cl=document.getElementById('chatList');
  if(cl){var tm;new MutationObserver(function(muts){var hit=false;for(var i=0;i<muts.length;i++){if(muts[i].addedNodes&&muts[i].addedNodes.length){hit=true;break;}}if(!hit)return;clearTimeout(tm);tm=setTimeout(function(){var rows=cl.querySelectorAll('.msg-row.ai:not([data-upg4m])');rows.forEach(function(r){math(r);if(r.querySelector('.ai-action-bar'))r.setAttribute('data-upg4m','1');});},320)}).observe(cl,{childList:true});cl.querySelectorAll('.msg-row.ai').forEach(function(r){math(r);if(r.querySelector('.ai-action-bar'))r.setAttribute('data-upg4m','1');});}

  /* ---------- Pin chats (sidebar recents) ---------- */
  var PK='itachi_pins_v1',list=document.getElementById('recentsList');
  function pins(){try{return JSON.parse(localStorage.getItem(PK)||'[]')}catch(e){return[]}}
  function setPins(a){try{localStorage.setItem(PK,JSON.stringify(a))}catch (__e) { __itachiSilent(__e); }}
  if(list){
    var busy=false,mo,t2;
    function key(r){return r.getAttribute('data-upg4k')||r.textContent.replace(/📌/g,'').trim().slice(0,80)}
    function apply(){
      if(busy)return;busy=true;mo.disconnect();
      try{
        var P=pins(),rows=[].slice.call(list.querySelectorAll('.recent-row'));
        rows.forEach(function(r){
          if(!r.getAttribute('data-upg4k'))r.setAttribute('data-upg4k',key(r));
          var b=r.querySelector('[data-upg4]');
          if(!b){b=document.createElement('button');b.setAttribute('data-upg4','1');b.type='button';b.title='Pin / Unpin';b.textContent='📌';
            b.style.cssText='border:0;background:transparent;font-size:12px;cursor:pointer;padding:0 4px';
            b.onclick=function(e){e.stopPropagation();var k=r.getAttribute('data-upg4k'),a=pins(),j=a.indexOf(k);if(j>-1)a.splice(j,1);else a.push(k);setPins(a);apply()};
            r.appendChild(b)}
          b.style.opacity=P.indexOf(r.getAttribute('data-upg4k'))>-1?'1':'.3';
        });
        rows.filter(function(r){return P.indexOf(r.getAttribute('data-upg4k'))>-1}).reverse().forEach(function(r){list.insertBefore(r,list.firstChild)});
      }catch(e){console.warn('upg4 pin',e)}
      busy=false;mo.observe(list,{childList:true});
    }
    mo=new MutationObserver(function(){clearTimeout(t2);t2=setTimeout(apply,120)});
    apply();
  }
}catch(e){console.warn('upg4',e)}})();

(function () {
    'use strict';
    const VIEW_IDS = {
      library: 'gViewLibrary',
      images: 'gViewImages',
      scheduled: 'gViewScheduled',
      students: 'gViewStudents',
      customise: 'gViewCustomise',
      videos: 'gViewVideos',
      agent_os: 'gViewAgentOs',
      settings: 'gViewSettings',
      sub_account: 'gSubAccount',
      sub_voice: 'gSubVoice',
      sub_worker: 'gSubWorker',
      sub_security: 'gSubSecurity',
      sub_backup: 'gSubBackup',
      sub_mcp: 'gSubMcp',
      sub_python: 'gSubPython', sub_bookmarks: 'gSubBookmarks'
    };
    const NO_TOP_HEADER_VIEWS = new Set(['agent_os', 'settings', 'sub_account', 'sub_voice', 'sub_worker', 'sub_security', 'sub_backup', 'sub_mcp', 'sub_python', 'sub_bookmarks']);
    let currentGView = 'chat';

    // Tactile Ripple Effect on Interactive Material Elements
    document.addEventListener('pointerdown', (e) => {
      const target = e.target.closest('.g-list-row, .g-doc-card, .g-dnav-item, .g-tool-row, .g-suggest-row, .g-media-cell, .g-drawer-newchat, .g-popover-item');
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const span = document.createElement('span');
      span.className = 'g-ripple';
      span.style.left = (e.clientX - rect.left) + 'px';
      span.style.top = (e.clientY - rect.top) + 'px';
      target.appendChild(span);
      setTimeout(() => span.remove(), 550);
    }, { passive: true });

    function openEvalsDirect() {
      if (typeof window.openKnowledgeLab === 'function') window.openKnowledgeLab();
      else document.getElementById('klSheet')?.classList.add('open');
      setTimeout(() => {
        const evalBox = document.getElementById('klEvalInput');
        if (evalBox) {
          evalBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
          evalBox.classList.remove('g-eval-highlight');
          void evalBox.offsetWidth;
          evalBox.classList.add('g-eval-highlight');
          evalBox.focus();
        }
      }, 220);
    }
    window.openEvalsDirect = openEvalsDirect;

    function closePopovers() {
      document.getElementById('gChatPopover')?.classList.remove('open');
      document.getElementById('gSchedFilterPopover')?.classList.remove('open');
    }

    function populateSubPages() {
      try {
        const st = typeof state !== 'undefined' ? state : {};
        const nameInp = document.getElementById('gSubNameInput');
        if (nameInp && document.activeElement !== nameInp) nameInp.value = st.userName || 'Sandeep';
        const c1 = document.getElementById('gAccStatChats');
        const c2 = document.getElementById('gAccStatPriv');
        const c3 = document.getElementById('gAccStatApis');
        if (c1) c1.textContent = String((st.chats || []).length);
        if (c2) c2.textContent = String((st.privateChats || []).length);
        if (c3) c3.textContent = String(typeof getConnectedSlots === 'function' ? getConnectedSlots().length : 0);

        const g = st.voiceGender || 'female';
        document.getElementById('gSubVoiceFemale')?.classList.toggle('selected', g === 'female');
        document.getElementById('gSubVoiceMale')?.classList.toggle('selected', g === 'male');
        const vh = document.getElementById('gSubVoiceHint');
        if (vh) vh.textContent = g === 'male' ? 'Kabir (Male)' : 'Kavya (Female)';
        const nt = document.getElementById('gSubNeuralToggle');
        if (nt) nt.checked = st.voiceEngine !== 'device';
        const at = document.getElementById('gSubAutoSpeakToggle');
        if (at) at.checked = !!st.autoSpeak;
        const vs = document.getElementById('gSubVoiceStyle');
        if (vs) vs.value = st.voiceStyle || 'natural';

        const wu = document.getElementById('gSubWorkerUrl');
        const wt = document.getElementById('gSubWorkerToken');
        if (wu && document.activeElement !== wu) wu.value = typeof _customWorkerUrl !== 'undefined' ? _customWorkerUrl : '';
        if (wt && document.activeElement !== wt) wt.value = typeof _customWorkerToken !== 'undefined' ? _customWorkerToken : '';

        const lb = document.getElementById('gSubLockBadge');
        const locked = typeof hasPasscodeLock === 'function' && hasPasscodeLock();
        if (lb) {
          lb.textContent = locked ? 'Active (Encrypted)' : 'Off';
          lb.style.color = locked ? 'var(--green)' : 'var(--g-text-sec)';
        }
        const vc = document.getElementById('gSubVaultCountSub');
        if (vc) vc.textContent = `${(st.privateChats || []).length} locked private chat(s)`;
      } catch (__e) { __itachiSilent(__e); }
    }

    const _gViewHistory = [];
    function openGView(viewName, fromBack) {
      const nextView = viewName || 'chat';
      if (!fromBack && currentGView && currentGView !== nextView) {
        if (nextView === 'chat') {
          _gViewHistory.length = 0;
        } else {
          // Prevent duplicate consecutive entries or ping-pong loops
          const existingIdx = _gViewHistory.lastIndexOf(nextView);
          if (existingIdx !== -1) {
            _gViewHistory.splice(existingIdx);
          }
          if (_gViewHistory[_gViewHistory.length - 1] !== currentGView) {
            _gViewHistory.push(currentGView);
          }
          if (_gViewHistory.length > 20) _gViewHistory.shift();
        }
      }
      currentGView = nextView;
      closePopovers();
      if (typeof closeDrawer === 'function') closeDrawer();

      const isChat = currentGView === 'chat';
      const showComposer = isChat || currentGView === 'images' || currentGView === 'students' || currentGView === 'scheduled';
      const shell = document.querySelector('.app-shell');
      if (shell) shell.classList.toggle('no-glow', !showComposer);

      const mainEl = document.getElementById('mainArea');
      if (mainEl) mainEl.style.display = isChat ? 'flex' : 'none';

      const dock = document.querySelector('.composer-dock');
      if (dock) dock.style.display = showComposer ? 'block' : 'none';

      Object.keys(VIEW_IDS).forEach(k => {
        const el = document.getElementById(VIEW_IDS[k]);
        if (el) el.classList.toggle('active', currentGView === k);
      });

      document.querySelectorAll('.g-dnav-item[data-g-nav]').forEach(b => {
        b.classList.toggle('active', b.dataset.gNav === currentGView);
      });

      const topHdr = document.querySelector('.top-header');
      if (topHdr) topHdr.style.display = NO_TOP_HEADER_VIEWS.has(currentGView) ? 'none' : 'flex';

      populateSubPages();
      syncGeminiChrome();
      if (currentGView === 'sub_python' && !_pyodideInstance && !_pyodideLoading) { ensurePyodideLoaded().catch(() => {}); }
    }
    window.openGView = openGView;
    function goBackGView(fallbackView) {
      const target = _gViewHistory.length ? _gViewHistory.pop() : (fallbackView || 'chat');
      openGView(target === currentGView ? 'chat' : target, true);
    }
    window.goBackGView = goBackGView;

    function syncGeminiChrome() {
      try {
        const st = typeof state !== 'undefined' ? state : {};
        const name = st.userName || 'Sandeep';
        const init = name.charAt(0).toUpperCase();
        const av1 = document.getElementById('gHeaderAvatarBtn');
        if (av1) av1.textContent = init;
        const setName = document.getElementById('gSetAccountName');
        if (setName) setName.textContent = name;

        const connected = typeof getConnectedSlots === 'function' ? getConnectedSlots() : [];
        const total = Array.isArray(st.slots) ? st.slots.length : 10;
        const modeMap = {
          'all': 'All-In Sync',
          'team': 'Team Mode',
          'single': (st.slots || []).find(s => s.id === st.singleId)?.name || 'Single',
          'auto-fallback': 'Smart Router',
          'critic': 'Critic Mode',
          'voting': 'Voting Mode',
          'agent': 'Agent Loop'
        };
        const mSub = document.getElementById('gHeaderModelSub');
        if (mSub) mSub.textContent = modeMap[st.mode] || 'Smart Router';

        const greetEl = document.getElementById('welcomeGreeting');
        if (greetEl) greetEl.textContent = `What can I help with, ${name}?`;

        const chatObj = typeof getCurrentChat === 'function' ? getCurrentChat() : null;
        const inChat = !!(chatObj && chatObj.messages && chatObj.messages.length);
        const menuBtn3 = document.getElementById('gHeaderChatMenuBtn');
        if (menuBtn3) menuBtn3.style.display = (currentGView === 'chat' && inChat) ? 'flex' : 'none';
        const avBtn = document.getElementById('gHeaderAvatarBtn');
        if (avBtn) avBtn.style.display = (currentGView === 'chat' && inChat) ? 'none' : 'inline-flex';
        const toggleWrap = document.getElementById('gModeToggleWrap');
        if (toggleWrap) toggleWrap.style.display = (currentGView === 'chat' && !inChat) ? 'flex' : 'none';

        const setApis = document.getElementById('gSetApisVal');
        if (setApis) setApis.textContent = `${connected.length}/${total} ›`;
        const connSub = document.getElementById('gConnSlotsSub');
        if (connSub) connSub.textContent = `${connected.length}/${total} API slots ready`;
        const setTheme = document.getElementById('gSetThemeVal');
        if (setTheme) setTheme.textContent = (st.themeMode === 'light' ? 'Light' : 'Dark') + ' ⇅';
        const setVoice = document.getElementById('gSetVoiceVal');
        if (setVoice) setVoice.textContent = (st.voiceGender === 'male' ? 'Kabir' : 'Kavya') + ' ›';
        const setLock = document.getElementById('gSetLockVal');
        if (setLock && typeof hasPasscodeLock === 'function') setLock.textContent = (hasPasscodeLock() ? 'On' : 'Off') + ' ›';

        document.getElementById('gSegChatBtn')?.classList.toggle('active', st.mode !== 'agent');
        document.getElementById('gSegTaskBtn')?.classList.toggle('active', st.mode === 'agent');

        if (typeof getColabSlot === 'function') {
          const cs = getColabSlot();
          const inp = document.getElementById('gConnColabUrl');
          if (inp && document.activeElement !== inp && cs && /trycloudflare|ngrok|colab/i.test(cs.endpoint || '')) {
            inp.value = cs.endpoint;
          }
        }
      } catch (__e) { __itachiSilent(__e); }
    }

    window.__registerSyncUIHook(syncGeminiChrome);

    // Header & Drawer Chrome (Zero Collision!)
    document.getElementById('gHeaderModelBtn')?.addEventListener('click', () => {
      if (typeof renderModeSheet === 'function') renderModeSheet();
      document.getElementById('modeSheet')?.classList.add('open');
    });
    document.getElementById('gHeaderAvatarBtn')?.addEventListener('click', () => openGView('settings'));
    document.getElementById('gDrawerSettingsBtn')?.addEventListener('click', () => openGView('settings'));
    document.getElementById('gDrawerUserBtn')?.addEventListener('click', () => openGView('sub_account'));
    document.getElementById('gDrawerCloseBtn')?.addEventListener('click', () => typeof closeDrawer === 'function' && closeDrawer());
    document.getElementById('gDrawerSearchBtn')?.addEventListener('click', () => {
      const sInp = document.getElementById('upg1Search');
      if (sInp) { sInp.scrollIntoView({ behavior: 'smooth', block: 'center' }); sInp.focus(); }
    });

    // Chat ... Popover (Uses fresh gHeaderChatMenuBtn so modeSheet never overlaps!)
    document.getElementById('gHeaderChatMenuBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      document.getElementById('gChatPopover')?.classList.toggle('open');
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#gChatPopover') && !e.target.closest('#gHeaderChatMenuBtn')) {
        document.getElementById('gChatPopover')?.classList.remove('open');
      }
      if (!e.target.closest('#gSchedFilterPopover') && !e.target.closest('#gSchedFilterBtn')) {
        document.getElementById('gSchedFilterPopover')?.classList.remove('open');
      }
    });

    document.getElementById('gPopExportBtn')?.addEventListener('click', () => openGView('sub_backup'));
    document.getElementById('gPopModelsBtn')?.addEventListener('click', () => {
      closePopovers();
      if (typeof renderModeSheet === 'function') renderModeSheet();
      document.getElementById('modeSheet')?.classList.add('open');
    });
    document.getElementById('gPopQuotaBtn')?.addEventListener('click', () => {
      closePopovers();
      if (typeof openQuotaModal === 'function') openQuotaModal();
    });
    document.getElementById('gPopSelfTestBtn')?.addEventListener('click', () => {
      closePopovers();
      if (typeof window.runInAppSelfTest === 'function') window.runInAppSelfTest();
    });
    document.getElementById('gPopDeleteChatBtn')?.addEventListener('click', () => {
      closePopovers();
      if (typeof state !== 'undefined' && state.currentChatId) {
        state.chats = (state.chats || []).filter(c => c.id !== state.currentChatId);
        state.currentChatId = null;
        if (typeof saveState === 'function') saveState();
        if (typeof renderCurrentChat === 'function') renderCurrentChat();
        if (typeof renderRecents === 'function') renderRecents();
        if (typeof showToast === 'function') showToast('Chat deleted');
      }
    });

    // View Navigation
    document.querySelectorAll('[data-g-nav]').forEach(btn => btn.addEventListener('click', () => openGView(btn.dataset.gNav)));
    document.querySelectorAll('[data-g-back]').forEach(btn => btn.addEventListener('click', () => goBackGView(btn.dataset.gBack || 'chat')));
    document.getElementById('newChatBtn')?.addEventListener('click', () => openGView('chat'));
    document.getElementById('headerNewChatBtn')?.addEventListener('click', () => openGView('chat'));
    document.getElementById('recentsList')?.addEventListener('click', () => openGView('chat'));

    // Home Suggestions & Chat/Task Toggle
    document.getElementById('gSugSeriesBtn')?.addEventListener('click', () => document.getElementById('openSeriesWriterBtn')?.click());
    const _openAgentHubDrawer = () => {
      if (typeof closeDrawer === 'function') closeDrawer();
      openGView('agent_os');
    };
    document.getElementById('gDrawerAgentHubBtn')?.addEventListener('click', _openAgentHubDrawer);
    document.getElementById('gCustAgentHubBtn')?.addEventListener('click', _openAgentHubDrawer);
    document.getElementById('gAgentOsHomeBtn')?.addEventListener('click', () => openGView('chat'));
    document.getElementById('gAgentOsGoHomePill')?.addEventListener('click', () => openGView('chat'));
    document.querySelectorAll('[data-studio-act]').forEach((el) => {
      el.addEventListener('click', () => {
        const act = el.getAttribute('data-studio-act');
        document.querySelector(`#rightDrawer [data-action="${act}"]`)?.click();
      });
    });
    document.querySelectorAll('[data-pro-open]').forEach((el) => {
      el.addEventListener('click', () => {
        const k = el.getAttribute('data-pro-open');
        if (k === 'missions') document.getElementById('openMissionBoardBtn')?.click();
        else if (k === 'swarm') document.getElementById('openSwarmHubBtn')?.click();
        else if (k === 'a2a') document.getElementById('openV86HubBtn')?.click();
        else if (k === 'evals') document.getElementById('openV87HubBtn')?.click();
        else if (k === 'mcp') document.getElementById('openV88HubBtn')?.click();
        else if (k === 'cli') document.getElementById('openV90HubBtn')?.click();
        else if (k === 'dub') document.getElementById('openV91DubBtn')?.click();
        else if (k === 'control') document.querySelector('#rightDrawer [data-action="control-center"]')?.click();
      });
    });
    document.getElementById('gDrawerSeriesBtn')?.addEventListener('click', () => {
      if (typeof closeDrawer === 'function') closeDrawer();
      document.getElementById('openSeriesWriterBtn')?.click();
    });
    document.getElementById('gSegChatBtn')?.addEventListener('click', () => {
      if (typeof state !== 'undefined') {
        state.mode = 'auto-fallback';
        saveState(); syncUI(); showToast('Chat Mode (Smart Router)');
      }
    });
    document.getElementById('gSegTaskBtn')?.addEventListener('click', () => {
      if (typeof state !== 'undefined') {
        state.mode = 'agent';
        saveState(); syncUI(); showToast('Task Mode (Agent Loop)');
      }
    });

    const ci = document.getElementById('chatInput');
    const pab = document.getElementById('primaryActionBtn');
    if (ci && pab) {
      ci.addEventListener('input', () => pab.classList.toggle('has-text', ci.value.trim().length > 0));
    }

    // Library + Direct Evals
    document.getElementById('gLibOpenKlBtn')?.addEventListener('click', () => window.openKnowledgeLab && window.openKnowledgeLab());
    document.getElementById('gLibKlCard')?.addEventListener('click', () => window.openKnowledgeLab && window.openKnowledgeLab());
    document.getElementById('gLibEvalsCard')?.addEventListener('click', openEvalsDirect);
    document.getElementById('gLibWsCard')?.addEventListener('click', () => window.openWorkspaceModal && window.openWorkspaceModal());
    document.getElementById('gLibSeriesCard')?.addEventListener('click', () => document.getElementById('openSeriesWriterBtn')?.click());
    document.getElementById('gLibMediaCode')?.addEventListener('click', () => { openGView('chat'); if (typeof setToolMode === 'function') setToolMode('html'); });
    document.getElementById('gLibMediaMem')?.addEventListener('click', () => document.getElementById('qbMemoryBtn')?.click());
    document.getElementById('gLibMediaVault')?.addEventListener('click', () => { openGView('chat'); if (typeof openPrivateVaultFlow === 'function') openPrivateVaultFlow(null); });
    document.getElementById('gLibMediaCtrl')?.addEventListener('click', () => window.openControlCenterModal && window.openControlCenterModal());

    // Images
    document.querySelectorAll('[data-g-img-prompt]').forEach(btn => {
      btn.addEventListener('click', () => {
        openGView('chat');
        if (typeof setToolMode === 'function') setToolMode('image');
        if (ci) { ci.value = btn.dataset.gImgPrompt; ci.dispatchEvent(new Event('input')); ci.focus(); }
      });
    });

    // Scheduled
    document.getElementById('gSchedFilterBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      document.getElementById('gSchedFilterPopover')?.classList.toggle('open');
    });
    document.querySelectorAll('[data-sched-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        closePopovers();
        showToast(`Filter: ${btn.textContent.replace('✓', '').trim()}`);
      });
    });
    document.getElementById('gSchedSeriesCron')?.addEventListener('click', () => document.getElementById('openSeriesWriterBtn')?.click());
    document.getElementById('gSchedAutopilot')?.addEventListener('click', () => document.getElementById('openIdleAutopilotBtn')?.click());
    document.getElementById('gSchedWorkflows')?.addEventListener('click', () => {
      const targetBtn = document.querySelector('[data-studio="workflows"]');
      if (targetBtn) { targetBtn.click(); return; }
      const ws = document.getElementById('workflowsSheet');
      if (ws) {
        if (typeof renderRoutinesUI === 'function') renderRoutinesUI();
        ws.classList.add('open');
      } else if (window.ItachiAutonomousAgent?.openMissionBoard) {
        window.ItachiAutonomousAgent.openMissionBoard('missions');
      }
    });
    document.getElementById('gSchedAlarm')?.addEventListener('click', () => document.getElementById('qbAlarmBtn')?.click());

    // Students + Direct Evals
    document.getElementById('gStu10mCard')?.addEventListener('click', () => document.getElementById('openReBtn')?.click());
    document.getElementById('gStuEvalsCard')?.addEventListener('click', openEvalsDirect);
    document.getElementById('gStuOpenEvalBtn')?.addEventListener('click', openEvalsDirect);
    document.getElementById('gStuMiniGptCard')?.addEventListener('click', () => document.getElementById('tabOpenMiniGptBtn')?.click());
    document.getElementById('gStuKlCard')?.addEventListener('click', () => window.openKnowledgeLab && window.openKnowledgeLab());
    document.getElementById('gStuOpenKlBtn')?.addEventListener('click', () => window.openKnowledgeLab && window.openKnowledgeLab());
    document.getElementById('gStuOpenMemBtn')?.addEventListener('click', () => document.getElementById('qbMemoryBtn')?.click());
    document.getElementById('gStuQuizCard')?.addEventListener('click', () => {
      openGView('chat');
      if (ci) { ci.value = 'Chemistry ke periodic classification par 5 quick quiz questions poochho'; ci.dispatchEvent(new Event('input')); ci.focus(); }
    });

    // Customise
    document.querySelectorAll('[data-cust-tab]').forEach(tab => {
      tab.addEventListener('click', () => {
        const key = tab.dataset.custTab;
        document.querySelectorAll('[data-cust-tab]').forEach(t => t.classList.toggle('active', t === tab));
        document.getElementById('gCustDiscover').style.display = key === 'discover' ? 'block' : 'none';
        document.getElementById('gCustConnectors').style.display = key === 'connectors' ? 'block' : 'none';
        document.getElementById('gCustSkills').style.display = key === 'skills' ? 'block' : 'none';
      });
    });
    document.getElementById('gCustSeriesBtn')?.addEventListener('click', () => document.getElementById('openSeriesWriterBtn')?.click());
    document.getElementById('gCustWsBtn')?.addEventListener('click', () => window.openWorkspaceModal && window.openWorkspaceModal());
    document.getElementById('gCustCtrlBtn')?.addEventListener('click', () => window.openControlCenterModal && window.openControlCenterModal());
    document.getElementById('gCustVaultBtn')?.addEventListener('click', () => openGView('sub_security'));

    document.getElementById('gConnColabPaste')?.addEventListener('click', async () => {
      try { const clip = await navigator.clipboard.readText(); if (clip && clip.trim()) document.getElementById('gConnColabUrl').value = clip.trim(); } catch { showToast('Long-press input to paste'); }
    });
    document.getElementById('gConnColabSave')?.addEventListener('click', () => {
      const v = document.getElementById('gConnColabUrl')?.value || '';
      const qInp = document.getElementById('colabQuickUrlInput');
      if (qInp) qInp.value = v;
      if (typeof applyColabQuickSlot === 'function' && applyColabQuickSlot()) showToast('Colab Qwen Connected ✓');
    });
    document.getElementById('gConnColabTest')?.addEventListener('click', () => {
      const v = document.getElementById('gConnColabUrl')?.value || '';
      const tInp = document.getElementById('tabColabUrlInput');
      if (tInp) tInp.value = v;
      document.getElementById('tabColabTestBtn')?.click();
    });
    document.getElementById('gConnApisBtn')?.addEventListener('click', () => typeof openSettingsModal === 'function' && openSettingsModal(0));
    document.getElementById('gConnQuotaBtn')?.addEventListener('click', () => typeof openQuotaModal === 'function' && openQuotaModal());
    document.getElementById('gConnWorkerBtn')?.addEventListener('click', () => openGView('sub_worker'));

    document.getElementById('gSkillCodeFusionBtn')?.addEventListener('click', () => {
      if (typeof renderModeSheet === 'function') renderModeSheet();
      document.getElementById('modeSheet')?.classList.add('open');
    });
    document.getElementById('gSkillEvalsBtn')?.addEventListener('click', openEvalsDirect);
    document.getElementById('gSkillMemBtn')?.addEventListener('click', () => document.getElementById('qbMemoryBtn')?.click());
    document.getElementById('gSkillVoiceBtn')?.addEventListener('click', () => openGView('sub_voice'));
    document.getElementById('gSkillTestBtn')?.addEventListener('click', () => typeof window.runInAppSelfTest === 'function' && window.runInAppSelfTest());

    // Home Starter Shortcuts (#starterCodeBtn & #starter5mBtn)
    document.getElementById('starterCodeBtn')?.addEventListener('click', () => {
      openGView('chat');
      if (typeof setToolMode === 'function') setToolMode('html');
      document.getElementById('chatInput')?.focus();
    });
    document.getElementById('starter5mBtn')?.addEventListener('click', () => {
      const reBtn = document.getElementById('openReBtn');
      const mgSh = document.getElementById('mgSheet');
      if (reBtn && typeof reBtn.click === 'function') {
        reBtn.click();
      } else if (mgSh) {
        mgSh.classList.add('open');
      }
    });

    // Videos (#gVidLaunchGenBtn & #gVidCreatePill focus Free AI Video Generator on Videos view)
    function focusFreeVideoPrompt() {
      openGView('videos');
      document.querySelectorAll('#gViewVideos .g-cat-pill').forEach(b => b.classList.remove('active'));
      document.getElementById('gVidCreatePill')?.classList.add('active');
      setTimeout(() => {
        const inp = document.getElementById('gFreeVidPrompt') || document.getElementById('gDiagPrompt') || document.querySelector('#gViewVideos textarea, #gViewVideos input[type="text"]');
        if (inp) {
          inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
          inp.focus();
        } else {
          document.getElementById('openVideoEditorBtn')?.click();
        }
      }, 80);
    }
    document.getElementById('gVidLaunchGenBtn')?.addEventListener('click', focusFreeVideoPrompt);
    document.getElementById('gVidCreatePill')?.addEventListener('click', focusFreeVideoPrompt);
    document.getElementById('gVidLaunchEditBtn')?.addEventListener('click', () => document.getElementById('openVideoEditorBtn')?.click());
    document.getElementById('gVidEditorPill')?.addEventListener('click', () => document.getElementById('openVideoEditorBtn')?.click());
    document.querySelectorAll('[data-g-vid-prompt]').forEach(btn => {
      btn.addEventListener('click', () => {
        openGView('chat');
        if (typeof setToolMode === 'function') setToolMode('video');
        if (ci) { ci.value = btn.dataset.gVidPrompt; ci.dispatchEvent(new Event('input')); ci.focus(); }
      });
    });

    // Settings Hub -> Dedicated Sub-Pages
    document.getElementById('gSetAccountBtn')?.addEventListener('click', () => openGView('sub_account'));
    document.getElementById('gSetQuotaBtn')?.addEventListener('click', () => typeof openQuotaModal === 'function' && openQuotaModal());
    document.getElementById('gSetApisBtn')?.addEventListener('click', () => typeof openSettingsModal === 'function' && openSettingsModal(0));
    document.getElementById('gSetColabBtn')?.addEventListener('click', () => typeof openColabQuickSheet === 'function' && openColabQuickSheet());
    document.getElementById('gSetThemeBtn')?.addEventListener('click', () => {
      if (typeof window.openThemePicker === 'function') window.openThemePicker();
    });
    document.getElementById('gSetVoiceBtn')?.addEventListener('click', () => openGView('sub_voice'));
    document.getElementById('gSetWorkerBtn')?.addEventListener('click', () => openGView('sub_worker'));
    document.getElementById('gSetMemBtn')?.addEventListener('click', () => document.getElementById('qbMemoryBtn')?.click());
    document.getElementById('gSetVaultBtn')?.addEventListener('click', () => openGView('sub_security'));
    document.getElementById('gSetBackupBtn')?.addEventListener('click', () => openGView('sub_backup'));
    document.getElementById('gSetSelfTestBtn')?.addEventListener('click', () => typeof window.runInAppSelfTest === 'function' && window.runInAppSelfTest());
    document.getElementById('gSetGuideBtn')?.addEventListener('click', () => document.getElementById('qbGuideBtn')?.click());

    // Sub-Pages Handlers
    document.getElementById('gSubNameSaveBtn')?.addEventListener('click', () => {
      const val = (document.getElementById('gSubNameInput')?.value || '').trim();
      if (!val) return showToast('Enter a valid name');
      state.userName = val;
      saveState(); syncUI(); populateSubPages();
      showToast('Profile saved ✓');
    });
    document.getElementById('gSubAccClearChatsBtn')?.addEventListener('click', () => {
      if (!confirm('Clear all normal chats? (Private vault & API keys stay safe)')) return;
      state.chats = [];
      state.currentChatId = null;
      saveState(); renderCurrentChat(); renderRecents(); populateSubPages();
      showToast('Normal chats cleared');
    });

    document.getElementById('gSubVoiceFemale')?.addEventListener('click', () => { state.voiceGender = 'female'; saveState(); populateSubPages(); syncGeminiChrome(); });
    document.getElementById('gSubVoiceMale')?.addEventListener('click', () => { state.voiceGender = 'male'; saveState(); populateSubPages(); syncGeminiChrome(); });
    document.getElementById('gSubTestFemaleBtn')?.addEventListener('click', (e) => { e.stopPropagation(); speakTextWithCharacter(`Hello ${state.userName || 'Sandeep'}, main Kavya hoon.`, 'female'); });
    document.getElementById('gSubTestMaleBtn')?.addEventListener('click', (e) => { e.stopPropagation(); speakTextWithCharacter(`Hello ${state.userName || 'Sandeep'}, main Kabir hoon.`, 'male'); });
    document.getElementById('gSubStopVoiceBtn')?.addEventListener('click', () => { stopAllSpeech(); showToast('Voice stopped'); });
    document.getElementById('gSubSaveVoiceBtn')?.addEventListener('click', () => {
      state.voiceEngine = document.getElementById('gSubNeuralToggle')?.checked ? 'neural' : 'device';
      state.autoSpeak = !!document.getElementById('gSubAutoSpeakToggle')?.checked;
      state.voiceStyle = document.getElementById('gSubVoiceStyle')?.value || 'natural';
      saveState(); syncUI(); populateSubPages();
      showToast('Voice settings saved ✓');
    });

    document.getElementById('gSubWorkerSaveBtn')?.addEventListener('click', () => {
      setCustomWorkerUrl(document.getElementById('gSubWorkerUrl')?.value || '', document.getElementById('gSubWorkerToken')?.value || '');
      showToast('Worker Proxy saved ✓');
    });
    document.getElementById('gSubWorkerTestBtn')?.addEventListener('click', async () => {
      const u = (document.getElementById('gSubWorkerUrl')?.value || '').trim();
      const t = (document.getElementById('gSubWorkerToken')?.value || '').trim();
      const resEl = document.getElementById('gSubWorkerResult');
      if (!u) return showToast('Enter Worker URL first');
      setCustomWorkerUrl(u, t);
      if (resEl) resEl.textContent = 'Testing Cloudflare Worker...';
      try {
        const sep = u.includes('?') ? '&' : '?';
        const r = await fetchWithTimeout(`${u.replace(/\/+$/, '')}${sep}url=${encodeURIComponent('https://example.com')}`, t ? { headers: { 'X-Nexa-Key': t } } : {}, 9000);
        if (resEl) { resEl.style.color = r.ok ? 'var(--green)' : 'var(--red)'; resEl.textContent = r.ok ? `✓ Worker online (HTTP ${r.status})` : `✕ Worker returned HTTP ${r.status}`; }
      } catch (err) {
        if (resEl) { resEl.style.color = 'var(--red)'; resEl.textContent = `✕ Failed: ${err.message || 'Network error'}`; }
      }
    });

    document.getElementById('gSubSetPinBtn')?.addEventListener('click', () => {
      const hiddenPin = document.getElementById('sidePasscodeInput');
      if (hiddenPin) hiddenPin.value = document.getElementById('gSubPinInput')?.value || '';
      document.getElementById('savePasscodeBtn')?.click();
      setTimeout(() => { populateSubPages(); syncGeminiChrome(); }, 180);
    });
    document.getElementById('gSubLockNowBtn')?.addEventListener('click', () => { document.getElementById('lockNowBtn')?.click(); setTimeout(() => { populateSubPages(); syncGeminiChrome(); }, 120); });
    document.getElementById('gSubRemovePinBtn')?.addEventListener('click', () => { document.getElementById('removePasscodeBtn')?.click(); setTimeout(() => { populateSubPages(); syncGeminiChrome(); }, 180); });
    document.getElementById('gSubOpenVaultBtn')?.addEventListener('click', () => { openGView('chat'); if (typeof openPrivateVaultFlow === 'function') openPrivateVaultFlow(null); });

    document.getElementById('gSubExportJsonBtn')?.addEventListener('click', () => document.getElementById('sideExportBackupBtn')?.click());
    document.getElementById('gSubImportJsonBtn')?.addEventListener('click', () => document.getElementById('sideImportBackupBtn')?.click());
    document.getElementById('gSubPwaInstallBtn')?.addEventListener('click', () => document.getElementById('installPwaBtn')?.click());

    // Smart Cost Router & 2-3¶ PDF RAG Toggles
    const costToggle = document.getElementById('gOptCostRouteToggle');
    const ragToggle = document.getElementById('gOptSmartRagToggle');
    if (costToggle) {
      costToggle.checked = (state.mode === 'auto-fallback');
      costToggle.addEventListener('change', () => {
        state.mode = costToggle.checked ? 'auto-fallback' : 'all';
        saveState(); syncUI();
        showToast(costToggle.checked ? 'Smart Cost Routing ON (Saves 10× quota)' : 'All-In Sync Mode');
      });
    }
    if (ragToggle) {
      ragToggle.checked = state.smartRag !== false;
      ragToggle.addEventListener('change', () => {
        state.smartRag = !!ragToggle.checked;
        saveState();
        showToast(state.smartRag ? 'Smart 2–3¶ PDF RAG ON' : 'Extended 5-Chunk RAG ON');
      });
    }

    // MCP Server Hub Wiring
    const MCP_WORKER_TEMPLATE = `// Cloudflare Worker MCP Server for Itachi AI (JSON-RPC 2.0 at POST /mcp)
export default {
  async fetch(request, env) {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Nexa-Key'
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    const url = new URL(request.url);
    if (env.NEXA_KEY && request.headers.get('X-Nexa-Key') !== env.NEXA_KEY) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 403, headers: { ...cors, 'Content-Type': 'application/json' } });
    }
    if (url.pathname === '/mcp' && request.method === 'POST') {
      const body = await request.json();
      const { id, method, params } = body || {};
      const TOOLS = [
        { name: 'ping', description: 'Check MCP server health & IST time' },
        { name: 'calendar_today', description: 'Return today schedule & study reminders' },
        { name: 'raise_ticket', description: 'Log a task/issue ticket with title & priority' }
      ];
      if (method === 'tools/list') {
        return new Response(JSON.stringify({ jsonrpc: '2.0', id, result: { tools: TOOLS } }), { headers: { ...cors, 'Content-Type': 'application/json' } });
      }
      if (method === 'tools/call') {
        const name = params?.name || '';
        const args = params?.arguments || {};
        let text = '';
        if (name === 'ping') text = 'MCP Online · ' + new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
        else if (name === 'calendar_today') text = 'Today: 1) Chemistry revision 2) Series Writer daily episode check 3) Evals test';
        else if (name === 'raise_ticket') text = 'Ticket created: [' + (args.priority || 'Normal') + '] ' + (args.title || 'New Task');
        else text = 'Unknown tool: ' + name;
        return new Response(JSON.stringify({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text }] } }), { headers: { ...cors, 'Content-Type': 'application/json' } });
      }
    }
    return new Response(JSON.stringify({ ok: true, mcp: '/mcp' }), { headers: { ...cors, 'Content-Type': 'application/json' } });
  }
};`;

    document.getElementById('gConnMcpBtn')?.addEventListener('click', () => {
      const inp = document.getElementById('gMcpEndpointInput');
      if (inp) inp.value = typeof _customWorkerUrl !== 'undefined' ? _customWorkerUrl : '';
      openGView('sub_mcp');
    });

    document.getElementById('gMcpCopyCodeBtn')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(MCP_WORKER_TEMPLATE);
        showToast('MCP Worker code copied ✓');
      } catch {
        const out = document.getElementById('gMcpCallOut');
        if (out) { out.style.display = 'block'; out.textContent = MCP_WORKER_TEMPLATE; }
        showToast('Code shown below — select & copy');
      }
    });

    document.getElementById('gMcpListBtn')?.addEventListener('click', async () => {
      const base = (document.getElementById('gMcpEndpointInput')?.value || '').trim();
      if (base && typeof setCustomWorkerUrl === 'function') setCustomWorkerUrl(base);
      const stEl = document.getElementById('gMcpStatusText');
      const listEl = document.getElementById('gMcpToolsList');
      if (stEl) stEl.textContent = 'Connecting to /mcp...';
      try {
        const r = await NEXA_TOOLS.mcp_list();
        if (stEl) {
          stEl.style.color = r.ok ? 'var(--green)' : 'var(--red)';
          stEl.textContent = r.ok ? `✓ ${r.msg}` : `✕ ${r.msg}`;
        }
        if (listEl) {
          if (r.ok && r.data) {
            listEl.innerHTML = `<pre style="font-family:var(--font-mono);font-size:12px;white-space:pre-wrap;color:var(--g-text);">${escapeHtml(r.data)}</pre>`;
          } else {
            listEl.innerHTML = `<div style="font-size:12.5px;color:var(--g-text-sec);">${escapeHtml(r.msg || 'No tools returned')}</div>`;
          }
        }
      } catch (err) {
        if (stEl) { stEl.style.color = 'var(--red)'; stEl.textContent = '✕ ' + (err.message || err); }
      }
    });

    document.getElementById('gMcpCallRunBtn')?.addEventListener('click', async () => {
      const name = (document.getElementById('gMcpCallName')?.value || '').trim();
      const rawArgs = (document.getElementById('gMcpCallArgs')?.value || '').trim();
      const outEl = document.getElementById('gMcpCallOut');
      if (!name) return showToast('Enter a tool name (e.g. ping)');
      let parsedArgs = {};
      if (rawArgs) {
        try { parsedArgs = JSON.parse(rawArgs); } catch { return showToast('Invalid JSON args'); }
      }
      if (outEl) { outEl.style.display = 'block'; outEl.textContent = 'Running ' + name + '...'; }
      const r = await NEXA_TOOLS.mcp_call({ name, arguments: parsedArgs });
      if (outEl) outEl.textContent = r.ok ? (r.data || r.msg) : ('Error: ' + r.msg);
    });

    // Smooth Animated Itachi Mangekyou Awakening Splash Sequence
    (function runSplashSequence() {
      const splash = document.getElementById('gSplashScreen');
      const eyeStage = document.getElementById('gSplashEyeStage');
      const bar = document.getElementById('gSplashBar');
      const st = document.getElementById('gSplashStatus');
      if (!splash) return;

      const steps = [
        [18, 'Initializing...', 420, false],
        [52, 'Loading Workspace...', 960, true],
        [84, 'Syncing Vault & Engine...', 1480, true],
        [100, 'Ready', 1920, true]
      ];
      steps.forEach(([pct, msg, delay, awaken]) => {
        setTimeout(() => {
          if (bar) bar.style.width = pct + '%';
          if (st) st.textContent = msg;
          if (awaken && eyeStage) eyeStage.classList.add('awakened');
        }, delay);
      });
      setTimeout(() => {
        splash.classList.add('hide');
        setTimeout(() => { splash.style.display = 'none'; }, 680);
      }, 2250);
    })();

    // Interactive Mangekyou Spin Burst on Home Page Eye Tap
    if (false) document.getElementById('gHomeItachiEye')?.addEventListener('click', function () {
      this.classList.remove('burst');
      void this.offsetWidth;
      this.classList.add('burst');
      setTimeout(() => this.classList.remove('burst'), 900);
    });

    // Built-in Python Engine (10s Hard Cap + Instant CSP-Safe Local Python Fallback)
    let _pyodideInstance = null;
    let _pyodideLoading = null;
    let _pyUseLocalFallback = false;

    function runFastPythonLocal(code) {
      const out = [];
      const env = Object.create(null);
      const pyStr = (v) => {
        if (v === null || v === undefined) return 'None';
        if (v === true) return 'True';
        if (v === false) return 'False';
        if (Array.isArray(v)) return '[' + v.map(x => typeof x === 'string' ? `'${x}'` : pyStr(x)).join(', ') + ']';
        return String(v);
      };
      const builtins = {
        len: (x) => (x && typeof x.length === 'number') ? x.length : (x && typeof x === 'object' ? Object.keys(x).length : 0),
        int: (x) => parseInt(x, 10) || 0,
        float: (x) => parseFloat(x) || 0,
        str: (x) => pyStr(x),
        bool: (x) => Boolean(x && (!Array.isArray(x) || x.length > 0)),
        abs: Math.abs,
        round: (x, d = 0) => { const f = Math.pow(10, d); return Math.round(x * f) / f; },
        min: (...a) => Math.min(...(a.length === 1 && Array.isArray(a[0]) ? a[0] : a)),
        max: (...a) => Math.max(...(a.length === 1 && Array.isArray(a[0]) ? a[0] : a)),
        sum: (a) => (Array.isArray(a) ? a : []).reduce((acc, x) => acc + Number(x), 0),
        sorted: (a, rev = false) => { const c = [...a].sort((x, y) => x < y ? -1 : x > y ? 1 : 0); return rev ? c.reverse() : c; },
        list: (a) => Array.isArray(a) ? [...a] : Array.from(a || []),
        range: (...args) => {
          let start = 0, stop = 0, step = 1;
          if (args.length === 1) stop = args[0];
          else if (args.length >= 2) { start = args[0]; stop = args[1]; if (args.length === 3) step = args[2]; }
          const res = [];
          if (step > 0) for (let i = start; i < stop; i += step) res.push(i);
          else if (step < 0) for (let i = start; i > stop; i += step) res.push(i);
          return res;
        },
        enumerate: (a, start = 0) => (Array.isArray(a) ? a : []).map((v, i) => [start + i, v]),
        zip: (a, b) => (a || []).slice(0, Math.min((a || []).length, (b || []).length)).map((v, i) => [v, b[i]]),
        all: (a) => (Array.isArray(a) ? a : []).every(Boolean),
        any: (a) => (Array.isArray(a) ? a : []).some(Boolean),
        print: (...args) => { out.push(args.map(a => typeof a === 'string' ? a : pyStr(a)).join(' ')); }
      };

      function tokenize(src) {
        const toks = [];
        let i = 0;
        while (i < src.length) {
          const ch = src[i];
          if (ch === ' ' || ch === '\t') { i++; continue; }
          if ((ch === 'f' || ch === 'F') && (src[i + 1] === '"' || src[i + 1] === "'")) {
            const q = src[i + 1]; i += 2; let s = '';
            while (i < src.length && src[i] !== q) {
              if (src[i] === '\\' && i + 1 < src.length) {
                const nx = src[i + 1];
                s += nx === 'n' ? '\n' : (nx === 't' ? '\t' : nx);
                i += 2;
              } else { s += src[i++]; }
            }
            i++;
            toks.push({ t: 'FSTR', v: s });
            continue;
          }
          if (ch === '"' || ch === "'") {
            const q = ch; i++; let s = '';
            while (i < src.length && src[i] !== q) {
              if (src[i] === '\\' && i + 1 < src.length) {
                const nx = src[i + 1];
                s += nx === 'n' ? '\n' : (nx === 't' ? '\t' : nx);
                i += 2;
              } else { s += src[i++]; }
            }
            i++;
            toks.push({ t: 'STR', v: s });
            continue;
          }
          if (/[0-9]/.test(ch)) {
            let num = '';
            while (i < src.length && /[0-9.]/.test(src[i])) num += src[i++];
            toks.push({ t: 'NUM', v: num.includes('.') ? parseFloat(num) : parseInt(num, 10) });
            continue;
          }
          if (/[A-Za-z_]/.test(ch)) {
            let id = '';
            while (i < src.length && /[A-Za-z0-9_]/.test(src[i])) id += src[i++];
            toks.push({ t: 'ID', v: id });
            continue;
          }
          const two = src.slice(i, i + 2);
          if (['**', '//', '==', '!=', '<=', '>='].includes(two)) {
            toks.push({ t: 'OP', v: two }); i += 2; continue;
          }
          toks.push({ t: 'OP', v: ch }); i++;
        }
        return toks;
      }

      function evalExpr(exprStr, scope) {
        const toks = tokenize(exprStr.trim());
        let p = 0;
        const pk = () => toks[p];
        const eat = (t, v) => {
          const cur = toks[p];
          if (!cur || (t && cur.t !== t) || (v && cur.v !== v)) throw new Error('Syntax error near ' + (cur ? cur.v : 'end'));
          p++; return cur;
        };
        const isKw = (w) => toks[p] && toks[p].t === 'ID' && toks[p].v === w;

        function parseTop() {
          let val = parseOr();
          if (isKw('if')) {
            p++;
            const cond = parseOr();
            eat('ID', 'else');
            const alt = parseTop();
            return cond ? val : alt;
          }
          return val;
        }
        function parseOr() {
          let v = parseAnd();
          while (isKw('or')) { p++; const r = parseAnd(); v = v || r; }
          return v;
        }
        function parseAnd() {
          let v = parseNot();
          while (isKw('and')) { p++; const r = parseNot(); v = v && r; }
          return v;
        }
        function parseNot() {
          if (isKw('not')) { p++; return !parseNot(); }
          return parseCmp();
        }
        function parseCmp() {
          let left = parseAdd();
          while (toks[p] && (['==', '!=', '<', '>', '<=', '>='].includes(toks[p].v) || isKw('in') || isKw('not'))) {
            if (isKw('not') && toks[p + 1] && toks[p + 1].t === 'ID' && toks[p + 1].v === 'in') {
              p += 2; const right = parseAdd();
              left = typeof right === 'string' ? !right.includes(String(left)) : !(Array.isArray(right) && right.includes(left));
            } else if (isKw('in')) {
              p++; const right = parseAdd();
              left = typeof right === 'string' ? right.includes(String(left)) : (Array.isArray(right) && right.includes(left));
            } else {
              const op = toks[p++].v;
              const right = parseAdd();
              if (op === '==') left = left === right;
              else if (op === '!=') left = left !== right;
              else if (op === '<') left = left < right;
              else if (op === '>') left = left > right;
              else if (op === '<=') left = left <= right;
              else if (op === '>=') left = left >= right;
            }
          }
          return left;
        }
        function parseAdd() {
          let v = parseMul();
          while (toks[p] && toks[p].t === 'OP' && (toks[p].v === '+' || toks[p].v === '-')) {
            const op = toks[p++].v; const r = parseMul();
            v = op === '+' ? (typeof v === 'string' || typeof r === 'string' ? String(v) + String(r) : (Array.isArray(v) && Array.isArray(r) ? v.concat(r) : v + r)) : v - r;
          }
          return v;
        }
        function parseMul() {
          let v = parseUnary();
          while (toks[p] && toks[p].t === 'OP' && ['*', '/', '//', '%'].includes(toks[p].v)) {
            const op = toks[p++].v; const r = parseUnary();
            if (op === '*') v = typeof v === 'string' ? v.repeat(r) : v * r;
            else if (op === '/') v = v / r;
            else if (op === '//') v = Math.floor(v / r);
            else v = ((v % r) + r) % r;
          }
          return v;
        }
        function parseUnary() {
          if (toks[p] && toks[p].t === 'OP' && toks[p].v === '-') { p++; return -parseUnary(); }
          if (toks[p] && toks[p].t === 'OP' && toks[p].v === '+') { p++; return +parseUnary(); }
          return parsePow();
        }
        function parsePow() {
          let v = parsePostfix();
          if (toks[p] && toks[p].t === 'OP' && toks[p].v === '**') { p++; v = Math.pow(v, parseUnary()); }
          return v;
        }
        function parsePostfix() {
          let v = parsePrimary();
          while (toks[p] && toks[p].t === 'OP') {
            if (toks[p].v === '.') {
              p++;
              const m = eat('ID').v;
              if (toks[p] && toks[p].v === '(') {
                p++;
                const args = [];
                while (toks[p] && toks[p].v !== ')') {
                  args.push(parseTop());
                  if (toks[p] && toks[p].v === ',') p++;
                }
                eat('OP', ')');
                if (typeof v === 'string') {
                  if (m === 'lower') v = v.toLowerCase();
                  else if (m === 'upper') v = v.toUpperCase();
                  else if (m === 'strip') v = v.trim();
                  else if (m === 'split') v = args.length ? v.split(args[0]) : v.trim().split(/\s+/);
                  else if (m === 'join') v = (args[0] || []).join(v);
                  else if (m === 'replace') v = v.split(args[0]).join(args[1]);
                } else if (Array.isArray(v)) {
                  if (m === 'append') { v.push(args[0]); v = null; }
                  else if (m === 'pop') v = v.pop();
                }
              }
            } else if (toks[p].v === '[') {
              p++;
              const idx = parseTop();
              eat('OP', ']');
              v = idx < 0 && (Array.isArray(v) || typeof v === 'string') ? v[v.length + idx] : v[idx];
            } else if (toks[p].v === '(') {
              p++;
              // Support generator expression inside single-arg call like all(... for ... in ...) or sum(... for ... in ...)
              const saveP = p;
              let hasFor = false;
              let depth = 0;
              for (let k = p; k < toks.length; k++) {
                if (toks[k].v === '(' || toks[k].v === '[') depth++;
                else if (toks[k].v === ')' || toks[k].v === ']') { if (depth === 0) break; depth--; }
                else if (depth === 0 && toks[k].t === 'ID' && toks[k].v === 'for') { hasFor = true; break; }
              }
              if (hasFor) {
                const items = evalComprehension(')', scope);
                eat('OP', ')');
                v = v(items);
              } else {
                const args = [];
                while (toks[p] && toks[p].v !== ')') {
                  args.push(parseTop());
                  if (toks[p] && toks[p].v === ',') p++;
                }
                eat('OP', ')');
                if (typeof v !== 'function') throw new Error('Not callable');
                v = v(...args);
              }
            } else break;
          }
          return v;
        }
        function sliceToksToString(arr) {
          return arr.map(t => t.t === 'STR' ? JSON.stringify(t.v) : (t.t === 'FSTR' ? 'f' + JSON.stringify(t.v) : t.v)).join(' ');
        }
        function evalComprehension(endChar, outerScope) {
          // Parse body tokens until top-level 'for'
          let depth = 0;
          const bodyToks = [];
          while (p < toks.length) {
            const cur = toks[p];
            if ((cur.v === '(' || cur.v === '[') ) depth++;
            else if (cur.v === ')' || cur.v === ']') depth--;
            if (depth === 0 && cur.t === 'ID' && cur.v === 'for') break;
            bodyToks.push(toks[p++]);
          }
          eat('ID', 'for');
          const vars = [];
          while (toks[p] && !(toks[p].t === 'ID' && toks[p].v === 'in')) {
            if (toks[p].t === 'ID') vars.push(toks[p].v);
            p++;
          }
          eat('ID', 'in');
          // Collect iterable tokens until top-level 'if' or endChar
          depth = 0;
          const iterToks = [];
          while (p < toks.length) {
            const cur = toks[p];
            if (depth === 0 && cur.v === endChar) break;
            if (depth === 0 && cur.t === 'ID' && cur.v === 'if') break;
            if (cur.v === '(' || cur.v === '[') depth++;
            else if (cur.v === ')' || cur.v === ']') depth--;
            iterToks.push(toks[p++]);
          }
          let condToks = null;
          if (isKw('if')) {
            p++;
            depth = 0;
            condToks = [];
            while (p < toks.length) {
              const cur = toks[p];
              if (depth === 0 && cur.v === endChar) break;
              if (cur.v === '(' || cur.v === '[') depth++;
              else if (cur.v === ')' || cur.v === ']') depth--;
              condToks.push(toks[p++]);
            }
          }
          const iterVal = evalExpr(sliceToksToString(iterToks), outerScope);
          const bodyExpr = sliceToksToString(bodyToks);
          const condExpr = condToks ? sliceToksToString(condToks) : null;
          const res = [];
          for (const item of (iterVal || [])) {
            const child = Object.create(outerScope);
            if (vars.length === 1) child[vars[0]] = item;
            else vars.forEach((vn, idx) => { child[vn] = Array.isArray(item) ? item[idx] : undefined; });
            if (!condExpr || evalExpr(condExpr, child)) {
              res.push(evalExpr(bodyExpr, child));
            }
          }
          return res;
        }
        function formatFString(tmpl) {
          return tmpl.replace(/\{([^}]+)\}/g, (_, inner) => {
            let expr = inner, pad = 0;
            const colIdx = inner.lastIndexOf(':');
            if (colIdx !== -1 && /^\d+$/.test(inner.slice(colIdx + 1).trim())) {
              expr = inner.slice(0, colIdx);
              pad = parseInt(inner.slice(colIdx + 1).trim(), 10);
            }
            const val = pyStr(evalExpr(expr, scope));
            return pad > val.length ? val + ' '.repeat(pad - val.length) : val;
          });
        }
        function parsePrimary() {
          const cur = pk();
          if (!cur) throw new Error('Unexpected end of expression');
          if (cur.t === 'NUM' || cur.t === 'STR') { p++; return cur.v; }
          if (cur.t === 'FSTR') { p++; return formatFString(cur.v); }
          if (cur.t === 'ID') {
            p++;
            if (cur.v === 'True') return true;
            if (cur.v === 'False') return false;
            if (cur.v === 'None') return null;
            if (cur.v in scope) return scope[cur.v];
            if (cur.v in builtins) return builtins[cur.v];
            throw new Error(`NameError: name '${cur.v}' is not defined`);
          }
          if (cur.t === 'OP' && cur.v === '(') {
            p++;
            if (toks[p] && toks[p].v === ')') { p++; return []; }
            const first = parseTop();
            if (toks[p] && toks[p].v === ',') {
              const tup = [first];
              while (toks[p] && toks[p].v === ',') { p++; if (toks[p] && toks[p].v !== ')') tup.push(parseTop()); }
              eat('OP', ')');
              return tup;
            }
            eat('OP', ')');
            return first;
          }
          if (cur.t === 'OP' && cur.v === '[') {
            p++;
            if (toks[p] && toks[p].v === ']') { p++; return []; }
            let depth = 0, hasFor = false;
            for (let k = p; k < toks.length; k++) {
              if (toks[k].v === '[' || toks[k].v === '(') depth++;
              else if (toks[k].v === ']' || toks[k].v === ')') { if (depth === 0) break; depth--; }
              else if (depth === 0 && toks[k].t === 'ID' && toks[k].v === 'for') { hasFor = true; break; }
            }
            if (hasFor) {
              const arr = evalComprehension(']', scope);
              eat('OP', ']');
              return arr;
            }
            const arr = [];
            while (toks[p] && toks[p].v !== ']') {
              arr.push(parseTop());
              if (toks[p] && toks[p].v === ',') p++;
            }
            eat('OP', ']');
            return arr;
          }
          throw new Error('Unexpected token: ' + cur.v);
        }
        return parseTop();
      }

      const rawLines = String(code || '').replace(/\r\n/g, '\n').split('\n');
      const lines = rawLines.map(l => {
        const clean = l.replace(/#(?=(?:[^"']*["'][^"']*["'])*[^"']*$).*$/, '');
        return { indent: (clean.match(/^\s*/)[0] || '').length, text: clean.trim() };
      }).filter(l => l.text.length > 0);

      function runBlock(idx, minIndent, scope) {
        let i = idx;
        while (i < lines.length && lines[i].indent >= minIndent) {
          const line = lines[i];
          const t = line.text;
          if (t.startsWith('def ')) {
            const m = t.match(/^def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*:/);
            if (!m) throw new Error('Invalid def syntax');
            const fnName = m[1];
            const params = m[2].split(',').map(x => x.trim()).filter(Boolean);
            const bodyStart = i + 1;
            let bodyEnd = bodyStart;
            const bodyIndent = lines[bodyStart] ? lines[bodyStart].indent : line.indent + 4;
            while (bodyEnd < lines.length && lines[bodyEnd].indent > line.indent) bodyEnd++;
            scope[fnName] = (...args) => {
              const fnScope = Object.create(scope);
              params.forEach((pn, pi) => { fnScope[pn] = args[pi]; });
              try { runSlice(bodyStart, bodyEnd, bodyIndent, fnScope); } catch (sig) { if (sig && sig.__ret) return sig.v; throw sig; }
              return null;
            };
            i = bodyEnd;
            continue;
          }
          if (t.startsWith('return')) {
            const expr = t.slice(6).trim();
            throw { __ret: true, v: expr ? evalExpr(expr, scope) : null };
          }
          if (t.startsWith('for ')) {
            const m = t.match(/^for\s+(.+?)\s+in\s+(.+):$/);
            if (!m) throw new Error('Invalid for loop');
            const vars = m[1].split(',').map(x => x.trim()).filter(Boolean);
            const iterVal = evalExpr(m[2], scope);
            const bodyStart = i + 1;
            let bodyEnd = bodyStart;
            const bodyIndent = lines[bodyStart] ? lines[bodyStart].indent : line.indent + 4;
            while (bodyEnd < lines.length && lines[bodyEnd].indent > line.indent) bodyEnd++;
            for (const item of (iterVal || [])) {
              if (vars.length === 1) scope[vars[0]] = item;
              else vars.forEach((vn, vi) => { scope[vn] = Array.isArray(item) ? item[vi] : undefined; });
              runSlice(bodyStart, bodyEnd, bodyIndent, scope);
            }
            i = bodyEnd;
            continue;
          }
          if (t.startsWith('while ')) {
            const m = t.match(/^while\s+(.+):$/);
            if (!m) throw new Error('Invalid while loop');
            const bodyStart = i + 1;
            let bodyEnd = bodyStart;
            const bodyIndent = lines[bodyStart] ? lines[bodyStart].indent : line.indent + 4;
            while (bodyEnd < lines.length && lines[bodyEnd].indent > line.indent) bodyEnd++;
            let guard = 0;
            while (evalExpr(m[1], scope)) {
              if (++guard > 50000) throw new Error('Loop limit exceeded (50k)');
              runSlice(bodyStart, bodyEnd, bodyIndent, scope);
            }
            i = bodyEnd;
            continue;
          }
          if (t.startsWith('if ')) {
            const m = t.match(/^if\s+(.+):$/);
            if (!m) throw new Error('Invalid if');
            let matched = Boolean(evalExpr(m[1], scope));
            let j = i + 1;
            const bodyIndent = lines[j] ? lines[j].indent : line.indent + 4;
            let endIf = j;
            while (endIf < lines.length && lines[endIf].indent > line.indent) endIf++;
            if (matched) runSlice(j, endIf, bodyIndent, scope);
            j = endIf;
            while (j < lines.length && lines[j].indent === line.indent && (lines[j].text.startsWith('elif ') || lines[j].text.startsWith('else:'))) {
              const ct = lines[j].text;
              let nextJ = j + 1;
              const bInd = lines[nextJ] ? lines[nextJ].indent : line.indent + 4;
              while (nextJ < lines.length && lines[nextJ].indent > line.indent) nextJ++;
              if (!matched) {
                if (ct.startsWith('elif ')) {
                  const em = ct.match(/^elif\s+(.+):$/);
                  if (em && evalExpr(em[1], scope)) { matched = true; runSlice(j + 1, nextJ, bInd, scope); }
                } else {
                  matched = true; runSlice(j + 1, nextJ, bInd, scope);
                }
              }
              j = nextJ;
            }
            i = j;
            continue;
          }
          const aug = t.match(/^([A-Za-z_]\w*)\s*(\+=|-=|\*=|\/=)\s*(.+)$/);
          if (aug) {
            const v = evalExpr(aug[3], scope);
            if (aug[2] === '+=') scope[aug[1]] = (scope[aug[1]] || 0) + v;
            else if (aug[2] === '-=') scope[aug[1]] = (scope[aug[1]] || 0) - v;
            else if (aug[2] === '*=') scope[aug[1]] = (scope[aug[1]] || 0) * v;
            else if (aug[2] === '/=') scope[aug[1]] = (scope[aug[1]] || 0) / v;
            i++; continue;
          }
          const eqIdx = t.search(/(?<![=!<>])=(?!=)/);
          if (eqIdx !== -1) {
            const lhs = t.slice(0, eqIdx).trim();
            const rhs = t.slice(eqIdx + 1).trim();
            const val = evalExpr(rhs, scope);
            const lhsVars = lhs.split(',').map(x => x.trim()).filter(Boolean);
            if (lhsVars.length === 1) scope[lhsVars[0]] = val;
            else lhsVars.forEach((vn, vi) => { scope[vn] = Array.isArray(val) ? val[vi] : undefined; });
            i++; continue;
          }
          evalExpr(t, scope);
          i++;
        }
        return i;
      }
      function runSlice(startIdx, endIdx, minIndent, scope) {
        let i = startIdx;
        while (i < endIdx) {
          i = runBlock(i, minIndent, scope);
          if (i < endIdx && lines[i].indent < minIndent) break;
        }
      }
      runSlice(0, lines.length, 0, env);
      return out.join('\n') || '(Finished with no output)';
    }
    window.runFastPythonLocal = runFastPythonLocal;

    async function ensurePyodideLoaded() {
      if (_pyodideInstance) return _pyodideInstance;
      if (_pyUseLocalFallback) return null;
      if (_pyodideLoading) return _pyodideLoading;
      const card = document.getElementById('gPyLoaderCard');
      const sub = document.getElementById('gPyLoaderSub');
      const badge = document.getElementById('gPyEngineBadge');
      if (card) card.classList.add('show');
      if (badge) { badge.textContent = 'Starting (≤10s)...'; badge.style.color = 'var(--amber)'; }

      const withTimeout = (promise, ms, msg) => Promise.race([
        promise,
        new Promise((_, reject) => setTimeout(() => reject(new Error(msg)), ms))
      ]);

      _pyodideLoading = (async () => {
        if (typeof loadPyodide !== 'function') {
          if (sub) sub.textContent = 'Checking Python 3 WASM (10s limit, auto-switches to Fast Local Python if slow)...';
          await withTimeout(new Promise((resolve, reject) => {
            const existing = document.querySelector('script[data-pyodide-sdk="1"]');
            if (existing) existing.remove();
            const s = document.createElement('script');
            s.dataset.pyodideSdk = '1';
            s.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
            s.onload = resolve;
            s.onerror = () => reject(new Error('CDN unreachable'));
            document.head.appendChild(s);
          }), 5000, 'CDN timeout');
        }
        if (sub) sub.textContent = 'Starting Python 3 interpreter (10s max)...';
        const py = await withTimeout(
          loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/' }),
          8000,
          'WASM startup timeout'
        );
        _pyodideInstance = py;
        if (card) card.classList.remove('show');
        if (badge) { badge.textContent = 'Python 3 Ready'; badge.style.color = 'var(--green)'; }
        return py;
      })();

      try {
        return await _pyodideLoading;
      } catch (err) {
        _pyodideLoading = null;
        _pyUseLocalFallback = true;
        if (card) card.classList.remove('show');
        if (badge) { badge.textContent = 'Fast Python Ready'; badge.style.color = 'var(--green)'; }
        return null;
      }
    }

    async function runPythonCodeInLab() {
      const code = document.getElementById('gPyEditor')?.value || '';
      const outEl = document.getElementById('gPyConsole');
      const timeEl = document.getElementById('gPyTimeBadge');
      const runBtn = document.getElementById('gPyRunBtn');
      const badge = document.getElementById('gPyEngineBadge');
      if (!code.trim()) return showToast('Enter Python code first');
      if (outEl) { outEl.classList.remove('err'); outEl.textContent = 'Running...'; }
      if (runBtn) runBtn.disabled = true;
      const t0 = performance.now();
      try {
        let py = _pyodideInstance;
        if (!py && !_pyUseLocalFallback) {
          py = await ensurePyodideLoaded();
        }
        if (py) {
          py.globals.set('_itachi_user_code', code);
          const result = await py.runPythonAsync(`
import sys, io, traceback
_buf = io.StringIO()
_old_out, _old_err = sys.stdout, sys.stderr
sys.stdout = sys.stderr = _buf
_err_flag = False
try:
    exec(compile(_itachi_user_code, '<itachi-python>', 'exec'), {})
except Exception:
    _err_flag = True
    traceback.print_exc()
finally:
    sys.stdout, sys.stderr = _old_out, _old_err
(_buf.getvalue(), _err_flag)
`);
          const jsRes = result.toJs();
          const textOut = String(jsRes[0] || '').trim() || '(Finished with no output)';
          const hasErr = !!jsRes[1];
          if (outEl) { outEl.classList.toggle('err', hasErr); outEl.textContent = textOut; }
        } else {
          const textOut = runFastPythonLocal(code);
          if (badge) { badge.textContent = 'Fast Python Ready'; badge.style.color = 'var(--green)'; }
          if (outEl) { outEl.classList.remove('err'); outEl.textContent = textOut; }
        }
        if (timeEl) timeEl.textContent = `${Math.round(performance.now() - t0)} ms`;
      } catch (err) {
        if (outEl) {
          outEl.classList.add('err');
          outEl.textContent = 'Python Error: ' + (err.message || err);
        }
      } finally {
        if (runBtn) runBtn.disabled = false;
      }
    }

    window._v138RunPythonText = async function (codeStr) {
      const code = String(codeStr || '');
      if (!code.trim()) return '(empty Python code)';
      try {
        let py = _pyodideInstance;
        if (!py && !_pyUseLocalFallback) {
          py = await ensurePyodideLoaded();
        }
        if (py) {
          py.globals.set('_itachi_user_code', code);
          const result = await py.runPythonAsync(
            'import sys, io, traceback\n' +
            '_buf = io.StringIO()\n' +
            '_old_out, _old_err = sys.stdout, sys.stderr\n' +
            'sys.stdout = sys.stderr = _buf\n' +
            'try:\n' +
            '    exec(compile(_itachi_user_code, "<itachi-kali>", "exec"), {})\n' +
            'except Exception:\n' +
            '    traceback.print_exc()\n' +
            'finally:\n' +
            '    sys.stdout, sys.stderr = _old_out, _old_err\n' +
            '_buf.getvalue()\n'
          );
          return String(result || '').trim() || '(Finished with no output)';
        }
        return String(runFastPythonLocal(code) || '').trim() || '(Finished with no output)';
      } catch (err) {
        return 'Python Error: ' + (err && err.message ? err.message : String(err));
      }
    };

    window.runPythonFromCodeBlock = function (btn) {
      const code = btn?.closest('.code-block-wrap')?.querySelector('code')?.innerText || '';
      const ed = document.getElementById('gPyEditor');
      if (ed && code) ed.value = code;
      openGView('sub_python');
      setTimeout(runPythonCodeInLab, 180);
    };

    document.getElementById('gStuPythonCard')?.addEventListener('click', () => openGView('sub_python'));
    document.getElementById('gPyRunBtn')?.addEventListener('click', runPythonCodeInLab);
    document.getElementById('gPyClearBtn')?.addEventListener('click', () => {
      const ed = document.getElementById('gPyEditor');
      const out = document.getElementById('gPyConsole');
      if (ed) ed.value = '';
      if (out) { out.classList.remove('err'); out.textContent = 'Cleared.'; }
    });
    document.getElementById('gPySamplePrimes')?.addEventListener('click', () => {
      const ed = document.getElementById('gPyEditor');
      if (ed) ed.value = '# Prime numbers 1-100\nprimes = [n for n in range(2, 101) if all(n % d != 0 for d in range(2, int(n**0.5) + 1))]\nprint(f"Total: {len(primes)}")\nprint(primes)';
    });
    document.getElementById('gPySampleEval')?.addEventListener('click', () => {
      const ed = document.getElementById('gPyEditor');
      if (ed) ed.value = '# Quick Python Eval Scorer\ntests = [("DBMS exam", "18 Dec", "DBMS exam is on 18 Dec"), ("Attendance", "75%", "Minimum 75% required"), ("IPL 2025", "not in notes", "Not in my notes")]\npassed = sum(1 for _, k, a in tests if k.lower() in a.lower())\nfor name, k, a in tests:\n    print(f"{name:12} ->", "PASS" if k.lower() in a.lower() else "FAIL")\nprint(f"\\nScore: {passed}/{len(tests)}")';
    });
    document.getElementById('gPyCopyOutBtn')?.addEventListener('click', async () => {
      const txt = document.getElementById('gPyConsole')?.textContent || '';
      try { await navigator.clipboard.writeText(txt); showToast('Output copied ✓'); } catch { showToast('Copy failed'); }
    });

    // =========================================================================
    // ANDROID BACK BUTTON & HISTORY GUARD (APK / PWA / Mobile Browser Ready)
    // =========================================================================
    (function initAndroidBackSupport() {
      const PARENT_MAP = {
        sub_account: 'settings',
        sub_voice: 'settings',
        sub_worker: 'settings',
        sub_security: 'settings',
        sub_backup: 'settings',
        sub_mcp: 'customise',
        sub_python: 'chat',
        sub_bookmarks: 'library'
      };
      let _lastRootBackTs = 0;

      function armBackGuard() {
        try {
          if (!history.state || !history.state.__itachiGuard) {
            history.pushState({ __itachiGuard: true, ts: Date.now() }, '');
          }
        } catch (__e) { __itachiSilent(__e); }
      }

      // Initialize root + guard entry so first Back press is intercepted
      try {
        history.replaceState({ __itachiRoot: true }, '');
        history.pushState({ __itachiGuard: true, ts: Date.now() }, '');
      } catch (__e) { __itachiSilent(__e); }

      function handleBackPress() {
        // 1. Close Popovers
        const chatPop = document.getElementById('gChatPopover');
        const schedPop = document.getElementById('gSchedFilterPopover');
        if (chatPop?.classList.contains('open') || schedPop?.classList.contains('open')) {
          closePopovers();
          return true;
        }

        // 2. Close '+' Bottom Sheet
        const plusEl = document.getElementById('plusMenu');
        if (plusEl?.classList.contains('open')) {
          if (typeof closePlusMenu === 'function') closePlusMenu();
          else {
            plusEl.classList.remove('open');
            document.getElementById('plusMenuBackdrop')?.classList.remove('open');
          }
          return true;
        }

        // 2.5 Close Discover Video Player, Fullscreen Code Preview, or Plugin Modal first
        const ppVidModal = document.getElementById('ppVideoModal');
        if (ppVidModal?.classList.contains('open')) {
          const vClose = document.getElementById('ppVClose');
          if (vClose) vClose.click();
          else { ppVidModal.classList.remove('open'); ppVidModal.innerHTML = ''; }
          return true;
        }
        const v125Ov = document.getElementById('v125ModalOverlay');
        if (v125Ov?.classList.contains('open')) {
          v125Ov.classList.remove('open');
          return true;
        }
        const v131Prev = document.getElementById('v131PreviewWrap');
        if (v131Prev?.classList.contains('fullscreen')) {
          v131Prev.classList.remove('fullscreen');
          const fsBtn = document.getElementById('v131PrevFsBtn');
          if (fsBtn) fsBtn.textContent = 'Fullscreen';
          return true;
        }

        // 3. Close Full-Screen Preview / Viewer Modal or Any Open Agent/Guide Overlay
        const prevModal = document.getElementById('previewModal');
        if (prevModal?.classList.contains('open')) {
          const closePrev = document.getElementById('closePreviewBtn');
          if (closePrev) closePrev.click();
          else prevModal.classList.remove('open');
          return true;
        }
        if (window.ItachiLiveCall && window.ItachiLiveCall.isActive()) { window.ItachiLiveCall.close(); return true; }
        const openIaModals = Array.from(document.querySelectorAll('.ia-modal-backdrop')).filter(el => getComputedStyle(el).display !== 'none');
        if (openIaModals.length) {
          openIaModals.forEach(el => { el.style.display = 'none'; });
          return true;
        }
        const customOverlayIds = ['iaThemePickerOverlay', 'testGuideOverlay', 'iaSafetyModal', 'iaMissionOverlay', 'iaSwarmOverlay', 'iaV86Overlay', 'iaV87Overlay', 'iaV88Overlay', 'iaV90Overlay', 'iaV91Overlay', 'itachiV109Modal', '__KEEP____KEEP____KEEP____KEEP__itachiV114Modal________', '__KEEP____KEEP____KEEP__itachiV114Modal______', '__KEEP____KEEP__itachiV114Modal____', '__KEEP__itachiV114Modal__', 'itachiV114Modal', 'itachiLocalOnnxModal', 'itachiCehModal'];
        for (const ovId of customOverlayIds) {
          const ovEl = document.getElementById(ovId);
          if (ovEl && ovEl.style.display !== 'none' && getComputedStyle(ovEl).display !== 'none') {
            ovEl.style.display = 'none';
            ovEl.classList.remove('open');
            return true;
          }
        }

        // 4. Close Topmost Open Bottom Sheet (by z-index / DOM order)
        const openSheets = Array.from(document.querySelectorAll('.sheet-backdrop.open'));
        if (openSheets.length) {
          openSheets.sort((a, b) => {
            const za = parseInt(getComputedStyle(a).zIndex, 10) || 60;
            const zb = parseInt(getComputedStyle(b).zIndex, 10) || 60;
            return zb - za;
          });
          const topSheet = openSheets[0];
          const closeBtn = topSheet.querySelector('.sheet-header .icon-btn, [id^="close"]');
          if (closeBtn && typeof closeBtn.click === 'function') {
            closeBtn.click();
            // Ensure it actually closed
            if (topSheet.classList.contains('open')) topSheet.classList.remove('open');
          } else {
            topSheet.classList.remove('open');
          }
          return true;
        }

        // 5. Close Left / Right Navigation Drawers
        const leftDr = document.getElementById('navDrawer');
        const rightDr = document.getElementById('rightDrawer');
        if (leftDr?.classList.contains('open') || rightDr?.classList.contains('open')) {
          if (typeof closeDrawer === 'function') closeDrawer();
          leftDr?.classList.remove('open');
          rightDr?.classList.remove('open');
          document.getElementById('drawerBackdrop')?.classList.remove('open');
          return true;
        }

        // 6. Navigate Back from Sub-Pages or Main Views to Actual Previous View / Chat
        if (currentGView && currentGView !== 'chat') {
          goBackGView('chat');
          return true;
        }

        // 7. On Home/Chat Screen: Double-Back within 2s to exit APK cleanly
        const now = Date.now();
        if (now - _lastRootBackTs > 2000) {
          _lastRootBackTs = now;
          if (typeof showToast === 'function') showToast('Exit karne ke liye dobara Back dabayein');
          return true;
        }
        return false; // Allow actual exit on second Back tap
      }

      window.handleAndroidBackButton = function () {
        const handled = handleBackPress();
        if (handled) armBackGuard();
        return handled;
      };

      window.addEventListener('popstate', () => {
        const handled = handleBackPress();
        if (handled) {
          armBackGuard();
        }
      });

      // Desktop / Keyboard Escape shortcut mirrors Android Back
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          const handled = handleBackPress();
          if (handled) e.preventDefault();
        }
      });
    })();

    // =========================================================================
    // ITACHI v9: MESSAGE BOOKMARKS + API-FREE IMAGE & VIDEO STUDIO ENGINE
    // =========================================================================
    const ITACHI_BM_KEY = 'itachi_bookmarks_v1';

    function loadBookmarks() {
      try {
        const arr = JSON.parse(localStorage.getItem(ITACHI_BM_KEY) || '[]');
        return Array.isArray(arr) ? arr : [];
      } catch { return []; }
    }
    function saveBookmarks(list) {
      try { localStorage.setItem(ITACHI_BM_KEY, JSON.stringify(list)); } catch (__e) { __itachiSilent(__e); }
      updateBookmarkBadges();
    }
    function updateBookmarkBadges() {
      const n = loadBookmarks().length;
      const dEl = document.getElementById('gDrawerBmCount');
      if (dEl) dEl.textContent = String(n);
      const lEl = document.getElementById('gLibBmCountSub');
      if (lEl) lEl.textContent = `${n} bookmarked ${n === 1 ? 'item' : 'items'} (code & study notes)`;
    }

    window.isMessageBookmarked = function (text) {
      const key = String(text || '').trim().slice(0, 140);
      if (!key) return false;
      return loadBookmarks().some(b => b.key === key);
    };

    window.toggleBookmarkReply = function (idx) {
      const chat = typeof getCurrentChat === 'function' ? getCurrentChat() : null;
      const msg = chat?.messages?.[idx];
      if (!msg) return;
      const text = String(msg.activeTabText || msg.text || '').trim();
      if (!text) return;
      const key = text.slice(0, 140);
      const list = loadBookmarks();
      const existingIdx = list.findIndex(b => b.key === key);
      const btn = document.getElementById(`bm_btn_${idx}`);
      if (existingIdx >= 0) {
        list.splice(existingIdx, 1);
        saveBookmarks(list);
        if (btn) {
          btn.classList.remove('bookmarked');
          const poly = btn.querySelector('polygon');
          if (poly) poly.setAttribute('fill', 'none');
        }
        if (typeof showToast === 'function') showToast('Bookmark removed');
      } else {
        list.unshift({
          id: 'bm_' + Date.now(),
          key,
          text,
          chatTitle: chat.title || 'Chat',
          model: msg.modelName || 'Itachi AI',
          time: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ' · ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
        if (list.length > 80) list.length = 80;
        saveBookmarks(list);
        if (btn) {
          btn.classList.add('bookmarked');
          const poly = btn.querySelector('polygon');
          if (poly) poly.setAttribute('fill', 'currentColor');
        }
        if (typeof showToast === 'function') showToast('★ Bookmarked!');
      }
    };

    function renderBookmarksView() {
      const box = document.getElementById('gBmListContainer');
      if (!box) return;
      const q = (document.getElementById('gBmSearchInput')?.value || '').trim().toLowerCase();
      const list = loadBookmarks().filter(b => !q || b.text.toLowerCase().includes(q) || (b.chatTitle || '').toLowerCase().includes(q));
      if (!list.length) {
        box.innerHTML = `<div class="g-card-group" style="padding:24px;text-align:center;color:var(--g-text-sec);font-size:13.5px;">${q ? 'No matching bookmarks found.' : 'Abhi koi bookmark nahi hai. Kisi bhi AI reply ke neeche ★ Star icon dabakar save karein!'}</div>`;
        return;
      }
      box.innerHTML = list.map((b, i) => `
        <div class="g-bm-card">
          <div class="g-bm-meta">
            <span>★ ${escapeHtml(b.chatTitle || 'Saved Note')} · ${escapeHtml(b.model || 'Itachi')}</span>
            <span>${escapeHtml(b.time || '')}</span>
          </div>
          <div class="g-bm-body">${escapeHtml(b.text.slice(0, 1200))}${b.text.length > 1200 ? '...' : ''}</div>
          <div class="g-bm-actions">
            <button type="button" class="secondary-btn" style="height:30px;padding:0 11px;font-size:11.5px;border-radius:9px;" data-act="copyBookmarkItem" data-arg="${b.id}">Copy</button>
            <button type="button" class="secondary-btn" style="height:30px;padding:0 11px;font-size:11.5px;border-radius:9px;color:#f87171;" data-act="deleteBookmarkItem" data-arg="${b.id}">Delete</button>
          </div>
        </div>
      `).join('');
    }
    window.copyBookmarkItem = function (id) {
      const item = loadBookmarks().find(b => b.id === id);
      if (!item) return;
      navigator.clipboard.writeText(item.text).then(() => showToast('Bookmark copied'));
    };
    window.deleteBookmarkItem = function (id) {
      saveBookmarks(loadBookmarks().filter(b => b.id !== id));
      renderBookmarksView();
      showToast('Bookmark deleted');
    };

    document.getElementById('gLibBookmarksCard')?.addEventListener('click', () => {
      renderBookmarksView();
      openGView('sub_bookmarks');
    });
    document.getElementById('gBmSearchInput')?.addEventListener('input', renderBookmarksView);
    document.getElementById('gBmClearAllBtn')?.addEventListener('click', () => {
      if (!loadBookmarks().length) return showToast('No bookmarks to clear');
      if (confirm('Clear all saved bookmarks?')) {
        saveBookmarks([]);
        renderBookmarksView();
        showToast('All bookmarks cleared');
      }
    });
    document.querySelector('.g-dnav-item[data-g-nav="sub_bookmarks"]')?.addEventListener('click', () => {
      setTimeout(renderBookmarksView, 30);
    });
    updateBookmarkBadges();

    // API-Free Image Studio Handler (0 API Key Required)
    async function runFreeImageStudio() {
      const inp = document.getElementById('gFreeImgPrompt');
      const styleSel = document.getElementById('gFreeImgStyle');
      const st = document.getElementById('gFreeImgStatus');
      const out = document.getElementById('gFreeImgOut');
      const img = document.getElementById('gFreeImgPreview');
      const dl = document.getElementById('gFreeImgDownload');
      const btn = document.getElementById('gFreeImgGenBtn');
      const prompt = (inp?.value || '').trim();
      if (!prompt) { showToast('Pehle image prompt likho'); inp?.focus(); return; }
      const fullPrompt = prompt + (styleSel?.value || '');
      if (btn) btn.disabled = true;
      if (st) st.textContent = 'Generating free HD image (no API key)...';
      try {
        const res = await generateRealImage(fullPrompt, null);
        if (img) img.src = res.dataUrl;
        if (dl) dl.href = res.dataUrl;
        if (out) out.classList.add('show');
        if (st) st.textContent = `✓ Done (${res.source || 'Free Flux Studio'})`;
      } catch (e) {
        if (st) st.textContent = 'Error: ' + (e.message || 'Could not generate image');
      } finally {
        if (btn) btn.disabled = false;
      }
    }
    document.getElementById('gFreeImgGenBtn')?.addEventListener('click', runFreeImageStudio);
    document.getElementById('gFreeImgRegenBtn')?.addEventListener('click', runFreeImageStudio);

    // API-Free Video Studio Handler (0 API Key Required)
    async function runFreeVideoStudio() {
      const inp = document.getElementById('gFreeVidPrompt');
      const st = document.getElementById('gFreeVidStatus');
      const out = document.getElementById('gFreeVidOut');
      const vid = document.getElementById('gFreeVidPreview');
      const dl = document.getElementById('gFreeVidDownload');
      const btn = document.getElementById('gFreeVidGenBtn');
      const prompt = (inp?.value || '').trim();
      if (!prompt) { showToast('Pehle video scene likho'); inp?.focus(); return; }
      if (btn) btn.disabled = true;
      if (st) st.textContent = 'Preparing free 6s HD video...';
      try {
        const blobUrl = await renderRealVideoBlob(prompt, null, (msg) => {
          if (st) st.textContent = msg;
        });
        if (vid) { vid.src = blobUrl; vid.play().catch(() => {}); }
        if (dl) dl.href = blobUrl;
        if (out) out.classList.add('show');
        if (st) st.textContent = '✓ 6s HD Video ready (0 API Key)';
      } catch (e) {
        if (st) st.textContent = 'Error: ' + (e.message || 'Video render failed');
      } finally {
        if (btn) btn.disabled = false;
      }
    }
    document.getElementById('gFreeVidGenBtn')?.addEventListener('click', runFreeVideoStudio);
    document.getElementById('gFreeVidEditorBtn')?.addEventListener('click', () => {
      document.getElementById('openVideoEditorBtn')?.click();
    });

    // =========================================================================
    // ITACHI v10: OPTIONAL GEMINI SEMANTIC EMBEDDING FOR RAG (WITH OFFLINE FALLBACK)
    // =========================================================================
    (function initGeminiSemanticRag() {
      const _gemEmbCache = new Map();
      const EMB_MODELS = ['gemini-embedding-001', 'text-embedding-004'];

      function getGeminiKeyForEmb() {
        try {
          const slot = (state.slots || []).find(s => s && s.type === 'gemini' && (s.apiKey || '').trim());
          return slot ? slot.apiKey.trim() : '';
        } catch { return ''; }
      }

      function textHashKey(txt) {
        let h = 2166136261;
        const s = String(txt || '').slice(0, 600);
        for (let i = 0; i < s.length; i++) {
          h ^= s.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        return 'e_' + (h >>> 0).toString(36) + '_' + s.length;
      }

      function cosineSim(a, b) {
        if (!a || !b || a.length !== b.length) return 0;
        let dot = 0, na = 0, nb = 0;
        for (let i = 0; i < a.length; i++) {
          dot += a[i] * b[i];
          na += a[i] * a[i];
          nb += b[i] * b[i];
        }
        const denom = Math.sqrt(na) * Math.sqrt(nb);
        return denom > 0 ? dot / denom : 0;
      }

      async function fetchGeminiEmbedding(text, apiKey) {
        const key = textHashKey(text);
        if (_gemEmbCache.has(key)) return _gemEmbCache.get(key);
        for (const model of EMB_MODELS) {
          try {
            const res = await fetchWithTimeout(
              `https://generativelanguage.googleapis.com/v1beta/models/${model}:embedContent?key=${encodeURIComponent(apiKey)}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  model: `models/${model}`,
                  content: { parts: [{ text: String(text || '').slice(0, 1200) }] }
                })
              },
              8000
            );
            if (res.ok) {
              const data = await res.json();
              const vals = data?.embedding?.values;
              if (Array.isArray(vals) && vals.length) {
                if (_gemEmbCache.size > 400) _gemEmbCache.clear();
                _gemEmbCache.set(key, vals);
                return vals;
              }
            }
          } catch (__e) { __itachiSilent(__e); }
        }
        return null;
      }

      async function fetchGeminiBatchEmbeddings(texts, apiKey) {
        const results = new Array(texts.length).fill(null);
        const toFetch = [];
        texts.forEach((t, i) => {
          const k = textHashKey(t);
          if (_gemEmbCache.has(k)) results[i] = _gemEmbCache.get(k);
          else toFetch.push({ idx: i, text: String(t || '').slice(0, 1200), key: k });
        });
        if (!toFetch.length) return results;

        for (const model of EMB_MODELS) {
          try {
            const requests = toFetch.map(item => ({
              model: `models/${model}`,
              content: { parts: [{ text: item.text }] }
            }));
            const res = await fetchWithTimeout(
              `https://generativelanguage.googleapis.com/v1beta/models/${model}:batchEmbedContents?key=${encodeURIComponent(apiKey)}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ requests })
              },
              10000
            );
            if (res.ok) {
              const data = await res.json();
              const embs = data?.embeddings || [];
              if (embs.length === toFetch.length) {
                embs.forEach((e, j) => {
                  if (Array.isArray(e?.values) && e.values.length) {
                    if (_gemEmbCache.size > 400) _gemEmbCache.clear();
                    _gemEmbCache.set(toFetch[j].key, e.values);
                    results[toFetch[j].idx] = e.values;
                  }
                });
                return results;
              }
            }
          } catch (__e) { __itachiSilent(__e); }
        }
        return results;
      }

      // Sync both toggles (Knowledge Lab + Skills)
      function syncGemEmbedToggles() {
        const on = !!(state && state.useGeminiEmbedding);
        const t1 = document.getElementById('klGeminiEmbedToggle');
        const t2 = document.getElementById('gOptGeminiEmbedToggle');
        if (t1) t1.checked = on;
        if (t2) t2.checked = on;
      }
      function setGemEmbedEnabled(val) {
        state.useGeminiEmbedding = !!val;
        saveState();
        syncGemEmbedToggles();
        if (val && !getGeminiKeyForEmb()) {
          showToast('Gemini Embedding ON (Gemini API key add karo, tab tak offline chalega)');
        } else {
          showToast(val ? '✦ Gemini Semantic RAG ON' : 'Offline Local RAG active');
        }
      }
      document.getElementById('klGeminiEmbedToggle')?.addEventListener('change', function () {
        setGemEmbedEnabled(this.checked);
      });
      document.getElementById('gOptGeminiEmbedToggle')?.addEventListener('change', function () {
        setGemEmbedEnabled(this.checked);
      });
      syncGemEmbedToggles();

      // Enhance window.itachiRag.query with optional Gemini semantic reranking
      if (window.itachiRag && typeof window.itachiRag.query === 'function') {
        const origQuery = window.itachiRag.query;
        window.itachiRag.query = async function (q, k = 4, minCov = 0.34) {
          const localHits = await origQuery(q, Math.max(k, 8), Math.min(minCov, 0.12));
          if (!state.useGeminiEmbedding) {
            return localHits.filter(h => (h.cov || 0) >= minCov).slice(0, k);
          }
          const apiKey = getGeminiKeyForEmb();
          if (!apiKey || !navigator.onLine) {
            return localHits.filter(h => (h.cov || 0) >= minCov).slice(0, k);
          }

          try {
            // Gather candidate chunks from vault + Knowledge Lab docs
            const vaultChunks = typeof getVaultChunks === 'function' ? await getVaultChunks() : [];
            const kbDocsList = (state.kb && Array.isArray(state.kb.docs)) ? state.kb.docs : [];
            const allCands = [];
            vaultChunks.forEach(c => allCands.push({ doc: c.fileName || 'Document', n: c.part || 1, text: c.text }));
            kbDocsList.forEach(d => {
              const parts = window.itachiRag.chunkText(d.text || '');
              parts.forEach((txt, idx) => allCands.push({ doc: d.name || 'Doc', n: idx + 1, text: txt }));
            });

            const pool = allCands.slice(0, 24);
            if (!pool.length) return localHits.slice(0, k);

            const qEmb = await fetchGeminiEmbedding(q, apiKey);
            if (!qEmb) return localHits.filter(h => (h.cov || 0) >= minCov).slice(0, k);

            const cEmbs = await fetchGeminiBatchEmbeddings(pool.map(c => c.text), apiKey);
            const lexMap = new Map(localHits.map(h => [h.text, h.score || 0]));
            const seen = new Set();

            const ranked = pool.map((c, i) => {
              const sim = cEmbs[i] ? Math.max(0, cosineSim(qEmb, cEmbs[i])) : 0;
              const lex = lexMap.get(c.text) || 0;
              const blended = +(0.7 * sim + 0.3 * lex).toFixed(3);
              return { doc: c.doc, n: c.n, text: c.text, cov: Math.max(sim, lex), score: blended, semantic: true };
            })
              .filter(x => x.score >= 0.36 && !seen.has(x.text) && seen.add(x.text))
              .sort((a, b) => b.score - a.score)
              .slice(0, k);

            return ranked.length ? ranked : localHits.filter(h => (h.cov || 0) >= minCov).slice(0, k);
          } catch {
            return localHits.filter(h => (h.cov || 0) >= minCov).slice(0, k);
          }
        };
      }
    })();

    // =========================================================================
    // BATCH 1: CRITICAL SECURITY HARDENING (URL Scheme Guard & Link Hardening)
    // =========================================================================
    window.isSafeExternalUrl = function (rawUrl) {
      const s = String(rawUrl || '').trim();
      if (!s || /^[\u0000-\u001F\u007F]/.test(s)) return false;
      if (/^(?:javascript|data|vbscript|file|blob):/i.test(s)) return false;
      try {
        const u = new URL(s);
        return u.protocol === 'http:' || u.protocol === 'https:';
      } catch {
        return false;
      }
    };

    window.sanitizeSafeHref = function (rawUrl, fallback = '#') {
      return window.isSafeExternalUrl(rawUrl) ? String(rawUrl).trim() : fallback;
    };

    // Harden links rendered from markdown so non-http(s) URLs are neutralized safely
    if (typeof renderMarkdown === 'function') {
      const _origRenderMarkdown = renderMarkdown;
      renderMarkdown = function (text) {
        let out = _origRenderMarkdown(text);
        out = out.replace(/<a\s+([^>]*?)href=["']([^"']*)["']([^>]*)>/gi, (full, pre, hrefVal, post) => {
          const decodedHref = hrefVal.replace(/&amp;/g, '&');
          if (!window.isSafeExternalUrl(decodedHref)) {
            return `<span ${pre}${post} style="color:#a1a1aa;text-decoration:none;">`;
          }
          const hasRel = /\brel=/i.test(pre + post);
          const relAttr = hasRel ? '' : ' rel="noopener noreferrer"';
          return `<a ${pre}href="${hrefVal}"${relAttr}${post}>`;
        });
        return out;
      };
    }

    // =========================================================================
    // BATCH 2: BROKEN CORE FEATURES & RUNTIME/API WIRING
    // =========================================================================
    (function wireBatch2CoreFeatures() {
      // 1. Customise -> Private Vault & Passcode Lock
      document.getElementById('gCustVaultBtn')?.addEventListener('click', () => {
        if (typeof openGView === 'function') openGView('sub_security');
      });

      // 2. Library Media Grid Shortcuts
      document.getElementById('gLibMediaVault')?.addEventListener('click', () => {
        if (typeof openGView === 'function') openGView('sub_security');
      });
      document.getElementById('gLibMediaCtrl')?.addEventListener('click', () => {
        if (typeof openControlCenterModal === 'function') openControlCenterModal();
        else document.getElementById('controlCenterSheet')?.classList.add('open');
      });
      document.getElementById('gLibMediaMem')?.addEventListener('click', () => {
        const memSheet = document.getElementById('memoryHubSheet');
        if (memSheet) memSheet.classList.add('open');
      });
      document.getElementById('gLibMediaCode')?.addEventListener('click', () => {
        if (typeof openGView === 'function') openGView('chat');
        if (typeof setToolMode === 'function') setToolMode('html');
        document.getElementById('chatInput')?.focus();
      });

      // 3. Guard against unhandled promise rejections in app runtime
      window.addEventListener('unhandledrejection', (ev) => {
        try {
          console.warn('Handled async rejection:', ev?.reason);
        } catch (__e) { __itachiSilent(__e); }
      });
    })();

    // =========================================================================
    // BATCH 3: DATA LOSS PROTECTION & RUNTIME STABILITY GUARD
    // =========================================================================
    (function initBatch3DataGuard() {
      const BACKUP_MIRROR_KEY = 'itachi_v13_safety_mirror_v1';
      let _mirrorTimer = null;

      window.writeSafetyMirror = function () {
        try {
          if (typeof state === 'undefined' || !state) return;
          const slim = {
            ts: Date.now(),
            userName: state.userName || 'Pratyush',
            mode: state.mode || 'auto-fallback',
            voiceGender: state.voiceGender || 'female',
            voiceStyle: state.voiceStyle || 'natural',
            chatsCount: Array.isArray(state.chats) ? state.chats.length : 0,
            privateCount: Array.isArray(state.privateChats) ? state.privateChats.length : 0,
            currentChatId: state.currentChatId || null
          };
          localStorage.setItem(BACKUP_MIRROR_KEY, JSON.stringify(slim));
        } catch (__e) { __itachiSilent(__e); }
      };

      window.__registerSaveStateHook({
        after() {
          clearTimeout(_mirrorTimer);
          _mirrorTimer = setTimeout(() => {
            try { window.writeSafetyMirror(); } catch (__e) { __itachiSilent(__e); }
          }, 250);
        }
      });

      // Flush safety mirror when page is backgrounded / hidden on mobile/APK
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
          try { window.writeSafetyMirror(); } catch (__e) { __itachiSilent(__e); }
        }
      });

      try { window.writeSafetyMirror(); } catch (__e) { __itachiSilent(__e); }
    })();

    // =========================================================================
    // ROUND 4: STORAGE & JSON RESILIENCE HELPERS
    // =========================================================================
    window.safeParseJson = function (raw, fallback = null) {
      if (typeof raw !== 'string' || !raw.trim()) return fallback;
      try {
        return JSON.parse(raw);
      } catch {
        return fallback;
      }
    };

    window.safeWriteStorage = function (key, valueStr) {
      try {
        localStorage.setItem(String(key), String(valueStr));
        return true;
      } catch {
        return false;
      }
    };


    // =========================================================================
    // v17: SESSION-ONLY API KEYS (keys are not written to localStorage)
    // =========================================================================
    (function sessionOnlyKeys() {
      const SK = 'itachi_session_keys_v1';
      const on = () => !(state && state.sessionKeysOnly === false);
      const passcodeActive = () => {
        try { return typeof hasPasscodeLock === 'function' && hasPasscodeLock() && typeof _activeSessionPin !== 'undefined' && !!_activeSessionPin; }
        catch (e) { __itachiSilent(e); return false; }
      };
      const readMap = () => {
        try { return JSON.parse(sessionStorage.getItem(SK) || '{}') || {}; }
        catch (e) { __itachiSilent(e); return {}; }
      };

      // 1) restore keys from this session (survives reloads, dies when app/tab closes)
      try {
        const m = readMap(); let n = 0;
        (state.slots || []).forEach(s => { if (s && !s.apiKey && m[s.id]) { s.apiKey = m[s.id]; n++; } });
        if (n && typeof syncUI === 'function') syncUI();
      } catch (e) { __itachiSilent(e); }

      // 2) scrub plaintext keys left behind in old saved versions
      try {
        if (on() && localStorage.getItem('mini_agi_v9_state')) {
          ['mini_agi_v8_state','mini_agi_v7_state','mini_agi_v6_state','mini_agi_v5_state','mini_agi_v4_state','mini_agi_v3_state','mini_agi_v2_state','mini_agi_v1_state'].forEach(k => {
            try {
              const raw = localStorage.getItem(k); if (!raw) return;
              const o = JSON.parse(raw); let ch = false;
              (o && Array.isArray(o.slots) ? o.slots : []).forEach(s => { if (s && s.apiKey) { s.apiKey = ''; ch = true; } });
              if (ch) localStorage.setItem(k, JSON.stringify(o));
            } catch (e) { __itachiSilent(e); }
          });
        }
      } catch (e) { __itachiSilent(e); }

      // 3) saveState: strip keys from the persisted copy, keep them in sessionStorage
      window.__registerSaveStateHook({
        before() {
          if (!on() || passcodeActive()) return;
          const slots = state.slots || [];
          const backup = slots.map(s => s && s.apiKey);
          const m = {}; slots.forEach(s => { if (s && s.apiKey) m[s.id] = s.apiKey; });
          try { sessionStorage.setItem(SK, JSON.stringify(m)); } catch (e) { __itachiSilent(e); }
          slots.forEach(s => { if (s) s.apiKey = ''; });
          return () => { slots.forEach((s, i) => { if (s) s.apiKey = backup[i] || ''; }); };
        }
      });

      // 4) toggle inside the API sheet
      function addToggle() {
        try {
          if (typeof apiTabs === 'undefined' || !apiTabs || !apiTabs.parentNode) return;
          let row = document.getElementById('sessionKeysRow');
          if (!row) {
            row = document.createElement('label');
            row.id = 'sessionKeysRow';
            row.style.cssText = 'display:flex;align-items:center;gap:8px;margin:8px 0 10px;font-size:12.5px;color:var(--text-sec);cursor:pointer;';
            row.innerHTML = '<input type="checkbox" id="sessionKeysChk"> <span>API keys sirf is session tak (app band = keys delete)</span>';
            apiTabs.parentNode.insertBefore(row, apiTabs);
            row.querySelector('input').addEventListener('change', function () {
              state.sessionKeysOnly = this.checked;
              saveState();
              if (typeof showToast === 'function') showToast(this.checked ? 'Keys ab sirf session tak rahengi' : 'Keys ab device par save rahengi');
            });
          }
          row.querySelector('input').checked = on();
        } catch (e) { __itachiSilent(e); }
      }
      if (typeof renderApiSheet === 'function') {
        const prevR = renderApiSheet;
        renderApiSheet = function () { const r = prevR.apply(this, arguments); addToggle(); return r; };
      }
    })();

    // =========================================================================
    // v24 (Step 3): OFFLINE PWA SERVICE WORKER (HEAVY BODY MUTATIONOBSERVER REMOVED)
    // =========================================================================
    (function registerOfflinePwa() {
      if ('serviceWorker' in navigator && /^https?:$/i.test(location.protocol)) {
        window.addEventListener('load', () => {
          fetch('./sw.js', { method: 'HEAD' }).then((r) => {
            if (r && r.ok) {
              return Promise.resolve(null) /* single-file build: no external sw.js needed */;
            }
          }).catch((__e) => {
            if (window.__itachiSilent) __itachiSilent(__e);
          });
        });
      }
    })();

    // =========================================================================
    // v22 (Step 1): CLEAN KEY VAULT & MEMORY-ONLY PIN (NO PLAINTEXT CACHE)
    // =========================================================================
    (function cleanKeyVaultSecurity() {
      try {
        localStorage.removeItem('itachi_key_cache_v20');
        sessionStorage.removeItem('itachi_key_cache_v20');
        sessionStorage.removeItem('itachi_pin_session_v20');
      } catch (__e) { __itachiSilent(__e); }
    })();

    setTimeout(() => {
      syncGeminiChrome();
      openGView('chat');
    }, 60);
  })();


    // Ensure closing any Full-Screen Hub can jump straight to Home when clicking Home pill
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ia-go-home]');
      if (!btn) return;
      ['iaMissionOverlay','iaSwarmOverlay','iaV86Overlay','iaV87Overlay','iaV88Overlay','iaV90Overlay','iaV91Overlay', 'itachiV109Modal', '__KEEP____KEEP____KEEP____KEEP__itachiV114Modal________', '__KEEP____KEEP____KEEP__itachiV114Modal______', '__KEEP____KEEP__itachiV114Modal____', '__KEEP__itachiV114Modal__', 'itachiV114Modal', 'itachiLocalOnnxModal', 'itachiCehModal'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
      });
      openGView('chat');
    });


    // Auto-add 🏠 Home button in every Full-Screen Hub header so 1 tap returns to Home Page
    setInterval(() => {
      document.querySelectorAll('.ia-modal-card:not(.ia-safety-card) .ia-modal-head').forEach((hd) => {
        if (hd.querySelector('[data-ia-go-home]')) return;
        const closeBtn = hd.querySelector('.ia-close, button');
        const hb = document.createElement('button');
        hb.type = 'button';
        hb.setAttribute('data-ia-go-home', '1');
        hb.className = 'ia-theme-pill-btn';
        hb.style.cssText = 'margin-left:auto;margin-right:8px;height:30px;padding:0 10px;font-size:11.5px;';
        hb.textContent = '🏠 Home';
        if (closeBtn) hd.insertBefore(hb, closeBtn);
        else hd.appendChild(hb);
      });
    }, 600);
    document.addEventListener('click', (e) => {
      if (!e.target.closest('[data-ia-go-home]')) return;
      document.querySelectorAll('.ia-modal-backdrop').forEach((m) => { m.style.display = 'none'; });
      if (typeof openGView === 'function') openGView('chat');
    });


    document.getElementById('gCustSearchInput')?.addEventListener('input', (e) => {
      const q = String(e.target.value || '').toLowerCase().trim();
      document.querySelectorAll('#gViewCustomise .g-tool-row').forEach((row) => {
        row.style.display = (!q || row.textContent.toLowerCase().includes(q)) ? 'flex' : 'none';
      });
    });
