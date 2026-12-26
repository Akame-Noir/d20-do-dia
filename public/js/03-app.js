(function () {
  const STORAGE_KEY = 'd20_do_dia_3d_v2';
  const PREVIEW_CLOUD_KEY = 'd20_preview_mock_cloud_v1';
  const DB = window.D20_MESSAGES || {};
  const VALID_THEMES = { volt: true, cobalt: true, signal: true, mono: true, tauceti: true, glitch: true, mida: true, lab: true };

  const defaultState = {
    theme: 'volt',
    sound: true,
    vibrate: true,
    history: [],
    discovered: {},
    unlockedPhrases: {},
    lastPhraseByNum: {},
    streak: 0,
    bestStreak: 0,
    lastRollDate: null
  };

  let state = loadState();
  let rollMode = 'daily';
  let freeLastRoll = null;
  let freeRecent = [];
  let historyFilter = 'all';
  let selectedFace = null;
  let audioCtx = null;
  let countdownInterval = null;
  let diceEngine = null;

  // Cloud Sync / Auth state
  let cloudState = {
    mode: 'checking', // 'cloud' | 'unconfigured' | 'preview'
    user: null,       // { nick }
    lastSync: null,
    authTab: 'login', // 'login' | 'register' | 'recover'
    pendingRecoveryCode: null
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, defaultState);
      const parsed = JSON.parse(raw);
      const merged = Object.assign({}, defaultState, parsed, {
        discovered: parsed.discovered || {},
        unlockedPhrases: parsed.unlockedPhrases || {},
        lastPhraseByNum: parsed.lastPhraseByNum || {},
        history: Array.isArray(parsed.history) ? parsed.history : []
      });
      if (!VALID_THEMES[merged.theme]) merged.theme = 'volt';
      merged.history.forEach(function (item) {
        const key = String(item.value);
        if (!Array.isArray(merged.unlockedPhrases[key])) merged.unlockedPhrases[key] = [];
        const idx = typeof item.phraseIdx === 'number' ? item.phraseIdx : 0;
        if (merged.unlockedPhrases[key].indexOf(idx) === -1) merged.unlockedPhrases[key].push(idx);
      });
      return merged;
    } catch (e) {
      return Object.assign({}, defaultState);
    }
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function applyCloudData(data) {
    if (!data || typeof data !== 'object') return;
    state = Object.assign({}, defaultState, data, {
      discovered: data.discovered || {},
      unlockedPhrases: data.unlockedPhrases || {},
      lastPhraseByNum: data.lastPhraseByNum || {},
      history: Array.isArray(data.history) ? data.history : []
    });
    if (!VALID_THEMES[state.theme]) state.theme = 'volt';
    saveState();
  }

  function getTodayKey() {
    const now = new Date();
    return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  }

  function getYesterdayKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function formatLongDate(dateObj) {
    const months = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
    return String(dateObj.getDate()).padStart(2, '0') + ' ' + months[dateObj.getMonth()] + ' ' + dateObj.getFullYear();
  }

  function formatShortDate(dateKey) {
    const p = dateKey.split('-');
    return p.length === 3 ? p[2] + '/' + p[1] : dateKey;
  }

  function getCurrentSlotInfo(nowObj) {
    const now = nowObj || new Date();
    const dateKey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    const period = now.getHours() < 12 ? 'AM' : 'PM';
    return {
      dateKey: dateKey,
      period: period,
      slotKey: dateKey + '#' + period,
      cycleLabel: period === 'AM' ? 'CICLO 00H' : 'CICLO 12H',
      nextResetLabel: period === 'AM' ? '12:00' : '00:00'
    };
  }

  function getItemSlotKey(item) {
    if (!item) return '';
    if (item.slot && typeof item.slot === 'string') return item.slot;
    const h = item.ts ? new Date(item.ts).getHours() : 0;
    return item.date + '#' + (h < 12 ? 'AM' : 'PM');
  }

  let lastRenderedSlotKey = getCurrentSlotInfo().slotKey;

  function getTodayRoll() {
    const info = getCurrentSlotInfo();
    return state.history.find(function (item) {
      return getItemSlotKey(item) === info.slotKey;
    }) || null;
  }

  function secureRandInt(max) {
    if (max <= 1) return 0;
    if (window.crypto && window.crypto.getRandomValues) {
      const arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      return arr[0] % max;
    }
    return Math.floor(Math.random() * max);
  }

  function pickRandomPhraseIndex(num) {
    const entry = DB[num] || DB[10];
    const total = entry.phrases.length;
    const key = String(num);
    if (!Array.isArray(state.unlockedPhrases[key])) state.unlockedPhrases[key] = [];
    const unlocked = state.unlockedPhrases[key];

    // No-repeat pool: only pick uncollected phrases for this face until 20/20 are collected
    const remaining = [];
    for (let i = 0; i < total; i++) {
      if (unlocked.indexOf(i) === -1) remaining.push(i);
    }

    let idx;
    if (remaining.length > 0) {
      idx = remaining[secureRandInt(remaining.length)];
    } else {
      // Face 20/20 complete: all phrases re-enter RNG (avoiding immediate back-to-back repeat)
      const lastIdx = state.lastPhraseByNum[key];
      let tries = 0;
      do {
        idx = secureRandInt(total);
        tries++;
      } while (idx === lastIdx && total > 1 && tries < 6);
    }

    state.lastPhraseByNum[key] = idx;
    const isNewPhrase = unlocked.indexOf(idx) === -1;
    if (isNewPhrase) unlocked.push(idx);
    return { idx: idx, isNewPhrase: isNewPhrase };
  }

  function getPhraseData(num, phraseIdx) {
    const entry = DB[num] || DB[10];
    const safeIdx = (typeof phraseIdx === 'number' && entry.phrases[phraseIdx]) ? phraseIdx : 0;
    return {
      tier: entry.tier,
      title: entry.title,
      msg: entry.phrases[safeIdx],
      index: safeIdx + 1,
      total: entry.phrases.length
    };
  }

  function getTotalUnlockedPhrases() {
    let total = 0;
    for (let i = 1; i <= 20; i++) {
      const arr = state.unlockedPhrases[String(i)];
      if (Array.isArray(arr)) total += arr.length;
    }
    return total;
  }

  let noiseBuffer = null;
  let currentCharge = 0;

  function getAudioCtx() {
    if (!state.sound) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      if (!noiseBuffer) {
        const len = Math.floor(audioCtx.sampleRate * 0.25);
        noiseBuffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      return audioCtx;
    } catch (e) {
      return null;
    }
  }

  function playMarathonShakeTick(charge) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const c = Math.max(0, Math.min(1, charge || 0));
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400 + c * 1800, now);
      bp.Q.setValueAtTime(3.2, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.032, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);
      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.018);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760 + c * 920 + Math.random() * 90, now);
      osc.frequency.exponentialRampToValueAtTime(520 + c * 620, now + 0.022);
      gain.gain.setValueAtTime(0.022, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.026);
    } catch (e) {}
  }

  function playMarathonLaunch() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(520, now);
      bp.frequency.exponentialRampToValueAtTime(2100, now + 0.085);
      bp.Q.setValueAtTime(1.8, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.055, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.1);

      const sub = ctx.createOscillator();
      const sGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(165, now);
      sub.frequency.exponentialRampToValueAtTime(62, now + 0.07);
      sGain.gain.setValueAtTime(0.06, now);
      sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      sub.connect(sGain);
      sGain.connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 0.08);
    } catch (e) {}
  }

  function playMarathonBounce(count) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const step = Math.min(count || 1, 7);
      const pitchBoost = 1 + step * 0.055;

      // 1) Ceramic/carbon composite shell impact transient
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1750 * pitchBoost, now);
      bp.Q.setValueAtTime(2.6, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.095, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.032);

      // 2) Hollow synth-polymer body resonance (Marathon shell clack)
      const body = ctx.createOscillator();
      const bGain = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(340 * pitchBoost, now);
      body.frequency.exponentialRampToValueAtTime(135 * pitchBoost, now + 0.055);
      bGain.gain.setValueAtTime(0.075, now);
      bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      body.connect(bGain);
      bGain.connect(ctx.destination);
      body.start(now);
      body.stop(now + 0.065);

      // 3) Crisp HUD telemetry hit-marker micro-ping
      const ping = ctx.createOscillator();
      const pGain = ctx.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(1920 * pitchBoost, now + 0.004);
      ping.frequency.exponentialRampToValueAtTime(1480 * pitchBoost, now + 0.032);
      pGain.gain.setValueAtTime(0.028, now + 0.004);
      pGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
      ping.connect(pGain);
      pGain.connect(ctx.destination);
      ping.start(now + 0.004);
      ping.stop(now + 0.04);
    } catch (e) {}
  }

  function playMarathonLock(value) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const playPip = function (freq, startOffset, dur, vol, type) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(vol, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + dur + 0.005);
      };

      if (value === 20) {
        playPip(880, 0.0, 0.075, 0.055, 'triangle');
        playPip(1318.5, 0.055, 0.085, 0.06, 'triangle');
        playPip(1760, 0.115, 0.18, 0.065, 'sine');
        playPip(2637, 0.12, 0.14, 0.025, 'sine');
      } else if (value === 1) {
        playPip(310, 0.0, 0.07, 0.055, 'sawtooth');
        playPip(185, 0.065, 0.09, 0.055, 'sawtooth');
        playPip(105, 0.14, 0.14, 0.06, 'triangle');
      } else {
        playPip(125, 0.0, 0.045, 0.05, 'triangle');
        playPip(920, 0.01, 0.042, 0.04, 'sine');
        playPip(1380, 0.058, 0.068, 0.045, 'sine');
      }
    } catch (e) {}
  }

  function vibrate(pattern) {
    if (!state.vibrate) return;
    try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {}
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('show'); }, 2300);
  }

  // -------------------------------------------------------------------------
  // Cloud API Client (Real Cloudflare D1 Worker + seamless Preview Fallback)
  // -------------------------------------------------------------------------
  function isLiveHosted() {
    return location.protocol === 'https:' && location.hostname && location.hostname.indexOf('usercontent') === -1 && location.hostname !== 'localhost';
  }

  function loadPreviewCloud() {
    try {
      const raw = localStorage.getItem(PREVIEW_CLOUD_KEY);
      return raw ? JSON.parse(raw) : { users: {}, current: null };
    } catch (e) { return { users: {}, current: null }; }
  }

  function savePreviewCloud(db) {
    try { localStorage.setItem(PREVIEW_CLOUD_KEY, JSON.stringify(db)); } catch (e) {}
  }

  function makeMockCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 8; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return 'UESC-' + s.slice(0, 4) + '-' + s.slice(4, 8);
  }

  async function apiRequest(path, method, payload) {
    if (!isLiveHosted() || cloudState.mode === 'preview') {
      return handlePreviewMockApi(path, method, payload);
    }
    try {
      const res = await fetch(path, {
        method: method || 'GET',
        credentials: 'same-origin',
        headers: payload ? { 'Content-Type': 'application/json' } : {},
        body: payload ? JSON.stringify(payload) : undefined
      });
      const ct = res.headers.get('content-type') || '';
      if (ct.indexOf('application/json') === -1) {
        cloudState.mode = 'preview';
        return handlePreviewMockApi(path, method, payload);
      }
      const data = await res.json();
      return { ok: res.ok, status: res.status, data: data };
    } catch (e) {
      cloudState.mode = 'preview';
      return handlePreviewMockApi(path, method, payload);
    }
  }

  function handlePreviewMockApi(path, method, payload) {
    cloudState.mode = 'preview';
    const db = loadPreviewCloud();
    if (path === '/api/auth/me') {
      const nick = db.current;
      if (!nick || !db.users[nick.toLowerCase()]) return { ok: true, data: { cloudReady: true, user: null } };
      const u = db.users[nick.toLowerCase()];
      return { ok: true, data: { cloudReady: true, user: { nick: u.nick }, data: u.data, updatedAt: u.updatedAt } };
    }
    if (path === '/api/auth/logout') {
      db.current = null;
      savePreviewCloud(db);
      return { ok: true, data: { ok: true } };
    }
    if (path === '/api/auth/register') {
      const nick = (payload.nick || '').trim();
      if (!/^[a-zA-Z0-9_.-]{3,20}$/.test(nick)) return { ok: false, data: { error: 'Nick deve ter 3 a 20 caracteres (letras, números, _ . -).' } };
      if (!payload.password || payload.password.length < 6) return { ok: false, data: { error: 'Senha deve ter pelo menos 6 caracteres.' } };
      const key = nick.toLowerCase();
      if (db.users[key]) return { ok: false, data: { error: 'Este nick já está em uso.' } };
      const code = makeMockCode();
      db.users[key] = { nick: nick, pass: payload.password, code: code, data: payload.localData || state, updatedAt: Date.now() };
      db.current = nick;
      savePreviewCloud(db);
      return { ok: true, data: { ok: true, user: { nick: nick }, recoveryCode: code, data: db.users[key].data, updatedAt: db.users[key].updatedAt } };
    }
    if (path === '/api/auth/login') {
      const key = (payload.nick || '').trim().toLowerCase();
      const u = db.users[key];
      if (!u || u.pass !== payload.password) return { ok: false, data: { error: 'Nick ou senha incorretos.' } };
      db.current = u.nick;
      u.updatedAt = Date.now();
      savePreviewCloud(db);
      return { ok: true, data: { ok: true, user: { nick: u.nick }, data: u.data, updatedAt: u.updatedAt } };
    }
    if (path === '/api/auth/recover') {
      const key = (payload.nick || '').trim().toLowerCase();
      const u = db.users[key];
      if (!u || u.code !== (payload.recoveryCode || '').trim().toUpperCase()) return { ok: false, data: { error: 'Nick ou código UESC inválido.' } };
      if (!payload.newPassword || payload.newPassword.length < 6) return { ok: false, data: { error: 'Nova senha deve ter pelo menos 6 caracteres.' } };
      u.pass = payload.newPassword;
      u.code = makeMockCode();
      u.updatedAt = Date.now();
      db.current = u.nick;
      savePreviewCloud(db);
      return { ok: true, data: { ok: true, user: { nick: u.nick }, recoveryCode: u.code, data: u.data, updatedAt: u.updatedAt } };
    }
    if (path === '/api/sync') {
      if (!db.current) return { ok: false, data: { error: 'Faça login para sincronizar.' } };
      const u = db.users[db.current.toLowerCase()];
      if (!u) return { ok: false, data: { error: 'Conta não encontrada.' } };
      u.data = payload.data;
      u.updatedAt = Date.now();
      savePreviewCloud(db);
      return { ok: true, data: { ok: true, data: u.data, updatedAt: u.updatedAt } };
    }
    return { ok: false, data: { error: 'Rota inválida.' } };
  }

  async function initCloudSession() {
    const res = await apiRequest('/api/auth/me', 'GET');
    if (res && res.data && res.data.cloudReady === false) {
      cloudState.mode = 'unconfigured';
      cloudState.user = null;
    } else if (res && res.ok && res.data) {
      if (cloudState.mode !== 'preview') cloudState.mode = 'cloud';
      if (res.data.user) {
        cloudState.user = res.data.user;
        cloudState.lastSync = res.data.updatedAt || Date.now();
        if (res.data.data) {
          applyCloudData(res.data.data);
          const t = getTodayRoll();
          if (t && diceEngine) diceEngine.showFace(t.value, false);
        }
      }
    }
    renderAll();
  }

  async function syncToCloud(replaceMode) {
    if (!cloudState.user) return;
    const res = await apiRequest('/api/sync', 'POST', { data: state, replace: !!replaceMode });
    if (res && res.ok && res.data && res.data.data) {
      applyCloudData(res.data.data);
      cloudState.lastSync = res.data.updatedAt || Date.now();
      renderAccountUI();
    }
  }

  function setAuthError(msg) {
    const el = document.getElementById('authErrorBox');
    if (!msg) {
      el.textContent = '';
      el.classList.remove('show');
    } else {
      el.textContent = msg;
      el.classList.add('show');
    }
  }

  function renderAccountUI() {
    const btn = document.getElementById('openAccountBtn');
    const btnLabel = document.getElementById('accountBtnLabel');
    if (cloudState.user) {
      btn.classList.add('signed-in');
      btnLabel.textContent = '@' + cloudState.user.nick;
    } else {
      btn.classList.remove('signed-in');
      btnLabel.textContent = 'CONTA';
    }

    const loggedOutBox = document.getElementById('authLoggedOutView');
    const loggedInBox = document.getElementById('authLoggedInView');
    const recBox = document.getElementById('recoveryResultBox');
    const unconfBox = document.getElementById('cloudUnconfiguredNotice');

    unconfBox.style.display = cloudState.mode === 'unconfigured' ? 'block' : 'none';

    if (cloudState.pendingRecoveryCode) {
      loggedOutBox.style.display = 'none';
      loggedInBox.style.display = 'none';
      recBox.style.display = 'block';
      document.getElementById('recoveryCodeDisplay').textContent = cloudState.pendingRecoveryCode;
      return;
    }

    recBox.style.display = 'none';
    if (cloudState.user) {
      loggedOutBox.style.display = 'none';
      loggedInBox.style.display = 'block';
      document.getElementById('profileNickDisplay').textContent = '@' + cloudState.user.nick;
      const syncTime = cloudState.lastSync
        ? new Date(cloudState.lastSync).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        : 'AGORA';
      const envLabel = cloudState.mode === 'preview' ? 'PREVIEW LOCAL (SIMULADO)' : 'CLOUDFLARE D1 // ATIVO';
      document.getElementById('profileMetaDisplay').innerHTML =
        'STATUS: ' + envLabel + '<br>' +
        'ÚLTIMO SYNC: ' + syncTime + ' · ' + getTotalUnlockedPhrases() + '/400 LOGS NO CODEX';
    } else {
      loggedOutBox.style.display = 'block';
      loggedInBox.style.display = 'none';
      document.querySelectorAll('[data-auth-tab]').forEach(function (t) {
        t.classList.toggle('active', t.getAttribute('data-auth-tab') === cloudState.authTab);
      });
      document.getElementById('formLogin').style.display = cloudState.authTab === 'login' ? 'block' : 'none';
      document.getElementById('formRegister').style.display = cloudState.authTab === 'register' ? 'block' : 'none';
      document.getElementById('formRecover').style.display = cloudState.authTab === 'recover' ? 'block' : 'none';
    }
  }

  function canRollNow() {
    if (rollMode === 'free') return true;
    return !getTodayRoll();
  }

  function handleRollComplete(value, bounces) {
    playMarathonLock(value);
    vibrate(value === 20 ? [20, 40, 25] : 18);

    if (rollMode === 'free') {
      freeLastRoll = { value: value, bounces: bounces || 0 };
      freeRecent.unshift(value);
      if (freeRecent.length > 10) freeRecent = freeRecent.slice(0, 10);
      renderRollView();
      return;
    }

    const today = getTodayKey();
    const wasNewFace = !state.discovered[String(value)];
    state.discovered[String(value)] = (state.discovered[String(value)] || 0) + 1;

    if (state.lastRollDate !== today) {
      if (state.lastRollDate === getYesterdayKey()) state.streak += 1;
      else state.streak = 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      state.lastRollDate = today;
    }

    const slotInfo = getCurrentSlotInfo();
    const picked = pickRandomPhraseIndex(value);
    state.history.unshift({
      date: today,
      slot: slotInfo.slotKey,
      ts: Date.now(),
      value: value,
      phraseIdx: picked.idx,
      bounces: bounces || 0,
      isNew: wasNewFace,
      isNewPhrase: picked.isNewPhrase
    });

    if (state.history.length > 730) state.history = state.history.slice(0, 730);

    saveState();
    renderAll();
    syncToCloud(false);
  }

  function renderThemeAndSettings() {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.querySelectorAll('[data-theme-opt]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-theme-opt') === state.theme);
    });
    document.getElementById('toggleSound').checked = !!state.sound;
    document.getElementById('toggleVibrate').checked = !!state.vibrate;
    if (diceEngine) diceEngine.setTheme(state.theme);
  }

  function renderRollView() {
    document.getElementById('todayDateLabel').textContent = formatLongDate(new Date());
    document.getElementById('headerStreak').textContent = state.streak + (state.streak === 1 ? ' DIA' : ' DIAS');

    document.querySelectorAll('[data-mode]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-mode') === rollMode);
    });

    const rollTitle = document.getElementById('rollTitleHeading');
    const preRollBox = document.getElementById('preRollBox');
    const resultCard = document.getElementById('resultCard');
    const freePanel = document.getElementById('freePanel');
    const dailyProgressBlock = document.getElementById('dailyProgressBlock');
    const arenaWrap = document.getElementById('arenaWrap');
    const arenaStatus = document.getElementById('arenaStatus');
    const arenaBounces = document.getElementById('arenaBounces');

    if (rollMode === 'free') {
      rollTitle.textContent = 'Modo livre';
      preRollBox.style.display = 'none';
      resultCard.style.display = 'none';
      dailyProgressBlock.style.display = 'none';
      freePanel.style.display = 'block';
      arenaWrap.classList.remove('locked');
      arenaStatus.textContent = 'MODO LIVRE // SEM FRASES — JOGUE QUANDO QUISER';

      if (freeLastRoll) {
        document.getElementById('freeNumDisplay').textContent = String(freeLastRoll.value);
        document.getElementById('freeSubDisplay').textContent =
          freeLastRoll.bounces > 0
            ? freeLastRoll.bounces + (freeLastRoll.bounces === 1 ? ' QUIQUE NA ARENA' : ' QUIQUES NA ARENA')
            : 'ROLAGEM DIRETA';
        if (freeLastRoll.bounces > 0) {
          arenaBounces.textContent = freeLastRoll.bounces + (freeLastRoll.bounces === 1 ? ' QUIQUE' : ' QUIQUES');
          arenaBounces.classList.add('visible');
        } else {
          arenaBounces.classList.remove('visible');
        }
      } else {
        document.getElementById('freeNumDisplay').textContent = '--';
        document.getElementById('freeSubDisplay').textContent = 'ARRASTE, SACUDA E LANCE';
        arenaBounces.classList.remove('visible');
      }

      document.getElementById('freeRecentRow').innerHTML = freeRecent.map(function (n) {
        return '<span class="free-chip">' + n + '</span>';
      }).join('');
      return;
    }

    rollTitle.textContent = 'Rolagem diária';
    freePanel.style.display = 'none';
    dailyProgressBlock.style.display = 'block';

    const todayRoll = getTodayRoll();
    if (todayRoll) {
      const info = getPhraseData(todayRoll.value, todayRoll.phraseIdx);
      preRollBox.style.display = 'none';
      resultCard.style.display = 'block';
      arenaWrap.classList.add('locked');
      arenaStatus.textContent = getCurrentSlotInfo().cycleLabel + ' CONCLUÍDO // 2 POR DIA';

      document.getElementById('resNum').textContent = String(todayRoll.value);
      document.getElementById('resTier').textContent = info.tier;
      document.getElementById('resTitle').textContent = info.title;
      document.getElementById('resMsg').textContent = info.msg;
      document.getElementById('resPhraseIdx').textContent = 'LOG #' + String(info.index).padStart(2, '0') + '/' + info.total;
      document.getElementById('resNewBadge').style.display = todayRoll.isNewPhrase ? 'inline' : 'none';

      if (todayRoll.bounces > 0) {
        arenaBounces.textContent = todayRoll.bounces + (todayRoll.bounces === 1 ? ' QUIQUE' : ' QUIQUES');
        arenaBounces.classList.add('visible');
      } else {
        arenaBounces.classList.remove('visible');
      }
    } else {
      preRollBox.style.display = 'block';
      resultCard.style.display = 'none';
      arenaWrap.classList.remove('locked');
      arenaStatus.textContent = 'ARRASTE, SACUDA E SOLTE O D20';
      arenaBounces.classList.remove('visible');
    }

    const discCount = Object.keys(state.discovered).length;
    document.getElementById('discoveredCount').textContent = String(discCount);
    document.getElementById('codexSummaryCount').textContent = getTotalUnlockedPhrases() + '/400 LOGS';

    const faceBar = document.getElementById('faceBar');
    faceBar.innerHTML = '';
    for (let i = 1; i <= 20; i++) {
      const pip = document.createElement('span');
      pip.className = 'face-pip';
      if (state.discovered[String(i)]) pip.classList.add('discovered');
      if (todayRoll && todayRoll.value === i) pip.classList.add('today');
      faceBar.appendChild(pip);
    }

    const diasTxt = state.streak === 1 ? '1 DIA SEGUIDO' : state.streak + ' DIAS SEGUIDOS';
    document.getElementById('ritualStats').textContent = diasTxt + ' // REC ' + state.bestStreak;
    updateCountdown();
  }

  function updateCountdown() {
    const el = document.getElementById('countdownText');
    if (!el) return;
    const now = new Date();
    const slotInfo = getCurrentSlotInfo(now);
    if (slotInfo.slotKey !== lastRenderedSlotKey) {
      lastRenderedSlotKey = slotInfo.slotKey;
      renderRollView();
      return;
    }
    const nextReset = now.getHours() < 12
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0)
      : new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
    const diff = Math.max(0, Math.floor((nextReset.getTime() - now.getTime()) / 1000));
    const hh = String(Math.floor(diff / 3600)).padStart(2, '0');
    const mm = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
    const ss = String(diff % 60).padStart(2, '0');
    if (!getTodayRoll()) {
      el.textContent = 'LIBERADO · RESET ' + slotInfo.nextResetLabel + ' (' + hh + ':' + mm + ':' + ss + ')';
    } else {
      el.textContent = 'RESET ' + slotInfo.nextResetLabel + ' EM ' + hh + ':' + mm + ':' + ss;
    }
  }

  function renderHistoryView() {
    const listEl = document.getElementById('historyList');
    const filtered = state.history.filter(function (item) {
      if (historyFilter === 'low') return item.value <= 6;
      if (historyFilter === 'mid') return item.value >= 7 && item.value <= 13;
      if (historyFilter === 'high') return item.value >= 14;
      return true;
    });

    document.getElementById('historyCountLabel').textContent =
      filtered.length + (filtered.length === 1 ? ' REGISTRO' : ' REGISTROS');

    if (filtered.length === 0) {
      listEl.innerHTML = '<div class="empty-state">NENHUM REGISTRO NESSA FAIXA.<br>FAÇA SUA ROLAGEM DIÁRIA PARA INICIAR O LOG.</div>';
      return;
    }

    listEl.innerHTML = filtered.map(function (item) {
      const info = getPhraseData(item.value, item.phraseIdx);
      const timeStr = new Date(item.ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      return (
        '<div class="history-item">' +
          '<div class="history-num">' + item.value + '</div>' +
          '<div class="history-info">' +
            '<div class="history-top">' +
              '<span class="history-title">' + info.title + '</span>' +
              '<span class="history-date">' + formatShortDate(item.date) + ' · ' + timeStr + '</span>' +
            '</div>' +
            '<div class="history-msg">' + info.msg + '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function renderCodexView() {
    const grid = document.getElementById('facesGrid');
    document.getElementById('facesProgressSub').textContent = getTotalUnlockedPhrases() + ' / 400 DESBLOQUEADAS';

    grid.innerHTML = '';
    for (let i = 1; i <= 20; i++) {
      const key = String(i);
      const unlockedCount = Array.isArray(state.unlockedPhrases[key]) ? state.unlockedPhrases[key].length : 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'face-tile' + (unlockedCount > 0 ? ' discovered' : '') + (selectedFace === i ? ' selected' : '');
      btn.innerHTML =
        '<span class="face-tile-num">' + i + '</span>' +
        '<span class="face-tile-count">' + unlockedCount + '/20</span>';
      btn.addEventListener('click', function () {
        selectedFace = i;
        renderCodexView();
      });
      grid.appendChild(btn);
    }

    const titleEl = document.getElementById('codexFaceTitle');
    const countEl = document.getElementById('codexFaceCount');
    const listEl = document.getElementById('codexList');

    if (selectedFace === null) {
      titleEl.textContent = 'SELECIONE UMA FACE';
      countEl.textContent = Object.keys(state.discovered).length + '/20 FACES';
      listEl.innerHTML = '<div class="empty-state">TOQUE EM QUALQUER NÚMERO ACIMA PARA INSPECIONAR AS FRASES ADQUIRIDAS NO CODEX.</div>';
      return;
    }

    const entry = DB[selectedFace];
    const key = String(selectedFace);
    const unlockedSet = new Set(Array.isArray(state.unlockedPhrases[key]) ? state.unlockedPhrases[key] : []);
    titleEl.textContent = String(selectedFace).padStart(2, '0') + ' // ' + entry.title;
    countEl.textContent = unlockedSet.size + ' / ' + entry.phrases.length + ' ADQUIRIDAS';

    const lockIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';

    const indices = entry.phrases.map(function (_, idx) { return idx; });
    indices.sort(function (a, b) {
      const aU = unlockedSet.has(a) ? 0 : 1;
      const bU = unlockedSet.has(b) ? 0 : 1;
      return aU !== bU ? aU - bU : a - b;
    });

    listEl.innerHTML = indices.map(function (idx) {
      const isUnlocked = unlockedSet.has(idx);
      const code = 'LOG #' + String(idx + 1).padStart(2, '0');
      if (isUnlocked) {
        return (
          '<div class="codex-entry unlocked">' +
            '<div class="codex-entry-top"><span class="codex-code">' + code + ' // DECODIFICADO</span></div>' +
            '<p class="codex-text">' + entry.phrases[idx] + '</p>' +
          '</div>'
        );
      }
      return (
        '<div class="codex-entry locked">' +
          '<div class="codex-entry-top">' +
            '<span class="codex-code">' + code + ' // BLOQUEADO</span>' +
            '<span class="codex-lock-badge">' + lockIcon + ' BLOQUEADO</span>' +
          '</div>' +
          '<p class="codex-text" aria-hidden="true">Dados criptografados aguardando rolagem diária para desbloqueio no arquivo UESC.</p>' +
        '</div>'
      );
    }).join('');
  }

  function renderAll() {
    renderThemeAndSettings();
    renderAccountUI();
    renderRollView();
    renderHistoryView();
    renderCodexView();
  }

  function switchTab(tabName) {
    document.querySelectorAll('.view').forEach(function (v) {
      v.classList.toggle('active', v.id === 'view-' + tabName);
    });
    document.querySelectorAll('.nav-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-tab') === tabName);
    });
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast('COPIADO');
      }).catch(function () { fallbackCopy(text); });
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast('COPIADO'); } catch (e) { showToast('ERRO AO COPIAR'); }
    document.body.removeChild(ta);
  }

  function generateShareCard() {
    const todayRoll = getTodayRoll();
    if (!todayRoll) return null;
    const info = getPhraseData(todayRoll.value, todayRoll.phraseIdx);
    const canvas = document.getElementById('shareCanvas');
    const ctx = canvas.getContext('2d');
    const styles = getComputedStyle(document.documentElement);

    const bg = styles.getPropertyValue('--bg').trim() || '#070809';
    const surface = styles.getPropertyValue('--surface').trim() || '#0e1013';
    const border = styles.getPropertyValue('--border-strong').trim() || '#37404c';
    const text = styles.getPropertyValue('--text').trim() || '#f3f4ef';
    const secondary = styles.getPropertyValue('--text-secondary').trim() || '#98a0ac';
    const accent = styles.getPropertyValue('--accent').trim() || '#c2ff00';
    const accentInk = styles.getPropertyValue('--accent-ink').trim() || '#070809';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 720, 960);
    ctx.fillStyle = accent;
    ctx.fillRect(42, 48, 12, 864);
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.strokeRect(54, 48, 624, 864);

    ctx.fillStyle = text;
    ctx.font = '800 34px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('PROTOCOLO D20 // ARCHIVE LOG', 92, 114);
    ctx.fillStyle = secondary;
    ctx.font = '500 18px "JetBrains Mono", monospace';
    ctx.fillText(formatLongDate(new Date()), 92, 146);

    ctx.save();
    ctx.translate(366, 378);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      const x = Math.cos(a) * 144;
      const y = Math.sin(a) * 144;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = surface;
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -98);
    ctx.lineTo(94, 62);
    ctx.lineTo(-94, 62);
    ctx.closePath();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = '800 96px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(todayRoll.value), 0, 14);
    ctx.restore();

    const tierTxt = info.tier.toUpperCase();
    ctx.font = '700 16px "JetBrains Mono", monospace';
    const pillW = ctx.measureText(tierTxt).width + 28;
    ctx.fillStyle = accent;
    ctx.fillRect(92, 566, pillW, 30);
    ctx.fillStyle = accentInk;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(tierTxt, 106, 581);

    ctx.fillStyle = text;
    ctx.font = '800 44px "Barlow Condensed", sans-serif';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(info.title.toUpperCase(), 92, 650);

    ctx.fillStyle = secondary;
    ctx.font = '400 24px Inter, sans-serif';
    const words = info.msg.split(' ');
    let line = '';
    let y = 702;
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      if (ctx.measureText(testLine).width > 540 && n > 0) {
        ctx.fillText(line.trim(), 92, y);
        line = words[n] + ' ';
        y += 35;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line.trim(), 92, y);

    ctx.fillStyle = secondary;
    ctx.font = '500 16px "JetBrains Mono", monospace';
    ctx.fillText('CODEX ' + getTotalUnlockedPhrases() + '/400  //  ' + state.streak + ' DIAS SEGUIDOS', 92, 870);

    return canvas.toDataURL('image/png');
  }

  // Init 3D Engine
  diceEngine = window.createD20Engine({
    arenaEl: document.getElementById('arenaWrap'),
    canvasEl: document.getElementById('dice3dCanvas'),
    theme: state.theme,
    canInteract: function () {
      if (!canRollNow()) {
        showToast('CICLO ATUAL CONCLUÍDO — RESET ÀS 00H E 12H (OU USE MODO LIVRE)');
        return false;
      }
      return true;
    },
    onChargeChange: function (val) {
      currentCharge = val || 0;
      const pct = Math.round(val * 100);
      document.getElementById('forceFill').style.width = pct + '%';
      document.getElementById('forceVal').textContent = pct + '%';
    },
    onStatus: function (txt) {
      document.getElementById('arenaStatus').textContent = txt;
    },
    onRollStart: function () {
      document.getElementById('arenaBounces').classList.remove('visible');
      playMarathonLaunch();
    },
    onBounce: function (count, isShakeTick) {
      if (isShakeTick) {
        playMarathonShakeTick(currentCharge);
      } else {
        playMarathonBounce(count);
        vibrate(10);
        const bEl = document.getElementById('arenaBounces');
        bEl.textContent = count + (count === 1 ? ' QUIQUE' : ' QUIQUES');
        bEl.classList.add('visible');
      }
    },
    onRollEnd: function (faceNum, bounces) {
      handleRollComplete(faceNum, bounces);
    }
  });

  const initialToday = getTodayRoll();
  if (initialToday && diceEngine) diceEngine.showFace(initialToday.value, true);

  // Mode switcher
  document.querySelectorAll('[data-mode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (diceEngine && diceEngine.isBusy()) return;
      rollMode = btn.getAttribute('data-mode');
      if (rollMode === 'daily') {
        const t = getTodayRoll();
        if (t && diceEngine) diceEngine.showFace(t.value, false);
      } else if (freeLastRoll && diceEngine) {
        diceEngine.showFace(freeLastRoll.value, false);
      }
      renderRollView();
    });
  });

  document.getElementById('rollCtaBtn').addEventListener('click', function () {
    if (diceEngine && !diceEngine.isBusy()) diceEngine.triggerRoll();
  });
  document.getElementById('freeRollCtaBtn').addEventListener('click', function () {
    if (diceEngine && !diceEngine.isBusy()) diceEngine.triggerRoll();
  });

  document.querySelectorAll('.nav-btn').forEach(function (btn) {
    btn.addEventListener('click', function () { switchTab(btn.getAttribute('data-tab')); });
  });

  document.querySelectorAll('#historyFilters .filter-pill').forEach(function (pill) {
    pill.addEventListener('click', function () {
      historyFilter = pill.getAttribute('data-filter');
      document.querySelectorAll('#historyFilters .filter-pill').forEach(function (p) {
        p.classList.toggle('active', p === pill);
      });
      renderHistoryView();
    });
  });

  document.querySelectorAll('[data-theme-opt]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.theme = btn.getAttribute('data-theme-opt');
      saveState();
      renderThemeAndSettings();
      syncToCloud(false);
      showToast('TEMA ATUALIZADO');
    });
  });

  document.getElementById('copyResultBtn').addEventListener('click', function () {
    const todayRoll = getTodayRoll();
    if (!todayRoll) return;
    const info = getPhraseData(todayRoll.value, todayRoll.phraseIdx);
    copyText('D20 do Dia — Tirei ' + todayRoll.value + ' (' + info.title + '): ' + info.msg);
  });

  // Account Modal Wiring
  const accountModal = document.getElementById('accountModal');
  document.getElementById('openAccountBtn').addEventListener('click', function () {
    setAuthError('');
    renderAccountUI();
    accountModal.classList.add('open');
  });
  document.getElementById('closeAccountBtn').addEventListener('click', function () {
    cloudState.pendingRecoveryCode = null;
    accountModal.classList.remove('open');
    renderAccountUI();
  });
  accountModal.addEventListener('click', function (e) {
    if (e.target === accountModal) {
      cloudState.pendingRecoveryCode = null;
      accountModal.classList.remove('open');
      renderAccountUI();
    }
  });

  document.querySelectorAll('[data-auth-tab]').forEach(function (tab) {
    tab.addEventListener('click', function () {
      cloudState.authTab = tab.getAttribute('data-auth-tab');
      setAuthError('');
      renderAccountUI();
    });
  });

  document.getElementById('formLogin').addEventListener('submit', async function (e) {
    e.preventDefault();
    setAuthError('');
    const nick = document.getElementById('loginNick').value.trim();
    const password = document.getElementById('loginPass').value;
    const res = await apiRequest('/api/auth/login', 'POST', { nick: nick, password: password, localData: state });
    if (!res.ok || !res.data || !res.data.ok) {
      setAuthError((res.data && res.data.error) || 'Não foi possível entrar.');
      return;
    }
    cloudState.user = res.data.user;
    cloudState.lastSync = res.data.updatedAt || Date.now();
    if (res.data.data) applyCloudData(res.data.data);
    document.getElementById('loginPass').value = '';
    const t = getTodayRoll();
    if (t && diceEngine) diceEngine.showFace(t.value, false);
    renderAll();
    showToast('CONECTADO COMO @' + cloudState.user.nick);
  });

  document.getElementById('formRegister').addEventListener('submit', async function (e) {
    e.preventDefault();
    setAuthError('');
    const nick = document.getElementById('regNick').value.trim();
    const password = document.getElementById('regPass').value;
    const res = await apiRequest('/api/auth/register', 'POST', { nick: nick, password: password, localData: state });
    if (!res.ok || !res.data || !res.data.ok) {
      setAuthError((res.data && res.data.error) || 'Não foi possível criar conta.');
      return;
    }
    cloudState.user = res.data.user;
    cloudState.lastSync = res.data.updatedAt || Date.now();
    cloudState.pendingRecoveryCode = res.data.recoveryCode || null;
    if (res.data.data) applyCloudData(res.data.data);
    document.getElementById('regPass').value = '';
    renderAll();
    showToast('CONTA CRIADA E SINCRONIZADA');
  });

  document.getElementById('formRecover').addEventListener('submit', async function (e) {
    e.preventDefault();
    setAuthError('');
    const nick = document.getElementById('recNick').value.trim();
    const recoveryCode = document.getElementById('recCode').value.trim();
    const newPassword = document.getElementById('recNewPass').value;
    const res = await apiRequest('/api/auth/recover', 'POST', { nick: nick, recoveryCode: recoveryCode, newPassword: newPassword });
    if (!res.ok || !res.data || !res.data.ok) {
      setAuthError((res.data && res.data.error) || 'Não foi possível recuperar a conta.');
      return;
    }
    cloudState.user = res.data.user;
    cloudState.lastSync = res.data.updatedAt || Date.now();
    cloudState.pendingRecoveryCode = res.data.recoveryCode || null;
    if (res.data.data) applyCloudData(res.data.data);
    document.getElementById('recNewPass').value = '';
    renderAll();
    showToast('SENHA REDEFINIDA');
  });

  document.getElementById('copyRecoveryBtn').addEventListener('click', function () {
    if (cloudState.pendingRecoveryCode) copyText(cloudState.pendingRecoveryCode);
  });

  document.getElementById('doneRecoveryBtn').addEventListener('click', function () {
    cloudState.pendingRecoveryCode = null;
    renderAccountUI();
  });

  document.getElementById('syncNowBtn').addEventListener('click', async function () {
    await syncToCloud(false);
    renderAll();
    showToast('SINCRONIZADO COM A NUVEM');
  });

  document.getElementById('logoutBtn').addEventListener('click', async function () {
    await apiRequest('/api/auth/logout', 'POST');
    cloudState.user = null;
    cloudState.lastSync = null;
    renderAccountUI();
    showToast('SESSÃO ENCERRADA');
  });

  // Config Modal
  const configModal = document.getElementById('configModal');
  document.getElementById('openConfigBtn').addEventListener('click', function () { configModal.classList.add('open'); });
  document.getElementById('closeConfigBtn').addEventListener('click', function () { configModal.classList.remove('open'); });
  configModal.addEventListener('click', function (e) { if (e.target === configModal) configModal.classList.remove('open'); });

  document.getElementById('toggleSound').addEventListener('change', function (e) {
    state.sound = e.target.checked;
    saveState();
    syncToCloud(false);
  });

  document.getElementById('toggleVibrate').addEventListener('change', function (e) {
    state.vibrate = e.target.checked;
    saveState();
    syncToCloud(false);
  });

  let confirmReset = false;
  const resetBtn = document.getElementById('resetDataBtn');
  resetBtn.addEventListener('click', async function () {
    if (!confirmReset) {
      confirmReset = true;
      resetBtn.textContent = 'CONFIRMAR LIMPEZA TOTAL?';
      setTimeout(function () { confirmReset = false; resetBtn.textContent = 'LIMPAR HISTÓRICO E CODEX'; }, 3000);
      return;
    }
    confirmReset = false;
    resetBtn.textContent = 'LIMPAR HISTÓRICO E CODEX';
    state.history = [];
    state.discovered = {};
    state.unlockedPhrases = {};
    state.lastPhraseByNum = {};
    state.streak = 0;
    state.bestStreak = 0;
    state.lastRollDate = null;
    freeLastRoll = null;
    freeRecent = [];
    selectedFace = null;
    saveState();
    if (diceEngine) diceEngine.showFace(20, true);
    renderAll();
    await syncToCloud(true);
    configModal.classList.remove('open');
    showToast('DADOS RESETADOS');
  });

  // Share Modal
  const shareModal = document.getElementById('shareModal');
  document.getElementById('openShareBtn').addEventListener('click', function () {
    const url = generateShareCard();
    if (!url) return;
    document.getElementById('sharePreviewImg').src = url;
    shareModal.classList.add('open');
  });
  document.getElementById('closeShareBtn').addEventListener('click', function () { shareModal.classList.remove('open'); });
  shareModal.addEventListener('click', function (e) { if (e.target === shareModal) shareModal.classList.remove('open'); });

  document.getElementById('downloadCardBtn').addEventListener('click', function () {
    const url = document.getElementById('sharePreviewImg').src;
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = 'd20-do-dia-' + getTodayKey() + '.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast('CARD SALVO');
  });

  document.getElementById('nativeShareBtn').addEventListener('click', function () {
    const todayRoll = getTodayRoll();
    if (!todayRoll) return;
    const info = getPhraseData(todayRoll.value, todayRoll.phraseIdx);
    const text = 'D20 do Dia — Tirei ' + todayRoll.value + ' (' + info.title + '): ' + info.msg;
    if (navigator.share) {
      navigator.share({ title: 'D20 do Dia', text: text }).catch(function () {});
    } else {
      copyText(text);
    }
  });

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('/sw.js').catch(function () {});
  }

  renderAll();
  initCloudSession();
  clearInterval(countdownInterval);
  countdownInterval = setInterval(updateCountdown, 1000);
})();
