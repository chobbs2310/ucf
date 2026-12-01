// Domain model and personnel analytics. Pure functions: no database or UI code here.

/** Groups that make up the roster and carry needs. */
export const ROSTER_GRPS = ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'EDGE', 'LB', 'DB', 'ST'] as const;
export type RosterGrp = (typeof ROSTER_GRPS)[number];
/** All groups, including ATH for versatile prospects who project to a roster group. */
export const GRPS = [...ROSTER_GRPS, 'ATH'] as const;
export type Grp = (typeof GRPS)[number];

export const GN: Record<Grp, string> = {
  QB: 'Quarterback', RB: 'Running back', WR: 'Wide receiver', TE: 'Tight end', OL: 'Offensive line',
  DL: 'Defensive tackle', EDGE: 'Edge', LB: 'Linebacker', DB: 'Defensive back', ST: 'Specialists', ATH: 'Athlete',
};

/** Default roster target (players) and starters per group. Editable in Settings. */
export const DEFAULT_TARGETS: Record<RosterGrp, { n: number; st: number }> = {
  QB: { n: 4, st: 1 }, RB: { n: 5, st: 1 }, WR: { n: 10, st: 3 }, TE: { n: 6, st: 1 }, OL: { n: 17, st: 5 },
  DL: { n: 10, st: 2 }, EDGE: { n: 8, st: 2 }, LB: { n: 9, st: 2 }, DB: { n: 16, st: 5 }, ST: { n: 5, st: 3 },
};

/** Positional value multipliers used to rank needs. */
export const PV: Record<RosterGrp, number> = { QB: 1.15, RB: 0.9, WR: 1, TE: 0.9, OL: 1, DL: 1, EDGE: 1.05, LB: 0.95, DB: 1.05, ST: 0.7 };

export const CATS = [
  ['ath', 'Athletic traits'], ['pos', 'Position skills'], ['prod', 'Production'],
  ['film', 'Film evaluation'], ['fit', 'Scheme & roster fit'], ['dev', 'Development'],
] as const;
export type Cat = (typeof CATS)[number][0];
export type Weights = Record<Cat, number>;

const BASE_W: Weights = { ath: 20, pos: 25, prod: 15, film: 20, fit: 15, dev: 5 };
export const DEFAULT_W: Partial<Record<Grp, Weights>> = {
  QB: { ath: 10, pos: 30, prod: 15, film: 25, fit: 15, dev: 5 },
  OL: { ath: 15, pos: 30, prod: 10, film: 25, fit: 15, dev: 5 },
  DB: { ath: 25, pos: 25, prod: 10, film: 20, fit: 15, dev: 5 },
  EDGE: { ath: 25, pos: 20, prod: 15, film: 20, fit: 10, dev: 10 },
  ST: { ath: 10, pos: 40, prod: 20, film: 20, fit: 5, dev: 5 },
  ATH: { ath: 30, pos: 15, prod: 15, film: 20, fit: 10, dev: 10 },
};

export const STAGES = ['Identified', 'Evaluated', 'Contacted', 'Visit scheduled', 'Offer', 'Committed', 'Signed', 'Enrolled'] as const;
export const INCOMING = ['Committed', 'Signed', 'Enrolled'];
export const STATUSES = ['Active', 'Injured', 'Out for season', 'In portal', 'Departed'] as const;
export const CLASS_COLORS: Record<string, string> = {
  'Fr.': '#f6dd7a', 'R-Fr.': '#e9c341', 'So.': '#d9a400', 'R-So.': '#c49300', 'Jr.': '#8a6a00',
  'R-Jr.': '#6e5500', 'Sr.': '#3b3b3b', 'R-Sr.': '#222', '5th Yr.': '#000',
};
export const POS_TO_GRP: Record<string, Grp> = {
  DT: 'DL', DE: 'EDGE', PK: 'ST', 'K/P': 'ST', P: 'ST', K: 'ST', LS: 'ST', CB: 'DB', S: 'DB',
  ILB: 'LB', OLB: 'LB', OT: 'OL', OG: 'OL', C: 'OL',
};

