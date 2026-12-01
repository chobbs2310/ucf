'use client';
import { useMemo, useState, type ReactNode } from 'react';
import { useStore } from '@/lib/store';
import { CATS, GN, ROSTER_GRPS, composite, fitsGroup, matches, need, type RosterGrp, type Prospect } from '@/lib/model';
import { Empty, Grade, Radar } from './ui';

const COLS = ['var(--s1)', 'var(--s2)', 'var(--s3)'];

export default function Compare() {
  const st = useStore();
  const { players, prospects, settings, riskMode } = st;
  const avail = ROSTER_GRPS.filter(g => prospects.some(p => fitsGroup(p, g)));
  const ns = useMemo(() => ROSTER_GRPS.map(g => need(g, players, prospects, settings, riskMode)).sort((a, b) => b.score - a.score), [players, prospects, settings, riskMode]);
  const [grpSel, setGrp] = useState<RosterGrp | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  if (!avail.length) return <Empty title="Nothing to compare yet" sub="Add prospects on the board first." />;

  const g = grpSel && avail.includes(grpSel) ? grpSel : ns.find(n => avail.includes(n.g))?.g || avail[0];
  const cands = prospects.filter(p => fitsGroup(p, g))
    .sort((a, b) => Number(a.src === 'HS') - Number(b.src === 'HS') || (composite(b, settings) ?? -1) - (composite(a, settings) ?? -1));
  let ids = picked.filter(id => cands.some(p => p.id === id));
  if (!ids.length) ids = cands.slice(0, 3).map(p => p.id);
  const sel = ids.map(id => cands.find(p => p.id === id)!).filter(Boolean);
  const n = ns.find(x => x.g === g)!;
  const best = matches(g, players, prospects, settings, riskMode).find(x => x.c != null);
  const toggle = (id: string) => setPicked(ids.includes(id) ? (ids.length > 1 ? ids.filter(x => x !== id) : ids) : [...ids, id].slice(-3));

  const rows: [string, (p: Prospect) => ReactNode][] = [
    ['Grade', p => <Grade p={p} s={settings} />],
    ['Position', p => (p.grp === 'ATH' ? `ATH → ${p.proj_grp || '?'}` : p.grp)],
    ['Source', p => `${p.src}, ${p.school}`],
    ['Stage', p => p.stage],
    ['Eligibility', p => (p.elig ? `${p.elig} seasons` : '—')],
    ['Production', p => p.production || '—'],
    ['Size', p => `${p.ht || '?'}, ${p.wt ?? '?'} lb ${p.verified ? '✓' : '(unverified)'}`],
    ...CATS.map(([k, l]) => [l, (p: Prospect) => String(p.grades?.[k] || '—')] as [string, (p: Prospect) => ReactNode]),
    ['Projection', p => p.projection || '—'],
    ['Needs more review', p => p.missing.filter(Boolean).join('; ') || 'None'],
  ];

  return (
    <section className="band">
      <h1>Side-by-side comparison</h1>
      <p className="lede">Compare up to three prospects against the {GN[g].toLowerCase()} need (score {n.score}, {n.lvl.toLowerCase()}). Transfers are listed first; athletes projecting to this group are included.</p>
      <div className="ctl">
        <label className="f">Position
          <select value={g} onChange={e => { setGrp(e.target.value as RosterGrp); setPicked([]); }}>{avail.map(x => <option key={x}>{x}</option>)}</select>
        </label>
      </div>
      <div className="ctl">{cands.map(p => <button key={p.id} className={`fchip ${ids.includes(p.id) ? 'on' : ''}`} onClick={() => toggle(p.id)}>{p.name}</button>)}</div>
      <div className="two">
        <div>
          <Radar items={sel.map((p, i) => ({ p, col: COLS[i] }))} />
          <p style={{ textAlign: 'center' }}>{sel.map((p, i) => <span key={p.id} style={{ color: COLS[i], fontWeight: 700, marginRight: 12 }}>● {p.name}</span>)}</p>
          {best ? (
            <div className="card"><h3>Best current match: {best.p.name}</h3><ul className="lst">{best.why.map(w => <li key={w}>{w}</li>)}</ul></div>
          ) : <p className="note">Grade prospects fully to get a recommendation.</p>}
        </div>
        <div className="scroll">
          <table>
            <thead><tr><th></th>{sel.map((p, i) => <th key={p.id} style={{ color: COLS[i] }}>{p.name}</th>)}</tr></thead>
            <tbody>{rows.map(([l, f]) => <tr key={l}><th>{l}</th>{sel.map(p => <td key={p.id}>{f(p)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
