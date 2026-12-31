const SESSION_COOKIE = 'd20_session';
const SESSION_TTL_SEC = 60 * 60 * 24 * 30; // 30 days
const PBKDF2_ITERS = 100000;
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 min
const BRT_OFFSET_MS = -3 * 60 * 60 * 1000; // America/Sao_Paulo UTC-3
const MAX_LOCAL_MIGRATION_ROLLS = 4; // Max organic pre-signup rolls allowed without anti-cheat block

const VALID_THEMES = {
  volt: true, cobalt: true, signal: true, mono: true,
  tauceti: true, glitch: true, mida: true, lab: true
};
const VALID_SKINS = {
  default: true, carbon: true, cryo: true, obsidian: true, glitch: true
};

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

function secureRandInt(max) {
  if (max <= 1) return 0;
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % max;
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
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payloadStr));
  return payloadStr + '.' + toHex(sig);
}

async function verifySession(token, secret) {
  if (!token || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadStr, sigHex] = parts;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const expectedSig = toHex(await crypto.subtle.sign('HMAC', key, enc.encode(payloadStr)));
  if (!timingSafeEqualHex(sigHex, expectedSig)) return null;
  try {
    const payload = JSON.parse(decodeURIComponent(escape(atob(payloadStr))));
    if (!payload || !payload.uid || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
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

function isAdminNick(nick, env) {
  if (!nick || !env || !env.ADMIN_NICKS) return false;
  const list = String(env.ADMIN_NICKS)
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(String(nick).trim().toLowerCase());
}

function getServerSlotInfo(nowMs) {
  const brt = new Date((nowMs || Date.now()) + BRT_OFFSET_MS);
  const y = brt.getUTCFullYear();
  const m = String(brt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(brt.getUTCDate()).padStart(2, '0');
  const dateKey = `${y}-${m}-${d}`;
  const period = brt.getUTCHours() < 12 ? 'AM' : 'PM';

  const yest = new Date((nowMs || Date.now()) + BRT_OFFSET_MS - 24 * 3600 * 1000);
  const yestKey = `${yest.getUTCFullYear()}-${String(yest.getUTCMonth() + 1).padStart(2, '0')}-${String(yest.getUTCDate()).padStart(2, '0')}`;

  return { dateKey, yestKey, period, slotKey: `${dateKey}#${period}` };
}


const SHOP_CATALOG = {
  skin_durandal:    { id: 'skin_durandal',    cat: 'skin',       skinKey: 'durandal',     credits: 4400, fragments: 4, maxOwn: 1 },
  skin_cryo:        { id: 'skin_cryo',        cat: 'skin',       skinKey: 'cryo_archive', credits: 5600, fragments: 6, maxOwn: 1 },
  skin_neon_abyss:  { id: 'skin_neon_abyss',  cat: 'skin',       skinKey: 'neon_abyss',   credits: 4800, fragments: 2, maxOwn: 1 },
  skin_gold_deicida:{ id: 'skin_gold_deicida',cat: 'skin',       skinKey: 'gold_deicida', credits: 9000, fragments: 7, maxOwn: 1 },
  upg_reroll:       { id: 'upg_reroll',       cat: 'upgrade',    credits: 2400, fragments: 0, maxOwn: 2 },
  upg_shield:       { id: 'upg_shield',       cat: 'upgrade',    credits: 3600, fragments: 2, maxOwn: 1 },
  upg_blood_disc:   { id: 'upg_blood_disc',   cat: 'upgrade',    credits: 4000, fragments: 2, maxOwn: 1 },
  upg_extra_lives:  { id: 'upg_extra_lives',  cat: 'upgrade',    credits: 3600, fragments: 1, maxOwn: 3 },
  upg_credit_boost: { id: 'upg_credit_boost', cat: 'upgrade',    credits: 4400, fragments: 1, maxOwn: 3 },
  upg_parry_slot:   { id: 'upg_parry_slot',   cat: 'upgrade',    credits: 5200, fragments: 3, maxOwn: 1 },
  upg_relic_bag:    { id: 'upg_relic_bag',    cat: 'upgrade',    credits: 6800, fragments: 4, maxOwn: 1 },
  cons_anti_wipe:   { id: 'cons_anti_wipe',   cat: 'consumable', credits: 1300, fragments: 0, maxOwn: 3 },
  cons_d100_half:   { id: 'cons_d100_half',   cat: 'consumable', credits: 2000, fragments: 1, maxOwn: 3 },
  cons_revive_cart: { id: 'cons_revive_cart', cat: 'consumable', credits: 2000, fragments: 0, maxOwn: 3 },
  cons_containment: { id: 'cons_containment', cat: 'consumable', credits: 2900, fragments: 2, maxOwn: 2 },
  cons_d100_ready:  { id: 'cons_d100_ready',  cat: 'consumable', credits: 2200, fragments: 1, maxOwn: 3 }
};

function sanitizeEconomy(raw) {
  let obj = raw;
  if (typeof raw === 'string') {
    try { obj = JSON.parse(raw || '{}'); } catch (e) { obj = {}; }
  }
  if (!obj || typeof obj !== 'object') obj = {};
  const owned = (obj.owned && typeof obj.owned === 'object') ? obj.owned : {};
  const cleanOwned = {};
  for (const k of Object.keys(SHOP_CATALOG)) {
    const qty = Math.max(0, Math.min(SHOP_CATALOG[k].maxOwn, Math.floor(Number(owned[k] || 0))));
    if (qty > 0) cleanOwned[k] = qty;
  }
  const ALLOWED_TITLES = ['CryoRunner', '//:DEICIDA', 'ExterminadorIA', 'ArquitetoCaos', 'AlemAbismo', 'SangueFrio', 'ArautoVoid', 'PrimogenitoVoid', 'InfinitoMaisUm'];
  const unlockedTitles = Array.isArray(obj.unlockedTitles)
    ? obj.unlockedTitles.filter((t) => ALLOWED_TITLES.includes(t))
    : [];
  const equippedTitle = (ALLOWED_TITLES.includes(obj.equippedTitle) && unlockedTitles.includes(obj.equippedTitle))
    ? obj.equippedTitle
    : '';
  const equippedSkin = typeof obj.equippedSkin === 'string' ? obj.equippedSkin.slice(0, 24) : '';
  return {
    credits: Math.max(0, Math.min(9999999, Math.floor(Number(obj.credits || 0)))),
    fragments: Math.max(0, Math.min(99999, Math.floor(Number(obj.fragments || 0)))),
    owned: cleanOwned,
    unlockedTitles: Array.from(new Set(unlockedTitles)),
    equippedTitle,
    equippedSkin,
    durandalKills: Math.max(0, Math.floor(Number(obj.durandalKills || 0))),
    echoDurandalKills: Math.max(0, Math.floor(Number(obj.echoDurandalKills || 0))),
    tychoKills: Math.max(0, Math.floor(Number(obj.tychoKills || 0))),
    voidEntityKills: Math.max(0, Math.floor(Number(obj.voidEntityKills || 0))),
    infinitySupremeKills: Math.max(0, Math.floor(Number(obj.infinitySupremeKills || 0))),
    maxRunScore: Math.max(0, Math.floor(Number(obj.maxRunScore || 0))),
    maxRunRound: Math.max(0, Math.floor(Number(obj.maxRunRound || 0)))
  };
}


function applyTitleUnlocks(ec, score, round, usedShopShield) {
  let changed = false;
  if (score > (ec.maxRunScore || 0)) { ec.maxRunScore = Math.floor(score); changed = true; }
  if (round > (ec.maxRunRound || 0)) { ec.maxRunRound = Math.floor(round); changed = true; }
  if (ec.durandalKills >= 1 && !ec.unlockedTitles.includes('CryoRunner')) {
    ec.unlockedTitles.push('CryoRunner'); changed = true;
  }
  if (ec.durandalKills >= 5 && !ec.unlockedTitles.includes('ExterminadorIA')) {
    ec.unlockedTitles.push('ExterminadorIA'); changed = true;
  }
  if (score >= 100000000000 && !ec.unlockedTitles.includes('ArquitetoCaos')) {
    ec.unlockedTitles.push('ArquitetoCaos'); changed = true;
  }
  if (round >= 300 && !ec.unlockedTitles.includes('AlemAbismo')) {
    ec.unlockedTitles.push('AlemAbismo'); changed = true;
  }
  if (round >= 150 && usedShopShield === false && !ec.unlockedTitles.includes('SangueFrio')) {
    ec.unlockedTitles.push('SangueFrio'); changed = true;
  }
  if ((ec.voidEntityKills || 0) >= 1 && !ec.unlockedTitles.includes('ArautoVoid')) {
    ec.unlockedTitles.push('ArautoVoid'); changed = true;
  }
  const infinitySupremeKills = Number(ec.infinitySupremeKills || 0);
  if (infinitySupremeKills >= 100 && !ec.unlockedTitles.includes('InfinitoMaisUm')) {
    ec.unlockedTitles.push('InfinitoMaisUm'); changed = true;
  }
  return changed;
}

function calcBalancedRunRewards(score, round, superBosses, realDurandalKills, echoDurandalKills, creditBoostLv, tychoKillsRun, voidKillsRun) {
  const sector = Math.max(1, Math.floor(Math.max(0, round - 1) / 6) + 1);
  const sb = Math.max(0, Math.min(40, Math.floor(Number(superBosses || 0))));
  const dReal = Math.max(0, Math.min(10, Math.floor(Number(realDurandalKills || 0))));
  const dEcho = Math.max(0, Math.min(50, Math.floor(Number(echoDurandalKills || 0))));
  let scoreBonus = 0;
  if (score >= 100000000000) scoreBonus = 500;
  else if (score >= 10000000000) scoreBonus = 320;
  else if (score >= 1000000000) scoreBonus = 220;
  else if (score >= 50000000) scoreBonus = 150;
  else if (score >= 5000000) scoreBonus = 95;
  else if (score >= 500000) scoreBonus = 55;
  else if (score >= 50000) scoreBonus = 25;
  const tK = Math.max(0, Math.min(10, Math.floor(Number(tychoKillsRun || 0))));
  const vK = Math.max(0, Math.min(10, Math.floor(Number(voidKillsRun || 0))));
  const baseCredits = (round > 0 ? sector * 20 : 0) + (sb * 45) + scoreBonus + (dReal * 400) + (dEcho * 120) + (tK * 250) + (vK * 1000);
  const boostMult = 1 + (Math.max(0, Math.min(3, Math.floor(Number(creditBoostLv || 0)))) * 0.20);
  const credits = Math.round(baseCredits * boostMult);
  const fragments = sb + (dReal * 3) + (dEcho * 2) + (tK * 3) + (vK * 8);
  return { credits, fragments, unlockedCryoRunner: dReal > 0, realDurandalKills: dReal, echoDurandalKills: dEcho };
}

async function runRogueMigrations(db) {
  const migrations = [
    "ALTER TABLE users ADD COLUMN flags_json TEXT NOT NULL DEFAULT '[]'",
    "ALTER TABLE users ADD COLUMN rogue_best_score INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE users ADD COLUMN rogue_best_round INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE users ADD COLUMN rogue_best_cards INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE users ADD COLUMN rogue_updated_at INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE users ADD COLUMN banned INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE users ADD COLUMN ban_reason TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE users ADD COLUMN banned_at INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE rogue_runs ADD COLUMN snapshot_json TEXT NOT NULL DEFAULT '{}'",
    "ALTER TABLE users ADD COLUMN economy_json TEXT NOT NULL DEFAULT '{}'",
    "ALTER TABLE rogue_runs ADD COLUMN rewarded INTEGER NOT NULL DEFAULT 0",
    "CREATE TABLE IF NOT EXISTS world_first_claims (claim_key TEXT PRIMARY KEY, title TEXT NOT NULL, user_id INTEGER NOT NULL, nick TEXT NOT NULL, claimed_at INTEGER NOT NULL, score INTEGER NOT NULL DEFAULT 0, round INTEGER NOT NULL DEFAULT 0)"
  ];
  for (const sql of migrations) {
    try { await db.prepare(sql).run(); } catch (e) {}
  }
}

let worldFirstBackfillDone = false;
async function ensureWorldFirstBackfill(db) {
  if (worldFirstBackfillDone) return;
  try {
    const existing = await db.prepare(
      "SELECT claim_key, user_id, nick FROM world_first_claims WHERE claim_key = 'durandal_first_kill' LIMIT 1"
    ).first();
    if (!existing) {
      const firstFinisher = await db.prepare(
        `SELECT id, nick, rogue_best_score, rogue_best_round, rogue_updated_at, COALESCE(economy_json, '{}') AS economy_json
         FROM users
         WHERE rogue_best_round >= 181 AND COALESCE(banned, 0) = 0
         ORDER BY rogue_updated_at ASC, rogue_best_score DESC
         LIMIT 1`
      ).first();
      if (firstFinisher) {
        const claimedAt = Number(firstFinisher.rogue_updated_at || Date.now());
        const ins = await db.prepare(
          "INSERT OR IGNORE INTO world_first_claims (claim_key, title, user_id, nick, claimed_at, score, round) VALUES ('durandal_first_kill', '//:DEICIDA', ?, ?, ?, ?, ?)"
        ).bind(
          firstFinisher.id,
          String(firstFinisher.nick || ''),
          claimedAt,
          Number(firstFinisher.rogue_best_score || 0),
          Number(firstFinisher.rogue_best_round || 181)
        ).run();
        const ec = sanitizeEconomy(firstFinisher.economy_json);
        if (!ec.unlockedTitles.includes('CryoRunner')) ec.unlockedTitles.push('CryoRunner');
        if (!ec.unlockedTitles.includes('//:DEICIDA')) ec.unlockedTitles.push('//:DEICIDA');
        if (!ec.equippedTitle) ec.equippedTitle = '//:DEICIDA';
        if (ec.durandalKills < 1) ec.durandalKills = 1;
        await db.prepare('UPDATE users SET economy_json = ? WHERE id = ?')
          .bind(JSON.stringify(ec), firstFinisher.id).run();
        if (ins && ins.meta && Number(ins.meta.changes || 0) === 1) {
          worldFirstBackfillDone = true;
        }
      }
    } else {
      // Ensure the recorded winner has //:DEICIDA + CryoRunner unlocked in economy_json
      const winUser = await db.prepare("SELECT id, COALESCE(economy_json, '{}') AS economy_json FROM users WHERE id = ? LIMIT 1")
        .bind(existing.user_id).first();
      if (winUser) {
        const ec = sanitizeEconomy(winUser.economy_json);
        let changed = false;
        if (!ec.unlockedTitles.includes('CryoRunner')) { ec.unlockedTitles.push('CryoRunner'); changed = true; }
        if (!ec.unlockedTitles.includes('//:DEICIDA')) { ec.unlockedTitles.push('//:DEICIDA'); changed = true; }
        if (ec.durandalKills < 1) { ec.durandalKills = 1; changed = true; }
        if (changed) {
          if (!ec.equippedTitle) ec.equippedTitle = '//:DEICIDA';
          await db.prepare('UPDATE users SET economy_json = ? WHERE id = ?')
            .bind(JSON.stringify(ec), winUser.id).run();
        }
      }
      worldFirstBackfillDone = true;
    }
    // Also ensure any other runner who passed round 180 has CryoRunner unlocked
    const otherFinishers = await db.prepare(
      `SELECT id, COALESCE(economy_json, '{}') AS economy_json
       FROM users
       WHERE rogue_best_round >= 181 AND COALESCE(banned, 0) = 0
       LIMIT 50`
    ).all();
    for (const u of (otherFinishers.results || [])) {
      const ec = sanitizeEconomy(u.economy_json);
      if (!ec.unlockedTitles.includes('CryoRunner')) {
        ec.unlockedTitles.push('CryoRunner');
        if (!ec.equippedTitle) ec.equippedTitle = 'CryoRunner';
        if (ec.durandalKills < 1) ec.durandalKills = 1;
        await db.prepare('UPDATE users SET economy_json = ? WHERE id = ?')
          .bind(JSON.stringify(ec), u.id).run();
      }
    }
  } catch (e) {}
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
      flags_json TEXT NOT NULL DEFAULT '[]',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS auth_attempts (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      window_start INTEGER NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS rogue_runs (
      run_id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      season_id INTEGER NOT NULL,
      last_round INTEGER NOT NULL DEFAULT 0,
      last_score INTEGER NOT NULL DEFAULT 0,
      last_cards INTEGER NOT NULL DEFAULT 0,
      finished INTEGER NOT NULL DEFAULT 0,
      started_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`)
  ]);
  // Safe migrations for existing databases (v1.7.0 - v2.1.0)
  await runRogueMigrations(db);
  await ensureWorldFirstBackfill(db);
  // One-time v3.0.0 Season 2 Automatic Global Reset (wipes all old scores & browsers cleanly!)
  try {
    const mig = await db.prepare('SELECT value FROM app_meta WHERE key = ?').bind('rogue_v3_shield_reset').first();
    if (!mig) {
      const nowEpoch = Date.now();
      await db.prepare('UPDATE users SET rogue_best_score = 0, rogue_best_round = 0, rogue_best_cards = 0, rogue_updated_at = 0').run();
      await db.prepare('DELETE FROM rogue_runs').run();
      await db.prepare('INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind('rogue_season_id', '2').run();
      await db.prepare('INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind('rogue_reset_epoch', String(nowEpoch)).run();
      await db.prepare('INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind('rogue_v3_shield_reset', '1').run();
    }
  } catch (e) {}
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

function parseFlags(flagsJson) {
  try {
    const arr = JSON.parse(flagsJson || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

async function appendFlag(db, userId, code, detail) {
  const row = await db.prepare('SELECT flags_json FROM users WHERE id = ?').bind(userId).first();
  if (!row) return;
  const flags = parseFlags(row.flags_json);
  flags.unshift({ code, detail, ts: Date.now() });
  const trimmed = flags.slice(0, 30);
  await db.prepare('UPDATE users SET flags_json = ? WHERE id = ?').bind(JSON.stringify(trimmed), userId).run();
}

function sanitizeData(raw) {
  const d = raw && typeof raw === 'object' ? raw : {};
  const history = Array.isArray(d.history) ? d.history.slice(0, 730).filter((item) => {
    return item && typeof item.date === 'string' && typeof item.value === 'number' && item.value >= 1 && item.value <= 20;
  }) : [];

  const unlockedPhrases = {};
  if (d.unlockedPhrases && typeof d.unlockedPhrases === 'object') {
    for (let i = 1; i <= 20; i++) {
      const k = String(i);
      if (Array.isArray(d.unlockedPhrases[k])) {
        const clean = Array.from(new Set(d.unlockedPhrases[k].filter((x) => Number.isInteger(x) && x >= 0 && x < 20))).sort((a, b) => a - b);
        if (clean.length > 0) unlockedPhrases[k] = clean;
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
  const mv = Number(d.musicVol);
  return {
    theme: VALID_THEMES[d.theme] ? d.theme : 'volt',
    diceSkin: VALID_SKINS[d.diceSkin] ? d.diceSkin : 'default',
    sound: d.sound !== false,
    music: d.music !== false,
    musicVol: Number.isFinite(mv) ? Math.max(0, Math.min(100, Math.round(mv))) : 20,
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

function emptyProgressKeepingPrefs(raw) {
  const base = sanitizeData(raw);
  return {
    theme: base.theme,
    diceSkin: base.diceSkin,
    sound: base.sound,
    music: base.music,
    musicVol: base.musicVol,
    vibrate: base.vibrate,
    history: [],
    discovered: {},
    unlockedPhrases: {},
    lastPhraseByNum: {},
    streak: 0,
    bestStreak: 0,
    lastRollDate: null
  };
}

function countCodex(data) {
  let total = 0;
  const up = data && data.unlockedPhrases ? data.unlockedPhrases : {};
  for (let i = 1; i <= 20; i++) {
    const arr = up[String(i)];
    if (Array.isArray(arr)) total += arr.length;
  }
  return total;
}

function validateNick(nick) {
  if (typeof nick !== 'string') return null;
  const trimmed = nick.trim();
  if (!/^[a-zA-Z0-9_.-]{3,20}$/.test(trimmed)) return null;
  return trimmed;
}

function getHistorySlotKey(item) {
  if (!item) return '';
  if (item.slot && typeof item.slot === 'string') return item.slot;
  const h = item.ts ? new Date(item.ts + BRT_OFFSET_MS).getUTCHours() : 0;
  return item.date + '#' + (h < 12 ? 'AM' : 'PM');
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
      user: { nick: row.nick, isAdmin: isAdminNick(row.nick, env) },
      data: sanitizeData(JSON.parse(row.data_json)),
      updatedAt: row.updated_at
    });
  }

  // POST /api/auth/logout
  if (path === '/api/auth/logout' && request.method === 'POST') {
    return jsonRes({ ok: true }, 200, { 'Set-Cookie': makeSessionCookie('', 0) });
  }

  // -----------------------------------------------------------------------
  // ADMIN API ROUTES (Protected by HMAC Session Cookie + env.ADMIN_NICKS)
  // -----------------------------------------------------------------------
  if (path.startsWith('/api/admin/')) {
    const token = getCookie(request, SESSION_COOKIE);
    const sess = await verifySession(token, secret);
    if (!sess) return jsonRes({ error: 'Sessão expirada.' }, 401);
    const admRow = await env.DB.prepare('SELECT id, nick FROM users WHERE id = ?').bind(sess.uid).first();
    if (!admRow || !isAdminNick(admRow.nick, env)) {
      return jsonRes({ error: 'Acesso restrito a administradores.' }, 403);
    }

    // GET /api/admin/users
    if (path === '/api/admin/users' && request.method === 'GET') {
      let rows;
      try {
        rows = await env.DB.prepare(
          'SELECT id, nick, data_json, flags_json, rogue_best_score, rogue_best_round, rogue_best_cards, rogue_updated_at, COALESCE(banned, 0) AS banned, COALESCE(ban_reason, "") AS ban_reason, COALESCE(banned_at, 0) AS banned_at, created_at, updated_at FROM users ORDER BY updated_at DESC'
        ).all();
      } catch (e) {
        schemaReady = false;
        await runRogueMigrations(env.DB);
        schemaReady = true;
        rows = await env.DB.prepare(
          'SELECT id, nick, data_json, flags_json, rogue_best_score, rogue_best_round, rogue_best_cards, rogue_updated_at, COALESCE(banned, 0) AS banned, COALESCE(ban_reason, "") AS ban_reason, COALESCE(banned_at, 0) AS banned_at, created_at, updated_at FROM users ORDER BY updated_at DESC'
        ).all();
      }
      const users = (rows.results || []).map((r) => {
        const d = sanitizeData(JSON.parse(r.data_json));
        const flags = parseFlags(r.flags_json);
        const codexCount = countCodex(d);
        const facesCount = Object.keys(d.unlockedPhrases).length;
        const verifiedRolls = d.history.filter((h) => h.verified === true).length;
        // Heuristic: max plausible rolls since account creation + grace margin
        const daysSinceCreate = Math.max(1, Math.ceil((Date.now() - (r.created_at || Date.now())) / (24 * 3600 * 1000)));
        const maxPlausible = daysSinceCreate * 2 + MAX_LOCAL_MIGRATION_ROLLS + 2;
        const paceSuspicious = codexCount > maxPlausible;
        return {
          id: r.id,
          nick: r.nick,
          isAdmin: isAdminNick(r.nick, env),
          codexCount,
          facesCount,
          totalRolls: d.history.length,
          verifiedRolls,
          streak: d.streak,
          bestStreak: d.bestStreak,
          rogueBestScore: Number(r.rogue_best_score || 0),
          rogueBestRound: Number(r.rogue_best_round || 0),
          rogueBestCards: Number(r.rogue_best_cards || 0),
          rogueUpdatedAt: Number(r.rogue_updated_at || 0),
          flagsCount: flags.length + (paceSuspicious ? 1 : 0),
          paceSuspicious,
          banned: Number(r.banned || 0) === 1,
          banReason: String(r.ban_reason || ''),
          bannedAt: Number(r.banned_at || 0),
          createdAt: r.created_at,
          updatedAt: r.updated_at
        };
      });
      users.sort((a, b) => (b.codexCount - a.codexCount) || (b.updatedAt - a.updatedAt));
      return jsonRes({ ok: true, users });
    }

    // GET /api/admin/user?id=123
    if (path === '/api/admin/user' && request.method === 'GET') {
      const targetId = Number(url.searchParams.get('id'));
      if (!Number.isInteger(targetId) || targetId <= 0) return jsonRes({ error: 'ID inválido.' }, 400);
      const r = await env.DB.prepare(
        'SELECT id, nick, data_json, flags_json, rogue_best_score, rogue_best_round, rogue_best_cards, rogue_updated_at, COALESCE(banned, 0) AS banned, COALESCE(ban_reason, "") AS ban_reason, COALESCE(banned_at, 0) AS banned_at, created_at, updated_at FROM users WHERE id = ?'
      ).bind(targetId).first();
      if (!r) return jsonRes({ error: 'Usuário não encontrado.' }, 404);
      const d = sanitizeData(JSON.parse(r.data_json));
      const flags = parseFlags(r.flags_json);
      let rogueRuns = [];
      try {
        const rr = await env.DB.prepare(
          'SELECT run_id, season_id, last_round, last_score, last_cards, finished, started_at, updated_at, COALESCE(snapshot_json, "{}") AS snapshot_json FROM rogue_runs WHERE user_id = ? ORDER BY updated_at DESC LIMIT 15'
        ).bind(targetId).all();
        rogueRuns = (rr.results || []).map((row) => {
          let snap = {};
          try { snap = JSON.parse(row.snapshot_json || '{}'); } catch (e) { snap = {}; }
          return {
            runId: row.run_id,
            seasonId: Number(row.season_id || 1),
            round: Number(row.last_round || 0),
            score: Number(row.last_score || 0),
            cardsCount: Number(row.last_cards || 0),
            finished: Number(row.finished || 0) === 1,
            startedAt: Number(row.started_at || 0),
            updatedAt: Number(row.updated_at || 0),
            snapshot: snap
          };
        });
      } catch (e) { rogueRuns = []; }
      return jsonRes({
        ok: true,
        user: {
          id: r.id,
          nick: r.nick,
          isAdmin: isAdminNick(r.nick, env),
          banned: Number(r.banned || 0) === 1,
          banReason: String(r.ban_reason || ''),
          bannedAt: Number(r.banned_at || 0),
          rogueBestScore: Number(r.rogue_best_score || 0),
          rogueBestRound: Number(r.rogue_best_round || 0),
          rogueBestCards: Number(r.rogue_best_cards || 0),
          rogueUpdatedAt: Number(r.rogue_updated_at || 0),
          rogueRuns,
          codexCount: countCodex(d),
          facesCount: Object.keys(d.unlockedPhrases).length,
          unlockedPhrases: d.unlockedPhrases,
          discovered: d.discovered,
          history: d.history.slice(0, 80),
          streak: d.streak,
          bestStreak: d.bestStreak,
          flags,
          createdAt: r.created_at,
          updatedAt: r.updated_at
        }
      });
    }

    let adminBody = {};
    try { adminBody = await request.json(); } catch (e) { return jsonRes({ error: 'JSON inválido.' }, 400); }

    // POST /api/admin/reset-codex
    if (path === '/api/admin/reset-codex' && request.method === 'POST') {
      const targetId = Number(adminBody.userId);
      const r = await env.DB.prepare('SELECT id, data_json FROM users WHERE id = ?').bind(targetId).first();
      if (!r) return jsonRes({ error: 'Usuário não encontrado.' }, 404);
      const resetData = emptyProgressKeepingPrefs(JSON.parse(r.data_json));
      const now = Date.now();
      await env.DB.prepare('UPDATE users SET data_json = ?, updated_at = ? WHERE id = ?')
        .bind(JSON.stringify(resetData), now, targetId).run();
      return jsonRes({ ok: true, updatedAt: now });
    }

    // POST /api/admin/remove-phrases
    if (path === '/api/admin/remove-phrases' && request.method === 'POST') {
      const targetId = Number(adminBody.userId);
      const faceNum = Number(adminBody.face);
      if (!Number.isInteger(faceNum) || faceNum < 1 || faceNum > 20) {
        return jsonRes({ error: 'Face inválida (1–20).' }, 400);
      }
      const r = await env.DB.prepare('SELECT id, data_json FROM users WHERE id = ?').bind(targetId).first();
      if (!r) return jsonRes({ error: 'Usuário não encontrado.' }, 404);
      const d = sanitizeData(JSON.parse(r.data_json));
      const k = String(faceNum);
      const removeAll = adminBody.allForFace === true;
      const toRemove = new Set(Array.isArray(adminBody.phraseIndices) ? adminBody.phraseIndices.map(Number) : []);

      if (removeAll) {
        delete d.unlockedPhrases[k];
        delete d.discovered[k];
        d.history = d.history.filter((h) => h.value !== faceNum);
      } else if (toRemove.size > 0) {
        const cur = Array.isArray(d.unlockedPhrases[k]) ? d.unlockedPhrases[k] : [];
        const next = cur.filter((idx) => !toRemove.has(idx));
        if (next.length > 0) d.unlockedPhrases[k] = next;
        else delete d.unlockedPhrases[k];

        d.history = d.history.filter((h) => !(h.value === faceNum && toRemove.has(h.phraseIdx)));
        if (next.length === 0) delete d.discovered[k];
        else d.discovered[k] = Math.min(d.discovered[k] || next.length, Math.max(next.length, d.history.filter((h) => h.value === faceNum).length));
      }

      const now = Date.now();
      await env.DB.prepare('UPDATE users SET data_json = ?, updated_at = ? WHERE id = ?')
        .bind(JSON.stringify(d), now, targetId).run();
      return jsonRes({ ok: true, codexCount: countCodex(d), unlockedPhrases: d.unlockedPhrases, updatedAt: now });
    }

    // POST /api/admin/clear-flags
    if (path === '/api/admin/clear-flags' && request.method === 'POST') {
      const targetId = Number(adminBody.userId);
      await env.DB.prepare("UPDATE users SET flags_json = '[]' WHERE id = ?").bind(targetId).run();
      return jsonRes({ ok: true });
    }

    // POST /api/admin/set-password (v2.7.0 — Redefinir senha de um usuário específico)
    if (path === '/api/admin/set-password' && request.method === 'POST') {
      const targetId = Number(adminBody.userId);
      const newPassword = typeof adminBody.newPassword === 'string' ? adminBody.newPassword : '';
      if (!Number.isInteger(targetId) || targetId <= 0) return jsonRes({ error: 'ID inválido.' }, 400);
      if (newPassword.length < 6 || newPassword.length > 128) {
        return jsonRes({ error: 'A nova senha deve ter entre 6 e 128 caracteres.' }, 400);
      }
      const target = await env.DB.prepare('SELECT id, nick, nick_key FROM users WHERE id = ?').bind(targetId).first();
      if (!target) return jsonRes({ error: 'Usuário não encontrado.' }, 404);
      const passObj = await hashSecret(newPassword);
      const now = Date.now();
      await env.DB.prepare(
        'UPDATE users SET pass_hash = ?, pass_salt = ?, updated_at = ? WHERE id = ?'
      ).bind(passObj.hash, passObj.salt, now, targetId).run();
      await env.DB.prepare('DELETE FROM auth_attempts WHERE key LIKE ?').bind('login:' + target.nick_key + ':%').run();
      return jsonRes({ ok: true, nick: target.nick });
    }

    // POST /api/admin/reset-all-passwords (v2.7.0 — Redefinir senha de todos os usuários)
    if (path === '/api/admin/reset-all-passwords' && request.method === 'POST') {
      const newPassword = typeof adminBody.newPassword === 'string' ? adminBody.newPassword : '';
      const includeSelf = adminBody.includeSelf === true;
      if (newPassword.length < 6 || newPassword.length > 128) {
        return jsonRes({ error: 'A nova senha deve ter entre 6 e 128 caracteres.' }, 400);
      }
      const allUsers = await env.DB.prepare('SELECT id, nick, nick_key FROM users').all();
      const rows = allUsers.results || [];
      const now = Date.now();
      let updatedCount = 0;
      for (const u of rows) {
        if (!includeSelf && u.id === admRow.id) continue;
        const passObj = await hashSecret(newPassword);
        await env.DB.prepare(
          'UPDATE users SET pass_hash = ?, pass_salt = ?, updated_at = ? WHERE id = ?'
        ).bind(passObj.hash, passObj.salt, now, u.id).run();
        await env.DB.prepare('DELETE FROM auth_attempts WHERE key LIKE ?').bind('login:' + u.nick_key + ':%').run();
        updatedCount += 1;
      }
      return jsonRes({ ok: true, updatedCount });
    }

    // POST /api/admin/reset-all-roguelike (v3.0.0 — Hard Reset Global Rank: D1 + Runs + New Season + Browser Epoch)
    if (path === '/api/admin/reset-all-roguelike' && request.method === 'POST') {
      const epoch = Date.now();
      let curSeason = 2;
      try {
        const sr = await env.DB.prepare('SELECT value FROM app_meta WHERE key = ?').bind('rogue_season_id').first();
        curSeason = Math.max(2, Number((sr && sr.value) || 2)) + 1;
      } catch (e) { curSeason = 3; }
      await env.DB.prepare(
        'UPDATE users SET rogue_best_score = 0, rogue_best_round = 0, rogue_best_cards = 0, rogue_updated_at = 0'
      ).run();
      await env.DB.prepare('DELETE FROM rogue_runs').run();
      await env.DB.prepare(
        'INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
      ).bind('rogue_season_id', String(curSeason)).run();
      await env.DB.prepare(
        'INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
      ).bind('rogue_reset_epoch', String(epoch)).run();
      return jsonRes({ ok: true, resetEpoch: epoch, seasonId: curSeason });
    }

    // POST /api/admin/reset-roguelike (v2.4.0)
    if (path === '/api/admin/reset-roguelike' && request.method === 'POST') {
      const targetId = Number(adminBody.userId);
      if (!Number.isInteger(targetId) || targetId <= 0) return jsonRes({ error: 'ID inválido.' }, 400);
      await env.DB.prepare(
        'UPDATE users SET rogue_best_score = 0, rogue_best_round = 0, rogue_best_cards = 0, rogue_updated_at = 0 WHERE id = ?'
      ).bind(targetId).run();
      return jsonRes({ ok: true, rogueBestScore: 0, rogueBestRound: 0, rogueBestCards: 0 });
    }

    // POST /api/admin/set-roguelike (v2.4.0)
    if (path === '/api/admin/set-roguelike' && request.method === 'POST') {
      const targetId = Number(adminBody.userId);
      if (!Number.isInteger(targetId) || targetId <= 0) return jsonRes({ error: 'ID inválido.' }, 400);
      const sc = Math.max(0, Math.min(999999999999, Math.floor(Number(adminBody.score) || 0)));
      const rd = Math.max(0, Math.min(5000, Math.floor(Number(adminBody.round) || 0)));
      const cd = Math.max(0, Math.min(999, Math.floor(Number(adminBody.cards) || 0)));
      const ts = sc > 0 ? Date.now() : 0;
      await env.DB.prepare(
        'UPDATE users SET rogue_best_score = ?, rogue_best_round = ?, rogue_best_cards = ?, rogue_updated_at = ? WHERE id = ?'
      ).bind(sc, rd, cd, ts, targetId).run();
      return jsonRes({ ok: true, rogueBestScore: sc, rogueBestRound: rd, rogueBestCards: cd });
    }

    // POST /api/admin/set-ban (v3.6.0 — Banir / Desbanir membro)
    if (path === '/api/admin/set-ban' && request.method === 'POST') {
      const targetId = Number(adminBody.userId);
      if (!Number.isInteger(targetId) || targetId <= 0) return jsonRes({ error: 'ID inválido.' }, 400);
      if (targetId === admRow.id) return jsonRes({ error: 'Você não pode banir a própria conta ADM.' }, 400);
      const shouldBan = adminBody.banned === true;
      const reason = String(adminBody.reason || '').trim().slice(0, 220);
      const now = Date.now();
      await env.DB.prepare(
        'UPDATE users SET banned = ?, ban_reason = ?, banned_at = ?, updated_at = ? WHERE id = ?'
      ).bind(shouldBan ? 1 : 0, shouldBan ? (reason || 'Suspenso pelo ADM') : '', shouldBan ? now : 0, now, targetId).run();
      if (!shouldBan && adminBody.clearFlags === true) {
        await env.DB.prepare("UPDATE users SET flags_json = '[]' WHERE id = ?").bind(targetId).run();
      }
      return jsonRes({ ok: true, banned: shouldBan, banReason: shouldBan ? (reason || 'Suspenso pelo ADM') : '' });
    }

    // POST /api/admin/delete-user
    if (path === '/api/admin/delete-user' && request.method === 'POST') {
      const targetId = Number(adminBody.userId);
      if (targetId === admRow.id) return jsonRes({ error: 'Você não pode excluir a própria conta ADM.' }, 400);
      await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(targetId).run();
      return jsonRes({ ok: true });
    }

    return jsonRes({ error: 'Endpoint ADM não encontrado.' }, 404);
  }

  // ==================== ROGUELIKE TOP 10 BLINDADO (v3.0.0 — SERVER-SIGNED RUNS) ====================
  async function queryRogueLeaderboard() {
    const runQ = () => env.DB.prepare(
      `SELECT id, nick, rogue_best_score, rogue_best_round, rogue_best_cards, rogue_updated_at, COALESCE(economy_json, '{}') AS economy_json
       FROM users
       WHERE rogue_best_score > 0 AND COALESCE(banned, 0) = 0
       ORDER BY rogue_best_score DESC, rogue_best_round DESC, rogue_updated_at ASC
       LIMIT 10`
    ).all();
    let res;
    try {
      res = await runQ();
    } catch (e) {
      schemaReady = false;
      await runRogueMigrations(env.DB);
      schemaReady = true;
      res = await runQ();
    }
    return (res.results || []).map((r, i) => {
      const ec = sanitizeEconomy(r.economy_json);
      return {
        rank: i + 1,
        nick: r.nick,
        title: ec.equippedTitle || '',
        bestScore: Number(r.rogue_best_score || 0),
        bestRound: Number(r.rogue_best_round || 0),
        bestCards: Number(r.rogue_best_cards || 0),
        updatedAt: Number(r.rogue_updated_at || 0)
      };
    });
  }

  async function getRogueSeasonMeta() {
    let resetEpoch = 0;
    let seasonId = 2;
    try {
      const r1 = await env.DB.prepare('SELECT value FROM app_meta WHERE key = ?').bind('rogue_reset_epoch').first();
      if (r1) resetEpoch = Number(r1.value || 0);
      const r2 = await env.DB.prepare('SELECT value FROM app_meta WHERE key = ?').bind('rogue_season_id').first();
      if (r2) seasonId = Math.max(1, Number(r2.value || 2));
    } catch (e) {}
    return { resetEpoch, seasonId };
  }

  // GET /api/world-first — Exclusive World First Durandal Title (//:DEICIDA)
  if (path === '/api/world-first' && request.method === 'GET') {
    await runRogueMigrations(env.DB);
    await ensureWorldFirstBackfill(env.DB);
    const row = await env.DB.prepare(
      "SELECT claim_key, title, nick, claimed_at, score, round FROM world_first_claims WHERE claim_key = 'durandal_first_kill' LIMIT 1"
    ).first();
    const voidRow = await env.DB.prepare(
      "SELECT claim_key, title, nick, claimed_at, score, round FROM world_first_claims WHERE claim_key = 'void_entity_first_kill' LIMIT 1"
    ).first();
    return jsonRes({
      ok: true,
      claimKey: 'durandal_first_kill',
      title: '//:DEICIDA',
      claimed: !!row,
      winner: row ? {
        nick: row.nick,
        claimedAt: Number(row.claimed_at || 0),
        score: Number(row.score || 0),
        round: Number(row.round || 0)
      } : null,
      voidWorldFirst: {
        claimKey: 'void_entity_first_kill',
        title: 'PrimogenitoVoid',
        claimed: !!voidRow,
        winner: voidRow ? {
          nick: voidRow.nick,
          claimedAt: Number(voidRow.claimed_at || 0),
          score: Number(voidRow.score || 0),
          round: Number(voidRow.round || 0)
        } : null
      }
    });
  }

  // GET /api/roguelike/leaderboard — Server-Authoritative Top 10 + Season Meta
  if (path === '/api/roguelike/leaderboard' && request.method === 'GET') {
    await ensureWorldFirstBackfill(env.DB);
    const leaderboard = await queryRogueLeaderboard();
    const meta = await getRogueSeasonMeta();
    let me = null;
    const session = await verifySession(getCookie(request, SESSION_COOKIE), secret);
    if (session && session.uid) {
      const u = await env.DB.prepare(
        'SELECT nick, rogue_best_score, rogue_best_round, rogue_best_cards FROM users WHERE id = ?'
      ).bind(session.uid).first();
      if (u) {
        me = {
          nick: u.nick,
          bestScore: Number(u.rogue_best_score || 0),
          bestRound: Number(u.rogue_best_round || 0),
          bestCards: Number(u.rogue_best_cards || 0)
        };
      }
    }
    return jsonRes({ ok: true, leaderboard, me, resetEpoch: meta.resetEpoch, seasonId: meta.seasonId, serverTime: Date.now() });
  }

  // POST /api/roguelike/start — Issues HMAC-signed runToken bound strictly to session.uid + current season
  if (path === '/api/roguelike/start' && request.method === 'POST') {
    const session = await verifySession(getCookie(request, SESSION_COOKIE), secret);
    if (!session || !session.uid) {
      return jsonRes({ error: 'Faça login na sua conta para registrar a run no Top 10.' }, 401);
    }
    const meta = await getRogueSeasonMeta();
    const randBytes = new Uint8Array(12);
    crypto.getRandomValues(randBytes);
    const runId = 'run_' + Array.from(randBytes).map((b) => b.toString(16).padStart(2, '0')).join('');
    const now = Date.now();
    await env.DB.prepare(
      'INSERT INTO rogue_runs (run_id, user_id, season_id, last_round, last_score, last_cards, finished, started_at, updated_at) VALUES (?, ?, ?, 0, 0, 0, 0, ?, ?)'
    ).bind(runId, session.uid, meta.seasonId, now, now).run();
    const runToken = await signSession({
      typ: 'rogue_run',
      runId,
      uid: session.uid,
      seasonId: meta.seasonId,
      exp: Math.floor(now / 1000) + 7 * 24 * 3600
    }, secret);
    return jsonRes({ ok: true, runToken, seasonId: meta.seasonId, resetEpoch: meta.resetEpoch });
  }

  // POST /api/roguelike/sync-run — Strict server validation of runToken ownership, season, monotonic rounds & score progression
  if (path === '/api/roguelike/sync-run' && request.method === 'POST') {
    const session = await verifySession(getCookie(request, SESSION_COOKIE), secret);
    if (!session || !session.uid) {
      return jsonRes({ error: 'Faça login na sua conta para salvar sua pontuação no placar.' }, 401);
    }
    let body = {};
    try { body = await request.json(); } catch (e) {}

    const meta = await getRogueSeasonMeta();
    const tokenPayload = await verifySession(typeof body.runToken === 'string' ? body.runToken : '', secret);
    if (!tokenPayload || tokenPayload.typ !== 'rogue_run' || !tokenPayload.runId) {
      return jsonRes({ error: 'Token de run ausente ou inválido. Inicie uma Nova Run para pontuar.' }, 403);
    }
    // Anti-theft: runToken MUST belong to the exact authenticated session user!
    if (Number(tokenPayload.uid) !== Number(session.uid)) {
      await appendFlag(env.DB, session.uid, 'ROGUE_RUN_THEFT_BLOCKED', 'Tentou enviar runToken pertencente a outra conta.');
      return jsonRes({ error: 'Run pertence a outro usuário — envio bloqueado.' }, 403);
    }
    // Season / Hard Reset guard: rejects any pre-reset run automatically!
    if (Number(tokenPayload.seasonId) !== Number(meta.seasonId)) {
      const leaderboard = await queryRogueLeaderboard();
      return jsonRes({
        ok: false,
        resetRequired: true,
        resetEpoch: meta.resetEpoch,
        seasonId: meta.seasonId,
        leaderboard,
        error: 'O Rank Global iniciou uma nova temporada! Seu navegador foi atualizado.'
      }, 409);
    }

    const runRow = await env.DB.prepare(
      'SELECT run_id, user_id, season_id, last_round, last_score, last_cards, finished FROM rogue_runs WHERE run_id = ? AND user_id = ?'
    ).bind(tokenPayload.runId, session.uid).first();
    if (!runRow) {
      const leaderboard = await queryRogueLeaderboard();
      return jsonRes({
        ok: false,
        resetRequired: true,
        resetEpoch: meta.resetEpoch,
        seasonId: meta.seasonId,
        leaderboard,
        error: 'Sessão de run expirada ou resetada pelo servidor.'
      }, 409);
    }
    if (Number(runRow.finished) === 1) {
      return jsonRes({ error: 'Esta run já foi encerrada no servidor.' }, 409);
    }

    const round = Math.max(0, Math.floor(Number(body.round) || 0));
    const score = Math.max(0, Math.floor(Number(body.score) || 0));
    const cards = Math.max(0, Math.floor(Number(body.cards) || 0));
    const finished = body.finished === true ? 1 : 0;

    const prevRound = Number(runRow.last_round || 0);
    const prevScore = Number(runRow.last_score || 0);

    const userRow = await env.DB.prepare(
      'SELECT id, nick, rogue_best_score, rogue_best_round, rogue_best_cards, COALESCE(banned, 0) AS banned, COALESCE(ban_reason, "") AS ban_reason FROM users WHERE id = ?'
    ).bind(session.uid).first();
    if (!userRow) return jsonRes({ error: 'Usuário não encontrado.' }, 404);
    if (Number(userRow.banned || 0) === 1) {
      return jsonRes({ error: 'Conta suspensa pelo ADM' + (userRow.ban_reason ? (': ' + userRow.ban_reason) : '.') }, 403);
    }

    // Monotonicity & anti-tamper sanity checks (v3.6.0: tolera oscilações de 5G/Wi-Fi até +20 rodadas sem bloquear!)
    if (round < prevRound || round > prevRound + 20) {
      await appendFlag(env.DB, session.uid, 'ROGUE_ROUND_JUMP', `Salto extremo de rodada: ${prevRound} -> ${round}`);
      return jsonRes({ error: 'Sequência de rodadas inválida (bloqueado pelo anti-cheat).' }, 403);
    }
    if (round > prevRound + 1) {
      await appendFlag(env.DB, session.uid, 'ROGUE_RECONNECT_GAP', `Reconexão de rede aceita: rodada ${prevRound} -> ${round} (pts: ${score.toLocaleString('pt-BR')})`);
    }
    if (score < prevScore || score > 999999999999 || cards > round + 25) {
      await appendFlag(env.DB, session.uid, 'ROGUE_SCORE_TAMPER', `Payload inconsistente: rod=${round}, pts=${score}, cartas=${cards}`);
      return jsonRes({ error: 'Pontuação inconsistente detectada (bloqueado pelo anti-cheat).' }, 403);
    }
    if (round === 0 && score > 0) {
      return jsonRes({ error: 'Pontuação inválida na rodada 0.' }, 403);
    }

    let snapshotStr = '{}';
    if (body.snapshot && typeof body.snapshot === 'object') {
      try {
        const rawSnap = JSON.stringify(body.snapshot);
        if (rawSnap.length <= 24000) snapshotStr = rawSnap;
      } catch (e) {}
    }

    const now = Date.now();
    await env.DB.prepare(
      'UPDATE rogue_runs SET last_round = ?, last_score = ?, last_cards = ?, finished = ?, updated_at = ?, snapshot_json = ? WHERE run_id = ? AND user_id = ?'
    ).bind(round, score, cards, finished, now, snapshotStr, tokenPayload.runId, session.uid).run();

    const prevBest = Number(userRow.rogue_best_score || 0);
    const prevBestRound = Number(userRow.rogue_best_round || 0);
    const isNewRecord = score > 0 && (score > prevBest || (score === prevBest && round > prevBestRound));
    if (isNewRecord) {
      await env.DB.prepare(
        'UPDATE users SET rogue_best_score = ?, rogue_best_round = ?, rogue_best_cards = ?, rogue_updated_at = ? WHERE id = ?'
      ).bind(score, round, cards, now, session.uid).run();
    }

    let rewardsPaid = null;
    let updatedEconomy = null;
    let worldFirstClaimed = false;
    let voidWorldFirstClaimed = false;
    const snapObj = (body.snapshot && typeof body.snapshot === 'object') ? body.snapshot : {};
    const realDurKillsRun = Math.max(
      Number(snapObj.realDurandalKillsRun || 0),
      (!!snapObj.durandalDefeated && round >= 180) ? 1 : 0,
      round >= 181 ? 1 : 0
    );
    const echoDurKillsRun = Math.max(0, Number(snapObj.echoDurandalKillsRun || 0));
    const tychoKillsRun = Math.max(0, Number(snapObj.tychoKillsRun || 0));
    const voidKillsRun = Math.max(0, Number(snapObj.voidEntityKillsRun || 0));
    const infinitySupremeKillsRun = Math.max(0, Number(snapObj.infinitySupremeKillsRun || 0));
    const usedShopShieldFlag = !!snapObj.usedShopShield;
    const durDefeatedNow = realDurKillsRun > 0;

    // Registro imediato de Durandal + World First (//:DEICIDA) + conquistas mid-run
    try {
      const uEcRow0 = await env.DB.prepare("SELECT COALESCE(economy_json, '{}') AS economy_json FROM users WHERE id = ?").bind(session.uid).first();
      const ec0 = sanitizeEconomy(uEcRow0 ? uEcRow0.economy_json : '{}');
      let ecChanged = applyTitleUnlocks(ec0, score, round, usedShopShieldFlag);

      if (voidKillsRun > 0) {
        if ((ec0.voidEntityKills || 0) < voidKillsRun) { ec0.voidEntityKills = Math.max(ec0.voidEntityKills || 0, voidKillsRun); }
        applyTitleUnlocks(ec0, score, round, usedShopShieldFlag);
        const wfVoid = await env.DB.prepare(
          "INSERT OR IGNORE INTO world_first_claims (claim_key, title, user_id, nick, claimed_at, score, round) VALUES ('void_entity_first_kill', 'PrimogenitoVoid', ?, ?, ?, ?, ?)"
        ).bind(session.uid, String((userRow && userRow.nick) || session.nick || ''), now, score, round).run();
        if (wfVoid && wfVoid.meta && Number(wfVoid.meta.changes || 0) === 1) {
          if (!ec0.unlockedTitles.includes('PrimogenitoVoid')) ec0.unlockedTitles.push('PrimogenitoVoid');
          ec0.equippedTitle = 'PrimogenitoVoid';
          voidWorldFirstClaimed = true;
        }
        ecChanged = true;
      }
      if (durDefeatedNow) {
        if (!ec0.unlockedTitles.includes('CryoRunner')) { ec0.unlockedTitles.push('CryoRunner'); ecChanged = true; }
        if (!ec0.equippedTitle) { ec0.equippedTitle = 'CryoRunner'; ecChanged = true; }
        if (ec0.durandalKills < 1) { ec0.durandalKills = 1; ecChanged = true; }
        const wfRes0 = await env.DB.prepare(
          "INSERT OR IGNORE INTO world_first_claims (claim_key, title, user_id, nick, claimed_at, score, round) VALUES ('durandal_first_kill', '//:DEICIDA', ?, ?, ?, ?, ?)"
        ).bind(session.uid, String((userRow && userRow.nick) || session.nick || ''), now, score, round).run();
        if (wfRes0 && wfRes0.meta && Number(wfRes0.meta.changes || 0) === 1) {
          if (!ec0.unlockedTitles.includes('//:DEICIDA')) ec0.unlockedTitles.push('//:DEICIDA');
          ec0.equippedTitle = '//:DEICIDA';
          worldFirstClaimed = true;
          worldFirstBackfillDone = true;
          ecChanged = true;
        }
      }
      if (infinitySupremeKillsRun > 0 && ((ec0.infinitySupremeKills || 0) + infinitySupremeKillsRun) >= 100 && !ec0.unlockedTitles.includes('InfinitoMaisUm')) {
        ec0.unlockedTitles.push('InfinitoMaisUm');
        ecChanged = true;
      }
      if (ecChanged) {
        await env.DB.prepare('UPDATE users SET economy_json = ?, updated_at = ? WHERE id = ?')
          .bind(JSON.stringify(ec0), now, session.uid).run();
        updatedEconomy = ec0;
      }
    } catch (e) {}

    if (finished === 1) {
      try {
        const rrCheck = await env.DB.prepare('SELECT COALESCE(rewarded, 0) AS rewarded FROM rogue_runs WHERE run_id = ? AND user_id = ?')
          .bind(tokenPayload.runId, session.uid).first();
        if (rrCheck && Number(rrCheck.rewarded || 0) === 0) {
          const sbDefeated = Number(snapObj.superBossesDefeated || 0);
          const uEcRow = await env.DB.prepare("SELECT COALESCE(economy_json, '{}') AS economy_json FROM users WHERE id = ?").bind(session.uid).first();
          const ec = sanitizeEconomy(uEcRow ? uEcRow.economy_json : '{}');
          const boostLv = Number((ec.owned && ec.owned.upg_credit_boost) || 0);
          const rw = calcBalancedRunRewards(score, round, sbDefeated, realDurKillsRun, echoDurKillsRun, boostLv, tychoKillsRun, voidKillsRun);
          ec.credits += rw.credits;
          ec.fragments += rw.fragments;
          if (realDurKillsRun > 0) {
            ec.durandalKills = Math.max(ec.durandalKills, 0) + realDurKillsRun;
          }
          if (echoDurKillsRun > 0) { ec.echoDurandalKills = Math.max(ec.echoDurandalKills, 0) + echoDurKillsRun; }
          if (tychoKillsRun > 0) { ec.tychoKills = Math.max(ec.tychoKills || 0, 0) + tychoKillsRun; }
          if (voidKillsRun > 0) { ec.voidEntityKills = Math.max(ec.voidEntityKills || 0, 0) + voidKillsRun; }
          if (infinitySupremeKillsRun > 0) { ec.infinitySupremeKills = Math.max(ec.infinitySupremeKills || 0, 0) + infinitySupremeKillsRun; }
          applyTitleUnlocks(ec, score, round, usedShopShieldFlag);
          if (worldFirstClaimed) {
            rw.claimedWorldFirst = true;
            rw.worldFirstTitle = '//:DEICIDA';
          }
          await env.DB.prepare('UPDATE users SET economy_json = ?, updated_at = ? WHERE id = ?')
            .bind(JSON.stringify(ec), now, session.uid).run();
          await env.DB.prepare('UPDATE rogue_runs SET rewarded = 1 WHERE run_id = ? AND user_id = ?')
            .bind(tokenPayload.runId, session.uid).run();
          rewardsPaid = rw;
          updatedEconomy = ec;
        }
      } catch (e) {}
    }

    const leaderboard = await queryRogueLeaderboard();
    return jsonRes({
      ok: true,
      isNewRecord,
      bestScore: isNewRecord ? score : prevBest,
      bestRound: isNewRecord ? round : prevBestRound,
      bestCards: isNewRecord ? cards : Number(userRow.rogue_best_cards || 0),
      rewards: rewardsPaid,
      economy: updatedEconomy,
      worldFirstClaimed,
      voidWorldFirstClaimed,
      leaderboard,
      seasonId: meta.seasonId,
      resetEpoch: meta.resetEpoch,
      serverTime: now
    });
  }

  // ==================== ROGUELIKE ECONOMY & SHOP (v4.0.0) ====================
  if (path === '/api/roguelike/economy' && request.method === 'GET') {
    const session = await verifySession(getCookie(request, SESSION_COOKIE), secret);
    if (!session) return jsonRes({ error: 'Sessão expirada.' }, 401);
    const r = await env.DB.prepare("SELECT COALESCE(economy_json, '{}') AS economy_json FROM users WHERE id = ?").bind(session.uid).first();
    return jsonRes({ ok: true, economy: sanitizeEconomy(r ? r.economy_json : '{}') });
  }

  if (path === '/api/roguelike/shop/buy' && request.method === 'POST') {
    const session = await verifySession(getCookie(request, SESSION_COOKIE), secret);
    if (!session) return jsonRes({ error: 'Sessão expirada.' }, 401);
    let body = {};
    try { body = await request.json(); } catch (e) { return jsonRes({ error: 'JSON inválido.' }, 400); }
    const itemId = String(body.itemId || '');
    const item = SHOP_CATALOG[itemId];
    if (!item) return jsonRes({ error: 'Item não encontrado na loja.' }, 404);
    const r = await env.DB.prepare("SELECT COALESCE(economy_json, '{}') AS economy_json FROM users WHERE id = ?").bind(session.uid).first();
    const ec = sanitizeEconomy(r ? r.economy_json : '{}');
    const curQty = Number(ec.owned[itemId] || 0);
    if (curQty >= item.maxOwn) return jsonRes({ error: 'Limite máximo já atingido para este item.' }, 400);
    if (ec.credits < item.credits || ec.fragments < item.fragments) {
      return jsonRes({ error: 'Créditos UESC ou Fragmentos Rampantes insuficientes.' }, 400);
    }
    ec.credits -= item.credits;
    ec.fragments -= item.fragments;
    ec.owned[itemId] = curQty + 1;
    if (item.cat === 'skin' && item.skinKey) ec.equippedSkin = item.skinKey;
    await env.DB.prepare('UPDATE users SET economy_json = ?, updated_at = ? WHERE id = ?')
      .bind(JSON.stringify(ec), Date.now(), session.uid).run();
    return jsonRes({ ok: true, economy: ec });
  }

  if (path === '/api/roguelike/shop/equip' && request.method === 'POST') {
    const session = await verifySession(getCookie(request, SESSION_COOKIE), secret);
    if (!session) return jsonRes({ error: 'Sessão expirada.' }, 401);
    let body = {};
    try { body = await request.json(); } catch (e) { return jsonRes({ error: 'JSON inválido.' }, 400); }
    const r = await env.DB.prepare("SELECT COALESCE(economy_json, '{}') AS economy_json FROM users WHERE id = ?").bind(session.uid).first();
    const ec = sanitizeEconomy(r ? r.economy_json : '{}');
    if (typeof body.title === 'string') {
      if (body.title === '') {
        ec.equippedTitle = '';
      } else if (['CryoRunner', '//:DEICIDA', 'ExterminadorIA', 'ArquitetoCaos', 'AlemAbismo', 'SangueFrio', 'ArautoVoid', 'PrimogenitoVoid', 'InfinitoMaisUm'].includes(body.title) && ec.unlockedTitles.includes(body.title)) {
        ec.equippedTitle = body.title;
      } else {
        return jsonRes({ error: 'Título bloqueado. Complete o requisito no Setor 30 para desbloquear.' }, 403);
      }
    }
    if (typeof body.skin === 'string') {
      ec.equippedSkin = body.skin.slice(0, 24);
    }
    await env.DB.prepare('UPDATE users SET economy_json = ?, updated_at = ? WHERE id = ?')
      .bind(JSON.stringify(ec), Date.now(), session.uid).run();
    return jsonRes({ ok: true, economy: ec });
  }

  if (path === '/api/roguelike/shop/consume' && request.method === 'POST') {
    const session = await verifySession(getCookie(request, SESSION_COOKIE), secret);
    if (!session) return jsonRes({ error: 'Sessão expirada.' }, 401);
    let body = {};
    try { body = await request.json(); } catch (e) { return jsonRes({ error: 'JSON inválido.' }, 400); }
    const itemId = String(body.itemId || '');
    const item = SHOP_CATALOG[itemId];
    if (!item || item.cat !== 'consumable') return jsonRes({ error: 'Consumível inválido.' }, 400);
    const r = await env.DB.prepare("SELECT COALESCE(economy_json, '{}') AS economy_json FROM users WHERE id = ?").bind(session.uid).first();
    const ec = sanitizeEconomy(r ? r.economy_json : '{}');
    if (!ec.owned[itemId] || ec.owned[itemId] <= 0) return jsonRes({ error: 'Sem estoque deste consumível.' }, 400);
    ec.owned[itemId] -= 1;
    if (ec.owned[itemId] <= 0) delete ec.owned[itemId];
    await env.DB.prepare('UPDATE users SET economy_json = ?, updated_at = ? WHERE id = ?')
      .bind(JSON.stringify(ec), Date.now(), session.uid).run();
    return jsonRes({ ok: true, economy: ec });
  }

  // Legacy endpoint intentionally disabled so old/tampered clients cannot inject scores
  if (path === '/api/roguelike/score' && request.method === 'POST') {
    return jsonRes({ error: 'Sistema de pontuação atualizado (v3.0.0 blindado). Recarregue a página para jogar na nova temporada.' }, 410);
  }

  let body = {};
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    try { body = await request.json(); } catch (e) { return jsonRes({ error: 'JSON inválido.' }, 400); }
  }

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

    // Anti-cheat on signup: allow up to MAX_LOCAL_MIGRATION_ROLLS organic pre-signup rolls;
    // block suspiciously inflated localStorage payloads and flag the account.
    const incoming = sanitizeData(body.localData);
    const incomingCodex = countCodex(incoming);
    let cleanData = incoming;
    const initialFlags = [];
    if (incomingCodex > MAX_LOCAL_MIGRATION_ROLLS) {
      cleanData = emptyProgressKeepingPrefs(incoming);
      initialFlags.push({
        code: 'MIGRACAO_SUSPEITA_BLOQUEADA',
        detail: `Tentou criar conta já trazendo ${incomingCodex}/400 logs do navegador (limite anti-cheat: ${MAX_LOCAL_MIGRATION_ROLLS}).`,
        ts: Date.now()
      });
    }

    const now = Date.now();
    const res = await env.DB.prepare(
      'INSERT INTO users (nick, nick_key, pass_hash, pass_salt, recovery_hash, recovery_salt, data_json, flags_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(nick, nickKey, passObj.hash, passObj.salt, recObj.hash, recObj.salt, JSON.stringify(cleanData), JSON.stringify(initialFlags), now, now).run();

    const uid = res.meta && res.meta.last_row_id ? res.meta.last_row_id : null;
    const token = await signSession({ uid, nick, exp: Math.floor(now / 1000) + SESSION_TTL_SEC }, secret);
    if (Number(row.banned || 0) === 1) {
      return jsonRes({ error: 'Conta suspensa pelo ADM' + (row.ban_reason ? (': ' + row.ban_reason) : '.') }, 403);
    }
    await clearFailures(env.DB, rlKey);

    return jsonRes(
      { ok: true, user: { nick, isAdmin: isAdminNick(nick, env) }, recoveryCode, data: cleanData, updatedAt: now },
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

    const row = await env.DB.prepare('SELECT id, nick, pass_hash, pass_salt, data_json, COALESCE(banned, 0) AS banned, COALESCE(ban_reason, "") AS ban_reason FROM users WHERE nick_key = ?').bind(nickKey).first();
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
    // Cloud D1 is authoritative on login (prevents localStorage injection before login)
    const cloudData = sanitizeData(JSON.parse(row.data_json));
    const now = Date.now();
    const token = await signSession({ uid: row.id, nick: row.nick, exp: Math.floor(now / 1000) + SESSION_TTL_SEC }, secret);
    return jsonRes(
      { ok: true, user: { nick: row.nick, isAdmin: isAdminNick(row.nick, env) }, data: cloudData, updatedAt: now },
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
      { ok: true, user: { nick: row.nick, isAdmin: isAdminNick(row.nick, env) }, recoveryCode: newRecoveryCode, data: sanitizeData(JSON.parse(row.data_json)), updatedAt: now },
      200,
      { 'Set-Cookie': makeSessionCookie(token, SESSION_TTL_SEC) }
    );
  }

  // POST /api/roll — Server-Authoritative Anti-Cheat Daily Roll (enforces UTC-3 12h cycle & server RNG)
  if (path === '/api/roll' && request.method === 'POST') {
    const token = getCookie(request, SESSION_COOKIE);
    const sess = await verifySession(token, secret);
    if (!sess) return jsonRes({ error: 'Sessão expirada. Entre novamente.' }, 401);

    const row = await env.DB.prepare('SELECT id, nick, data_json FROM users WHERE id = ?').bind(sess.uid).first();
    if (!row) return jsonRes({ error: 'Conta não encontrada.' }, 404);

    const value = Number(body.value);
    const bounces = Math.max(0, Math.min(50, Math.floor(Number(body.bounces) || 0)));
    if (!Number.isInteger(value) || value < 1 || value > 20) {
      await appendFlag(env.DB, row.id, 'FACE_INVALIDA', `Enviou valor de face inválido: ${body.value}`);
      return jsonRes({ error: 'Valor de face inválido.' }, 400);
    }

    const d = sanitizeData(JSON.parse(row.data_json));
    const now = Date.now();
    const slotInfo = getServerSlotInfo(now);

    // Strictly enforce 1 roll per 12h server slot (immune to phone/PC clock manipulation!)
    const existing = d.history.find((item) => getHistorySlotKey(item) === slotInfo.slotKey);
    if (existing) {
      await appendFlag(env.DB, row.id, 'TENTATIVA_FORA_DO_CICLO', `Tentou rolar novamente no ciclo ${slotInfo.slotKey} já concluído.`);
      return jsonRes({ error: 'Ciclo atual já foi concluído no servidor.', data: d }, 429);
    }

    const key = String(value);
    const wasNewFace = !d.discovered[key];
    d.discovered[key] = (d.discovered[key] || 0) + 1;

    if (d.lastRollDate !== slotInfo.dateKey) {
      if (d.lastRollDate === slotInfo.yestKey) d.streak += 1;
      else d.streak = 1;
      if (d.streak > d.bestStreak) d.bestStreak = d.streak;
      d.lastRollDate = slotInfo.dateKey;
    }

    if (!Array.isArray(d.unlockedPhrases[key])) d.unlockedPhrases[key] = [];
    const unlocked = d.unlockedPhrases[key];
    const remaining = [];
    for (let i = 0; i < 20; i++) {
      if (!unlocked.includes(i)) remaining.push(i);
    }

    let phraseIdx;
    if (remaining.length > 0) {
      phraseIdx = remaining[secureRandInt(remaining.length)];
    } else {
      const lastIdx = d.lastPhraseByNum[key];
      let tries = 0;
      do {
        phraseIdx = secureRandInt(20);
        tries++;
      } while (phraseIdx === lastIdx && tries < 6);
    }

    d.lastPhraseByNum[key] = phraseIdx;
    const isNewPhrase = !unlocked.includes(phraseIdx);
    if (isNewPhrase) {
      unlocked.push(phraseIdx);
      unlocked.sort((a, b) => a - b);
    }

    const rollRecord = {
      date: slotInfo.dateKey,
      slot: slotInfo.slotKey,
      ts: now,
      value,
      phraseIdx,
      bounces,
      isNew: wasNewFace,
      isNewPhrase,
      verified: true
    };
    d.history.unshift(rollRecord);
    if (d.history.length > 730) d.history = d.history.slice(0, 730);

    await env.DB.prepare('UPDATE users SET data_json = ?, updated_at = ? WHERE id = ?')
      .bind(JSON.stringify(d), now, row.id).run();

    return jsonRes({ ok: true, roll: rollRecord, data: d, updatedAt: now });
  }

  // POST /api/sync — Preferences-only sync (blocks client-side Codex/history tampering!)
  if (path === '/api/sync' && request.method === 'POST') {
    const token = getCookie(request, SESSION_COOKIE);
    const sess = await verifySession(token, secret);
    if (!sess) return jsonRes({ error: 'Sessão expirada. Entre novamente.' }, 401);

    const row = await env.DB.prepare('SELECT id, data_json FROM users WHERE id = ?').bind(sess.uid).first();
    if (!row) return jsonRes({ error: 'Conta não encontrada.' }, 404);

    const current = sanitizeData(JSON.parse(row.data_json));
    const incoming = sanitizeData(body.data);
    const now = Date.now();

    let nextData;
    if (body.replace === true && body.resetSelf === true) {
      nextData = emptyProgressKeepingPrefs(incoming);
    } else {
      // Detect attempted DevTools Codex injection
      if (countCodex(incoming) > countCodex(current)) {
        await appendFlag(
          env.DB,
          row.id,
          'TENTATIVA_INJECAO_CODEX',
          `Cliente enviou ${countCodex(incoming)}/400 logs via /api/sync (servidor tinha ${countCodex(current)}/400). Bloqueado.`
        );
      }
      // Only accept preference updates from /api/sync; Codex & history stay server-authoritative!
      nextData = Object.assign({}, current, {
        theme: incoming.theme,
        sound: incoming.sound,
        music: incoming.music,
        musicVol: incoming.musicVol,
        vibrate: incoming.vibrate
      });
    }

    await env.DB.prepare('UPDATE users SET data_json = ?, updated_at = ? WHERE id = ?')
      .bind(JSON.stringify(nextData), now, row.id).run();
    return jsonRes({ ok: true, data: nextData, updatedAt: now });
  }



  return jsonRes({ error: 'Endpoint não encontrado.' }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(request, env, url);
      } catch (err) {
        return jsonRes({ error: 'Erro no servidor: ' + (err && err.message ? err.message : 'falha interna') }, 500);
      }
    }
    const res = await env.ASSETS.fetch(request);
    if (res.status === 404 && request.method === 'GET') {
      url.pathname = '/index.html';
      return env.ASSETS.fetch(new Request(url, request));
    }
    return res;
  }
};
