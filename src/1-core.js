/* LinkUp: core helpers, data model, storage */
const W = window, D = document;
const $ = (s, r = D) => r.querySelector(s), $$ = (s, r = D) => [...r.querySelectorAll(s)];
const safeUrl = u => /^https?:\/\/[^\s"'<>]+$/i.test(String(u || '').trim()) ? String(u).trim() : '';
const fixUrl = u => { u = String(u || '').trim(); if (u && !/^[a-z]+:/i.test(u) && /^[\w-]+(\.[\w-]+)+(\/|$)/.test(u)) u = 'https://' + u; return safeUrl(u); };
const TAP = (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) ? 'Tap' : 'Click';
// split "id:a:b" from the end, so ids that contain ':' still work
const cut = (s, n) => { const p = String(s).split(':'); return [p.slice(0, p.length - n).join(':'), ...p.slice(p.length - n)]; };
// AI text: no em or en dashes in anything LinkUp writes for you
const noDash = t => String(t == null ? '' : t).replace(/\s*[\u2014]\s*/g, ', ').replace(/\s+\u2013\s+/g, ', ').replace(/,\s*,/g, ',').trim();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => iso(new Date());
const toD = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const addDays = (s, n) => { const d = toD(s); d.setDate(d.getDate() + n); return iso(d); };
const isISO = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
const daysBetween = (a, b) => Math.round((toD(b) - toD(a)) / 864e5);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const fmtD = s => { if (!isISO(s)) return ''; const d = toD(s); return MON[d.getMonth()] + ' ' + d.getDate(); };
const longDate = () => new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
const num = n => Number(n).toLocaleString('en-US');
const plural = (n, w, p) => n + ' ' + (n === 1 ? w : (p || w + 's'));
const list = s => (Array.isArray(s) ? s : String(s || '').split(/[,\n]/)).map(x => String(x).trim()).filter(Boolean);
const hash = s => { let x = 2166136261; for (const c of String(s)) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };
const newId = () => 'm-' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);

/* relative words for a due date */
function when(s) {
  if (!isISO(s)) return '';
  const n = daysBetween(today(), s);
  if (n < -1) return plural(-n, 'day') + ' overdue';
  if (n === -1) return '1 day overdue';
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n < 7) return DOW[toD(s).getDay()];
  return fmtD(s);
}
function ago(s) {
  if (!isISO(s)) return 'Never';
  const n = daysBetween(s, today());
  if (n <= 0) return 'Today';
  if (n === 1) return 'Yesterday';
  if (n < 7) return n + ' days ago';
  if (n < 14) return '1 week ago';
  if (n < 30) return Math.round(n / 7) + ' weeks ago';
  if (n < 60) return '1 month ago';
  if (n < 365) return Math.round(n / 30) + ' months ago';
  return n < 730 ? '1 year ago' : Math.round(n / 365) + ' years ago';
}

