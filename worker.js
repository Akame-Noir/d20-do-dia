const SESSION_COOKIE = 'd20_session';
const SESSION_TTL_SEC = 60 * 60 * 24 * 30; // 30 days
const PBKDF2_ITERS = 100000;
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 min

let schemaReady = false;

function jsonRes(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: Object.assign(
      { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      extraHeaders
    )
  });
}

function toHex(buf) {
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return bytes;
}

function timingSafeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hashSecret(secret, saltHex) {
  const enc = new TextEncoder();
  const salt = saltHex ? fromHex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'PBKDF2' }, false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERS, hash: 'SHA-256' },
    key,
    256
  );
  return { salt: toHex(salt), hash: toHex(bits) };
}

function generateRecoveryCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let s = '';
  for (let i = 0; i < 8; i++) s += alphabet[bytes[i] % alphabet.length];
  return 'UESC-' + s.slice(0, 4) + '-' + s.slice(4, 8);
}

async function signSession(payloadObj, secret) {
  const enc = new TextEncoder();
  const payloadStr = btoa(unescape(encodeURIComponent(JSON.stringify(payloadObj))));
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payloadStr));
  return payloadStr + '.' + toHex(sig);
}

async function verifySession(token, secret) {
  if (!token || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadStr, sigHex] = parts;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const expectedSig = toHex(await crypto.subtle.sign('HMAC', key, enc.encode(payloadStr)));
  if (!timingSafeEqualHex(sigHex, expectedSig)) return null;
  try {
    const payload = JSON.parse(decodeURIComponent(escape(atob(payloadStr))));
    if (!payload || !payload.uid || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch (e) {
    return null;
  }
}

function getCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  const pairs = header.split(';');
  for (const p of pairs) {
    const idx = p.indexOf('=');
    if (idx === -1) continue;
    const k = p.slice(0, idx).trim();
    if (k === name) return p.slice(idx + 1).trim();
  }
  return null;
}

function makeSessionCookie(token, maxAgeSec) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSec}`;
}

async function ensureSchema(db) {
  if (schemaReady) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nick TEXT NOT NULL,
      nick_key TEXT NOT NULL UNIQUE,
      pass_hash TEXT NOT NULL,
      pass_salt TEXT NOT NULL,
      recovery_hash TEXT NOT NULL,
      recovery_salt TEXT NOT NULL,
      data_json TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS auth_attempts (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      window_start INTEGER NOT NULL
    )`)
  ]);
  schemaReady = true;
}

async function checkRateLimit(db, key) {
  const now = Date.now();
  const row = await db.prepare('SELECT count, window_start FROM auth_attempts WHERE key = ?').bind(key).first();
  if (!row) return { blocked: false };
  if (now - row.window_start > RATE_LIMIT_WINDOW_MS) {
    await db.prepare('DELETE FROM auth_attempts WHERE key = ?').bind(key).run();
    return { blocked: false };
  }
  if (row.count >= RATE_LIMIT_MAX) {
    const minsLeft = Math.max(1, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - row.window_start)) / 60000));
    return { blocked: true, minsLeft };
  }
  return { blocked: false };
}

async function recordFailure(db, key) {
  const now = Date.now();
  const row = await db.prepare('SELECT count, window_start FROM auth_attempts WHERE key = ?').bind(key).first();
  if (!row || now - row.window_start > RATE_LIMIT_WINDOW_MS) {
    await db.prepare('INSERT OR REPLACE INTO auth_attempts (key, count, window_start) VALUES (?, 1, ?)').bind(key, now).run();
  } else {
    await db.prepare('UPDATE auth_attempts SET count = count + 1 WHERE key = ?').bind(key).run();
  }
}

async function clearFailures(db, key) {
  await db.prepare('DELETE FROM auth_attempts WHERE key = ?').bind(key).run();
}

