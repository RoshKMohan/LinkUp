/* LinkUp: routing, rendering, events, capabilities */
function go(h) { if (location.hash === h) route(); else location.hash = h; }
function route() {
  const h = (location.hash || '').slice(1); const [v, a, b] = h.split('/');
  const map = { today: 'today', people: 'people', groups: 'groups', pipeline: 'pipeline', p: 'person', goal: 'goal', settings: 'settings', setup: 'setup', coffee: 'coffee', fill: 'fill', keep: 'keep' };
  S.view = map[v] || 'today'; if (['today', 'people', 'groups', 'pipeline'].includes(S.view)) S.backTo = S.view; S.arg = ''; try { S.arg = a ? decodeURIComponent(a) : ''; } catch (e) { S.arg = a || ''; } S.arg2 = b || '';
  if (S.ov === 'menu') closeOv();
  if (!h && S.loaded && !S.all.length && !(S.cfg && S.cfg.setup)) { S.view = 'setup'; if (S.cfg && S.cfg.requested) S.arg = '5'; }
  render(true);
}
function render(scroll) {
  const app = $('#app'); if (!app) return;
  // keep focus and caret in text fields during live re-renders
  const ae = D.activeElement, keep = ae && ae.id && /INPUT|TEXTAREA/.test(ae.tagName) && app.contains(ae) ? { id: ae.id, s: ae.selectionStart, e: ae.selectionEnd } : null;
  if (!scroll && ae && app.contains(ae) && /INPUT|TEXTAREA|SELECT/.test(ae.tagName) && !keep) return;
  let html;
  if (!S.loaded && S.db) html = `${header()}<main><p class="mute">Loading your network…</p></main>`;
  else if (S.view === 'setup') html = vSetup(S.arg);
  else if (S.view === 'keep') html = vKeep();
  else {
    const v = S.view, body = v === 'people' ? vPeople() : v === 'groups' ? vGroups() : v === 'pipeline' ? vPipeline() : v === 'person' ? vPerson(S.arg) : v === 'goal' ? vGoal() : v === 'settings' ? vSettings() : v === 'coffee' ? vCoffee(S.arg, S.arg2) : v === 'fill' ? vFill() : vToday();
    html = header() + body;
  }
  const y = W.scrollY; app.className = (S.loaded || !S.db) && ['setup', 'keep'].includes(S.view) ? '' : 'shell'; app.innerHTML = html;
  if (keep) { const el = D.getElementById(keep.id); if (el) { el.focus(); try { el.setSelectionRange(keep.s, keep.e); } catch (e) {} } }
  if (scroll) W.scrollTo(0, 0); else W.scrollTo(0, y);
  if (D.querySelector('.land')) landFx(); else if (S.landOff) S.landOff();
  const ptab = D.querySelector('.pstages .on'); if (ptab) ptab.parentElement.scrollLeft = Math.max(0, ptab.offsetLeft - ptab.parentElement.offsetLeft - 16);
  D.title = { today: 'Today', people: 'People', groups: 'Groups', pipeline: 'Pipeline', person: (S.byId.get(S.arg) || {}).name || 'Person', goal: 'Your goal', settings: 'Settings', setup: 'Welcome', coffee: 'Coffee chat' }[S.view] + ' · LinkUp';
}

