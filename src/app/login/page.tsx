'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useStore } from '@/lib/store';

export default function Login() {
  const st = useStore();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { if (st.session) router.replace('/'); }, [st.session, router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true); setErr('');
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.origin } });
    setBusy(false);
    if (error) setErr(error.message); else setSent(true);
  }

  return (
    <section className="login">
      <h1>Staff sign in</h1>
      {sent ? (
        <p className="lede">Check <b>{email}</b> for a sign-in link. It opens Gridiron IQ signed in on this device.</p>
      ) : (
        <form onSubmit={submit}>
          <p className="lede" style={{ margin: 0 }}>We’ll email you a one-time sign-in link. No password needed.</p>
          <label className="f">Work email<input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
          <button className="p" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Email me a sign-in link'}</button>
          {err && <p className="bad">{err}</p>}
          <p className="note">Only emails on the staff list can view or edit. Ask an admin to add you.</p>
        </form>
      )}
    </section>
  );
}