function sanitizeData(raw) {
  const d = raw && typeof raw === 'object' ? raw : {};
  const validThemes = { volt: true, cobalt: true, signal: true, mono: true, tauceti: true, glitch: true, mida: true, lab: true };
  const history = Array.isArray(d.history) ? d.history.slice(0, 730).filter((item) => {
    return item && typeof item.date === 'string' && typeof item.value === 'number' && item.value >= 1 && item.value <= 20;
  }) : [];

  const unlockedPhrases = {};
  if (d.unlockedPhrases && typeof d.unlockedPhrases === 'object') {
    for (let i = 1; i <= 20; i++) {
      const k = String(i);
      if (Array.isArray(d.unlockedPhrases[k])) {
        unlockedPhrases[k] = Array.from(new Set(d.unlockedPhrases[k].filter((x) => Number.isInteger(x) && x >= 0 && x < 20)));
      }
    }
  }
  const discovered = {};
  if (d.discovered && typeof d.discovered === 'object') {
    for (let i = 1; i <= 20; i++) {
      const k = String(i);
      const v = Number(d.discovered[k]);
      if (Number.isFinite(v) && v > 0) discovered[k] = Math.floor(v);
    }
  }
  return {
    theme: validThemes[d.theme] ? d.theme : 'volt',
    sound: d.sound !== false,
    vibrate: d.vibrate !== false,
    history,
    discovered,
    unlockedPhrases,
    lastPhraseByNum: (d.lastPhraseByNum && typeof d.lastPhraseByNum === 'object') ? d.lastPhraseByNum : {},
    streak: Math.max(0, Math.floor(Number(d.streak) || 0)),
    bestStreak: Math.max(0, Math.floor(Number(d.bestStreak) || 0)),
    lastRollDate: typeof d.lastRollDate === 'string' ? d.lastRollDate : null
  };
}

function mergeProgress(cloudRaw, localRaw) {
  const c = sanitizeData(cloudRaw);
  const l = sanitizeData(localRaw);

  // Deduplicate history by 12h cycle slot (supports 2 daily rolls: 00:00 AM & 12:00 PM)
  const slotOf = (item) => {
    if (item.slot && typeof item.slot === 'string') return item.slot;
    const h = item.ts ? new Date(item.ts).getUTCHours() : 0;
    return item.date + '#' + (h < 12 ? 'AM' : 'PM');
  };
  const bySlot = new Map();
  c.history.forEach((item) => { const k = slotOf(item); if (!bySlot.has(k)) bySlot.set(k, item); });
  l.history.forEach((item) => { const k = slotOf(item); if (!bySlot.has(k)) bySlot.set(k, item); });
  const mergedHistory = Array.from(bySlot.values()).sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 730);

  const unlockedPhrases = {};
  const discovered = {};
  for (let i = 1; i <= 20; i++) {
    const k = String(i);
    const set = new Set([...(c.unlockedPhrases[k] || []), ...(l.unlockedPhrases[k] || [])]);
    if (set.size > 0) unlockedPhrases[k] = Array.from(set).sort((a, b) => a - b);
    const count = Math.max(c.discovered[k] || 0, l.discovered[k] || 0);
    if (count > 0) discovered[k] = count;
  }

  const lastRollDate = [c.lastRollDate, l.lastRollDate].filter(Boolean).sort().pop() || null;

  return {
    theme: l.theme || c.theme,
    sound: l.sound,
    vibrate: l.vibrate,
    history: mergedHistory,
    discovered,
    unlockedPhrases,
    lastPhraseByNum: Object.assign({}, c.lastPhraseByNum, l.lastPhraseByNum),
    streak: Math.max(c.streak, l.streak),
    bestStreak: Math.max(c.bestStreak, l.bestStreak),
    lastRollDate
  };
}

function validateNick(nick) {
  if (typeof nick !== 'string') return null;
  const trimmed = nick.trim();
  if (!/^[a-zA-Z0-9_.-]{3,20}$/.test(trimmed)) return null;
  return trimmed;
}