/* icons */
const TOUCH = !!(W.matchMedia && W.matchMedia('(hover: none) and (pointer: coarse)').matches);
const P = {
  x: '<path d="M6 6l12 12M18 6 6 18"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', check: '<path d="M5 12l5 5 9-10"/>', snooze: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M5 3 2 6M19 3l3 3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', down: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', right: '<path d="M9 5l7 7-7 7"/>', left: '<path d="M15 5l-7 7 7 7"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', out: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  image: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="11" r="2"/><path d="m21 16-5-5-8 8"/>', key: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>', groups: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="16.5" cy="9" r="2.6"/><path d="M15.2 14.2A4.6 4.6 0 0 1 21 18.6"/>', replay: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4"/>', clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/>',
  desk: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  gear: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>', moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  upload: '<path d="M12 19V8M7 12.5l5-5 5 5M5 4h14"/>',
  bookmark: '<path d="M6.5 3.5h11v17l-5.5-4-5.5 4z"/>', phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18h2"/>',
  zip: '<path d="M6 3h9l3 3v15H6z"/><path d="M15 3v3h3"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', pipe: '<rect x="4" y="4.5" width="4" height="10" rx="1.2"/><rect x="10" y="4.5" width="4" height="15" rx="1.2"/><rect x="16" y="4.5" width="4" height="7" rx="1.2"/>',
  folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>', chat: '<path d="M20 11.5a7.5 7.5 0 0 1-11 6.6L4.5 19.5l1.3-4A7.5 7.5 0 1 1 20 11.5z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', spark: '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>', play: '<path d="M7 5.5v13l11-6.5z"/>'
};
const MARK = `<svg class="mark" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="4.6" stroke-linecap="round"><path d="M50 70V38"/><path d="M50 70C47 62 44 55 40 48"/><path d="M50 70C53 62 56 55 60 48"/><path d="M50 72C43 63 34 58 23 55"/><path d="M50 72C57 63 66 58 77 55"/><path d="M50 70C48 78 41 82 30 82"/><path d="M50 70C52 78 59 82 70 82"/></g><g fill="currentColor"><path transform="translate(50 36) rotate(0)" d="M0 0C11.5 -7.56 6.33 -21.06 0 -27C-6.33 -21.06 -11.5 -7.56 0 0Z"/><path transform="translate(41.5 39) rotate(-30)" d="M0 0C9.5 -6.16 5.23 -17.16 0 -22C-5.23 -17.16 -9.5 -6.16 0 0Z"/><path transform="translate(58.5 39) rotate(30)" d="M0 0C9.5 -6.16 5.23 -17.16 0 -22C-5.23 -17.16 -9.5 -6.16 0 0Z"/><path transform="translate(32 48) rotate(-62)" d="M0 0C9.5 -6.16 5.23 -17.16 0 -22C-5.23 -17.16 -9.5 -6.16 0 0Z"/><path transform="translate(68 48) rotate(62)" d="M0 0C9.5 -6.16 5.23 -17.16 0 -22C-5.23 -17.16 -9.5 -6.16 0 0Z"/><path transform="translate(22 55) rotate(-96)" d="M0 0C8.5 -5.32 4.68 -14.82 0 -19C-4.68 -14.82 -8.5 -5.32 0 0Z"/><path transform="translate(78 55) rotate(96)" d="M0 0C8.5 -5.32 4.68 -14.82 0 -19C-4.68 -14.82 -8.5 -5.32 0 0Z"/><path transform="translate(42 66) rotate(-118)" d="M0 0C6.5 -3.92 3.58 -10.92 0 -14C-3.58 -10.92 -6.5 -3.92 0 0Z"/><path transform="translate(58 66) rotate(118)" d="M0 0C6.5 -3.92 3.58 -10.92 0 -14C-3.58 -10.92 -6.5 -3.92 0 0Z"/></g></svg>`;
// the growing tree: stems draw in, then the leaves open, one branch at a time
const TREE_STEMS = ["M50 70V38", "M50 70C47 62 44 55 40 48", "M50 70C53 62 56 55 60 48", "M50 72C43 63 34 58 23 55", "M50 72C57 63 66 58 77 55", "M50 70C48 78 41 82 30 82", "M50 70C52 78 59 82 70 82"];
const TREE_LEAVES = [["translate(50 36) rotate(0)", "M0 0C11.5 -7.56 6.33 -21.06 0 -27C-6.33 -21.06 -11.5 -7.56 0 0Z"], ["translate(41.5 39) rotate(-30)", "M0 0C9.5 -6.16 5.23 -17.16 0 -22C-5.23 -17.16 -9.5 -6.16 0 0Z"], ["translate(58.5 39) rotate(30)", "M0 0C9.5 -6.16 5.23 -17.16 0 -22C-5.23 -17.16 -9.5 -6.16 0 0Z"], ["translate(32 48) rotate(-62)", "M0 0C9.5 -6.16 5.23 -17.16 0 -22C-5.23 -17.16 -9.5 -6.16 0 0Z"], ["translate(68 48) rotate(62)", "M0 0C9.5 -6.16 5.23 -17.16 0 -22C-5.23 -17.16 -9.5 -6.16 0 0Z"], ["translate(22 55) rotate(-96)", "M0 0C8.5 -5.32 4.68 -14.82 0 -19C-4.68 -14.82 -8.5 -5.32 0 0Z"], ["translate(78 55) rotate(96)", "M0 0C8.5 -5.32 4.68 -14.82 0 -19C-4.68 -14.82 -8.5 -5.32 0 0Z"], ["translate(42 66) rotate(-118)", "M0 0C6.5 -3.92 3.58 -10.92 0 -14C-3.58 -10.92 -6.5 -3.92 0 0Z"], ["translate(58 66) rotate(118)", "M0 0C6.5 -3.92 3.58 -10.92 0 -14C-3.58 -10.92 -6.5 -3.92 0 0Z"]];
const TAGLINE = 'Grow your network, one branch at a time.';
const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

