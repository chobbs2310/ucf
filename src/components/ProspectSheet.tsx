'use client';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { CATS, GN, GRPS, ROSTER_GRPS, STAGES, blankProspect, composite, gradedCount, weights, type Grp, type Prospect } from '@/lib/model';
import { prospectPdf } from '@/lib/exports';
import { Fig, Radar, confClass } from './ui';

export default function ProspectSheet() {
  const st = useStore();
  const id = st.sheet?.id || null;
  const src = id ? st.prospects.find(p => p.id === id) : undefined;
  const [d, setD] = useState<Prospect>(() => (src ? structuredClone(src) : blankProspect(st.sheet?.grp)));
  const [dirty, setDirty] = useState(!src);
  const [armDelete, setArmDelete] = useState(false);
  const ro = !st.canEdit;

  // Pick up teammates' edits while this sheet is open and untouched.
  useEffect(() => { if (src && !dirty) setD(structuredClone(src)); }, [src, dirty]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });

  const set = <K extends keyof Prospect>(k: K, v: Prospect[K]) => { setD(x => ({ ...x, [k]: v })); setDirty(true); };
  const setList = (k: 'strengths' | 'concerns' | 'missing', i: number, v: string) => { const a = [...(d[k] || ['', '', ''])]; a[i] = v; set(k, a); };
  const grade = (k: (typeof CATS)[number][0], delta: number) => {
    const cur = d.grades?.[k] || (delta > 0 ? 4 : 6);
    set('grades', { ...d.grades, [k]: Math.max(1, Math.min(10, cur + delta)) });
  };
  function close() {
    if (dirty && src && !confirm('Discard unsaved changes?')) return;
    st.closeProspect();
  }
  async function save() {
    if (!d.name.trim()) { st.notify('Add a name first'); return; }
    const newId = await st.saveProspect({ ...d, wt: d.wt ? +d.wt : null, elig: d.elig ? +d.elig : null, next_date: d.next_date || null });
    if (newId) { setDirty(false); if (!src) st.openProspect(newId); }
  }

  const w = weights(st.settings, d.grp), tot = CATS.reduce((a, [k]) => a + w[k], 0), c = composite(d, st.settings);
  const txt = (k: keyof Prospect, label: string, type = 'text', wide = false) => (
    <label className={`f ${wide ? 'w' : ''}`}>{label}
      <input type={type} value={(d[k] as string | number | null) ?? ''} disabled={ro} onChange={e => set(k, e.target.value as never)} />
    </label>
  );

  return (
    <div className="sheet on" onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <div className="panel" role="dialog" aria-modal="true" aria-label={d.name || 'New prospect'}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'start' }}>
          <div>
            <h2>{d.name || 'New prospect'}</h2>
            <div className="note">{d.grp}{d.grp === 'ATH' && d.proj_grp ? ` → ${d.proj_grp}` : ''} · {d.src === 'HS' ? d.school || 'High school' : `${d.src}${d.school ? ', ' + d.school : ''}`}{d.source ? ` · facts: ${d.source}` : ''}</div>
          </div>
          <button onClick={close} aria-label="Close">✕</button>
        </div>

        <div className="figs">
          <Fig n={c ?? <span className="note" style={{ fontSize: '.5em' }}>{gradedCount(d)}/6 graded</span>} l="Composite" />
          <Fig n={<span className={confClass(d.confidence)}>{d.confidence || '—'}</span>} l="Confidence" />
          <Fig n={<span style={{ fontSize: '.55em' }}>{d.stage}</span>} l="Stage" />
        </div>
        {gradedCount(d) > 0 && <Radar items={[{ p: d, col: 'var(--s1)' }]} />}

        <h3>Grades</h3>
        <p className="note">1–10 per category, weighted for {d.grp}.</p>
        {CATS.map(([k, l]) => (
          <div className="sc" key={k}>
            <span>{l}</span><span className="note">{Math.round((w[k] / (tot || 1)) * 100)}%</span>
            <button disabled={ro} onClick={() => grade(k, -1)} aria-label={`Lower ${l}`}>−</button>
            <span className="v">{d.grades?.[k] || '—'}</span>
            <button disabled={ro} onClick={() => grade(k, 1)} aria-label={`Raise ${l}`}>+</button>
          </div>
        ))}

        <h3 style={{ marginTop: 16 }}>Profile</h3>
        <div className="form">
          {txt('name', 'Name', 'text', true)}
          <label className="f">Position group
            <select value={d.grp} disabled={ro} onChange={e => set('grp', e.target.value as Grp)}>{GRPS.map(g => <option key={g}>{g}</option>)}</select>
          </label>
          {d.grp === 'ATH' && (
            <label className="f">Projects to
              <select value={d.proj_grp} disabled={ro} onChange={e => set('proj_grp', e.target.value as Prospect['proj_grp'])}>
                <option value="">Undecided</option>{ROSTER_GRPS.map(g => <option key={g} value={g}>{GN[g]}</option>)}
              </select>
            </label>
          )}
          {txt('listed', 'Listed position')}
          <label className="f">Source
            <select value={d.src} disabled={ro} onChange={e => set('src', e.target.value as Prospect['src'])}>
              <option value="HS">High school</option><option value="Portal">Transfer portal</option><option value="JUCO">JUCO</option>
            </select>
          </label>
          {txt('school', 'Current school')}{txt('home', 'Hometown')}{txt('cls', 'Class / year')}
          {txt('ht', 'Height')}{txt('wt', 'Weight', 'number')}{txt('elig', 'Eligibility left', 'number')}
          <label className="cb"><input type="checkbox" checked={d.verified} disabled={ro} onChange={e => set('verified', e.target.checked)} />Measurements verified</label>
          {txt('production', 'Production', 'text', true)}{txt('ext', 'Outside ratings / notes', 'text', true)}{txt('film', 'Film link (https)', 'url', true)}
        </div>
        {/^https:\/\//.test(d.film) && <p><a href={d.film} target="_blank" rel="noopener noreferrer">Open film ↗</a></p>}

        <h3 style={{ marginTop: 16 }}>Evaluation</h3>
        <div className="form">
          {txt('projection', 'Projection', 'text', true)}{txt('role', 'Recommended role', 'text', true)}
          <label className="f">Confidence
            <select value={d.confidence} disabled={ro} onChange={e => set('confidence', e.target.value)}>
              <option value="">—</option><option>High</option><option>Medium</option><option>Low</option>
            </select>
          </label>
        </div>
        <div className="two" style={{ gap: 12, marginTop: 10 }}>
          {(['strengths', 'concerns'] as const).map(k => (
            <div key={k}>
              <span className={`note ${k === 'strengths' ? 'ok' : 'bad'}`}>{k === 'strengths' ? 'Strengths' : 'Concerns'}</span>
              {[0, 1, 2].map(i => <input key={i} style={{ marginTop: 6 }} value={d[k]?.[i] || ''} disabled={ro} aria-label={`${k} ${i + 1}`} onChange={e => setList(k, i, e.target.value)} />)}
            </div>
          ))}
        </div>
        <span className="note" style={{ display: 'block', marginTop: 10 }}>Missing information to verify</span>
        {[0, 1, 2].map(i => <input key={i} style={{ marginTop: 6 }} value={d.missing?.[i] || ''} disabled={ro} aria-label={`Missing item ${i + 1}`} onChange={e => setList('missing', i, e.target.value)} />)}

        <h3 style={{ marginTop: 16 }}>Recruiting</h3>
        <div className="form">
          <label className="f">Stage
            <select value={d.stage} disabled={ro} onChange={e => set('stage', e.target.value)}>{STAGES.map(s => <option key={s}>{s}</option>)}</select>
          </label>
          {txt('staff_owner', 'Assigned staff')}{txt('next_date', 'Next follow-up', 'date')}{txt('task', 'Next action', 'text', true)}
        </div>
        <label className="f" style={{ marginTop: 10 }}>Film notes
          <textarea rows={4} value={d.note || ''} disabled={ro} onChange={e => set('note', e.target.value)} />
        </label>
        {src?.updated_by && <p className="note">Last edited by {src.updated_by}{src.updated_at ? ' · ' + new Date(src.updated_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''}</p>}

        <div className="sticky">
          {!ro && <button className="p" onClick={save}>{!src ? 'Add to board' : dirty ? 'Save changes' : 'Saved'}</button>}
          {src && <button onClick={() => prospectPdf(d, st.settings)}>PDF report</button>}
          {src && !ro && <button className="d" onClick={async () => { if (!armDelete) { setArmDelete(true); setTimeout(() => setArmDelete(false), 3000); return; } await st.deleteProspect(src.id); st.closeProspect(); }}>{armDelete ? 'Tap again to delete' : 'Delete'}</button>}
          <button onClick={close}>Close</button>
        </div>
      </div>
    </div>
  );
}
