// aquarium-report.js: "shake to report a bug" for Ben's web/Capacitor apps (GEnius, Chartifact).
// Plain JavaScript, no build step, no dependencies. Load it once and call AquariumReport.install({...}).
//
// What it does: when a tester shakes the phone (or the app calls AquariumReport.open()), a small form asks
// what went wrong and the steps, and lets them attach a screenshot they took. Then:
//   1. it saves the report in the app's own folder (Android/data/<package>/files/aquarium-reports/), if the
//      Capacitor Filesystem plugin is there, so AQuarium's "Collect from phone" can pick it up;
//   2. it copies the whole report to the clipboard and opens the tester's email app addressed to you, with a
//      note to paste it in (email links can't carry a long report or a picture by themselves).
// AQuarium (Bug log -> Tester reports) imports the pasted email text as a bug, with the screenshot.
// Nothing is sent anywhere by itself: the tester sees and sends the email.
//
// Usage:
//   AquariumReport.install({ app: 'GEnius', package: 'com.vonderthwood.genius', version: '3.1.0', email: 'you@example.com' });
// Optional: getLog: () => 'recent log lines', getScreen: () => 'name of the screen open now', shake: false (button only).
(function () {
  'use strict';
  const BEGIN = '-----BEGIN AQUARIUM REPORT-----', END = '-----END AQUARIUM REPORT-----';
  let cfg = null, openNow = false;

  const b64 = str => btoa(unescape(encodeURIComponent(str))); // UTF-8 safe base64
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  function deviceInfo() {
    const ua = navigator.userAgent || '';
    const m = /Android ([\d.]+); ([^;)]+?)(?: Build|\))/.exec(ua);
    return { android: m ? m[1] : '', device: m ? m[2].trim() : ua.slice(0, 60) };
  }
  function formatReport(rep) {
    const body = b64(JSON.stringify(Object.assign({ aquariumReport: 1 }, rep))).replace(/.{1,76}/g, '$&\n').trim();
    return ['AQuarium tester report', `App: ${rep.app} ${rep.version} · Phone: ${rep.device}, Android ${rep.android}`,
      `What happened: ${rep.what}`, '', '(Please leave the block below as it is: it carries the details and screenshot.)', BEGIN, body, END].join('\n');
  }
  // Shrink a picked screenshot so the report stays small enough to paste into an email.
  function shrink(file) {
    return new Promise(resolve => {
      if (!file) return resolve('');
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 540 / img.width);
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.7).split(',')[1]);
        URL.revokeObjectURL(img.src);
      };
      img.onerror = () => resolve('');
      img.src = URL.createObjectURL(file);
    });
  }
  async function saveCopy(rep, text) {
    const fsPlugin = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem;
    if (!fsPlugin) return false;
    try {
      await fsPlugin.writeFile({ path: `aquarium-reports/report-${rep.id}.txt`, data: text, directory: 'EXTERNAL', encoding: 'utf8', recursive: true });
      return true;
    } catch (e) { return false; }
  }

  function open() {
    if (openNow || !cfg) return;
    openNow = true;
    const wrap = document.createElement('div');
    wrap.setAttribute('style', 'position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;font:15px system-ui,sans-serif');
    wrap.innerHTML = `<div style="background:#111;color:#eee;border-radius:12px;padding:16px;width:min(92vw,420px);box-shadow:0 8px 30px #000">
      <b style="font-size:17px">Report a problem</b>
      <p style="margin:6px 0 10px;color:#aaa">Thanks for testing ${cfg.app}! This goes to the developer by email; you'll see it before it's sent.</p>
      <input data-k="title" placeholder="Short title (e.g. Crash when saving)" style="width:100%;margin:4px 0;padding:8px;background:#000;color:#eee;border:1px solid #444;border-radius:6px">
      <textarea data-k="what" rows="3" placeholder="What happened?" style="width:100%;margin:4px 0;padding:8px;background:#000;color:#eee;border:1px solid #444;border-radius:6px"></textarea>
      <textarea data-k="steps" rows="3" placeholder="What did you do just before? (steps)" style="width:100%;margin:4px 0;padding:8px;background:#000;color:#eee;border:1px solid #444;border-radius:6px"></textarea>
      <label style="display:block;margin:6px 0;color:#aaa">Screenshot (optional): <input data-k="shot" type="file" accept="image/*"></label>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px">
        <button data-k="cancel" style="padding:8px 14px;background:#222;color:#eee;border:0;border-radius:6px">Cancel</button>
        <button data-k="send" style="padding:8px 14px;background:#2fd36f;color:#000;border:0;border-radius:6px;font-weight:600">Send</button></div>
      <p data-k="msg" style="color:#aaa;margin:8px 0 0"></p></div>`;
    document.body.appendChild(wrap);
    const q = k => wrap.querySelector(`[data-k="${k}"]`);
    const close = () => { wrap.remove(); openNow = false; };
    q('cancel').onclick = close;
    q('send').onclick = async () => {
      const d = deviceInfo();
      const rep = { id: id(), when: new Date().toISOString(), app: cfg.app, package: cfg.package, version: cfg.version, device: d.device, android: d.android,
        title: q('title').value.trim(), what: q('what').value.trim(), steps: q('steps').value.trim(),
        screen: cfg.getScreen ? String(cfg.getScreen() || '') : location.hash || '', log: cfg.getLog ? String(cfg.getLog() || '').slice(-20000) : '',
        screenshot: await shrink(q('shot').files[0]) };
      if (!rep.what && !rep.title) { q('msg').textContent = 'Please say what happened.'; return; }
      const text = formatReport(rep);
      const saved = await saveCopy(rep, text);
      // A short report (no screenshot) fits in the email link itself; a long one goes through the clipboard.
      const fits = text.length <= 1800;
      let copied = false;
      if (!fits) { try { await navigator.clipboard.writeText(text); copied = true; } catch (e) { /* no clipboard */ } }
      const subject = `[${cfg.app} ${cfg.version}] ${rep.title || 'Bug report'}`;
      const body = fits ? text
        : copied ? 'The full report is copied: please paste it here (long-press, Paste), then send.\n\n'
        : `${text.slice(0, 1500)}\n\n(The report was too long for an email link.${saved ? ' A copy was saved on your phone.' : ''})`;
      location.href = `mailto:${encodeURIComponent(cfg.email || '')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      q('msg').textContent = copied ? 'Opening your email app. Paste the report into the message and send it.' : 'Opening your email app.';
      setTimeout(close, 4000);
    };
  }

  // Shake: a strong jolt twice within a second.
  function listenForShake() {
    let last = 0, hits = 0;
    window.addEventListener('devicemotion', e => {
      const a = e.accelerationIncludingGravity || e.acceleration;
      if (!a) return;
      const force = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2);
      const now = Date.now();
      if (force > 25) { hits = now - last < 1000 ? hits + 1 : 1; last = now; if (hits >= 2) { hits = 0; open(); } }
    });
  }

  window.AquariumReport = {
    install(options) { cfg = options || {}; if (cfg.shake !== false) listenForShake(); return window.AquariumReport; },
    open, formatReport,
  };
})();
