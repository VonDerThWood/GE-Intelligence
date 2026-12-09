/**
 * Grades the Almanac's recommended DXP plans against REAL trades from the
 * hourly archive (2026-11-11). Run after a DXP ends (or during it: legs
 * still in the future show as pending).
 *   node scripts/grade-almanac.js [startDate YYYY-MM-DD]
 * Defaults to the latest DXP in dxp_events.json.
 *
 * Plan days count from the DXP's start date at 00:00 UTC (day 0 = that day,
 * 0.5 = its second half). Each leg is priced over the 12 hours from that point:
 * a buy at the typical INSTANT-BUY price, a sell at the typical INSTANT-SELL
 * price (medians of the hourly averages, after dropping values more than 3x
 * from the window's median). That's what you'd realistically have got, not
 * the best tick. 2% tax on the sale (none under 50gp).
 * Also graded "with offers" (2026-11-13): buy at the instant-SELL price
 * and sell at the instant-BUY price, i.e. patient offers instead of paying the
 * spread. Elder seed's instant-buys swung 4.3k-32k in one day while sells sat
 * near 5k, so "instant" alone made the plan look far worse than it was.
 * A leg is flagged "wild" when its hourly prices on that side range more than
 * 3x low-to-high within the window.
 * Writes grades to data/almanac_grades/<start>.json next to the GEnius data.
 */
const fs = require('fs'), path = require('path');
const { createLiveHourly } = require('../src/backend-js/live-hourly.js');

const DATA = path.join(process.env.APPDATA, 'GEnius', 'data');
const HOUR = 3600000, DAY = 86400000, WINDOW_H = 12;
const lh = createLiveHourly({ dataDir: DATA });
const tax = p => (p >= 50 ? p * 0.98 : p);
const median = a => { const s = a.filter(x => x != null && x > 0).sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
const robust = a => { const m = median(a); return m == null ? null : median(a.filter(x => x != null && x > 0 && x <= m * 3 && x >= m / 3)); };

const events = JSON.parse(fs.readFileSync(path.join(DATA, 'dxp_events.json')));
const starts = [...new Set((events.events || events).map(e => (Array.isArray(e) ? e[1] : e.start)))].sort();
const args = process.argv.slice(2);
const phaseArg = args.includes('--phase') ? args[args.indexOf('--phase') + 1] : null;
const start = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--phase') || starts[starts.length - 1];
const t0 = Date.parse(start + 'T00:00:00Z');
const intel = JSON.parse(fs.readFileSync(path.join(DATA, 'dxp_intelligence.json')));
if (phaseArg === 'post') { gradePostEvent(); process.exit(0); }

const priceAt = (hours, day, side) => {
  const from = t0 + day * DAY, to = from + WINDOW_H * HOUR;
  if (to > Date.now()) return { pending: true };
  const win = hours.filter(h => h.t >= from && h.t < to);
  const other = side === 'buy' ? 'sell' : 'buy';
  const vals = win.map(h => h[side]).filter(x => x > 0);
  const wild = vals.length > 1 && Math.max(...vals) / Math.min(...vals) > 3;
  return { p: robust(vals), patient: robust(win.map(h => h[other])), wild, vol: win.reduce((a, h) => a + h.buyVol + h.sellVol, 0) };
};

const rows = [];
for (const [id, v] of Object.entries(intel)) {
  const r = v?.replay;
  if (!r?.passes) continue;
  const hours = lh.getItem(id, Math.ceil((Date.now() - t0) / DAY) + 3).map(h => ({ ...h, t: Date.parse(h.time + ':00:00Z') }));
  const first = r.buyFirst ? ['buy', r.buyDay] : ['sell', r.sellDay];
  const second = r.buyFirst ? ['sell', r.sellDay] : ['buy', r.buyDay];
  const a = priceAt(hours, first[1], first[0]), b = priceAt(hours, second[1], second[0]);
  let ret = null, patientRet = null, status = 'graded';
  if (a.pending || b.pending) status = 'pending';
  else if (a.p == null || b.p == null) status = 'no trades';
  else {
    ret = r.buyFirst ? tax(b.p) / a.p - 1 : tax(a.p) / b.p - 1;
    if (a.patient && b.patient) patientRet = r.buyFirst ? tax(b.patient) / a.patient - 1 : tax(a.patient) / b.patient - 1;
  }
  rows.push({ id, name: v.name, plan: r.buyFirst ? `buy d${r.buyDay}, sell d${r.sellDay}` : `sell d${r.sellDay}, buy back d${r.buyDay}`,
    first: Math.round(a.p || 0) || null, second: Math.round(b.p || 0) || null, ret: ret == null ? null : +(ret * 100).toFixed(1),
    withOffers: patientRet == null ? null : +(patientRet * 100).toFixed(1), wild: !!(a.wild || b.wild),
    typical: r.median, status, vol: (a.vol || 0) + (b.vol || 0) });
}
rows.sort((x, y) => (y.ret ?? -1e9) - (x.ret ?? -1e9));
const graded = rows.filter(r => r.status === 'graded');
const med = median(graded.map(r => r.ret + 1000)); // shift so negatives survive median()'s >0 filter
console.log(`DXP starting ${start}: ${rows.length} recommended plans | graded ${graded.length}, pending ${rows.filter(r => r.status === 'pending').length}, no trades ${rows.filter(r => r.status === 'no trades').length}`);
const medO = median(graded.filter(r => r.withOffers != null).map(r => r.withOffers + 1000));
if (graded.length) console.log(`made money: instant ${graded.filter(r => r.ret > 0).length}/${graded.length}, with offers ${graded.filter(r => r.withOffers > 0).length}/${graded.length} | typical result: instant ${med == null ? '-' : (med - 1000).toFixed(1) + '%'}, with offers ${medO == null ? '-' : (medO - 1000).toFixed(1) + '%'} (after tax) | wild markets: ${graded.filter(r => r.wild).length}`);
const pc = x => x == null ? '-' : (x > 0 ? '+' : '') + x + '%';
for (const r of rows) console.log(`${r.ret == null ? r.status.padStart(9) : pc(r.ret).padStart(9)} ${r.ret == null ? '' : ('(offers ' + pc(r.withOffers) + ')').padEnd(17)}${r.wild ? 'WILD ' : ''} ${r.name}  (${r.plan})  ${r.first ?? '-'} -> ${r.second ?? '-'}  [typical ${r.typical}%]`);
const outDir = path.join(DATA, 'almanac_grades');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, `${start}.json`), JSON.stringify({ start, gradedAt: new Date().toISOString(), method: 'hourly archive, robust 12h medians; ret = instant (buy at instant-buy, sell at instant-sell), withOffers = buy at instant-sell, sell at instant-buy; wild = a leg side ranged >3x in its window; 2% tax', rows }, null, 2));
console.log('saved', path.join(outDir, `${start}.json`));