export type Player = {
  id: string; num: number; name: string; pos: string; grp: Grp; cls: string; ht: string | null; wt: number | null;
  home: string; hs: string; prev: string; elig_left: number; depth: number; status: string;
  leave_risk: boolean; draft_interest: boolean; verify: boolean; note: string; updated_at?: string; updated_by?: string | null;
};

export type Prospect = {
  id: string; name: string; grp: Grp; proj_grp: RosterGrp | ''; listed: string; src: 'HS' | 'Portal' | 'JUCO'; cls: string; school: string; home: string;
  ht: string; wt: number | null; verified: boolean; elig: number | null; ext: string; production: string; film: string;
  grades: Partial<Record<Cat, number>>; strengths: string[]; concerns: string[]; missing: string[];
  projection: string; role: string; confidence: string; stage: string; staff_owner: string; next_date: string | null;
  task: string; note: string; source: string; updated_at?: string; updated_by?: string | null;
};

export type Scout = {
  id: string; team: string; scout: string; contact: string; players: string; type: string;
  visit_date: string | null; due_date: string | null; request: string; done: boolean; created_at?: string;
};

export type Settings = {
  id: number; team_name: string; season: number; public_demo: boolean;
  targets: Partial<Record<RosterGrp, { n: number; st: number }>>; weights: Partial<Record<Grp, Partial<Weights>>>;
};

export const blankProspect = (grp: Grp = 'QB'): Prospect => ({
  id: '', name: '', grp, proj_grp: '', listed: '', src: 'Portal', cls: '', school: '', home: '', ht: '', wt: null, verified: false, elig: null,
  ext: '', production: '', film: '', grades: {}, strengths: ['', '', ''], concerns: ['', '', ''], missing: ['', '', ''],
  projection: '', role: '', confidence: '', stage: 'Identified', staff_owner: '', next_date: null, task: '', note: '', source: '',
});

export const target = (s: Settings | null, g: RosterGrp) => {
  const t = s?.targets?.[g];
  return t ? { n: Math.max(1, +t.n || 1), st: Math.max(1, +t.st || 1) } : DEFAULT_TARGETS[g];
};
export const weights = (s: Settings | null, g: Grp): Weights => ({ ...(DEFAULT_W[g] || BASE_W), ...(s?.weights?.[g] || {}) } as Weights);

export const gradedCount = (p: Prospect) => CATS.filter(([k]) => (p.grades?.[k] || 0) > 0).length;
export function composite(p: Prospect, s: Settings | null): number | null {
  if (gradedCount(p) < CATS.length) return null;
  const w = weights(s, p.grp);
  let t = 0, n = 0;
  for (const [k] of CATS) { t += (p.grades[k] || 0) * w[k]; n += w[k]; }
  return Math.round((t / (n || 1)) * 10);
}

export const isLeaving = (p: Player, riskMode: boolean) =>
  p.elig_left <= 0 || p.status === 'Departed' || p.status === 'In portal' || (riskMode && p.leave_risk);

export type Need = ReturnType<typeof need>;
/** True when a prospect plays, or projects to, roster group g (ATH prospects count toward their projected group). */
export const fitsGroup = (p: Prospect, g: RosterGrp) => p.grp === g || (p.grp === 'ATH' && p.proj_grp === g);

export function need(g: RosterGrp, players: Player[], prospects: Prospect[], s: Settings | null, riskMode: boolean) {
  const T = target(s, g);
  const ps = players.filter(p => p.grp === g);
  const out = ps.filter(p => isLeaving(p, riskMode));
  const ret = ps.length - out.length;
  const inc = prospects.filter(p => fitsGroup(p, g) && INCOMING.includes(p.stage));
  const incPortal = inc.filter(p => p.src !== 'HS').length;
  const starters = ps.filter(p => p.depth === 1);
  const hasDepth = starters.length > 0;
  // Until starters are marked, estimate starters lost from the group's departure rate.
  const back = hasDepth ? starters.filter(p => !isLeaving(p, riskMode)).length
    : T.st - Math.round(T.st * (ps.length ? out.length / ps.length : 1));
  const sGap = Math.max(0, T.st - back - incPortal);
  const proj = ret + inc.length;
  const cGap = Math.max(0, T.n - proj);
  const sPart = hasDepth ? (60 * sGap) / T.st : 60 * (ps.length ? out.length / ps.length : 1);
  const score = Math.min(100, Math.round((sPart + 40 * Math.min(1, (cGap / T.n) * 2)) * PV[g]));
  const lvl = score >= 60 ? 'Critical' : score >= 35 ? 'Moderate' : 'Stable';
  return { g, T, ps, out, ret, inc, incPortal, hasDepth, back, sGap, cGap, proj, score, lvl };
}

