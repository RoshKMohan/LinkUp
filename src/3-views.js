/* LinkUp: page views */
/* the growing tree: shown while LinkUp maps a network or reads a note */
function bonsai(px) {
  return `<div class="sprout" style="width:${px}px;height:${px}px" role="img" aria-label="A tree growing, one branch at a time"><svg viewBox="0 0 100 100" aria-hidden="true"><g opacity=".14"><g fill="none" stroke="currentColor" stroke-width="4.6" stroke-linecap="round">${TREE_STEMS.map(d => `<path d="${d}"/>`).join('')}</g><g fill="currentColor">${TREE_LEAVES.map(([tf, d]) => `<path transform="${tf}" d="${d}"/>`).join('')}</g></g><g fill="none" stroke="currentColor" stroke-width="4.6" stroke-linecap="round">${TREE_STEMS.map((d, i) => `<path class="sst" pathLength="1" d="${d}" style="animation-delay:${(i * .09).toFixed(2)}s"/>`).join('')}</g><g fill="currentColor">${TREE_LEAVES.map(([tf, d], i) => `<g transform="${tf}"><path class="slf" d="${d}" style="animation-delay:${(.18 + i * .07).toFixed(2)}s"/></g>`).join('')}</g></svg></div>`;
}
const GCOL = ['#3B6FE0', '#EE8F4A', '#2E9F78', '#8A6BDB', '#E0566B', '#2A97BF'];
const gcol = gid => { const i = C().groups.findIndex(g => g.id === gid); return GCOL[(i < 0 ? 0 : i) % GCOL.length]; };

const localNote = () => S.viewOnly && S.loaded ? `<div class="localnote">${ic('lock')}This is a shared LinkUp, so nothing you add here is saved. To get your own: click <b>⋯</b> next to "LinkUp" at the top left, then <b>Duplicate</b>.</div>` : S.local && S.loaded ? `<div class="localnote">${ic('lock')}You're not signed in to Claude, so nothing will be saved. <a href="https://claude.ai/login" target="_blank" rel="noopener">Sign in</a>, then open this link again.</div>` : '';
// desktop: a sidebar. phone: a slim top bar, plus tabs along the bottom with Log a chat in the middle
function header() {
  const v = S.view, c = C(), A = S.all;
  const sub = ['person', 'coffee'].includes(v), cur = sub ? (S.backTo || 'people') : v === 'fill' ? 'people' : v;
  const moving = A.filter(x => c.stages.includes(x.stage)).length;
  const nav = [['today', 'Today', 'cal', ''], ['pipeline', 'Pipeline', 'pipe', moving ? num(moving) : ''], ['people', 'People', 'groups', A.length ? num(A.length) : ''], ['groups', 'Groups', 'folder', ''], ['goal', 'My goal', 'target', '']];
  const link = ([k, l, i, n]) => `<a href="#${k}" class="${cur === k ? 'on' : ''}" ${cur === k ? 'aria-current="page"' : ''} title="${l}">${ic(i)}<span class="grow lbl">${l}</span>${n ? `<span class="n">${n}</span>` : ''}</a>`;
  const use = {}; A.forEach(x => x.groups.forEach(g => { use[g] = (use[g] || 0) + 1; }));
  const gs = c.groups.slice().sort((a, b) => (use[b.id] || 0) - (use[a.id] || 0) || a.name.localeCompare(b.name));
  const me = S.local ? ['!', 'Not signed in', 'Nothing is saved'] : S.viewOnly ? ['!', 'Shared copy', 'Nothing is saved'] : c.sample ? ['S', 'Sample network', 'Made-up people'] : ['', 'Your network', 'Private to your Claude'];
  const tab = ([k, l, i]) => `<a href="#${k}" class="${cur === k ? 'on' : ''}" ${cur === k ? 'aria-current="page"' : ''}>${ic(i)}<span>${l}</span></a>`;
  return localNote() + `<aside class="side" aria-label="LinkUp">
  <a class="brand" href="#today" title="LinkUp">${MARK}<span class="lbl">LinkUp</span></a>
  <button class="sfind" data-act="ask" title="Search or ask (Ctrl K)">${ic('search')}<span class="grow lbl">Search or ask</span><span class="kbd">Ctrl K</span></button>
  <nav class="snav" aria-label="Main">${nav.map(link).join('')}</nav>
  ${gs.length || !S.viewOnly ? `<div class="sgrp"><div class="sgh"><span>Groups</span>${S.viewOnly ? '' : `<button class="sadd" data-act="newgroup" aria-label="New group" title="New group">${ic('plus')}</button>`}</div>
    ${gs.slice(0, 6).map(g => `<button class="sg ${v === 'people' && S.pf.f === 'g:' + g.id ? 'on' : ''}" data-gopen="${esc(g.id)}"><i style="background:${gcol(g.id)}"></i><span class="grow ellip">${esc(g.name)}</span></button>`).join('')}
    ${gs.length > 6 ? `<a class="sg more" href="#groups">All ${gs.length} groups</a>` : !gs.length ? `<p class="faint sm" style="padding:4px 12px">No groups yet</p>` : ''}</div>` : ''}
  <div class="grow"></div>
  <div class="sbot">${S.viewOnly || S.local ? '' : `<button data-act="import" title="Import LinkedIn">${ic('upload')}<span class="lbl">Import LinkedIn</span></button>`}<a href="#settings" class="${v === 'settings' ? 'on' : ''}" ${v === 'settings' ? 'aria-current="page"' : ''} title="Settings">${ic('gear')}<span class="lbl">Settings</span></a></div>
  <a class="sme" href="#settings" title="${me[1]}: ${me[2]}"><span class="sav">${me[0] || ic('lock')}</span><span class="stack" style="min-width:0"><b class="ellip">${me[1]}</b><span class="ellip">${me[2]}</span></span></a>
  </aside>
  <header class="mtop"><a class="brand" href="#today">${MARK}<span>LinkUp</span></a><span class="grow"></span><button class="ib ghost" data-act="ask" aria-label="Search or ask">${ic('search')}</button><button class="ib ghost" data-act="menu" aria-label="More" aria-haspopup="dialog">${ic('menu')}</button></header>
  <nav class="tabs" aria-label="Main">${tab(['today', 'Today', 'cal'])}${tab(['pipeline', 'Pipeline', 'pipe'])}<button class="tlog" data-act="log" aria-label="Log a chat"><span>${ic('mic')}</span></button>${tab(['people', 'People', 'groups'])}${tab(['groups', 'Groups', 'folder'])}</nav>`;
}
function openMenu() {
  const item = (href, icn, l, act) => act ? `<button class="mi" data-act="${act}">${ic(icn)}<span>${l}</span></button>` : `<a class="mi" href="${href}">${ic(icn)}<span>${l}</span></a>`;
  openOv(`<div class="sheet menu" role="dialog" aria-label="More"><div class="row" style="justify-content:space-between;padding:6px 6px 10px 12px"><span class="cap">More</span><button class="ib ghost" data-close aria-label="Close">${ic('x')}</button></div>
  ${item('#goal', 'target', 'My goal')}${S.viewOnly || S.local ? '' : item('', 'upload', 'Import LinkedIn', 'import')}${item('#keep', 'phone', 'Get the app')}${item('#settings', 'gear', 'Settings')}</div>`, 'menu');
}
const dock = () => `<div class="dock"><button class="logbtn" data-act="log">${ic('mic')}<span>Log a chat</span><span class="kbd">Space</span></button></div>`;

