/* LinkUp: overlays (log a chat, ask, add someone, new group) */
function openOv(html, kind) { S.ov = kind; $('#overlay').innerHTML = `<div class="scrim" data-scrim>${html}</div>`; }
function closeOv() { if (S.listening && S.dict) S.dict.stop().catch(() => {}); if (S.ov === 'confirm' && cres) { cres(false); cres = null; } S.ov = null; S.log = null; S.add = null; $('#overlay').innerHTML = ''; }

/* ---------- Log a chat ---------- */
function openLog(id) { S.log = { id: id || null, text: '', res: null, busy: false }; rLog(); setTimeout(() => { const t = $('#lt'); if (t) t.focus(); }, 40); }
function rLog() {
  const L = S.log; if (!L) return; const x = L.id && S.byId.get(L.id);
  if (L.busy) { openOv(`<div class="sheet" style="text-align:center;max-width:520px" aria-live="polite"><div style="display:flex;justify-content:center">${bonsai(150)}</div><p style="margin-top:18px;font-size:20px;font-weight:300;letter-spacing:-.02em">Reading your note…</p><p class="mute" style="margin-top:6px">Pulling out next steps, advice and new people.</p></div>`, 'log'); return; }
  if (L.res) return rRes();
  const v = $('#lt') ? $('#lt').value : L.text;
  openOv(`<div class="sheet" role="dialog" aria-labelledby="lh"><div class="sheeth"><h2 id="lh">${x ? 'Log a chat with ' + esc(x.first || x.name) : 'Log a chat'}</h2><button class="ib round" data-close aria-label="Close">${ic('x')}</button></div>
  ${x ? `<div class="row" style="padding:8px 10px;border-radius:14px;background:var(--well)">${av(x, 'xs')}<span class="grow"><b style="font-weight:500">${esc(x.name)}</b> <span class="mute">${esc(roleLine(x))}</span></span><button class="btn sm" data-act="rewho">Change</button></div>`
  : `<label class="field">Who did you talk to? <span class="faint sm">Optional, LinkUp can tell from your note</span><input id="lwho" placeholder="Start typing a name" autocomplete="off"></label><div id="lsug" class="stack" style="gap:2px;margin-top:6px"></div>`}
  <div style="text-align:center;margin:26px 0 8px">${S.dict ? `<button class="listen ${S.listening ? 'on' : ''}" id="lmic" data-act="mic" aria-label="${S.listening ? 'Stop' : 'Start'} talking">${ic('mic')}</button><p class="mute" id="lst" style="margin-top:12px">${S.listening ? 'Listening. Tap to stop.' : TAP + ' and just say what happened'}</p>${S.listening ? '<div class="wave" aria-hidden="true" style="margin-top:8px">' + Array.from({ length: 14 }, (_, i) => `<i style="animation-delay:${(i * .07).toFixed(2)}s"></i>`).join('') + '</div>' : ''}` : (TOUCH ? `<p class="mute" style="max-width:420px;margin:0 auto">Want to talk instead of type? Tap the box below, then the <span class="ib" style="display:inline-flex;width:26px;height:26px;vertical-align:middle">${ic('mic')}</span> on your keyboard. Your phone writes it out as you speak.</p>` : '<p class="mute">Type what happened. Voice works in Chrome and in the Claude desktop app.</p>')}</div>
  <p class="mute sm" id="lpart" style="min-height:20px;text-align:center"></p>
  <textarea id="lt" class="note" style="min-height:130px;font-size:16px" placeholder="${x ? 'What did you talk about? Any advice, intros or next steps?' : 'Had coffee with Priya Raman. She said... She will introduce me to... I should follow up on Friday.'}">${esc(v)}</textarea>
  <div class="row" style="justify-content:flex-end;gap:8px;margin-top:16px;flex-wrap:wrap"><button class="btn" data-act="plain">Save as is</button><button class="btn pri" data-act="think" ${S.sample ? '' : 'disabled'}>Turn it into next steps</button></div></div>`, 'log');
}
function sugg(q) {
  const b = $('#lsug'); if (!b) return; q = q.trim().toLowerCase(); if (!q) { b.innerHTML = ''; return; }
  const r = S.all.filter(x => x.name.toLowerCase().includes(q)).sort((a, b) => b.warm - a.warm || b.score - a.score).slice(0, 5);
  b.innerHTML = r.map(x => `<button class="row" style="padding:8px;border-radius:12px;text-align:left" data-pick="${esc(x.id)}">${av(x, 'xs')}<span><b style="font-weight:500">${esc(x.name)}</b> <span class="mute sm">${esc(roleLine(x))}</span></span></button>`).join('');
}
const splitName = n => { const p = String(n || '').trim().split(/\s+/); return { first: p[0] || '', last: p.slice(1).join(' ') }; };
// a person by name: exact full names only, so "Omar Kimball" never lands on "Omar Kim".
// A first name alone counts only when exactly one person you've talked to has it.
const findByName = (n, co) => {
  const k = String(n || '').trim().toLowerCase().replace(/\s+/g, ' '); if (!k) return null;
  const ex = S.all.filter(x => x.name.toLowerCase() === k);
  if (ex.length === 1) return ex[0];
  if (ex.length > 1) { const c = String(co || '').trim().toLowerCase(); return (c && ex.find(x => (x.company || '').toLowerCase().includes(c))) || ex.slice().sort((a, b) => (b.lc || '').localeCompare(a.lc || '') || b.warm - a.warm)[0]; }
  if (!k.includes(' ')) { const f = S.all.filter(x => (x.first || '').toLowerCase() === k && (x.logs.length || x.stage)); return f.length === 1 ? f[0] : null; }
  return null;
};
async function think() {
  if (S.listening && S.dict) await S.dict.stop().catch(() => {});
  const raw = ($('#lt') || {}).value ? $('#lt').value.trim() : ''; if (!raw) { toast('Say or type a few words first.'); return; }
  const L = S.log; L.text = raw; const typed = ($('#lwho') || {}).value || ''; const c = C(), t = today();
  const x = L.id && S.byId.get(L.id);
  L.busy = true; rLog();
  const prompt = `You turn a quick spoken note, made by someone who is networking, into structured data.
Today is ${t} (${new Date().toLocaleDateString('en-US', { weekday: 'long' })}). Their goal: "${c.goal}".
${x ? `They talked with ${x.name}${x.position ? ', ' + x.position : ''}${x.company ? ' at ' + x.company : ''}. Current stage: ${x.stage || 'none'}.` : `They did not say who it was with${typed ? ', but typed "' + typed + '"' : ''}. Work it out from the note.`}
Their groups: ${c.groups.map(g => g.name).join(', ') || 'none'}. Pipeline stages in order: ${c.stages.join(', ')}.
Return only JSON:
{"kind":"chat" or "group" (group = the note only asks to put people in a group),
"person":{"name":"full name of who they talked with","company":"","role":""},
"group":{"name":"group name","people":["full names"]},
"summary":"2 or 3 plain sentences in past tense, written as the user's own note",
"actions":[{"text":"short next step for the user","due":"YYYY-MM-DD or empty"}],
"advice":["advice the other person gave that the user should act on, short"],
"mentions":[{"name":"full name","company":"","role":"","context":"why they came up, under 15 words","intro":true if the other person will introduce the user}],
"stage":"best stage from the list, or empty","followUp":"YYYY-MM-DD or empty","groups":["existing group names this person clearly belongs in, or empty"],"about":{"from":"where the person is from, only if the note says","education":"schools or degrees, only if said","career":"past roles or career path, only if said","interests":"hobbies or interests, only if said","personal":"other personal context they shared, like family or a move, only if said"}}
For "about", use only what the note says about the person you talked with; leave a field empty otherwise; never include health, religion, politics or sexuality.
Turn relative dates like Friday into real dates from today. Never invent facts. No em dashes.
The note:
"""${raw}"""`;
  try { const out = await S.sample.json(prompt, { cache: false }); if (S.log !== L) return; L.res = normRes(out, c); const R = L.res; if (R.kind !== 'group' && !R.summary && !R.actions.length && !R.person.name && !R.advice.length) throw new Error('empty'); }
  catch (e) { if (e && e.code === 'not_granted') S.sample = null; if (S.log !== L) return; L.busy = false; rLog(); toast("Claude couldn't read that note. You can still save it as is."); return; }
  L.busy = false;
  if (L.res.kind === 'group' && L.res.group.name) { applyGroup(L.res.group); closeOv(); return; }
  if (!L.id) { const m = findByName(L.res.person.name || typed, L.res.person.company); if (m) L.id = m.id; else L.newPerson = L.res.person.name ? L.res.person : typed ? { name: typed } : null; }
  rRes();
}
function normRes(o, c) {
  o = o && typeof o === 'object' ? o : {}; const s = v => typeof v === 'string' ? noDash(v) : '';
  if (typeof o.person === 'string') o.person = { name: o.person };
  return { kind: o.kind === 'group' ? 'group' : 'chat', person: { name: s(o.person && o.person.name), company: s(o.person && o.person.company), role: s(o.person && o.person.role) },
    group: { name: s(o.group && o.group.name), people: (o.group && Array.isArray(o.group.people) ? o.group.people : []).map(s).filter(Boolean) },
    about: (() => { const a = o.about && typeof o.about === 'object' ? o.about : {}; const r = {}; ABOUT_KEYS.forEach(k => { if (s(a[k])) r[k] = s(a[k]); }); return r; })(),
    summary: s(o.summary), actions: (Array.isArray(o.actions) ? o.actions : []).slice(0, 8).map(a => ({ text: s(a && a.text), due: isISO(s(a && a.due)) ? s(a.due) : '' })).filter(a => a.text),
    advice: (Array.isArray(o.advice) ? o.advice : []).map(s).filter(Boolean).slice(0, 5),
    mentions: (Array.isArray(o.mentions) ? o.mentions : []).slice(0, 6).map(m => ({ name: s(m && m.name), company: s(m && m.company), role: s(m && m.role), context: s(m && m.context), intro: !!(m && m.intro), added: '' })).filter(m => m.name),
    stage: c.stages.includes(s(o.stage)) ? s(o.stage) : '', followUp: isISO(s(o.followUp)) ? s(o.followUp) : '',
    groups: (Array.isArray(o.groups) ? o.groups : []).map(s).filter(g => c.groups.some(x => x.name.toLowerCase() === g.toLowerCase())) };
}
function applyGroup(g) {
  const c = C(); let grp = c.groups.find(x => x.name.toLowerCase() === g.name.toLowerCase());
  const groups = c.groups.slice();
  if (!grp) { grp = { id: 'g' + Date.now().toString(36), name: g.name, shape: ['c', 's', 'l'][groups.length % 3], rhythm: c.rhythm || 90 }; groups.push(grp); saveCfg({ groups }); }
  const hit = [], miss = [];
  g.people.forEach(n => { const p = findByName(n); if (p) { if (!p.groups.includes(grp.id)) savePerson(p.id, { groups: [...p.groups, grp.id] }, true); hit.push(p.first || p.name); } else miss.push(n); });
  render(); toast(hit.length ? `Added ${hit.join(' and ')} to ${grp.name}.` + (miss.length ? ` Couldn't find ${miss.join(', ')}.` : '') : `Made the group ${grp.name}.` + (miss.length ? ` Couldn't find ${miss.join(', ')}.` : ''));
}
function rRes() {
  const L = S.log, r = L.res, c = C(), x = L.id && S.byId.get(L.id), np = L.newPerson;
  const who = x ? x.first || x.name : np ? splitName(np.name).first : 'them';
  const fu = r.followUp || r.actions.map(a => a.due).filter(Boolean).sort()[0] || '';
  openOv(`<div class="sheet wide" role="dialog" aria-labelledby="rh"><div class="sheeth"><h2 id="rh">Here's what I heard</h2><button class="ib round" data-close aria-label="Close">${ic('x')}</button></div>
  ${x ? `<div class="row" style="margin-bottom:16px">${av(x, 's')}<span><b style="font-weight:500">${esc(x.name)}</b> <span class="mute">${esc(roleLine(x))}</span></span></div>` : np ? `<div class="row" style="margin-bottom:16px;padding:12px 14px;border-radius:16px;background:var(--well)"><span class="av s" style="background:var(--t2)">${esc(ini(splitName(np.name)))}</span><span class="grow"><b style="font-weight:500">${esc(np.name)}</b> <span class="mute">${esc([np.role, np.company].filter(Boolean).join(', '))}</span><span class="mute sm" style="display:block">New person. LinkUp will add them.</span></span></div>`
  : `<label class="field" style="margin-bottom:16px">Who was this with?<input id="lwho2" placeholder="Their full name"></label>`}
  <label class="field">Summary<textarea id="rs" class="note" style="min-height:90px">${esc(r.summary || L.text)}</textarea></label>
  ${r.actions.length ? `<p class="h3" style="margin-top:20px">Next steps</p>${r.actions.map((a, i) => `<div class="row rarow" style="padding:8px 0;gap:10px"><input type="checkbox" id="ra${i}" checked aria-label="Keep this step" style="width:18px;height:18px;accent-color:var(--acc)"><input id="rat${i}" value="${esc(a.text)}" aria-label="Step" style="flex:1;border:0;outline:0;border-radius:10px;background:var(--well);padding:9px 12px"><input type="date" id="rad${i}" value="${esc(a.due)}" aria-label="Due" style="border:0;border-radius:10px;background:var(--well);padding:8px 10px;color:var(--ink)"></div>`).join('')}` : ''}
  ${r.advice.length ? `<p class="h3" style="margin-top:20px">Advice to act on</p>${r.advice.map((a, i) => `<label class="row" style="padding:6px 0;gap:10px"><input type="checkbox" id="rv${i}" checked style="width:18px;height:18px;accent-color:var(--acc)">${esc(a)}</label>`).join('')}` : ''}
  ${r.mentions.length ? `<p class="h3" style="margin-top:20px">People ${esc(who)} mentioned</p>${r.mentions.map((m, i) => { const ex = findByName(m.name); return `<div class="row" style="padding:10px 0;border-top:1px solid var(--line)"><span class="grow"><b style="font-weight:500">${esc(m.name)}</b> <span class="mute sm">${esc([m.role, m.company].filter(Boolean).join(', '))}${m.context ? ' · ' + esc(m.context) : ''}</span>${m.intro ? `<span class="sm" style="display:block">${who === 'them' ? 'They' : esc(who)} will introduce you. LinkUp will remember.</span>` : ''}</span>${m.added ? '<span class="pill">Added</span>' : ex && ex.name.toLowerCase() === m.name.toLowerCase() ? '<span class="pill">In your network</span>' : `<button class="btn sm" data-addm="${i}">Add ${esc(splitName(m.name).first)}</button>`}</div>`; }).join('')}` : ''}
  <div class="row" style="gap:16px;margin-top:20px;flex-wrap:wrap"><label class="field" style="flex:1 1 200px">Stage<select id="rstg"><option value="">Not in pipeline</option>${c.stages.map(s => `<option ${s === (r.stage || (x && x.stage)) ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label><label class="field" style="flex:1 1 200px">Next follow-up<input type="date" id="rfu" value="${esc(fu)}"></label></div>
  <div class="row" style="justify-content:flex-end;gap:8px;margin-top:22px"><button class="btn" data-act="reedit">Edit note</button><button class="btn pri" data-act="saveres">${who === 'them' ? 'Save' : `Save to ${esc(who)}'s page`}</button></div></div>`, 'log');
}
function saveRes() {
  const L = S.log, r = L.res, c = C(); let id = L.id;
  if (!id) {
    const name = (L.newPerson && L.newPerson.name) || (($('#lwho2') || {}).value || '').trim();
    if (!name) { toast('Add who this was with first.'); return; }
    const ex = findByName(name);
    if (ex && ex.name.toLowerCase() === name.toLowerCase()) id = ex.id;
    else { id = newId(); S.people[id] = S.dbPeople[id] = { ...splitName(name), company: (L.newPerson && L.newPerson.company) || '', position: (L.newPerson && L.newPerson.role) || '', url: '', src: 'manual', logs: [], updated: Date.now() }; rebuild(); }
  }
  const actions = r.actions.map((a, i) => ({ text: ($('#rat' + i) || {}).value || a.text, due: ($('#rad' + i) || {}).value || '', done: false, keep: ($('#ra' + i) || {}).checked })).filter(a => a.keep && a.text.trim()).map(({ keep, ...a }) => a);
  const advice = r.advice.filter((a, i) => ($('#rv' + i) || {}).checked).map(text => ({ text, done: false }));
  const cur = S.people[id] || seed(id);
  const gids = r.groups.map(n => (c.groups.find(g => g.name.toLowerCase() === n.toLowerCase()) || {}).id).filter(Boolean);
  const next = $('#rfu').value || '', stage = $('#rstg').value;
  const x = S.byId.get(id);
  if (r.about && Object.keys(r.about).length) { const base = (S.people[id] || {}).about || {}; const merged = { ...base }; Object.entries(r.about).forEach(([k, v]) => { if (!base[k]) merged[k] = v; else if (!base[k].toLowerCase().includes(v.toLowerCase())) merged[k] = base[k] + '. ' + v; }); savePerson(id, { about: merged }, true); }
  saveLog(id, { summary: $('#rs').value.trim() || L.text, raw: L.text, actions, mentions: r.mentions.map(m => m.name) }, { next, stage, advice: [...advice, ...(cur.advice || [])].slice(0, 12), groups: [...new Set([...(cur.groups || []), ...gids])] });
  closeOv(); spaceTip(); toast(next ? `Saved. Follow up with ${x ? x.first || x.name : 'them'} ${/^(Today|Tomorrow)$/.test(when(next)) ? when(next).toLowerCase() : 'on ' + when(next)}.` : 'Saved to the timeline.');
  if (S.view === 'coffee' && S.arg === id) go(`#coffee/${id}/debrief`); else if (S.view !== 'person' && S.view !== 'setup') go('#p/' + id);
}
function addMention(i) {
  const L = S.log, m = L.res.mentions[i], x = L.id && S.byId.get(L.id), c = C(); const id = newId();
  savePerson(id, { ...splitName(m.name), company: m.company, position: m.role, url: '', src: 'mentioned', from: x ? x.name : (L.newPerson ? L.newPerson.name : ''), notes: m.context, stage: c.stages[0] || '' }, true);
  m.added = id; rRes(); toast(`Added ${m.name}${x ? ', with ' + (x.first || x.name) + ' as who sent you' : ''}.`);
}

/* ---------- Ask your network ---------- */
function find(i, seen) {
  i = i || {}; const lc = s => String(s || '').toLowerCase(); let r = S.all;
  if (i.company) r = r.filter(x => lc(x.company).includes(lc(i.company))); if (i.role) r = r.filter(x => lc(x.position).includes(lc(i.role))); if (i.name) r = r.filter(x => lc(x.name).includes(lc(i.name)));
  if (i.type) r = r.filter(x => x.type === i.type); if (i.stage) r = r.filter(x => lc(x.stage) === lc(i.stage)); if (i.onlyFit) r = r.filter(x => x.fit);
  if (i.group) { const g = C().groups.find(g => lc(g.name).includes(lc(i.group))); r = g ? r.filter(x => x.groups.includes(g.id)) : []; }
  if (i.talkedTo) r = r.filter(x => x.logs.length);
  const total = r.length; r = [...r].sort((a, b) => b.warm - a.warm || b.score - a.score).slice(0, 25); r.forEach(x => seen && seen.add(x.id));
  return { total, people: r.map(x => ({ name: x.name, title: x.position || '', company: x.company || '', stage: x.stage || '', warmth: WORDS[x.warm], lastTalked: x.lc || 'never', linkedinMessages: x.msg ? x.msg.n : 0, lastMessaged: x.lm || 'never', theyWroteLast: !!(x.msg && x.msg.w === 'them'), introducedBy: x.from || '', fitsGoal: x.fit, why: x.why, lastNote: x.logs[0] ? String(x.logs[0].summary).slice(0, 240) : '' })) };
}
function overview() { const c = C(), A = S.all, m = {}; A.filter(x => x.fit).forEach(x => { if (x.company) m[x.company] = (m[x.company] || 0) + 1; }); const st = {}; A.forEach(x => { if (x.stage) st[x.stage] = (st[x.stage] || 0) + 1; }); return { goal: c.goal, targetCompanies: list(c.companies), total: A.length, fitGoal: A.filter(x => x.fit).length, topCompaniesAmongFits: Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 10), pipeline: st, groups: c.groups.map(g => g.name), dueThisWeek: A.filter(x => x.next && x.next <= addDays(today(), 7)).length }; }
function openAsk() {
  openOv(`<div class="sheet" role="dialog" aria-label="Ask your network" style="max-width:720px"><form id="askF" class="row" style="gap:12px;padding:4px 4px 16px;border-bottom:1px solid var(--line)">${ic('search', 'faint')}<input id="askQ" placeholder="Who do I know at NVIDIA who works on AI?" autocomplete="off" style="flex:1;border:0;outline:0;background:transparent;font-size:20px"><span class="kbd esck">Esc</span></form>
  <div id="askOut" style="padding-top:18px"><p class="cap">Try asking</p>${['Who can introduce me to someone at Microsoft?', 'Which recruiters fit my goal?', 'Who have I not talked to in months?', 'Who sent me the most intros?'].map(q => `<button class="row" style="width:100%;text-align:left;padding:12px 0;border-top:1px solid var(--line)" data-askq="${esc(q)}">${ic('right', 'faint')}${esc(q)}</button>`).join('')}</div></div>`, 'ask');
  setTimeout(() => { const i = $('#askQ'); if (i) i.focus(); }, 30);
}
async function ask(q) {
  q = q.trim(); if (!q) return; const box = $('#askOut'); if (!box) return;
  if (!S.all.length) { box.innerHTML = '<p class="ans">Import your network first, then ask away.</p>'; return; }
  box.innerHTML = `<p class="mute sm">${esc(q)}</p><p class="ans" id="aa" style="margin-top:8px">Looking…</p><div id="ap" style="margin-top:14px"></div>`;
  const seen = new Set(), aa = $('#aa');
  const local = () => { const ws = q.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !['who', 'what', 'know', 'does', 'the', 'and', 'with', 'any', 'have', 'people', 'someone', 'anyone', 'work', 'works'].includes(w)); const r = S.all.filter(x => { const s = (x.name + ' ' + (x.company || '') + ' ' + (x.position || '')).toLowerCase(); return ws.some(w => s.includes(w)); }).sort((a, b) => b.score - a.score).slice(0, 8); r.forEach(x => seen.add(x.id)); aa.textContent = r.length ? 'Closest matches in your network:' : 'No one matches those words. Try a company or a title.'; };
  if (S.sample) {
    try {
      const c = C();
      const res = await S.sample(`You help someone work their professional network. Their goal: "${c.goal}". Today is ${today()}.
Use the tools to look people up before answering, and never invent people or facts. Answer in 1 to 3 short sentences of plain text, no markdown, no em dashes. Name the most relevant people and suggest one next move when it helps.
Question: ${q}`, { cache: false, onText: ({ text }) => { if (aa.isConnected) aa.textContent = text; }, tools: [
        { name: 'find_people', description: "Search the user's network. All fields optional, case-insensitive partial matches. Returns total and up to 25 people, warmest and best goal match first.", inputSchema: { type: 'object', properties: { company: { type: 'string' }, role: { type: 'string', description: 'Words in their job title' }, name: { type: 'string' }, type: { type: 'string', enum: ['Recruiter', 'Product', 'Leader', 'Engineer', 'Student'] }, stage: { type: 'string' }, group: { type: 'string' }, onlyFit: { type: 'boolean' }, talkedTo: { type: 'boolean', description: 'Only people the user has logged a chat with' } } }, execute: i => find(i, seen) },
        { name: 'network_overview', description: 'Totals: size, how many fit the goal, top companies, pipeline counts, groups, follow-ups due this week.', inputSchema: { type: 'object', properties: {} }, execute: () => overview() }] });
      const at = noDash(res && res.text); if (!at) throw new Error('empty'); if (aa.isConnected) aa.textContent = at;
    } catch (e) { if (e && e.code === 'not_granted') S.sample = null; local(); }
  } else local();
  if (!aa.isConnected) return;
  const named = [...seen].map(id => S.byId.get(id)).filter(Boolean), txt = aa.textContent.toLowerCase(), top = named.filter(x => txt.includes(x.name.toLowerCase()));
  $('#ap').innerHTML = (top.length ? top : named).slice(0, 6).map(x => `<a class="sidelink" href="#p/${esc(x.id)}" data-close>${av(x, 's')}<span class="stack grow"><span style="font-weight:500">${esc(x.name)}</span><span class="mute sm">${esc(roleLine(x))}</span></span>${x.stage ? `<span class="pill">${esc(x.stage)}</span>` : ''}</a>`).join('');
}