/* ---------- clicks ---------- */
D.addEventListener('click', e => {
  const t = e.target.closest('[data-conv],[data-cvdone],[data-cvrm],[data-mktarget],[data-shortlist],[data-fillskip],[data-fillmore],[data-act],[data-close],[data-scrim],[data-cf],[data-f],[data-more],[data-co],[data-done],[data-snooze],[data-snz],[data-gmore],[data-stage],[data-adone],[data-advice],[data-tog],[data-gopen],[data-mkgroup],[data-pick],[data-addm],[data-askq],[data-afrom],[data-agrp],[data-settheme],[data-dream],[data-rmco],[data-rmrole],[data-step],[data-pickco],[data-ch],[data-tone],[data-asked],[data-nudge],[data-ftab],[data-pf],[data-scrollto],[data-pstage],[data-replied],[data-addrole]');
  if (!t) return; const d = t.dataset;
  if (d.scrim !== undefined && e.target !== t) return; // only clicks on the scrim itself
  if (d.need) { const g = $('#gGoal'); if (g && !g.value.trim() && !C().goal) { e.preventDefault(); toast('Add the role you\'re going after first.'); g.focus(); return; } }
  if (d.pstage != null) { S.pstage = +d.pstage; render(); const b = $(`[data-pstage="${d.pstage}"]`); if (b) b.focus(); return; }
  if (d.ftab) { S.ftab = d.ftab; S.snzOpen = null; render(); const b = $(`[data-ftab="${d.ftab}"]`); if (b) b.focus(); return; }
  if (d.pf) { S.pf.f = d.pf; S.pf.q = ''; S.pf.show = 40; S.pf.showRest = 40; return; }
  if (d.scrollto) { const el = D.getElementById(d.scrollto); if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
  if (d.cf !== undefined) { const r = cres; cres = null; $('#overlay').innerHTML = ''; S.ov = null; if (r) r(d.cf === '1'); return; }
  if (d.close !== undefined || d.scrim !== undefined) { closeOv(); return; }
  if (d.conv) { const k = d.conv.lastIndexOf(':'); openConv(d.conv.slice(0, k), d.conv.slice(k + 1)); return; }
  if (d.cvdone !== undefined) { convSync(); const a = S.conv && S.conv.actions[+d.cvdone]; if (a) { a.done = !a.done; if (a.done) a.doneAt = Date.now(); else delete a.doneAt; rConvActs(); } return; }
  if (d.cvrm !== undefined) { convSync(); if (S.conv) { S.conv.actions.splice(+d.cvrm, 1); rConvActs(); } return; }
  if (d.mktarget) { const all = list(C().companies); if (!all.some(x => x.toLowerCase() === d.mktarget.toLowerCase())) saveCfg({ companies: [...all, d.mktarget].join(', ') }); toast(`${d.mktarget} is now a target company.`); return; }
  if (d.shortlist) { const x = S.byId.get(d.shortlist); if (x) { savePerson(x.id, { stage: 'Shortlist' }); toast(`${x.first || x.name} is on your shortlist.`); if (S.ov === 'pick') rPick(); } return; }
  if (d.fillskip) { S.fillSkip.add(d.fillskip); render(); const nx = $('.fillrow input'); if (nx) nx.focus(); return; }
  if (d.fillmore) { S.fshow += 12; render(); return; }
  if (d.f) { S.pf.f = d.f; S.pf.show = d.f === 'all' ? 8 : 40; render(); return; }
  if (d.more) { S.pf[d.more] += 40; render(); return; }
  if (d.co) { S.pf.q = d.co; S.pf.f = 'all'; S.pf.show = 40; S.pf.showRest = 40; go('#people'); return; }
  if (d.gopen) { e.preventDefault(); S.pf.f = 'g:' + d.gopen; S.pf.q = ''; S.pf.show = 40; S.pf.showRest = 40; go('#people'); return; }
  if (d.done) { const x = S.byId.get(d.done); if (!x) return; const cur = S.people[d.done] || seed(d.done); const logs = JSON.parse(JSON.stringify(cur.logs || [])); let n = 0; logs.forEach(l => (l.actions || []).forEach(a => { if (!a.done && a.due && a.due <= addDays(today(), 2)) { a.done = true; a.doneAt = Date.now(); n++; } })); const nxt = x.open.find(a => a.due && a.due > addDays(today(), 2)); savePerson(d.done, { logs, next: nxt ? nxt.due : '', snz: '', ...(n ? {} : { doneOn: today() }), ...(x.reply ? { replied: x.msg.l } : {}) }); toast(`Done with ${x.first || x.name} for now.`); return; }
  if (d.replied) { const x = S.byId.get(d.replied); if (!x || !x.msg) return; savePerson(d.replied, { replied: x.msg.l }); toast('Marked as replied.'); return; }
  if (d.snooze) { S.snzOpen = S.snzOpen === d.snooze ? null : d.snooze; render(); return; }
  if (d.snz) { const i = d.snz.lastIndexOf('|'); snoozeTo(d.snz.slice(0, i), d.snz.slice(i + 1)); return; }
  if (d.nudge) { e.preventDefault(); go('#coffee/' + encodeURIComponent(d.nudge) + '/reach'); return; }
  if (d.stage !== undefined && d.id) { savePerson(d.id, { stage: d.stage }); return; }
  if (d.adone) { const [id, i, j] = cut(d.adone, 2); const cur = S.people[id] || seed(id); const logs = JSON.parse(JSON.stringify(cur.logs || [])); const x = S.byId.get(id); const real = x.logs[+i]; const li = logs.findIndex(l => l.at === real.at); if (li >= 0 && logs[li].actions[+j]) { logs[li].actions[+j].done = true; logs[li].actions[+j].doneAt = Date.now(); savePerson(id, { logs }); toast('Nice. Marked done.'); } return; }
  if (d.advice) { const [id, i] = cut(d.advice, 1); const cur = S.people[id] || seed(id); const adv = JSON.parse(JSON.stringify(cur.advice || [])); if (adv[+i]) { adv[+i].done = !adv[+i].done; savePerson(id, { advice: adv }); } return; }
  if (d.tog) { const [id, g] = cut(d.tog, 1); const x = S.byId.get(id); const gs = x.groups.includes(g) ? x.groups.filter(y => y !== g) : [...x.groups, g]; savePerson(id, { groups: gs }); return; }
  if (d.mkgroup) { const idea = GIDEAS[d.mkgroup]; if (!idea) { openNewGroup(d.mkgroup); return; } const c = C(), id = 'g' + Date.now().toString(36), who = S.all.filter(idea[1]).slice(0, 80);
    saveCfg({ groups: [...c.groups, { id, name: idea[0], shape: ['c', 's', 'l', 's2', 'c2'][c.groups.length % 5] }] }); who.forEach(x => savePerson(x.id, { groups: [...new Set([...x.groups, id])] }, true)); render(); toast(`Made ${idea[0]} with ${plural(who.length, 'person', 'people')}.`); return; }
  if (d.pick) { S.log.id = d.pick; rLog(); return; }
  if (d.addm !== undefined) { addMention(+d.addm); return; }
  if (d.askq) { $('#askQ').value = d.askq; ask(d.askq); return; }
  if (d.afrom) { syncAdd(); S.add.from = d.afrom; rAdd(); return; }
  if (d.gmore) { if (d.gmore === 'add') syncAdd(); S.gmore = S.gmore === d.gmore ? null : d.gmore; if (d.gmore === 'add') rAdd(); else render(); return; }
  if (d.agrp) { syncAdd(); const g = S.add.groups || []; S.add.groups = g.includes(d.agrp) ? g.filter(x => x !== d.agrp) : [...g, d.agrp]; rAdd(); return; }
  if (d.settheme) { D.documentElement.dataset.theme = d.settheme; try { localStorage.setItem('linkup-theme', d.settheme); } catch (er) {} render(); return; }
  if (d.dream) { const c = C(); const dr = list(c.dream); const k = d.dream.toLowerCase(); saveCfg({ dream: (dr.some(x => x.toLowerCase() === k) ? dr.filter(x => x.toLowerCase() !== k) : [...dr, d.dream]).join(', ') }); return; }
  if (d.rmco) { const c = C(), k = d.rmco.toLowerCase(); saveCfg({ companies: list(c.companies).filter(x => x.toLowerCase() !== k).join(', '), dream: list(c.dream).filter(x => x.toLowerCase() !== k).join(', ') }); return; }
  if (d.rmrole) { saveCfg({ roles: list(C().roles).filter(x => x !== d.rmrole).join(', '), rolesFor: C().goal }); return; }
  if (d.addrole) { const c = C(); if (!list(c.roles).some(r => r.toLowerCase() === d.addrole.toLowerCase())) saveCfg({ roles: [...list(c.roles), d.addrole].join(', '), rolesFor: c.goal }); S.sharp = true; return; }
  if (d.step) { const [k, s] = d.step.split(':'); const c = C(); if (k === 'weekly') saveCfg({ weekly: Math.max(1, Math.min(15, (c.weekly || 5) + +s)) }); else { const opts = [30, 60, 90, 180, 365]; const i = Math.max(0, Math.min(4, opts.indexOf(opts.reduce((p, v) => Math.abs(v - (c.rhythm || 90)) < Math.abs(p - (c.rhythm || 90)) ? v : p)) + +s)); saveCfg({ rhythm: opts[i] }); } return; }
  if (d.pickco) { const c = C(), all = list(c.companies), k = d.pickco.toLowerCase(); saveGoalInput(); saveCfg({ companies: (all.some(x => x.toLowerCase() === k) ? all.filter(x => x.toLowerCase() !== k) : [...all, d.pickco]).join(', ') }); return; }
  if (d.ch) { const cc = S.cc[S.arg] || (S.cc[S.arg] = {}); cc.ch = d.ch; cc.draft = ''; render(); return; }
  if (d.tone) { draftMsg(S.arg, d.tone); return; }
  if (d.asked !== undefined) { const cc = S.cc[d.id] || (S.cc[d.id] = {}); const a = cc.asked || []; const i = +d.asked; cc.asked = a.includes(i) ? a.filter(x => x !== i) : [...a, i]; render(); return; }
  const a = d.act;
  if (a === 'log') { closeOv(); openLog(null); }
  else if (a === 'logp') { closeOv(); openLog(d.id); }
  else if (a === 'rewho') { S.log.id = null; rLog(); }
  else if (a === 'mic') { if (!S.dict) return; S.log.text = ($('#lt') || {}).value || ''; if (S.listening) S.dict.stop().catch(() => {}); else S.dict.start().catch(err => { if (err && err.code === 'not_granted') { S.dict = null; rLog(); } else toast("Couldn't start the microphone."); }); }
  else if (a === 'think') think();
  else if (a === 'plain') { (async () => { if (S.listening && S.dict) await S.dict.stop().catch(() => {}); const raw = $('#lt').value.trim(); if (!raw) { toast('Say or type a few words first.'); return; } let id = S.log.id; if (!id) { const n = ($('#lwho') || {}).value.trim(); if (!n) { toast('Add who this was with, or use Turn it into next steps.'); return; } const ex = findByName(n); id = ex && ex.name.toLowerCase() === n.toLowerCase() ? ex.id : newId(); if (!ex || id !== ex.id) { S.dbPeople[id] = { ...splitName(n), company: '', position: '', src: 'manual', logs: [] }; rebuild(); } } saveLog(id, { summary: raw, raw, actions: [] }); closeOv(); spaceTip(); toast('Saved to the timeline.'); go(S.view === 'coffee' && S.arg === id ? `#coffee/${id}/debrief` : '#p/' + id); })(); }
  else if (a === 'saveres') saveRes();
  else if (a === 'reedit') { S.log.res = null; rLog(); }
  else if (a === 'ask') openAsk();
  else if (a === 'menu') openMenu();
  else if (a === 'add') { closeOv(); openAdd(); }
  else if (a === 'addshot') $('#imgIn').click();
  else if (a === 'addtype') { S.add = { mode: 'form', f: {} }; rAdd(); }
  else if (a === 'addsave') { if (S.add) { S.add.dup = null; S.add.dupNew = false; S.add.dupSame = null; } addSave(); }
  else if (a === 'dupsame') { S.add.dupSame = S.add.dup; addSave(); }
  else if (a === 'dupnew') { S.add.dupNew = true; S.add.dup = null; addSave(); }
  else if (a === 'newgroup') openNewGroup();
  else if (a === 'import') { if (S.ov) closeOv(); $('#fileIn').click(); }
  else if (a === 'sample') loadSample();
  else if (a === 'clear') clearAll();
  else if (a === 'backup') backup();
  else if (a === 'backupcsv') backupCsv();
  else if (a === 'restore') { if (S.ov) closeOv(); $('#bakIn').click(); }
  else if (a === 'update') openUpdate();
  else if (a === 'install') { if (S.desk && S.deskState === 'installed' && S.desk.install.open) S.desk.install.open(); else if (S.desk) S.desk.install.request().then(async () => { try { S.deskState = await S.desk.install.state(); } catch (e) {} if (S.deskState === 'installed') saveCfg({ kept: 'done' }); render(); }).catch(() => {}); }
  else if (a === 'kept') saveCfg({ kept: t.classList.contains('btn') ? 'done' : (C().kept === 'done' ? 'done' : 'skipped') });
  else if (a === 'keephide') saveCfg({ keepHide: true });
  else if (a === 'weekopen') { S.wkOpen = !S.wkOpen; render(); }
  else if (a === 'weekhide') { try { localStorage.setItem('linkup-weekly', d.wk || ''); } catch (er) {} render(); }
  else if (a === 'copylink') navigator.clipboard.writeText(APP_URL).then(() => toast('Link copied. Open it in the Claude desktop app.'), () => toast(APP_URL));
  else if (a === 'draft') draftMsg(d.id);
  else if (a === 'plan') buildPlan(d.id);
  else if (a === 'recent') readRecent(d.id);
  else if (a === 'recentmore') { (S.cc[d.id] || (S.cc[d.id] = {})).recentEdit = true; render(); const t = $('#recentTxt'); if (t) t.focus(); }
  else if (a === 'recentcancel') { const cc = S.cc[d.id] || {}; cc.recentEdit = false; cc.recentDraft = ''; render(); }
  else if (a === 'recentclear') confirmBox('Clear what you found?', 'The summary and talking points go. Your game plan stays.', 'Clear', true).then(ok => { if (ok) savePerson(d.id, { recent: null }); });
  else if (a === 'thanks') writeThanks(d.id);
  else if (a === 'copydraft') { const ta = $('#draftTxt'); if (!ta) return; navigator.clipboard.writeText(ta.value).then(() => toast('Copied. Paste it into LinkedIn or email.'), () => { ta.select(); toast('Press Ctrl+C to copy.'); }); }
  else if (a === 'rolesclear') { saveCfg({ roles: '', rolesFor: C().goal }); toast('Old job titles removed. Your goal sentence still counts.'); }
  else if (a === 'roleskeep') { saveCfg({ rolesFor: C().goal }); }
  else if (a === 'clearmsgs') { (async () => { if (!await confirmBox('Remove your LinkedIn messages?', 'LinkUp forgets who you messaged and the messages it kept. Your people, notes and chats stay.', 'Remove messages', true)) return; await writeMessages({}); await saveCfg({ msgImported: '' }); toast('LinkedIn messages removed.'); })(); }
  else if (a === 'sent') { const x = S.byId.get(d.id); const c = C(); savePerson(d.id, { stage: x.stage && c.stages.indexOf(x.stage) > 1 ? x.stage : c.stages[1], next: addDays(today(), 7), ...(x.reply ? { replied: x.msg.l } : {}) }); toast(`Marked as sent. LinkUp will remind you in a week if ${x.first} doesn't reply.`); go('#p/' + d.id); }
  else if (a === 'saveedit') { const g = k => ($(`[data-edit="${k}"]`) || {}).value; const was = (S.byId.get(d.id) || {}).name || '', now = (g('first').trim() + ' ' + g('last').trim()).trim();
    if (was && now && was.toLowerCase() !== now.toLowerCase()) S.all.forEach(y => { const p = S.people[y.id] || {}; const patch = {}; if ((p.from || '').toLowerCase() === was.toLowerCase()) patch.from = now; if (Array.isArray(p.logs) && p.logs.some(l => (l.mentions || []).some(m => String(m).toLowerCase() === was.toLowerCase()))) patch.logs = p.logs.map(l => ({ ...l, mentions: (l.mentions || []).map(m => String(m).toLowerCase() === was.toLowerCase() ? now : m) })); if (Object.keys(patch).length) savePerson(y.id, patch, true); });
    savePerson(d.id, { first: g('first').trim(), last: g('last').trim(), position: g('position').trim(), company: g('company').trim(), edited: true, url: fixUrl(g('url')) }); S.editP = null; toast('Details saved.'); render(); }
  else if (a === 'delp') { const x = S.byId.get(d.id); confirmBox(`Delete ${x.name}?`, 'Their notes and chat history go too.', 'Delete', true).then(ok => { if (ok) { removePerson(d.id); toast('Deleted.'); go('#people'); } }); }
  else if (a === 'savegoal') saveGoalInput();
  else if (a === 'requested') { if (!(S.cfg && S.cfg.requested)) saveCfg({ requested: today() }); }
  else if (a === 'pick') openPick();
  else if (a === 'cvadd') { convSync(); if (S.conv) { S.conv.actions.push({ text: '', due: '', done: false }); rConvActs(); const ins = D.querySelectorAll('[data-cvtext]'); if (ins.length) ins[ins.length - 1].focus(); } }
  else if (a === 'cvsave') convSave();
  else if (a === 'cvdel') convDelete();
  else if (a === 'editabout') { S.editAbout = d.id || null; render(); }
  else if (a === 'aboutai') aboutFromChats(d.id);
  else if (a === 'saveabout') { const x = S.byId.get(d.id); if (x) { const ab = { ...(x.about || {}) }; D.querySelectorAll('[data-about]').forEach(t => { const v = t.value.trim(); if (v) ab[t.dataset.about] = v; else delete ab[t.dataset.about]; }); savePerson(d.id, { about: ab, notes: '' }); S.editAbout = null; toast('Saved.'); render(); } }
  else if (a === 'howcopy') openHowCopy();
  else if (a === 'sharp') { S.sharp = true; render(); }
  else if (a === 'upd') openUpd();
  else if (a === 'upddo') doUpd();
  else if (a === 'updcheck') checkUpdate(true);
  else if (a === 'updback') updBack();
  else if (a === 'updlater') { try { localStorage.setItem('linkup-later', updState().latest ? updState().latest.v : ''); } catch (e) {} render(); }
  else if (a === 'grename') openRenameGroup(S.pf.f.slice(2));
  else if (a === 'gdelete') deleteGroup(S.pf.f.slice(2));
  else if (a === 'editp') { S.editP = d.id || null; render(); }
  else if (a === 'editfrom') { S.editFrom = d.id; render(); setTimeout(() => { const i = $('[data-from]'); if (i) { i.focus(); i.select(); } }, 30); }
  else if (a === 'goalnext') { saveGoalInput(); saveCfg({ setup: true }); }
  else if (a === 'finishsetup') { saveGoalInput(); saveCfg({ setup: true }); }
});
// after the first chat you log on a computer, mention the shortcut once
function spaceTip() {
  if (TOUCH || PHONE) return;
  try { if (localStorage.getItem('linkup-tip-space')) return; localStorage.setItem('linkup-tip-space', '1'); } catch (e) { return; }
  setTimeout(() => toast('Tip: press Space anywhere in LinkUp to log your next chat.'), 3700);
}
function syncAdd() { if (!S.add || S.add.mode !== 'form') return; const f = S.add.f || (S.add.f = {}); const g = id => ($('#' + id) || {}).value; f.name = g('afName') ?? f.name; f.role = g('afRole') ?? f.role; f.company = g('afCo') ?? f.company; f.url = g('afUrl') ?? f.url; f.why = g('afWhy') ?? f.why; }
// saving a new goal remembers which goal any saved job titles were for, so LinkUp can ask about them
function setGoal(v) { const c = C(); v = String(v || '').trim(); if (!v || v === c.goal) return; saveCfg({ goal: v, ...(list(c.roles).length && !c.rolesFor && c.goal ? { rolesFor: c.goal } : {}) }); }
function saveGoalInput() { const i = $('#gGoal'); if (i) setGoal(i.value); }

/* ---------- typing ---------- */
D.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'pq') { S.pf.q = t.value; S.pf.show = t.value ? 40 : 8; render(); }
  else if (t.id === 'lwho') sugg(t.value);
  else if (t.id === 'pkQ') { S.pq = t.value; rPick(); }
  else if (t.id === 'fq') { S.fq = t.value; S.fshow = 12; render(); }
  else if (t.id === 'recentTxt') (S.cc[t.dataset.id] || (S.cc[t.dataset.id] = {})).recentDraft = t.value;
  else if (t.id === 'gGoal') { t.size = Math.max(8, t.value.length); clearTimeout(S.gt); S.gt = setTimeout(() => setGoal(t.value), 700); const gm = $('#gMatch'); if (gm) gm.innerHTML = matchLine(t.value); }
});
D.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'fileIn') { const f = t.files[0]; t.value = ''; if (f) { if (S.view !== 'setup') go('#setup/5'); importFile(f); } return; }
  if (t.id === 'bakIn') { const f = t.files[0]; t.value = ''; if (f) restoreFile(f); return; }
  if (t.id === 'imgIn') { const f = t.files[0]; t.value = ''; if (f) { if (!S.add) S.add = {}; readShot(f); } return; }
  if (t.dataset.next) savePerson(t.dataset.next, { next: t.value });
  if (t.id === 'gSchool') saveCfg({ school: t.value.trim() });
  if (t.id === 'gAbout') saveCfg({ about: t.value.trim() });
});
D.addEventListener('focusout', e => {
  const t = e.target;
  if (t.dataset && t.dataset.notes) { const x = S.byId.get(t.dataset.notes); if (x && (x.notes || '') !== t.value) savePerson(t.dataset.notes, { notes: t.value }, true); }
  if (t.dataset && t.dataset.from !== undefined && t.dataset.from) { const x = S.byId.get(t.dataset.from); S.editFrom = null; if (x && (x.from || '') !== t.value.trim()) savePerson(t.dataset.from, { from: t.value.trim() }); else render(); }
});
D.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target;
  if (f.dataset.fill) saveFill(f.dataset.fill, f);
  else if (f.id === 'askF') ask($('#askQ').value);
  else if (f.id === 'addCo' || f.id === 'addCo2') { const i = $(f.id === 'addCo' ? '#coIn' : '#coIn2'); const v = i.value.trim(); if (!v) return; saveGoalInput(); const all = list(C().companies); if (!all.some(x => x.toLowerCase() === v.toLowerCase())) saveCfg({ companies: [...all, v].join(', ') }); }
  else if (f.id === 'addRole') { const v = $('#roleIn').value.trim(); if (v) saveCfg({ roles: [...list(C().roles), v].join(', '), rolesFor: C().goal }); }
  else if (f.id === 'rgF') { const n = $('#rgName').value.trim(), gid = f.dataset.gid; if (!n) return; const c = C(); if (c.groups.some(g => g.id !== gid && g.name.toLowerCase() === n.toLowerCase())) { toast('You already have a group with that name.'); return; } saveCfg({ groups: c.groups.map(g => g.id === gid ? { ...g, name: n.slice(0, 120) } : g) }); closeOv(); toast('Renamed.'); }
  else if (f.id === 'ngF') { const n = $('#ngName').value.trim(); if (!n) return; const c = C(); if (c.groups.some(g => g.name.toLowerCase() === n.toLowerCase())) { toast('You already have that group.'); return; } saveCfg({ groups: [...c.groups, { id: 'g' + Date.now().toString(36), name: n, shape: ['c', 's', 'l', 's2', 'c2'][c.groups.length % 5] }] }); closeOv(); toast(`Made ${n}. Add people from their page, or say "Put Sam in ${n}".`); }
});
D.addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test((D.activeElement || {}).tagName) || (D.activeElement || {}).isContentEditable;
  if (e.key === 'Escape' && S.ov) { closeOv(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (S.ov && S.ov !== 'ask') { toast('Finish or close this first, then ask.'); return; } openAsk(); return; }
  if (typing || S.ov) return;
  if (e.key === ' ' && S.view !== 'setup' && !(e.target && e.target.closest && e.target.closest('button,a,select,summary,[role=button]'))) { e.preventDefault(); try { localStorage.setItem('linkup-tip-space', '1'); } catch (er) {} openLog(S.view === 'person' ? S.arg : null); }
  else if (e.key === '/' && S.view === 'people') { e.preventDefault(); const q = $('#pq'); if (q) q.focus(); }
});
D.addEventListener('paste', e => { if (S.ov !== 'add') return; const it = [...(e.clipboardData || {}).items || []].find(i => i.type.startsWith('image/')); if (it) { e.preventDefault(); readShot(it.getAsFile()); } });
/* drag: files onto drop zones, and cards between pipeline columns */
D.addEventListener('dragstart', e => { const k = e.target.closest && e.target.closest('.kc'); if (!k) return; e.dataTransfer.setData('text/x-linkup', k.dataset.id); e.dataTransfer.effectAllowed = 'move'; });
D.addEventListener('dragover', e => { const z = e.target.closest && e.target.closest('.col,.drop'); if (!z) return; e.preventDefault(); z.classList.add('over'); });
D.addEventListener('dragleave', e => { const z = e.target.closest && e.target.closest('.col,.drop'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('over'); });
D.addEventListener('drop', e => {
  const z = e.target.closest && e.target.closest('.col,.drop'); if (!z) return; e.preventDefault(); z.classList.remove('over');
  const f = e.dataTransfer.files && e.dataTransfer.files[0];
  if (z.classList.contains('drop') && f) { if (S.ov === 'add' || /^image\//.test(f.type)) readShot(f); else importFile(f); return; }
  const id = e.dataTransfer.getData('text/x-linkup'), st = z.dataset.stage;
  if (id && st) { const x = S.byId.get(id); if (x && x.stage !== st) { savePerson(id, { stage: st }); toast(`${x.first || x.name} moved to ${st}.`); } }
});
W.addEventListener('hashchange', route);

/* ---------- capabilities ---------- */
const use = n => { try { return W.claude && W.claude.use ? Promise.resolve(W.claude.use(n)).catch(() => null) : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } };
function wireDict(d) {
  d.onPartial(({ text }) => { const p = $('#lpart'); if (p) p.textContent = text; });
  d.onFinal(({ text }) => { const t = $('#lt'); if (t && text) { t.value += (t.value && !/\s$/.test(t.value) ? ' ' : '') + text; if (S.log) S.log.text = t.value; } const p = $('#lpart'); if (p) p.textContent = ''; });
  d.onState(({ state }) => { const was = S.listening; S.listening = state === 'listening'; if (was !== S.listening && S.ov === 'log' && S.log && !S.log.res && !S.log.busy) { if (S.log) S.log.text = ($('#lt') || {}).value || S.log.text; rLog(); } });
}
// The installed app gets its own icon; elsewhere we track whether LinkUp is installed so we can offer Install or Open.
function iconPng() {
  const c = D.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 256, 256); bg.addColorStop(0, '#3D7BF6'); bg.addColorStop(1, '#1C45B5');
  g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(0, 0, 256, 256, 58) : g.rect(0, 0, 256, 256); g.fill();
  g.save(); g.translate(26, 22); g.scale(2.04, 2.04);
  g.strokeStyle = g.fillStyle = '#FFFFFF'; g.lineWidth = 4.6; g.lineCap = 'round';
  TREE_STEMS.forEach(d => g.stroke(new Path2D(d)));
  TREE_LEAVES.forEach(([tf, d]) => { const m = tf.match(/translate\(([\d.]+) ([\d.]+)\) rotate\((-?[\d.]+)\)/); g.save(); g.translate(+m[1], +m[2]); g.rotate(+m[3] * Math.PI / 180); g.fill(new Path2D(d)); g.restore(); });
  g.restore();
  return c.toDataURL('image/png');
}
async function setupDesktop(d) {
  if (!d) return; S.desk = d;
  if (d.app && d.app.dock && d.app.dock.setIcon) { S.inApp = true; d.app.dock.setIcon(iconPng()).catch(() => {}); }
  if (!d.install) return;
  const read = async () => { try { const st = await d.install.state(); if (st !== S.deskState) { S.deskState = st; if (['settings', 'keep', 'today'].includes(S.view)) render(); } } catch (e) {} };
  await read(); W.addEventListener('focus', read); D.addEventListener('visibilitychange', () => { if (!D.hidden) read(); });
}
// One-time move of data saved before private spaces existed (only the app's owner had any).
// Runs only when this person's private space is confirmed empty from the server, never from cache.
// Can this person save here? People viewing someone else's shared copy can't, so say so instead of failing quietly.
async function probe() {
  try { await S.db.doc(S.base + 'probe/me').set({ at: Date.now() }); await S.db.doc(S.base + 'probe/me').delete(); }
  catch (e) { S.viewOnly = true; S.base = null; }
}
async function migrate() {
  if (!S.base || S.cfg || S.dbChunks.length || Object.keys(S.dbPeople).length) return;
  const db = S.db; let net, ppl, cfg;
  try { [net, ppl, cfg] = await Promise.all([db.collection('net').get(), db.collection('people').get(), db.doc('cfg/main').get()]); } catch (e) { return; } // not the owner: nothing to move
  if (!cfg.exists && !net.docs.length && !ppl.docs.length) return;
  if (net.metadata.fromCache || ppl.metadata.fromCache || cfg.metadata.fromCache) return;
  toast('Moving your network to your private space…', true);
  try {
    for (const d of net.docs) await db.doc(S.base + 'net/' + d.id).set({ ...d.data() });
    for (const d of ppl.docs) await db.doc(S.base + 'people/' + d.id).set({ ...d.data() });
    await db.doc(S.base + 'cfg/main').set({ ...(cfg.exists ? cfg.data() : {}), movedPrivate: Date.now() });
    // copies are safe; now clear the old shared spot so nothing lingers there
    for (const d of net.docs) await db.doc('net/' + d.id).delete().catch(() => {});
    for (const d of ppl.docs) await db.doc('people/' + d.id).delete().catch(() => {});
    if (cfg.exists) await db.doc('cfg/main').delete().catch(() => {});
    unbusy(); toast('Your network now lives in your private space.');
  } catch (e) { unbusy(); toast("Couldn't finish moving your data. Reload to try again; nothing was lost."); }
}
function start() {
  cssGuard(); rebuild(); route();
  // Inter and the serif accent load the same way the page's own fonts do (copies from before 1.2 asked for Geist)
  if (!D.querySelector('link[href*="family=Inter"]')) { const l = D.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400..700&family=Instrument+Serif:ital@1&display=swap'; D.head.appendChild(l); }
  const fav = D.querySelector('link[rel="icon"]'); if (fav) fav.href = 'data:image/svg+xml,' + encodeURIComponent(MARK.replace('class="mark"', 'xmlns="http://www.w3.org/2000/svg" color="#245BD8"').replace(' aria-hidden="true"', ''));
  const tm = setTimeout(() => { if (!S.loaded) { S.loaded = true; render(); } }, 12000);
  Promise.all([use('db'), use('user')]).then(async ([db, user]) => {
    let uid = null; try { uid = user ? await user.id() : null; } catch (e) { uid = null; }
    if (!db) { S.local = true; S.loaded = true; clearTimeout(tm); route(); return; }
    // with no person id (older viewers), fall back to the original shared paths, which only the owner can use
    S.db = db; S.base = uid ? 'data/users/' + uid + '/lists/' : '';
    const got = k => { S.got[k] = 1; if (S.got.net && S.got.people && S.got.cfg && !S.loaded) { clearTimeout(tm); probe().then(() => S.viewOnly ? null : migrate()).finally(() => { S.loaded = true; route(); if (!S.viewOnly && !S.local) { updSync(); setTimeout(() => checkUpdate(false), 2500); } }); } };
    const bad = () => { clearTimeout(tm); S.loaded = true; render(); };
    db.collection(S.base + 'net').onSnapshot(s => { S.dbChunks = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.n || 0) - (b.n || 0)); if (!s.metadata.fromCache) got('net'); rebuild(); render(); }, bad);
    db.collection(S.base + 'people').onSnapshot(s => { const o = {}; s.docs.forEach(d => { o[d.id] = { ...d.data() }; }); S.dbPeople = o; if (!s.metadata.fromCache) got('people'); rebuild(); render(); }, bad);
    db.collection(S.base + 'msg').onSnapshot(s => { S.dbMsg = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.n || 0) - (b.n || 0)); rebuild(); render(); }, () => {});
    db.doc(S.base + 'cfg/main').onSnapshot(s => { S.cfg = s.exists ? { ...s.data() } : null; if (!s.metadata.fromCache) got('cfg'); rebuild(); render(); }, bad);
  });
  use('sample').then(x => { S.sample = x; render(); });
  use('dictation').then(d => { if (d) { S.dict = d; wireDict(d); } });
  use('downloads').then(d => { S.dl = d; });
  use('desktop').then(setupDesktop);
}
W.__linkup = { parseCSV, readConnections, csvFromZip, pdate, mkId, buildSample, typeOf, S };
start();
// Enter on the fill-in page saves the row (handled before other key or change handlers re-draw it)
D.addEventListener('keydown', e => {
  const f = e.key === 'Enter' && e.target.closest && e.target.closest('form.fillrow'); if (!f) return;
  e.preventDefault(); e.stopPropagation(); saveFill(f.dataset.fill, f);
}, true);
// Enter in the goal sentence moves on, like the button next to it
D.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !e.target || e.target.id !== 'gGoal') return;
  const b = $('[data-need]'); e.preventDefault();
  if (b) b.click(); else e.target.blur();
});