/* ---------- Today ---------- */
const longDateY = () => new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
function vToday() {
  const A = S.all, c = C(), t = today();
  if (!A.length) return emptyNet();
  const zz = x => x.snz && x.snz > t;
  // a LinkedIn message waiting on your reply counts as due from the day it arrived
  const nx = x => x.reply && (!x.next || x.msg.l < x.next) ? x.msg.l : x.next;
  const due = A.filter(x => nx(x) && nx(x) <= addDays(t, 2) && !zz(x)).sort((a, b) => nx(a) < nx(b) ? -1 : nx(a) > nx(b) ? 1 : b.score - a.score).slice(0, 5);
  const nowN = due.filter(x => nx(x) <= t).length;
  const later = A.filter(x => !due.includes(x) && x.next && ((x.next > addDays(t, 2) && x.next <= addDays(t, 9)) || zz(x))).sort((a, b) => a.next < b.next ? -1 : 1).slice(0, 6);
  const wk = (() => { const d = toD(t); const mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(mon); })();
  const chats = A.reduce((n, x) => n + x.logs.filter(l => l.date >= wk).length, 0), goalN = c.weekly || 5;
  const days = [0, 1, 2, 3, 4].map(i => { const d = addDays(wk, i); return { l: 'MTWTF'[i], on: A.some(x => x.logs.some(l => l.date === d)), now: d === t }; });
  const circ = 113.1, dash = Math.min(1, chats / goalN) * circ;
  const stages = c.stages.map((s, i) => ({ s, n: A.filter(x => x.stage === s).length, i }));
  const inMotion = stages.reduce((n, s) => n + s.n, 0), smax = Math.max(1, ...stages.map(s => s.n));
  const recon = A.filter(x => x.fit && !x.logs.length && !x.msg).sort((a, b) => b.score - a.score).slice(0, 3);
  const reason = x => (x.reply && `${x.first || x.name} messaged you ${ago(x.msg.l).toLowerCase()}. Your turn to reply.`) || (x.open[0] && x.open[0].text) || (x.stage === 'Reached out' ? 'No reply yet' : x.logs.length ? 'Stay in touch · last chat ' + ago(x.lc).toLowerCase() : 'Time to follow up');
  // steps that mean writing to them get a draft; steps you do on your own (rewrite your resume) get Mark done
  const MSG = /\b(send|sent|email|e-mail|message|text|thank|ask|follow[ -]?up|intro|introduc|reply|respond|nudge|check (back|in)|reach out|ping|congrat|share|invite|schedule|book|call|connect|remind|update|say hi)/i;
  const action = x => x.reply ? ['Draft reply', `#coffee/${x.id}/reach`] : x.stage === 'Chat booked' || /^\s*prep/i.test((x.open[0] || {}).text || '') ? ['Prep', `#coffee/${x.id}/prep`] : x.open[0] && x.open[0].text && !MSG.test(x.open[0].text) && !new RegExp('\\b' + (x.first || '\u0000').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(x.open[0].text) ? null : ['Draft message', `#coffee/${x.id}/reach`];
  const start0 = !due.length && !inMotion;
  const firsts = recon.length ? recon : A.filter(x => x.fit && !x.stage).sort((a, b) => b.score - a.score).slice(0, 3);
  const start = start0 || (!due.length && inMotion < 3 && firsts.length > 0);
  const fitN = A.filter(x => x.fit).length, reached = A.filter(x => x.fit && (x.logs.length || x.stage || x.msg)).length;
  // checked off this week: next steps ticked, plus check-ins with nothing written down
  const wk0 = toD(wk).getTime() - 12 * 36e5, doneL = [];
  A.forEach(x => { x.logs.forEach(l => (l.actions || []).forEach(a => { if (a.done && +a.doneAt >= wk0) doneL.push({ x, text: a.text, at: +a.doneAt }); })); if (/^\d{4}-\d\d-\d\d$/.test(x.doneOn || '') && x.doneOn >= wk) doneL.push({ x, text: 'Checked in', at: toD(x.doneOn).getTime() }); });
  doneL.sort((a, b) => b.at - a.at);
  const tabN = S.ftab || 'due';
  const missing = noCo().length, setupTasks = [
    !list(c.companies).length && ['target', 'Pick the companies you\'re going after', 'LinkUp puts people there first.', '<a class="btn sm" href="#goal">Pick companies</a>'],
    missing > 20 && ['edit', 'Fill in who matters', `${plural(missing, 'person is', 'people are')} missing a company. LinkedIn left it out.`, '<a class="btn sm" href="#fill">Fill in</a>'],
    !c.imported && !c.sample && ['down', 'Bring in your LinkedIn file', 'When LinkedIn\'s email arrives, drop the zip in.', '<button class="btn sm" data-act="import">Import</button>'],
    ['mic', 'Log a chat with someone you met recently', 'LinkUp pulls out next steps and remembers why you met.', '<button class="btn sm" data-act="log">Log a chat</button>']
  ].filter(Boolean);
  const pill = x => { if (x.reply && nx(x) === x.msg.l) return '<span class="fpill now">Reply</span>'; const late = x.next < t, owed = x.open.some(a => a.due && a.due < t), w = when(x.next); return late && owed ? '<span class="fpill late">Overdue</span>' : late ? '<span class="fpill">Check in</span>' : w === 'Today' ? '<span class="fpill now">Today</span>' : `<span class="fpill">${esc(w)}</span>`; };
  const frow = (x, i) => { const act = action(x); return `<div class="frow ${S.snzOpen ? '' : 'rv'} ${S.snzOpen === x.id ? 'snzon' : ''}" style="animation-delay:${(.08 + i * .06).toFixed(2)}s">
    <a class="fav" href="#p/${esc(x.id)}" aria-label="Open ${esc(x.name)}">${av(x)}</a>
    <div class="fmain"><div class="fhead"><span class="stack" style="min-width:0"><a class="fname" href="#p/${esc(x.id)}">${esc(x.name)}</a><span class="mute sm ellip">${esc(roleLine(x))}</span></span>${pill(x)}</div>
    <div class="fstep"><span class="ftext">${esc(reason(x))}</span><span class="fact">${act ? `<a class="btn sm ${i === 0 ? 'pri' : ''}" href="${act[1]}">${act[0]}</a>` : `<button class="btn sm ${i === 0 ? 'pri' : ''}" data-done="${esc(x.id)}">${ic('check')}Mark done</button>`}<span class="snzwrap"><button class="ib sm" data-snooze="${esc(x.id)}" aria-label="Snooze ${esc(x.name)}" title="Snooze" aria-expanded="${S.snzOpen === x.id}">${ic('snooze')}</button>${S.snzOpen === x.id ? snzMenu(x) : ''}</span>${act ? `<button class="ib sm" data-done="${esc(x.id)}" aria-label="Mark done: ${esc(x.name)}" title="Done">${ic('check')}</button>` : `<a class="ib sm" href="#p/${esc(x.id)}" aria-label="Open ${esc(x.name)}" title="Open">${ic('right')}</a>`}</span></div></div></div>`; };
  const startRow = (x, i) => `<div class="frow rv" style="animation-delay:${(.08 + i * .06).toFixed(2)}s"><a class="fav" href="#p/${esc(x.id)}" aria-label="Open ${esc(x.name)}">${av(x)}</a>
    <div class="fmain"><div class="fhead"><span class="stack" style="min-width:0"><a class="fname" href="#p/${esc(x.id)}">${esc(x.name)}</a><span class="mute sm ellip">${esc(roleLine(x))}</span></span></div>
    <div class="fstep"><span class="ftext">${x.why.length ? esc(x.why.join(' · ')) : 'Fits your goal'}</span><span class="fact"><a class="btn sm ${i === 0 ? 'pri' : ''}" href="#coffee/${esc(x.id)}/reach">Reach out</a><button class="ib sm" data-shortlist="${esc(x.id)}" aria-label="Add ${esc(x.name)} to your shortlist" title="Add to shortlist">${ic('plus')}</button></span></div></div></div>`;
  const later_ = x => `<a class="later" href="#p/${esc(x.id)}">${av(x, 's')}<span class="t"><span style="font-weight:500">${esc(reason(x))}</span> <span class="mute">${esc(x.name)}</span></span><span class="mute nowrap">${zz(x) ? '<span class="zzz" title="Snoozed">zzz</span> ' : ''}${esc(when(x.next))}</span></a>`;
  const comingUp = later.length ? `<h3 class="subh">Coming up</h3>${later.map(later_).join('')}` : '';
  const ftabs = [['due', nowN || !due.length ? 'Due now' : 'Due soon', due.length], ['up', 'Upcoming', later.length], ['done', 'Completed', doneL.length]];
  const headline = nowN ? `${nowN === 1 ? '1 person needs' : nowN + ' people need'} you today` : due.length ? `You're clear today. <span class="soft">${due.length === 1 ? 'One follow-up' : due.length + ' follow-ups'} coming up.</span>` : start ? (!start0 ? `You're caught up. <span class="soft">Here's who's next.</span>` : firsts.length && A.length > 20 ? `${num(A.length)} people are in. <span class="soft">Start with ${firsts.length === 1 ? 'this one' : 'these ' + firsts.length}.</span>` : `You're set up. <span class="soft">Here's where to start.</span>`) : `You're caught up. <span class="soft">Nice work.</span>`;
  const co = list(c.companies);
  // Friday to Sunday: a short look back at the week, hidden until next week once dismissed
  const weekly = () => {
    const dow = new Date().getDay(); let hid = ''; try { hid = localStorage.getItem('linkup-weekly') || ''; } catch (e) {}
    if (![5, 6, 0].includes(dow) || hid === wk || S.viewOnly) return '';
    const talked = A.filter(x => x.logs.some(l => l.date >= wk)).length, moved = A.filter(x => c.stages.includes(x.stage) && x.stageAt && x.stageAt >= wk).length;
    const rh = c.rhythm || 90, cooling = A.filter(x => x.warm >= 3 && x.lc && daysBetween(x.lc, t) > rh - 21 && !(x.next && x.next >= t)).sort((a, b) => b.warm - a.warm).slice(0, 3);
    const one = (n, w, p) => `<span><b>${num(n)}</b>${n === 1 ? w : p}</span>`;
    return `<section class="card weekly ${S.wkOpen ? 'open' : ''}" aria-label="Your week"><button class="wksum" data-act="weekopen" aria-expanded="${!!S.wkOpen}">${ic('cal')}<span class="grow"><b>Your week:</b> ${plural(chats, 'chat')} · ${plural(talked, 'person', 'people')} · ${num(moved)} moved</span>${ic('right')}</button><div class="wkh"><span class="wkl">${ic('cal')}Your week, ${esc(fmtD(wk))} to ${esc(fmtD(addDays(wk, 6)))}</span><button class="ib sm ghost" data-act="weekhide" data-wk="${esc(wk)}" aria-label="Hide until next week" title="Hide until next week">${ic('x')}</button></div>
      <h2 class="wkt">${chats >= goalN ? `Goal hit. <span class="soft">${plural(chats, 'coffee chat')} this week.</span>` : chats ? `${plural(chats, 'coffee chat')} this week. <span class="soft">${goalN - chats} short of your goal.</span>` : `A quiet week. <span class="soft">One chat next week gets you moving.</span>`}</h2>
      <div class="wks">${one(chats, 'coffee chat', 'coffee chats')}${one(talked, 'person you talked to', 'people you talked to')}${one(moved, 'moved forward', 'moved forward')}${one(doneL.length, 'follow-up checked off', 'follow-ups checked off')}</div>
      ${cooling.length ? `<p class="wkq">${ic('clock')}<span>Going quiet: ${cooling.map(x => `<a href="#coffee/${esc(x.id)}/reach">${esc(x.name)}</a>`).join(', ')}. A quick hello keeps them warm.</span></p>` : ''}</section>`;
  };
  return `<main>
  ${updBanner()}
  <div class="hero">
    <div class="ht"><div class="row" style="gap:12px;flex-wrap:wrap;align-items:center"><h1 class="h1">${headline}</h1>${c.sample ? `<a class="tag" href="#setup/2">Sample people · Use your own</a>` : ''}</div>
      <p class="sub">${esc(longDateY())}</p>
      ${!S.viewOnly && !A.some(x => x.logs.length) ? `<p class="mute sm" style="margin-top:6px">Just met someone? Log a chat adds them and your notes in one go.</p>` : ''}</div>
    ${S.viewOnly ? '' : `<div class="row ha"><button class="btn" data-act="add">${ic('plus')}Add a person</button><button class="btn pri" data-act="log">${ic('mic')}Log a chat</button></div>`}
  </div>
  ${!c.sample && c.kept !== 'done' && !c.keepHide && !S.inApp && S.deskState !== 'installed' ? `<div class="card row" style="margin:0 0 20px;padding:14px 18px;gap:14px;flex-wrap:wrap"><span class="ib" aria-hidden="true">${ic(PHONE ? 'phone' : 'desk')}</span><span class="grow stack" style="min-width:200px"><span style="font-weight:500">Keep LinkUp one click away</span><span class="mute sm">${PHONE ? 'Add it to your home screen.' : 'Install it as a desktop app, or bookmark this page.'}</span></span><a class="btn sm" href="#keep">Show me how</a><button class="ib sm" data-act="keephide" aria-label="Dismiss">${ic('x')}</button></div>` : ''}
  ${weekly()}
  <div class="stats">
    <a class="stat" href="#people" data-pf="fit"><span class="sl">${ic('target')}Fit your goal</span><b>${num(fitN)}</b><span class="ss">${fitN ? `${num(reached)} reached so far` : 'Set your goal to find them'}</span>
      <span class="sbar" aria-hidden="true"><i style="width:${fitN ? Math.round(reached / fitN * 100) : 0}%"></i></span></a>
    <a class="stat" href="#pipeline"><span class="sl">${ic('pipe')}In pipeline</span><b>${num(inMotion)}</b><span class="ss">${inMotion ? stages.filter(s => s.n).map(s => s.n + ' ' + s.s.toLowerCase()).slice(-2).join(' · ') : 'Shortlist someone to start'}</span>
      <span class="scols" aria-hidden="true">${stages.map(s => `<i style="height:${6 + Math.round(s.n / smax * 26)}px;opacity:${(.35 + s.i * .16).toFixed(2)}"></i>`).join('')}</span></a>
    <div class="stat"><span class="sl">${ic('chat')}<span class="wide">Coffee chats this week</span><span class="narrow">This week</span></span><b>${chats}<small> / ${goalN}</small></b><span class="ss">${chats >= goalN ? 'Goal hit. Nice work this week.' : (goalN - chats) + ' more to hit your goal'}</span>
      <svg class="sring" width="46" height="46" viewBox="0 0 46 46" role="img" aria-label="${chats} of ${goalN} coffee chats this week"><circle cx="23" cy="23" r="18" fill="none" stroke="var(--track)" stroke-width="5"/>${chats ? `<circle cx="23" cy="23" r="18" fill="none" stroke="var(--acc)" stroke-width="5" stroke-linecap="round" stroke-dasharray="${dash.toFixed(1)} ${circ}" transform="rotate(-90 23 23)"/>` : ''}</svg>
      <span class="sdays" aria-hidden="true">${days.map(d => `<span class="${d.on ? 'on' : ''} ${d.now ? 'now' : ''}"><i></i>${d.l}</span>`).join('')}</span></div>
  </div>
  <div class="cols">
    ${start ? `<section class="card colMain fu" aria-label="Start here">
      ${firsts.length ? `<div class="fuh"><h2>Start here</h2><span class="mute sm">${recon.length ? 'Fit your goal, never talked' : 'Fit your goal'}</span></div>${firsts.map(startRow).join('')}` : ''}
      ${comingUp ? `<div class="fupad">${comingUp}</div>` : ''}
      <div class="fuh" style="border-top:1px solid var(--line)"><h2>${firsts.length ? 'Then' : 'Get set up'}</h2><span class="mute sm">A few minutes each</span></div>
      <div class="fupad">${setupTasks.map(([icn, t1, t2, btn], i) => `<div class="row srow" style="gap:14px;padding:14px 0;${i ? 'border-top:1px solid var(--line)' : ''}"><span class="ib" aria-hidden="true">${ic(icn)}</span><span class="grow stack"><span style="font-weight:500">${t1}</span><span class="mute sm">${t2}</span></span><span class="act">${btn}</span></div>`).join('')}</div>
    </section>` : `<section class="card colMain fu" aria-label="Follow-ups">
      <div class="fuh"><h2>Follow-ups</h2><span class="mute sm">${tabN === 'due' ? (due.length ? "Clear these and you're done" : 'Nothing due') : tabN === 'up' ? 'The next week or so' : 'Checked off this week'}</span></div>
      <div class="ftabs" role="tablist" aria-label="Follow-ups">${ftabs.map(([k, l, n]) => `<button role="tab" aria-selected="${tabN === k}" class="${tabN === k ? 'on' : ''}" data-ftab="${k}">${l}<span class="n">${n}</span></button>`).join('')}</div>
      ${tabN === 'due' ? (due.length ? due.map(frow).join('') : `<p class="mute fempty">No follow-ups due. Log a chat or reach out to someone worth reaching out to.</p>`)
        : tabN === 'up' ? (later.length ? `<div class="fupad">${later.map(later_).join('')}</div>` : `<p class="mute fempty">Nothing coming up in the next week.</p>`)
        : (doneL.length ? `<div class="fupad">${doneL.slice(0, 12).map(d => `<a class="later" href="#p/${esc(d.x.id)}">${av(d.x, 's')}<span class="t"><span style="font-weight:500">${esc(d.text)}</span> <span class="mute">${esc(d.x.name)}</span></span><span class="mute nowrap">${esc(DOW[new Date(d.at).getDay()])}</span></a>`).join('')}</div>` : `<p class="mute fempty">Nothing checked off yet this week. Tick a follow-up and it shows up here.</p>`)}
      ${tabN === 'due' && comingUp ? `<div class="fupad">${comingUp}</div>` : ''}
    </section>`}
    <aside class="colSide">
      <a class="goalcard" href="#goal"><span class="gl">${ic('target')}Networking goal</span><span class="gt">${c.goal ? esc(c.goal) : 'Set your goal'}</span><span class="gc">${co.length ? plural(co.length, 'target company', 'target companies') : 'Pick your target companies'}${ic('right')}</span></a>
      ${!start && !c.imported && !c.sample && !S.viewOnly ? `<div class="card pad"><h2 class="h3">Bring in your LinkedIn file</h2><p class="mute" style="margin:4px 0 12px">When LinkedIn's email arrives, drop the zip in. People you've added stay, and anyone already here is matched up.</p><button class="btn sm" data-act="import">${ic('down')} Import</button></div>` : ''}
      ${recon.length && !start ? `<div class="card sidecard"><h2 class="h3">Worth reaching out to</h2><p class="mute sm" style="margin:2px 0 6px">Fit your goal, never talked.</p>
      ${recon.map(x => `<div class="sidelink">${av(x, 's')}<span class="stack grow" style="min-width:0"><a href="#p/${esc(x.id)}" style="font-weight:500;text-decoration:none">${esc(x.name)}</a><span class="mute sm">${esc(roleLine(x))}</span>${x.why.length ? `<span class="faint sm">${esc(x.why.join(' · '))}</span>` : ''}<a class="sm acc" href="#coffee/${esc(x.id)}/reach" style="text-decoration:none;font-weight:500;margin-top:2px">Reach out</a></span><button class="ib sm" data-shortlist="${esc(x.id)}" aria-label="Add ${esc(x.name)} to your shortlist" title="Add to shortlist">${ic('plus')}</button></div>`).join('')}
      <a class="sideall" href="#people" data-pf="fit">See everyone who fits</a></div>` : ''}
    </aside>
  </div>
  </main>${dock()}`;
}
function snzMenu(x) {
  const t = today(), nw = addDays(t, 7), id = esc(x.id);
  return `<div class="snzmenu" role="menu"><button role="menuitem" data-snz="${id}|${addDays(t, 1)}"><span class="zzz">zzz</span>Tomorrow</button><button role="menuitem" data-snz="${id}|${nw}"><span class="zzz" style="visibility:hidden">zzz</span>Next week <span class="mute">${esc(fmtD(nw))}</span></button><label class="snzpick"><span>Pick a date</span><input type="date" min="${addDays(t, 1)}" max="${addDays(t, 730)}" data-snzpick="${id}"><span class="snzhint" role="status" aria-live="polite"></span></label></div>`;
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
  return `<main><div class="emptyhero">${bonsai(120)}<h1 class="h1" style="margin-top:18px">Let's bring in your network.</h1>
  <p class="lede" style="margin:12px auto 0">Import your LinkedIn connections, or try LinkUp with made-up sample people first.</p>
  <div class="row" style="margin-top:28px;flex-wrap:wrap;justify-content:center">${S.viewOnly ? '<button class="btn pri lg" data-act="howcopy">Get my own LinkUp</button>' : '<a class="btn pri lg" href="#setup">Set up LinkUp</a>'}<button class="btn lg" data-act="sample">Try the demo</button></div></div></main>${dock()}`;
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
  const tgt = x.company && list(C().companies).some(co => co.toLowerCase() === String(x.company).toLowerCase());
  return `<a href="#p/${esc(x.id)}" class="pgrid pr rv" style="animation-delay:${Math.min(i * .03, .4).toFixed(2)}s">
  <span class="row" style="min-width:0">${av(x)}<span class="stack" style="min-width:0"><span class="pname ellip">${esc(x.name)}</span><span class="mute prole ellip">${esc(x.position || (x.company ? '' : 'Role not added'))}</span><span class="mute pmeta">${esc([x.company, x.position].filter(Boolean).join(' · ') || 'Job not added')}</span></span></span>
  <span class="pco">${x.company ? `${tgt ? '<i class="tdot" title="Target company"></i>' : ''}<span>${esc(x.company)}</span>` : '<span class="faint">Not added</span>'}</span>
  <span class="pknow" style="color:${x.from ? 'var(--ink)' : 'var(--mute)'}">${esc(howKnow(x))}</span>
  <span class="plast" style="color:${x.lt ? 'var(--ink)' : 'var(--faint)'}" ${x.lm && x.lm >= x.lc ? 'title="LinkedIn message"' : ''}>${esc(ago(x.lt))}</span><span class="pwarm">${bars(x.warm)}</span></a>`;
}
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
  <div class="hero"><div class="ht"><h1 class="h1">People</h1><p class="sub">${plural(A.length, 'contact')} · ${num(fitN)} fit your goal</p></div>
  <div class="row ha"><button class="btn" data-act="import">${ic('down')}${c.imported ? 'Import update' : 'Import LinkedIn file'}</button><button class="btn pri" data-act="add">${ic('plus')}Add a person</button></div></div>
  ${noCo().length > 20 ? `<div class="card row" style="margin-top:4px;padding:16px 20px;gap:14px;flex-wrap:wrap"><span class="ib" aria-hidden="true">${ic('edit')}</span><span class="grow stack" style="min-width:220px"><span style="font-weight:500">${plural(noCo().length, 'person has', 'people have')} no company yet</span><span class="mute sm">LinkedIn's file left jobs out. Add them for the people who matter and LinkUp can match them to your goal.</span></span><a class="btn sm" href="#fill">Fill in who matters</a></div>` : ''}
  <label class="search" style="margin-top:${noCo().length > 20 ? 16 : 0}px">${ic('search', 'faint')}<span class="sr">Find a person</span><input id="pq" value="${esc(S.pf.q)}" placeholder="Find a name, a company, or what you talked about" autocomplete="off"><span class="kbd">/</span></label>
  <div class="row" style="flex-wrap:wrap;gap:8px;margin-top:16px;align-items:center" role="group" aria-label="Show"><span class="mute" style="margin-right:4px">Show</span>${chips.map(([k, l, n]) => `<button class="chip ${S.pf.f === k ? 'on' : ''}" aria-pressed="${S.pf.f === k}" data-f="${esc(k)}" title="${esc(FDESC[k])}">${esc(l)}<span class="n">${num(n)}</span></button>`).join('')}</div>
  ${gchips.length ? `<div class="row" style="flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center" role="group" aria-label="Your groups"><span class="mute" style="margin-right:4px">Groups</span>${gShown.map(([k, l, n]) => `<button class="chip ${S.pf.f === k ? 'on' : ''}" aria-pressed="${S.pf.f === k}" data-f="${esc(k)}" title="People in your ${esc(l)} group">${esc(l)}<span class="n">${num(n)}</span></button>`).join('')}${gchips.length > gShown.length ? `<a class="chip" href="#groups" style="text-decoration:none">All groups</a>` : ''}</div>` : ''}
  <p class="mute sm row" style="margin-top:8px;gap:10px;flex-wrap:wrap">${esc(FDESC[S.pf.f] || (S.pf.f.startsWith('g:') ? 'Everyone in this group.' : FDESC.all))}${S.pf.f.startsWith('g:') && !S.viewOnly ? `<button class="btn sm" data-act="grename">Rename group</button><button class="btn sm" data-act="gdelete">Delete group</button>` : ''}</p>
  <div class="cols pcols" style="margin-top:28px">
    <section class="card colMain ptable" aria-label="People">
      <div class="pgrid phead"><span>Person</span><span class="pco">Company</span><span class="pknow">How you know them</span><span class="plast">Last in touch</span><span class="pwarm">Warmth</span></div>
      ${r.length ? (searching && S.pf.f !== 'all' ? block(r, S.pf.show, 'show', S.pf.f === 'fit' ? 'Fits your goal' : 'Results', 'var(--acc)') : block(fits, S.pf.show, 'show', 'Fits your goal', 'var(--acc)') + block(rest, S.pf.showRest, 'showRest', fits.length ? 'Everyone else' : 'Everyone', 'var(--faint)'))
      : `<p class="mute" style="padding:24px 16px">No one matches. Try a company, a title, or something you talked about.</p>`}
    </section>
    <aside class="colSide pside">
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
  return `<main>
  <div class="hero"><div class="ht"><h1 class="h1">Groups</h1><p class="sub">Label people any way you like. Groups with someone waiting on you come first.</p></div>
  ${S.viewOnly ? '' : `<div class="row ha"><button class="btn pri" data-act="newgroup">${ic('plus')}New group</button></div>`}</div>
  ${!gs.length ? `<div class="card pad row" style="gap:16px;margin-bottom:16px;flex-wrap:wrap"><span class="howi" style="margin:0">${ic('folder')}</span><span class="grow" style="min-width:220px"><span style="display:block;font-weight:600">No groups yet</span><span class="mute">Groups are labels like Recruiters, Founders or Scheller alumni. Make one, or start from a suggestion below.</span></span></div>` : ''}
  <div class="ggrid">
  ${gs.map(({ g, ppl, warm, pulse, alert }, i) => `<div class="gwrap rv" style="animation-delay:${(.1 + i * .07).toFixed(2)}s"><span class="e2"></span><span class="e1"></span>
    <a class="gcard" href="#people" data-gopen="${esc(g.id)}">
      <span class="row" style="gap:10px"><span style="width:10px;height:10px;border-radius:3px;background:${gcol(g.id)}"></span><span class="grow ellip" style="font-size:18px;font-weight:500;letter-spacing:-.01em">${esc(g.name)}</span><span class="faint">${ppl.length}</span></span>
      <span class="faces" aria-hidden="true">${ppl.slice(0, 4).map(x => av(x)).join('')}${ppl.length > 4 ? `<span class="av" style="background:var(--track);color:var(--mute)">+${ppl.length - 4}</span>` : ''}${!ppl.length ? '<span class="mute sm" style="align-self:center">No one yet</span>' : ''}</span>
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
  // phones show one stage at a time; start on the first stage with someone in it
  const ps = S.pstage != null && S.pstage < st.length ? S.pstage : Math.max(0, st.findIndex(s => inP.some(x => x.stage === s)));
  return `<main>
  <div class="hero"><div class="ht"><h1 class="h1">${refs ? (refs === 1 ? 'One referral in.' : refs + ' referrals in.') : 'No referrals yet.'} <span class="soft">${near ? (near === 1 ? 'One more in reach.' : near + ' more in reach.') : 'Start with your shortlist.'}</span></h1>
  <p class="sub">${c.goal ? `Going after ${esc(c.goal)} roles · ` : ''}${plural(inP.length, 'person', 'people')} moving toward a referral${stuck ? ` · <b style="color:var(--ink);font-weight:600">${stuck} ${stuck === 1 ? 'is' : 'are'} stuck</b> and need a nudge` : ''}</p></div>
  ${S.viewOnly ? '' : `<div class="row ha"><button class="btn pri" data-act="pick">${ic('plus')}Add to shortlist</button></div>`}</div>
  ${coCards.length ? `<div><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:4px 12px"><h2 class="h3">Your target companies</h2><span class="mute">Furthest stage you have reached at each</span></div>
  <div class="ggrid cogrid" style="grid-template-columns:repeat(${Math.min(5, coCards.length)},minmax(0,1fr));margin-top:14px">${coCards.map(k => `<button class="card" style="padding:16px 16px 14px;text-align:left" data-co="${esc(k.name)}"><span class="row" style="justify-content:space-between"><span style="font-weight:500">${esc(k.name)}</span><span class="small mute">${plural(k.n, 'person', 'people')}</span></span><span class="segs" role="img" aria-label="${k.best >= 0 ? esc(st[k.best]) : 'Not started'}">${st.map((_, j) => `<i style="background:${j <= k.best ? 'var(--acc)' : 'var(--track)'};opacity:${j <= k.best && k.best < st.length - 1 ? .55 : 1}"></i>`).join('')}</span><span class="small" style="color:${k.best === st.length - 1 ? 'var(--acc)' : 'var(--mute)'}">${k.best >= 0 ? esc(st[k.best]) : 'Not started'}</span></button>`).join('')}</div></div>` : ''}
  <div class="pstages" role="tablist" aria-label="Pipeline stages">${st.map((s, i) => `<button role="tab" aria-selected="${i === ps}" class="${i === ps ? 'on' : ''}" data-pstage="${i}">${esc(s)}<span class="n">${inP.filter(x => x.stage === s).length}</span></button>`).join('')}</div>
  <div class="pipewrap">
    <div class="track" aria-hidden="true"><i></i></div>
    <div class="pipe" style="--n:${st.length}">
    ${st.map((s, i) => { const cards = inP.filter(x => x.stage === s).sort((a, b) => b.score - a.score); const end = i === st.length - 1; return `<section class="col ${!cards.length && i ? 'empty' : ''} ${i === ps ? 'on' : ''}" data-stage="${esc(s)}" aria-label="${esc(s)}">
      <span class="node ${end ? 'end' : ''}" aria-hidden="true" style="display:block"></span>
      <div class="row" style="gap:8px;margin:16px 0 14px"><h2 class="h3" style="color:${end ? 'var(--acc)' : 'var(--ink)'}">${esc(s)}</h2><span class="mute">${cards.length}</span></div>
      <div class="stack drop-hint" style="gap:10px;min-height:60px">${!cards.length && i ? `<p class="mute pempty">No one at this stage yet. Move people forward from their page.</p>` : ''}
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
