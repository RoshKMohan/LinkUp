/* LinkUp updates.
   A copy asks npm (package linkup-crm, through jsDelivr) whether a newer version exists by loading a small
   stylesheet that is never applied and never runs code: it only carries the version number, the notes and
   each file's fingerprint. Nothing changes until the owner clicks Update. index.html then loads that exact
   version and the browser refuses any file whose fingerprint doesn't match. */
function updState() { return window.__linkupUpd || (window.__linkupUpd = { latest: null, checked: 0, busy: false, failed: false }); }
function semOk(v) { return typeof v === 'string' && /^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(v); }
function semNewer(a, b) { a = a.split('.').map(Number); b = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return false; }
function sriOk(h) { return typeof h === 'string' && /^sha384-[A-Za-z0-9+/]{64}$/.test(h); }
const UPD_CDN = 'https://cdn.jsdelivr.net/npm/linkup-crm@';
function codeOk(c) { return !!(c && semOk(c.v) && c.h && sriOk(c.h.js) && sriOk(c.h.css) && sriOk(c.h.tree)); }
function readManifest(sheet) {
  for (const r of Array.from(sheet.cssRules || [])) {
    if (r.selectorText !== '.linkup-update-manifest') continue;
    const g = k => (r.style.getPropertyValue(k) || '').trim().replace(/^["']|["']$/g, '');
    const m = { v: g('--v'), notes: g('--notes').slice(0, 280), h: { js: g('--js'), css: g('--css'), tree: g('--tree') } };
    return codeOk(m) ? m : null;
  }
  return null;
}
function checkUpdate(manual) {
  const u = updState(); if (u.busy || S.viewOnly || S.local) return; u.busy = true; if (manual) render();
  const l = D.createElement('link'); l.rel = 'stylesheet'; l.media = 'not all'; l.crossOrigin = 'anonymous';
  l.href = UPD_CDN + 'latest/update.css?h=' + Math.floor(Date.now() / 36e5);
  const done = ok => { u.busy = false; u.checked = Date.now(); u.failed = !ok; l.remove(); render(); if (manual) toast(!ok ? "Couldn't check for updates right now." : u.latest ? `LinkUp ${u.latest.v} is ready.` : "You're on the latest LinkUp."); };
  l.onload = () => { let m = null; try { m = readManifest(l.sheet); } catch (e) {} u.latest = m && semNewer(m.v, VERSION) ? m : null; done(true); };
  l.onerror = () => done(false);
  D.head.appendChild(l);
}
// your choice follows you: Update on one computer, and LinkUp updates on your others when they next open
function updSync() {
  const c = C().code; let pin = null;
  try { pin = JSON.parse(localStorage.getItem('linkup-code') || 'null'); } catch (e) { return; }
  if (!codeOk(c) || !semNewer(c.v, window.__LINKUP_BUILT || VERSION) || (pin && pin.v === c.v)) return;
  try { if (sessionStorage.getItem('linkup-sync') === c.v) return; sessionStorage.setItem('linkup-sync', c.v); localStorage.setItem('linkup-code', JSON.stringify({ v: c.v, h: c.h })); } catch (e) { return; }
  location.reload();
}
// Copies from before 1.2 run a new version's code without waiting for its stylesheet. If that stylesheet fails its
// fingerprint check, the new code would run with the old look. When that happens, go back to the built-in version
// (and don't retry it this session), so a copy is always either fully new or fully built-in.
function cssGuard() {
  // the loader marks where the code came from only after it has run, so read the script's own address instead
  const me = (D.currentScript && D.currentScript.src) || '';
  if (window.__LINKUP_FROM !== 'cdn' && !/^https:\/\/cdn\.jsdelivr\.net\/npm\/linkup-crm@/.test(me)) return;
  const ok = () => getComputedStyle(D.documentElement).getPropertyValue('--lucss').trim() === '1';
  let gone = false;
  const back = () => { if (gone || ok()) return; gone = true; let pin = null; try { pin = JSON.parse(localStorage.getItem('linkup-code') || 'null'); localStorage.removeItem('linkup-code'); sessionStorage.setItem('linkup-sync', pin && pin.v ? pin.v : ''); } catch (e) { return; } location.reload(); };
  if (ok()) return;
  const l = Array.from(D.querySelectorAll('link[rel="stylesheet"]')).find(x => /^https:\/\/cdn\.jsdelivr\.net\/npm\/linkup-crm@\d{1,3}\.\d{1,3}\.\d{1,3}\/app\/app\.css$/.test(x.href));
  if (l) { l.addEventListener('load', () => setTimeout(back, 50)); l.addEventListener('error', back); }
  setTimeout(back, l ? 6000 : 300);
}
function updBanner() {
  const u = updState(), m = u.latest; let later = '';
  try { later = localStorage.getItem('linkup-later') || ''; } catch (e) {}
  if (!m || later === m.v || S.viewOnly) return '';
  return `<div class="card row" style="margin:0 0 22px;padding:14px 18px;gap:14px;flex-wrap:wrap;box-shadow:var(--lift),inset 0 0 0 1px var(--accGlow)"><span class="ib" aria-hidden="true">${ic('down')}</span><span class="grow" style="min-width:200px"><span style="display:block;font-weight:500">LinkUp ${esc(m.v)} is ready</span><span class="mute sm">${esc(m.notes || 'Fixes and improvements.')}</span></span><button class="btn sm pri" data-act="upd">Update</button><button class="btn sm" data-act="updlater">Later</button></div>`;
}
function openUpd() {
  const m = updState().latest; if (!m) { checkUpdate(true); return; }
  openOv(`<div class="sheet" role="dialog" aria-labelledby="udh" style="max-width:520px"><div class="sheeth"><h2 id="udh">Update to LinkUp ${esc(m.v)}</h2><button class="ib round" data-close aria-label="Close">${ic('x')}</button></div>
  <p style="margin-top:4px">${esc(m.notes || 'Fixes and improvements.')}</p>
  <p class="mute" style="margin-top:14px">Your network stays exactly where it is. Only the app changes. You're on ${esc(VERSION)} now.</p>
  <div class="card" style="padding:14px 16px;margin-top:16px"><p style="font-weight:500">Back up first</p><p class="mute sm" style="margin-top:2px">Takes a second. If anything ever goes wrong, you can restore from it.</p><button class="btn sm" style="margin-top:10px" data-act="backup">${ic('down')} Download a backup</button></div>
  <div class="row" style="justify-content:flex-end;gap:8px;margin-top:18px"><button class="btn" data-close>Not now</button><button class="btn pri" data-act="upddo">Update now</button></div></div>`);
}
async function doUpd() {
  const m = updState().latest; if (!codeOk(m)) return;
  const code = { v: m.v, h: m.h };
  try { localStorage.setItem('linkup-code', JSON.stringify(code)); } catch (e) { toast("This browser won't let LinkUp update. Try the Claude desktop app or Chrome."); return; }
  try { await saveCfg({ code }); } catch (e) {}
  toast('Updating…'); setTimeout(() => location.reload(), 400);
}
async function updBack() {
  try { localStorage.removeItem('linkup-code'); localStorage.setItem('linkup-later', updState().latest ? updState().latest.v : ''); } catch (e) {}
  try { await saveCfg({ code: null }); } catch (e) {}
  setTimeout(() => location.reload(), 300);
}
function updRow() {
  const u = updState(), from = window.__LINKUP_FROM;
  const txt = `You're on LinkUp ${esc(VERSION)}.` + (u.latest ? ` Version ${esc(u.latest.v)} is ready.` : u.checked && !u.failed ? ' This is the latest.' : '') + (from === 'fallback' ? " Your update couldn't load, so this is the version built into your copy." : '');
  const btns = (u.latest ? '<button class="btn sm pri" data-act="upd">Update</button>' : `<button class="btn sm" data-act="updcheck">${u.busy ? 'Checking…' : 'Check now'}</button>`) + (from === 'cdn' || from === 'fallback' ? '<button class="btn sm" data-act="updback">Use built-in version</button>' : '');
  return { txt, btns };
}
