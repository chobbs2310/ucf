'use client';
// App-wide data store: loads every table, keeps it live with Supabase Realtime, and exposes writes.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { Player, Prospect, Scout, Settings, Grp } from './model';

type Role = 'admin' | 'staff' | null;
type Toast = { msg: string; id: number } | null;

type Store = {
  ready: boolean; error: string; configured: boolean;
  session: Session | null; role: Role; canEdit: boolean; isAdmin: boolean;
  players: Player[]; prospects: Prospect[]; scouts: Scout[]; settings: Settings | null;
  staff: { email: string; name: string; role: string }[];
  riskMode: boolean; setRiskMode: (v: boolean) => void;
  sheet: { id: string | null; grp?: Grp } | null; openProspect: (id: string | null, grp?: Grp) => void; closeProspect: () => void;
  toast: Toast; notify: (msg: string) => void;
  updatePlayer: (id: string, patch: Partial<Player>) => Promise<void>;
  upsertPlayers: (rows: Partial<Player>[]) => Promise<void>;
  saveProspect: (p: Prospect) => Promise<string | null>;
  updateProspect: (id: string, patch: Partial<Prospect>) => Promise<void>;
  deleteProspect: (id: string) => Promise<void>;
  addScout: (s: Omit<Scout, 'id'>) => Promise<boolean>;
  updateScout: (id: string, patch: Partial<Scout>) => Promise<void>;
  deleteScout: (id: string) => Promise<void>;
  saveSettings: (patch: Partial<Settings>) => Promise<void>;
  addStaff: (email: string, role: 'admin' | 'staff') => Promise<void>;
  removeStaff: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside <StoreProvider>');
  return s;
};

const TABLES = ['players', 'prospects', 'scouts', 'settings', 'staff'] as const;
type Table = (typeof TABLES)[number];

export function StoreProvider({ children }: { children: ReactNode }) {
  const sb = supabase;
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [players, setPlayers] = useState<Player[]>([]);
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [scouts, setScouts] = useState<Scout[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [staff, setStaff] = useState<{ email: string; name: string; role: string }[]>([]);
  const [riskMode, setRiskMode] = useState(false);
  const [sheet, setSheet] = useState<{ id: string | null; grp?: Grp } | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const notify = useCallback((msg: string) => {
    const id = Date.now(); setToast({ msg, id });
    setTimeout(() => setToast(t => (t && t.id === id ? null : t)), 3500);
  }, []);

  const load = useCallback(async (t: Table) => {
    if (!sb) return;
    if (t === 'players') { const { data, error } = await sb.from('players').select('*').order('num'); if (error) setError(error.message); else setPlayers(data as Player[]); }
    if (t === 'prospects') { const { data, error } = await sb.from('prospects').select('*').order('name'); if (error) setError(error.message); else setProspects(data as Prospect[]); }
    if (t === 'scouts') { const { data } = await sb.from('scouts').select('*').order('due_date', { nullsFirst: false }); setScouts((data || []) as Scout[]); }
    if (t === 'settings') { const { data } = await sb.from('settings').select('*').eq('id', 1).maybeSingle(); setSettings((data || null) as Settings | null); }
    if (t === 'staff') { const { data } = await sb.from('staff').select('email,name,role').order('email'); setStaff(data || []); }
  }, [sb]);

  const loadAll = useCallback(async () => { await Promise.all(TABLES.map(load)); setReady(true); }, [load]);

  // Session
  useEffect(() => {
    if (!sb) { setReady(true); return; }
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, [sb]);

  // Data + realtime (re-run when the signed-in user changes, since access depends on it)
  useEffect(() => {
    if (!sb) return;
    loadAll();
    const ch = sb.channel('gridiron-live');
    for (const t of TABLES) {
      ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, () => {
        clearTimeout(timers.current[t]);
        timers.current[t] = setTimeout(() => load(t), 250);
      });
    }
    ch.subscribe();
    return () => { sb.removeChannel(ch); };
  }, [sb, session?.user?.email, load, loadAll]);

  const email = session?.user?.email?.toLowerCase() || '';
  const me = staff.find(s => s.email.toLowerCase() === email);
  const role: Role = (me?.role as Role) || null;
  const canEdit = !!role;
  const isAdmin = role === 'admin';

  const fail = useCallback((e: { message?: string } | null) => {
    if (!e) return false;
    notify(/row-level security|permission/i.test(e.message || '') ? 'You don’t have edit access. Ask an admin to add you as staff.' : `Could not save: ${e.message}`);
    return true;
  }, [notify]);

  const api = useMemo<Store>(() => ({
    ready, error, configured: !!sb, session, role, canEdit, isAdmin,
    players, prospects, scouts, settings, staff, riskMode, setRiskMode,
    sheet, openProspect: (id, grp) => setSheet({ id, grp }), closeProspect: () => setSheet(null),
    toast, notify,
    async updatePlayer(id, patch) {
      setPlayers(ps => ps.map(p => (p.id === id ? { ...p, ...patch } : p)));
      const { error } = await sb!.from('players').update(patch).eq('id', id);
      if (fail(error)) load('players');
    },
    async upsertPlayers(rows) {
      const { error } = await sb!.from('players').upsert(rows);
      if (!fail(error)) { notify(`Imported ${rows.length} player${rows.length === 1 ? '' : 's'}`); load('players'); }
    },
    async saveProspect(p) {
      const { id, updated_at, updated_by, ...rest } = p;
      void updated_at; void updated_by;
      const row = id ? { id, ...rest } : rest;
      const { data, error } = await sb!.from('prospects').upsert(row).select('id').single();
      if (fail(error)) return null;
      notify('Saved for the staff'); load('prospects');
      return (data as { id: string }).id;
    },
    async updateProspect(id, patch) {
      setProspects(ps => ps.map(p => (p.id === id ? { ...p, ...patch } : p)));
      const { error } = await sb!.from('prospects').update(patch).eq('id', id);
      if (fail(error)) load('prospects');
    },
    async deleteProspect(id) {
      const { error } = await sb!.from('prospects').delete().eq('id', id);
      if (!fail(error)) { notify('Prospect removed'); load('prospects'); }
    },
    async addScout(s) {
      const { error } = await sb!.from('scouts').insert(s);
      if (fail(error)) return false;
      notify('Logged'); load('scouts'); return true;
    },
    async updateScout(id, patch) {
      setScouts(ss => ss.map(s => (s.id === id ? { ...s, ...patch } : s)));
      const { error } = await sb!.from('scouts').update(patch).eq('id', id);
      if (fail(error)) load('scouts');
    },
    async deleteScout(id) {
      const { error } = await sb!.from('scouts').delete().eq('id', id);
      if (!fail(error)) load('scouts');
    },
    async saveSettings(patch) {
      setSettings(s => (s ? { ...s, ...patch } : s));
      const { error } = await sb!.from('settings').update(patch).eq('id', 1);
      if (fail(error)) load('settings');
    },
    async addStaff(email, role) {
      const { error } = await sb!.from('staff').upsert({ email: email.trim().toLowerCase(), role });
      if (!fail(error)) { notify(`${email} can now sign in`); load('staff'); }
    },
    async removeStaff(email) {
      const { error } = await sb!.from('staff').delete().eq('email', email);
      if (!fail(error)) load('staff');
    },
    async signOut() { await sb!.auth.signOut(); notify('Signed out'); },
  }), [ready, error, sb, session, role, canEdit, isAdmin, players, prospects, scouts, settings, staff, riskMode, sheet, toast, notify, fail, load]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
