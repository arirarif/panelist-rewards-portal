/* ============================================================================
 * PANELIST REWARDS PORTAL — shared state engine
 * ----------------------------------------------------------------------------
 * This is what makes the prototype a system instead of a set of pictures.
 * Every screen reads and writes the same store, so a CSV import really does
 * change the dashboard balance, and a redemption really does file a request
 * in the admin queue.
 *
 * The business rules below are the ones from the job post, enforced in the
 * data layer — not just displayed:
 *
 *   • $5.00 per completed survey
 *   • $20.00 minimum redemption (four surveys)
 *   • redemption is all-or-nothing; balance resets to $0.00
 *   • lifetime totals never decrease
 *   • INVARIANT: totalCash + totalDonated + balance === lifetimeEarned
 *
 * Seed values are taken from the client's own prototype. Their numbers already
 * satisfy the invariant: 13 surveys x $5 = $65, and $25 cash + $20 charity +
 * $20 balance = $65. The integrity badge in the admin area proves it live.
 * ========================================================================== */

const RULES = { SURVEY_VALUE: 5, MIN_REDEEM: 20 };

const CHARITIES = [
  ['feeding',  'Feeding America',                        'Supplies food banks and meal programs in every US state.'],
  ['redcross', 'American Red Cross',                     'Disaster relief, emergency shelter, and blood supply.'],
  ['stjude',   "St. Jude Children's Research Hospital",  'Treatment and research for childhood cancer — families never pay.'],
  ['habitat',  'Habitat for Humanity',                   'Builds and repairs affordable homes alongside local families.']
];

const GIFTCARDS = [['visa', 'Visa prepaid card', 'Spend anywhere Visa is accepted']];

const STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','DC','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'];

/* Dana's 13 surveys, exactly as they appear in the client's prototype. */
const DANA_SURVEYS = [
  ['Community Priorities Omnibus', 'Aug 8, 2026'],
  ['Local Transit & Commuting',    'Jul 24, 2026'],
  ['Household Energy Costs',       'Jul 11, 2026'],
  ['Healthcare Access Study',      'Jun 27, 2026'],
  ['Civic Trust Omnibus',          'Jun 13, 2026'],
  ['Public Libraries Study',       'May 30, 2026'],
  ['Food Prices & Shopping',       'May 16, 2026'],
  ['Neighborhood Safety',          'Apr 29, 2026'],
  ['Water Conservation',           'Apr 12, 2026'],
  ['Small Business Sentiment',     'Mar 28, 2026'],
  ['Voting Access Survey',         'Mar 14, 2026'],
  ['Media Habits Omnibus',         'Feb 27, 2026'],
  ['Welcome Profile Survey',       'Feb 10, 2026']
];

/* ---------------------------------------------------------------- helpers */
const money = n => '$' + Number(n).toFixed(2);
const uid   = p => p + '-' + Math.random().toString(36).slice(2, 8).toUpperCase();

/* Deterministic content hash. In the WordPress build this is sha256 of the
   uploaded file; here a small rolling hash proves the same behaviour. */
function hashOf(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  return 'sha-' + h.toString(16).padStart(8, '0');
}

