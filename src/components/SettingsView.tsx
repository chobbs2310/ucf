'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { CATS, GN, GRPS, ROSTER_GRPS, POS_TO_GRP, STATUSES, composite, parseCsv, slug, target, toCsv, weights, type Grp, type Player } from '@/lib/model';
import { download } from '@/lib/exports';

export default function SettingsView() {
  const st = useStore();
  const s = st.settings, ro = !st.canEdit;
  const [g, setG] = useState<Grp>('QB');
  const [csv, setCsv] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'staff' | 'admin'>('staff');
  const w = weights(s, g), tot = CATS.reduce((a, [k]) => a + w[k], 0);

  const setTarget = (grp: (typeof ROSTER_GRPS)[number], k: 'n' | 'st', v: number) => st.saveSettings({ targets: { ...(s?.targets || {}), [grp]: { ...target(s, grp), [k]: Math.max(1, v || 1) } } });
  const setWeight = (k: string, v: number) => st.saveSettings({ weights: { ...(s?.weights || {}), [g]: { ...w, [k]: v } } });
  const resetWeights = () => { const ws = { ...(s?.weights || {}) }; delete ws[g]; st.saveSettings({ weights: ws }); };

  function importCsv() {
    const rows: Partial<Player>[] = [];
    for (const r of parseCsv(csv)) {
      const [num, name, pos = '', cls = '', ht = '', wt = '', left = '', depth = '', status = ''] = r.map(x => (x || '').trim());
      if (!/^\d+$/.test(num) || !name) continue;
      const id = `${num}-${slug(name)}`;
      const ex = st.players.find(p => p.id === id);
      const P = pos.toUpperCase();
      rows.push({
        ...(ex || {}), id, num: +num, name, pos: pos || ex?.pos || '',
        grp: POS_TO_GRP[P] || ((GRPS as readonly string[]).includes(P) ? (P as Grp) : ex?.grp || 'DB'),
        cls: cls || ex?.cls || '', ht: ht || ex?.ht || null, wt: +wt || ex?.wt || null,
        elig_left: left !== '' ? +left : ex?.elig_left ?? 1, depth: +depth || ex?.depth || 0,
        status: (STATUSES as readonly string[]).includes(status) ? status : ex?.status || 'Active',
        home: ex?.home || '', hs: ex?.hs || '', prev: ex?.prev || '',
      });
    }
    if (!rows.length) { st.notify('No valid rows found'); return; }
    rows.forEach(r => { delete r.updated_at; delete r.updated_by; });
    st.upsertPlayers(rows);
  }

  return (
    <section className="band">
      <h1>Settings</h1>
      <p className="lede">Roster targets and the grading rubric are shared by the whole staff, and changes apply everywhere immediately.</p>
      <div className="two">
        <div>
          <h2>Roster targets</h2>
          <p className="note">Target players per group, and starters in your base personnel.</p>
          <table>
            <thead><tr><th>Group</th><th className="num">Target</th><th className="num">Starters</th></tr></thead>
            <tbody>
              {ROSTER_GRPS.map(x => {
                const t = target(s, x);
                return (
                  <tr key={x}><td>{GN[x]}</td>
                    <td className="num"><input type="number" min={1} max={30} style={{ width: 80 }} disabled={ro} defaultValue={t.n} onBlur={e => +e.target.value !== t.n && setTarget(x, 'n', +e.target.value)} /></td>
                    <td className="num"><input type="number" min={1} max={11} style={{ width: 80 }} disabled={ro} defaultValue={t.st} onBlur={e => +e.target.value !== t.st && setTarget(x, 'st', +e.target.value)} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div>
          <h2>Evaluation rubric</h2>
          <div className="ctl"><label className="f">Position<select value={g} onChange={e => setG(e.target.value as Grp)}>{GRPS.map(x => <option key={x}>{x}</option>)}</select></label></div>
          {CATS.map(([k, l]) => (
            <label key={`${g}-${k}`} className="f" style={{ margin: '10px 0' }}>{l}: <b style={{ color: 'var(--ink)' }}>{Math.round((w[k] / (tot || 1)) * 100)}%</b>
              <input type="range" min={0} max={40} step={5} defaultValue={w[k]} disabled={ro} style={{ minHeight: 36, accentColor: '#d9a400', padding: 0 }}
                onPointerUp={e => setWeight(k, +(e.target as HTMLInputElement).value)} onKeyUp={e => setWeight(k, +(e.target as HTMLInputElement).value)} />
            </label>
          ))}
          {!ro && <button onClick={resetWeights}>Reset {g} weights</button>}
          <div className="card" style={{ marginTop: 16 }}><h3>Grading scale</h3><p className="note" style={{ margin: '6px 0 0' }}>9–10 elite, difference-maker · 7–8 above-average starter · 5–6 rotational or developmental · 3–4 depth only · 1–2 below program standard</p></div>
        </div>
      </div>

      {st.isAdmin && (
        <>
          <h2 style={{ marginTop: 28 }}>Program &amp; access</h2>
          <div className="form" style={{ maxWidth: 640 }}>
            <label className="f">Team name<input defaultValue={s?.team_name} onBlur={e => e.target.value.trim() && e.target.value !== s?.team_name && st.saveSettings({ team_name: e.target.value.trim() })} /></label>
            <label className="f">Current season<input type="number" defaultValue={s?.season} onBlur={e => +e.target.value && +e.target.value !== s?.season && st.saveSettings({ season: +e.target.value })} /></label>
          </div>
          <label className="cb" style={{ marginTop: 8 }}>
            <input type="checkbox" checked={!!s?.public_demo} onChange={e => st.saveSettings({ public_demo: e.target.checked })} />
            Public demo: anyone with the link can view (read-only) without signing in
          </label>
          <h3 style={{ marginTop: 16 }}>Staff access</h3>
          <p className="note">Only these emails can sign in and edit. Admins can also manage staff and demo mode.</p>
          <table style={{ maxWidth: 640 }}>
            <tbody>
              {st.staff.map(m => (
                <tr key={m.email}><td>{m.email}</td><td>{m.role}</td>
                  <td className="num">{m.email !== st.session?.user.email?.toLowerCase() && <button onClick={() => st.removeStaff(m.email)}>Remove</button>}</td></tr>
              ))}
            </tbody>
          </table>
          <div className="ctl">
            <input type="email" placeholder="coach@school.edu" value={email} onChange={e => setEmail(e.target.value)} style={{ maxWidth: 280 }} />
            <select value={role} onChange={e => setRole(e.target.value as 'staff' | 'admin')}><option value="staff">Staff</option><option value="admin">Admin</option></select>
            <button className="p" onClick={() => { if (/.+@.+\..+/.test(email)) { st.addStaff(email, role); setEmail(''); } else st.notify('Enter a valid email'); }}>Add</button>
          </div>
        </>
      )}

      <h2 style={{ marginTop: 28 }}>Import &amp; export</h2>
      <div className="ctl">
        <button onClick={() => download('roster.csv', toCsv([
          ['number', 'name', 'position', 'group', 'class', 'height', 'weight', 'hometown', 'high_school', 'previous', 'elig_left', 'depth', 'status', 'leave_risk', 'draft_interest'],
          ...st.players.map(p => [p.num, p.name, p.pos, p.grp, p.cls, p.ht, p.wt, p.home, p.hs, p.prev, p.elig_left, p.depth, p.status, p.leave_risk ? 'y' : 'n', p.draft_interest ? 'y' : 'n']),
        ]))}>Export roster CSV</button>
        <button onClick={() => download('prospect_board.csv', toCsv([
          ['name', 'group', 'source', 'school', 'hometown', 'height', 'weight', 'stage', 'composite', ...CATS.map(c => c[0]), 'confidence', 'projection', 'staff', 'next_follow_up'],
          ...st.prospects.map(p => [p.name, p.grp, p.src, p.school, p.home, p.ht, p.wt, p.stage, composite(p, s) ?? '', ...CATS.map(([k]) => p.grades?.[k] || ''), p.confidence, p.projection, p.staff_owner, p.next_date]),
        ]))}>Export prospect board CSV</button>
      </div>
      {!ro && (
        <details>
          <summary>Import or update roster from CSV</summary>
          <p className="note">Columns: number, name, position, class, height, weight, eligibility left, depth, status. Rows matching an existing number and name are updated; others are added.</p>
          <textarea rows={6} value={csv} onChange={e => setCsv(e.target.value)} />
          <div className="ctl"><button className="p" onClick={importCsv}>Import</button></div>
        </details>
      )}
    </section>
  );
}
