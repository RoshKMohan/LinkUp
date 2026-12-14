/* LINKUP: page views */
function bonsai(px, anim = true) {
  if (anim && !S.animOK) return `<div class="bz" data-pend="1" style="width:${px}px;height:${px}px" role="img" aria-label="A bonsai with light flowing from the roots to the leaves"><div class="stage" style="transform:scale(${(px / 400).toFixed(4)})"><img src="bonsai.svg" alt=""></div></div>`;
  const k = (px / 400).toFixed(4), T = W.TREE || { segs: [], glows: [], sparks: [] };
  const segs = anim ? T.segs.map(s => `<span class="bpl" style="width:${s.z};height:${s.z};offset-path:path('${s.d}');animation-delay:${s.delay};--c0:${s.c0};--c1:${s.c1};--g:${s.g}"></span>`).join('') : '';
  const sp = anim ? T.sparks.map(p => `<span class="bsp" style="width:${p.z};height:${p.z};offset-path:path('${p.d}');animation-delay:${p.delay}"></span>`).join('') : '';
  const gl = anim ? T.glows.map(d => `<span class="blf" style="left:${d.x};top:${d.y};width:${d.s};height:${d.h || d.s};margin:${d.m};animation-delay:${d.delay}"></span>`).join('') : '';
  return `<div class="bz" style="width:${px}px;height:${px}px" role="img" aria-label="A bonsai with light flowing from the roots to the leaves"><div class="stage" style="transform:scale(${k})"><img src="bonsai.svg" alt="">${gl}${segs}${sp}${anim ? '<span class="bcoral" style="left:203px;top:50px"></span>' : ''}</div></div>`;
}
const wordmark = (cls = '') => `<span class="${cls}" aria-label="LINKUP">${'LINKUP'.split('').map((c, i) => `<span class="wl" style="animation-delay:${(4.55 + i * .09).toFixed(2)}s" aria-hidden="true">${c}</span>`).join('')}</span>`;

