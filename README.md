# GEnius — RuneScape 3 Grand Exchange Intelligence

A free, open-source market tool for RuneScape 3's Grand Exchange, on **Windows** and **Android**. Track prices, find flips and money makers, plan around Double XP, manage your portfolio, and get warned before Jagex moves your items.

No account, no server, no subscription. Everything runs on your own devices, and your data stays there.

---

## Get it

- **Windows:** download the latest `GEnius Setup x.x.x.exe` from the [Releases](../../releases) page and run it. Windows may show a SmartScreen warning (the app isn't code-signed): click "More info" → "Run anyway".
- **Android:** in closed testing on Google Play. Want in? Email **vonderthwood@gmail.com**.

First start takes about a minute: GEnius downloads the full price history in one file, then catches every item up to today in the background.

---

## Features

### On your phone and PC
- The same app and data on both. **Phone ↔ PC sync** over your home Wi-Fi: scan a QR code once, no accounts, nothing leaves your house. The PC only listens on networks you trust (Settings shows which), old messages can't be replayed, and the phone finds your PC again by itself if its address changes. The phone also syncs when you leave the app.
- **Google Drive sync** on desktop: one file in your own Drive, merged on every device (phone sign-in coming).
- **Background alerts** on Android: price alerts, watchlist and portfolio digests, Almanac flags, DXP news and reminders keep working with the app closed. **Live monitoring** checks every fetch interval. **Quiet hours** make notifications silent overnight. Digests replace the last one instead of piling up.
- Built for phones: pull to refresh, full-width search, readable charts, black theme by default (a GE-style theme is in Settings).

### Live prices
- Real instant-buy / instant-sell prices from the RuneScape Wiki, averaged over recent trades so one odd sale doesn't move the number.
- The full catalogue (7,000+ items) refreshes on an interval you choose (default 15 minutes).
- GEnius saves its own daily and hourly live-price archive, so history goes beyond the wiki's ~100-day window.

### Flips
Ranks the catalogue by real, repeatable margin after the 2% GE tax: **fill time** and **profit per 4 hours** from each side's recent trading, risk pills (Low / Medium / High), **↓ Still falling** tags, and checks that skip overpaying buyers, flukes, prices that are all over the place and thin markets. The Dashboard's **Good right now** box shows the top five.

### Charts
- Price charts with **30 / 90 / 200-day moving averages** and the **90-day median** line, each one a toggle.
- **Alert lines:** click the chart to place a price alert, drag it to move it. Or click a moving-average line to get an alert when the price crosses it.
- **Replay mode:** rewind an item to any past date, step forward day by day (or press play), and paper-trade with Buy here / Sell here to see how you'd have done against just holding.
- A live-price detail chart you can scrub with a finger, and (desktop, opt-in) your own **saved hourly** prices going back as far as you've kept them.

### Money Makers
Ten skills, all at live prices, alphabetical: **Archaeology** (collections, artefacts, disassembling materials for ancient components, including by auto disassembler), **Construction**, **Crafting**, **Divination**, **Farming** (herbs, flowers and allotments with the wiki's own yield formula: compost, tools, outfits, juju, Plant Power, Scroll of life, disease risk or protection), **Fletching**, **Herblore**, **Magic**, **Smithing** (every anvil product from scratch) and **Summoning**. Toggles for boosts like the Dungeoneering scrolls and Brooch of the Gods.

### GEnius Almanac
- **DXP plans** built from past Double XP events, tested against events they weren't built from, and **graded against real live trades** after each DXP. Plans that don't hold up are labelled, not recommended. Each plan gives a price and a date: "Bid ~X each, until about…" or "List at ~X each, by about…". Bids that are in a long decline get a warning.
- **Seasonal** patterns for Christmas, Halloween, Summer and Easter, graded the same way ("Broke in 2026" when a pattern stops working).
- **Game Updates** and **Launches**: how past updates moved prices, and every new item from launch to today.

### Notifications
Inbox, **Upcoming Changes** (items you hold or watch that an announced update may affect, with a Dismiss all button per section), **Almanac** flags, and **My Alerts**: price, percent move, signal, "stops falling" and date reminders. Desktop and push notifications, optional Discord webhook. Items Jagex removes from the GE are labelled **Removed from GE** instead of showing frozen prices.

### Portfolio and Watchlist
- Positions with live P&L after tax, risk badges, break-even, "since bought" ranges, sortable columns, a **Buy Planner** for buying across several 4-hour limits and accounts, conversions (e.g. logs → planks) and **net worth over time**. Export to spreadsheets.
- Watchlist with sorting and a Cards or List view.
- The item panel tells you **what to offer** to buy or sell, whether it's worth flipping, and how far the price is from normal. It also shows 7-day to 3-year changes and where the item drops.
- **GE offer reader** (desktop, in developer mode): press Shift+PrtSc with a GE offer open and GEnius reads it off your screen (item, quantity, price, how much has filled) and offers to add it to your Portfolio or Buy Planner, without double-counting fills it already logged. It runs on your PC only; the screenshot is never saved or sent. Takes a few seconds.

### Market research
- Market and category tabs with signals (SURGE, DUMP, ACCUMULATION, WIDE_SPREAD, ALCH, OVERPRICED and more), Opportunities with a score and a track record, Top Movers (the biggest GE guide-price rises and falls, plus the same from live trades; GEnius builds the guide-price Top 100 itself since Jagex removed its official pages in December 2026), and Compare.
- Price charts with chart analysis: support/resistance, the alch floor, where the price sits in its yearly range, and how its dips usually play out.
- **New drop source warnings** when a new boss starts dropping something you hold.
- Monster Lookup with drop tables and gp/kill; Alch and Invention calculators (Plank Maker, Hide Tanner, Partial Potion Producer, Alchemiser).

### Search and data
- Search as you type, community shorthands (`FSOA`, `EZK`, `AGS`...), your own shorthands, and `Ctrl+K` quick search on desktop.
- Daily automatic backups, backup import/restore, and spreadsheet export.
- **Page guides:** a short "how this page works" card the first time you open each page; the **?** button brings it back.
- **Background problems** in Settings lists anything that failed quietly in the background (a download, a sync), so nothing breaks unnoticed.
- Price history is stored compressed (about 80MB instead of 1.6GB).
- **Report a problem (phone):** shake the phone to send a bug report to the developer by email, with an optional screenshot. You see the email before it goes.

---

## In progress

- **RS3 in-game plugin:** shows your GE offers and GEnius prices inside the game (works in the beta client so far).
- **Google Drive sync on the phone.**
- Next for charts and trading: a saved screener with alerts, a category heatmap, comparing items on one chart, and trade journal notes.

---

## Data sources

- **Prices and catalogue:** WeirdGloop's GE data dump and [exchange history API](https://api.weirdgloop.org/)
- **Live buy/sell prices:** the RuneScape Wiki's real-time [prices API](https://prices.runescape.wiki/rs)
- **Items, monsters, drop tables, recipes, yields:** the [RuneScape Wiki](https://runescape.wiki/)
- **News:** official RuneScape news (the GE Top 100 pages were removed by Jagex in December 2026; GEnius now builds that list itself)

---

## Stack

- Desktop: [Electron](https://www.electronjs.org/) (Windows)
- Android: [Capacitor](https://capacitorjs.com/), same code, with a background runner for alerts
- Plain JavaScript, React via UMD (no build step for the UI), JSON-file storage on your device (no database, no account)
- Text recognition for the GE offer reader: [Tesseract.js](https://tesseract.projectnaptha.com/), running locally

### Run it yourself
- `npm install`, then `npm start` (desktop) or `npm run build:dir` (unpacked Windows build in `dist/`)
- `npm run test-mode` runs a separate copy with its own data folder for testing
- Tests: `node scripts/test-sync.js`, `test-sync-merge.js`, `test-cloud-sync.js`, `test-history-pack.js`, `test-history-compaction.js`, `test-update-risks.js`
- Android: `node mobile/build.js`, `npx cap sync android`, then build in `android/` with Gradle

---

## Disclaimer

GEnius is a third-party tool and is not affiliated with Jagex or RuneScape. Prices come from public APIs and can lag or be wrong. Nothing in GEnius is financial advice: do your own research before big trades.

---

## License

MIT
