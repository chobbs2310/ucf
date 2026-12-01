'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { GRPS, composite, type Grp } from '@/lib/model';
import { Grade, confClass } from './ui';

export default function Board() {
  const st = useStore();
  const [grp, setGrp] = useState<Grp | 'All'>('All');
  const [src, setSrc] = useState<'All' | 'HS' | 'Portal' | 'JUCO'>('All');
  const [q, setQ] = useState('');
  const all = st.prospects;
  const list = all
    .filter(p => (grp === 'All' || p.grp === grp || (p.grp === 'ATH' && p.proj_grp === grp)) && (src === 'All' || p.src === src) && (!q || `${p.name} ${p.school} ${p.home}`.toLowerCase().includes(q.toLowerCase())))
    .map(p => ({ p, c: composite(p, st.settings) }))
    .sort((a, b) => (b.c ?? -1) - (a.c ?? -1) || a.p.name.localeCompare(b.p.name));

  return (
    <section className="band">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'end' }}>
        <div>
          <h1>Prospect evaluation board</h1>
          <p className="lede">Every prospect on one rubric, weighted by position. {all.filter(p => composite(p, st.settings) != null).length} of {all.length} fully graded.</p>
        </div>
        {st.canEdit && <button className="p" onClick={() => st.openProspect(null, grp === 'All' ? undefined : grp)}>Add prospect</button>}
      </div>
      <div className="ctl">{(['All', ...GRPS] as const).map(x => <button key={x} className={`fchip ${grp === x ? 'on' : ''}`} onClick={() => setGrp(x)}>{x}</button>)}</div>
      <div className="ctl">
        {([['All', 'All sources'], ['HS', 'High school'], ['Portal', 'Transfer portal'], ['JUCO', 'JUCO']] as const).map(([v, l]) => (
          <button key={v} className={`fchip ${src === v ? 'on' : ''}`} onClick={() => setSrc(v)}>{l}</button>
        ))}
        <input type="search" placeholder="Search" value={q} onChange={e => setQ(e.target.value)} style={{ maxWidth: 240 }} />
      </div>
      {list.length ? (
        <table className="stack">
          <thead><tr><th>Prospect</th><th>Pos</th><th>Source</th><th>Stage</th><th>Projection</th><th>Conf.</th><th className="num">Grade</th></tr></thead>
          <tbody>
            {list.map(({ p }) => (
              <tr key={p.id} className="click" tabIndex={0} onClick={() => st.openProspect(p.id)} onKeyDown={e => { if (e.key === 'Enter') st.openProspect(p.id); }}>
                <td><b>{p.name}</b><br /><span className="note">{p.ht || '?'}, {p.wt ?? '?'} lb{p.verified ? ' ✓' : ''} · {p.home}</span></td>
                <td>{p.grp}{p.grp === 'ATH' && p.proj_grp ? ` → ${p.proj_grp}` : ''}{p.listed && p.listed !== p.grp ? <span className="note"> {p.listed}</span> : null}</td>
                <td>{p.src === 'HS' ? p.school : `${p.src}, ${p.school}`}</td>
                <td>{p.stage}</td>
                <td>{p.projection || '—'}</td>
                <td className={confClass(p.confidence)}>{p.confidence || '—'}</td>
                <td className="num"><Grade p={p} s={st.settings} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="note">No prospects match these filters.</p>}
    </section>
  );
}