/**
 * Post-Event mode (2026-12-08): node scripts/grade-almanac.js [start] --phase post
 * Grades the Almanac's Post-Event phase (DXP end -> end + 21 days, the same
 * window as dxp_intelligence.js post_event) for one DXP.
 * Picks: same rows the Almanac tab lists for that phase (renderer.js allRows:
 * not debunked, 5+ events, volume ratio >= 0.5x, direction agreement >= 70%),
 * with the graded DXP itself taken OUT of the tally, so it's the list as it
 * stood before the result was known. Negligible (too small to bother) uses the
 * renderer's buildTradeIdea bar at the DXP-end live buy price and is graded apart.
 * Prices: daily live archive (data/live_history, [buy, buyVol, sell, sellVol]),
 * end day vs end + 21 days (nearest day within 2 if one is missing).
 *   rise: buy at end, sell at +21. instant = buy at instant-buy, sell at instant-sell;
 *         with offers = buy at instant-sell, sell at instant-buy.
 *   drop: sell at end, buy back at +21 (or simply: selling at the end beat holding).
 * hit = the mid price moved the predicted way; "clear" = by 3%+ (the Almanac's own bar).
 * wild = a side ranged >3x across the 22 days. newSource = item in new_source_drops.json
 * (any release up to the window's end). 2% tax, none under 50gp.
 * Writes data/almanac_grades/<start>-post.json.
 */
