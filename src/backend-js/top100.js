/**
 * Fetches Jagex's own official GE Top 100 Price Rises / Price Falls lists:
 *   https://secure.runescape.com/m=itemdb_rs/top100?list=2  (rises)
 *   https://secure.runescape.com/m=itemdb_rs/top100?list=3  (falls)
 *
 * Distinct from every other signal GEnius computes — this is Jagex's own
 * official ranking, not something derived from the WeirdGloop dump or the
 * wiki's live-price API. Asked (2026-08-10): a RS3 YouTuber covers
 * these two pages weekly, and the user wants them surfaced in the app both
 * because they're genuinely useful and as a way to put GEnius in front of
 * that audience.
 *
 * Each row links to https://secure.runescape.com/.../viewitem?obj=<id> —
 * that id is the same item id GEnius already uses everywhere else, so
 * rows are matched against the local catalogue by id, not by fuzzy name
 * matching (name text is unreliable — e.g. "Resonant anima of Ful"
 * appears truncated with a trailing "..." on Jagex's own page for long
 * names in some layouts).
 */

const path = require('path');
const storage = require('./storage.js');

const _DIR = __dirname;
// Dev-only fallback — lands in the repo's data/ folder when top100.js is run
// standalone/tested directly. The packaged app's "files" list only ships
// src/**, assets/**, and node_modules/** (see package.json's build.files) —
// the repo-root data/ folder isn't included in app.asar at all, and asar is
// read-only at runtime regardless. The real path, always used once run.js
// passes a real dataDir through, is the same per-install writable directory
// everything else (history, snapshots, untradeable cache) already uses —
// same pattern as untradeable.js's load().
const _DEV_FALLBACK_CACHE_PATH = path.join(_DIR, '..', '..', 'data', 'top100.json');
const CACHE_TTL = 3600 * 1000; // 1 hour — this list itself only moves slowly, no need to hit it every 15-min fetch cycle

const _HEADERS = { 'User-Agent': 'GEnius-app/2.5 (RS3 GE tracker; contact: github.com/VonDerThWood/GE-Intelligence)' };
const _URL = (list, scale) => `https://secure.runescape.com/m=itemdb_rs/top100?list=${list}&scale=${scale}`;
// Jagex's own "Time Period" selector on this page — 0:7 days, 1:1 month,
// 2:3 months, 3:6 months. Confirmed by reading the actual dropdown link
// hrefs (top100?list=2&scale=N), not documented anywhere. Same 4 windows
// GEnius's own real-time equivalent (api.js's getRealTimeMovers) uses, so
// both sides of the Dashboard's Top Movers view share one period picker.
const SCALES = { 7: 0, 30: 1, 90: 2, 180: 3 };

function _parseRows(html) {
  const rows = [];
  const trBlocks = html.match(/<tr>[\s\S]*?<\/tr>/g) || [];
  for (const block of trBlocks) {
    const objMatch = block.match(/obj=(\d+)/);
    const nameMatch = block.match(/alt="([^"]+)"/);
    const pctMatch = block.match(/class='change (positive|negative)'>\s*<a[^>]*>([+\-]?[\d.]+)%<\/a>/);
    if (!objMatch || !nameMatch || !pctMatch) continue;
    const numMatches = [...block.matchAll(/<td[^>]*>\s*<a[^>]*>([\d.,]+[kmb]?)<\/a>\s*<\/td>/gi)];
    rows.push({
      id: Number(objMatch[1]),
      name: nameMatch[1],
      startPrice: numMatches[0] ? numMatches[0][1] : null,
      endPrice: numMatches[1] ? numMatches[1][1] : null,
      gpChange: numMatches[2] ? numMatches[2][1] : null, // Jagex's own "Total Rise"/"Total Fall" column
      // pctMatch[2] already carries its own sign from the page's own text
      // ("-50%", "+66%") — pctMatch[1] (the positive/negative CSS class)
      // is just a redundant confirmation of the same sign, not something
      // to multiply in on top of it. Doing both was a double-negative:
      // "-50" (already negative) times -1 (from the "negative" class)
      // produced +50, silently flipping every Falls row positive.
      pct: parseFloat(pctMatch[2]),
    });
  }
  return rows;
}

