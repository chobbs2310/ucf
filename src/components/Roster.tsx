'use client';
import { useMemo, useState } from 'react';
import { useStore } from '@/lib/store';
import { CLASS_COLORS, GN, GRPS, ROSTER_GRPS, STATUSES, isLeaving, need, target, type Grp } from '@/lib/model';
import { Empty, Fig, LevelChip, Meter, levelColor } from './ui';

export const RiskToggle = () => {
  const st = useStore();
  return (
    <button className={`fchip ${st.riskMode ? 'on' : ''}`} aria-pressed={st.riskMode} onClick={() => st.setRiskMode(!st.riskMode)}>
      Count early-entry / transfer risks as leaving
    </button>
  );
};

export default function Roster() {
  const st = useStore();
  const [grp, setGrp] = useState<Grp | 'All'>('QB');
  const [q, setQ] = useState('');
  const { players, prospects, settings, riskMode } = st;
  const ns = useMemo(() => ROSTER_GRPS.map(g => need(g, players, prospects, settings, riskMode)), [players, prospects, settings, riskMode]);
  if (!players.length) return <Empty title="The roster is empty" sub="Run supabase/seed.sql or import a roster CSV in Settings." />;

  const crit = ns.filter(n => n.lvl === 'Critical');
  const starters = players.filter(p => p.depth === 1).length;
  const startersTarget = ROSTER_GRPS.reduce((a, g) => a + target(settings, g).st, 0);
  const next = (settings?.season || 2026) + 1;
  const ql = q.toLowerCase();
  const list = players
    .filter(p => (grp === 'All' || p.grp === grp) && (!q || `${p.name} ${p.num} ${p.home} ${p.hs} ${p.prev}`.toLowerCase().includes(ql)))
    .sort((a, b) => (a.depth || 9) - (b.depth || 9) || a.num - b.num);
  const n = grp !== 'All' ? ns.find(x => x.g === grp) || null : null;
  const ro = !st.canEdit;

  return (
    <section className="band">
      <h1>{crit.length ? `${crit.length} critical need${crit.length > 1 ? 's' : ''} heading into ${next}: ${crit.map(x => x.g).join(', ')}` : `No critical needs heading into ${next}`}</h1>
      <p className="lede">The live roster. Set depth, eligibility and status here; every other screen recalculates instantly for the whole staff.</p>
      {!starters && <div className="banner"><b>Next step:</b> mark your starters (depth 1) in each group. Until then, needs are estimated from eligibility departures alone.</div>}
      <div className="figs">
        <Fig n={players.length} l="Players on roster" />
        <Fig n={players.filter(p => isLeaving(p, riskMode)).length} l="Projected departures" />
        <Fig n={<>{starters}<span style={{ fontSize: '.5em' }}> / {startersTarget}</span></>} l="Starters marked" />
        <Fig n={players.filter(p => p.draft_interest).length} l="Draft-interest players" />
      </div>
      <div className="ctl">
        {(['All', ...GRPS] as const).map(g => (
          <button key={g} className={`fchip ${grp === g ? 'on' : ''}`} onClick={() => setGrp(g)}>
            {g}{g !== 'All' && <span className="note"> {players.filter(p => p.grp === g).length}</span>}
          </button>
        ))}
      </div>
      <div className="ctl">
        <input type="search" placeholder="Search name, number, hometown, school" value={q} onChange={e => setQ(e.target.value)} style={{ maxWidth: 360 }} />
        <RiskToggle />
      </div>
      {n && (
        <div className="card" style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <h3>{GN[n.g]} <LevelChip l={n.lvl} /></h3>
            <span className="note">{n.ret} return of {n.T.n} target · {n.inc.length} incoming · {n.back}/{n.T.st} starters back</span>
          </div>
          <div style={{ marginTop: 8 }}><Meter v={n.score} color={levelColor(n.lvl)} /></div>
        </div>
      )}
      <table className="stack">
        <thead><tr><th>#</th><th>Player</th><th>Class</th><th>Size</th><th>Elig. left</th><th>Depth</th><th>Status</th><th>Flags</th></tr></thead>
        <tbody>
          {list.map(p => (
            <tr key={p.id} style={{ opacity: isLeaving(p, riskMode) ? 0.6 : 1 }}>
              <td className="cond" style={{ fontSize: 20 }}>{p.num}</td>
              <td><b>{p.name}</b> <span className="note">{p.pos !== p.grp ? p.pos : ''}</span><br />
                <span className="note">{p.home} · {p.hs}{p.prev ? ` · prev. ${p.prev}` : ''}</span></td>
              <td><span className="chip" style={{ background: CLASS_COLORS[p.cls] || 'var(--line)', color: /Jr|Sr|5th/.test(p.cls) ? '#fff' : '#111' }}>{p.cls}</span></td>
              <td style={{ whiteSpace: 'nowrap' }}>{p.ht || '—'}, {p.wt ?? '—'}</td>
              <td>
                <select aria-label={`Eligibility left for ${p.name}`} disabled={ro} value={p.elig_left} onChange={e => st.updatePlayer(p.id, { elig_left: +e.target.value })}>
                  <option value={0}>0 · final yr</option>{[1, 2, 3, 4].map(v => <option key={v} value={v}>{v}</option>)}
                </select>
                {p.verify && p.elig_left === 0 && <> <span className="chip a" title="Listed without a redshirt: may have a year left. Verify.">verify</span></>}
              </td>
              <td>
                <select aria-label={`Depth for ${p.name}`} disabled={ro} value={p.depth} onChange={e => st.updatePlayer(p.id, { depth: +e.target.value })}>
                  <option value={0}>—</option><option value={1}>1st</option><option value={2}>2nd</option><option value={3}>3rd</option>
                </select>
              </td>
              <td>
                <select aria-label={`Status for ${p.name}`} disabled={ro} value={p.status} onChange={e => st.updatePlayer(p.id, { status: e.target.value })}>
                  {STATUSES.map(s => <option key={s}>{s}</option>)}
                </select>
              </td>
              <td>
                <label className="cb"><input type="checkbox" disabled={ro} checked={p.leave_risk} onChange={e => st.updatePlayer(p.id, { leave_risk: e.target.checked })} />Leave risk</label>
                <label className="cb"><input type="checkbox" disabled={ro} checked={p.draft_interest} onChange={e => st.updatePlayer(p.id, { draft_interest: e.target.checked })} />Draft interest</label>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!list.length && <p className="note">No players match.</p>}
    </section>
  );
}
