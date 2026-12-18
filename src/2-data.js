/* LinkUp: LinkedIn import (CSV or zip), sample network, backup, delete */
function parseCSV(t) { const rows = []; let row = [], f = '', q = false; for (let i = 0; i < t.length; i++) { const ch = t[i]; if (q) { if (ch === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; } else if (ch === '"') q = true; else if (ch === ',') { row.push(f); f = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; } else f += ch; } if (f || row.length) { row.push(f); rows.push(row); } return rows; }
function pdate(s) { s = String(s || '').trim(); const m = s.match(/^(\d{1,2})[\s-]+([A-Za-z]{3})[a-z]*[\s-]+(\d{4})$/); if (m) { const mi = MON.findIndex(x => x.toLowerCase() === m[2].toLowerCase()); if (mi >= 0) return m[3] + '-' + pad(mi + 1) + '-' + pad(+m[1]); } if (isISO(s)) return s; const d = new Date(s); return isNaN(d) ? '' : iso(d); }
function mkId(u, f, l, c) { const m = String(u || '').match(/linkedin\.com\/in\/([^/?#]+)/i); let s = m ? m[1] : ''; try { s = decodeURIComponent(s); } catch (e) {} s = s.replace(/[^A-Za-z0-9_\-.~@+]/g, '-').slice(0, 100); return s ? 'li-' + s : 'n-' + hash(f + '|' + l + '|' + c).toString(36); }
function readConnections(text) {
  const rows = parseCSV(String(text).replace(/^﻿/, ''));
  const hi = rows.findIndex(r => r.map(x => x.trim().toLowerCase()).includes('first name')); if (hi < 0) return null;
  const H = rows[hi].map(x => x.trim().toLowerCase()), g = (r, k) => { const i = H.indexOf(k); return i >= 0 ? String(r[i] || '').trim() : ''; };
  const seen = new Set(), out = [];
  for (const r of rows.slice(hi + 1)) {
    const f = g(r, 'first name'), l = g(r, 'last name'); if (!f && !l) continue;
    const u = g(r, 'url'), co = g(r, 'company'); const id = mkId(u, f, l, co); let k = id, n = 2; while (seen.has(k)) k = id + '-' + n++; seen.add(k);
    out.push([k, f, l, /^https:\/\//i.test(u) ? u : '', g(r, 'email address'), co, g(r, 'position'), pdate(g(r, 'connected on'))]);
  }
  return out;
}
/* minimal zip reader: finds Connections.csv inside LinkedIn's archive */
// Minimal zip reader: finds Connections.csv (and messages.csv, if it's there) in LinkedIn's archive (large/ZIP64 archives and zips inside zips too).
async function csvFromZip(buf, depth = 0) {
  const v = new DataView(buf), u8 = new Uint8Array(buf), L = buf.byteLength, names = [];
  const big = o => Number(v.getBigUint64(o, true));
  let e = -1; for (let i = L - 22; i >= Math.max(0, L - 70000); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) { S.zipNames = names; return null; }
  let count = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true);
  if ((count === 0xFFFF || p === 0xFFFFFFFF) && e >= 20 && v.getUint32(e - 20, true) === 0x07064b50) { const z = big(e - 12); if (v.getUint32(z, true) === 0x06064b50) { count = big(z + 32); p = big(z + 48); } }
  const read = async (method, data) => {
    if (method === 0) return data;
    if (method === 8 && 'DecompressionStream' in W) { const st = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return new Uint8Array(await new Response(st).arrayBuffer()); }
    return null;
  };
  const inner = []; let conn = null;
  for (let n = 0; n < count && p + 46 <= L; n++) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const method = v.getUint16(p + 10, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true);
    let csize = v.getUint32(p + 20, true), usize = v.getUint32(p + 24, true), off = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
    if (csize === 0xFFFFFFFF || usize === 0xFFFFFFFF || off === 0xFFFFFFFF) { // ZIP64 sizes live in the extra field
      let q = p + 46 + nl; const qe = q + xl;
      while (q + 4 <= qe) { const id = v.getUint16(q, true), sz = v.getUint16(q + 2, true); if (id === 1) { let r = q + 4; if (usize === 0xFFFFFFFF) { usize = big(r); r += 8; } if (csize === 0xFFFFFFFF) { csize = big(r); r += 8; } if (off === 0xFFFFFFFF) off = big(r); break; } q += 4 + sz; }
    }
    p += 46 + nl + xl + cl; names.push(name);
    const isCsv = /(^|\/)connections\.csv$/i.test(name), isMsg = /(^|\/)messages\.csv$/i.test(name), isZip = /\.zip$/i.test(name);
    if (!isCsv && !isMsg && !isZip) continue;
    if (off + 30 > L || v.getUint32(off, true) !== 0x04034b50) continue;
    const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
    const data = await read(method, u8.subarray(start, start + csize));
    if (!data) continue;
    if (isMsg) { if (S.zipMsgs == null) S.zipMsgs = new TextDecoder().decode(data); continue; }
    if (isCsv) { if (conn == null) conn = new TextDecoder().decode(data); continue; }
    if (depth < 2) inner.push(data);
  }
  for (const d of inner) { const t = await csvFromZip(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength), depth + 1); if (conn == null && t != null) conn = t; }
  if (!depth && conn == null) S.zipNames = names;
  return conn;
}
async function importFile(file) {
  if (!file || !ready()) return;
  let out = null; S.zipMsgs = null;
  try {
    if (/\.zip$/i.test(file.name) || file.type.includes('zip')) { const t = await csvFromZip(await file.arrayBuffer()); if (t == null) { S.zipMsgs = null; zipHelp(file.name); return; } out = readConnections(t); }
    else { const t = await file.text(); out = readConnections(t); if (!out && readMessages(t, [])) { S.zipMsgs = null; await importMessagesOnly(t); return; } }
  } catch (e) { out = null; }
  if (!out) { S.zipMsgs = null; toast("That doesn't look like LinkedIn's connections file."); return; }
  if (!out.length) { toast('No connections found in that file.'); return; }
  const before = new Set(S.dbChunks.flatMap(c => (c.rows || []).map(r => r[0])));
  const fresh = before.size ? out.filter(r => !before.has(r[0])).length : out.length;
  const noTitles = out.every(r => !r[5] && !r[6]);
  S.importing = { total: out.length, fit: 0 };
  if (S.view !== 'setup') go('#setup/5');
  render();
  const t0 = Date.now();
  await writeNetwork(out, false);
  // let the bonsai finish its moment, even when saving is quick
  const wait = 2400 - (Date.now() - t0); if (wait > 0) await new Promise(r => setTimeout(r, wait));
  let talked = 0;
  if (S.zipMsgs) { try { const m = readMessages(S.zipMsgs, out); if (m && m.matched) { await writeMessages(m.people); await saveCfg({ msgImported: today() }); talked = m.matched; } } catch (e) {} S.zipMsgs = null; }
  S.importing = null;
  const fit = S.all.filter(x => x.fit).length, said = talked ? ` You've messaged ${num(talked)} of them.` : '';
  toast((before.size ? `${num(out.length)} connections. ${num(fresh)} new, nobody duplicated.` : noTitles || !C().goal ? `${num(out.length)} people are in.` : `${num(out.length)} people are in. ${num(fit)} fit your goal.`) + said);
  S.after = noTitles && noCo().length > 20 ? '#fill' : '#today';
  go(C().goal ? S.after : '#setup/3');
}
async function writeNetwork(rows) {
  const wasSample = C().sample;
  try {
    toast('Saving your network…', true);
    if (wasSample) for (const id of Object.keys(S.dbPeople)) if (S.dbPeople[id].sample) { delete S.dbPeople[id]; await del('people/' + id); }
    if (!wasSample && S.dbChunks.length) { // an update adds to what's there: nobody drops out, and a file without titles keeps the ones you had
      const prev = new Map(); S.dbChunks.forEach(c => (c.rows || []).forEach(r => prev.set(r[0], r)));
      const seen = new Set(); rows = rows.map(r => { seen.add(r[0]); const o = prev.get(r[0]); if (!o) return r; const m = r.slice(); for (const k of [4, 5, 6, 7]) if (!m[k] && o[k]) m[k] = o[k]; return m; });
      for (const [id, r] of prev) if (!seen.has(id)) rows.push(r);
    }
    const size = 300, ch = []; for (let i = 0; i < rows.length; i += size) ch.push(rows.slice(i, i + size));
    const old = S.dbChunks.map(c => c.id);
    S.cfg = { ...(S.cfg || {}), sample: false };
    S.dbChunks = ch.map((r, n) => ({ id: 'c' + n, n, rows: r })); rebuild(); render();
    for (let n = 0; n < ch.length; n++) { if (ch.length > 1) toast(`Saving ${num(Math.min((n + 1) * size, rows.length))} of ${num(rows.length)}…`, true); await put('net/c' + n, { n, rows: ch[n], at: Date.now() }); }
    for (const id of old) if (!S.dbChunks.some(c => c.id === id)) await del('net/' + id);
    await mergeManual(rows);
    await saveCfg({ sample: false, imported: today(), count: rows.length, setup: true });
  } finally { unbusy(); rebuild(); render(); }
}
/* LinkedIn messages: when you last talked, who wrote last, and the last few messages with each connection */
const MSG_KEEP = 3, MSG_LEN = 400;
const plainMsg = v => { const t = String(v || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div)>/gi, '\n').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/[ \t ]+/g, ' ').replace(/ *\n[\s]*/g, '\n').trim(); return t.length > MSG_LEN ? t.slice(0, MSG_LEN - 1).trimEnd() + '…' : t; };
const liKey = u => { const m = String(u || '').match(/linkedin\.com\/in\/([^/?#\s,;]+)/i); if (!m) return ''; let k = m[1]; try { k = decodeURIComponent(k); } catch (e) {} return k.toLowerCase(); };
function cleanMsg(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const n = Math.max(0, Math.min(1e6, Math.floor(+o.n || 0))); if (!n || !isISO(o.l)) return null;
  return { n, f: isISO(o.f) ? o.f : o.l, l: o.l, w: o.w === 'me' || o.w === 'them' ? o.w : '', b: o.b ? 1 : 0,
    r: arr(o.r).filter(x => x && typeof x === 'object' && isISO(x.d) && typeof x.t === 'string' && x.t).slice(-MSG_KEEP).map(x => ({ d: x.d, m: x.m ? 1 : 0, t: x.t.slice(0, MSG_LEN) })) };
}
// rows are your connections ([id, first, last, url, ...]); returns { people: { id: summary }, total, matched } or null if this isn't LinkedIn's messages file
function readMessages(text, rows) {
  const R = parseCSV(String(text).replace(/^﻿/, ''));
  const hi = R.findIndex(r => { const h = r.map(x => x.trim().toLowerCase()); return h.includes('from') && h.includes('date') && (h.includes('content') || h.includes('conversation id')); });
  if (hi < 0) return null;
  const H = R[hi].map(x => x.trim().toLowerCase()), g = (r, k) => { const i = H.indexOf(k); return i >= 0 ? String(r[i] || '').trim() : ''; };
  const msgs = [];
  for (const r of R.slice(hi + 1)) {
    if (r.length < 3 || /^(true|yes|1)$/i.test(g(r, 'is message draft'))) continue;
    const ds = g(r, 'date'), d = /^\d{4}-\d\d-\d\d/.test(ds) ? ds.slice(0, 10) : pdate(ds); if (!isISO(d)) continue;
    const ts = Date.parse(ds.replace(' UTC', 'Z').replace(' ', 'T')) || toD(d).getTime();
    msgs.push({ conv: g(r, 'conversation id') || ds, from: liKey(g(r, 'sender profile url')), to: g(r, 'recipient profile urls').split(/[\s,;]+/).map(liKey).filter(Boolean), fromName: g(r, 'from'), toName: g(r, 'to'), d, ts, t: plainMsg(g(r, 'content')) });
  }
  // you're the one person who shows up in nearly every conversation
  const inConv = new Map(); msgs.forEach(m => [m.from, ...m.to].forEach(k => { if (!k) return; let st = inConv.get(k); if (!st) inConv.set(k, st = new Set()); st.add(m.conv); }));
  let me = '', best = 0; for (const [k, st] of inConv) if (st.size > best) { best = st.size; me = k; }
  // match the other person to a connection by profile link, or by a name only one connection has
  const byKey = new Map(), byName = new Map();
  rows.forEach(r => { const k = liKey(r[3]); if (k) byKey.set(k, r[0]); const n = ((r[1] || '') + ' ' + (r[2] || '')).trim().toLowerCase(); if (n) byName.set(n, byName.has(n) ? null : r[0]); });
  const acc = new Map();
  for (const m of msgs) {
    const others = [...new Set([m.from, ...m.to].filter(k => k && k !== me))]; if (others.length > 1) continue; // group threads
    const mine = !!me && m.from === me;
    let id = others.length ? byKey.get(others[0]) : null;
    if (!id) { const nm = String(mine ? m.toName : m.fromName).trim().toLowerCase(); if (nm && !/[,;]/.test(nm)) id = byName.get(nm) || null; }
    if (!id) continue;
    let a = acc.get(id); if (!a) acc.set(id, a = { n: 0, f: m.d, l: m.d, ts: -1, w: '', me: 0, th: 0, r: [] });
    a.n++; if (m.d < a.f) a.f = m.d; if (mine) a.me = 1; else a.th = 1;
    if (m.ts >= a.ts) { a.ts = m.ts; a.l = m.d; a.w = mine ? 'me' : 'them'; }
    if (m.t) a.r.push({ ts: m.ts, d: m.d, m: mine ? 1 : 0, t: m.t });
  }
  const people = {};
  for (const [id, a] of acc) { a.r.sort((x, y) => x.ts - y.ts); const c = cleanMsg({ n: a.n, f: a.f, l: a.l, w: a.w, b: a.me && a.th, r: a.r.slice(-MSG_KEEP) }); if (c && OKID(id)) people[id] = c; }
  return { people, total: msgs.length, matched: Object.keys(people).length };
}
// a new file has your whole history, so it replaces what was saved before
async function writeMessages(people) {
  const ids = Object.keys(people).filter(OKID), size = 40, ch = [];
  for (let i = 0; i < ids.length; i += size) { const o = {}; ids.slice(i, i + size).forEach(id => { o[id] = people[id]; }); ch.push(o); }
  const old = S.dbMsg.map(c => c.id);
  S.dbMsg = ch.map((ppl, n) => ({ id: 'm' + n, n, ppl })); rebuild(); render();
  for (let n = 0; n < ch.length; n++) { if (ch.length > 4 && n % 4 === 0) toast(`Saving messages ${num(n + 1)} of ${num(ch.length)}…`, true); await put('msg/m' + n, { n, ppl: ch[n], at: Date.now() }); }
  for (const id of old) if (!S.dbMsg.some(c => c.id === id)) await del('msg/' + id);
}
async function importMessagesOnly(text) {
  const rows = S.dbChunks.flatMap(c => c.rows || []);
  if (!rows.length) { toast('Import your LinkedIn connections first, then your messages.'); return; }
  const m = readMessages(text, rows);
  if (!m || !m.matched) { toast("No messages with your connections in that file."); return; }
  try { toast('Saving your messages…', true); await writeMessages(m.people); await saveCfg({ msgImported: today() }); } finally { unbusy(); }
  toast(`Messages added for ${plural(m.matched, 'person', 'people')}.`); go('#today');
}

// people you added by hand before importing: if exactly one LinkedIn connection has the same name, they become one person
async function mergeManual(rows) {
  const by = new Map(); rows.forEach(r => { const k = ((r[1] || '') + ' ' + (r[2] || '')).trim().toLowerCase(); if (k) by.set(k, by.has(k) ? null : r); });
  for (const id of Object.keys(S.dbPeople)) {
    const p = S.dbPeople[id]; if (!p || p.src !== 'manual' || p.sample) continue;
    const r = by.get(((p.first || '') + ' ' + (p.last || '')).trim().toLowerCase()); if (!r || S.dbPeople[r[0]]) continue;
    const merged = { ...p, src: 'li', connected: r[7] || p.connected || '', url: p.url || r[3] || '', company: p.company || r[5] || '', position: p.position || r[6] || '', edited: !!(p.company || p.position) };
    S.dbPeople[r[0]] = merged; delete S.dbPeople[id];
    await put('people/' + r[0], merged); await del('people/' + id);
  }
  rebuild();
}

/* sample network: made-up people for trying LinkUp */
const FN = ['Alex', 'Maya', 'Daniel', 'Grace', 'Omar', 'Sofia', 'Ethan', 'Nina', 'Ravi', 'Chloe', 'Marco', 'Hannah', 'Kwame', 'Isabel', 'Tyler', 'Mei', 'Jamal', 'Elena', 'Noah', 'Fatima', 'Lucas', 'Zoe', 'Arjun', 'Olivia', 'Diego', 'Leah', 'Kenji', 'Amara', 'Ben', 'Rosa', 'Victor', 'Tara', 'Samir', 'Julia', 'Andre', 'Keisha', 'Felix', 'Hugo', 'Ines'];
const LN = ['Chen', 'Patel', 'Johnson', 'Garcia', 'Kim', 'Williams', 'Okoye', 'Rossi', 'Murphy', 'Singh', 'Brown', 'Lopez', 'Ahmed', 'Davis', 'Martin', 'Silva', 'Clarke', 'Ito', 'Mensah', 'Walker', 'Haddad', 'Novak', 'Shah', 'Adams', 'Moreau', 'Baker', 'Cohen', 'Park'];
const CO = [['Microsoft', 3], ['NVIDIA', 1], ['Snowflake', 1], ['Google', 3], ['Adobe', 1], ['Salesforce', 2], ['Stripe', 1], ['Amazon', 4], ['Meta', 2], ['Deloitte', 5], ['Accenture', 4], ['JPMorgan Chase', 4], ['Delta Air Lines', 4], ['The Home Depot', 4], ['Coca-Cola', 3], ['Georgia Tech', 3], ['Cisco', 2], ['IBM', 2], ['McKinsey and Company', 2], ['Bank of America', 4], ['Intuit', 1], ['UPS', 3], ['Truist', 3], ['State Farm', 3], ['Kroger', 2], ['EY', 3], ['Stealth startup', 2]];
const PO = ['Product Manager', 'Senior Product Manager', 'Director of Product', 'Technical Recruiter', 'University Recruiter', 'Software Engineer', 'Senior Software Engineer', 'Data Scientist', 'Strategy Consultant', 'Consultant', 'Engineering Manager', 'Product Marketing Manager', 'Business Analyst', 'Business Analyst', 'Program Manager', 'Solutions Architect', 'Financial Analyst', 'Associate', 'Account Executive', 'Marketing Manager', 'Operations Manager', 'Project Manager', 'HR Generalist', 'Data Analyst', 'Supply Chain Analyst', 'Customer Success Manager'];
function buildSample() {
  let a = 11; const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }, pick = x => x[Math.floor(R() * x.length)], t = today(), at = (d, hr) => toD(d).getTime() + hr * 36e5;
  const F = [
    ['priya', 'Priya', 'Raman', 'Senior Product Manager', 'Salesforce', 'Chatted', t, [[-3, 'Coffee chat about her AI agents team. She said AI PM interviews lean hard on product sense and how you judge model quality. She offered to introduce me to Marcus Bell at Microsoft.', [['Send Priya a thank-you note', -2, 1], ['Ask Priya for the Marcus intro', 0, 0]]], [-40, 'Met after a product meetup panel. She agreed to a coffee chat in December.', []]], '', ['g4'], 'Met at a product meetup', [['Practice judging model quality out loud', 0]]],
    ['marcus', 'Marcus', 'Bell', 'Group Product Manager', 'Microsoft', 'Chat booked', addDays(t, 2), [[-1, 'Priya introduced us. Booked a 20-minute call to hear how his team ships AI features.', [['Prep three questions for Marcus', 2, 0]]]], 'Priya Raman', ['g1'], '', []],
    ['dana', 'Dana', 'Okafor', 'University Recruiter', 'NVIDIA', 'Reached out', addDays(t, -1), [[-9, 'Sent Dana a note about summer product internships after the TechForward career fair.', [['Nudge Dana about the internship note', -1, 0]]]], '', ['g3', 'g5'], 'Met at TechForward', []],
    ['lena', 'Lena', 'Fischer', 'Director of Product', 'Snowflake', 'Shortlist', '', [], '', [], '', []],
    ['naomi', 'Naomi', 'Reyes', 'Product Manager', 'Google', 'Referral', addDays(t, 6), [[-5, 'Naomi referred me for the Associate PM role. She said the recruiter will reach out in January.', [['Thank Naomi and confirm the recruiter name', 6, 0]]], [-60, 'First chat, introduced by Sam Torres.', []]], 'Sam Torres', ['g1'], '', []],
    ['sam', 'Sam', 'Torres', 'Founder', 'Ledgerline', 'Chatted', addDays(t, 3), [[-21, 'Second chat about fintech AI. Sam offered to intro me to two founders.', [['Send Sam a thank-you note', 3, 0]]]], '', ['g2'], '', []],
    ['aisha', 'Aisha', 'Khan', 'Technical Recruiter', 'Microsoft', 'Shortlist', '', [], '', ['g3'], '', []],
    ['chris', 'Chris', 'Nguyen', 'Engineering Manager', 'Stripe', 'Reached out', addDays(t, 4), [[-3, 'Messaged Chris after a product meetup to ask about the payments AI team.', [['Check back about the payments AI team', 4, 0]]]], '', ['g4'], 'Georgia Tech MBA', []],
    ['jordan', 'Jordan', 'Lee', 'MBA Candidate', 'Georgia Tech', '', addDays(t, 9), [[-6, 'Jordan interned on a cloud PM team last summer and shared their interview prep doc.', []]], '', ['g4'], '', []],
    ['tess', 'Tess', 'Brooks', 'Product Marketing Manager', 'Adobe', '', '', [[-210, 'Worked together on a hackathon. Promised to keep in touch.', []]], '', [], '', []],
    ['omar', 'Omar', 'Aziz', 'Strategy Consultant', 'Deloitte', '', '', [[-270, 'Caught up about consulting versus product.', []]], '', [], '', []]
  ];
  const rows = [], people = {}, used = new Set();
  F.forEach(([k, first, last, position, company, stage, next, logs, from, groups, metAt, advice]) => {
    const id = 's-' + k + '-' + last.toLowerCase(), con = addDays(t, -(200 + Math.floor(R() * 1500))); used.add(first + last);
    rows.push([id, first, last, '', '', company, position, con]);
    people[id] = { first, last, company, position, url: '', src: 'li', connected: con, sample: true, stage, stageAt: logs[0] ? addDays(t, logs[0][0]) : t, next, from: from || '', metAt: metAt || '', groups, notes: '',
      advice: advice.map(([text, dd]) => ({ text, due: addDays(t, dd + 5), done: false })), updated: Date.now(),
      logs: logs.map(([d, summary, acts], i) => ({ date: addDays(t, d), at: at(addDays(t, d), 15 - i), summary, actions: acts.map(([text, dd, done]) => ({ text, due: addDays(t, dd), done: !!done })) })) };
  });
  const wco = []; CO.forEach(([n, w]) => { for (let i = 0; i < w; i++) wco.push(n); });
  for (let i = 0; rows.length < 186 && i < 5000; i++) {
    const fn = pick(FN), ln = pick(LN); if (used.has(fn + ln)) continue; used.add(fn + ln);
    const co = pick(wco); let po = pick(PO);
    if (co === 'Georgia Tech') po = pick(['MBA Candidate', 'Research Scientist', 'Career Coach', 'Program Manager']);
    if (co === 'Stealth startup') po = pick(['Founder', 'Co-Founder', 'Head of Product']);
    rows.push(['s-' + (fn + '-' + ln).toLowerCase(), fn, ln, '', '', co, po, addDays(t, -(15 + Math.floor(R() * 3800)))]);
  }
  // put a few of the generated people into groups so cards have faces
  const gp = { g1: ['Microsoft'], g3: [/recruit/i], g4: ['Georgia Tech'], g5: [], g2: ['Stealth startup'] };
  rows.slice(F.length).forEach(r => {
    const g = [];
    if (r[5] === 'Microsoft' && R() < .8) g.push('g1'); if (/recruit/i.test(r[6]) && R() < .6) g.push('g3'); if (r[5] === 'Georgia Tech') g.push('g4'); if (r[5] === 'Stealth startup') g.push('g2'); if (R() < .04) g.push('g5');
    if (g.length) people[r[0]] = { first: r[1], last: r[2], company: r[5], position: r[6], url: '', src: 'li', connected: r[7], sample: true, groups: g, logs: R() < .3 ? [{ date: addDays(t, -Math.floor(20 + R() * 300)), at: Date.now() - 1e9, summary: 'Caught up briefly.', actions: [] }] : [], updated: Date.now() };
  });
  const bio = { 's-priya-raman': { from: 'Grew up in Pune, moved to the Bay Area for grad school.', education: 'Carnegie Mellon, MS in Human-Computer Interaction.', career: 'Started as a UX researcher, moved into product at a fintech startup, now leads AI agent work at Salesforce.', interests: 'Trail running and Bollywood dance classes.' },
    's-marcus-bell': { from: 'From Atlanta. Still roots for the Hawks.', education: 'Morehouse College, then an MBA at Georgia Tech.', career: 'Consulting at Accenture, then Azure product teams. Now a Group PM on Copilot at Microsoft.', personal: 'Mentors first-gen students. Has two young kids.' },
    's-naomi-reyes': { from: 'Grew up in San Antonio.', career: 'Ops at Amazon fulfillment, then moved into product. Known for strong referrals.', interests: 'Into vintage cameras and weekend hikes.' } };
  Object.entries(bio).forEach(([id, b]) => { if (people[id]) people[id].about = b; });
  // a few LinkedIn message threads, so the sample shows who wrote last (Chris is waiting on a reply)
  const M = (n, b, w, f, ms) => ({ n, b, w, f: addDays(t, f), l: addDays(t, ms[ms.length - 1][0]), r: ms.slice(-3).map(([d, m, x]) => ({ d: addDays(t, d), m, t: x })) });
  const msgs = {
    's-chris-nguyen': M(2, 1, 'them', -3, [[-3, 1, "Hi Chris, great meeting you at the product meetup. I'd love to hear how the payments AI team decides what to build. Open to a 20-minute chat?"], [-1, 0, 'Hey, glad you reached out! January is easier for me. Can you send a couple of times for the week of the 12th?']]),
    's-dana-okafor': M(1, 0, 'me', -9, [[-9, 1, 'Hi Dana, it was great meeting you at the TechForward career fair. Is there a good time to ask about summer product internships at NVIDIA?']]),
    's-priya-raman': M(7, 1, 'me', -45, [[-6, 0, 'Loved our chat! Marcus is expecting your note. Tell him I sent you.'], [-5, 1, 'Thank you so much, Priya. Sending it today.'], [-2, 1, 'Marcus and I are set for Friday. Thanks again for the intro!']]),
    's-naomi-reyes': M(9, 1, 'me', -70, [[-6, 0, 'Submitted your referral for the Associate PM role. The recruiter should reach out in January.'], [-5, 1, 'That means a lot. Thank you, Naomi!']])
  };
  return { rows, people, msgs };
}
async function loadSample() {
  if (!ready()) return;
  if (S.ov) closeOv();
  if (S.all.length && !C().sample) { if (!await confirmBox('Replace your network with sample people?', 'Your imported connections will be removed.', 'Use sample people', true)) return; }
  // sample people live only in the page (rebuilt on each visit), so trying LinkUp adds almost nothing to storage
  toast('Loading sample people…', true);
  for (const id of Object.keys(S.dbPeople)) { delete S.dbPeople[id]; await del('people/' + id); }
  for (const c of S.dbChunks) await del('net/' + c.id); S.dbChunks = [];
  for (const c of S.dbMsg) await del('msg/' + c.id); S.dbMsg = [];
  await saveCfg({ ...SAMPLE_CFG, sample: true, imported: '', count: SAMPLE().rows.length, setup: true });
  unbusy(); toast('Sample people loaded. Names and details are made up.'); go('#today');
}
async function clearAll() {
  if (!ready()) return;
  if (!await confirmBox('Delete everything?', "Every person, note, chat and group in LinkUp will be erased. This can't be undone.", 'Delete my data', true)) return;
  toast('Deleting…', true);
  const ids = Object.keys(S.dbPeople), ch = S.dbChunks.map(c => c.id), mc = S.dbMsg.map(c => c.id);
  S.dbPeople = {}; S.dbChunks = []; S.dbMsg = []; S.cfg = null; rebuild(); render();
  for (const id of ids) await del('people/' + id); for (const id of ch) await del('net/' + id); for (const id of mc) await del('msg/' + id); await del('cfg/main');
  unbusy(); toast('All your data is deleted.'); go('#setup');
}
async function backupCsv() {
  if (!S.dl) { toast('Downloading needs the LinkUp page open in Claude.'); return; }
  const qv = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; }, c = C();
  const gname = id => (c.groups.find(g => g.id === id) || {}).name || '';
  const head = ['First name', 'Last name', 'Title', 'Company', 'LinkedIn', 'Connected on', 'Fits goal', 'Stage', 'Next follow-up', 'Last talked', 'Last messaged', 'LinkedIn messages', 'Groups', 'Who introduced you', 'Notes', 'Chat history'];
  const csv = [head.map(qv).join(',')].concat(S.all.map(x => [x.first, x.last, x.position, x.company, x.url, x.connected, x.fit ? 'Yes' : '', x.stage, x.next, x.lc, x.lm, x.msg ? x.msg.n : '', x.groups.map(gname).filter(Boolean).join('; '), x.from, x.notes, x.logs.map(l => l.date + ': ' + l.summary).join(' | ')].map(qv).join(','))).join('\r\n');
  try { await S.dl.save({ filename: 'linkup-backup-' + today() + '.csv', data: csv }); } catch (e) { if (e && e.code !== 'declined') toast("Couldn't save the file here."); }
}

/* ---------- Full backup and restore (moves everything to a newer copy) ---------- */
const VERSION = '1.4.1', RELEASED = 'December 2026';
async function backup() {
  if (!S.dl) { toast('Downloading needs the LinkUp page open in Claude.'); return; }
  if (C().sample) { toast("Sample people are made up, so they aren't backed up. Import your own network first."); return; }
  const cfg = { ...(S.cfg || {}) }; delete cfg.movedPrivate;
  const data = { app: 'LINKUP', format: 1, version: VERSION, exported: new Date().toISOString(), cfg, rows: S.dbChunks.flatMap(c => c.rows || []), people: S.dbPeople, msgs: savedMsgs() };
  try { await S.dl.save({ filename: 'linkup-backup-' + today() + '.json', data: JSON.stringify(data) }); toast('Backup saved. Keep it somewhere safe.'); } catch (e) { if (e && e.code !== 'declined') toast("Couldn't save the file here."); }
}
// a backup is a file anyone could have edited: keep only the shapes LinkUp writes, as plain text
const OKID = id => typeof id === 'string' && /^[\w.~:@+-]{1,160}$/.test(id) && !/^\.+$/.test(id) && !['__proto__', 'constructor', 'prototype'].includes(id);
const tx = (v, n = 4000) => typeof v === 'string' ? v.slice(0, n) : typeof v === 'number' ? String(v) : '';
const arr = v => Array.isArray(v) ? v : [];
function cleanPerson(p) {
  const o = JSON.parse(JSON.stringify(p));
  for (const k of ['first', 'last', 'company', 'position', 'email', 'src', 'connected', 'stage', 'stageAt', 'notes', 'metAt', 'why', 'next', 'from', 'snz', 'doneOn', 'replied']) if (k in o) o[k] = tx(o[k]);
  if ('url' in o) o.url = safeUrl(o.url);
  if (o.recent != null) { if (typeof o.recent !== 'object' || Array.isArray(o.recent)) delete o.recent; else { o.recent.summary = arr(o.recent.summary).map(tx); o.recent.points = arr(o.recent.points).map(tx); const q = o.recent.question; o.recent.question = q && typeof q === 'object' && typeof q.q === 'string' ? { q: q.q, why: tx(q.why) } : null; } }
  if (o.about != null) { const ab = {}; if (typeof o.about === 'object' && !Array.isArray(o.about)) for (const k in o.about) if (/^\w{1,30}$/.test(k)) ab[k] = tx(o.about[k]); o.about = ab; }
  o.groups = arr(o.groups).filter(g => typeof g === 'string').slice(0, 50);
  o.advice = arr(o.advice).filter(a => a && (typeof a === 'string' || typeof a === 'object')).slice(0, 50);
  o.logs = arr(o.logs).filter(l => l && typeof l === 'object' && !Array.isArray(l)).slice(0, 80).map(l => {
    l.at = isFinite(+l.at) && +l.at > 0 ? +l.at : Date.now() - Math.random() * 1e6;
    l.actions = arr(l.actions).filter(a => a && typeof a === 'object' && !Array.isArray(a)).map(a => { const o = { ...a, text: tx(a.text), due: tx(a.due, 10) }; if (isFinite(+o.doneAt) && +o.doneAt > 0) o.doneAt = +o.doneAt; else delete o.doneAt; return o; });
    l.mentions = arr(l.mentions).filter(m => m && (typeof m === 'string' || typeof m === 'object'));
    for (const k of ['date', 'summary', 'raw', 'kind']) l[k] = tx(l[k], k === 'raw' ? 20000 : 4000);
    return l;
  });
  return o;
}
function cleanBackup(d) {
  const rows = arr(d.rows).filter(r => Array.isArray(r) && OKID(r[0])).slice(0, 30000).map(r => [r[0], ...r.slice(1, 8).map(v => tx(v, 300))]);
  rows.forEach(r => { r[3] = safeUrl(r[3]); });
  const people = {}; let k = 0;
  for (const id in d.people) { const p = d.people[id]; if (OKID(id) && p && typeof p === 'object' && !Array.isArray(p) && k++ < 20000) people[id] = cleanPerson(p); }
  const c0 = d.cfg && typeof d.cfg === 'object' && !Array.isArray(d.cfg) ? d.cfg : {}, cfg = {};
  for (const x of ['goal', 'roles', 'rolesFor', 'companies', 'dream', 'school', 'imported', 'restored', 'msgImported']) if (c0[x] != null) cfg[x] = tx(c0[x], 2000);
  for (const x of ['weekly', 'rhythm', 'count']) if (typeof c0[x] === 'number' && isFinite(c0[x])) cfg[x] = c0[x];
  const st = arr(c0.stages).filter(x => typeof x === 'string'); if (st.length) cfg.stages = st.slice(0, 10).map(x => x.slice(0, 60));
  cfg.groups = arr(c0.groups).filter(g => g && typeof g === 'object' && typeof g.id === 'string' && typeof g.name === 'string').slice(0, 100).map(g => ({ ...JSON.parse(JSON.stringify(g)), name: g.name.slice(0, 120) }));
  const msgs = {}; let j = 0; const m0 = d.msgs && typeof d.msgs === 'object' && !Array.isArray(d.msgs) ? d.msgs : {};
  for (const id in m0) { if (!OKID(id) || j >= 30000) continue; const m = cleanMsg(m0[id]); if (m) { msgs[id] = m; j++; } }
  return { ...d, rows, people, cfg, msgs };
}
async function restoreFile(file) {
  if (!file || !ready()) return;
  if (file.size > 60e6) { toast("That file is too big to be a LinkUp backup."); return; }
  let d; try { d = JSON.parse(await file.text()); } catch (e) { d = null; }
  if (!d || d.app !== 'LINKUP' || !Array.isArray(d.rows) || !d.people || typeof d.people !== 'object' || Array.isArray(d.people)) { toast("That isn't a LinkUp backup file. It should end in .json."); return; }
  d = cleanBackup(d);
  if (!d.rows.length && !Object.keys(d.people).length) { toast("That backup has no people in it."); return; }
  const n = d.rows.length + Object.keys(d.people || {}).filter(id => !d.rows.some(r => r[0] === id)).length, when = typeof d.exported === 'string' && /^\d{4}-\d\d-\d\d/.test(d.exported) ? fmtD(d.exported.slice(0, 10)) : 'an earlier date';
  if (!await confirmBox(`Restore your backup from ${when}?`, `${plural(n, 'person', 'people')} with their notes, chats and groups. ${S.all.length && !C().sample ? 'This replaces what\'s in this LinkUp now.' : ''}`, 'Restore', !!(S.all.length && !C().sample))) return;
  if (S.viewOnly || S.local) { toast('Make your own copy first. This shared one can\'t save.'); return; }
  try {
    toast('Restoring…', true);
    for (const id of Object.keys(S.dbPeople)) await del('people/' + id);
    for (const c of S.dbChunks) await del('net/' + c.id);
    const size = 300, ch = []; for (let i = 0; i < d.rows.length; i += size) ch.push(d.rows.slice(i, i + size));
    S.dbChunks = ch.map((r, k) => ({ id: 'c' + k, n: k, rows: r })); S.dbPeople = {};
    for (let k = 0; k < ch.length; k++) await put('net/c' + k, { n: k, rows: ch[k], at: Date.now() });
    const ids = Object.keys(d.people || {}); let k = 0;
    for (const id of ids) { const p = d.people[id]; if (!p || typeof p !== 'object') continue; S.dbPeople[id] = p; await put('people/' + id, p); if (++k % 25 === 0) toast(`Restoring ${num(k)} of ${num(ids.length)}…`, true); }
    await writeMessages(d.msgs || {});
    const keep = S.cfg ? { kept: S.cfg.kept, keepHide: S.cfg.keepHide } : {};
    await saveCfg({ ...(d.cfg || {}), ...keep, sample: false, setup: true, restored: today() });
    unbusy(); toast(`Restored ${plural(n, 'person', 'people')}. Welcome back.`); go('#today');
  } catch (e) { unbusy(); toast("Couldn't finish restoring. Try again; your backup file is unchanged."); }
}
function openUpdate() {
  const st = (n, t) => `<div class="row" style="gap:14px;padding:14px 0;border-top:${n > 1 ? '1px solid var(--line)' : 'none'};align-items:flex-start"><span style="width:28px;height:28px;border-radius:50%;flex:none;display:grid;place-items:center;font-weight:600;background:var(--ink);color:var(--bg)">${n}</span><span style="padding-top:3px;flex:1">${t}</span></div>`;
  openOv(`<div class="sheet" role="dialog" aria-labelledby="uph" style="max-width:560px"><div class="sheeth"><h2 id="uph">Get the latest LinkUp</h2><button class="ib round" data-close aria-label="Close">${ic('x')}</button></div>
  <p class="mute">You're on LinkUp ${VERSION} (${RELEASED}). Most updates arrive with the Update button in Settings, no copying needed. A fresh copy is only for the rare bigger change. Moving takes about a minute and keeps everything.</p>
  <div style="margin-top:12px">${st(1, `<b style="font-weight:500">Back up this LinkUp.</b> It saves one file with all your people, notes, chats and groups.<br><button class="btn sm pri" style="margin-top:10px" data-act="backup">${ic('down')}Download backup</button>`)}
  ${st(2, `<b style="font-weight:500">Make a fresh copy.</b> Open <a href="${APP_URL}" target="_blank" rel="noopener">the LinkUp link</a>, click <b style="font-weight:500">⋯</b> next to "LinkUp" at the top left, then <b style="font-weight:500">Duplicate</b>.`)}
  ${st(3, `<b style="font-weight:500">Restore in the new copy.</b> On its first screen click <b style="font-weight:500">Restore a backup</b>, or go to Settings, then Restore from a backup, and pick the file.`)}</div>
  <p class="faint sm" style="margin-top:12px">Your old copy keeps working until you delete it.</p></div>`, 'update');
}

// When the zip has no Connections.csv: show what is inside and the way forward
function zipHelp(fname) {
  const names = (S.zipNames || []).filter(n => !/\/$/.test(n)), show = names.slice(0, 14);
  const basic = /basic/i.test(fname) || (names.some(n => /(^|\/)profile\.csv$/i.test(n)) && names.length < 40);
  openOv(`<div class="sheet" role="dialog" aria-labelledby="zh" style="max-width:600px"><div class="sheeth"><h2 id="zh">No connections in this zip</h2><button class="ib round" data-close aria-label="Close">${ic('x')}</button></div>
  <p class="mute">LinkUp looked inside <b style="color:var(--ink);font-weight:500">${esc(fname)}</b> for a file called Connections.csv and didn't find one.</p>
  <div style="margin-top:14px;padding:14px 16px;border-radius:14px;background:var(--well);max-height:220px;overflow:auto"><p class="cap" style="margin-bottom:8px">What's inside (${names.length} file${names.length === 1 ? '' : 's'})</p>${show.map(n => `<p class="sm" style="padding:2px 0">${esc(n)}</p>`).join('') || '<p class="mute sm">Nothing LinkUp could read.</p>'}${names.length > show.length ? `<p class="mute sm">and ${names.length - show.length} more</p>` : ''}</div>
  ${basic ? `<p style="margin-top:16px;font-weight:500">This is LinkedIn's quick file</p>
  <p class="mute" style="margin-top:6px">LinkedIn sends two emails. The first file arrives within minutes and has your profile, but not your connections. The second, larger archive usually arrives within a day and includes <b style="color:var(--ink);font-weight:500">Connections.csv</b>. Import that one when it comes.</p>
  <p class="mute sm" style="margin-top:10px">Already have it? It's usually named something like "Complete_LinkedInDataExport".</p>` : `<p style="margin-top:16px;font-weight:500">Try this</p>
  <p class="mute" style="margin-top:6px">LinkedIn sometimes splits a large archive into more than one zip. Check your email or downloads for a second file and import that one. Or unzip the archive, find <b style="color:var(--ink);font-weight:500">Connections.csv</b>, and import that file on its own.</p>`}
  <div class="row" style="justify-content:flex-end;gap:8px;margin-top:18px"><button class="btn" data-close>Close</button><button class="btn pri" data-act="import">Choose another file</button></div></div>`, 'ziphelp');
}
