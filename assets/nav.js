/* Sticky numbered sidebar — the walkthrough order, so the client never has to
   guess what to look at next. Fixed on desktop, collapses to the top on mobile. */

const NAV = [
  { group: 'The panelist sees this' },
  { n: '01', href: 'index.html',            t: 'Sign in',        d: 'Entry point' },
  { n: '02', href: 'dashboard.html',        t: 'Dashboard',      d: 'Balance and surveys' },
  { n: '03', href: 'survey-demo.html',      t: 'Take a survey',  d: 'Where the CSV starts' },
  { n: '04', href: 'profile.html',          t: 'Profile',        d: 'Details and password' },

  { group: 'The owner does this' },
  { n: '05', href: 'admin-import.html',     t: 'Weekly CSV import', d: 'Safety rules, live' },
  { n: '06', href: 'admin-panelists.html',  t: 'Panelists',      d: 'Balances and integrity' },
  { n: '07', href: 'admin-redemptions.html',t: 'Redemption queue', d: 'What to fulfill' },

  { group: 'How it is built' },
  { n: '08', href: 'emails.html',           t: 'Emails',         d: 'Five templates' },
  { n: '09', href: 'architecture.html',     t: 'Architecture',   d: 'Layers and database' },
  { n: '10', href: 'dataflow.html',         t: 'Data flow',      d: 'Sequences and states' },
  { n: '11', href: 'roadmap.html',          t: 'Roadmap',        d: 'The 3-day offer' }
];

function demoBar(current) {
  const steps = NAV.filter(i => i.n);
  const idx = steps.findIndex(i => i.href === current);
  const stepNo = idx >= 0 ? idx + 1 : 1;

  const items = NAV.map(i => {
    if (i.group) return `<div class="nav-group">${i.group}</div>`;
    const on = i.href === current;
    return `
      <a class="nav-item${on ? ' on' : ''}" href="${i.href}">
        <span class="nav-n">${i.n}</span>
        <span class="nav-txt">
          <span class="nav-t">${i.t}</span>
          <span class="nav-d">${i.d}</span>
        </span>
      </a>`;
  }).join('');

  const prev = idx > 0 ? steps[idx - 1] : null;
  const next = idx >= 0 && idx < steps.length - 1 ? steps[idx + 1] : null;

  document.body.classList.add('has-sidebar');
  document.body.insertAdjacentHTML('afterbegin', `
    <button class="nav-toggle" onclick="document.body.classList.toggle('nav-open')"
            aria-label="Menu">☰ <span>Step ${stepNo} of ${steps.length}</span></button>

    <nav class="sidebar">
      <div class="nav-head">
        <div class="nav-brand">Panelist Rewards</div>
        <div class="nav-sub">Working prototype</div>
        <div class="nav-progress">
          <div class="nav-progress-bar"><i style="width:${(stepNo / steps.length) * 100}%"></i></div>
          <div class="nav-step">Step ${stepNo} of ${steps.length}</div>
        </div>
      </div>

      <div class="nav-list">${items}</div>

      <div class="nav-foot">
        <a href="#" onclick="Store.reset();location.reload();return false" class="nav-reset">
          ↺ Reset demo data
        </a>
        <div class="nav-note">
          This sidebar is demo navigation only. It would not appear on the live site.
        </div>
      </div>
    </nav>

    <div class="nav-scrim" onclick="document.body.classList.remove('nav-open')"></div>

    ${(prev || next) ? `
    <div class="nav-pager">
      ${prev ? `<a href="${prev.href}" class="pager-btn">← ${prev.n} ${prev.t}</a>` : '<span></span>'}
      ${next ? `<a href="${next.href}" class="pager-btn pager-next">${next.n} ${next.t} →</a>` : '<span></span>'}
    </div>` : ''}
  `);
}

/* Panelist-facing page header, matching the client's prototype. */
function panelHeader() {
  const p = Store.me();
  return `
  <header style="background:#fff;border-bottom:1px solid var(--line-2)">
    <div class="wrap" style="padding:14px 20px;display:flex;align-items:center;gap:16px;flex-wrap:wrap">
      <div style="font-family:var(--serif);font-size:19px;color:var(--green)">Panelist Rewards</div>
      <div style="font-size:13px;color:var(--muted-2)">${p.id} · joined ${p.joined}</div>
      <span style="flex:1"></span>
      <div style="position:relative">
        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('acct').classList.toggle('hidden')">
          ${p.first} ${p.last[0]}. ▾
        </button>
        <div id="acct" class="hidden" style="position:absolute;right:0;top:110%;background:#fff;
             border:1px solid var(--line);border-radius:10px;box-shadow:var(--shadow);min-width:170px;
             padding:6px;z-index:50">
          <a href="dashboard.html" style="display:block;padding:9px 12px;border-radius:7px;font-size:14px;color:var(--ink)">Dashboard</a>
          <a href="profile.html"   style="display:block;padding:9px 12px;border-radius:7px;font-size:14px;color:var(--ink)">Profile</a>
          <a href="index.html" onclick="Store.state.session.signedIn=false;Store.save()"
             style="display:block;padding:9px 12px;border-radius:7px;font-size:14px;color:var(--muted)">Log out</a>
        </div>
      </div>
    </div>
  </header>`;
}

/* Plain WordPress-style admin header. */
function adminHeader(title) {
  return `
  <div style="background:var(--ink);color:#fff;padding:16px 0">
    <div class="wrap" style="padding:0 20px;display:flex;align-items:center;gap:14px;flex-wrap:wrap">
      <strong style="font-family:var(--serif);font-size:18px;font-weight:500">${title}</strong>
      <span style="font-size:12.5px;opacity:.65">WordPress admin area</span>
    </div>
  </div>`;
}
