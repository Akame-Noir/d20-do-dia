(function () {
  const STORAGE_KEY = 'd20_do_dia_3d_v2';
  const PREVIEW_CLOUD_KEY = 'd20_preview_mock_cloud_v1';
  const DB = window.D20_MESSAGES || {};
  const VALID_THEMES = { volt: true, cobalt: true, signal: true, mono: true, tauceti: true, glitch: true, mida: true, lab: true };
  const DICE_SKINS = [
    { id: 'default', name: 'PADRÃO UESC', req: 0, desc: 'Acabamento fosco tático sincronizado com a paleta.' },
    { id: 'carbon', name: 'CARBONO TÁTICO', req: 10, desc: 'Fibra de carbono tecida com moldura de titânio e rebites.' },
    { id: 'cryo', name: 'CRISTAL CRIOGÊNICO', req: 50, desc: 'Vidro fosco translúcido gelo-ciano com núcleo energético.' },
    { id: 'obsidian', name: 'OBSIDIANA & OURO', req: 150, desc: 'Obsidiana polida com filetes duplos em ouro escovado.' },
    { id: 'glitch', name: 'SINGULARIDADE GLITCH', req: 300, desc: 'Cromo iridescente com arestas prismáticas animadas.' }
  ];
  const VALID_SKINS = { default: true, carbon: true, cryo: true, obsidian: true, glitch: true, durandal: true, cryo_archive: true, neon_abyss: true, gold_deicida: true, title_deicida: true, title_cryo: true, title_void: true, title_infinito: true };
  let skinPreviewTimer = null;

  const defaultState = {
    theme: 'volt',
    diceSkin: 'default',
    sound: true,
    music: true,
    musicVol: 20,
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
      if (!VALID_SKINS[merged.diceSkin]) merged.diceSkin = 'default';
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
    if (!VALID_SKINS[state.diceSkin]) state.diceSkin = 'default';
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
      // v1.9.1 bounce thump
    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(140 + Math.random() * 45, now);
    thump.frequency.exponentialRampToValueAtTime(52, now + 0.055);
    tGain.gain.setValueAtTime(Math.min(0.09, 0.03 + intensity * 0.05), now);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    thump.connect(tGain); tGain.connect(ctx.destination);
    thump.start(now); thump.stop(now + 0.065);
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


  // -------------------------------------------------------------------------
  // Marathon Glitch FX & Text Scramble Decoder
  // -------------------------------------------------------------------------
  function playMarathonStaticTick() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2900, now);
      bp.frequency.exponentialRampToValueAtTime(1600, now + 0.045);
      bp.Q.setValueAtTime(1.4, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.022, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
      src.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.052);
    } catch (e) {}
  }

  function triggerGlitch(kind) {
    const overlay = document.getElementById('fxGlitchOverlay');
    if (overlay) {
      overlay.classList.remove('burst-normal', 'burst-crit', 'burst-fail', 'burst-theme', 'burst-nav');
      void overlay.offsetWidth;
      overlay.classList.add('burst-' + (kind || 'normal'));
    }
    if (kind !== 'theme' && kind !== 'nav') {
      const arena = document.getElementById('arenaWrap');
      if (arena) {
        arena.classList.remove('glitch-hit');
        void arena.offsetWidth;
        arena.classList.add('glitch-hit');
      }
      const card = document.getElementById('resultCard');
      if (card && card.style.display !== 'none') {
        card.classList.remove('glitch-reveal');
        void card.offsetWidth;
        card.classList.add('glitch-reveal');
      }
    }
  }

  function scrambleDecode(el, finalText, durationMs) {
    if (!el) return;
    const glyphs = '0123456789ABCDEF/#@XZ$%';
    const target = String(finalText || '');
    const totalFrames = Math.max(6, Math.round((durationMs || 320) / 32));
    let frame = 0;
    clearInterval(el._scrambleTimer);
    el._scrambleTimer = setInterval(function () {
      frame++;
      const progress = frame / totalFrames;
      if (progress >= 1) {
        clearInterval(el._scrambleTimer);
        el.textContent = target;
        return;
      }
      const revealCount = Math.floor(progress * target.length);
      let out = '';
      for (let i = 0; i < target.length; i++) {
        if (i < revealCount || target[i] === ' ') {
          out += target[i];
        } else {
          out += glyphs[Math.floor(Math.random() * glyphs.length)];
        }
      }
      el.textContent = out;
    }, 32);
  }

  // -------------------------------------------------------------------------
  // Marathon Ambient Music Engine (Custom /audio/bgm.mp3|mp4 OR Built-in Synth)
  // -------------------------------------------------------------------------
  let bgmRunning = false;
  let bgmCustomEl = null;
  let bgmMasterGain = null;
  let bgmDroneNodes = [];
  let bgmArpTimer = null;
  let bgmCustomChecked = false;
  let bgmCustomUrl = null;

  let bgmFadeTimer = null;

  function getMusicVolRatio() {
    if (!state.music) return 0;
    const v = Math.max(0, Math.min(100, Number(state.musicVol)));
    return (Number.isFinite(v) ? v : 20) / 100;
  }

  function getMusicGainLevel() {
    return getMusicVolRatio() * 0.18;
  }

  function fadeHtmlAudioTo(targetVol, durationMs) {
    if (!bgmCustomEl) return;
    if (bgmFadeTimer) { clearInterval(bgmFadeTimer); bgmFadeTimer = null; }
    const startVol = bgmCustomEl.volume || 0;
    const target = Math.max(0, Math.min(1, targetVol));
    const steps = Math.max(1, Math.round((durationMs || 3200) / 50));
    let step = 0;
    bgmFadeTimer = setInterval(function () {
      step++;
      const t = Math.min(1, step / steps);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      try {
        bgmCustomEl.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * eased));
      } catch (e) {}
      if (t >= 1) {
        clearInterval(bgmFadeTimer);
        bgmFadeTimer = null;
      }
    }, 50);
  }

  async function detectCustomBgm() {
    if (bgmCustomChecked) return bgmCustomUrl;
    bgmCustomChecked = true;
    if (location.protocol === 'about:' || location.protocol === 'blob:' || location.protocol === 'file:' || !location.hostname) {
      return null;
    }
    const candidates = ['/audio/bgm.mp3', '/audio/bgm.mp4', '/audio/bgm.ogg'];
    for (let i = 0; i < candidates.length; i++) {
      try {
        const res = await fetch(candidates[i], { method: 'HEAD' });
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && (ct.indexOf('audio') !== -1 || ct.indexOf('video') !== -1 || ct.indexOf('octet-stream') !== -1)) {
          bgmCustomUrl = candidates[i];
          const desc = document.getElementById('bgmStatusDesc');
          if (desc) desc.textContent = 'Trilha Marathon.mp3 ativa em loop suave.';
          return bgmCustomUrl;
        }
      } catch (e) {}
    }
    return null;
  }

  function stopBgm() {
    bgmRunning = false;
    if (bgmFadeTimer) { clearInterval(bgmFadeTimer); bgmFadeTimer = null; }
    if (bgmArpTimer) { clearInterval(bgmArpTimer); bgmArpTimer = null; }
    bgmDroneNodes.forEach(function (n) {
      try { if (n.stop) n.stop(); n.disconnect(); } catch (e) {}
    });
    bgmDroneNodes = [];
    if (bgmMasterGain) {
      try { bgmMasterGain.disconnect(); } catch (e) {}
      bgmMasterGain = null;
    }
    if (bgmCustomEl) {
      try { bgmCustomEl.pause(); bgmCustomEl.volume = 0; } catch (e) {}
    }
  }

  function playDurandalSfx(kind) {
    if (!state.sound) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t0 = audioCtx.currentTime;
      const out = audioCtx.createGain();
      out.gain.setValueAtTime(0.32, t0);
      out.connect(audioCtx.destination);

      const tone = (f1, f2, dur, type, pk, delay, cutoff) => {
        const ts = t0 + (delay || 0);
        const o = audioCtx.createOscillator(), fl = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
        o.type = type || 'sawtooth';
        o.frequency.setValueAtTime(f1, ts);
        if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), ts + dur);
        fl.type = 'lowpass';
        fl.frequency.setValueAtTime(cutoff || 2400, ts);
        g.gain.setValueAtTime(0.0001, ts);
        g.gain.linearRampToValueAtTime(pk || 0.35, ts + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, ts + dur);
        o.connect(fl); fl.connect(g); g.connect(out);
        o.start(ts); o.stop(ts + dur + 0.03);
      };
      const burst = (dur, hp, pk, delay) => {
        const ts = t0 + (delay || 0);
        const sz = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
        const b = audioCtx.createBuffer(1, sz, audioCtx.sampleRate);
        const d = b.getChannelData(0);
        for (let i = 0; i < sz; i++) d[i] = Math.random() * 2 - 1;
        const s = audioCtx.createBufferSource(); s.buffer = b;
        const fl = audioCtx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.setValueAtTime(hp || 1800, ts); fl.Q.setValueAtTime(1.4, ts);
        const g = audioCtx.createGain(); g.gain.setValueAtTime(pk || 0.25, ts); g.gain.exponentialRampToValueAtTime(0.0001, ts + dur);
        s.connect(fl); fl.connect(g); g.connect(out);
        s.start(ts);
      };

      if (kind === 'attack') {
        // Corte metálico rápido de lança energética
        burst(0.18, 2600, 0.34, 0);
        tone(680, 140, 0.22, 'sawtooth', 0.32, 0, 2600);
        tone(1240, 420, 0.14, 'triangle', 0.18, 0.02, 3200);
      } else if (kind === 'dual_d20') {
        // Lock-on duplo + 2 impactos pesados escalonados
        tone(520, 880, 0.08, 'square', 0.18, 0, 2200);
        tone(180, 42, 0.24, 'sine', 0.55, 0.07, 450);
        tone(580, 960, 0.08, 'square', 0.18, 0.18, 2400);
        tone(165, 36, 0.28, 'sine', 0.62, 0.24, 420);
        burst(0.16, 1200, 0.28, 0.24);
      } else if (kind === 'parry_orbital') {
        // Deflexão metálica cristalina
        tone(980, 1480, 0.26, 'triangle', 0.32, 0, 4200);
        tone(1480, 2120, 0.34, 'sine', 0.22, 0.05, 5000);
        burst(0.09, 4800, 0.24, 0);
      } else if (kind === 'defend') {
        // Ativação pesada de barreira rampante
        tone(110, 72, 0.42, 'sawtooth', 0.34, 0, 520);
        tone(220, 146, 0.38, 'triangle', 0.22, 0.04, 800);
      } else if (kind === 'wipe_charge') {
        // Turbina sombria subindo + alarme
        tone(65, 310, 0.62, 'sawtooth', 0.30, 0, 1100);
        tone(440, 415, 0.16, 'square', 0.14, 0.22, 1600);
        tone(440, 415, 0.16, 'square', 0.14, 0.42, 1600);
      } else if (kind === 'rampant_collapse') {
        // COLAPSO RAMPANTE: rasgo duplo em X + 3 impactos sísmicos de plasma
        burst(0.22, 3100, 0.38, 0);
        tone(920, 180, 0.22, 'sawtooth', 0.36, 0, 3200);
        burst(0.22, 2400, 0.38, 0.16);
        tone(820, 130, 0.24, 'sawtooth', 0.38, 0.16, 3000);
        tone(160, 32, 0.32, 'sine', 0.68, 0.14, 380);
        tone(145, 28, 0.36, 'sine', 0.72, 0.32, 360);
        tone(120, 24, 0.46, 'sawtooth', 0.48, 0.48, 520);
        burst(0.32, 850, 0.32, 0.48);
      } else if (kind === 'wipe_final') {
        // WIPE FINAL: BWAAAM orbital apocalíptico + colapso de realidade
        tone(58, 28, 1.35, 'sawtooth', 0.56, 0, 620);
        tone(87, 41, 1.35, 'sawtooth', 0.44, 0.02, 780);
        tone(116, 55, 1.25, 'square', 0.26, 0.04, 980);
        burst(0.95, 650, 0.36, 0.15);
      } else if (kind === 'wipe_intercepted') {
        // WIPE INTERCEPTADO: escudo quebrando o feixe
        tone(880, 1760, 0.38, 'triangle', 0.34, 0, 4800);
        tone(440, 880, 0.45, 'sine', 0.30, 0.08, 3600);
        burst(0.25, 3600, 0.26, 0.04);
      } else if (kind === 'phase2_awaken') {
        // DESPERTAR FASE 2: queda de energia -> rugido ascendente + explosão de asas
        tone(220, 42, 0.35, 'sawtooth', 0.35, 0, 680);
        tone(55, 420, 0.75, 'sawtooth', 0.42, 0.34, 1800);
        tone(110, 28, 0.65, 'sine', 0.72, 0.92, 420);
        burst(0.55, 1400, 0.38, 0.92);
      } else if (kind === 'phase3_void_awaken') {
        // DESPERTAR FASE 3 (VULTO PRETO): colapso de realidade + sub-grave abissal + eco dissonante
        tone(180, 24, 0.72, 'sawtooth', 0.48, 0, 520);
        tone(42, 22, 1.35, 'sine', 0.85, 0.15, 220);
        tone(620, 95, 0.95, 'sawtooth', 0.32, 0.25, 1600);
        tone(655, 101, 0.95, 'square', 0.22, 0.28, 1800);
        burst(0.90, 950, 0.42, 0.35);
      } else if (kind === 'inquisition_beam') {
        // FEIXE INQUISITORIAL (TYCHO F2): trava laser + disparo cortante
        tone(920, 1440, 0.14, 'square', 0.22, 0, 3200);
        tone(760, 110, 0.38, 'sawtooth', 0.40, 0.14, 2800);
        burst(0.28, 2200, 0.34, 0.14);
      } else if (kind === 'void_singularity') {
        // SINGULARIDADE / ECLIPSE (W'RKNCACNTER): implosão gravitacional + rasgo espacial
        tone(340, 32, 0.52, 'sine', 0.70, 0, 480);
        tone(510, 68, 0.46, 'sawtooth', 0.34, 0.08, 1500);
        burst(0.36, 700, 0.36, 0.18);
      }
    } catch (e) {}
  }

  // === TRILHA SONORA DINÂMICA v4.1.0 (1B Marathon Zones · 2B Duelo S'pht · 3A Durandal) ===
  let bgmDynamicState = { mode: 'ambient', zone: 'perimeter', wipeOverdrive: false };
  let bgmDynStep = 0;
  let bgmCrossfadeTimer = null;

  function bgmMidiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }
  function bgmPlayOsc(freq, dur, type, gainPeak, filterFreq, q, detune, delaySec) {
    if (!audioCtx || !bgmMasterGain || audioCtx.state !== 'running') return;
    try {
      const t0 = audioCtx.currentTime + (delaySec || 0);
      const osc = audioCtx.createOscillator();
      const filt = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      osc.type = type || 'sawtooth';
      osc.frequency.setValueAtTime(freq, t0);
      if (detune) osc.detune.setValueAtTime(detune, t0);
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(filterFreq || 1800, t0);
      filt.Q.setValueAtTime(q || 1.5, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(filt);
      filt.connect(g);
      g.connect(bgmMasterGain);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    } catch (e) {}
  }
  function bgmPlayKick(punch) {
    if (!audioCtx || !bgmMasterGain || audioCtx.state !== 'running') return;
    try {
      const t0 = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(punch || 145, t0);
      osc.frequency.exponentialRampToValueAtTime(38, t0 + 0.14);
      g.gain.setValueAtTime(0.58, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
      osc.connect(g);
      g.connect(bgmMasterGain);
      osc.start(t0);
      osc.stop(t0 + 0.2);
    } catch (e) {}
  }
  function bgmPlayNoise(dur, hpFreq, gainPeak) {
    if (!audioCtx || !bgmMasterGain || audioCtx.state !== 'running') return;
    try {
      const t0 = audioCtx.currentTime;
      const bufSize = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
      const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const filt = audioCtx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.setValueAtTime(hpFreq || 4200, t0);
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(gainPeak || 0.12, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(bgmMasterGain);
      src.start(t0);
    } catch (e) {}
  }
  function bgmPlayPad(midis, dur, type, gainPeak, cutoff) {
    for (let i = 0; i < midis.length; i++) {
      bgmPlayOsc(bgmMidiToFreq(midis[i]), dur, type || 'triangle', gainPeak / midis.length, cutoff || 1400, 1.0, (i - 1) * 7, 0);
    }
  }
  function bgmTriggerDynamicStep(s) {
    const mode = bgmDynamicState.mode;
    const s16 = s % 16;
    const bar = Math.floor(s / 16) % 4;
    if (mode === 'rogue_base') {
      // 1B: Evolução por Zona do Marathon (112 BPM)
      const z = bgmDynamicState.zone || 'perimeter';
      if (z === 'perimeter') {
        const bass = [40, 40, 43, 38][bar];
        if (s16 % 2 === 0) bgmPlayOsc(bgmMidiToFreq(bass), 0.18, 'triangle', 0.24, 780, 2.0);
        if (s16 % 4 === 0) bgmPlayKick(118);
        const arp = [64, 67, 71, 74];
        if (s16 % 4 === 2) bgmPlayOsc(bgmMidiToFreq(arp[(s16 / 4) | 0]), 0.22, 'sine', 0.13, 3000, 1);
      } else if (z === 'marsh') {
        const bass = [35, 35, 36, 33][bar];
        if (s16 % 2 === 0) bgmPlayOsc(bgmMidiToFreq(bass), 0.22, 'sawtooth', 0.27, 360, 5.5);
        if (s16 === 0 || s16 === 6 || s16 === 10) bgmPlayKick(96);
        if (s16 === 0) bgmPlayPad([47, 50, 54], 1.1, 'sawtooth', 0.15, 480);
      } else if (z === 'outpost') {
        const bass = [38, 38, 41, 43][bar];
        bgmPlayOsc(bgmMidiToFreq(bass + (s16 % 4 === 3 ? 12 : 0)), 0.11, 'square', 0.15, 950, 3.0);
        if (s16 % 4 === 0) bgmPlayKick(142);
        if (s16 % 4 === 2) bgmPlayNoise(0.06, 2200, 0.13);
        if (s16 % 2 === 1) bgmPlayNoise(0.025, 7000, 0.07);
      } else {
        const bass = [36, 36, 39, 34][bar];
        if (s16 === 0 || s16 === 8) bgmPlayOsc(bgmMidiToFreq(bass), 0.55, 'sine', 0.30, 420, 1.2);
        if (s16 === 0) bgmPlayPad([60, 67, 72, 75], 1.4, 'triangle', 0.20, 3200);
        const bell = [84, 87, 91, 82, 84, 79];
        if (s16 % 3 === 0) bgmPlayOsc(bgmMidiToFreq(bell[(s + bar) % bell.length]), 0.38, 'sine', 0.10, 5200, 1.0);
        if (s16 === 0 || s16 === 10) bgmPlayKick(105);
      }
    } else if (mode === 'boss') {
      // 2B: Duelo S'pht (128 BPM - Frígio)
      const bass = [40, 40, 41, 38][bar];
      if (s16 % 2 === 0) bgmPlayOsc(bgmMidiToFreq(bass), 0.14, 'square', 0.22, 980, 3.8);
      if (s16 % 4 === 0) bgmPlayKick(158);
      if (s16 === 4 || s16 === 12) bgmPlayNoise(0.08, 1900, 0.17);
      const phrygian = [64, 65, 67, 71, 72, 71, 67, 65, 64, 65, 71, 69, 67, 65, 64, 62];
      bgmPlayOsc(bgmMidiToFreq(phrygian[s16]), 0.11, 'sawtooth', 0.13, 2600, 4.0);
    } else if (mode === 'durandal') {
      // 3A SOMBRIA: DURANDAL FASE 1 — "Escape Will Make Me God" (140 BPM / 150 BPM Wipe — Mais Sombria & Pesada)
      const roots = [34, 35, 32, 31]; // Bb1, B1, Ab1, G1 (tensão frígia/locria profunda)
      const r = roots[bar];
      const ov = bgmDynamicState.wipeOverdrive ? 1.28 : 1.0;
      // Sub-grave escuro e denso
      bgmPlayOsc(bgmMidiToFreq(r), 0.13, 'sawtooth', 0.27 * ov, bgmDynamicState.wipeOverdrive ? 1250 : 720, 5.2);
      bgmPlayOsc(bgmMidiToFreq(r - 12), 0.15, 'sine', 0.22 * ov, 240, 1.0);
      // Coral sombrio com 2ª menor e trítono (detune escuro)
      if (s16 === 0) bgmPlayPad([r + 12, r + 15, r + 18, r + 24], 1.15, 'sawtooth', 0.24, bgmDynamicState.wipeOverdrive ? 1400 : 880);
      // Arpejo ácido uma oitava mais grave e sombrio (frígio/trítono)
      const arp16 = [50, 51, 55, 56, 55, 51, 50, 49, 50, 56, 58, 56, 55, 51, 49, 46];
      bgmPlayOsc(bgmMidiToFreq(arp16[s16]), 0.10, 'sawtooth', 0.13 * ov, bgmDynamicState.wipeOverdrive ? 1850 : 1250, 4.2, -9);
      if (s16 % 4 === 0 || (bgmDynamicState.wipeOverdrive && s16 % 2 === 0)) bgmPlayKick(138);
      if (s16 === 4 || s16 === 12) bgmPlayNoise(0.10, 1100, 0.20);
      bgmPlayNoise(0.022, 6200, bgmDynamicState.wipeOverdrive ? 0.11 : 0.05);
    } else if (mode === 'durandal_p2') {
      // DURANDAL FASE 2 SOMBRIA: ASCENSÃO RAMPANTE (156 BPM / 164 BPM Wipe — Frenética & Sombria)
      const roots = [31, 32, 30, 31]; // G1, Ab1, F#1, G1 (sub-grave ameaçador)
      const r = roots[bar];
      const ov = bgmDynamicState.wipeOverdrive ? 1.32 : 1.08;
      // Baixo serrilhado grave em 16 avos com salto sombrio
      bgmPlayOsc(bgmMidiToFreq(r + (s16 % 2 === 1 ? 12 : 0)), 0.09, 'sawtooth', 0.28 * ov, bgmDynamicState.wipeOverdrive ? 1700 : 1150, 6.4);
      bgmPlayOsc(bgmMidiToFreq(r - 12), 0.10, 'sine', 0.22, 220, 1.0);
      // Stabs sombrios de coral/metal dissonante
      if (s16 === 0 || s16 === 8) {
        bgmPlayPad([r + 12, r + 13, r + 18, r + 24], 0.62, 'sawtooth', 0.25, bgmDynamicState.wipeOverdrive ? 1850 : 1200);
      }
      // Riff frenético em registro mais grave e sinistro (menor harmônica + trítono)
      const frenetic = [55, 56, 61, 62, 61, 56, 55, 54, 55, 62, 63, 61, 58, 56, 55, 54];
      bgmPlayOsc(bgmMidiToFreq(frenetic[s16]), 0.08, 'sawtooth', 0.15 * ov, 2100, 4.8, 11);
      if (s16 % 2 === 0 || (bgmDynamicState.wipeOverdrive && s16 % 4 === 3)) bgmPlayKick(152);
      if (s16 === 4 || s16 === 12 || (bgmDynamicState.wipeOverdrive && s16 === 14)) bgmPlayNoise(0.09, 1200, 0.23);
      bgmPlayNoise(0.018, 6800, bgmDynamicState.wipeOverdrive ? 0.13 : 0.075);
    } else if (mode === 'tycho_p1') {
      // TYCHO FASE 1: INQUISIÇÃO FRIA (132 BPM / 140 BPM Wipe — Industrial Preciso)
      const roots = [39, 39, 38, 36]; // D#2, D#2, D2, C2
      const r = roots[bar];
      const ov = bgmDynamicState.wipeOverdrive ? 1.24 : 1.0;
      if (s16 % 2 === 0) bgmPlayOsc(bgmMidiToFreq(r), 0.13, 'square', 0.24 * ov, 920, 4.5);
      bgmPlayOsc(bgmMidiToFreq(r - 12), 0.16, 'sine', 0.20 * ov, 240, 1.0);
      if (s16 === 0) bgmPlayPad([r + 12, r + 15, r + 19, r + 23], 1.1, 'triangle', 0.20, 1450);
      const scanArp = [63, 66, 70, 69, 63, 66, 75, 70, 63, 66, 70, 69, 62, 65, 69, 66];
      if (s16 % 2 === 1 || s16 % 4 === 0) bgmPlayOsc(bgmMidiToFreq(scanArp[s16]), 0.09, 'sawtooth', 0.12 * ov, 2200, 3.8, 5);
      if (s16 % 4 === 0) bgmPlayKick(148);
      if (s16 === 4 || s16 === 12) bgmPlayNoise(0.08, 2100, 0.19);
      if (s16 % 2 === 1) bgmPlayNoise(0.02, 7400, 0.06);
    } else if (mode === 'tycho_p2') {
      // TYCHO FASE 2: SOBRECARGA INQUISITORIAL (152 BPM / 162 BPM Wipe — Agressivo & Metálico)
      const roots = [39, 40, 38, 36]; // D#2, E2, D2, C2
      const r = roots[bar];
      const ov = bgmDynamicState.wipeOverdrive ? 1.32 : 1.08;
      bgmPlayOsc(bgmMidiToFreq(r + (s16 % 2 === 1 ? 12 : 0)), 0.085, 'sawtooth', 0.27 * ov, 1650, 6.2);
      bgmPlayOsc(bgmMidiToFreq(r - 12), 0.10, 'sine', 0.24 * ov, 230, 1.0);
      if (s16 === 0 || s16 === 8) bgmPlayPad([r + 12, r + 13, r + 18, r + 24], 0.56, 'sawtooth', 0.23, 1750);
      const rageLead = [63, 64, 69, 70, 75, 70, 69, 64, 63, 70, 71, 70, 69, 66, 64, 62];
      bgmPlayOsc(bgmMidiToFreq(rageLead[s16]), 0.075, 'square', 0.14 * ov, 2700, 4.4, -8);
      if (s16 % 2 === 0 || (bgmDynamicState.wipeOverdrive && s16 === 15)) bgmPlayKick(162);
      if (s16 === 4 || s16 === 12 || s16 === 14) bgmPlayNoise(0.09, 1700, 0.22);
      bgmPlayNoise(0.018, 7200, 0.085);
    } else if (mode === 'wrkncacnter_p1') {
      // W'RKNCACNTER FASE 1: HORIZONTE DE EVENTOS (118 BPM / 128 BPM Wipe — Sombrio & Cósmico)
      const roots = [36, 37, 30, 35]; // C2, Db2, F#1 (trítono), B1
      const r = roots[bar];
      const ov = bgmDynamicState.wipeOverdrive ? 1.25 : 1.0;
      if (s16 === 0 || s16 === 6 || s16 === 10) bgmPlayOsc(bgmMidiToFreq(r - 12), 0.42, 'sine', 0.34 * ov, 220, 1.2);
      if (s16 % 2 === 0) bgmPlayOsc(bgmMidiToFreq(r), 0.20, 'sawtooth', 0.20 * ov, 520, 5.0, -11);
      if (s16 === 0) bgmPlayPad([r + 12, r + 18, r + 19, r + 25], 1.45, 'triangle', 0.24, 1100);
      const voidArp = [60, 66, 61, 55, 60, 67, 66, 61, 54, 60, 66, 72, 67, 66, 61, 54];
      if (s16 % 2 === 0) bgmPlayOsc(bgmMidiToFreq(voidArp[s16]), 0.24, 'sine', 0.13 * ov, 3200, 1.5, 7);
      if (s16 === 0 || s16 === 10) bgmPlayKick(110);
      if (s16 === 8) bgmPlayNoise(0.14, 900, 0.14);
    } else if (mode === 'wrkncacnter_p2') {
      // W'RKNCACNTER FASE 2: FENDA DE ANTIMATÉRIA (144 BPM / 154 BPM Wipe — Caótico & Pesado)
      const roots = [30, 31, 36, 29]; // F#1, G1, C2, F1
      const r = roots[bar];
      const ov = bgmDynamicState.wipeOverdrive ? 1.30 : 1.08;
      bgmPlayOsc(bgmMidiToFreq(r), 0.11, 'sawtooth', 0.27 * ov, 1050, 6.0, -14);
      bgmPlayOsc(bgmMidiToFreq(r - 12), 0.12, 'sine', 0.26 * ov, 210, 1.0);
      if (s16 === 0 || s16 === 8) bgmPlayPad([r + 12, r + 13, r + 18, r + 25], 0.72, 'sawtooth', 0.25, 1400);
      const chaosArp = [54, 55, 60, 66, 61, 60, 55, 54, 60, 66, 67, 66, 61, 55, 54, 48];
      bgmPlayOsc(bgmMidiToFreq(chaosArp[s16]), 0.09, 'sawtooth', 0.15 * ov, 2400, 5.2, 13);
      if (s16 % 4 === 0 || s16 === 6 || s16 === 14) bgmPlayKick(145);
      if (s16 === 4 || s16 === 12) bgmPlayNoise(0.10, 1100, 0.22);
      bgmPlayNoise(0.022, 5800, 0.08);
    } else if (mode === 'wrkncacnter_p3') {
      // W'RKNCACNTER FASE 3: VULTO PRETO // COLAPSO ABSOLUTO (170 BPM / 178 BPM Wipe — Apocalíptico)
      const roots = [28, 29, 27, 28]; // E1, F1, D#1, E1 (sub-grave avassalador)
      const r = roots[bar];
      const ov = bgmDynamicState.wipeOverdrive ? 1.38 : 1.15;
      bgmPlayOsc(bgmMidiToFreq(r + (s16 % 2 === 1 ? 6 : 0)), 0.08, 'sawtooth', 0.30 * ov, 1900, 7.2, -16);
      bgmPlayOsc(bgmMidiToFreq(r), 0.09, 'sine', 0.28 * ov, 200, 1.0);
      if (s16 === 0 || s16 === 6 || s16 === 12) {
        bgmPlayPad([r + 12, r + 13, r + 18, r + 24, r + 30], 0.48, 'sawtooth', 0.28, 2100);
      }
      const eclipseRiff = [52, 53, 58, 64, 59, 58, 53, 52, 58, 64, 65, 64, 59, 58, 53, 46];
      bgmPlayOsc(bgmMidiToFreq(eclipseRiff[s16]), 0.07, 'square', 0.16 * ov, 3100, 5.5, (s16 % 2 === 0 ? 15 : -15));
      if (s16 % 2 === 0 || s16 === 15) bgmPlayKick(168);
      if (s16 === 4 || s16 === 10 || s16 === 12 || s16 === 14) bgmPlayNoise(0.08, 1350, 0.25);
      bgmPlayNoise(0.016, 7600, 0.11);
    }
  }
  function getDynamicBgmStepMs() {
    if (bgmDynamicState.mode === 'wrkncacnter_p3') {
      const bpm = bgmDynamicState.wipeOverdrive ? 178 : 170;
      return Math.round((60 / bpm / 4) * 1000);
    }
    if (bgmDynamicState.mode === 'wrkncacnter_p2') {
      const bpm = bgmDynamicState.wipeOverdrive ? 154 : 144;
      return Math.round((60 / bpm / 4) * 1000);
    }
    if (bgmDynamicState.mode === 'wrkncacnter_p1') {
      const bpm = bgmDynamicState.wipeOverdrive ? 128 : 118;
      return Math.round((60 / bpm / 4) * 1000);
    }
    if (bgmDynamicState.mode === 'tycho_p2') {
      const bpm = bgmDynamicState.wipeOverdrive ? 162 : 152;
      return Math.round((60 / bpm / 4) * 1000);
    }
    if (bgmDynamicState.mode === 'tycho_p1') {
      const bpm = bgmDynamicState.wipeOverdrive ? 140 : 132;
      return Math.round((60 / bpm / 4) * 1000);
    }
    if (bgmDynamicState.mode === 'durandal_p2') {
      const bpm = bgmDynamicState.wipeOverdrive ? 164 : 156;
      return Math.round((60 / bpm / 4) * 1000);
    }
    if (bgmDynamicState.mode === 'durandal') {
      const bpm = bgmDynamicState.wipeOverdrive ? 150 : 140;
      return Math.round((60 / bpm / 4) * 1000);
    }
    if (bgmDynamicState.mode === 'boss') return Math.round((60 / 128 / 4) * 1000);
    if (bgmDynamicState.mode === 'rogue_base') return Math.round((60 / 112 / 4) * 1000);
    return 650;
  }
  function setDynamicBgm(opts) {
    if (!opts) return;
    const nextMode = opts.mode || 'ambient';
    const nextZone = opts.zone || bgmDynamicState.zone || 'perimeter';
    const nextWipe = Boolean(opts.wipeOverdrive);
    const bossModes = ['durandal', 'durandal_p2', 'tycho_p1', 'tycho_p2', 'wrkncacnter_p1', 'wrkncacnter_p2', 'wrkncacnter_p3'];
    const modeChanged = (nextMode !== bgmDynamicState.mode) || (bossModes.indexOf(nextMode) !== -1 && nextWipe !== bgmDynamicState.wipeOverdrive);
    bgmDynamicState.mode = nextMode;
    bgmDynamicState.zone = nextZone;
    bgmDynamicState.wipeOverdrive = nextWipe;
    if (!modeChanged || !bgmRunning || !state.music || getMusicVolRatio() <= 0) return;
    if (bgmCrossfadeTimer) { clearTimeout(bgmCrossfadeTimer); bgmCrossfadeTimer = null; }
    try {
      if (bgmMasterGain && audioCtx && audioCtx.state === 'running') {
        const now = audioCtx.currentTime;
        bgmMasterGain.gain.cancelScheduledValues(now);
        bgmMasterGain.gain.setValueAtTime(Math.max(0.0001, bgmMasterGain.gain.value), now);
        bgmMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.28);
      }
    } catch (e) {}
    bgmCrossfadeTimer = setTimeout(function () {
      bgmCrossfadeTimer = null;
      stopBgm();
      startBgm();
    }, 300);
  }

  async function startBgm() {
    if (!state.music || bgmRunning || getMusicVolRatio() <= 0) return;
    bgmRunning = true;

    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { bgmRunning = false; return; }
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') {
        try { await audioCtx.resume(); } catch (e) {}
      }
      if (audioCtx.state !== 'running') {
        bgmRunning = false;
        return;
      }

      const now = audioCtx.currentTime;
      const master = audioCtx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(Math.max(0.0001, getMusicGainLevel()), now + (bgmDynamicState.mode === 'ambient' ? 3.5 : 0.45));
      master.connect(audioCtx.destination);
      bgmMasterGain = master;

      if (bgmDynamicState.mode !== 'ambient') {
        bgmDynStep = 0;
        const stepMs = getDynamicBgmStepMs();
        bgmTriggerDynamicStep(bgmDynStep++);
        bgmArpTimer = setInterval(function () {
          if (!bgmRunning || !bgmMasterGain || !audioCtx || audioCtx.state !== 'running') return;
          bgmTriggerDynamicStep(bgmDynStep++);
        }, stepMs);
        return;
      }

      const lp = audioCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(300, now);
      lp.Q.setValueAtTime(2.0, now);
      lp.connect(master);

      const lfo = audioCtx.createOscillator();
      const lfoGain = audioCtx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.1, now);
      lfoGain.gain.setValueAtTime(120, now);
      lfo.connect(lfoGain);
      lfoGain.connect(lp.frequency);
      lfo.start(now);

      const osc1 = audioCtx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(73.42, now);
      const g1 = audioCtx.createGain();
      g1.gain.setValueAtTime(0.24, now);
      osc1.connect(g1);
      g1.connect(lp);
      osc1.start(now);

      const osc2 = audioCtx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(110.0, now);
      osc2.detune.setValueAtTime(6, now);
      const g2 = audioCtx.createGain();
      g2.gain.setValueAtTime(0.18, now);
      osc2.connect(g2);
      g2.connect(lp);
      osc2.start(now);

      bgmDroneNodes = [lfo, lfoGain, osc1, g1, osc2, g2, lp];

      const notes = [293.66, 349.23, 440.0, 523.25, 440.0, 329.63, 293.66, 220.0];
      let step = 0;
      bgmArpTimer = setInterval(function () {
        if (!bgmRunning || !bgmMasterGain || !audioCtx || audioCtx.state !== 'running') return;
        try {
          const t = audioCtx.currentTime;
          const note = notes[step % notes.length];
          step++;
          if (step % 3 === 0) return;
          const pOsc = audioCtx.createOscillator();
          const pFilt = audioCtx.createBiquadFilter();
          const pGain = audioCtx.createGain();
          pOsc.type = 'triangle';
          pOsc.frequency.setValueAtTime(note, t);
          pFilt.type = 'lowpass';
          pFilt.frequency.setValueAtTime(1000, t);
          pGain.gain.setValueAtTime(0.0001, t);
          pGain.gain.linearRampToValueAtTime(0.14, t + 0.04);
          pGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
          pOsc.connect(pFilt);
          pFilt.connect(pGain);
          pGain.connect(bgmMasterGain);
          pOsc.start(t);
          pOsc.stop(t + 0.7);
        } catch (e) {}
      }, 650);
    } catch (e) {
      bgmRunning = false;
    }
  }

  function updateBgmVolume() {
    const ratio = getMusicVolRatio();
    if (bgmFadeTimer) { clearInterval(bgmFadeTimer); bgmFadeTimer = null; }
    if (bgmCustomEl) {
      bgmCustomEl.volume = ratio;
    }
    if (bgmMasterGain && audioCtx) {
      try {
        bgmMasterGain.gain.setTargetAtTime(Math.max(0.0001, getMusicGainLevel()), audioCtx.currentTime, 0.08);
      } catch (e) {}
    }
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
    if (!isLiveHosted()) {
      return handlePreviewMockApi(path, method, payload);
    }
    try {
      const res = await fetch(path, {
        method: method || 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: payload ? { 'Content-Type': 'application/json' } : {},
        body: payload ? JSON.stringify(payload) : undefined
      });
      const ct = res.headers.get('content-type') || '';
      if (ct.indexOf('application/json') === -1) {
        return { ok: false, status: res.status, data: { error: 'Resposta inválida do servidor (HTTP ' + res.status + ').' } };
      }
      const data = await res.json();
      return { ok: res.ok, status: res.status, data: data };
    } catch (e) {
      return { ok: false, status: 0, data: { error: 'Falha de conexão com o servidor.' } };
    }
  }

  function handlePreviewMockApi(path, method, payload) {
    cloudState.mode = 'preview';
    const db = loadPreviewCloud();
    if (path === '/api/roguelike/start') {
      return { ok: true, data: { ok: true, runToken: 'preview_run_' + Date.now(), seasonId: 2, resetEpoch: 1 } };
    }
    if (path === '/api/roguelike/sync-run') {
      return { ok: true, data: { ok: true, isNewRecord: true, bestScore: payload.score || 0, bestRound: payload.round || 1, bestCards: payload.cards || 0, seasonId: 2, resetEpoch: 1 } };
    }
    if (path === '/api/admin/set-password') {
      return { ok: true, data: { ok: true, nick: 'Usuario' } };
    }
    if (path === '/api/admin/reset-all-passwords') {
      return { ok: true, data: { ok: true, updatedCount: 3 } };
    }
    if (path === '/api/admin/reset-all-roguelike') {
      return { ok: true, data: { ok: true, resetEpoch: Date.now() } };
    }
    if (path === '/api/auth/me') {
      const nick = db.current;
      if (!nick || !db.users[nick.toLowerCase()]) return { ok: true, data: { cloudReady: true, user: null } };
      const u = db.users[nick.toLowerCase()];
      return { ok: true, data: { cloudReady: true, user: { nick: u.nick, isAdmin: true }, data: u.data, updatedAt: u.updatedAt } };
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
        if (window.D20Roguelike && window.D20Roguelike.onAuthChange) window.D20Roguelike.onAuthChange(res.data.user.nick);
        cloudState.lastSync = res.data.updatedAt || Date.now();
        if (res.data.data) {
          applyCloudData(res.data.data);
          const t = getTodayRoll();
          if (t && diceEngine) diceEngine.showFace(t.value, false);
        }
      }
    }
    renderAll();
    if (window.D20Roguelike && window.D20Roguelike.refreshLeaderboard) {
      window.D20Roguelike.refreshLeaderboard();
    }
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
    const admBtn = document.getElementById('openAdminBtn');
    if (admBtn) admBtn.classList.toggle('visible', !!(cloudState.mode === 'preview' || (cloudState.user && cloudState.user.isAdmin)));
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
    if (rollMode === 'roguelike') return window.D20Roguelike ? window.D20Roguelike.canRoll() : true;
    return !getTodayRoll();
  }

  function checkNewSkinUnlock(prevCodexCount) {
    const nowCount = getTotalUnlockedPhrases();
    if (nowCount <= prevCodexCount) return;
    DICE_SKINS.forEach(function (s) {
      if (s.req > 0 && prevCodexCount < s.req && nowCount >= s.req) {
        triggerGlitch('crit');
        showToast('★ NOVA SKIN DE D20 DESBLOQUEADA: ' + s.name + '!');
      }
    });
  }

  function handleRollComplete(value, bounces, meta) {
    const prevCodexCount = getTotalUnlockedPhrases();
    playMarathonLock(value);
    vibrate(value === 20 ? [20, 40, 25] : 18);
    const fxKind = value === 20 ? 'crit' : (value === 1 ? 'fail' : 'normal');

    if (rollMode === 'free') {
      freeLastRoll = { value: value, bounces: bounces || 0 };
      freeRecent.unshift(value);
      if (freeRecent.length > 10) freeRecent = freeRecent.slice(0, 10);
      renderRollView();
      triggerGlitch(fxKind);
      scrambleDecode(document.getElementById('freeNumDisplay'), String(value), 240);
      return;
    }

    if (rollMode === 'roguelike') {
      triggerGlitch(fxKind);
      if (window.D20Roguelike) window.D20Roguelike.onRoll(value, bounces || 0, meta || null);
      return;
    }

    // Server-authoritative anti-cheat roll when logged in on Cloudflare D1
    if (cloudState.mode === 'cloud' && cloudState.user) {
      apiRequest('/api/roll', 'POST', { value: value, bounces: bounces || 0 }).then(function (res) {
        if (!res.ok || !res.data || !res.data.ok) {
          if (res.data && res.data.data) applyCloudData(res.data.data);
          renderAll();
          showToast((res.data && res.data.error) || 'ERRO AO VALIDAR ROLAGEM NO SERVIDOR');
          return;
        }
        applyCloudData(res.data.data);
        cloudState.lastSync = res.data.updatedAt || Date.now();
        renderAll();
        triggerGlitch(fxKind);
        const r = res.data.roll;
        const resInfo = getPhraseData(r.value, r.phraseIdx);
        scrambleDecode(document.getElementById('resNum'), String(r.value), 260);
        scrambleDecode(document.getElementById('resTitle'), resInfo.title, 360);
      });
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
      isNewPhrase: picked.isNewPhrase,
      verified: false
    });

    if (state.history.length > 730) state.history = state.history.slice(0, 730);

    saveState();
    renderAll();
    checkNewSkinUnlock(prevCodexCount);
    triggerGlitch(fxKind);
    const resInfo = getPhraseData(value, picked.idx);
    scrambleDecode(document.getElementById('resNum'), String(value), 260);
    scrambleDecode(document.getElementById('resTitle'), resInfo.title, 360);
  }

  function renderThemeAndSettings() {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.querySelectorAll('[data-theme-opt]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-theme-opt') === state.theme);
    });
    document.getElementById('toggleSound').checked = !!state.sound;
    const isMusicOn = !!state.music;
    const mvRaw = Number(state.musicVol);
    const mv = Math.max(0, Math.min(100, Number.isFinite(mvRaw) ? mvRaw : 20));
    document.getElementById('toggleMusic').checked = isMusicOn;
    document.getElementById('musicVolSlider').value = String(mv);
    document.getElementById('musicVolLabel').textContent = isMusicOn && mv > 0 ? mv + '%' : 'MUDO';
    const muteBtn = document.getElementById('muteMusicBtn');
    if (muteBtn) {
      const muted = !isMusicOn || mv === 0;
      muteBtn.textContent = muted ? 'ATIVAR' : 'MUTAR';
      muteBtn.classList.toggle('muted', muted);
    }
    document.getElementById('toggleVibrate').checked = !!state.vibrate;
    if (diceEngine) {
      diceEngine.setTheme(state.theme);
      if (diceEngine.setSkin) diceEngine.setSkin(getEffectiveSkin());
    }
    renderSkins();
  }

  function isSkinUnlocked(skinObj) {
    return getTotalUnlockedPhrases() >= skinObj.req;
  }

  function getEffectiveSkin() {
    if (state.diceSkin === 'durandal' || state.diceSkin === 'cryo_archive' || state.diceSkin === 'neon_abyss' || state.diceSkin === 'gold_deicida' || state.diceSkin === 'title_deicida' || state.diceSkin === 'title_cryo' || state.diceSkin === 'title_void' || state.diceSkin === 'title_infinito') return state.diceSkin;
    const found = DICE_SKINS.find(function (s) { return s.id === state.diceSkin; });
    if (!found || !isSkinUnlocked(found)) return 'default';
    return found.id;
  }

  function previewDiceSkin(skinObj) {
    if (!diceEngine || !diceEngine.setSkin) return;
    if (skinPreviewTimer) clearTimeout(skinPreviewTimer);
    diceEngine.setSkin(skinObj.id);
    switchTab('roll');
    showToast('PREVIEW 4S: ' + skinObj.name + ' (LIBERA COM ' + skinObj.req + ' NO CODEX)');
    skinPreviewTimer = setTimeout(function () {
      if (diceEngine && diceEngine.setSkin) diceEngine.setSkin(getEffectiveSkin());
      skinPreviewTimer = null;
    }, 4200);
  }

  function renderSkins() {
    const grid = document.getElementById('diceSkinsGrid');
    const sumEl = document.getElementById('skinCodexSummary');
    if (!grid) return;
    const unlockedCount = getTotalUnlockedPhrases();
    if (sumEl) sumEl.textContent = unlockedCount + ' / 400 LOGS';
    const activeSkin = getEffectiveSkin();

    grid.innerHTML = DICE_SKINS.map(function (s) {
      const unlocked = unlockedCount >= s.req;
      const isEquipped = activeSkin === s.id;
      const pct = s.req === 0 ? 100 : Math.min(100, Math.round((unlockedCount / s.req) * 100));
      const reqLabel = s.req === 0 ? 'INICIAL' : (unlocked ? 'DESBLOQUEADA (' + s.req + '+)' : unlockedCount + ' / ' + s.req + ' NO CODEX');
      const actionHtml = unlocked
        ? '<button type="button" class="skin-btn' + (isEquipped ? ' primary' : '') + '" data-equip-skin="' + s.id + '">' + (isEquipped ? 'EQUIPADA' : 'EQUIPAR') + '</button>'
        : '<button type="button" class="skin-btn" data-preview-skin="' + s.id + '">TESTAR 4S</button>';

      return '<div class="skin-card' + (isEquipped ? ' active' : '') + (!unlocked ? ' locked' : '') + '">' +
        '<div class="skin-top">' +
          '<div class="skin-orb skin-orb-' + s.id + '">20</div>' +
          '<div class="skin-info">' +
            '<div class="skin-name">' + s.name + '</div>' +
            '<div class="skin-req">' + reqLabel + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="skin-desc">' + s.desc + '</div>' +
        '<div class="skin-prog-track"><div class="skin-prog-fill" style="width:' + pct + '%"></div></div>' +
        '<div class="skin-actions">' + actionHtml + '</div>' +
      '</div>';
    }).join('');

    grid.querySelectorAll('[data-equip-skin]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const sid = btn.getAttribute('data-equip-skin');
        state.diceSkin = sid;
        saveState();
        if (skinPreviewTimer) { clearTimeout(skinPreviewTimer); skinPreviewTimer = null; }
        renderThemeAndSettings();
        triggerGlitch('theme');
        playMarathonStaticTick();
        syncToCloud(false);
        const sObj = DICE_SKINS.find(function (x) { return x.id === sid; });
        showToast('SKIN EQUIPADA: ' + (sObj ? sObj.name : sid));
      });
    });

    grid.querySelectorAll('[data-preview-skin]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const sid = btn.getAttribute('data-preview-skin');
        const sObj = DICE_SKINS.find(function (x) { return x.id === sid; });
        if (sObj) {
          playMarathonStaticTick();
          previewDiceSkin(sObj);
        }
      });
    });
  }

  function renderRollView() {
    document.getElementById('todayDateLabel').textContent = formatLongDate(new Date());
    document.getElementById('headerStreak').textContent = state.streak + (state.streak === 1 ? ' DIA' : ' DIAS');

    document.querySelectorAll('[data-mode]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-mode') === rollMode);
    });

    const rollTitle = document.getElementById('rollTitleHeading');
    const rollHeaderBlock = document.getElementById('rollHeaderBlock');
    const rogueTopHeaderBar = document.getElementById('rogueTopHeaderBar');
    if (rollHeaderBlock) rollHeaderBlock.classList.toggle('rogue-mode', rollMode === 'roguelike');
    if (rogueTopHeaderBar) rogueTopHeaderBar.style.display = (rollMode === 'roguelike') ? 'grid' : 'none';
    const durandalHomeBannerEl = document.getElementById('durandalHomeBanner');
    if (durandalHomeBannerEl) {
      const showHomeBanner = (rollMode === 'daily' || rollMode === 'free');
      durandalHomeBannerEl.style.display = showHomeBanner ? '' : 'none';
      durandalHomeBannerEl.classList.toggle('is-hidden', !showHomeBanner);
    }
    if (rollMode !== 'roguelike') setDynamicBgm({ mode: 'ambient' });
    const preRollBox = document.getElementById('preRollBox');
    const resultCard = document.getElementById('resultCard');
    const freePanel = document.getElementById('freePanel');
    const roguePanel = document.getElementById('roguelikePanel');
    const profilePanel = document.getElementById('profilePanel');
    const dailyProgressBlock = document.getElementById('dailyProgressBlock');
    const arenaWrap = document.getElementById('arenaWrap');
    const arenaStatus = document.getElementById('arenaStatus');
    const arenaBounces = document.getElementById('arenaBounces');

    if (rollMode === 'profile') {
      rollTitle.textContent = 'Perfil do Runner';
      preRollBox.style.display = 'none';
      resultCard.style.display = 'none';
      dailyProgressBlock.style.display = 'none';
      freePanel.style.display = 'none';
      if (roguePanel) roguePanel.style.display = 'none';
      if (arenaWrap) arenaWrap.style.display = 'none';
      if (profilePanel) profilePanel.style.display = 'grid';
      renderSkins();
      if (window.D20Roguelike && window.D20Roguelike.renderProfile) {
        window.D20Roguelike.renderProfile(true);
      }
      return;
    }

    if (profilePanel) profilePanel.style.display = 'none';
    if (arenaWrap) arenaWrap.style.display = '';

    if (rollMode === 'roguelike') {
      rollTitle.textContent = 'Protocolo Roguelike';
      preRollBox.style.display = 'none';
      resultCard.style.display = 'none';
      dailyProgressBlock.style.display = 'none';
      freePanel.style.display = 'none';
      if (roguePanel) roguePanel.style.display = 'block';
      const canR = window.D20Roguelike ? window.D20Roguelike.canRoll() : true;
      arenaWrap.classList.toggle('locked', !canR);
      arenaStatus.textContent = canR ? 'MODO ROGUELIKE // ARRASTE O D20 (1 = WIPE SEM ESCUDO)' : 'ESCOLHA SUA CARTA OU INICIE NOVA RUN';
    
  if (window.D20Roguelike) { window.D20Roguelike.render(); window.D20Roguelike.refreshLeaderboard(); }
      return;
    }

    if (roguePanel) roguePanel.style.display = 'none';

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

  let currentTab = 'roll';

  function switchTab(tabName) {
    if (tabName !== currentTab) {
      currentTab = tabName;
      triggerGlitch('nav');
      playMarathonStaticTick();
    }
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
    skin: getEffectiveSkin(),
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
    onRollEnd: function (faceNum, bounces, meta) {
      handleRollComplete(faceNum, bounces, meta);
    }
  });

  const initialToday = getTodayRoll();
  if (initialToday && diceEngine) diceEngine.showFace(initialToday.value, true);

  // Mode switcher
  document.querySelectorAll('[data-mode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (diceEngine && diceEngine.isBusy()) return;
      const nextMode = btn.getAttribute('data-mode');
      if (nextMode !== rollMode) {
        rollMode = nextMode;
    if (diceEngine && diceEngine.clearExtraDice) diceEngine.clearExtraDice();
    if (diceEngine && diceEngine.revertFromD100) diceEngine.revertFromD100();
    if (diceEngine && diceEngine.setPendingExtraCount && nextMode !== 'roguelike') diceEngine.setPendingExtraCount(0);
        triggerGlitch('nav');
        playMarathonStaticTick();
      }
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
      triggerGlitch('theme');
      playMarathonStaticTick();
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
    if (window.D20Roguelike && window.D20Roguelike.onAuthChange) window.D20Roguelike.onAuthChange(res.data.user.nick);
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
    if (window.D20Roguelike && window.D20Roguelike.onAuthChange) window.D20Roguelike.onAuthChange(res.data.user.nick);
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
    if (window.D20Roguelike && window.D20Roguelike.onAuthChange) window.D20Roguelike.onAuthChange(res.data.user.nick);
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
    if (window.D20Roguelike && window.D20Roguelike.onAuthChange) window.D20Roguelike.onAuthChange(null);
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

  document.getElementById('toggleMusic').addEventListener('change', function (e) {
    state.music = e.target.checked;
    if (state.music && (!state.musicVol || state.musicVol === 0)) state.musicVol = 20;
    saveState();
    renderThemeAndSettings();
    if (state.music) startBgm(); else stopBgm();
  });

  document.getElementById('muteMusicBtn').addEventListener('click', function () {
    if (state.music && state.musicVol > 0) {
      state.music = false;
      stopBgm();
    } else {
      state.music = true;
      if (!state.musicVol || state.musicVol === 0) state.musicVol = 20;
      startBgm();
    }
    saveState();
    renderThemeAndSettings();
  });

  document.getElementById('musicVolSlider').addEventListener('input', function (e) {
    const val = Number(e.target.value);
    state.musicVol = Number.isFinite(val) ? val : 20;
    if (state.musicVol > 0 && !state.music) {
      state.music = true;
      startBgm();
    } else if (state.musicVol === 0) {
      stopBgm();
    } else {
      updateBgmVolume();
    }
    saveState();
    renderThemeAndSettings();
  });

  document.addEventListener('pointerdown', function () {
    if (state.music && !bgmRunning) startBgm();
  }, { passive: true });
  document.addEventListener('keydown', function () {
    if (state.music && !bgmRunning) startBgm();
  }, { passive: true });

  if (state.music) setTimeout(function () { startBgm(); }, 250);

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

  // -------------------------------------------------------------------------
  // Admin Console & Anti-Cheat Controller (v1.7.0)
  // -------------------------------------------------------------------------
  let admUsersCache = [];
  let admFilter = 'all';
  let admSelectedUser = null;
  let admSelectedFace = null;

  let previewAdmMockUsers = [
    {
      id: 1, nick: 'Akame', isAdmin: true, codexCount: 14, facesCount: 9, totalRolls: 14, verifiedRolls: 14,
      streak: 7, bestStreak: 7, flagsCount: 0, paceSuspicious: false,
      createdAt: Date.now() - 8 * 86400000, updatedAt: Date.now() - 120000,
      unlockedPhrases: { '1': [0, 3], '6': [2, 5, 9], '15': [1, 4], '20': [0, 7, 11, 14, 18, 2, 6] },
      history: [{ date: getTodayKey(), slot: getCurrentSlotInfo().slotKey, ts: Date.now() - 120000, value: 20, phraseIdx: 6, verified: true }],
      flags: []
    },
    {
      id: 2, nick: 'Runner_07', isAdmin: false, codexCount: 28, facesCount: 14, totalRolls: 28, verifiedRolls: 28,
      streak: 12, bestStreak: 12, flagsCount: 0, paceSuspicious: false,
      createdAt: Date.now() - 15 * 86400000, updatedAt: Date.now() - 3600000,
      unlockedPhrases: { '4': [0, 1, 2, 3], '12': [0, 4, 8, 12], '19': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
      history: [{ date: getTodayKey(), slot: getCurrentSlotInfo().slotKey, ts: Date.now() - 3600000, value: 19, phraseIdx: 10, verified: true }],
      flags: []
    },
    {
      id: 3, nick: 'GlitchKid', isAdmin: false, codexCount: 62, facesCount: 16, totalRolls: 62, verifiedRolls: 4,
      streak: 2, bestStreak: 2, flagsCount: 2, paceSuspicious: true,
      createdAt: Date.now() - 2 * 86400000, updatedAt: Date.now() - 900000,
      unlockedPhrases: { '6': [0, 1, 2, 3, 4, 5], '20': [0, 1, 2, 3, 4, 5, 6, 7] },
      history: [{ date: getTodayKey(), slot: getCurrentSlotInfo().slotKey, ts: Date.now() - 900000, value: 20, phraseIdx: 7, verified: false }],
      flags: [
        { code: 'TENTATIVA_INJECAO_CODEX', detail: 'Cliente enviou 312/400 logs via /api/sync (servidor tinha 62/400). Bloqueado.', ts: Date.now() - 900000 },
        { code: 'TENTATIVA_FORA_DO_CICLO', detail: 'Tentou rolar novamente no ciclo atual já concluído.', ts: Date.now() - 500000 }
      ]
    }
  ];

  async function loadAdminUsers() {
    if (cloudState.mode === 'preview') {
      admUsersCache = previewAdmMockUsers.map(function (u) {
        let cc = 0;
        Object.keys(u.unlockedPhrases || {}).forEach(function (k) { cc += (u.unlockedPhrases[k] || []).length; });
        return Object.assign({}, u, { codexCount: cc, facesCount: Object.keys(u.unlockedPhrases || {}).length });
      }).sort(function (a, b) { return b.codexCount - a.codexCount; });
      renderAdminList();
      return;
    }
    const res = await apiRequest('/api/admin/users', 'GET');
    if (!res.ok || !res.data || !res.data.ok) {
      showToast((res.data && res.data.error) || 'ERRO AO CARREGAR PAINEL ADM');
      return;
    }
    admUsersCache = res.data.users || [];
    renderAdminList();
  }

  function renderAdminList() {
    const listEl = document.getElementById('admUserList');
    if (!listEl) return;
    document.getElementById('admTotalUsers').textContent = String(admUsersCache.length);
    const leader = admUsersCache[0];
    document.getElementById('admLeaderScore').textContent = leader ? leader.codexCount + '/400' : '0/400';
    document.getElementById('admLeaderNick').textContent = leader ? 'LÍDER: @' + leader.nick : 'LÍDER';
    const flaggedTotal = admUsersCache.filter(function (u) { return u.flagsCount > 0; }).length;
    document.getElementById('admFlaggedCount').textContent = String(flaggedTotal);

    const q = (document.getElementById('admSearchInput').value || '').trim().toLowerCase();
    let list = admUsersCache.filter(function (u) {
      if (q && u.nick.toLowerCase().indexOf(q) === -1) return false;
      if (admFilter === 'flagged') return u.flagsCount > 0;
      if (admFilter === 'banned') return !!u.banned;
      return true;
    });
    if (admFilter === 'top') list = list.slice(0, 10);

    if (list.length === 0) {
      listEl.innerHTML = '<div class="empty-state">NENHUM JOGADOR ENCONTRADO NESSE FILTRO.</div>';
      return;
    }

    listEl.innerHTML = list.map(function (u, idx) {
      const pct = Math.min(100, Math.round((u.codexCount / 400) * 100));
      const badge = u.banned
        ? '<span class="adm-ban-pill">BANIDO</span>'
        : (u.flagsCount > 0
            ? '<span class="adm-flag-pill">ALERTA (' + u.flagsCount + ')</span>'
            : '<span class="adm-ok-pill">LIMPO</span>');
      const cardCls = 'adm-user-card' + (u.banned ? ' banned' : (u.flagsCount > 0 ? ' flagged' : ''));
      const rTxt = Number(u.rogueBestScore || 0) > 0
        ? (' · TOP10 ' + Number(u.rogueBestScore).toLocaleString('pt-BR'))
        : '';
      return (
        '<div class="' + cardCls + '">' +
          '<div class="adm-user-top">' +
            '<div class="adm-user-nick"><span class="adm-rank-tag">#' + (idx + 1) + '</span>@' + u.nick + (u.isAdmin ? ' [ADM]' : '') + '</div>' +
            badge +
          '</div>' +
          '<div class="adm-prog-track"><div class="adm-prog-fill" style="width:' + pct + '%"></div></div>' +
          '<div class="adm-user-meta">' +
            '<span>CODEX ' + u.codexCount + '/400 · ' + u.facesCount + '/20 FACES' + rTxt + '</span>' +
            '<button type="button" class="icon-btn" data-adm-inspect="' + u.id + '">GERENCIAR</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    listEl.querySelectorAll('[data-adm-inspect]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openAdminUserInspector(Number(btn.getAttribute('data-adm-inspect')));
      });
    });
  }

  async function openAdminUserInspector(userId) {
    admSelectedFace = null;
    if (cloudState.mode === 'preview') {
      admSelectedUser = previewAdmMockUsers.find(function (u) { return u.id === userId; }) || null;
      if (admSelectedUser) {
        renderAdminUserModal();
        document.getElementById('adminUserModal').classList.add('open');
      }
      return;
    }
    const res = await apiRequest('/api/admin/user?id=' + encodeURIComponent(userId), 'GET');
    if (!res.ok || !res.data || !res.data.ok) {
      showToast((res.data && res.data.error) || 'ERRO AO ABRIR USUÁRIO');
      return;
    }
    admSelectedUser = res.data.user;
    renderAdminUserModal();
    document.getElementById('adminUserModal').classList.add('open');
  }

  function renderAdminUserModal() {
    const u = admSelectedUser;
    if (!u) return;
    let totalCodex = 0;
    Object.keys(u.unlockedPhrases || {}).forEach(function (k) { totalCodex += (u.unlockedPhrases[k] || []).length; });
    document.getElementById('admModalTitle').textContent = '@' + u.nick + (u.isAdmin ? ' [ADM]' : '');
    const created = u.createdAt ? new Date(u.createdAt).toLocaleDateString('pt-BR') : '—';
    document.getElementById('admUserMetaLine').textContent =
      'CODEX: ' + totalCodex + '/400 · STREAK: ' + (u.streak || 0) + 'd · CONTA DESDE ' + created;

    const rScore = Number(u.rogueBestScore || 0);
    const rRound = Number(u.rogueBestRound || 0);
    const rCards = Number(u.rogueBestCards || 0);
    const rLine = document.getElementById('admRogueCurrentLine');
    const rScIn = document.getElementById('admRogueScoreInput');
    const rRdIn = document.getElementById('admRogueRoundInput');
    const rCdIn = document.getElementById('admRogueCardsInput');
    if (rLine) {
      rLine.textContent = rScore > 0
        ? ('REGISTRADO NO TOP 10: ' + rScore.toLocaleString('pt-BR') + ' PTS · RODADA ' + rRound + ' · ' + rCards + ' CARTAS')
        : 'SEM PONTUAÇÃO REGISTRADA NO TOP 10 ROGUELIKE';
    }
    if (rScIn) rScIn.value = String(rScore);
    if (rRdIn) rRdIn.value = String(rRound);
    if (rCdIn) rCdIn.value = String(rCards);

    // Ban / Unban box
    const banStatusEl = document.getElementById('admBanStatusLine');
    const banReasonIn = document.getElementById('admBanReasonInput');
    const banBtn = document.getElementById('admBanUserBtn');
    const unbanBtn = document.getElementById('admUnbanUserBtn');
    if (banStatusEl && banBtn && unbanBtn) {
      if (u.banned) {
        const bDate = u.bannedAt ? new Date(u.bannedAt).toLocaleString('pt-BR') : '';
        banStatusEl.textContent = 'STATUS: BANIDO' + (u.banReason ? (' — ' + u.banReason) : '') + (bDate ? (' (' + bDate + ')') : '');
        banStatusEl.style.color = '#ff4d73';
        if (banReasonIn) banReasonIn.value = u.banReason || '';
        banBtn.style.display = 'none';
        unbanBtn.style.display = '';
      } else {
        banStatusEl.textContent = 'STATUS: CONTA ATIVA (LIBERADA NO APP E NO TOP 10)';
        banStatusEl.style.color = '';
        if (banReasonIn) banReasonIn.value = '';
        banBtn.style.display = u.isAdmin ? 'none' : '';
        unbanBtn.style.display = 'none';
      }
    }

    // Roguelike Runs, Cards & Plays Audit box
    const rogueAuditEl = document.getElementById('admRogueAuditBox');
    if (rogueAuditEl) {
      const runs = Array.isArray(u.rogueRuns) ? u.rogueRuns : [];
      if (runs.length === 0) {
        rogueAuditEl.innerHTML = '<div class="setting-desc">Nenhuma run Roguelike sincronizada ainda para este jogador.</div>';
      } else {
        const escHtml = function (s) {
          return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        };
        rogueAuditEl.innerHTML = runs.map(function (rn, rIdx) {
          const snap = rn.snapshot || {};
          const dt = rn.updatedAt ? new Date(rn.updatedAt).toLocaleString('pt-BR') : '—';
          const stLabel = rn.finished ? 'FINALIZADA' : 'EM ANDAMENTO';
          const multTxt = snap.mult ? (' · ' + snap.mult + 'x') : '';
          const secTxt = snap.sector ? ('SETOR ' + snap.sector + ' · ') : '';
          const cardsObj = snap.cards && typeof snap.cards === 'object' ? snap.cards : {};
          const cardEntries = Object.keys(cardsObj).map(function (cid) {
            const meta = (window.D20Roguelike && window.D20Roguelike.getCardById) ? window.D20Roguelike.getCardById(cid) : null;
            return {
              id: cid,
              qty: Number(cardsObj[cid] || 0),
              name: meta ? meta.name : cid,
              rarity: meta ? meta.rarity : 'common'
            };
          }).filter(function (c) { return c.qty > 0; }).sort(function (a, b) { return b.qty - a.qty; });

          const deckHtml = cardEntries.length > 0
            ? ('<div class="adm-deck-wrap">' + cardEntries.map(function (c) {
                return '<span class="adm-deck-chip rarity-' + escHtml(c.rarity) + '">' + c.qty + '× ' + escHtml(c.name) + '</span>';
              }).join('') + '</div>')
            : '<div class="setting-desc" style="margin-top:4px;">Sem snapshot detalhado de cartas nesta run (run anterior à v3.6.0).</div>';

          const plays = Array.isArray(snap.recentHistory) ? snap.recentHistory.slice().reverse() : [];
          const playsHtml = plays.length > 0
            ? ('<div class="adm-play-list">' + plays.map(function (pl) {
                const isDead = String(pl.st || '').indexOf('dead') === 0;
                const isD100 = pl.st === 'd100';
                const rowCls = 'adm-play-row' + (isDead ? ' is-dead' : (isD100 ? ' is-d100' : ''));
                const evStr = (Array.isArray(pl.ev) && pl.ev.length > 0) ? (' · ' + escHtml(pl.ev.join(' | '))) : '';
                return '<div class="' + rowCls + '">R' + Number(pl.r || 0) + ' (S' + Number(pl.s || 1) + ') · ' +
                  escHtml(pl.d || '—') + ' → +' + Number(pl.pts || 0).toLocaleString('pt-BR') + ' PTS (' + Number(pl.m || 1) + 'x)' + evStr + '</div>';
              }).join('') + '</div>')
            : '<div class="setting-desc" style="margin-top:4px;">Sem log de jogadas gravado nesta run.</div>';

          return (
            '<details class="adm-rogue-run-card"' + (rIdx === 0 ? ' open' : '') + '>' +
              '<summary>' +
                '<span>#' + (rIdx + 1) + ' · ' + Number(rn.score || 0).toLocaleString('pt-BR') + ' PTS · ROD ' + Number(rn.round || 0) + ' · ' + Number(rn.cardsCount || 0) + ' CARTAS</span>' +
                '<span style="color:var(--muted);">' + stLabel + '</span>' +
              '</summary>' +
              '<div class="adm-run-sub">' +
                secTxt + 'TEMP ' + Number(rn.seasonId || 1) + multTxt +
                (snap.bossesDefeated ? (' · ' + snap.bossesDefeated + ' CHEFES') : '') +
                (snap.compilersDefeated ? (' · ' + snap.compilersDefeated + ' COMPILADORES') : '') +
                ' · ' + dt +
              '</div>' +
              '<div style="font-size:0.65rem;color:var(--muted);margin-top:6px;">DECK (' + cardEntries.length + ' TIPOS):</div>' +
              deckHtml +
              '<div style="font-size:0.65rem;color:var(--muted);margin-top:8px;">ÚLTIMAS JOGADAS (' + plays.length + '):</div>' +
              playsHtml +
            '</details>'
          );
        }).join('');
      }
    }

    const flagsBox = document.getElementById('admUserFlagsBox');
    const flags = Array.isArray(u.flags) ? u.flags : [];
    if (flags.length > 0) {
      flagsBox.style.display = 'block';
      flagsBox.className = 'adm-flag-box';
      flagsBox.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
          '<strong>ALERTAS ANTI-CHEAT (' + flags.length + ')</strong>' +
          '<button type="button" class="adm-mini-btn" id="admClearFlagsBtn">LIMPAR</button>' +
        '</div>' +
        flags.slice(0, 6).map(function (fl) {
          return '<div style="margin-top:4px;">[' + fl.code + '] ' + fl.detail + '</div>';
        }).join('');
      document.getElementById('admClearFlagsBtn').addEventListener('click', async function () {
        if (cloudState.mode === 'preview') {
          u.flags = []; u.flagsCount = 0; u.paceSuspicious = false;
        } else {
          await apiRequest('/api/admin/clear-flags', 'POST', { userId: u.id });
          u.flags = [];
        }
        renderAdminUserModal();
        loadAdminUsers();
        showToast('ALERTAS LIMPOS');
      });
    } else {
      flagsBox.style.display = 'none';
    }

    const fGrid = document.getElementById('admFacesGrid');
    fGrid.innerHTML = '';
    for (let i = 1; i <= 20; i++) {
      const arr = (u.unlockedPhrases && u.unlockedPhrases[String(i)]) || [];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'face-tile' + (arr.length > 0 ? ' discovered' : '') + (admSelectedFace === i ? ' selected' : '');
      b.innerHTML = '<span class="face-tile-num">' + i + '</span><span class="face-tile-count">' + arr.length + '/20</span>';
      b.addEventListener('click', function () {
        admSelectedFace = i;
        renderAdminUserModal();
      });
      fGrid.appendChild(b);
    }

    const detailBox = document.getElementById('admFaceDetailBox');
    if (admSelectedFace === null) {
      detailBox.innerHTML = '<div class="setting-desc">Toque em uma face acima para remover frases específicas ou limpar a face inteira.</div>';
    } else {
      const k = String(admSelectedFace);
      const arr = (u.unlockedPhrases && u.unlockedPhrases[k]) || [];
      if (arr.length === 0) {
        detailBox.innerHTML = '<div class="setting-desc">Face ' + admSelectedFace + ' sem frases desbloqueadas.</div>';
      } else {
        const entry = DB[admSelectedFace] || { phrases: [] };
        detailBox.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
            '<span class="setting-title" style="font-size:0.78rem;">Face ' + admSelectedFace + ' (' + arr.length + '/20)</span>' +
            '<button type="button" class="adm-mini-btn" id="admClearFaceBtn">LIMPAR FACE ' + admSelectedFace + '</button>' +
          '</div>' +
          arr.map(function (idx) {
            const snippet = (entry.phrases[idx] || '').slice(0, 56) + '...';
            return (
              '<div class="adm-phrase-row">' +
                '<span><strong>#' + String(idx + 1).padStart(2, '0') + '</strong> ' + snippet + '</span>' +
                '<button type="button" class="adm-mini-btn" data-adm-rm-phrase="' + idx + '">REMOVER</button>' +
              '</div>'
            );
          }).join('');

        document.getElementById('admClearFaceBtn').addEventListener('click', async function () {
          await adminRemovePhrases(u.id, admSelectedFace, [], true);
        });
        detailBox.querySelectorAll('[data-adm-rm-phrase]').forEach(function (rb) {
          rb.addEventListener('click', async function () {
            await adminRemovePhrases(u.id, admSelectedFace, [Number(rb.getAttribute('data-adm-rm-phrase'))], false);
          });
        });
      }
    }

    const auditEl = document.getElementById('admAuditList');
    const hist = Array.isArray(u.history) ? u.history.slice(0, 15) : [];
    if (hist.length === 0) {
      auditEl.innerHTML = '<div class="setting-desc">Sem histórico de rolagens.</div>';
    } else {
      auditEl.innerHTML = hist.map(function (h) {
        const dt = h.ts ? new Date(h.ts).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : h.date;
        const tag = h.verified ? '<span style="color:var(--accent)">[SERVER]</span>' : '<span style="color:var(--danger)">[LOCAL]</span>';
        return '<div class="setting-desc" style="padding:3px 0;border-bottom:1px solid var(--border);">' + dt + ' · Face <strong>' + h.value + '</strong> (Log #' + ((h.phraseIdx || 0) + 1) + ') ' + tag + '</div>';
      }).join('');
    }
  }

  async function adminRemovePhrases(userId, faceNum, indices, allForFace) {
    const k = String(faceNum);
    if (cloudState.mode === 'preview') {
      const u = admSelectedUser;
      if (allForFace) delete u.unlockedPhrases[k];
      else {
        u.unlockedPhrases[k] = (u.unlockedPhrases[k] || []).filter(function (x) { return indices.indexOf(x) === -1; });
        if (u.unlockedPhrases[k].length === 0) delete u.unlockedPhrases[k];
      }
      renderAdminUserModal();
      loadAdminUsers();
      showToast('FRASES REMOVIDAS');
      return;
    }
    const res = await apiRequest('/api/admin/remove-phrases', 'POST', { userId: userId, face: faceNum, phraseIndices: indices, allForFace: allForFace });
    if (!res.ok || !res.data || !res.data.ok) {
      showToast((res.data && res.data.error) || 'ERRO AO REMOVER FRASES');
      return;
    }
    admSelectedUser.unlockedPhrases = res.data.unlockedPhrases || {};
    renderAdminUserModal();
    loadAdminUsers();
    showToast('CODEX ATUALIZADO');
  }

  document.getElementById('openAdminBtn').addEventListener('click', function () {
    switchTab('admin');
    loadAdminUsers();
  });
  document.getElementById('admRefreshBtn').addEventListener('click', function () { loadAdminUsers(); });

  const admHardResetRankBtn = document.getElementById('admHardResetRankBtn');
  let admHardResetTimer = null;
  let admHardResetArmed = false;
  if (admHardResetRankBtn) {
    admHardResetRankBtn.addEventListener('click', async function () {
      if (!admHardResetArmed) {
        admHardResetArmed = true;
        admHardResetRankBtn.classList.add('armed');
        admHardResetRankBtn.textContent = 'CONFIRMAR HARD RESET?';
        if (admHardResetTimer) clearTimeout(admHardResetTimer);
        admHardResetTimer = setTimeout(function () {
          admHardResetArmed = false;
          admHardResetRankBtn.classList.remove('armed');
          admHardResetRankBtn.textContent = 'ZERAR RANK GLOBAL';
        }, 6000);
        return;
      }
      admHardResetArmed = false;
      if (admHardResetTimer) clearTimeout(admHardResetTimer);
      admHardResetRankBtn.classList.remove('armed');
      admHardResetRankBtn.disabled = true;
      admHardResetRankBtn.textContent = 'ZERANDO...';
      const res = await apiRequest('/api/admin/reset-all-roguelike', 'POST', { confirm: true });
      admHardResetRankBtn.disabled = false;
      admHardResetRankBtn.textContent = 'ZERAR RANK GLOBAL';
      if (res && res.ok && res.data && res.data.ok) {
        if (window.D20Roguelike && window.D20Roguelike.hardResetLocal) {
          window.D20Roguelike.hardResetLocal(res.data.resetEpoch || Date.now());
        }
        showToast('HARD RESET CONCLUÍDO // RANK GLOBAL ZERADO!');
        loadAdminUsers();
        if (window.D20Roguelike && window.D20Roguelike.refreshLeaderboard) {
          window.D20Roguelike.refreshLeaderboard();
        }
      } else {
        showToast((res && res.data && res.data.error) || 'ERRO AO ZERAR RANK GLOBAL');
      }
    });
  }
  document.getElementById('admSearchInput').addEventListener('input', function () { renderAdminList(); });
  document.querySelectorAll('[data-adm-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      admFilter = btn.getAttribute('data-adm-filter');
      document.querySelectorAll('[data-adm-filter]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-adm-filter') === admFilter);
      });
      renderAdminList();
    });
  });

  const adminModal = document.getElementById('adminUserModal');
  document.getElementById('closeAdmModalBtn').addEventListener('click', function () { adminModal.classList.remove('open'); });
  adminModal.addEventListener('click', function (e) { if (e.target === adminModal) adminModal.classList.remove('open'); });

  const admSaveRogueBtn = document.getElementById('admSaveRogueBtn');
  if (admSaveRogueBtn) {
    admSaveRogueBtn.addEventListener('click', async function () {
      if (!admSelectedUser) return;
      const sc = Math.max(0, Math.floor(Number(document.getElementById('admRogueScoreInput').value) || 0));
      const rd = Math.max(0, Math.floor(Number(document.getElementById('admRogueRoundInput').value) || 0));
      const cdEl = document.getElementById('admRogueCardsInput');
      const cd = cdEl ? Math.max(0, Math.floor(Number(cdEl.value) || 0)) : Number(admSelectedUser.rogueBestCards || 0);
      if (cloudState.mode === 'preview') {
        admSelectedUser.rogueBestScore = sc;
        admSelectedUser.rogueBestRound = rd;
        admSelectedUser.rogueBestCards = cd;
      } else {
        const res = await apiRequest('/api/admin/set-roguelike', 'POST', { userId: admSelectedUser.id, score: sc, round: rd, cards: cd });
        if (!res.ok || !res.data || !res.data.ok) { showToast('ERRO AO SALVAR PONTUAÇÃO'); return; }
        admSelectedUser.rogueBestScore = res.data.rogueBestScore;
        admSelectedUser.rogueBestRound = res.data.rogueBestRound;
        admSelectedUser.rogueBestCards = res.data.rogueBestCards;
      }
      renderAdminUserModal();
      loadAdminUsers();
      if (window.D20Roguelike && window.D20Roguelike.refreshLeaderboard) window.D20Roguelike.refreshLeaderboard();
      showToast('PONTUAÇÃO ROGUELIKE ATUALIZADA!');
    });
  }

  let confirmAdmRogueReset = false;
  const admResetRogueBtn = document.getElementById('admResetRogueBtn');
  if (admResetRogueBtn) {
    admResetRogueBtn.addEventListener('click', async function () {
      if (!admSelectedUser) return;
      if (!confirmAdmRogueReset) {
        confirmAdmRogueReset = true;
        admResetRogueBtn.textContent = 'CONFIRMAR APAGAR?';
        setTimeout(function () { confirmAdmRogueReset = false; admResetRogueBtn.textContent = 'APAGAR DO TOP 10'; }, 3200);
        return;
      }
      confirmAdmRogueReset = false;
      admResetRogueBtn.textContent = 'APAGAR DO TOP 10';
      if (cloudState.mode === 'preview') {
        admSelectedUser.rogueBestScore = 0;
        admSelectedUser.rogueBestRound = 0;
        admSelectedUser.rogueBestCards = 0;
      } else {
        const res = await apiRequest('/api/admin/reset-roguelike', 'POST', { userId: admSelectedUser.id });
        if (!res.ok || !res.data || !res.data.ok) { showToast('ERRO AO APAGAR PONTUAÇÃO'); return; }
        admSelectedUser.rogueBestScore = 0;
        admSelectedUser.rogueBestRound = 0;
        admSelectedUser.rogueBestCards = 0;
      }
      renderAdminUserModal();
      loadAdminUsers();
      if (window.D20Roguelike && window.D20Roguelike.refreshLeaderboard) window.D20Roguelike.refreshLeaderboard();
      showToast('PONTUAÇÃO DE @' + admSelectedUser.nick + ' REMOVIDA DO TOP 10!');
    });
  }

  const admBanUserBtn = document.getElementById('admBanUserBtn');
  const admUnbanUserBtn = document.getElementById('admUnbanUserBtn');
  async function handleAdmSetBan(shouldBan) {
    if (!admSelectedUser) return;
    const reasonEl = document.getElementById('admBanReasonInput');
    const reason = reasonEl ? String(reasonEl.value || '').trim() : '';
    if (cloudState.mode === 'preview') {
      admSelectedUser.banned = shouldBan;
      admSelectedUser.banReason = shouldBan ? (reason || 'Suspenso pelo ADM') : '';
      admSelectedUser.bannedAt = shouldBan ? Date.now() : 0;
      if (!shouldBan) { admSelectedUser.flags = []; admSelectedUser.flagsCount = 0; }
    } else {
      const res = await apiRequest('/api/admin/set-ban', 'POST', {
        userId: admSelectedUser.id,
        banned: shouldBan,
        reason: reason,
        clearFlags: !shouldBan
      });
      if (!res.ok || !res.data || !res.data.ok) {
        showToast((res && res.data && res.data.error) || 'ERRO AO ATUALIZAR BANIMENTO');
        return;
      }
      admSelectedUser.banned = !!res.data.banned;
      admSelectedUser.banReason = res.data.banReason || '';
      admSelectedUser.bannedAt = shouldBan ? Date.now() : 0;
      if (!shouldBan) admSelectedUser.flags = [];
    }
    renderAdminUserModal();
    loadAdminUsers();
    if (window.D20Roguelike && window.D20Roguelike.refreshLeaderboard) window.D20Roguelike.refreshLeaderboard();
    showToast(shouldBan ? ('@' + admSelectedUser.nick + ' BANIDO!') : ('@' + admSelectedUser.nick + ' DESBANIDO E LIBERADO!'));
  }
  if (admBanUserBtn) {
    let confirmBan = false;
    admBanUserBtn.addEventListener('click', function () {
      if (!confirmBan) {
        confirmBan = true;
        admBanUserBtn.textContent = 'CONFIRMAR BANIMENTO?';
        setTimeout(function () { confirmBan = false; admBanUserBtn.textContent = 'BANIR MEMBRO'; }, 3200);
        return;
      }
      confirmBan = false;
      admBanUserBtn.textContent = 'BANIR MEMBRO';
      handleAdmSetBan(true);
    });
  }
  if (admUnbanUserBtn) {
    admUnbanUserBtn.addEventListener('click', function () {
      handleAdmSetBan(false);
    });
  }

  function copyPlainText(txt, okMsg) {
    if (!txt) { showToast('DIGITE UMA SENHA PRIMEIRO'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () {
        showToast(okMsg || 'SENHA COPIADA!');
      }).catch(function () {
        fallbackCopyText(txt, okMsg);
      });
    } else {
      fallbackCopyText(txt, okMsg);
    }
  }
  function fallbackCopyText(txt, okMsg) {
    try {
      const ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(okMsg || 'SENHA COPIADA!');
    } catch (e) {
      showToast('NÃO FOI POSSÍVEL COPIAR');
    }
  }

  // ADM: Redefinir senha de todos os usuários (em massa, com confirmação em 2 cliques)
  const admBulkPassInput = document.getElementById('admBulkPassInput');
  const admCopyBulkPassBtn = document.getElementById('admCopyBulkPassBtn');
  const admResetAllPassBtn = document.getElementById('admResetAllPassBtn');
  if (admCopyBulkPassBtn && admBulkPassInput) {
    admCopyBulkPassBtn.addEventListener('click', function () {
      copyPlainText(admBulkPassInput.value, 'SENHA COPIADA PARA REPASSAR!');
    });
  }
  let admBulkPassArmed = false;
  let admBulkPassTimer = null;
  if (admResetAllPassBtn && admBulkPassInput) {
    admResetAllPassBtn.addEventListener('click', async function () {
      const newPassword = admBulkPassInput.value;
      if (!newPassword || newPassword.length < 6) {
        showToast('A SENHA DEVE TER PELO MENOS 6 CARACTERES');
        return;
      }
      if (!admBulkPassArmed) {
        admBulkPassArmed = true;
        admResetAllPassBtn.classList.add('armed');
        admResetAllPassBtn.textContent = 'CONFIRMAR TODAS?';
        if (admBulkPassTimer) clearTimeout(admBulkPassTimer);
        admBulkPassTimer = setTimeout(function () {
          admBulkPassArmed = false;
          admResetAllPassBtn.classList.remove('armed');
          admResetAllPassBtn.textContent = 'REDEFINIR TODAS';
        }, 6000);
        return;
      }
      admBulkPassArmed = false;
      if (admBulkPassTimer) clearTimeout(admBulkPassTimer);
      admResetAllPassBtn.classList.remove('armed');
      admResetAllPassBtn.disabled = true;
      admResetAllPassBtn.textContent = 'APLICANDO...';
      const res = await apiRequest('/api/admin/reset-all-passwords', 'POST', { newPassword: newPassword, includeSelf: false });
      admResetAllPassBtn.disabled = false;
      admResetAllPassBtn.textContent = 'REDEFINIR TODAS';
      if (res && res.ok && res.data && res.data.ok) {
        const cnt = Number(res.data.updatedCount || 0);
        showToast('SENHA REDEFINIDA EM ' + cnt + (cnt === 1 ? ' CONTA!' : ' CONTAS!'));
      } else {
        showToast((res && res.data && res.data.error) || 'ERRO AO REDEFINIR SENHAS');
      }
    });
  }

  // ADM: Redefinir senha individual do usuário selecionado no modal
  const admUserPassInput = document.getElementById('admUserPassInput');
  const admCopyUserPassBtn = document.getElementById('admCopyUserPassBtn');
  const admSetUserPassBtn = document.getElementById('admSetUserPassBtn');
  if (admCopyUserPassBtn && admUserPassInput) {
    admCopyUserPassBtn.addEventListener('click', function () {
      copyPlainText(admUserPassInput.value, 'SENHA COPIADA PARA REPASSAR!');
    });
  }
  if (admSetUserPassBtn && admUserPassInput) {
    admSetUserPassBtn.addEventListener('click', async function () {
      if (!admSelectedUser) return;
      const newPassword = admUserPassInput.value;
      if (!newPassword || newPassword.length < 6) {
        showToast('A SENHA DEVE TER PELO MENOS 6 CARACTERES');
        return;
      }
      admSetUserPassBtn.disabled = true;
      admSetUserPassBtn.textContent = 'SALVANDO...';
      const res = await apiRequest('/api/admin/set-password', 'POST', {
        userId: admSelectedUser.id,
        newPassword: newPassword
      });
      admSetUserPassBtn.disabled = false;
      admSetUserPassBtn.textContent = 'REDEFINIR SENHA';
      if (res && res.ok && res.data && res.data.ok) {
        showToast('NOVA SENHA DEFINIDA PARA @' + admSelectedUser.nick + '!');
      } else {
        showToast((res && res.data && res.data.error) || 'ERRO AO REDEFINIR SENHA');
      }
    });
  }

  let confirmAdmReset = false;
  const admResetBtn = document.getElementById('admResetCodexBtn');
  admResetBtn.addEventListener('click', async function () {
    if (!admSelectedUser) return;
    if (!confirmAdmReset) {
      confirmAdmReset = true;
      admResetBtn.textContent = 'CONFIRMAR RESET TOTAL DE @' + admSelectedUser.nick + '?';
      setTimeout(function () { confirmAdmReset = false; admResetBtn.textContent = 'RESETAR CODEX COMPLETO DO USUÁRIO'; }, 3200);
      return;
    }
    confirmAdmReset = false;
    admResetBtn.textContent = 'RESETAR CODEX COMPLETO DO USUÁRIO';
    if (cloudState.mode === 'preview') {
      admSelectedUser.unlockedPhrases = {};
      admSelectedUser.history = [];
      admSelectedUser.streak = 0;
    } else {
      const res = await apiRequest('/api/admin/reset-codex', 'POST', { userId: admSelectedUser.id });
      if (!res.ok || !res.data || !res.data.ok) { showToast('ERRO AO RESETAR'); return; }
      admSelectedUser.unlockedPhrases = {};
      admSelectedUser.history = [];
      admSelectedUser.streak = 0;
    }
    renderAdminUserModal();
    loadAdminUsers();
    showToast('CODEX RESETADO');
  });

  let confirmAdmDel = false;
  const admDelBtn = document.getElementById('admDeleteUserBtn');
  admDelBtn.addEventListener('click', async function () {
    if (!admSelectedUser) return;
    if (!confirmAdmDel) {
      confirmAdmDel = true;
      admDelBtn.textContent = 'CONFIRMAR EXCLUSÃO DE @' + admSelectedUser.nick + '?';
      setTimeout(function () { confirmAdmDel = false; admDelBtn.textContent = 'EXCLUIR CONTA PERMANENTEMENTE'; }, 3200);
      return;
    }
    confirmAdmDel = false;
    admDelBtn.textContent = 'EXCLUIR CONTA PERMANENTEMENTE';
    if (cloudState.mode === 'preview') {
      previewAdmMockUsers = previewAdmMockUsers.filter(function (u) { return u.id !== admSelectedUser.id; });
    } else {
      const res = await apiRequest('/api/admin/delete-user', 'POST', { userId: admSelectedUser.id });
      if (!res.ok || !res.data || !res.data.ok) { showToast((res.data && res.data.error) || 'ERRO AO EXCLUIR'); return; }
    }
    adminModal.classList.remove('open');
    loadAdminUsers();
    showToast('CONTA EXCLUÍDA');
  });

  // Auto-open Admin Console when visiting /admin directly
  if (location.pathname === '/admin') {
    setTimeout(function () {
      if (cloudState.user && cloudState.user.isAdmin) {
        switchTab('admin');
        loadAdminUsers();
      } else {
        document.getElementById('accountModal').classList.add('open');
      }
    }, 550);
  }


  // ==================== EXTRA MARATHON DICE & ROGUELIKE SFX (v1.9.1) ====================
  function playExtraDiceCascade(count) {
    if (!state.sound) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const n = Math.min(6, Math.max(1, count || 1));
    const now = ctx.currentTime;
    for (let i = 0; i < n; i++) {
      const t = now + i * 0.085;
      // Ceramic clack burst
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const baseFreq = 320 + i * 75 + Math.random() * 40;
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.065);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.08);

      // Cybernetic harmonic ping
      const ping = ctx.createOscillator();
      const pGain = ctx.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(880 + i * 160, t + 0.015);
      pGain.gain.setValueAtTime(0.0001, t + 0.015);
      pGain.gain.linearRampToValueAtTime(0.045, t + 0.025);
      pGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      ping.connect(pGain); pGain.connect(ctx.destination);
      ping.start(t + 0.015); ping.stop(t + 0.15);
    }
  }

  function playComboSurge() {
    if (!state.sound) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach(function (freq, idx) {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(2200, t);
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(filt); filt.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.17);
    });
  }

  function playLifeUp() {
    if (!state.sound) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 783.99].forEach(function (freq, idx) {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.075, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.23);
    });
  }

  function playShieldBlock() {
    if (!state.sound) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(1400, now);
    filt.Q.setValueAtTime(4, now);
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(1240, now + 0.14);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(filt); filt.connect(g); g.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.29);
  }

  function playEnemySlam() {
    if (!state.sound) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Heavy sub-bass thunder slam
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.42);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.32, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.5);

    // Electric lightning crackle burst
    const bufLen = Math.floor(ctx.sampleRate * 0.24);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.28));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2600, t);
    hp.Q.value = 1.6;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.28, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(ctx.destination);
    noise.start(t);
  }

  function playDieShatter() {
    if (!state.sound) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const freqs = [1680, 2340, 3120, 1240, 2760];
    freqs.forEach(function (f, idx) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      const st = t + idx * 0.025;
      o.frequency.setValueAtTime(f, st);
      o.frequency.exponentialRampToValueAtTime(f * 0.45, st + 0.18);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.14, st + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.22);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(st);
      o.stop(st + 0.24);
    });
  }

  function playD100Burst() {
    if (!state.sound) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach(function (f, idx) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      const st = t + idx * 0.045;
      o.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.12, st + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.48);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(st);
      o.stop(st + 0.52);
    });
  }

  function playWipeAlarm() {
    if (!state.sound) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.42);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.46);
  }

  function playCardEquip(rarity) {
    if (!state.sound) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = rarity === 'LENDÁRIA' ? 660 : rarity === 'CAOS' ? 587 : rarity === 'ÉPICA' ? 523 : rarity === 'RARA' ? 440 : 392;
    [base, base * 1.25, base * 1.5].forEach(function (f, i) {
      const t = now + i * 0.045;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.07, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.17);
    });
  }


  function playBossAlarm(kind) {
    if (!state.sound) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = kind === 'compiler' ? [146.8, 110, 146.8, 92.5] : kind === 'vigia' ? [220, 185, 146.8] : [293.6, 220];
    freqs.forEach(function (f, i) {
      const t = now + i * 0.11;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.085, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.15);
    });
  }

  function playBossHit() {
    if (!state.sound) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.22);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.12, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.26);
  }

  function playBossWin() {
    if (!state.sound) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 523.25, 659.25, 783.99].forEach(function (f, i) {
      const t = now + i * 0.07;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.27);
    });
  }

  function playCompilerUltimate() {
    if (!state.sound) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Phase 1: Rising plasma charge (0.0s - 0.95s)
    const charge = ctx.createOscillator();
    const cg = ctx.createGain();
    charge.type = 'sawtooth';
    charge.frequency.setValueAtTime(75, now);
    charge.frequency.exponentialRampToValueAtTime(520, now + 0.92);
    cg.gain.setValueAtTime(0.0001, now);
    cg.gain.linearRampToValueAtTime(0.11, now + 0.85);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.98);
    charge.connect(cg); cg.connect(ctx.destination);
    charge.start(now); charge.stop(now + 1.0);
    // Phase 2: Massive S'pht orbital beam blast (0.95s - 2.65s)
    const blast = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const bg = ctx.createGain();
    blast.type = 'sawtooth';
    sub.type = 'square';
    blast.frequency.setValueAtTime(160, now + 0.95);
    blast.frequency.exponentialRampToValueAtTime(38, now + 2.55);
    sub.frequency.setValueAtTime(64, now + 0.95);
    sub.frequency.exponentialRampToValueAtTime(28, now + 2.55);
    bg.gain.setValueAtTime(0.0001, now + 0.94);
    bg.gain.linearRampToValueAtTime(0.16, now + 1.02);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 2.65);
    blast.connect(bg); sub.connect(bg); bg.connect(ctx.destination);
    blast.start(now + 0.95); sub.start(now + 0.95);
    blast.stop(now + 2.68); sub.stop(now + 2.68);
  }

  if (window.D20Roguelike) {
    window.D20Roguelike.init({
      triggerRoll: function () {
        if (diceEngine && canRollNow()) diceEngine.rollButton();
      },
      triggerGlitch: triggerGlitch,
      playStatic: playMarathonStaticTick,
      showToast: showToast,
      apiRequest: apiRequest,
      getNick: function () { return cloudState.user ? cloudState.user.nick : null; },
      isPreview: function () { return !isLiveHosted() || cloudState.mode === 'preview'; },
      playExtraDice: playExtraDiceCascade,
      playCombo: playComboSurge,
      playLifeUp: playLifeUp,
      playShield: playShieldBlock,
      playWipe: playWipeAlarm,
      playCardEquip: playCardEquip,
      playBossAlarm: playBossAlarm,
      playBossHit: playBossHit,
      playBossWin: playBossWin,
      playCompilerUlt: playCompilerUltimate,
      setDynamicBgm: setDynamicBgm,
      playDurandalSfx: playDurandalSfx,
      refreshWorldFirstBanner: refreshWorldFirstBanner,
      isRogueMode: function () { return rollMode === 'roguelike'; },
      setPendingExtraCount: function (n) { if (diceEngine && diceEngine.setPendingExtraCount) diceEngine.setPendingExtraCount(rollMode === 'roguelike' ? n : 0); },
      spawnExtraDice3D: function (items) { if (diceEngine && diceEngine.spawnExtraDice) diceEngine.spawnExtraDice(items); },
      playEnemySlam: playEnemySlam,
      playDieShatter: playDieShatter,
      playD100Burst: playD100Burst,
      transformToD100: function () {
        if (diceEngine && diceEngine.transformToD100) {
          return diceEngine.transformToD100(function () { try { playD100Burst(); } catch (e) {} });
        }
        return false;
      },
      revertFromD100: function () {
        if (diceEngine && diceEngine.revertFromD100) diceEngine.revertFromD100();
      },
      setShopSkin: function (skinKey) {
        state.diceSkin = skinKey || 'default';
        saveState();
        if (diceEngine && diceEngine.setSkin) diceEngine.setSkin(getEffectiveSkin());
        renderSkins();
      },
      getActiveSkin: function () {
        return getEffectiveSkin();
      },
      playDurandalWipe3D: function (intercepted, autoRestoreMs) {
        if (diceEngine && diceEngine.playDurandalWipe3D) diceEngine.playDurandalWipe3D(intercepted, autoRestoreMs);
      },
      spawnDualEnemyDice3D: function (kind, v1, v2, duelOpts) {
        if (diceEngine && diceEngine.spawnDualEnemyDice) {
          const opts = Object.assign({}, duelOpts || {}, {
            onImpact: function () { try { playEnemySlam(); } catch (e) {} if (duelOpts && duelOpts.onImpact) { try { duelOpts.onImpact(); } catch (e) {} } },
            onShatter: function (won) { try { playDieShatter(); } catch (e) {} if (duelOpts && duelOpts.onShatter) { try { duelOpts.onShatter(won); } catch (e) {} } }
          });
          diceEngine.spawnDualEnemyDice(kind, v1, v2, opts);
        }
      },
      spawnEnemyDie3D: function (kind, val, duelOpts) {
        if (diceEngine && diceEngine.spawnEnemyDie) {
          const opts = Object.assign({}, duelOpts || {}, {
            onImpact: function () { try { playEnemySlam(); } catch (e) {} if (duelOpts && duelOpts.onImpact) { try { duelOpts.onImpact(); } catch (e) {} } },
            onShatter: function (won) { try { playDieShatter(); } catch (e) {} if (duelOpts && duelOpts.onShatter) { try { duelOpts.onShatter(won); } catch (e) {} } }
          });
          diceEngine.spawnEnemyDie(kind, val, opts);
        }
      },
      clearExtraDice3D: function () { if (diceEngine && diceEngine.clearExtraDice) diceEngine.clearExtraDice(); },
      areAllDiceSettled: function () { return diceEngine && diceEngine.areAllDiceSettled ? diceEngine.areAllDiceSettled() : true; }
    });
  }


  // Banner inicial do Durandal (Setor 30) -> leva direto ao Modo Roguelike
  const durandalBannerGoBtn = document.getElementById('durandalBannerGoBtn');
  if (durandalBannerGoBtn) {
    durandalBannerGoBtn.addEventListener('click', () => {
      const rogueTabBtn = document.querySelector('.mode-btn[data-mode="roguelike"]');
      if (rogueTabBtn) rogueTabBtn.click();
    });
  }
  const shopGoProfileBtn = document.getElementById('shopGoProfileBtn');
  if (shopGoProfileBtn) {
    shopGoProfileBtn.addEventListener('click', () => {
      const profTabBtn = document.querySelector('.mode-btn[data-mode="profile"]');
      if (profTabBtn) profTabBtn.click();
    });
  }
  const styleGoProfileSkinsBtn = document.getElementById('styleGoProfileSkinsBtn');
  if (styleGoProfileSkinsBtn) {
    styleGoProfileSkinsBtn.addEventListener('click', () => {
      switchTab('roll');
      const profTabBtn = document.querySelector('.mode-btn[data-mode="profile"]');
      if (profTabBtn) profTabBtn.click();
    });
  }
  const profileLoginBtn = document.getElementById('profileLoginBtn');
  if (profileLoginBtn) {
    profileLoginBtn.addEventListener('click', () => {
      const authBtn = document.getElementById('accountBtn') || document.getElementById('headerAuthBtn');
      if (authBtn) authBtn.click();
    });
  }


  async function refreshWorldFirstBanner() {
    const pill = document.getElementById('durandalWorldFirstPill');
    if (!pill) return;
    try {
      const res = await fetch('/api/world-first', { credentials: 'same-origin' });
      if (!res.ok) return;
      const data = await res.json();
      window.__D20WorldFirstData = data;
      if (window.D20Roguelike && window.D20Roguelike.renderProfile && rollMode === 'profile') {
        window.D20Roguelike.renderProfile(false);
      }
      if (data && data.claimed && data.winner && data.winner.nick) {
        const safeNick = String(data.winner.nick).replace(/[<>&"]/g, '');
        pill.classList.add('claimed');
        pill.innerHTML = '👑 <b>@' + safeNick + '</b> <b>//:DEICIDA</b> derrotou Durandal e libertou a Entidade do VOID';
      } else {
        pill.classList.remove('claimed');
        pill.innerHTML = '👑 O primeiro jogador a derrotar Durandal conquista o título exclusivo e único <b>//:DEICIDA</b>';
      }
      const voidPill = document.getElementById('voidWorldFirstPill');
      if (voidPill) {
        const vwf = data && data.voidWorldFirst;
        if (vwf && vwf.claimed && vwf.winner && vwf.winner.nick) {
          const safeVNick = String(vwf.winner.nick).replace(/[<>&"]/g, '');
          voidPill.classList.add('claimed');
          voidPill.innerHTML = '🌑 TÍTULO ÚNICO <b>PRIMOGÊNITO DO VOID</b> CONQUISTADO POR <b>@' + safeVNick + '</b>';
        } else {
          voidPill.classList.remove('claimed');
          voidPill.innerHTML = '🌑 O primeiro Runner a derrotar a Entidade do VOID conquista o título exclusivo e único <b>PRIMOGÊNITO DO VOID</b>';
        }
      }
    } catch (e) {}
  }
  refreshWorldFirstBanner();

})();
