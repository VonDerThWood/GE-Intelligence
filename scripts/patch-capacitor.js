// Small fixes to Capacitor plugins in node_modules, re-applied after every
// `npm install` (package.json postinstall), since installs replace the files.
// Each patch is idempotent and fails loudly if the plugin source changed
// shape, so an upgrade can't silently drop it.
const fs = require('fs');
const path = require('path');

const patches = [
  {
    // @capacitor/background-runner declares Notification.channelId but never
    // reads it from the JS options, so background notifications always went
    // to the default (sound + vibration) channel. GEnius quiet hours need to
    // send them to its silent channel instead (2026-10-18).
    file: 'node_modules/@capacitor/background-runner/android/src/main/java/io/ionic/backgroundrunner/plugin/api/Notification.kt',
    anchor: 'actionTypeId = jsonObject.optString("actionTypeId", null)',
    insert: '        channelId = jsonObject.optString("channelId", null) // patched by scripts/patch-capacitor.js',
  },
  // Native crash fix (AQuarium BUG-0001, 2026-12-03). The plugin destroyed its JS engine
  // (QuickJS runtime) in handleOnStop and made a new one in handleOnResume, while a
  // dispatchEvent from the app (syncRunnerState, collectFiredAlerts...) could still be using the
  // old one on a background thread: use-after-free, SIGSEGV in libJSEngine (JS_NewContext).
  // It also leaked the old engine on every resume. Keep ONE engine for the app's whole life.
  {
    // 1. Reuse the engine if there already is one (no replacing it under a running dispatch).
    file: 'node_modules/@capacitor/background-runner/android/src/main/java/io/ionic/backgroundrunner/plugin/BackgroundRunner.kt',
    find: '        this.runner = Runner()\n',
    replace: '        if (this.runner == null) this.runner = Runner() // patched by scripts/patch-capacitor.js (keep one engine)\n',
  },
  {
    // 2. Don't destroy the engine when the screen stops (app put away, or screen rebuilt).
    file: 'node_modules/@capacitor/background-runner/android/src/main/java/io/ionic/backgroundrunner/plugin/BackgroundRunnerPlugin.kt',
    find: '        Log.d("Background Runner", "shutting down foreground runner")\n        appState.isActive = false\n        impl?.shutdown()\n',
    replace: '        Log.d("Background Runner", "screen stopped; keeping the runner engine")\n        appState.isActive = false\n        // impl?.shutdown() removed: patched by scripts/patch-capacitor.js (use-after-free crash)\n',
  },
];

for (const p of patches) {
  const file = path.join(__dirname, '..', p.file);
  if (!fs.existsSync(file)) { console.log(`[patch-capacitor] skip (not installed): ${p.file}`); continue; }
  let s = fs.readFileSync(file, 'utf8');
  if (p.find) {
    // Replace-style patch (line endings normalised so it works on CRLF checkouts too).
    const crlf = s.includes('\r\n');
    const norm = s.replace(/\r\n/g, '\n');
    if (norm.includes(p.replace)) { console.log(`[patch-capacitor] already applied: ${path.basename(file)}`); continue; }
    if (!norm.includes(p.find)) throw new Error(`[patch-capacitor] text not found in ${p.file}; the plugin changed, re-check the patch`);
    const out = norm.replace(p.find, p.replace);
    fs.writeFileSync(file, crlf ? out.replace(/\n/g, '\r\n') : out);
    console.log(`[patch-capacitor] applied: ${path.basename(file)}`);
    continue;
  }
  if (s.includes(p.insert.trim())) { console.log(`[patch-capacitor] already applied: ${path.basename(file)}`); continue; }
  const i = s.indexOf(p.anchor);
  if (i < 0) throw new Error(`[patch-capacitor] anchor not found in ${p.file}; the plugin changed, re-check the patch`);
  const eol = s.indexOf('\n', i);
  s = s.slice(0, eol + 1) + p.insert + (s.includes('\r\n') ? '\r\n' : '\n') + s.slice(eol + 1);
  fs.writeFileSync(file, s);
  console.log(`[patch-capacitor] applied: ${path.basename(file)}`);
}