function snoozeTo(id, date) {
  const x = S.byId.get(id); S.snzOpen = null; if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  if (!x || !/^\d{4}-\d\d-\d\d$/.test(date)) { render(); return; }
  savePerson(id, { next: date, snz: date });
  toast(`${x.first || 'They'}'ll be back ${date === addDays(today(), 1) ? 'tomorrow' : fmtD(date)}.`);
}
// Typing a date reports partial years as you go (0002, 0020, 0202, 2027), and the iPhone wheel fires while it turns.
// So only a whole date from tomorrow to two years out snoozes; a date in the past says so and waits.
D.addEventListener('change', e => {
  const t = e.target; if (!t || !t.dataset || !t.dataset.snzpick || !S.snzOpen) return;
  const v = t.value, hint = t.closest('.snzpick') && t.closest('.snzpick').querySelector('.snzhint'), say = m => { if (hint) hint.textContent = m; };
  if (!/^\d{4}-\d\d-\d\d$/.test(v) || +v.slice(0, 4) < new Date().getFullYear()) { say(''); return; }
  if (v < addDays(today(), 1)) { say('Pick a date after today.'); return; }
  if (v > addDays(today(), 730)) { say('Pick a date in the next two years.'); return; }
  snoozeTo(t.dataset.snzpick, v);
});
D.addEventListener('click', e => { if (S.snzOpen && !e.target.closest('.snzwrap')) { S.snzOpen = null; render(); } });
D.addEventListener('keydown', e => { if (e.key === 'Escape' && S.snzOpen) { S.snzOpen = null; render(); } });

// Enter saves the Add person form (not inside the notes box), and the "who introduced you" field
D.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.shiftKey || !e.target) return;
  if (['afName', 'afRole', 'afCo', 'afUrl', 'afFrom'].includes(e.target.id)) { const b = $('[data-act="addsave"]'); if (b) { e.preventDefault(); b.click(); } }
  else if (e.target.dataset && e.target.dataset.from) { e.preventDefault(); e.target.blur(); }
});
