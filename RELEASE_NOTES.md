## GEnius v3.2.0

**Jagex took the Top 100 away, so GEnius built its own. Plus, a GE reader that's about 7x faster, phone sync that finds your PC by itself, and a few security improvements.**

### Top Movers: GEnius builds its own Top 100
Jagex removed the Grand Exchange's Top 100 price rises and falls pages during its December website relaunch. GEnius was still showing the last lists it had saved, which wasn't exactly useful if they were no longer current.

- GEnius now calculates its own Top 100 price rises and falls using its historical price data. You can see movers over 7, 30, 90 and 180 days, updated once a day.
- It still checks Jagex's pages daily in case they return, but a saved Jagex list is never shown if it's more than 2 days old.
- The Market tab now tells you where the lists come from, so you know whether you're looking at GEnius calculations or Jagex data.

### Live prices for rarely traded items
Some items only trade a handful of times an hour. Without enough trades to calculate an hourly average, GEnius fell back to the 24-hour average, which could be pretty far behind the actual market. One item, for example, showed 9.12M in the item list while its panel showed 8.64M.

- Items worth 1M or more that don't have enough trades for an hourly average now use their latest buy and sell trades, provided both are less than 6 hours old.
- This also helps prevent averages from being thrown off by one particularly odd trade.
- Cheaper items keep using the average. A single trade on an inexpensive item is much more likely to be junk, and we don't want that making the prices worse.

### Phone and PC sync
Phone sync has had a few improvements, including some fixes for problems that could leave it broken without making it particularly obvious.

- Your phone now finds your PC automatically when its Wi-Fi address changes, instead of repeatedly trying to contact the old address.
- Fixed sync failing after old backups were cleaned up. Once the first backups became old enough to delete, every sync started failing with an "unreachable" error. That's fixed.
- Settings → Phone sync now shows which network you're connected to, whether that network is trusted for syncing, and gives you Trust / Stop trusting buttons.
- Your phone now syncs when you leave the app, too.
- Settings also shows when the last automatic sync failed and why.

A little more security while we're here:

- Your PC only listens for phones on networks you've explicitly trusted. No more listening on every network you happen to connect to, including cafe Wi-Fi.
- Sync messages can't simply be copied and sent again later.
- Strangers can't send large junk messages to your PC.
- Your phone will only send sync messages to addresses on your home network.

### GE reader (beta, Windows): about 7x faster
The GE reader has had a pretty substantial speed improvement.

Previously, it could take 20–30 seconds to read an offer because it was scanning the entire screen two or three times. It now finds the offer box once and remembers where it is, so subsequent reads take about 3 seconds.

- Safer confirmation: GEnius now waits until it has actually read the quantity on screen before confirming an offer. Previously, a partial read could incorrectly confirm the wrong quantity and price if the total happened to match.
- The planner now shows the full price per item. For example, "1,512 each" instead of "1.5K each".

To try it, turn on developer mode by clicking the version number in Settings 7 times. Then open an offer in the GE and press Shift+PrtSc.

Still a beta, so check what it reads before saving anything to your Portfolio.

### For testers: shake to report a problem (Android)
You can now shake your phone to open a **Report a problem** form.

Fill in what happened, the steps to reproduce it, and optionally attach a screenshot. GEnius then opens an email to the developer with your report.

Hopefully this makes reporting problems a little less of a chore. The easier it is to tell me something broke, the sooner I can fix it.

### Notifications and Almanac
- **Upcoming updates:** each section now has a Dismiss all button. It asks for confirmation first, just in case you get a little too enthusiastic with the button.
- **Almanac:** Post-Event "rise" predictions now need at least 10 DXPs of history to be marked Confirmed. With only 6–8 DXPs behind them, those predictions were right about half the time. They're now labelled Speculative instead.

### Fixes
- Money Makers → Archaeology: material component values were approximately 5 times too high. Fixed.
- The "Price history complete" notification no longer pops up after every price fetch.

### Security
- **Android:** updated Capacitor to 8.6.3. The previous version had a critical vulnerability that could allow outside content to load inside the app.
- **Android:** fixed a crash where the background checker's engine could be shut down while it was still being used.
- **Windows:** updated Electron to 44.12.1, along with other library security fixes.
