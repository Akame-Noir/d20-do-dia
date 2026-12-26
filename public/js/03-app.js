(function () {
  const STORAGE_KEY = 'd20_do_dia_3d_v2';
  const DB = window.D20_MESSAGES || {};
  const VALID_THEMES = { volt: true, cobalt: true, signal: true, mono: true };

  const defaultState = {
    theme: 'volt',
    sound: true,
    vibrate: true,
    history: [],          // Daily rolls only: [{ date, ts, value, phraseIdx, bounces, isNew }]
    discovered: {},       // { '13': count }
    unlockedPhrases: {},  // { '13': [0, 4, 12] } -> Codex acumulado por RNG!
    lastPhraseByNum: {},
    streak: 0,
    bestStreak: 0,
    lastRollDate: null
  };

  let state = loadState();
  let rollMode = 'daily'; // 'daily' | 'free'
  let freeLastRoll = null; // { value, bounces }
  let freeRecent = [];     // last 8 free roll numbers
  let historyFilter = 'all';
  let selectedFace = null;
  let audioCtx = null;
  let countdownInterval = null;
  let diceEngine = null;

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
      // Migrate old theme names to Marathon default 'volt'
      if (!VALID_THEMES[merged.theme]) merged.theme = 'volt';

      // Backfill Codex unlockedPhrases from existing history so user keeps all progress
      merged.history.forEach(function (item) {
        const key = String(item.value);
        if (!Array.isArray(merged.unlockedPhrases[key])) {
          merged.unlockedPhrases[key] = [];
        }
        const idx = typeof item.phraseIdx === 'number' ? item.phraseIdx : 0;
        if (merged.unlockedPhrases[key].indexOf(idx) === -1) {
          merged.unlockedPhrases[key].push(idx);
        }
      });
      return merged;
    } catch (e) {
      return Object.assign({}, defaultState);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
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

  function getTodayRoll() {
    const today = getTodayKey();
    return state.history.find(function (item) { return item.date === today; }) || null;
  }

  function pickRandomPhraseIndex(num) {
    const entry = DB[num] || DB[10];
    const total = entry.phrases.length;
    const key = String(num);
    const unlocked = Array.isArray(state.unlockedPhrases[key]) ? state.unlockedPhrases[key] : [];
    const lastIdx = state.lastPhraseByNum[key];

    // Prefer locked phrases slightly less? Pure RNG with anti-repeat on lastIdx
    let idx;
    let tries = 0;
    do {
      if (window.crypto && window.crypto.getRandomValues) {
        const arr = new Uint32Array(1);
        window.crypto.getRandomValues(arr);
        idx = arr[0] % total;
      } else {
        idx = Math.floor(Math.random() * total);
      }
      tries++;
    } while (idx === lastIdx && total > 1 && tries < 6);

    state.lastPhraseByNum[key] = idx;
    if (!Array.isArray(state.unlockedPhrases[key])) {
      state.unlockedPhrases[key] = [];
    }
    const isNewPhrase = state.unlockedPhrases[key].indexOf(idx) === -1;
    if (isNewPhrase) {
      state.unlockedPhrases[key].push(idx);
    }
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

  function playTone(freq, dur, vol) {
    if (!state.sound) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(vol || 0.05, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (e) {}
  }

  function vibrate(pattern) {
    if (!state.vibrate) return;
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (e) {}
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function canRollNow() {
    if (rollMode === 'free') return true;
    return !getTodayRoll();
  }

  function handleRollComplete(value, bounces) {
    playTone(value === 20 ? 540 : value === 1 ? 150 : 340, 0.1, 0.07);
    vibrate(value === 20 ? [20, 40, 25] : 18);

    if (rollMode === 'free') {
      freeLastRoll = { value: value, bounces: bounces || 0 };
      freeRecent.unshift(value);
      if (freeRecent.length > 10) freeRecent = freeRecent.slice(0, 10);
      renderRollView();
      return;
    }

    // Daily Mode: 1 roll per day, RNG phrase accumulated in Codex
    const today = getTodayKey();
    const wasNewFace = !state.discovered[String(value)];
    state.discovered[String(value)] = (state.discovered[String(value)] || 0) + 1;

    if (state.lastRollDate !== today) {
      if (state.lastRollDate === getYesterdayKey()) {
        state.streak += 1;
      } else {
        state.streak = 1;
      }
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      state.lastRollDate = today;
    }

    const picked = pickRandomPhraseIndex(value);
    state.history.unshift({
      date: today,
      ts: Date.now(),
      value: value,
      phraseIdx: picked.idx,
      bounces: bounces || 0,
      isNew: wasNewFace,
      isNewPhrase: picked.isNewPhrase
    });

    if (state.history.length > 365) {
      state.history = state.history.slice(0, 365);
    }

    saveState();
    renderAll();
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

    // Sync mode buttons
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

      const recentWrap = document.getElementById('freeRecentRow');
      recentWrap.innerHTML = freeRecent.map(function (n) {
        return '<span class="free-chip">' + n + '</span>';
      }).join('');
      return;
    }

    // DAILY MODE
    rollTitle.textContent = 'Rolagem diária';
    freePanel.style.display = 'none';
    dailyProgressBlock.style.display = 'block';

    const todayRoll = getTodayRoll();
    if (todayRoll) {
      const info = getPhraseData(todayRoll.value, todayRoll.phraseIdx);
      preRollBox.style.display = 'none';
      resultCard.style.display = 'block';
      arenaWrap.classList.add('locked');
      arenaStatus.textContent = 'REGISTRO DIÁRIO CONCLUÍDO // 1 POR DIA';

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
    if (!getTodayRoll()) {
      el.textContent = 'DISPONÍVEL AGORA';
      return;
    }
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
    const diff = Math.max(0, Math.floor((tomorrow.getTime() - now.getTime()) / 1000));
    const hh = String(Math.floor(diff / 3600)).padStart(2, '0');
    const mm = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
    const ss = String(diff % 60).padStart(2, '0');
    el.textContent = 'PRÓXIMA EM ' + hh + ':' + mm + ':' + ss;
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
    const totalUnlocked = getTotalUnlockedPhrases();
    document.getElementById('facesProgressSub').textContent = totalUnlocked + ' / 400 DESBLOQUEADAS';

    grid.innerHTML = '';
    for (let i = 1; i <= 20; i++) {
      const key = String(i);
      const unlockedArr = Array.isArray(state.unlockedPhrases[key]) ? state.unlockedPhrases[key] : [];
      const unlockedCount = unlockedArr.length;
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
      listEl.innerHTML = '<div class="empty-state">TOQUE EM QUALQUER NÚMERO ACIMA PARA INSPECCIONAR AS FRASES ADQUIRIDAS NO CODEX.</div>';
      return;
    }

    const entry = DB[selectedFace];
    const key = String(selectedFace);
    const unlockedSet = new Set(Array.isArray(state.unlockedPhrases[key]) ? state.unlockedPhrases[key] : []);
    titleEl.textContent = String(selectedFace).padStart(2, '0') + ' // ' + entry.title;
    countEl.textContent = unlockedSet.size + ' / ' + entry.phrases.length + ' ADQUIRIDAS';

    const lockIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';

    // Sort: unlocked phrases first so user immediately sees acquired logs, followed by locked blurred entries
    const indices = entry.phrases.map(function (_, idx) { return idx; });
    indices.sort(function (a, b) {
      const aU = unlockedSet.has(a) ? 0 : 1;
      const bU = unlockedSet.has(b) ? 0 : 1;
      if (aU !== bU) return aU - bU;
      return a - b;
    });

    listEl.innerHTML = indices.map(function (idx) {
      const isUnlocked = unlockedSet.has(idx);
      const code = 'LOG #' + String(idx + 1).padStart(2, '0');
      if (isUnlocked) {
        return (
          '<div class="codex-entry unlocked">' +
            '<div class="codex-entry-top">' +
              '<span class="codex-code">' + code + ' // DECODIFICADO</span>' +
            '</div>' +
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
        showToast('TEXTO COPIADO');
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
    try {
      document.execCommand('copy');
      showToast('TEXTO COPIADO');
    } catch (e) {
      showToast('NÃO FOI POSSÍVEL COPIAR');
    }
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

    // Marathon accent bar on left edge
    ctx.fillStyle = accent;
    ctx.fillRect(42, 48, 12, 864);

    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.strokeRect(54, 48, 624, 864);

    ctx.fillStyle = text;
    ctx.font = '800 34px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('D20 DO DIA // ARCHIVE LOG', 92, 114);

    ctx.fillStyle = secondary;
    ctx.font = '500 18px "JetBrains Mono", monospace';
    ctx.fillText(formatLongDate(new Date()), 92, 146);

    // Geometric D20 emblem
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

    // Tier pill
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

  diceEngine = window.createD20Engine({
    arenaEl: document.getElementById('arenaWrap'),
    canvasEl: document.getElementById('dice3dCanvas'),
    theme: state.theme,
    canInteract: function () {
      if (!canRollNow()) {
        showToast('ROLAGEM DIÁRIA CONCLUÍDA — USE O MODO LIVRE P/ ROLAR');
        return false;
      }
      return true;
    },
    onChargeChange: function (val) {
      const pct = Math.round(val * 100);
      document.getElementById('forceFill').style.width = pct + '%';
      document.getElementById('forceVal').textContent = pct + '%';
    },
    onStatus: function (txt) {
      document.getElementById('arenaStatus').textContent = txt;
    },
    onRollStart: function () {
      document.getElementById('arenaBounces').classList.remove('visible');
      playTone(230, 0.04, 0.04);
    },
    onBounce: function (count, isShakeTick) {
      if (isShakeTick) {
        playTone(170 + Math.random() * 50, 0.02, 0.025);
      } else {
        playTone(260 + Math.min(count, 6) * 18, 0.045, 0.055);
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
  if (initialToday && diceEngine) {
    diceEngine.showFace(initialToday.value, true);
  }

  // Mode switcher events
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
      showToast('TEMA ATUALIZADO');
    });
  });

  document.getElementById('copyResultBtn').addEventListener('click', function () {
    const todayRoll = getTodayRoll();
    if (!todayRoll) return;
    const info = getPhraseData(todayRoll.value, todayRoll.phraseIdx);
    copyText('D20 do Dia — Tirei ' + todayRoll.value + ' (' + info.title + '): ' + info.msg);
  });

  const configModal = document.getElementById('configModal');
  document.getElementById('openConfigBtn').addEventListener('click', function () { configModal.classList.add('open'); });
  document.getElementById('closeConfigBtn').addEventListener('click', function () { configModal.classList.remove('open'); });
  configModal.addEventListener('click', function (e) { if (e.target === configModal) configModal.classList.remove('open'); });

  document.getElementById('toggleSound').addEventListener('change', function (e) {
    state.sound = e.target.checked;
    saveState();
  });

  document.getElementById('toggleVibrate').addEventListener('change', function (e) {
    state.vibrate = e.target.checked;
    saveState();
  });

  let confirmReset = false;
  const resetBtn = document.getElementById('resetDataBtn');
  resetBtn.addEventListener('click', function () {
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
    configModal.classList.remove('open');
    showToast('DADOS RESETADOS');
  });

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
  clearInterval(countdownInterval);
  countdownInterval = setInterval(updateCountdown, 1000);
})();