const localNote = () => S.viewOnly && S.loaded ? `<div class="localnote">${ic('lock')}This is a shared LINKUP, so nothing you add here is saved. To get your own: click <b>⋯</b> next to "LINKUP" at the top left, then <b>Duplicate</b>.</div>` : S.local && S.loaded ? `<div class="localnote">${ic('lock')}You're not signed in to Claude, so nothing will be saved. <a href="https://claude.ai/login" target="_blank" rel="noopener">Sign in</a>, then open this link again.</div>` : '';
function header() {
  const v = S.view, nav = [['today', 'Today'], ['pipeline', 'Pipeline'], ['people', 'People']];
  const sub = ['person', 'coffee'].includes(v), cur = v === 'groups' ? 'people' : sub ? (S.backTo === 'groups' ? 'people' : S.backTo || 'people') : v;
  return localNote() + `<header class="top"><div class="in">
  <a class="brand" href="#today">${MARK}<span>LINKUP</span></a>
  <nav class="seg" aria-label="Main">${nav.map(([k, l]) => `<a href="#${k}" class="${cur === k ? 'on' : ''}" ${cur === k ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
  <div class="grow"></div>
  <button class="askbtn" data-act="ask">${ic('search')}<span class="lbl">Ask your network</span><span class="kbd" style="margin-left:auto">Ctrl K</span></button>
  <claude-share></claude-share>
  <a class="me ${v === 'settings' ? 'on' : ''}" href="#settings" aria-label="Settings" title="Settings">${ic('gear')}</a>
  </div></header>`;
}
const dock = (extra = '') => `<div class="dock">${extra}<button class="logbtn" data-act="log"><span class="mic">${ic('mic')}</span>Log a chat <span class="kbd">Space</span></button></div>`;

/* ---------- Today ---------- */
function vToday() {
  const A = S.all, c = C(), t = today();
  if (!A.length) return emptyNet();
  const zz = x => x.snz && x.snz > t;
  const due = A.filter(x => x.next && x.next <= addDays(t, 2) && !zz(x)).sort((a, b) => a.next < b.next ? -1 : a.next > b.next ? 1 : b.score - a.score).slice(0, 5);
  const later = A.filter(x => x.next && ((x.next > addDays(t, 2) && x.next <= addDays(t, 9)) || zz(x))).sort((a, b) => a.next < b.next ? -1 : 1).slice(0, 6);
  const wk = (() => { const d = toD(t); const mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(mon); })();
  const chats = A.reduce((n, x) => n + x.logs.filter(l => l.date >= wk).length, 0), goalN = c.weekly || 5;
  const days = [0, 1, 2, 3, 4].map(i => { const d = addDays(wk, i); return { l: 'MTWTF'[i], on: A.some(x => x.logs.some(l => l.date === d)) }; });
  const circ = 251.3, dash = Math.min(1, chats / goalN) * circ;
  const stages = c.stages.map((s, i) => ({ s, n: A.filter(x => x.stage === s).length, i }));
  const inMotion = stages.reduce((n, s) => n + s.n, 0);
  const ramp = ['var(--rule)', 'var(--faint)', 'var(--mute)', 'var(--ink)', 'var(--ink)'];
  const recon = A.filter(x => x.fit && !x.logs.length).sort((a, b) => b.score - a.score).slice(0, 3);
  const reason = x => (x.open[0] && x.open[0].text) || (x.stage === 'Reached out' ? 'No reply yet' : 'Time to follow up');
  const action = x => x.stage === 'Chat booked' ? ['Prep', `#coffee/${x.id}/prep`] : x.stage === 'Reached out' || x.stage === 'Shortlist' || !x.logs.length ? ['Draft message', `#coffee/${x.id}/reach`] : ['Draft message', `#coffee/${x.id}/reach`];
  const start0 = !due.length && !inMotion;
  const comingUp = later.length ? `<h2 class="h3" style="margin:28px 0 0;padding-bottom:6px">Coming up</h2>${later.map(x => `<a class="later" href="#p/${esc(x.id)}">${av(x, 's')}<span class="t"><span style="font-weight:500">${esc(reason(x))}</span> <span class="mute">${esc(x.name)}</span></span><span class="mute">${zz(x) ? '<span class="zzz" title="Snoozed">zzz</span> ' : ''}${esc(when(x.next))}</span></a>`).join('')}` : '';
  const firsts = recon.length ? recon : A.filter(x => x.fit && !x.stage).sort((a, b) => b.score - a.score).slice(0, 3);
  const start = start0 || (!due.length && inMotion < 3 && firsts.length > 0);
  const missing = noCo().length, setupTasks = [
    !list(c.companies).length && ['target', 'Pick the companies you\'re going after', 'LINKUP puts people there first.', '<a class="btn sm" href="#goal">Pick companies</a>'],
    missing > 20 && ['edit', 'Fill in who matters', `${plural(missing, 'person is', 'people are')} missing a company. LinkedIn left it out.`, '<a class="btn sm" href="#fill">Fill in</a>'],
    !c.imported && !c.sample && ['down', 'Bring in your LinkedIn file', 'When LinkedIn\'s email arrives, drop the zip in.', '<button class="btn sm" data-act="import">Import</button>'],
    ['mic', 'Log a chat with someone you met recently', 'LINKUP pulls out next steps and remembers why you met.', '<button class="btn sm" data-act="log">Log a chat</button>']
  ].filter(Boolean);
  const goalLine = !c.goal ? `<a href="#goal" class="ul">Tell LINKUP what you're going after</a>` : `Going after <a href="#goal" class="ul">${esc(c.goal)}</a>${list(c.companies).length ? ` roles at <a href="#goal" class="ul">${esc(list(c.companies).slice(0, 2).join(', '))}${list(c.companies).length > 2 ? ' and ' + (list(c.companies).length - 2) + ' more' : ''}</a>` : ''}.`;
  return `<main>
  ${updBanner()}
  <div class="hero">
    <div style="flex:1 1 520px;min-width:0">
      <p class="eyebrow">${esc(longDate())}</p>
      <h1 class="h1">${due.length ? `${due.length === 1 ? '1 person needs' : due.length + ' people need'}<br>you today.` : start ? (!start0 ? `You're caught up.<br><span class="soft">Here's who's next.</span>` : firsts.length && A.length > 20 ? `${num(A.length)} people are in.<br><span class="soft">Start with ${firsts.length === 1 ? 'this one' : 'these ' + firsts.length}.</span>` : `You're set up.<br><span class="soft">Here's where to start.</span>`) : `You're caught up.<br><span class="soft">Nice work.</span>`}</h1>
      <p class="lede" style="margin-top:20px">${goalLine}</p>
      ${S.viewOnly ? '' : `<div class="row" style="gap:10px;margin-top:22px;flex-wrap:wrap"><button class="btn" data-act="add">${ic('plus')} Add a person</button><button class="btn" data-act="log">${ic('mic')} Log a chat</button></div>
      <p class="mute sm" style="margin-top:10px">Just met someone? Log a chat adds them and your notes in one go.</p>`}
    </div>
    <div class="card ring">
      <svg width="88" height="88" viewBox="0 0 96 96" role="img" aria-label="${chats} of ${goalN} coffee chats this week"><circle cx="48" cy="48" r="40" fill="none" stroke="var(--track)" stroke-width="7"/>${chats ? `<circle cx="48" cy="48" r="40" fill="none" stroke="var(--ink)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${dash.toFixed(1)} ${circ}" transform="rotate(-90 48 48)"/>` : ''}<text x="48" y="55" text-anchor="middle" font-size="22" font-weight="500" fill="var(--ink)" font-family="Geist,Inter,sans-serif">${chats}/${goalN}</text></svg>
      <div><p style="font-size:18px;font-weight:500">Coffee chats this week</p><p class="mute">${chats >= goalN ? 'Goal hit. Nice work this week.' : (goalN - chats) + ' more to hit your goal'}</p>
      <div class="row" style="gap:5px;margin-top:10px" aria-hidden="true">${days.map(d => `<span class="stack" style="align-items:center;gap:4px;font-size:13px;color:var(--mute)"><span style="width:22px;height:6px;border-radius:3px;background:${d.on ? 'var(--ink)' : 'var(--track)'}"></span>${d.l}</span>`).join('')}</div></div>
    </div>
  </div>
  ${!c.sample && c.kept !== 'done' && !c.keepHide && !S.inApp && S.deskState !== 'installed' ? `<div class="card row" style="margin:18px 0 20px;padding:14px 18px;gap:14px;flex-wrap:wrap"><span class="ib" aria-hidden="true">${ic(PHONE ? 'phone' : 'desk')}</span><span class="grow stack" style="min-width:200px"><span style="font-weight:500">Keep LINKUP one click away</span><span class="mute sm">${PHONE ? 'Add it to your home screen.' : 'Install it as a desktop app, or bookmark this page.'}</span></span><a class="btn sm" href="#keep">Show me how</a><button class="ib" data-act="keephide" aria-label="Dismiss">${ic('x')}</button></div>` : ''}
  <div class="cols">
    ${start ? `<section class="card colMain" style="padding:10px 28px 18px" aria-label="Start here">
      ${firsts.length ? `<div class="cardh"><h2>Start here</h2><span class="mute">${recon.length ? 'Fit your goal, never talked' : 'Fit your goal'}</span></div>
      ${firsts.map((x, i) => `<div class="trow rv" style="animation-delay:${(.12 + i * .08).toFixed(2)}s"><a href="#p/${esc(x.id)}" aria-label="Open ${esc(x.name)}">${av(x)}</a>
        <div class="t"><a class="r" href="#p/${esc(x.id)}">${esc(x.name)}</a><p class="mute" style="margin-top:3px">${esc(roleLine(x))}${x.why.length ? ' · ' + esc(x.why.join(', ')) : ''}</p></div><span></span>
        <div class="row" style="gap:6px"><a class="btn ${i === 0 ? 'pri' : ''}" href="#coffee/${esc(x.id)}/reach">Reach out</a><button class="ib" data-shortlist="${esc(x.id)}" aria-label="Add ${esc(x.name)} to your shortlist" title="Add to shortlist">${ic('plus')}</button></div></div>`).join('')}` : ''}
      ${comingUp}
      <div class="cardh" style="${firsts.length || comingUp ? 'margin-top:22px' : ''}"><h2>${firsts.length ? 'Then' : 'Get set up'}</h2><span class="mute">A few minutes each</span></div>
      ${setupTasks.map(([icn, t1, t2, btn]) => `<div class="row srow" style="gap:14px;padding:14px 0;border-top:1px solid var(--line)"><span class="ib" aria-hidden="true">${ic(icn)}</span><span class="grow stack"><span style="font-weight:500">${t1}</span><span class="mute sm">${t2}</span></span><span class="act">${btn}</span></div>`).join('')}
    </section>` : `<section class="card colMain" style="padding:10px 28px 18px" aria-label="Today">
      <div class="cardh"><h2>Today</h2><span class="mute">${due.length ? "Clear these and you're done" : 'Nothing due'}</span></div>
      ${due.length ? due.map((x, i) => { const [al, ah] = action(x), w = when(x.next), late = x.next < t; return `<div class="trow ${S.snzOpen ? '' : 'rv'} ${S.snzOpen === x.id ? 'snzon' : ''}" style="animation-delay:${(.12 + i * .08).toFixed(2)}s">
        <a href="#p/${esc(x.id)}" aria-label="Open ${esc(x.name)}">${av(x)}</a>
        <div class="t"><a class="r" href="#p/${esc(x.id)}">${esc(reason(x))}</a><p class="mute" style="margin-top:3px">${esc(x.name)}${roleLine(x) ? ' · ' + esc(roleLine(x)) : ''}</p></div>
        <span style="font-weight:500;white-space:nowrap;color:${late || w === 'Today' ? 'var(--ink)' : 'var(--mute)'}">${esc(w)}</span>
        <div class="row" style="gap:6px"><a class="btn ${i === 0 ? 'pri' : ''}" href="${ah}">${al}</a>
        <button class="ib" data-done="${esc(x.id)}" aria-label="Mark done">${ic('check')}</button><span class="snzwrap"><button class="ib" data-snooze="${esc(x.id)}" aria-label="Snooze" title="Snooze" aria-expanded="${S.snzOpen === x.id}">${ic('snooze')}</button>${S.snzOpen === x.id ? snzMenu(x) : ''}</span></div></div>`; }).join('')
      : `<div class="trow"><p class="mute">No follow-ups due. Log a chat or reach out to someone worth reconnecting with.</p></div>`}
      ${comingUp}
      <p class="mute row" style="gap:8px;padding:16px 0 4px;border-top:1px solid var(--line)">${ic('check')}That's everything for now.</p>
    </section>`}
    <aside class="colSide">
      ${!start && !c.imported && !c.sample && !S.viewOnly ? `<div class="card pad"><h2 class="h3">Bring in your LinkedIn file</h2><p class="mute" style="margin:4px 0 12px">When LinkedIn's email arrives, drop the zip in. People you've added stay, and anyone already here is matched up.</p><button class="btn sm" data-act="import">${ic('down')} Import</button></div>` : ''}
      ${inMotion ? `<a class="card pad" href="#pipeline" style="text-decoration:none;display:block">
        <h2 class="h3">${plural(inMotion, 'person', 'people')} in motion</h2>
        <div class="row" style="gap:3px;margin:14px 0 6px;height:8px" aria-hidden="true">${stages.map(s => `<span style="flex:${s.n || .3};height:8px;border-radius:4px;background:${ramp[Math.min(s.i, 4)]}"></span>`).join('')}</div>
        ${stages.map((s, i) => `<div class="row" style="gap:10px;padding:8px 0;border-top:${i ? '1px solid var(--line)' : 'none'}"><span style="width:8px;height:8px;border-radius:50%;background:${ramp[Math.min(s.i, 4)]}"></span><span class="grow">${esc(s.s)}</span><span style="${i === stages.length - 1 ? 'font-weight:600' : ''}">${s.n}</span></div>`).join('')}
      </a>` : ''}
      ${recon.length && !start ? `<div class="card" style="padding:24px 24px 12px"><h2 class="h3">Worth reaching out to</h2><p class="mute" style="margin:2px 0 8px">Fit your goal, never talked.</p>
      ${recon.map(x => `<a class="sidelink" href="#p/${esc(x.id)}">${av(x, 's')}<span class="stack grow" style="min-width:0"><span style="font-weight:500">${esc(x.name)}</span><span class="mute ellip">${esc(roleLine(x))}</span></span>${ic('right', 'faint')}</a>`).join('')}</div>` : ''}
    </aside>
  </div>
  ${C().sample ? '<p class="mute" style="margin-top:44px">Sample people. Names and details are made up. <a href="#settings">Import your own</a></p>' : ''}
  </main>${dock()}`;
}
function snzMenu(x) {
  const t = today(), nw = addDays(t, 7), id = esc(x.id);
  return `<div class="snzmenu" role="menu"><button role="menuitem" data-snz="${id}|${addDays(t, 1)}"><span class="zzz">zzz</span>Tomorrow</button><button role="menuitem" data-snz="${id}|${nw}"><span class="zzz" style="visibility:hidden">zzz</span>Next week <span class="mute">${esc(fmtD(nw))}</span></button><label class="snzpick"><span>Pick a date</span><input type="date" min="${addDays(t, 1)}" data-snzpick="${id}"></label></div>`;
}
// groups: your 3 most-used up front, the rest alphabetical behind "More groups"
function groupPicker(sel, attr, key, extra = '') {
  const gs = C().groups; if (!gs.length) return extra;
  const use = {}; S.all.forEach(x => x.groups.forEach(g => { use[g] = (use[g] || 0) + 1; }));
  const top = gs.slice().sort((a, b) => (use[b.id] || 0) - (use[a.id] || 0) || a.name.localeCompare(b.name)).slice(0, 3);
  const shown = [...top, ...gs.filter(g => sel.includes(g.id) && !top.includes(g))];
  const rest = gs.filter(g => !shown.includes(g)).sort((a, b) => a.name.localeCompare(b.name));
  const pill = g => `<button class="pill" style="${sel.includes(g.id) ? 'background:var(--ink);color:var(--bg)' : ''}" ${attr(g)} aria-pressed="${sel.includes(g.id)}">${esc(g.name)}</button>`;
  const open = S.gmore === key;
  return `<div class="row" style="flex-wrap:wrap;gap:6px">${shown.map(pill).join('')}${rest.length ? `<button class="pill" data-gmore="${esc(key)}" aria-expanded="${open}">${open ? 'Fewer' : 'More groups (' + rest.length + ')'}</button>` : ''}${extra}</div>
  ${open && rest.length ? `<div class="gmore">${rest.map(g => `<button ${attr(g)} aria-pressed="false"><span>${esc(g.name)}</span><span class="mute sm">${use[g.id] || 0}</span></button>`).join('')}</div>` : ''}`;
}
const FDESC = { all: 'Everyone in your network.', fit: 'People at your target companies, in your target role, or recruiters there.', talked: "People you've logged a chat with.", intros: 'People someone introduced you to.', quiet: "People you talked to, but not in the last 4 months." };
function emptyNet() {
  return `<main><p class="eyebrow">Welcome to LINKUP</p><h1 class="h1">Let's bring in<br><span class="soft">your network.</span></h1>
  <p class="lede">Import your LinkedIn connections, or try LINKUP with made-up sample people first.</p>
  <div class="row" style="margin-top:32px;flex-wrap:wrap">${S.viewOnly ? '<button class="btn pri lg" data-act="howcopy">Get my own LINKUP</button>' : '<a class="btn pri lg" href="#setup">Set up LINKUP</a>'}<button class="btn lg" data-act="sample">Try with sample people</button></div></main>${dock()}`;
}

/* ---------- People ---------- */
function filtered() {
  let r = S.all; const f = S.pf.f, q = S.pf.q.trim().toLowerCase(), t = today();
  if (f === 'fit') r = r.filter(x => x.fit); else if (f === 'talked') r = r.filter(x => x.logs.length); else if (f === 'intros') r = r.filter(x => x.from);
  else if (f === 'quiet') r = r.filter(x => x.logs.length && daysBetween(x.lc, t) > 120);
  else if (f.startsWith('g:')) r = r.filter(x => x.groups.includes(f.slice(2)));
  if (q) r = r.filter(x => (x.name + ' ' + (x.company || '') + ' ' + (x.position || '') + ' ' + (x.notes || '') + ' ' + x.logs.map(l => l.summary).join(' ')).toLowerCase().includes(q));
  return r.sort((a, b) => (b.warm - a.warm) || (b.score - a.score) || String(b.connected || '').localeCompare(String(a.connected || '')) || a.name.localeCompare(b.name));
}
function prow(x, i) {
  return `<a href="#p/${esc(x.id)}" class="pgrid pr rv" style="animation-delay:${Math.min(i * .03, .4).toFixed(2)}s">
  <span class="row" style="min-width:0">${av(x)}<span class="stack" style="min-width:0"><span style="font-weight:500;font-size:16px;letter-spacing:-.01em" class="ellip">${esc(x.name)}</span><span class="mute ellip">${esc(roleLine(x))}</span></span></span>
  <span class="row hide-s" style="gap:8px;min-width:0"><span class="ellip" style="color:${x.from ? 'var(--ink)' : 'var(--mute)'}">${esc(howKnow(x))}</span><span class="act pill" style="margin-left:auto">Open</span></span>
  <span class="hide-s" style="color:${x.lc ? 'var(--ink)' : 'var(--faint)'};white-space:nowrap">${esc(ago(x.lc))}</span>${bars(x.warm)}</a>`;
}
function peopleTabs(on) { return `<div class="seg" role="tablist" aria-label="People view"><a href="#people" role="tab" aria-selected="${on === 'people'}" class="${on === 'people' ? 'on' : ''}">Everyone</a><a href="#groups" role="tab" aria-selected="${on === 'groups'}" class="${on === 'groups' ? 'on' : ''}">Groups</a></div>`; }
function vPeople() {
  const A = S.all, c = C(), t = today();
  if (!A.length) return emptyNet();
  const fitN = A.filter(x => x.fit).length, r = filtered();
  const searching = S.pf.q.trim() || S.pf.f !== 'all';
  const fits = r.filter(x => x.fit), rest = r.filter(x => !x.fit);
  const chips = [['all', 'All', A.length], ['fit', 'Fits your goal', fitN], ['talked', 'Talked to', A.filter(x => x.logs.length).length], ['intros', 'Intros', A.filter(x => x.from).length], ['quiet', 'Gone quiet', A.filter(x => x.logs.length && daysBetween(x.lc, t) > 120).length]];
  const gchips = c.groups.map(g => ['g:' + g.id, g.name, A.filter(x => x.groups.includes(g.id)).length]).sort((a, b) => b[2] - a[2] || a[1].localeCompare(b[1]));
  const gShown = gchips.slice(0, 3).concat(gchips.slice(3).filter(g => g[0] === S.pf.f));
  const cos = {}; A.forEach(x => { if (x.company) cos[x.company] = (cos[x.company] || 0) + 1; });
  const tc = list(c.companies).map(s => s.toLowerCase());
  const isT = n => tc.some(s => n.toLowerCase().includes(s));
  const top = Object.entries(cos).sort((a, b) => (isT(b[0]) - isT(a[0])) || b[1] - a[1]).slice(0, 6), mx = Math.max(1, ...top.map(t => t[1]));
  const quiet = A.filter(x => x.logs.length && daysBetween(x.lc, t) > 120).sort((a, b) => a.lc < b.lc ? 1 : -1).slice(0, 3);
  const block = (arr, n, key, label, color) => arr.length ? `<h2 class="gh cap" style="color:${color}">${label}</h2>${arr.slice(0, n).map(prow).join('')}${arr.length > n ? `<button class="mute" style="display:block;margin:4px 16px 6px;padding:10px 0" data-more="${key}">Show all ${num(arr.length)} →</button>` : ''}` : '';
  return `<main>
  ${peopleTabs('people')}
  <div class="hero" style="margin-top:24px"><div><p class="eyebrow">Your network</p><h1 class="h1">${num(A.length)} people.<br><span class="soft">${num(fitN)} fit your goal.</span></h1></div>
  <div class="row" style="gap:8px"><button class="btn" data-act="import">${ic('down')}${c.imported ? 'Import update' : 'Import LinkedIn file'}</button><button class="btn ink" data-act="add">${ic('plus')}Add a person</button></div></div>
  ${noCo().length > 20 ? `<div class="card row" style="margin-top:32px;padding:16px 20px;gap:14px;flex-wrap:wrap"><span class="ib" aria-hidden="true">${ic('edit')}</span><span class="grow stack" style="min-width:220px"><span style="font-weight:500">${plural(noCo().length, 'person has', 'people have')} no company yet</span><span class="mute sm">LinkedIn's file left jobs out. Add them for the people who matter and LINKUP can match them to your goal.</span></span><a class="btn sm ink" href="#fill">Fill in who matters</a></div>` : ''}
  <label class="search" style="margin-top:${noCo().length > 20 ? 16 : 40}px">${ic('search', 'faint')}<span class="sr">Find a person</span><input id="pq" value="${esc(S.pf.q)}" placeholder="Find a name, a company, or what you talked about" autocomplete="off"><span class="kbd">/</span></label>
  <div class="row" style="flex-wrap:wrap;gap:8px;margin-top:16px;align-items:center" role="group" aria-label="Show"><span class="mute" style="margin-right:4px">Show</span>${chips.map(([k, l, n]) => `<button class="chip ${S.pf.f === k ? 'on' : ''}" aria-pressed="${S.pf.f === k}" data-f="${esc(k)}" title="${esc(FDESC[k])}">${esc(l)}<span class="n">${num(n)}</span></button>`).join('')}</div>
  ${gchips.length ? `<div class="row" style="flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center" role="group" aria-label="Your groups"><span class="mute" style="margin-right:4px">Groups</span>${gShown.map(([k, l, n]) => `<button class="chip ${S.pf.f === k ? 'on' : ''}" aria-pressed="${S.pf.f === k}" data-f="${esc(k)}" title="People in your ${esc(l)} group">${esc(l)}<span class="n">${num(n)}</span></button>`).join('')}${gchips.length > gShown.length ? `<a class="chip" href="#groups" style="text-decoration:none">All groups</a>` : ''}</div>` : ''}
  <p class="mute sm row" style="margin-top:8px;gap:10px;flex-wrap:wrap">${esc(FDESC[S.pf.f] || (S.pf.f.startsWith('g:') ? 'Everyone in this group.' : FDESC.all))}${S.pf.f.startsWith('g:') && !S.viewOnly ? `<button class="btn sm" data-act="grename">Rename group</button><button class="btn sm" data-act="gdelete">Delete group</button>` : ''}</p>
  <div class="cols" style="margin-top:28px">
    <section class="card colMain ptable" aria-label="People">
      <div class="pgrid phead"><span>Person</span><span class="hide-s">How you know them</span><span class="hide-s">Last talked</span><span>Warmth</span></div>
      ${r.length ? (searching && S.pf.f !== 'all' ? block(r, S.pf.show, 'show', S.pf.f === 'fit' ? 'Fits your goal' : 'Results', 'var(--acc)') : block(fits, S.pf.show, 'show', 'Fits your goal', 'var(--acc)') + block(rest, S.pf.showRest, 'showRest', fits.length ? 'Everyone else' : 'Everyone', 'var(--faint)'))
      : `<p class="mute" style="padding:24px 16px">No one matches. Try a company, a title, or something you talked about.</p>`}
    </section>
    <aside class="colSide">
      <div class="card pad"><h2 class="h3">Where they work</h2><p class="mute" style="margin:2px 0 14px">${!top.length ? 'No companies yet.' : tc.length ? 'Your targets are marked. ' + TAP + ' + to add one.' : TAP + ' + to make a company a target.'}</p>
      ${top.length ? top.map(([n, k]) => { const g = isT(n); return `<div class="row" style="gap:6px;align-items:flex-start"><button style="display:block;flex:1;min-width:0;text-align:left;padding:8px 0" data-co="${esc(n)}"><span class="row" style="gap:8px"><span style="width:6px;height:6px;border-radius:50%;background:${g ? 'var(--ink)' : 'transparent'}"></span><span class="grow ellip" style="font-weight:${g ? 500 : 400}">${esc(n)}</span><span class="mute">${k}</span></span><span class="cobar"><i style="width:${Math.round(k / mx * 100)}%;background:${g ? 'var(--ink)' : 'var(--rule)'}"></i></span></button>${g ? '<span style="width:30px"></span>' : `<button class="ib" style="width:30px;height:30px;margin-top:4px" data-mktarget="${esc(n)}" aria-label="Make ${esc(n)} a target company" title="Make it a target">${ic('plus')}</button>`}</div>`; }).join('') : `<a class="btn sm" href="#fill">Fill in who matters</a>`}</div>
      ${quiet.length ? `<div class="card" style="padding:24px 24px 12px"><h2 class="h3">Gone quiet</h2><p class="mute" style="margin:2px 0 8px">Close once, quiet since.</p>${quiet.map(x => `<a class="sidelink" href="#coffee/${esc(x.id)}/reach">${av(x, 's')}<span class="stack grow"><span style="font-weight:500">${esc(x.name)}</span><span class="mute">${esc(ago(x.lc))}</span></span><span class="pill">Say hi</span></a>`).join('')}</div>` : ''}
    </aside>
  </div></main>${dock()}`;
}

/* ---------- Groups ---------- */
const GIDEAS = {
  tgt: ['At my target companies', x => x.why.includes('Target company'), n => plural(n, 'person works', 'people work') + ' at the companies you picked'],
  rec: ['Recruiters', x => x.type === 'Recruiter', n => plural(n, 'recruiter') + ' in your network'],
  role: ['In my field', x => x.why.includes('Target role'), n => plural(n, 'person works', 'people work') + ' in the role you want'],
  alum: ['Alumni', x => x.why.includes('Alumni'), n => plural(n, 'person', 'people') + ' from your school'],
  conn: ['Connectors', x => S.all.some(y => y.from === x.name), n => plural(n, 'person', 'people') + ' introduced you to someone']
};
const SHAPES = { c: '50%', s: '2px', l: '50% 50% 50% 0', s2: '2px', c2: '50%' };
function groupStats(g) {
  const ppl = S.all.filter(x => x.groups.includes(g.id)), t = today(), rh = C().rhythm || 90;
  const due = ppl.filter(x => x.logs.length && daysBetween(x.lc, t) > rh);
  const waiting = ppl.find(x => x.next && x.next < t);
  const warm = ppl.filter(x => x.warm >= 3).length, warmest = ppl.slice().sort((a, b) => b.warm - a.warm)[0];
  let pulse = 'All caught up', alert = false;
  if (waiting) { pulse = waiting.first + ' is waiting on you'; alert = true; }
  else if (due.length) { pulse = due.length === 1 ? due[0].first + ' ' + (due[0].last || '') + ' went quiet' : due.length + ' need a check-in'; alert = true; }
  else if (warmest && warmest.warm) pulse = 'Warmest: ' + warmest.name;
  else if (ppl.length && !ppl.some(x => x.logs.length)) pulse = 'No chats yet';
  return { ppl, warm, pulse, alert };
}
const rhythmWord = d => d <= 31 ? 'Every month' : d <= 62 ? 'Every 2 months' : d <= 95 ? 'Every 3 months' : d <= 190 ? 'Every 6 months' : 'Every year';
function vGroups() {
  const c = C(), gs = c.groups.map(g => ({ g, ...groupStats(g) })).sort((a, b) => (b.alert - a.alert) || (b.ppl.length - a.ppl.length));
  const has = n => c.groups.some(g => g.name.toLowerCase() === n.toLowerCase());
  const ideas = Object.entries(GIDEAS).map(([k, [name, test, say]]) => { const n = S.all.filter(test).length; return [k, name, n, say(n)]; }).filter(([k, name, n]) => n >= 2 && !has(name)).slice(0, 3);
  return `<main>${peopleTabs('groups')}
  <div class="hero" style="margin-top:28px"><div><h1 class="h1">Your people,<br><span class="soft">sorted your way.</span></h1><p class="lede">Label people any way you like. Groups with someone waiting on you come first.</p></div>
  <button class="btn ink" data-act="newgroup">${ic('plus')}New group</button></div>
  <div class="ggrid" style="margin-top:36px">
  ${gs.map(({ g, ppl, warm, pulse, alert }, i) => `<div class="gwrap rv" style="animation-delay:${(.1 + i * .07).toFixed(2)}s"><span class="e2"></span><span class="e1"></span>
    <a class="gcard" href="#people" data-gopen="${esc(g.id)}">
      <span class="row" style="gap:10px"><span style="width:10px;height:10px;border-radius:${SHAPES[g.shape] || '50%'};background:${i === 0 ? 'var(--ink)' : i % 2 ? 'var(--mute)' : 'var(--faint)'}"></span><span class="grow ellip" style="font-size:18px;font-weight:500;letter-spacing:-.01em">${esc(g.name)}</span><span class="faint">${ppl.length}</span></span>
      <span class="faces" aria-hidden="true">${ppl.slice(0, 4).map(x => `<span class="av" style="background:var(${TINTS[hash(x.id) % 5]})">${esc(ini(x))}</span>`).join('')}${ppl.length > 4 ? `<span class="av" style="background:var(--track);color:var(--mute)">+${ppl.length - 4}</span>` : ''}${!ppl.length ? '<span class="mute sm" style="align-self:center">No one yet</span>' : ''}</span>
      <span class="row" style="gap:3px;height:4px;margin-top:18px" role="img" aria-label="${warm} of ${ppl.length} are warm"><span style="flex:${warm || .01};height:4px;border-radius:2px;background:${alert && i === 0 ? 'var(--acc)' : alert ? 'var(--ink)' : 'var(--rule)'}"></span><span style="flex:${Math.max(ppl.length - warm, .01)};height:4px;border-radius:2px;background:var(--track)"></span></span>
      <span class="row" style="justify-content:space-between;gap:10px;margin-top:14px"><span style="color:${alert && i === 0 ? 'var(--acc)' : alert ? 'var(--ink)' : 'var(--mute)'};font-weight:${alert ? 500 : 400}">${esc(pulse)}</span></span>
    </a></div>`).join('')}
    <button class="card pad rv" data-act="log" style="text-align:left;box-shadow:inset 0 0 0 1.5px var(--line);background:transparent;display:flex;flex-direction:column;justify-content:center;min-height:180px">
      <span class="row" style="gap:12px"><span class="mic" style="width:40px;height:40px;border-radius:50%;background:var(--track);color:var(--ink);display:grid;place-items:center">${ic(S.dict ? 'mic' : 'edit')}</span><span style="font-weight:500">${S.dict ? 'Make a group by saying it' : 'Make a group in Log a chat'}</span></span>
      <span class="mute" style="margin-top:12px;font-size:17px">"Put Sam and Naomi in Founders."</span></button>
  </div>
  ${ideas.length ? `<h2 class="h3" style="margin:44px 0 14px">Suggested from your network</h2><div class="ggrid">${ideas.map(([k, n, cnt, w]) => `<div class="row" style="padding:16px 18px;border-radius:20px;box-shadow:inset 0 0 0 1.5px var(--line)"><span class="grow"><span style="display:block;font-weight:500">${esc(n)}</span><span class="mute sm">${esc(w)}</span></span><button class="btn sm" data-mkgroup="${esc(k)}">Make it</button></div>`).join('')}</div>` : ''}
  </main>${dock()}`;
}

/* ---------- Pipeline ---------- */
function vPipeline() {
  const c = C(), st = c.stages, t = today();
  if (!S.all.length) return emptyNet();
  const inP = S.all.filter(x => st.includes(x.stage));
  const stuckOf = x => { const d = x.stageAt ? daysBetween(x.stageAt, t) : 0; return (x.stage === st[1] && d >= 7) || (st.indexOf(x.stage) === 3 && d >= 14 && !(x.next && x.next >= t)); };
  const last = st[st.length - 1], refs = inP.filter(x => x.stage === last).length, stuck = inP.filter(stuckOf).length;
  const near = inP.filter(x => st.indexOf(x.stage) >= st.length - 3 && x.stage !== last).length;
  const ageTxt = x => { const d = x.stageAt ? daysBetween(x.stageAt, t) : 0; if (stuckOf(x)) return x.stage === st[1] ? plural(d, 'day') + ', no reply' : Math.round(d / 7) + ' weeks quiet'; return x.stage === st[0] ? 'Added ' + ago(x.stageAt || t).toLowerCase() : d ? plural(d, 'day') + ' in stage' : 'Moved today'; };
  const nextTxt = x => (x.open[0] && x.open[0].text) || (x.logs[0] ? String(x.logs[0].summary || '').split('. ')[0] || 'Follow up' : 'Reach out');
  const dream = list(c.dream).length ? list(c.dream) : list(c.companies).slice(0, 5);
  const coCards = dream.slice(0, 5).map(name => { const ppl = inP.filter(x => (x.company || '').toLowerCase().includes(name.toLowerCase())); const best = Math.max(-1, ...ppl.map(x => st.indexOf(x.stage))); return { name, n: S.all.filter(x => (x.company || '').toLowerCase().includes(name.toLowerCase())).length, best }; });
  return `<main>
  <div class="hero"><div><p class="eyebrow">${c.goal ? `Going after ${esc(c.goal)} roles` : "Your pipeline"}</p><h1 class="h1">${refs ? (refs === 1 ? 'One referral in.' : refs + ' referrals in.') : 'No referrals yet.'}<br><span class="soft">${near ? (near === 1 ? 'One more in reach.' : near + ' more in reach.') : 'Start with your shortlist.'}</span></h1></div>
  <p class="mute" style="max-width:300px;margin-bottom:6px"><b style="color:var(--ink);font-weight:500">${plural(inP.length, 'person', 'people')}</b> moving toward a referral.${stuck ? ` <b style="color:var(--ink);font-weight:600">${stuck} ${stuck === 1 ? 'is' : 'are'} stuck</b> and need a nudge.` : ''}</p></div>
  ${coCards.length ? `<div style="margin-top:44px"><div class="row" style="justify-content:space-between"><h2 class="h3">Your target companies</h2><span class="mute">Furthest stage you have reached at each</span></div>
  <div class="ggrid cogrid" style="grid-template-columns:repeat(${Math.min(5, coCards.length)},minmax(0,1fr));margin-top:14px">${coCards.map(k => `<button class="card" style="padding:16px 16px 14px;text-align:left" data-co="${esc(k.name)}"><span class="row" style="justify-content:space-between"><span style="font-weight:500">${esc(k.name)}</span><span class="small mute">${plural(k.n, 'person', 'people')}</span></span><span class="segs" role="img" aria-label="${k.best >= 0 ? esc(st[k.best]) : 'Not started'}">${st.map((_, j) => `<i style="background:${j <= k.best ? (k.best === st.length - 1 ? 'var(--acc)' : 'var(--ink)') : 'var(--track)'}"></i>`).join('')}</span><span class="small" style="color:${k.best === st.length - 1 ? 'var(--acc)' : 'var(--mute)'}">${k.best >= 0 ? esc(st[k.best]) : 'Not started'}</span></button>`).join('')}</div></div>` : ''}
  <div style="margin-top:44px;position:relative">
    <div class="track" aria-hidden="true"><i></i></div>
    <div class="pipe" style="--n:${st.length}">
    ${st.map((s, i) => { const cards = inP.filter(x => x.stage === s).sort((a, b) => b.score - a.score); const end = i === st.length - 1; return `<section class="col ${!cards.length && i ? 'empty' : ''}" data-stage="${esc(s)}" aria-label="${esc(s)}">
      <span class="node ${end ? 'end' : ''}" aria-hidden="true" style="display:block"></span>
      <div class="row" style="gap:8px;margin:16px 0 14px"><h2 class="h3" style="color:${end ? 'var(--acc)' : 'var(--ink)'}">${esc(s)}</h2><span class="mute">${cards.length}</span></div>
      <div class="stack drop-hint" style="gap:10px;min-height:60px">
      ${cards.map(x => { const sk = stuckOf(x); return `<a class="kc ${sk ? 'stuck' : ''} ${end ? 'ref' : ''}" href="#p/${esc(x.id)}" draggable="true" data-id="${esc(x.id)}">
        <span class="row" style="gap:10px">${av(x, 'xs')}<span class="stack" style="min-width:0"><span style="font-weight:500" class="ellip">${esc(x.name)}</span><span class="small mute ellip">${esc(x.company || '')}</span></span></span>
        <span style="display:block;margin-top:12px;font-size:14px;line-height:1.4;color:${sk ? 'var(--mute)' : 'var(--ink)'}">${esc(nextTxt(x))}</span>
        <span class="row" style="justify-content:space-between;gap:8px;margin-top:12px;padding-top:10px;border-top:1px solid var(--line);font-size:13px"><span style="color:${sk ? 'var(--ink)' : 'var(--mute)'};font-weight:${sk ? 500 : 400}">${esc(ageTxt(x))}</span>${sk ? `<span class="pill" data-nudge="${esc(x.id)}">Nudge</span>` : ''}</span></a>`; }).join('')}
      ${i === 0 ? `<button class="btn dashed" data-act="pick" style="border-radius:16px;min-height:48px;font-weight:400;width:100%">${ic('plus')}Add to shortlist</button>` : ''}
      </div></section>`; }).join('')}
    </div>
  </div>

  </main>${dock()}`;
}