function todayLabel() {
  return new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/* ------------------------------------------------------------- seed state */
function makePanelist(o) {
  /* Surveys are newest-first. The ones completed SINCE the last redemption are the
     available ones, so they sit at the top; everything older is already redeemed. */
  const availableCount = o.surveys.length - o.redeemedCount;
  const surveys = o.surveys.map(([name, date], i) => ({
    id: 'S' + (i + 1), name, date,
    status: i < availableCount ? 'available' : 'redeemed'
  }));
  return {
    id: o.id, first: o.first, last: o.last, email: o.email,
    phone: o.phone || '', street: o.street || '', unit: o.unit || '',
    city: o.city || '', state: o.state || '', zip: o.zip || '',
    joined: o.joined,
    lastImportedTotal: surveys.length,   // drives the delta logic on import
    balance: o.balance,
    lifetimeEarned: surveys.length * RULES.SURVEY_VALUE,
    totalCash: o.totalCash || 0,
    totalDonated: o.totalDonated || 0,
    surveys,
    redemptions: o.redemptions || []
  };
}

function seedState() {
  const panelists = [
    makePanelist({
      id: 'PN-4417', first: 'Dana', last: 'Whitfield', email: 'dana.whitfield@example.com',
      phone: '303-555-0148', street: '1240 Pearl Street', unit: '', city: 'Boulder',
      state: 'CO', zip: '80304', joined: 'February 2026',
      surveys: DANA_SURVEYS, redeemedCount: 9, balance: 20, totalCash: 25, totalDonated: 20,
      redemptions: [
        { id: 'RD-8842', type: 'cash',    amount: 25, target: 'Visa prepaid card',
          date: 'June 20, 2026',  status: 'fulfilled', detail: 'Emailed to you · redeemed in full' },
        { id: 'RD-7310', type: 'charity', amount: 20, target: 'Feeding America',
          date: 'April 4, 2026',  status: 'fulfilled', detail: 'Receipt sent by email' }
      ]
    }),
    makePanelist({
      id: 'PN-4418', first: 'Marcus', last: 'Reyes', email: 'marcus.reyes@example.com',
      phone: '512-555-0193', street: '88 Cedar Ave', city: 'Austin', state: 'TX', zip: '78702',
      joined: 'March 2026',
      surveys: DANA_SURVEYS.slice(0, 7), redeemedCount: 4, balance: 15, totalCash: 20, totalDonated: 0
    }),
    makePanelist({
      id: 'PN-4419', first: 'Priya', last: 'Nandakumar', email: 'priya.n@example.com',
      phone: '206-555-0114', street: '3312 Alder St', unit: 'Apt 4B', city: 'Seattle',
      state: 'WA', zip: '98105', joined: 'April 2026',
      surveys: DANA_SURVEYS.slice(0, 5), redeemedCount: 0, balance: 25, totalCash: 0, totalDonated: 0
    }),
    makePanelist({
      id: 'PN-4420', first: 'Tomas', last: 'Bergqvist', email: 'tomas.b@example.com',
      phone: '312-555-0177', street: '710 Wabash', city: 'Chicago', state: 'IL', zip: '60605',
      joined: 'May 2026',
      surveys: DANA_SURVEYS.slice(0, 3), redeemedCount: 0, balance: 15, totalCash: 0, totalDonated: 0
    }),
    makePanelist({
      id: 'PN-4421', first: 'Aisha', last: 'Coleman', email: 'aisha.coleman@example.com',
      phone: '404-555-0166', street: '55 Peachtree Way', city: 'Atlanta', state: 'GA', zip: '30303',
      joined: 'June 2026',
      surveys: DANA_SURVEYS.slice(0, 2), redeemedCount: 0, balance: 10, totalCash: 0, totalDonated: 0
    })
  ];

  return {
    version: 1,
    session: { panelistId: 'PN-4417', signedIn: false },
    importMode: 'running',        // 'running' = CSV holds running totals, 'weekly' = new-this-week
    createMissing: false,         // admin opt-in for unknown emails
    panelists,
    imports: [],                  // history of accepted uploads (with file hashes)
    outbox: []                    // emails the system would have sent
  };
}

/* ------------------------------------------------------------ persistence */
const KEY = 'panelist-rewards-demo';

const Store = {
  state: null,

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      this.state = raw ? JSON.parse(raw) : seedState();
    } catch (e) { this.state = seedState(); }
    return this.state;
  },
  save() { localStorage.setItem(KEY, JSON.stringify(this.state)); },
  reset() { this.state = seedState(); this.save(); return this.state; },

  /* ------------------------------------------------------------- getters */
  me() { return this.state.panelists.find(p => p.id === this.state.session.panelistId); },
  byEmail(email) {
    const e = String(email).trim().toLowerCase();
    return this.state.panelists.find(p => p.email.toLowerCase() === e);
  },
  eligible(p) { return (p || this.me()).balance >= RULES.MIN_REDEEM; },
  unredeemedCount(p) { return (p || this.me()).surveys.filter(s => s.status === 'available').length; },
  surveysToGo(p) {
    const need = RULES.MIN_REDEEM - (p || this.me()).balance;
    return Math.max(0, Math.ceil(need / RULES.SURVEY_VALUE));
  },

  /* The rule the client wrote, checked rather than assumed. */
  integrity(p) {
    const t = p || this.me();
    const sum = t.totalCash + t.totalDonated + t.balance;
    return { ok: Math.abs(sum - t.lifetimeEarned) < 0.005, sum, lifetime: t.lifetimeEarned };
  },
  allIntegrityOk() { return this.state.panelists.every(p => this.integrity(p).ok); },

  /* ----------------------------------------------------------- redemption */
  redeem(type, target) {
    const p = this.me();
    if (p.balance < RULES.MIN_REDEEM) return { ok: false, error: 'Below the $20.00 minimum.' };

    const amount = p.balance;                    // all-or-nothing, always the full balance
    const rec = {
      id: uid('RD'), type, amount, target,
      date: todayLabel(), status: 'pending',
      detail: type === 'cash' ? 'Emailed to you · redeemed in full' : 'Receipt sent by email'
    };

    p.redemptions.unshift(rec);
    if (type === 'cash') p.totalCash += amount; else p.totalDonated += amount;
    p.balance = 0;                                // lifetimeEarned deliberately untouched
    p.surveys.forEach(s => { if (s.status === 'available') s.status = 'redeemed'; });

    this.mail(type === 'cash' ? 'redeem-cash' : 'redeem-charity', p, rec);
    this.mail('admin-fulfil', p, rec);
    this.save();
    return { ok: true, rec, integrity: this.integrity(p) };
  },

  fulfil(panelistId, redemptionId, done) {
    const p = this.state.panelists.find(x => x.id === panelistId);
    const r = p && p.redemptions.find(x => x.id === redemptionId);
    if (r) { r.status = done ? 'fulfilled' : 'pending'; this.save(); }
  },

  pendingRedemptions() {
    const out = [];
    this.state.panelists.forEach(p =>
      p.redemptions.forEach(r => out.push({ ...r, panelist: p }))
    );
    return out.sort((a, b) => (a.status === b.status ? 0 : a.status === 'pending' ? -1 : 1));
  },

  /* --------------------------------------------------------- CSV import
   * Two safety layers, because one is not enough:
   *   1. file hash — the identical file cannot be accepted twice
   *   2. delta logic — even an edited re-upload adds zero, because we store
   *      lastImportedTotal per panelist and add only the difference
   * -------------------------------------------------------------------- */
  parseCSV(text) {
    const lines = text.trim().split(/\r?\n/).filter(Boolean);
    const head  = lines[0].split(',').map(h => h.trim().toLowerCase());
    return lines.slice(1).map(line => {
      const cells = line.split(',').map(c => c.trim());
      const row = {};
      head.forEach((h, i) => row[h] = cells[i]);
      return row;
    });
  },

  /* Dry run — what WOULD happen. Nothing is written. */
  previewImport(text, filename) {
    const hash = hashOf(text);
    const dupe = this.state.imports.find(i => i.hash === hash);
    const rows = this.parseCSV(text);
    const mode = this.state.importMode;

    const matched = [], unmatched = [];
    rows.forEach(r => {
      const p = this.byEmail(r.email);
      const csvTotal = Number(r.surveys_completed ?? r.surveys ?? 0);
      if (!p) { unmatched.push({ ...r, csvTotal }); return; }

      const delta = mode === 'running'
        ? Math.max(0, csvTotal - p.lastImportedTotal)   // running total → difference only
        : Math.max(0, csvTotal);                        // weekly-new → add directly

      matched.push({
        row: r, panelist: p, csvTotal, stored: p.lastImportedTotal,
        delta, credit: delta * RULES.SURVEY_VALUE
      });
    });

    return {
      hash, filename, mode, dupe: !!dupe, dupeOf: dupe || null,
      matched, unmatched,
      totalNewSurveys: matched.reduce((a, m) => a + m.delta, 0),
      totalCredit: matched.reduce((a, m) => a + m.credit, 0)
    };
  },

  /* Commit — only ever called after the preview has been shown. */
  commitImport(preview, text) {
    if (preview.dupe) {
      return { ok: false, error: 'This exact file was already imported on ' + preview.dupeOf.date + '. Nothing was changed.' };
    }

    let created = 0;
    preview.matched.forEach(m => {
      if (m.delta <= 0) return;
      const p = m.panelist;
      for (let i = 0; i < m.delta; i++) {
        p.surveys.unshift({
          id: 'S' + (p.surveys.length + 1),
          name: m.row.survey_name || 'Survey — week ending ' + (m.row.date || todayLabel()),
          date: m.row.date || todayLabel(),
          status: 'available'
        });
      }
      p.balance        += m.credit;
      p.lifetimeEarned += m.credit;
      p.lastImportedTotal = preview.mode === 'running'
        ? m.csvTotal
        : p.lastImportedTotal + m.delta;
    });

    if (this.state.createMissing) {
      preview.unmatched.forEach(u => {
        const p = makePanelist({
          id: uid('PN'), first: (u.name || 'New Panelist').split(' ')[0],
          last: (u.name || '').split(' ').slice(1).join(' '),
          email: u.email, joined: todayLabel(),
          surveys: [], redeemedCount: 0, balance: 0
        });
        const credit = u.csvTotal * RULES.SURVEY_VALUE;
        for (let i = 0; i < u.csvTotal; i++) {
          p.surveys.push({ id: 'S' + (i + 1), name: 'Survey — imported', date: u.date || todayLabel(), status: 'available' });
        }
        p.balance = credit; p.lifetimeEarned = credit; p.lastImportedTotal = u.csvTotal;
        this.state.panelists.push(p);
        this.mail('welcome', p, null);
        created++;
      });
    }

    this.state.imports.unshift({
      hash: preview.hash, filename: preview.filename, date: todayLabel(),
      mode: preview.mode, rows: preview.matched.length + preview.unmatched.length,
      surveysAdded: preview.totalNewSurveys, credited: preview.totalCredit,
      skipped: this.state.createMissing ? 0 : preview.unmatched.length,
      created
    });

    this.save();
    return { ok: true, created, skipped: this.state.createMissing ? 0 : preview.unmatched.length };
  },

  /* ---------------------------------------------------------------- mail */
  mail(kind, panelist, rec) {
    this.state.outbox.unshift({
      id: uid('EM'), kind, to: kind === 'admin-fulfil' ? 'owner@panelrewards.example' : panelist.email,
      panelistId: panelist.id, name: panelist.first + ' ' + panelist.last,
      amount: rec ? rec.amount : null, target: rec ? rec.target : null,
      date: todayLabel()
    });
  }
};

