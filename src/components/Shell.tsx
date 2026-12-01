'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { useStore } from '@/lib/store';
import ProspectSheet from './ProspectSheet';
import { Empty } from './ui';

const TABS = [
  ['/', 'Roster'], ['/needs', 'Needs'], ['/board', 'Prospect board'], ['/compare', 'Compare'],
  ['/recruiting', 'Recruiting'], ['/scouts', 'NFL scouts'], ['/settings', 'Settings'],
] as const;

export default function Shell({ children }: { children: ReactNode }) {
  const st = useStore();
  const path = usePathname() || '/';
  const isLogin = path.startsWith('/login');
  const demo = !!st.settings?.public_demo;
  const team = st.settings?.team_name || 'Football';

  let body: ReactNode = children;
  if (!st.configured) body = <Empty title="Connect your database" sub="Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see README), then redeploy." />;
  else if (isLogin) body = children;
  else if (!st.ready) body = <Empty title="Loading the war room…" sub="Fetching the roster and board." />;
  else if (!st.canEdit && !demo) {
    body = st.session
      ? <Empty title="You’re signed in, but not on the staff list" sub={`${st.session.user.email} doesn’t have access yet. Ask an admin to add this email under Settings → Staff access.`} />
      : <section className="band login" style={{ margin: '0 auto' }}><h1>Staff sign-in required</h1><p className="lede">Gridiron IQ holds confidential personnel evaluations.</p><p><Link className="btnlink p" href="/login">Sign in</Link></p></section>;
  }

  return (
    <>
      <header className="top">
        <div className="brand">
          <div><b>GRIDIRON IQ</b> <span className="sub">{team} personnel workspace</span></div>
          <div className="navuser">
            {st.session ? (<><span>{st.session.user.email}{st.isAdmin ? ' · admin' : st.canEdit ? '' : ' · read only'}</span><button onClick={st.signOut}>Sign out</button></>)
              : !isLogin && <Link className="btnlink ghost" href="/login">Staff sign in</Link>}
          </div>
        </div>
        <nav className="tabs" aria-label="Sections">
          {TABS.map(([href, label]) => (
            <Link key={href} href={href} className={(href === '/' ? path === '/' : path.startsWith(href)) ? 'on' : ''}>{label}</Link>
          ))}
        </nav>
      </header>
      {st.configured && st.ready && !st.canEdit && demo && !isLogin && (
        <div className="band" style={{ paddingBottom: 0 }}><div className="banner"><b>Public demo.</b> You’re viewing a read-only copy. Staff can sign in to edit.</div></div>
      )}
      {st.error && <div className="band" style={{ paddingBottom: 0 }}><div className="banner">Database error: {st.error}</div></div>}
      <main>{body}</main>
      {st.sheet && <ProspectSheet key={st.sheet.id || 'new'} />}
      {st.toast && <div className="toast" role="status" style={{ display: 'block' }}>{st.toast.msg}</div>}
      <footer>
        Gridiron IQ, an independent project; not an official product of any university or NFL club. Roster facts come from public sources as noted on each record.
        Eligibility is estimated from listed class; verify with compliance. Grades and notes are the staff’s own.
      </footer>
    </>
  );
}