/* settings and presets */
const STAGES = ['Shortlist', 'Reached out', 'Chat booked', 'Chatted', 'Referral'];
const DEF = { goal: '', roles: '', companies: '', dream: '', school: '', stages: STAGES, weekly: 5, rhythm: 90, groups: [] };
const SAMPLE_CFG = { goal: 'AI product management', roles: 'Product manager, Product lead, Director of product, Recruiter', companies: 'Microsoft, NVIDIA, Google, Salesforce, Snowflake, Stripe, Adobe', dream: 'Microsoft, NVIDIA, Google', school: 'Georgia Tech', where: 'Seattle, Atlanta or remote', start: 'May 2027', weekly: 5, rhythm: 90,
  groups: [{ id: 'g1', name: 'Microsoft referrals', shape: 'c', rhythm: 30 }, { id: 'g2', name: 'Founders', shape: 'l', rhythm: 60 }, { id: 'g3', name: 'Recruiters', shape: 's', rhythm: 30 }, { id: 'g4', name: 'Scheller alumni', shape: 's2', rhythm: 90 }, { id: 'g5', name: 'TechForward speakers', shape: 'c2', rhythm: 180 }] };
const TYPES = [['Recruiter', /recruit|talent|sourc|people partner/i], ['Product', /product (manager|lead|owner|management|director)|director of product|vp of product|head of product|\b(a?pm|gpm)\b/i], ['Leader', /\b(director|vp|vice president|head of|chief|ceo|cto|cpo|founder|co-founder|partner|president)\b/i], ['Engineer', /engineer|developer|scientist|architect/i], ['Student', /student|candidate|\bmba\b|intern\b/i]];
const typeOf = p => { for (const [t, r] of TYPES) if (r.test(p || '')) return t; return ''; };

/* app state */
const S = { base: null, db: null, cfg: null, chunks: [], people: {}, dbChunks: [], dbPeople: {}, dbMsg: [], msgs: {}, all: [], byId: new Map(), got: {}, loaded: false, local: false,
  view: 'today', arg: '', pf: { f: 'all', q: '', show: 8, showRest: 6 }, sample: null, dict: null, dl: null, desk: null, listening: false, ov: null };
const C = () => { const c = { ...DEF, ...(S.cfg || {}) }; c.stages = list(c.stages); if (!c.stages.length) c.stages = STAGES; c.groups = Array.isArray(c.groups) ? c.groups : []; return c; };