/* ------------------------------------------------- sample weekly CSV files
 * Built in so the client can test the import safety rules by clicking,
 * without needing the owner's real file first. */
const SAMPLE_FILES = {
  week1: {
    name: 'panelists-week-2026-08-08.csv',
    note: 'Normal weekly file. Running totals, everyone up by a few surveys.',
    text:
`name,email,surveys_completed,date
Dana Whitfield,dana.whitfield@example.com,13,Aug 8 2026
Marcus Reyes,marcus.reyes@example.com,7,Aug 8 2026
Priya Nandakumar,priya.n@example.com,5,Aug 8 2026
Tomas Bergqvist,tomas.b@example.com,3,Aug 8 2026
Aisha Coleman,aisha.coleman@example.com,2,Aug 8 2026`
  },
  week2: {
    name: 'panelists-week-2026-08-15.csv',
    note: 'The following week. Dana +2, Marcus +1, Priya +3, Tomas +1, Aisha +2.',
    text:
`name,email,surveys_completed,date
Dana Whitfield,dana.whitfield@example.com,15,Aug 15 2026
Marcus Reyes,marcus.reyes@example.com,8,Aug 15 2026
Priya Nandakumar,priya.n@example.com,8,Aug 15 2026
Tomas Bergqvist,tomas.b@example.com,4,Aug 15 2026
Aisha Coleman,aisha.coleman@example.com,4,Aug 15 2026`
  },
  unknown: {
    name: 'panelists-week-2026-08-15-with-typo.csv',
    note: 'Same week, but one email is not in the system — a typo or a new panelist.',
    text:
`name,email,surveys_completed,date
Dana Whitfield,dana.whitfield@example.com,15,Aug 15 2026
Marcus Reyes,marcus.reyes@example.com,8,Aug 15 2026
Jordan Blake,jordan.blake@example.com,6,Aug 15 2026
Priya Nandakumar,priya.nandakuma@example.com,8,Aug 15 2026`
  }
};

Store.load();
