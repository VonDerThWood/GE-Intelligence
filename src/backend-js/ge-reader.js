/**
 * GE offer reader (2026-11-04): turns OCR text from an opened Grand Exchange
 * offer into { side, name, quantity, price, filled, coins }. Dev mode only.
 * Reads the offer's detail screen, because that's what shows the real coins spent.
 * OCR can be wrong, so the app always shows the result for checking before saving.
 */

const toNum = s => Number(String(s).replace(/[^\d]/g, ''));

// The longest catalogue name found on a line, so "Dragon dart tip" beats "Dart".
function findItem(lines, itemNames) {
  const lower = itemNames.map(n => [n, n.toLowerCase()]).sort((a, b) => b[1].length - a[1].length);
  for (const line of lines) {
    const l = line.toLowerCase();
    for (const [name, low] of lower) {
      const at = l.indexOf(low);
      if (at < 0) continue;
      const before = l[at - 1], after = l[at + low.length];
      if ((!before || !/[a-z]/.test(before)) && (!after || !/[a-z]/.test(after))) return name;
    }
  }
  return null;
}

function parseOffer(text, itemNames = []) {
  const lines = String(text || '').split('\n').map(l => l.trim()).filter(Boolean);
  const out = { side: null, name: null, quantity: null, price: null, filled: null, coins: null };

  const headIdx = lines.findIndex(l => /\b(buy|sell)\s*offer\b/i.test(l));
  if (headIdx >= 0) {
    out.side = /\bsell\s*offer\b/i.test(lines[headIdx]) ? 'sell' : 'buy';
    // The item name sits on the same line as "Buy Offer", to its right.
    const rest = lines[headIdx].replace(/^.*?\b(?:buy|sell)\s*offer\b/i, '');
    out.name = findItem([rest, ...lines.slice(headIdx + 1, headIdx + 3)], itemNames);
  }

  // The line under "Quantity: / Your price per item:" has both numbers.
  let boxQty = null, boxPrice = null;
  const qIdx = lines.findIndex(l => /quantity/i.test(l));
  if (qIdx >= 0) {
    for (const l of lines.slice(qIdx + 1, qIdx + 3)) {
      const nums = l.match(/\d[\d,]*/g);
      if (nums && nums.length >= 2) {
        out.quantity = toNum(nums[0]);
        out.price = toNum(nums[nums.length - 1]);
        boxQty = out.quantity; boxPrice = out.price;
        break;
      }
    }
  }

  // "bought 12,397 so far for 71,282,750 coins", "sold 8,173 so far and received
  // 24,429,097 coins". The sold figure is after GE tax. A FINISHED offer drops the
  // "so far": "You sold 50,000 and received 318,451,000 coins" (2026-11-13:
  // his completed Orgone sale read as 0 sold).
  const fills = text && String(text).match(/\b(bought|sold)\s+([\d,]+)\s+(?:so\s+far\s+)?(?:for|and\s+received)\s+([\d,]+)\s+coins/i);
  if (fills) {
    out.filled = toNum(fills[2]);
    out.coins = toNum(fills[3]);
    if (!out.side) out.side = /sold/i.test(fills[1]) ? 'sell' : 'buy';
    // If the quantity line didn't read, the progress bar has it: "8,173 / 16,097".
    if (out.quantity == null) {
      for (const m of String(text).matchAll(/([\d,]{1,})\s*[\/|]\s*([\d,]{3,})/g)) {
        if (toNum(m[1]) === out.filled && toNum(m[2]) >= out.filled) { out.quantity = toNum(m[2]); break; }
      }
    }
  }
  // The offer's total sits on its own line: "48,113,933 coins".
  for (const l of lines) {
    if (/so\s+far/i.test(l)) continue;
    const t = l.match(/(\d[\d,]{3,})\s+coins/i);
    if (t) { out.total = toNum(t[1]); break; }
  }
  // The total settles it when the boxes misread (the 1 / 10 / 100 buttons can pass
  // for numbers): the quantity is a number on screen that divides it into a whole
  // price, and it can't be less than what's filled.
  if (out.total && out.side) {
    const keep = 0.98;
    const fits = q => {
      if (!(q > 0) || q < (out.filled || 0)) return null;
      const each = out.total / q / (out.side === 'sell' ? keep : 1);
      const p = Math.round(each);
      return p >= 1 && Math.abs(each - p) * q <= Math.max(2, q * 0.01) / (out.side === 'sell' ? keep : 1) ? p : null;
    };
    const matches = (q, p) => q && p && Math.abs(q * p * (out.side === 'sell' ? keep : 1) - out.total) <= Math.max(2, q * 0.01);
    if (!matches(out.quantity, out.price)) {
      const numbers = [...new Set((String(text).match(/\d[\d,]*/g) || []).map(toNum))]
        .filter(n => n > 0 && n !== out.total && n !== out.coins).sort((a, b) => b - a);
      const seen = new Set(numbers);
      // Best: both numbers are on screen. Next: the quantity is, and the price follows.
      // A total fits both ways round (1,000 x 60,000 or 60,000 x 1,000). What's been
      // paid per item picks the real price; failing that, quantity is on screen first.
      const raw = (String(text).match(/\d[\d,]*/g) || []).map(toNum);
      const paid = out.filled > 0 && out.coins > 0 ? out.coins / out.filled : null;
      const paidFits = p => paid == null || (out.side === 'sell' ? paid >= p * keep - 0.01 : paid <= p + 0.01);
      const both = numbers.filter(q => seen.has(fits(q)));
      const pick = both.filter(q => paidFits(fits(q))).sort((a, b) => raw.indexOf(a) - raw.indexOf(b))[0]
        || numbers.find(q => fits(q) != null && paidFits(fits(q)));
      if (pick) { out.quantity = pick; out.price = fits(pick); }
      // Neither on screen: offers usually fill at their price, so coins / filled
      // gives the price, and the total then has to give a whole quantity.
      else if (out.filled > 0 && out.coins > 0) {
        const rate = out.side === 'sell' ? keep : 1;
        const p = Math.round(out.coins / out.filled / rate);
        const q = p > 0 ? Math.round(out.total / (p * rate)) : 0;
        if (q >= out.filled && matches(q, p)) { out.quantity = q; out.price = p; }
      }
    }
  }
  // A quantity below what's already filled can't be right, so leave it blank.
  if (out.quantity != null && out.filled != null && out.quantity < out.filled) { out.quantity = null; out.price = null; }
  // Did quantity and price come straight from their boxes? (Not worked out from the
  // total, which can land on a wrong pair that still multiplies out.) Tells a read of
  // a remembered screen spot that the whole offer box was really there.
  // Seen = the quantity really is on screen: in its box, or as the progress bar's
  // "filled / quantity" (2026-12-01: with the boxes unread, a crop worked the total
  // 66,542,000 into 80 x 848,750 instead of 7 x 9,700,000, and two passes agreed).
  const fromBoxes = boxQty != null && out.quantity === boxQty && out.price === boxPrice;
  const onBar = out.quantity != null && out.filled != null && [...String(text || '').matchAll(/([\d,]+)\s*[\/|]\s*([\d,]+)/g)]
    .some(m => toNum(m[1]) === out.filled && toNum(m[2]) === out.quantity);
  out.seen = fromBoxes || onBar;
  return out;
}