/* scoring: who fits the goal */
const SKIP = new Set(['ai', 'ml', 'role', 'roles', 'job', 'jobs', 'a', 'an', 'the', 'in', 'at', 'of', 'and', 'or', 'for', 'to', 'my', 'next', 'senior', 'junior', 'entry', 'level', 'associate', 'position', 'positions', 'work', 'land', 'get', 'find']);
// Title matching works on whole words. Endings are trimmed so Consultant, Consulting and Consultancy match each other
// (but not Consumer), and common short forms like PM, APM and Sr are spelled out.
const ABBR = { pm: 'product manager', apm: 'associate product manager', gpm: 'group product manager', spm: 'senior product manager', tpm: 'technical program manager', pmm: 'product marketing manager', swe: 'software engineer', sde: 'software development engineer', sre: 'site reliability engineer', mgr: 'manager', sr: 'senior', jr: 'junior', vp: 'vice president', svp: 'senior vice president', evp: 'executive vice president', hr: 'human resources', bd: 'business development', ae: 'account executive', sdr: 'sales development representative', bdr: 'business development representative', ux: 'user experience', ui: 'user interface', ib: 'investment banking', pe: 'private equity', vc: 'venture capital' };
const FAM = ['analy', 'financ', 'scien', 'econom', 'technolog'];
const SUF = ['ancies', 'ancy', 'ments', 'ment', 'ings', 'ing', 'ants', 'ant', 'ists', 'ist', 'ers', 'er', 'ors', 'or', 'ies', 'es', 's', 'al', 'y', 'e'];
function stem1(w) {
  for (let pass = 0; pass < 3; pass++) { if (w.length <= 4) break; const x = SUF.find(f => w.endsWith(f) && w.length - f.length >= 4); if (!x) break; w = w.slice(0, -x.length); }
  const f = FAM.find(p => w.startsWith(p)); return f || w;
}
const words = t => String(t || '').toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').split(' ').filter(Boolean).flatMap(w => ABBR[w] ? ABBR[w].split(' ') : [w]);
// every word stem in a job title, for matching
const titleStems = t => new Set(words(t).map(stem1));
// the stems a goal or job title needs: qualifiers like AI, senior or associate are left out so they don't narrow the match
const stems = t => [...new Set(words(t).filter(w => !SKIP.has(w)).map(stem1))];
// your goal sentence always counts; job titles you add widen it
const roleSets = c => [...(c.goal ? [c.goal] : []), ...list(c.roles)].map(stems).filter(a => a.length);
const roleMatch = (ts, ro) => ro.some(st => st.every(k => ts.has(k)));
function score(o, L) {
  let s = 0; const w = []; const co = (o.company || '').toLowerCase(), po = (o.position || '').toLowerCase();
  if (co && L.dream.some(k => co.includes(k))) { s += 60; w.push('Dream company'); }
  else if (co && L.co.some(k => co.includes(k))) { s += 50; w.push('Target company'); }
  if (po && roleMatch(o.ts || titleStems(po), L.ro)) { s += 25; w.push('Target role'); }
  if (o.type === 'Recruiter' && L.co.some(k => co.includes(k))) { s += 12; if (!w.includes('Target role')) w.push('Recruiter'); }
  if (o.type === 'Leader') s += 6;
  if (L.sc && co.includes(L.sc)) { s += 20; w.push('Alumni'); }
  if (o.stage) s += 8;
  o.score = s; o.why = w; o.fit = s >= 25;
}
function warmth(o) {
  const n = o.logs.length; if (!n) return 0;
  const d = daysBetween(o.lc, today());
  if (d <= 30 && n >= 3) return 5; if (d <= 45 && n >= 2) return 4; if (d <= 90) return 3; if (d <= 180) return 2; return 1;
}
let SAMPLE_CACHE = null; const SAMPLE = () => SAMPLE_CACHE || (SAMPLE_CACHE = buildSample());
// what's saved, plus sample people made in the page when sample mode is on
function mergeData() {
  if (S.cfg && S.cfg.sample && !S.dbChunks.length) { const sm = SAMPLE(); S.chunks = [{ id: 's0', n: 0, rows: sm.rows }]; S.people = { ...sm.people, ...S.dbPeople }; S.msgs = sm.msgs || {}; }
  else { S.chunks = S.dbChunks; S.people = { ...S.dbPeople }; S.msgs = savedMsgs(); }
}
// LinkedIn messages, saved in chunks of people
function savedMsgs() { const m = Object.create(null); for (const c of S.dbMsg) { const p = c.ppl; if (p && typeof p === 'object') for (const id in p) if (OKID(id) && p[id] && isISO(p[id].l)) m[id] = p[id]; } return m; }
// messages count for warmth too: a real back-and-forth is warmer than a one-way note
function msgWarm(m) { if (!m) return 0; const d = daysBetween(m.l, today()); if (m.b && d <= 60 && m.n >= 6) return 3; if (m.b && d <= 180) return 2; return 1; }
function rebuild() {
  mergeData();
  const c = C();
  const L = { co: list(c.companies).map(x => x.toLowerCase()), dream: list(c.dream).map(x => x.toLowerCase()), ro: roleSets(c), sc: (c.school || '').trim().toLowerCase() };
  const m = new Map();
  for (const ch of S.chunks) for (const r of (ch.rows || [])) { const [id, first, last, url, email, company, position, connected] = r; m.set(id, { id, first, last, url, email, company, position, connected, src: 'li' }); }
  for (const id in S.people) {
    const p = S.people[id], b = m.get(id);
    if (b) { const o = { ...b, ...p, id }; if (!p.edited) { o.company = b.company || p.company; o.position = b.position || p.position; o.first = b.first; o.last = b.last; } m.set(id, o); }
    else if (!p.sample || c.sample) m.set(id, { ...p, id });
  }
  S.all = [...m.values()].map(x => {
    const o = { ...x };
    o.name = ((o.first || '') + ' ' + (o.last || '')).trim() || 'Unnamed';
    o.type = typeOf(o.position);
    o.logs = (Array.isArray(o.logs) ? o.logs : []).slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || (b.at || 0) - (a.at || 0));
    o.lc = (o.logs[0] && o.logs[0].date) || '';
    o.groups = Array.isArray(o.groups) ? o.groups : [];
    o.advice = Array.isArray(o.advice) ? o.advice : [];
    o.msg = S.msgs[o.id] || null; if (o.msg && !Array.isArray(o.msg.r)) o.msg = { ...o.msg, r: [] };
    o.lm = o.msg ? o.msg.l : ''; o.lt = o.lc > o.lm ? o.lc : o.lm;
    o.ts = titleStems(o.position); score(o, L); o.warm = Math.max(warmth(o), msgWarm(o.msg));
    // they wrote last, recently, and nothing since: your turn (people who fit your goal only)
    o.reply = !!(o.msg && o.msg.w === 'them' && o.fit && daysBetween(o.msg.l, today()) <= 45 && !(o.lc && o.lc >= o.msg.l) && !(o.replied && o.replied >= o.msg.l));
    const open = []; o.logs.forEach((l, i) => (l.actions || []).forEach((a, j) => { if (!a.done) open.push({ ...a, li: i, ai: j }); }));
    o.open = open.sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : 1);
    return o;
  });
  S.byId = new Map(S.all.map(x => [x.id, x]));
  S.gcol = {}; S.gname = {}; c.groups.forEach((g, i) => { S.gcol[g.id] = GCOL[i % GCOL.length]; S.gname[g.id] = g.name; });
}