/* ---------- Add someone new ---------- */
function openAdd() { S.add = { mode: 'pick' }; rAdd(); }
function rAdd() {
  const A = S.add; if (!A) return;
  if (A.mode === 'reading') { openOv(`<div class="sheet wide" aria-live="polite"><div class="row" style="gap:28px;align-items:flex-start;flex-wrap:wrap"><div style="width:260px;flex:none;position:relative;overflow:hidden;border-radius:18px">${A.url ? `<img src="${A.url}" alt="Your screenshot" style="width:100%;display:block">` : ''}<span class="scanline"></span></div><div class="grow"><h2 style="font-size:22px;font-weight:500">Reading the screenshot…</h2><p class="mute" style="margin-top:8px">Pulling out their name, role and company.</p></div></div></div>`, 'add'); return; }
  if (A.mode === 'form') {
    const f = A.f || {}; const c = C();
    const recent = S.all.filter(x => x.warm >= 3).slice(0, 2);
    openOv(`<div class="sheet wide" role="dialog" aria-labelledby="afh"><div class="sheeth"><h2 id="afh">${A.read ? 'Got it. Check ' + esc(splitName(f.name).first || 'their') + "'s details." : 'Add someone new'}</h2><button class="ib round" data-close aria-label="Close">${ic('x')}</button></div>
    <div class="row" style="gap:28px;align-items:flex-start;flex-wrap:wrap">${A.url ? `<div style="width:240px;flex:none"><img src="${A.url}" alt="Your screenshot" style="width:100%;border-radius:16px;display:block"><button class="mute" style="margin-top:10px" data-act="addshot">Use a different screenshot</button></div>` : ''}
    <div class="grow stack" style="gap:12px;min-width:280px">
      <label class="field">Full name<input id="afName" value="${esc(f.name || '')}" placeholder="John Brown"></label>
      <div class="row" style="gap:12px;flex-wrap:wrap"><label class="field" style="flex:1 1 200px">Role<input id="afRole" value="${esc(f.role || '')}"></label><label class="field" style="flex:1 1 200px">Company<input id="afCo" value="${esc(f.company || '')}"></label></div>
      <label class="field">LinkedIn profile link <span class="faint sm">optional</span><input id="afUrl" value="${esc(f.url || '')}" placeholder="https://www.linkedin.com/in/..."></label>
      <label class="field" style="margin-top:6px"><span style="color:var(--ink);font-weight:500">Why did you meet ${esc(splitName(f.name).first || 'them')}?</span><textarea id="afWhy" class="note" style="min-height:70px" placeholder="Met at the career fair. Wants to talk about AI roles.">${esc(f.why || '')}</textarea></label>
      <div class="row" style="flex-wrap:wrap;gap:8px"><span class="mute">Who sent you?</span>${['No one', ...recent.map(x => x.name)].map(n => `<button class="chip ${(A.from || 'No one') === n ? 'on' : ''}" data-afrom="${esc(n)}">${esc(n)}</button>`).join('')}<input id="afFrom" placeholder="Someone else" value="${esc(A.from && !['No one', ...recent.map(x => x.name)].includes(A.from) ? A.from : '')}" style="border:0;outline:0;border-radius:999px;background:var(--track);padding:9px 14px;width:150px" list="names2"><datalist id="names2">${S.all.filter(y => y.logs.length).slice(0, 100).map(y => `<option value="${esc(y.name)}">`).join('')}</datalist></div>
      ${c.groups.length ? `<div class="stack" style="gap:8px"><span class="mute">Groups</span>${groupPicker(A.groups || [], g => `data-agrp="${esc(g.id)}"`, 'add')}</div>` : ''}
      ${A.dup && S.byId.get(A.dup) ? (() => { const ex = S.byId.get(A.dup); return `<div class="card" style="padding:14px 16px;box-shadow:inset 0 0 0 1px var(--accGlow)"><p style="font-weight:500">You already have a ${esc(ex.name)}${roleLine(ex) ? ` <span class="mute" style="font-weight:400">(${esc(roleLine(ex))})</span>` : ''}.</p><p class="mute sm" style="margin-top:2px">Same person, or someone new?</p><div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn sm pri" data-act="dupsame">Same person, update them</button><button class="btn sm" data-act="dupnew">Someone new</button></div></div>`; })() : `<div class="row" style="justify-content:flex-end;gap:8px;margin-top:8px"><button class="btn pri" data-act="addsave">Add ${esc(splitName(f.name).first || 'person')}</button></div>`}
    </div></div></div>`, 'add'); return;
  }
  openOv(`<div class="sheet" role="dialog" aria-labelledby="anh"><div class="sheeth"><h2 id="anh">Add someone new</h2><button class="ib round" data-close aria-label="Close">${ic('x')}</button></div>
  <button class="drop" data-act="addshot" id="shotDrop" style="width:100%;min-height:300px">
    <span class="demo" aria-hidden="true"><span class="dcard"><span class="dband"></span><span class="dface"></span><b>John Brown</b><i></i><i style="width:60%"></i><span class="dflash"></span></span><span class="dfields"><span class="faint small">LinkUp fills in</span>${[150, 120, 90].map((w, i) => `<span class="dline" style="width:${w}px;animation-delay:${i * .12}s"></span>`).join('')}</span></span>
    <span style="font-size:26px;font-weight:300;letter-spacing:-.03em;margin-top:6px">Screenshot. Drop. <span class="acc">Done.</span></span>
    <span class="mute">${TOUCH ? 'Tap to pick a screenshot of their profile from your photos' : 'Drop a screenshot of their profile here, or press <span class="kbd">Ctrl V</span>'}</span></button>
  <div class="row faint small" style="gap:14px;margin:22px 0 16px" aria-hidden="true"><span class="grow" style="height:1px;background:var(--line)"></span>or<span class="grow" style="height:1px;background:var(--line)"></span></div>
  <div class="row" style="gap:12px;flex-wrap:wrap"><button class="card row grow" style="padding:16px;text-align:left;min-width:220px" data-act="log"><span class="mic" style="width:44px;height:44px;border-radius:50%;background:var(--acc);color:var(--accInk);display:grid;place-items:center">${ic('mic')}</span><span class="stack"><b style="font-weight:500">Say it</b><span class="mute sm">"Met John at the career fair..."</span></span></button>
  <button class="card row grow" style="padding:16px;text-align:left;min-width:220px" data-act="addtype"><span class="ib round" style="width:44px;height:44px">${ic('key')}</span><span class="stack"><b style="font-weight:500">Type it</b><span class="mute sm">Fill in the details yourself</span></span></button></div>
  <p class="faint small" style="text-align:center;margin-top:18px">LinkUp keeps the details, not the screenshot.</p></div>`, 'add');
}
async function readShot(file) {
  if (!file || !/^image\//.test(file.type)) { toast('That needs to be an image.'); return; }
  S.add = S.add || {}; if (S.add.url) URL.revokeObjectURL(S.add.url);
  S.add.url = URL.createObjectURL(file); S.add.mode = 'reading'; rAdd();
  let f = {};
  try {
    const lim = S.sample && S.sample.limits ? await S.sample.limits() : null;
    if (!S.sample || (lim && !lim.images)) throw { code: 'no_images' };
    const o = await S.sample.json(`This is a screenshot of a professional profile, usually LinkedIn. Read only what is visible. Return JSON: {"name":"full name","role":"current job title","company":"current company","location":"","url":"profile URL if visible, else empty"}. Leave a field empty if you can't see it. Never guess.`, { images: [file], cache: false });
    if (!S.add) return;
    const g = o && typeof o === 'object' ? o : {};
    f = { name: String(g.name || '').trim(), role: String(g.role || '').trim(), company: String(g.company || '').trim(), url: /^https:\/\//.test(g.url || '') ? g.url : '' };
    S.add.read = true;
  } catch (e) { toast(e && e.code === 'no_images' ? 'Reading screenshots needs LinkUp open in Claude. Type the details instead.' : "Couldn't read that screenshot. Type the details instead."); }
  if (!S.add) return; S.add.f = f; S.add.mode = 'form'; rAdd();
}
function addSave() {
  const name = $('#afName').value.trim(); if (!name) { toast('Add their name first.'); return; }
  const A = S.add, why = $('#afWhy').value.trim(), typedFrom = $('#afFrom').value.trim(), from = typedFrom || (A.from && A.from !== 'No one' ? A.from : '');
  const u = $('#afUrl').value.trim(); const ex = findByName(name);
  if (ex && ex.name.toLowerCase() === name.toLowerCase() && !A.dupNew) {
    if (A.dupSame === ex.id) { // same person: fill in what you typed, keep what you had
      const cur = S.people[ex.id] || {}, role = $('#afRole').value.trim(), co = $('#afCo').value.trim(), url = fixUrl(u);
      const patch = { groups: [...new Set([...(ex.groups || []), ...(A.groups || [])])] };
      if (role) patch.position = role; if (co) patch.company = co; if (role || co) patch.edited = true; if (url) patch.url = url; if (from) patch.from = from;
      if (why) { patch.metAt = cur.metAt || why.slice(0, 160); patch.logs = [{ date: today(), at: Date.now(), summary: why, actions: [] }, ...(cur.logs || [])]; }
      savePerson(ex.id, patch); closeOv(); toast(`Updated ${ex.first || ex.name}.`); if (S.view !== 'setup') go('#p/' + ex.id); return;
    }
    syncAdd(); A.dup = ex.id; rAdd(); return;
  }
  const id = newId();
  savePerson(id, { ...splitName(name), position: $('#afRole').value.trim(), company: $('#afCo').value.trim(), url: fixUrl(u), src: 'manual', from, metAt: why ? why.slice(0, 160) : '', notes: '', groups: A.groups || [], logs: why ? [{ date: today(), at: Date.now(), summary: why, actions: [] }] : [] });
  closeOv(); toast(`Added ${splitName(name).first}.`); if (S.view !== 'setup') go('#p/' + id);
}

/* ---------- Rename or delete a group ---------- */
function openRenameGroup(gid) {
  const g = C().groups.find(x => x.id === gid); if (!g) return;
  openOv(`<div class="sheet" role="dialog" aria-labelledby="rgh" style="max-width:480px"><div class="sheeth"><h2 id="rgh">Rename group</h2><button class="ib round" data-close aria-label="Close">${ic('x')}</button></div>
  <form id="rgF" class="stack" style="gap:14px" data-gid="${esc(gid)}"><label class="field">Name<input id="rgName" value="${esc(g.name)}" autocomplete="off"></label><div class="row" style="justify-content:flex-end;gap:8px"><button type="button" class="btn" data-close>Cancel</button><button class="btn pri">Save</button></div></form></div>`, 'rgroup');
  setTimeout(() => { const i = $('#rgName'); if (i) { i.focus(); i.select(); } }, 30);
}
function deleteGroup(gid) {
  const g = C().groups.find(x => x.id === gid); if (!g) return; const who = S.all.filter(x => x.groups.includes(gid));
  confirmBox(`Delete "${g.name}"?`, who.length ? `${plural(who.length, 'person is', 'people are')} in it. They stay in your network; only the group goes.` : 'Nobody is in it yet.', 'Delete group', true).then(ok => {
    if (!ok) return;
    who.forEach(x => savePerson(x.id, { groups: x.groups.filter(id => id !== gid) }, true));
    S.pf.f = 'all'; saveCfg({ groups: C().groups.filter(x => x.id !== gid) }); toast(`Deleted ${g.name}.`);
  });
}

/* ---------- New group ---------- */
function openNewGroup(prefill = '') {
  openOv(`<div class="sheet" role="dialog" aria-labelledby="ngh" style="max-width:520px"><div class="sheeth"><h2 id="ngh">New group</h2><button class="ib round" data-close aria-label="Close">${ic('x')}</button></div>
  <form id="ngF" class="stack" style="gap:14px"><label class="field">Name<input id="ngName" value="${esc(prefill)}" placeholder="Classmates, founders, Microsoft referrals"></label>
  <p class="mute sm">Tip: you can also say "Put Sam and Naomi in Founders" in Log a chat.</p>
  <div class="row" style="justify-content:flex-end"><button class="btn pri">Make the group</button></div></form></div>`, 'group');
  setTimeout(() => { const i = $('#ngName'); if (i) i.focus(); }, 30);
}

/* ---------- Shortlist picker ---------- */
S.pq = '';
function openPick() { openOv(`<div class="sheet" role="dialog" aria-labelledby="pkh" style="max-width:640px"><div class="sheeth"><h2 id="pkh">Add to your shortlist</h2><button class="ib round" data-close aria-label="Close">${ic('x')}</button></div><div id="pkBody"></div></div>`, 'pick'); rPick(); const i = $('#pkQ'); if (i) i.focus(); }
function rPick() {
  const b = $('#pkBody'); if (!b) return; const q = S.pq.trim().toLowerCase();
  const pool = S.all.filter(x => !x.stage || x.stage === STAGES[0]);
  const list_ = (q ? pool.filter(x => (x.name + ' ' + (x.company || '') + ' ' + (x.position || '')).toLowerCase().includes(q)) : pool.filter(x => x.fit)).sort((a, b) => (!!a.stage - !!b.stage) || b.score - a.score).slice(0, 12);
  const keep = D.activeElement && D.activeElement.id === 'pkQ';
  b.innerHTML = `<label class="search" style="margin:4px 0 10px">${ic('search', 'faint')}<span class="sr">Find someone</span><input id="pkQ" value="${esc(S.pq)}" placeholder="Find a name, company or title" autocomplete="off"></label>
  <p class="mute sm" style="margin:6px 0 4px">${q ? 'Results' : 'Best matches for your goal'}</p>
  ${list_.length ? list_.map(x => `<div class="row" style="gap:12px;padding:10px 0;border-top:1px solid var(--line)">${av(x, 's')}<span class="grow stack" style="min-width:0"><span style="font-weight:500" class="ellip">${esc(x.name)}</span><span class="mute sm ellip">${esc(roleLine(x) || 'No company yet')}</span></span>${x.stage ? `<span class="mute sm row" style="gap:6px">${ic('check')}Added</span>` : `<button class="btn sm" data-shortlist="${esc(x.id)}">Add</button>`}</div>`).join('') : `<p class="mute" style="padding:16px 0">${q ? 'No one matches.' : 'No goal matches yet. Search for anyone by name.'}</p>`}`;
  if (keep) { const i = $('#pkQ'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
}

/* ---------- How to get your own copy (shown on someone else's shared LinkUp) ---------- */
function openHowCopy() {
  const st = (n, t) => `<div class="row" style="gap:14px;padding:14px 0;border-top:${n > 1 ? '1px solid var(--line)' : 'none'};align-items:flex-start"><span style="width:28px;height:28px;border-radius:50%;flex:none;display:grid;place-items:center;font-weight:600;background:var(--ink);color:var(--bg)">${n}</span><span style="padding-top:3px">${t}</span></div>`;
  openOv(`<div class="sheet" role="dialog" aria-labelledby="hch" style="max-width:520px"><div class="sheeth"><h2 id="hch">Get your own LinkUp</h2><button class="ib round" data-close aria-label="Close">${ic('x')}</button></div>
  <p class="mute">You're looking at a shared LinkUp. Make your own copy and your network saves privately in your Claude account. It takes ten seconds.</p>
  <div style="margin-top:14px">${st(1, 'At the very top left of this page, click <b style="font-weight:500">⋯</b> next to "LinkUp".')}${st(2, 'Choose <b style="font-weight:500">Duplicate</b>, then <b style="font-weight:500">Duplicate</b> again to confirm.')}${st(3, 'Your copy opens as "LinkUp (Copy)". Tap <b style="font-weight:500">Get started</b> there. It\'s yours from here on.')}</div>
  <p class="faint sm row" style="gap:8px;margin-top:14px">${ic('lock')}Nobody else can see your copy or what you save in it, including the person who shared this one.</p>
  <div class="row" style="justify-content:flex-end;gap:8px;margin-top:18px"><button class="btn" data-act="sample">Try sample people first</button><button class="btn pri" data-close>Got it</button></div></div>`, 'howcopy');
}