// Do the numbers agree with each other? The GE's total is quantity x price, less
// 2% tax on sells, and fills can't beat what the offer allows by much.
function offerAddsUp(o) {
  if (!o.side || !o.name || !o.quantity || !o.price || !o.total || o.filled == null || o.coins == null) return false;
  const gross = o.quantity * o.price;
  const expected = o.side === 'sell' ? gross * 0.98 : gross;
  if (Math.abs(o.total - expected) > Math.max(2, o.quantity * 0.01)) return false;
  if (o.filled > o.quantity) return false;
  if (o.filled === 0) return o.coins === 0;
  const each = o.coins / o.filled;
  return o.side === 'buy' ? each <= o.price + 0.01 : each >= o.price * 0.98 - 0.01;
}

const sameOffer = (a, b) => ['side', 'name', 'quantity', 'price', 'filled', 'coins'].every(k => a[k] === b[k]);

// Reads at several sizes. Confirmed means two reads agree and the numbers add up.
// Otherwise it returns the most complete read, for the person to check closely.
// The first two run side by side for speed; later ones only if those disagree.
async function readOfferPasses(readPass, passes) {
  const seen = await Promise.all(passes.slice(0, 2).map(readPass));
  // Agreeing reads only count if one of them saw the quantity on screen (see parseOffer).
  const agreed = () => seen.find((o, i) => offerAddsUp(o) && seen.some((s, j) => j !== i && sameOffer(s, o))
    && seen.some(s => s.seen && sameOffer(s, o)));
  if (agreed()) return { ...agreed(), confirmed: true };
  for (const p of passes.slice(2)) {
    seen.push(await readPass(p));
    if (agreed()) return { ...agreed(), confirmed: true };
  }
  const score = o => (offerAddsUp(o) ? 100 : 0) + ['side', 'name', 'quantity', 'price', 'filled', 'coins', 'total'].filter(k => o[k] != null).length;
  return { ...seen.sort((a, b) => score(b) - score(a))[0], confirmed: false };
}