/* storage */
const Q = {};
function fail(e) { const c = e && e.code; toast(c === 'quota_exceeded' ? 'Storage is full. Remove some people and try again.' : "Couldn't save. Check your connection and try again."); }
// every path lives in the signed-in person's private space: data/users/<their id>/lists/...
function put(p, data) { if (!S.db || S.base == null) return Promise.resolve(); const r = (Q[p] || Promise.resolve()).then(() => S.db.doc(S.base + p).set(data)); Q[p] = r.catch(() => {}); return r.catch(fail); }
function del(p) { if (!S.db || S.base == null) return Promise.resolve(); const r = (Q[p] || Promise.resolve()).then(() => S.db.doc(S.base + p).delete()); Q[p] = r.catch(() => {}); return r.catch(fail); }
function seed(id) { const b = S.byId.get(id) || {}; const o = { first: b.first || '', last: b.last || '', company: b.company || '', position: b.position || '', url: b.url || '', src: b.src || 'manual' }; if (b.connected) o.connected = b.connected; return o; }
function savePerson(id, patch, quiet) {
  const cur = S.people[id] ? { ...S.people[id] } : seed(id);
  if ('stage' in patch && patch.stage !== cur.stage) patch.stageAt = today();
  const nx = { ...cur, ...patch, updated: Date.now() }; S.dbPeople[id] = nx; rebuild(); if (!quiet) render(); return put('people/' + id, nx);
}
function removePerson(id) {
  delete S.dbPeople[id];
  const hit = S.dbChunks.filter(c => (c.rows || []).some(r => r[0] === id));
  hit.forEach(c => { c.rows = c.rows.filter(r => r[0] !== id); });
  rebuild(); render();
  return Promise.all([del('people/' + id), ...hit.map(c => put('net/' + c.id, { n: c.n, rows: c.rows, at: Date.now() }))]);
}
function saveCfg(patch) { const nx = { ...C(), ...(S.cfg || {}), ...patch }; S.cfg = nx; rebuild(); render(); return put('cfg/main', nx); }
const ready = () => { if (S.db && !S.loaded) { toast('Still loading your saved data. Try again in a moment.'); return false; } return true; };
function saveLog(id, e, patch = {}) {
  const cur = S.people[id] || seed(id);
  const logs = [{ date: today(), at: Date.now(), ...e }, ...(cur.logs || [])].slice(0, 80);
  return savePerson(id, { logs, ...patch });
}