export type Match = { p: Prospect; c: number | null; m: number; why: string[] };
export function matches(g: RosterGrp, players: Player[], prospects: Prospect[], s: Settings | null, riskMode: boolean): Match[] {
  const n = need(g, players, prospects, s, riskMode);
  const pool = prospects.filter(p => fitsGroup(p, g) && !INCOMING.includes(p.stage));
  const list = pool.map(p => {
    const c = composite(p, s), fit = p.grades?.fit || 6;
    const m = (c ?? 40) + (p.src !== 'HS' && n.sGap > 0 ? 8 : 0) + (p.src === 'HS' && n.cGap > 0 ? 4 : 0) + (fit - 7) * 2
      - (p.confidence === 'Low' ? 6 : p.confidence === 'Medium' ? 2 : 0) - (c == null ? 25 : 0);
    return { p, c, m, why: [] as string[] };
  }).sort((a, b) => b.m - a.m);
  const ranked = list.filter(x => x.c != null).sort((a, b) => (b.c as number) - (a.c as number));
  for (const x of list) {
    const r = x.why;
    if (x.p.src !== 'HS' && n.sGap > 0) r.push(`Immediate answer: ${n.sGap} starting spot${n.sGap > 1 ? 's' : ''} open${x.p.elig ? `, ${x.p.elig} season${x.p.elig > 1 ? 's' : ''} of eligibility` : ''}`);
    if (x.p.src === 'HS' && n.cGap > 0) r.push(`Rebuilds depth: group projects ${n.proj} of ${n.T.n} target`);
    r.push(x.c != null ? `Composite ${x.c}, #${ranked.indexOf(x) + 1} of ${ranked.length} graded at ${g}` : `Not fully graded (${gradedCount(x.p)}/6). Finish the evaluation to rank`);
    if (x.p.grp === 'ATH') r.push(`Athlete projecting to ${g}`);
    if (x.p.grades?.fit) r.push(`Scheme fit ${x.p.grades.fit}/10${x.p.confidence ? `; ${x.p.confidence.toLowerCase()} confidence` : ''}`);
    const miss = (x.p.missing || []).filter(Boolean);
    if (miss.length) r.push(`Verify: ${miss.join(', ')}`);
  }
  return list;
}

// ---------- dates ----------
export const isoDate = (t: Date) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
export const today = () => isoDate(new Date());
export const addDays = (s: string, n: number) => { const [y, m, d] = s.split('-').map(Number); return isoDate(new Date(y, m - 1, d + n)); };
export const fmtDate = (s?: string | null) => {
  if (!s) return '—';
  const [y, m, d] = s.split('-').map(Number);
  if (!d) return s;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: y !== new Date().getFullYear() ? 'numeric' : undefined });
};

// ---------- CSV ----------
export const toCsv = (rows: (string | number | boolean | null | undefined)[][]) =>
  rows.map(r => r.map(v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\n');
export function parseCsv(t: string): string[][] {
  const out: string[][] = []; let row: string[] = [], v = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"' && t[i + 1] === '"') { v += '"'; i++; } else if (ch === '"') q = false; else v += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(v); v = ''; }
    else if (ch === '\n') { row.push(v); out.push(row); row = []; v = ''; }
    else if (ch !== '\r') v += ch;
  }
  if (v || row.length) { row.push(v); out.push(row); }
  return out.filter(r => r.some(x => x.trim()));
}
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