// Where the offer box is, from a quick OCR of the whole screen shrunk by k
// (2026-12-01). Uses word boxes: the OCR joins side-by-side panels (friends list,
// GE, backpack) into one screen-wide line, so line boxes are useless here.
// Returns a rect in full-size pixels, or null.
function offerArea(data, width, height, k = 1) {
  const words = [];
  for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) for (const w of l.words || []) words.push(w);
  // "Sell Offer" can read as "SelOffer"; "so far" and "received" sit on the fills line.
  let key = words.filter(w => /offer|quantity|price|coins|received|^far\b/i.test(w.text));
  if (key.length < 3) return null;
  // Drop stray matches elsewhere on screen (chat, other panels): keep words near the middle of the rest.
  const mid = arr => arr.slice().sort((a, b) => a - b)[Math.floor(arr.length / 2)];
  const cx = mid(key.map(w => (w.bbox.x0 + w.bbox.x1) / 2)), cy = mid(key.map(w => (w.bbox.y0 + w.bbox.y1) / 2));
  key = key.filter(w => Math.abs((w.bbox.x0 + w.bbox.x1) / 2 - cx) < width * k * 0.25 && Math.abs((w.bbox.y0 + w.bbox.y1) / 2 - cy) < height * k * 0.25);
  if (key.length < 3) return null;
  let x0 = Infinity, y0 = Infinity, x1 = 0, y1 = 0;
  const grow = (a, b, c, d) => { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, c); y1 = Math.max(y1, d); };
  for (const { bbox } of key) grow(bbox.x0 - 20, bbox.y0 - 20, bbox.x1 + 20, bbox.y1 + 20);
  // Small screens often only read the bottom "... so far ... coins" line, so the
  // box is also sized from that line's text height h. Measured on Ben's screens
  // (2026-12-01): the offer box runs ~26-29h left, ~27-30h right, ~26-29h above
  // and ~4h below "received"; the margins allow for "far" and longer numbers.
  const anchor = key.find(w => /^far\b/i.test(w.text)) || key.find(w => /received/i.test(w.text));
  if (anchor) {
    const { x0: ax0, y0: ay0, x1: ax1, y1: ay1 } = anchor.bbox;
    const h = Math.max(6, ay1 - ay0), ax = (ax0 + ax1) / 2;
    grow(ax - 42 * h, ay0 - 34 * h, ax + 42 * h, ay1 + 7 * h);
  } else if (!key.some(w => /offer/i.test(w.text))) return null;
  const x = Math.max(0, Math.floor(x0 / k)), y = Math.max(0, Math.floor(y0 / k));
  return {
    x, y,
    width: Math.min(width, Math.ceil(x1 / k)) - x,
    height: Math.min(height, Math.ceil(y1 / k)) - y,
  };
}

module.exports = { parseOffer, offerAddsUp, readOfferPasses, offerArea };