/* toast + confirm */
let tt;
function toast(m, stick) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); if (!stick) tt = setTimeout(() => t.classList.remove('on'), 3400); }
function unbusy() { $('#toast').classList.remove('on'); }
let cres = null;
function confirmBox(title, body, ok, danger) {
  openOv(`<div class="sheet" role="alertdialog" aria-labelledby="cfh" style="max-width:480px"><h2 id="cfh" style="font-size:22px;font-weight:500;letter-spacing:-.02em">${esc(title)}</h2>${body ? `<p class="mute" style="margin-top:8px">${esc(body)}</p>` : ''}
  <div class="row" style="justify-content:flex-end;margin-top:24px;gap:8px"><button class="btn" data-cf="0">Cancel</button><button class="btn ${danger ? 'danger' : 'pri'}" data-cf="1">${esc(ok)}</button></div></div>`, 'confirm');
  setTimeout(() => { const b = $('[data-cf="0"]'); if (b) b.focus(); }, 30);
  return new Promise(r => cres = r);
}

/* avatar + warmth */
const TINTS = ['--t1', '--t2', '--t3', '--t4', '--t5'];
const ini = x => (((x.first || '')[0] || '') + ((x.last || '')[0] || '') || (x.name || '?')[0] || '?').toUpperCase();
const avg = x => (x.groups || []).find(g => S.gcol && S.gcol[g]);
const av = (x, cls = '') => { const g = avg(x); return `<span class="av ${cls} ${x.warm >= 5 ? 'warm' : ''}" style="background:${g ? `color-mix(in srgb,${S.gcol[g]} 22%,var(--panel))` : 'var(--t4)'}" ${g ? `title="${esc(S.gname[g])}"` : ''} aria-hidden="true">${esc(ini(x))}</span>`; };
const WORDS = ['No warmth yet', 'Cold', 'Cool', 'Warm', 'Close', 'Very close'];
function bars(w) {
  if (!w) return `<span class="warm-bars" role="img" aria-label="${WORDS[0]}"><i style="width:20px;height:2px;background:var(--faint)"></i></span>`;
  return `<span class="warm-bars" role="img" aria-label="Warmth: ${WORDS[w]}">${[0, 1, 2, 3, 4].map(i => `<i style="height:${6 + i * 2.5}px;background:${i < w ? 'var(--ink)' : 'var(--track)'}"></i>`).join('')}</span>`;
}
const noCo = () => S.all.filter(x => x.src === 'li' && !x.company);
const roleLine = x => [x.position, x.company].filter(Boolean).join(', ');
const howKnow = x => x.from ? 'Intro from ' + x.from : x.metAt ? x.metAt : x.src === 'li' && x.connected ? 'LinkedIn, ' + conWhen(x.connected) : x.src === 'li' ? 'LinkedIn' : x.logs.length ? 'Coffee chat, ' + fmtD(x.logs[x.logs.length - 1].date) : 'Added by you';
// the goal as one sentence: "product roles at Microsoft and NVIDIA"
const andList = a => a.length < 3 ? a.join(' and ') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const goalText = (c = C()) => { const co = list(c.companies), g = (c.goal || '').trim(); const cs = co.length > 3 ? co.slice(0, 3).join(', ') + ' and ' + (co.length - 3) + ' more' : andList(co); return g ? g + ' roles' + (co.length ? ' at ' + cs : '') : co.length ? 'roles at ' + cs : ''; };