async function handleApi(request, env, url) {
  if (!env.DB) {
    return jsonRes({ cloudReady: false, error: 'Banco Cloudflare D1 (binding DB) ainda não configurado.' }, 200);
  }
  const secret = env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    return jsonRes({ cloudReady: false, error: 'Segredo SESSION_SECRET não configurado nas variáveis do Worker.' }, 200);
  }

  await ensureSchema(env.DB);
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const path = url.pathname;

  // GET /api/auth/me
  if (path === '/api/auth/me' && request.method === 'GET') {
    const token = getCookie(request, SESSION_COOKIE);
    const sess = await verifySession(token, secret);
    if (!sess) return jsonRes({ cloudReady: true, user: null });
    const row = await env.DB.prepare('SELECT id, nick, data_json, updated_at FROM users WHERE id = ?').bind(sess.uid).first();
    if (!row) return jsonRes({ cloudReady: true, user: null });
    return jsonRes({
      cloudReady: true,
      user: { nick: row.nick },
      data: sanitizeData(JSON.parse(row.data_json)),
      updatedAt: row.updated_at
    });
  }

  // POST /api/auth/logout
  if (path === '/api/auth/logout' && request.method === 'POST') {
    return jsonRes({ ok: true }, 200, { 'Set-Cookie': makeSessionCookie('', 0) });
  }

  let body = {};
  try { body = await request.json(); } catch (e) { return jsonRes({ error: 'JSON inválido.' }, 400); }

  // POST /api/auth/register
  if (path === '/api/auth/register' && request.method === 'POST') {
    const nick = validateNick(body.nick);
    const password = typeof body.password === 'string' ? body.password : '';
    if (!nick) return jsonRes({ error: 'Nick deve ter 3 a 20 caracteres (letras, números, _ . -).' }, 400);
    if (password.length < 6 || password.length > 128) return jsonRes({ error: 'Senha deve ter pelo menos 6 caracteres.' }, 400);

    const rlKey = 'reg:' + ip;
    const rl = await checkRateLimit(env.DB, rlKey);
    if (rl.blocked) return jsonRes({ error: `Muitas tentativas. Aguarde ${rl.minsLeft} min.` }, 429);

    const nickKey = nick.toLowerCase();
    const exists = await env.DB.prepare('SELECT id FROM users WHERE nick_key = ?').bind(nickKey).first();
    if (exists) {
      await recordFailure(env.DB, rlKey);
      return jsonRes({ error: 'Este nick já está em uso.' }, 409);
    }

    const passObj = await hashSecret(password);
    const recoveryCode = generateRecoveryCode();
    const recObj = await hashSecret(recoveryCode);
    const cleanData = sanitizeData(body.localData);
    const now = Date.now();

    const res = await env.DB.prepare(
      'INSERT INTO users (nick, nick_key, pass_hash, pass_salt, recovery_hash, recovery_salt, data_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(nick, nickKey, passObj.hash, passObj.salt, recObj.hash, recObj.salt, JSON.stringify(cleanData), now, now).run();

    const uid = res.meta && res.meta.last_row_id ? res.meta.last_row_id : null;
    const token = await signSession({ uid, nick, exp: Math.floor(now / 1000) + SESSION_TTL_SEC }, secret);
    await clearFailures(env.DB, rlKey);

    return jsonRes(
      { ok: true, user: { nick }, recoveryCode, data: cleanData, updatedAt: now },
      201,
      { 'Set-Cookie': makeSessionCookie(token, SESSION_TTL_SEC) }
    );
  }

  // POST /api/auth/login
  if (path === '/api/auth/login' && request.method === 'POST') {
    const nick = validateNick(body.nick);
    const password = typeof body.password === 'string' ? body.password : '';
    if (!nick || !password) return jsonRes({ error: 'Informe nick e senha.' }, 400);

    const nickKey = nick.toLowerCase();
    const rlKey = 'login:' + nickKey + ':' + ip;
    const rl = await checkRateLimit(env.DB, rlKey);
    if (rl.blocked) return jsonRes({ error: `Muitas tentativas erradas. Aguarde ${rl.minsLeft} min.` }, 429);

    const row = await env.DB.prepare('SELECT id, nick, pass_hash, pass_salt, data_json FROM users WHERE nick_key = ?').bind(nickKey).first();
    if (!row) {
      await recordFailure(env.DB, rlKey);
      return jsonRes({ error: 'Nick ou senha incorretos.' }, 401);
    }

    const derived = await hashSecret(password, row.pass_salt);
    if (!timingSafeEqualHex(derived.hash, row.pass_hash)) {
      await recordFailure(env.DB, rlKey);
      return jsonRes({ error: 'Nick ou senha incorretos.' }, 401);
    }

    await clearFailures(env.DB, rlKey);
    const merged = mergeProgress(JSON.parse(row.data_json), body.localData);
    const now = Date.now();
    await env.DB.prepare('UPDATE users SET data_json = ?, updated_at = ? WHERE id = ?').bind(JSON.stringify(merged), now, row.id).run();

    const token = await signSession({ uid: row.id, nick: row.nick, exp: Math.floor(now / 1000) + SESSION_TTL_SEC }, secret);
    return jsonRes(
      { ok: true, user: { nick: row.nick }, data: merged, updatedAt: now },
      200,
      { 'Set-Cookie': makeSessionCookie(token, SESSION_TTL_SEC) }
    );
  }

  // POST /api/auth/recover
  if (path === '/api/auth/recover' && request.method === 'POST') {
    const nick = validateNick(body.nick);
    const code = typeof body.recoveryCode === 'string' ? body.recoveryCode.trim().toUpperCase() : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    if (!nick || !code) return jsonRes({ error: 'Informe nick e código UESC.' }, 400);
    if (newPassword.length < 6 || newPassword.length > 128) return jsonRes({ error: 'Nova senha deve ter pelo menos 6 caracteres.' }, 400);

    const nickKey = nick.toLowerCase();
    const rlKey = 'rec:' + nickKey + ':' + ip;
    const rl = await checkRateLimit(env.DB, rlKey);
    if (rl.blocked) return jsonRes({ error: `Muitas tentativas. Aguarde ${rl.minsLeft} min.` }, 429);

    const row = await env.DB.prepare('SELECT id, nick, recovery_hash, recovery_salt, data_json FROM users WHERE nick_key = ?').bind(nickKey).first();
    if (!row) {
      await recordFailure(env.DB, rlKey);
      return jsonRes({ error: 'Nick ou código de recuperação inválido.' }, 401);
    }

    const derived = await hashSecret(code, row.recovery_salt);
    if (!timingSafeEqualHex(derived.hash, row.recovery_hash)) {
      await recordFailure(env.DB, rlKey);
      return jsonRes({ error: 'Nick ou código de recuperação inválido.' }, 401);
    }

    await clearFailures(env.DB, rlKey);
    const newPassObj = await hashSecret(newPassword);
    const newRecoveryCode = generateRecoveryCode();
    const newRecObj = await hashSecret(newRecoveryCode);
    const now = Date.now();

    await env.DB.prepare(
      'UPDATE users SET pass_hash = ?, pass_salt = ?, recovery_hash = ?, recovery_salt = ?, updated_at = ? WHERE id = ?'
    ).bind(newPassObj.hash, newPassObj.salt, newRecObj.hash, newRecObj.salt, now, row.id).run();

    const token = await signSession({ uid: row.id, nick: row.nick, exp: Math.floor(now / 1000) + SESSION_TTL_SEC }, secret);
    return jsonRes(
      { ok: true, user: { nick: row.nick }, recoveryCode: newRecoveryCode, data: sanitizeData(JSON.parse(row.data_json)), updatedAt: now },
      200,
      { 'Set-Cookie': makeSessionCookie(token, SESSION_TTL_SEC) }
    );
  }

  // POST /api/sync
  if (path === '/api/sync' && request.method === 'POST') {
    const token = getCookie(request, SESSION_COOKIE);
    const sess = await verifySession(token, secret);
    if (!sess) return jsonRes({ error: 'Sessão expirada. Entre novamente.' }, 401);

    const row = await env.DB.prepare('SELECT id, data_json FROM users WHERE id = ?').bind(sess.uid).first();
    if (!row) return jsonRes({ error: 'Conta não encontrada.' }, 404);

    const nextData = body.replace === true
      ? sanitizeData(body.data)
      : mergeProgress(JSON.parse(row.data_json), body.data);
    const now = Date.now();

    await env.DB.prepare('UPDATE users SET data_json = ?, updated_at = ? WHERE id = ?').bind(JSON.stringify(nextData), now, row.id).run();
    return jsonRes({ ok: true, data: nextData, updatedAt: now });
  }

  return jsonRes({ error: 'Endpoint não encontrado.' }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return handleApi(request, env, url);
    }
    const res = await env.ASSETS.fetch(request);
    if (res.status === 404 && request.method === 'GET') {
      url.pathname = '/index.html';
      return env.ASSETS.fetch(new Request(url, request));
    }
    return res;
  }
};