async function _fetchList(listNum, scale) {
  const res = await fetch(_URL(listNum, scale), { headers: _HEADERS, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  // Since the Dec 2026 site relaunch these pages redirect to the homepage.
  if (res.redirected && !/top100/.test(res.url || '')) throw new Error('page removed (redirects to ' + res.url + ')');
  const html = await res.text();
  return _parseRows(html);
}

// GEnius's own GE guide-price Top 100 (2026-12-07). Jagex removed its Top 100
// pages in the Dec 2026 site relaunch, so the same lists are built from the
// guide-price history GEnius already keeps: guide price now vs the guide price
// 7/30/90/180 days ago, biggest rises and falls. Built once a day (it reads every
// history file), cached in top100_own.json.
const MAX_STALE_JAGEX = 2 * 86400000; // never show a saved Jagex list older than this
const fmtN = n => Math.round(n).toLocaleString('en-US');
async function _buildOwn(items, dataDir) {
  const cachePath = path.join(dataDir, 'top100_own.json');
  const today = new Date().toISOString().slice(0, 10);
  const cached = await storage.readJSON(cachePath, null);
  if (cached && cached.day === today && cached.byWindow) return cached.byWindow;
  const historyDir = path.join(dataDir, 'history');
  const now = Date.now(), DAY = 86400000;
  const wins = Object.keys(SCALES).map(Number);
  const rows = Object.fromEntries(wins.map(w => [w, []]));
  let n = 0;
  for (const it of items || []) {
    if (!it || !it.id || it.untradeable || !(it.high > 0) || !(it.volume > 0)) continue;
    if (++n % 25 === 0) await new Promise(r => setTimeout(r, 0));
    let pts;
    try { pts = await storage.readDirItem(historyDir, String(it.id)); } catch (e) { continue; }
    if (!Array.isArray(pts) || pts.length < 2) continue;
    const ms = t => (t > 1e12 ? t : t * 1000);
    for (const w of wins) {
      const target = now - w * DAY;
      let start = null;
      for (let i = pts.length - 1; i >= 0; i--) { if (ms(pts[i].timestamp) <= target) { start = pts[i]; break; } }
      // Needs a real price from about then (not an item that didn't exist yet).
      if (!start || !(start.price > 0) || target - ms(start.timestamp) > 3 * DAY) continue;
      const end = it.high, pct = (end - start.price) / start.price * 100;
      if (!pct) continue;
      rows[w].push({ id: it.id, name: it.name, startPrice: fmtN(start.price), endPrice: fmtN(end),
        gpChange: fmtN(Math.abs(end - start.price)), pct: Math.round(pct * 10) / 10 });
    }
  }
  const byWindow = {};
  for (const w of wins) {
    const sorted = rows[w].sort((a, b) => b.pct - a.pct);
    byWindow[w] = { rises: sorted.filter(r => r.pct > 0).slice(0, 100),
      falls: sorted.filter(r => r.pct < 0).reverse().slice(0, 100) };
  }
  const total = Object.values(byWindow).reduce((s, w) => s + w.rises.length + w.falls.length, 0);
  console.log(`[top100] built GEnius's own list: ${total} rows from ${n} items`);
  if (total) { try { await storage.writeJSON(cachePath, { day: today, builtAt: now, byWindow }); } catch (e) { console.log(`[top100] own cache write failed: ${e.message}`); } }
  return byWindow;
}

// Jagex's pages if they ever come back; otherwise GEnius's own list.
// Returns { byWindow, source: 'jagex' | 'genius' }.
async function load(force = false, dataDir = null, items = null) {
  const own = async () => {
    if (!dataDir || !items) return { byWindow: {}, source: 'genius' };
    try { return { byWindow: await _buildOwn(items, dataDir), source: 'genius' }; }
    catch (e) { console.log(`[top100] own list failed: ${e.message}`); return { byWindow: {}, source: 'genius' }; }
  };
  const cachePath = dataDir ? path.join(dataDir, 'top100.json') : _DEV_FALLBACK_CACHE_PATH;
  const cached = await storage.readJSON(cachePath, null);
  const fresh = cached && (Date.now() - (cached.fetchedAt || 0));
  if (!force && cached && fresh < CACHE_TTL) {
    return { byWindow: cached.byWindow, source: 'jagex' };
  }
  // Jagex's pages are gone (Dec 2026): only re-try them once a day.
  if (!force && cached && cached.goneAt && Date.now() - cached.goneAt < 86400000) return own();

  const byWindow = {};
  try {
    for (const windowDays of Object.keys(SCALES)) {
      const scale = SCALES[windowDays];
      const [rises, falls] = await Promise.all([_fetchList(2, scale), _fetchList(3, scale)]);
      byWindow[windowDays] = { rises, falls };
    }
  } catch (e) {
    console.log(`[top100] Jagex fetch failed: ${e.message}`);
    if (/page removed/.test(e.message)) { try { await storage.writeJSON(cachePath, { ...(cached || {}), goneAt: Date.now() }); } catch (_) {} }
    if (cached && fresh < MAX_STALE_JAGEX && !/page removed/.test(e.message)) return { byWindow: cached.byWindow, source: 'jagex' };
    return own();
  }

  const total = Object.values(byWindow).reduce((n, w) => n + w.rises.length + w.falls.length, 0);
  console.log(`[top100] ${total} rows fetched across ${Object.keys(byWindow).length} windows`);
  if (!total) {
    if (cached && fresh < MAX_STALE_JAGEX) return { byWindow: cached.byWindow, source: 'jagex' };
    return own();
  }

  // Cache-write failure (shouldn't happen now that this is a real writable
  // dataDir, but was exactly the bug when this pointed at the read-only
  // asar path) must NOT discard data that was already successfully
  // fetched — caught separately from the fetch itself, not left to bubble
  // up and make run.js's caller think the whole fetch failed.
  try {
    await storage.writeJSON(cachePath, { fetchedAt: Date.now(), byWindow }, { pretty: true });
  } catch (e) {
    console.log(`[top100] Cache write failed (data still returned this run): ${e.message}`);
  }
  return { byWindow, source: 'jagex' };
}

module.exports = { load, SCALES };

if (require.main === module) {
  load(true).then(data => {
    for (const [win, {rises, falls}] of Object.entries(data.byWindow)) {
      console.log(`\n${win}d: ${rises.length} rises / ${falls.length} falls — top rise: ${rises[0]?.name} +${rises[0]?.pct}%`);
    }
  });
}