function gradePostEvent() {
  const ev = (events.events || events).map(e => (Array.isArray(e) ? e : [e.announced, e.start, e.end])).find(e => e[1] === start);
  if (!ev) { console.log('No DXP starting', start); return; }
  const endDay = ev[2], endMs = Date.parse(endDay + 'T00:00:00Z');
  const afterDay = new Date(endMs + 21 * DAY).toISOString().slice(0, 10);
  const debunked = new Set(['logs', 'oak logs', 'magic logs', 'yew logs', 'adamant bar', 'chaos rune', 'cadmium red', 'soapstone', 'ruby', 'xp capacitor 5000 (charged)']);
  const isDebunked = n => { n = (n || '').toLowerCase(); return debunked.has(n) || n.includes('wood spirit'); };

  // Daily archive: read each month file once.
  const days = {};
  const lhDir = path.join(DATA, 'live_history');
  for (const f of fs.readdirSync(lhDir).filter(f => /^\d{4}-\d{2}\.json$/.test(f))) {
    if (f.slice(0, 7) < endDay.slice(0, 7) || f.slice(0, 7) > afterDay.slice(0, 7)) continue;
    Object.assign(days, JSON.parse(fs.readFileSync(path.join(lhDir, f))).days || {});
  }
  const dayList = Object.keys(days).sort().filter(d => d >= endDay && d <= afterDay);
  if (!dayList.includes(afterDay)) console.log(`NOTE: ${afterDay} not in the live archive yet (latest ${dayList[dayList.length - 1]}); grading what's there.`);
  const rowOn = (id, d) => {
    for (const k of [0, -1, 1, -2, 2]) {
      const dd = new Date(Date.parse(d + 'T00:00:00Z') + k * DAY).toISOString().slice(0, 10);
      const r = days[dd]?.[id];
      if (r && r[0] > 0 && r[2] > 0) return { date: dd, buy: r[0], sell: r[2], vol: (r[1] || 0) + (r[3] || 0) };
    }
    return null;
  };
  let newSrc = {};
  try {
    const ns = JSON.parse(fs.readFileSync(path.join(DATA, 'new_source_drops.json')));
    for (const r of Object.values(ns.releases || {})) if (r.date <= afterDay) for (const id of Object.keys(r.items || {})) newSrc[id] = `${r.name} (${r.date})`;
  } catch {}

  const rows = [];
  for (const [id, v] of Object.entries(intel)) {
    if (id === '_meta' || !v?.phases?.post_event || isDebunked(v.name)) continue;
    const ph = v.phases.post_event;
    const before = (ph.events || []).filter(e => e.event_start !== start); // as it stood before this DXP
    const rise = before.filter(e => e.direction === 'rise').length, drop = before.filter(e => e.direction === 'drop').length, total = before.length;
    if (total < 5) continue;
    if (ph.avg_vol_ratio != null && ph.avg_vol_ratio < 0.5) continue;
    const dir = rise >= drop ? 'rise' : 'drop';
    const ratio = (dir === 'rise' ? rise : drop) / total;
    if (ratio < 0.7) continue;
    const a = rowOn(id, endDay), b = rowOn(id, afterDay);
    // Negligible: renderer buildTradeIdea + NEGLIGIBLE_* bars, at the DXP-end live buy.
    const pcts = before.map(e => e.pct).sort((x, y) => x - y);
    const medPct = pcts.length % 2 ? pcts[pcts.length >> 1] : (pcts[pcts.length / 2 - 1] + pcts[pcts.length / 2]) / 2;
    let negligible = Math.abs(medPct) < 3;
    const t = v.timing, price = a?.buy;
    if (t && price && t.best_buy_day_offset != null && t.best_sell_day_offset != null && t.best_buy_pct_median != null && t.best_sell_pct_median != null) {
      const limit = v.limit || null;
      let netPct, perItem;
      if (v.replay) { netPct = v.replay.median; perItem = Math.round(price * v.replay.median / 100); }
      else { const bp = Math.round(price * (1 + t.best_buy_pct_median / 100)), sp = Math.round(price * (1 + t.best_sell_pct_median / 100)); perItem = tax(sp) - bp; netPct = bp ? perItem / bp * 100 : 0; }
      negligible = netPct < 2 || (limit != null && perItem * limit < 100000);
    }
    const row = { id, name: v.name, dir, score: `${dir === 'rise' ? rise : drop}/${total}`, ratio: +ratio.toFixed(2), typical: +medPct.toFixed(1),
      volRatio: ph.avg_vol_ratio, negligible, newSource: newSrc[id] || null, status: 'graded' };
    if (!a || !b) { row.status = 'no trades'; rows.push(row); continue; }
    const mid = x => (x.buy + x.sell) / 2;
    const move = (mid(b) / mid(a) - 1) * 100;
    const series = dayList.map(d => days[d]?.[id]).filter(Boolean);
    const wildSide = k => { const vals = series.map(r => r[k]).filter(x => x > 0); return vals.length > 1 && Math.max(...vals) / Math.min(...vals) > 3; };
    let instant, offers;
    if (dir === 'rise') { instant = tax(b.sell) / a.buy - 1; offers = tax(b.buy) / a.sell - 1; }
    else { instant = tax(a.sell) / b.buy - 1; offers = tax(a.buy) / b.sell - 1; }
    Object.assign(row, { from: a, to: b, move: +move.toFixed(1), hit: dir === 'rise' ? move > 0 : move < 0,
      clear: dir === 'rise' ? move > 3 : move < -3, instant: +(instant * 100).toFixed(1), withOffers: +(offers * 100).toFixed(1),
      wild: wildSide(0) || wildSide(2), vol: Math.round(series.reduce((s, r) => s + (r[1] || 0) + (r[3] || 0), 0) / (series.length || 1)) });
    rows.push(row);
  }
  rows.sort((x, y) => (y.withOffers ?? -1e9) - (x.withOffers ?? -1e9));

  const pc = x => x == null ? '-' : (x > 0 ? '+' : '') + x + '%';
  const medOf = a => { const m = median(a.map(x => x + 1000)); return m == null ? null : +(m - 1000).toFixed(1); };
  const summary = (label, list) => {
    const g = list.filter(r => r.status === 'graded');
    const s = { label, picks: list.length, graded: g.length, hits: g.filter(r => r.hit).length, clear: g.filter(r => r.clear).length,
      instantWins: g.filter(r => r.instant > 0).length, offerWins: g.filter(r => r.withOffers > 0).length,
      typicalMove: medOf(g.map(r => r.move)), typicalInstant: medOf(g.map(r => r.instant)), typicalOffers: medOf(g.map(r => r.withOffers)) };
    console.log(`${label}: ${s.picks} picks, ${s.graded} graded | right direction ${s.hits}/${s.graded} (clear 3%+: ${s.clear}) | made money instant ${s.instantWins}/${s.graded}, with offers ${s.offerWins}/${s.graded} | typical move ${pc(s.typicalMove)}, instant ${pc(s.typicalInstant)}, offers ${pc(s.typicalOffers)}`);
    return s;
  };
  console.log(`Post-Event phase for DXP ${start} (end ${endDay} -> ${afterDay})`);
  const clean = rows.filter(r => !r.negligible && !r.wild && !r.newSource);
  const summaries = [
    summary('Confirmed (not negligible)', rows.filter(r => !r.negligible)),
    summary('  ...clean (no wild, no new source)', clean),
    summary('  ...rise calls', clean.filter(r => r.dir === 'rise')),
    summary('  ...drop calls', clean.filter(r => r.dir === 'drop')),
    summary('Wild markets', rows.filter(r => !r.negligible && r.wild)),
    summary('New drop source', rows.filter(r => !r.negligible && r.newSource)),
    summary('Negligible tier', rows.filter(r => r.negligible)),
  ];
  for (const r of rows) console.log(`${r.status !== 'graded' ? r.status.padStart(9) : pc(r.withOffers).padStart(9)} ${r.status !== 'graded' ? '' : ('(instant ' + pc(r.instant) + ', move ' + pc(r.move) + ')').padEnd(30)}${r.negligible ? 'NEGL ' : ''}${r.wild ? 'WILD ' : ''}${r.newSource ? 'NEWSRC ' : ''}${r.hit === false ? 'MISS ' : ''}${r.name} [${r.dir} ${r.score}, typical ${pc(r.typical)}]${r.from ? `  ${r.from.buy}/${r.from.sell} -> ${r.to.buy}/${r.to.sell}` : ''}`);
  const outDir = path.join(DATA, 'almanac_grades');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, `${start}-post.json`), JSON.stringify({ start, phase: 'post_event', window: [endDay, afterDay], gradedAt: new Date().toISOString(),
    method: 'daily live archive, end day vs end+21; picks = Almanac post_event rows (>=70% agreement, 5+ events, vol >=0.5x) with this DXP removed from the tally; rise: buy end, sell +21; drop: sell end, buy back +21; instant pays the spread, withOffers = patient offers; 2% tax', summaries, rows }, null, 2));
  console.log('saved', path.join(outDir, `${start}-post.json`));
}
