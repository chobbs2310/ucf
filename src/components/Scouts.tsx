'use client';
import { useState, type FormEvent } from 'react';
import { useStore } from '@/lib/store';
import { addDays, fmtDate, today } from '@/lib/model';
import { Fig } from './ui';

const CLUBS = ['Arizona Cardinals', 'Atlanta Falcons', 'Baltimore Ravens', 'Buffalo Bills', 'Carolina Panthers', 'Chicago Bears', 'Cincinnati Bengals', 'Cleveland Browns', 'Dallas Cowboys', 'Denver Broncos', 'Detroit Lions', 'Green Bay Packers', 'Houston Texans', 'Indianapolis Colts', 'Jacksonville Jaguars', 'Kansas City Chiefs', 'Las Vegas Raiders', 'Los Angeles Chargers', 'Los Angeles Rams', 'Miami Dolphins', 'Minnesota Vikings', 'New England Patriots', 'New Orleans Saints', 'New York Giants', 'New York Jets', 'Philadelphia Eagles', 'Pittsburgh Steelers', 'San Francisco 49ers', 'Seattle Seahawks', 'Tampa Bay Buccaneers', 'Tennessee Titans', 'Washington Commanders'];
const TYPES = ['Practice visit', 'Pro day', 'Film request', 'Info request', 'Interview', 'Medical request'];

export default function Scouts() {
  const st = useStore();
  const T = today(), ro = !st.canEdit;
  const [arm, setArm] = useState<string | null>(null);
  const log = [...st.scouts].sort((a, b) => Number(a.done) - Number(b.done) || (a.due_date || '9').localeCompare(b.due_date || '9'));
  const open = log.filter(s => !s.done);
  const flagged = st.players.filter(p => p.draft_interest || p.leave_risk).sort((a, b) => a.name.localeCompare(b.name));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    const v = (k: string) => String(f.get(k) || '').trim();
    const ok = await st.addScout({ team: v('team'), scout: v('scout'), contact: v('contact'), players: v('players'), type: v('type'), visit_date: v('visit_date') || null, due_date: v('due_date') || null, request: v('request'), done: false });
    if (ok) form.reset();
  }

  return (
    <section className="band">
      <h1>NFL scouting &amp; pro day coordination</h1>
      <p className="lede">Every club contact, visit and outstanding request in one place, so no scout waits on film or paperwork.</p>
      <div className="figs">
        <Fig n={open.length} l="Open requests" />
        <Fig n={<span className={open.some(s => s.due_date && s.due_date < T) ? 'bad' : ''}>{open.filter(s => s.due_date && s.due_date < T).length}</span>} l="Overdue" />
        <Fig n={open.filter(s => s.visit_date && s.visit_date >= T && s.visit_date <= addDays(T, 30)).length} l="Visits in next 30 days" />
        <Fig n={new Set(log.map(s => s.team)).size} l="Clubs in contact" />
      </div>

      <h2>Players with NFL interest</h2>
      <p className="note">Flag players on the Roster tab. Counts show how many logged club requests mention each player.</p>
      <div className="ctl">
        {flagged.length ? flagged.map(p => {
          const k = log.filter(s => s.players.toLowerCase().includes(p.name.toLowerCase())).length;
          return <span key={p.id} className={`chip ${k ? 'g' : ''}`}>{p.name} · {p.grp}{k ? ` · ${k}` : ''}</span>;
        }) : <span className="note">None flagged yet.</span>}
      </div>

      <h2 style={{ marginTop: 22 }}>Club log</h2>
      {log.length ? (
        <table className="stack">
          <thead><tr><th>Club &amp; scout</th><th>Players</th><th>Type</th><th>Visit</th><th>Request</th><th>Due</th><th></th></tr></thead>
          <tbody>
            {log.map(s => {
              const late = !s.done && !!s.due_date && s.due_date < T;
              return (
                <tr key={s.id} style={{ opacity: s.done ? 0.55 : 1 }}>
                  <td><b>{s.team}</b><br /><span className="note">{s.scout}{s.contact ? ` · ${s.contact}` : ''}</span></td>
                  <td>{s.players}</td><td>{s.type}</td><td>{fmtDate(s.visit_date)}</td><td>{s.request}</td>
                  <td className={late ? 'bad' : ''}>{fmtDate(s.due_date)}{late ? ' · overdue' : ''}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button disabled={ro} onClick={() => st.updateScout(s.id, { done: !s.done })}>{s.done ? 'Reopen' : 'Done'}</button>{' '}
                    <button disabled={ro} aria-label="Delete entry" onClick={() => { if (arm === s.id) { st.deleteScout(s.id); setArm(null); } else { setArm(s.id); setTimeout(() => setArm(a => (a === s.id ? null : a)), 3000); } }}>{arm === s.id ? 'Delete?' : '✕'}</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : <p className="note">No club contacts logged yet.</p>}

      {!ro && (
        <details open>
          <summary>Log a club contact or request</summary>
          <form className="form" onSubmit={submit} style={{ marginTop: 10 }}>
            <label className="f">NFL club<input name="team" required list="clubs" /></label>
            <label className="f">Scout<input name="scout" required /></label>
            <label className="f">Contact (email/phone)<input name="contact" /></label>
            <label className="f">Players of interest<input name="players" list="plist" /></label>
            <label className="f">Type<select name="type" defaultValue={TYPES[0]}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></label>
            <label className="f">Visit date<input type="date" name="visit_date" /></label>
            <label className="f">Due<input type="date" name="due_date" /></label>
            <label className="f w">Request<input name="request" /></label>
            <div><button className="p" type="submit">Add to log</button></div>
          </form>
          <datalist id="clubs">{CLUBS.map(c => <option key={c} value={c} />)}</datalist>
          <datalist id="plist">{flagged.map(p => <option key={p.id} value={p.name} />)}</datalist>
        </details>
      )}
    </section>
  );
}
