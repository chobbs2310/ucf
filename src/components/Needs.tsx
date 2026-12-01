'use client';
import { useMemo, useState } from 'react';
import { useStore } from '@/lib/store';
import { GN, ROSTER_GRPS, matches, need, type RosterGrp } from '@/lib/model';
import { needsPdf } from '@/lib/exports';
import { Grade, LevelChip, Meter, levelColor } from './ui';
import { RiskToggle } from './Roster';

export default function Needs() {
  const st = useStore();
  const { players, prospects, settings, riskMode } = st;
  const ns = useMemo(() => ROSTER_GRPS.map(g => need(g, players, prospects, settings, riskMode)).sort((a, b) => b.score - a.score), [players, prospects, settings, riskMode]);
  const [sel, setSel] = useState<RosterGrp | null>(null);
  const g = sel || ns[0].g;
  const n = ns.find(x => x.g === g)!;
  const ms = matches(g, players, prospects, settings, riskMode);
  const next = (settings?.season || 2026) + 1;

  return (
    <section className="band">
      <h1>{next} roster needs &amp; best matches</h1>
      <p className="lede">Need score blends starters lost (60%) and projected depth versus target (40%), counting incoming commits and adjusted for positional value. Pick a group to see which uncommitted prospects best address it.</p>
      <div className="ctl"><RiskToggle /><button onClick={() => needsPdf(players, prospects, settings, riskMode)}>Download needs memo (PDF)</button></div>
      <div className="two">
        <div>
          {ns.map(x => (
            <button key={x.g} className={`need ${x.g === g ? 'on' : ''}`} onClick={() => setSel(x.g)}>
              <span className="cond" style={{ fontSize: 22 }}>{x.g}</span>
              <span><Meter v={x.score} color={levelColor(x.lvl)} /><span className="note">{x.lvl} · {x.out.length} leaving · {x.proj}/{x.T.n} projected</span></span>
              <span className="grade" style={{ textAlign: 'right' }}>{x.score}</span>
            </button>
          ))}
        </div>
        <div>
          <h2>{GN[g]} <LevelChip l={n.lvl} /></h2>
          <p>
            {n.out.length ? <>Losing {n.out.map((p, i) => <span key={p.id}>{i ? ', ' : ''}<b>{p.name}</b> ({p.cls}{p.depth === 1 ? ', starter' : ''}{p.status !== 'Active' ? ', ' + p.status.toLowerCase() : ''})</span>)}. </> : 'No projected departures. '}
            {n.hasDepth ? `${n.back} of ${n.T.st} starters return. ` : <span className="warn">Starters not marked yet; starter loss is estimated. </span>}
            {n.inc.length ? `Incoming: ${n.inc.map(p => p.name).join(', ')}. ` : ''}Projected {n.proj} of {n.T.n} target.
          </p>
          <p className="note">
            Recommendation: {n.sGap > 0 ? `add ${n.sGap} ready-now starter${n.sGap > 1 ? 's' : ''} from the portal` : 'no immediate starter needed'}
            {n.cGap > 0 ? `${n.sGap > 0 ? ' and ' : '; '}${n.cGap} more for depth, ideally high-school signees with development upside` : ''}.
          </p>
          {ms.length ? ms.slice(0, 6).map((x, i) => (
            <div className="match" key={x.p.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' }}>
                <button className="lnk" style={{ fontSize: 18 }} onClick={() => st.openProspect(x.p.id)}>{i + 1}. {x.p.name}</button>
                <Grade p={x.p} s={settings} />
              </div>
              <span className={`chip ${x.p.src !== 'HS' ? 'k' : ''}`}>{x.p.src === 'HS' ? 'High school' : x.p.src === 'JUCO' ? 'JUCO' : 'Transfer'}</span>{' '}
              <span className="note">{x.p.school}{x.p.projection ? ' · ' + x.p.projection : ''}</span>
              <ul>{x.why.map(w => <li key={w}>{w}</li>)}</ul>
            </div>
          )) : <p className="note">No uncommitted {g} prospects on the board.</p>}
          {st.canEdit && <button onClick={() => st.openProspect(null, g)}>Add a {g} prospect</button>}
        </div>
      </div>
    </section>
  );
}
