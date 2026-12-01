'use client';
import { useStore } from '@/lib/store';
import { INCOMING, STAGES, addDays, composite, today } from '@/lib/model';
import { Fig } from './ui';

export default function Recruiting() {
  const st = useStore();
  const all = st.prospects, T = today(), ro = !st.canEdit;
  const overdue = all.filter(p => p.next_date && p.next_date < T && p.stage !== 'Enrolled').length;
  const move = (id: string, stage: string, d: number) => {
    const i = Math.max(0, Math.min(STAGES.length - 1, STAGES.indexOf(stage as (typeof STAGES)[number]) + d));
    st.updateProspect(id, { stage: STAGES[i] });
  };

  return (
    <section className="band">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'end' }}>
        <div><h1>Recruiting operations</h1><p className="lede">Stage, owner and next action for every prospect. Overdue follow-ups are flagged for the whole staff.</p></div>
        {!ro && <button className="p" onClick={() => st.openProspect(null)}>Add prospect</button>}
      </div>
      <div className="figs">
        <Fig n={all.length} l="Prospects tracked" />
        <Fig n={<span className={overdue ? 'bad' : ''}>{overdue}</span>} l="Overdue follow-ups" />
        <Fig n={all.filter(p => p.next_date && p.next_date >= T && p.next_date <= addDays(T, 7)).length} l="Due in next 7 days" />
        <Fig n={all.filter(p => INCOMING.includes(p.stage)).length} l="Committed, signed or enrolled" />
      </div>
      <div className="kan">
        {STAGES.map((s, si) => {
          const cs = all.filter(p => p.stage === s).sort((a, b) => (a.next_date || '9').localeCompare(b.next_date || '9'));
          return (
            <div className="col" key={s}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><h3>{s}</h3><span className="chip">{cs.length}</span></div>
              {cs.map(p => {
                const c = composite(p, st.settings);
                return (
                  <div className="kc" key={p.id}>
                    <button className="lnk" onClick={() => st.openProspect(p.id)}>{p.name}</button>{' '}
                    <span className="note">{p.grp} · {p.src}{c != null ? ` · ${c}` : ''}</span>
                    <div className="note">{p.staff_owner || 'Unassigned'}{p.task ? `: ${p.task}` : ''}</div>
                    {p.next_date && p.next_date < T && s !== 'Enrolled' && <span className="chip r">Overdue</span>}
                    <input type="date" aria-label={`Next follow-up for ${p.name}`} disabled={ro} value={p.next_date || ''} onChange={e => st.updateProspect(p.id, { next_date: e.target.value || null })} />
                    <div className="mv">
                      <button aria-label="Move back" disabled={ro || si === 0} onClick={() => move(p.id, s, -1)}>◀</button>
                      <button aria-label="Move forward" disabled={ro || si === STAGES.length - 1} onClick={() => move(p.id, s, 1)}>▶</button>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </section>
  );
}
