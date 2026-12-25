(function () {
  const STORAGE_KEY = 'd20_do_dia_3d_v2';
  const DB = window.D20_MESSAGES || {};

  const defaultState = {
    theme: 'grafite',
    testMode: false,      // Trava diária real (1 rolagem/dia) por padrão
    sound: true,
    vibrate: true,
    history: [],          // [{ date, ts, value, phraseIdx, bounces, isNew }]
    discovered: {},       // { '13': count }
    lastPhraseByNum: {},  // { '13': 7 } -> anti-repeat RNG
    streak: 0,
    bestStreak: 0,
    lastRollDate: null
  };

  let state = loadState();
  let historyFilter = 'all';
  let selectedFace = null;
  let audioCtx = null;
  let countdownInterval = null;
  let diceEngine = null;
  let oneShotTestUnlocked = false; // Liberado ao clicar no botão de teste temporário

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, defaultState);
      const parsed = JSON.parse(raw);
      return Object.assign({}, defaultState, parsed, {
        discovered: parsed.discovered || {},
        lastPhraseByNum: parsed.lastPhraseByNum || {},
        history: Array.isArray(parsed.history) ? parsed.history : []
      });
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
    const months = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    return dateObj.getDate() + ' de ' + months[dateObj.getMonth()];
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
    const lastIdx = state.lastPhraseByNum[String(num)];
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

    state.lastPhraseByNum[String(num)] = idx;
    return idx;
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
    return !getTodayRoll() || state.testMode || oneShotTestUnlocked;
  }

  function handleRollComplete(value, bounces) {
    const today = getTodayKey();
    const wasNew = !state.discovered[String(value)];
    state.discovered[String(value)] = (state.discovered[String(value)] || 0) + 1;
    oneShotTestUnlocked = false;

    if (state.lastRollDate !== today) {
      if (state.lastRollDate === getYesterdayKey()) {
        state.streak += 1;
      } else {
        state.streak = 1;
      }
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      state.lastRollDate = today;
    }

    const phraseIdx = pickRandomPhraseIndex(value);
    state.history.unshift({
      date: today,
      ts: Date.now(),
      value: value,
      phraseIdx: phraseIdx,
      bounces: bounces || 0,
      isNew: wasNew
    });

    if (state.history.length > 250) {
      state.history = state.history.slice(0, 250);
    }

    saveState();
    playTone(value === 20 ? 520 : value === 1 ? 155 : 330, 0.1, 0.07);
    vibrate(value === 20 ? [20, 40, 25] : 18);
    renderAll();
  }

  function renderThemeAndSettings() {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.querySelectorAll('[data-theme-opt]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-theme-opt') === state.theme);
    });
    document.getElementById('toggleTestMode').checked = !!state.testMode;
    document.getElementById('toggleSound').checked = !!state.sound;
    document.getElementById('toggleVibrate').checked = !!state.vibrate;
    if (diceEngine) diceEngine.setTheme(state.theme);
  }

  function renderRollView() {
    document.getElementById('todayDateLabel').textContent = formatLongDate(new Date());
    document.getElementById('headerStreak').textContent = state.streak + (state.streak === 1 ? ' dia' : ' dias');

    const todayRoll = getTodayRoll();
    const preRollBox = document.getElementById('preRollBox');
    const resultCard = document.getElementById('resultCard');
    const arenaWrap = document.getElementById('arenaWrap');
    const arenaStatus = document.getElementById('arenaStatus');
    const arenaBounces = document.getElementById('arenaBounces');
    const testRerollBtn = document.getElementById('testRerollBtn');

    if (todayRoll) {
      const info = getPhraseData(todayRoll.value, todayRoll.phraseIdx);
      preRollBox.style.display = 'none';
      resultCard.style.display = 'block';

      document.getElementById('resNum').textContent = String(todayRoll.value);
      document.getElementById('resTier').textContent = info.tier;
      document.getElementById('resTitle').textContent = info.title;
      document.getElementById('resMsg').textContent = info.msg;
      document.getElementById('resPhraseIdx').textContent = 'frase ' + info.index + '/' + info.total;
      document.getElementById('resNewBadge').style.display = todayRoll.isNew ? 'inline' : 'none';

      if (todayRoll.bounces > 0) {
        arenaBounces.textContent = todayRoll.bounces + (todayRoll.bounces === 1 ? ' quique' : ' quiques');
        arenaBounces.classList.add('visible');
      } else {
        arenaBounces.classList.remove('visible');
      }

      // Sempre deixa o botão temporário de teste acessível após a rolagem do dia
      testRerollBtn.style.display = 'inline-block';

      if (state.testMode || oneShotTestUnlocked) {
        arenaWrap.classList.remove('locked');
        arenaStatus.textContent = oneShotTestUnlocked
          ? 'Teste liberado — arraste e jogue o dado'
          : 'Modo teste — arraste e jogue novamente';
        testRerollBtn.textContent = 'Rolar agora (botão teste)';
      } else {
        arenaWrap.classList.add('locked');
        arenaStatus.textContent = 'Rolagem de hoje concluída (1 por dia)';
        testRerollBtn.textContent = 'Liberar rolagem de teste';
      }
    } else {
      preRollBox.style.display = 'block';
      resultCard.style.display = 'none';
      arenaWrap.classList.remove('locked');
      arenaStatus.textContent = 'Arraste, sacuda e solte o dado';
      arenaBounces.classList.remove('visible');
      testRerollBtn.style.display = 'none';
    }

    const discCount = Object.keys(state.discovered).length;
    document.getElementById('discoveredCount').textContent = String(discCount);
    const faceBar = document.getElementById('faceBar');
    faceBar.innerHTML = '';
    for (let i = 1; i <= 20; i++) {
      const pip = document.createElement('span');
      pip.className = 'face-pip';
      if (state.discovered[String(i)]) pip.classList.add('discovered');
      if (todayRoll && todayRoll.value === i) pip.classList.add('today');
      faceBar.appendChild(pip);
    }

    const diasTxt = state.streak === 1 ? '1 dia seguido' : state.streak + ' dias seguidos';
    document.getElementById('ritualStats').textContent = diasTxt + ' • recorde ' + state.bestStreak;
    updateCountdown();
  }

  function updateCountdown() {
    const el = document.getElementById('countdownText');
    if (!getTodayRoll()) {
      el.textContent = 'Disponível agora';
      return;
    }
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
    const diff = Math.max(0, Math.floor((tomorrow.getTime() - now.getTime()) / 1000));
    const hh = String(Math.floor(diff / 3600)).padStart(2, '0');
    const mm = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
    const ss = String(diff % 60).padStart(2, '0');
    el.textContent = 'Próxima rolagem em ' + hh + ':' + mm + ':' + ss;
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
      filtered.length + (filtered.length === 1 ? ' registro' : ' registros');

    if (filtered.length === 0) {
      listEl.innerHTML = '<div class="empty-state">Nenhuma rolagem nessa faixa ainda.<br>Volte em <strong>Rolar</strong> e jogue o D20.</div>';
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

  function renderFacesView() {
    const grid = document.getElementById('facesGrid');
    const count = Object.keys(state.discovered).length;
    document.getElementById('facesProgressSub').textContent = count + ' / 20';

    grid.innerHTML = '';
    for (let i = 1; i <= 20; i++) {
      const times = state.discovered[String(i)] || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'face-tile' + (times > 0 ? ' discovered' : '') + (selectedFace === i ? ' selected' : '');
      btn.innerHTML =
        '<span class="face-tile-num">' + i + '</span>' +
        '<span class="face-tile-count">' + (times > 0 ? times + 'x' : '—') + '</span>';
      btn.addEventListener('click', function () {
        selectedFace = i;
        renderFacesView();
      });
      grid.appendChild(btn);
    }

    const detailTitle = document.getElementById('faceDetailTitle');
    const detailMsg = document.getElementById('faceDetailMsg');
    const previewBtn = document.getElementById('facePreviewRngBtn');

    if (selectedFace === null) {
      detailTitle.textContent = 'Selecione uma face';
      detailMsg.textContent = 'Cada número tem 20 frases próprias sorteadas por RNG. Toque em uma face descoberta para explorar.';
      previewBtn.style.display = 'none';
    } else if (!state.discovered[String(selectedFace)]) {
      detailTitle.textContent = 'Face ' + selectedFace + ' — Não descoberta';
      detailMsg.textContent = 'Jogue o D20 para desbloquear as 20 frases desta face.';
      previewBtn.style.display = 'none';
    } else {
      const lastIdx = state.lastPhraseByNum[String(selectedFace)] || 0;
      const info = getPhraseData(selectedFace, lastIdx);
      const times = state.discovered[String(selectedFace)];
      detailTitle.textContent = selectedFace + ' · ' + info.title + ' (' + times + 'x · frase ' + info.index + '/20)';
      detailMsg.textContent = info.msg;
      previewBtn.style.display = 'inline-flex';
    }
  }

  function renderAll() {
    renderThemeAndSettings();
    renderRollView();
    renderHistoryView();
    renderFacesView();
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
        showToast('Texto copiado');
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
      showToast('Texto copiado');
    } catch (e) {
      showToast('Não foi possível copiar');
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

    const bg = styles.getPropertyValue('--bg').trim() || '#0c0e11';
    const surface = styles.getPropertyValue('--surface').trim() || '#14171c';
    const border = styles.getPropertyValue('--border').trim() || '#232831';
    const text = styles.getPropertyValue('--text').trim() || '#eceef2';
    const secondary = styles.getPropertyValue('--text-secondary').trim() || '#8a929e';
    const accent = styles.getPropertyValue('--accent').trim() || '#c7b897';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 720, 960);
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, 624, 864);

    ctx.fillStyle = secondary;
    ctx.font = '600 20px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('D20 DO DIA', 360, 122);
    ctx.font = '400 18px JetBrains Mono, monospace';
    ctx.fillText(formatLongDate(new Date()).toUpperCase(), 360, 158);

    ctx.save();
    ctx.translate(360, 385);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      const x = Math.cos(a) * 142;
      const y = Math.sin(a) * 142;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = surface;
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -96);
    ctx.lineTo(92, 60);
    ctx.lineTo(-92, 60);
    ctx.closePath();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = text;
    ctx.font = '500 74px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(todayRoll.value), 0, 14);
    ctx.restore();

    ctx.fillStyle = accent;
    ctx.font = '600 18px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(info.tier.toUpperCase(), 360, 600);

    ctx.fillStyle = text;
    ctx.font = '600 36px Inter, sans-serif';
    ctx.fillText(info.title, 360, 654);

    ctx.fillStyle = secondary;
    ctx.font = '400 25px Inter, sans-serif';
    const words = info.msg.split(' ');
    let line = '';
    let y = 710;
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      if (ctx.measureText(testLine).width > 520 && n > 0) {
        ctx.fillText(line.trim(), 360, y);
        line = words[n] + ' ';
        y += 36;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line.trim(), 360, y);

    ctx.fillStyle = secondary;
    ctx.font = '400 17px JetBrains Mono, monospace';
    const disc = Object.keys(state.discovered).length;
    ctx.fillText(disc + '/20 faces  •  ' + state.streak + ' dias seguidos', 360, 868);

    return canvas.toDataURL('image/png');
  }

  diceEngine = window.createD20Engine({
    arenaEl: document.getElementById('arenaWrap'),
    canvasEl: document.getElementById('dice3dCanvas'),
    theme: state.theme,
    canInteract: function () {
      if (!canRollNow()) {
        showToast('Limite diário atingido. Use "Liberar rolagem de teste" abaixo.');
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
        bEl.textContent = count + (count === 1 ? ' quique' : ' quiques');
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

  document.getElementById('rollCtaBtn').addEventListener('click', function () {
    if (diceEngine && !diceEngine.isBusy()) diceEngine.triggerRoll();
  });

  // Botão temporário de teste: 1º clique libera a arena para arrastar/jogar; 2º clique rola direto
  document.getElementById('testRerollBtn').addEventListener('click', function () {
    if (!diceEngine || diceEngine.isBusy()) return;
    if (!state.testMode && !oneShotTestUnlocked) {
      oneShotTestUnlocked = true;
      renderRollView();
      showToast('Teste liberado — arraste e jogue o D20');
    } else {
      diceEngine.triggerRoll();
    }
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
      showToast('Tema atualizado');
    });
  });

  document.getElementById('facePreviewRngBtn').addEventListener('click', function () {
    if (selectedFace === null) return;
    pickRandomPhraseIndex(selectedFace);
    saveState();
    renderFacesView();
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

  document.getElementById('toggleTestMode').addEventListener('change', function (e) {
    state.testMode = e.target.checked;
    if (!state.testMode) oneShotTestUnlocked = false;
    saveState();
    renderRollView();
    showToast(state.testMode ? 'Modo teste contínuo ativado' : 'Trava de 1 rolagem/dia ativada');
  });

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
      resetBtn.textContent = 'Confirmar limpeza?';
      setTimeout(function () { confirmReset = false; resetBtn.textContent = 'Limpar histórico'; }, 3000);
      return;
    }
    confirmReset = false;
    resetBtn.textContent = 'Limpar histórico';
    state.history = [];
    state.discovered = {};
    state.lastPhraseByNum = {};
    state.streak = 0;
    state.bestStreak = 0;
    state.lastRollDate = null;
    selectedFace = null;
    oneShotTestUnlocked = false;
    saveState();
    if (diceEngine) diceEngine.showFace(20, true);
    renderAll();
    configModal.classList.remove('open');
    showToast('Histórico limpo');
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
    showToast('Imagem baixada');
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
