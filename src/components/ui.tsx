'use client';
import type { ReactNode } from 'react';
import { CATS, type Prospect, type Settings, composite, gradedCount } from '@/lib/model';

export const Fig = ({ n, l }: { n: ReactNode; l: string }) => (
  <div className="fig1"><div className="n">{n}</div><div className="l">{l}</div></div>
);

export const LevelChip = ({ l }: { l: string }) => (
  <span className={`chip ${l === 'Critical' ? 'r' : l === 'Moderate' ? 'a' : ''}`}>{l}</span>
);
export const levelColor = (l: string) => (l === 'Critical' ? 'var(--red)' : l === 'Moderate' ? 'var(--amb)' : 'var(--grn)');

export const Meter = ({ v, color }: { v: number; color: string }) => (
  <span className="meter" style={{ display: 'block' }}><i style={{ width: `${v}%`, background: color }} /></span>
);

export function Grade({ p, s }: { p: Prospect; s: Settings | null }) {
  const c = composite(p, s);
  if (c != null) return <span className="grade">{c}</span>;
  const g = gradedCount(p);
  return <span className="grade"><span className="note">{g ? `${g}/6` : '—'}</span></span>;
}

export const confClass = (c: string) => (c === 'High' ? 'ok' : c === 'Low' ? 'bad' : 'warn');

export function Radar({ items }: { items: { p: Prospect; col: string }[] }) {
  const cx = 170, cy = 150, R = 100, N = CATS.length;
  const pt = (i: number, v: number) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / N; return [cx + Math.cos(a) * R * v, cy + Math.sin(a) * R * v]; };
  return (
    <svg className="radar" viewBox="0 0 340 300" role="img" aria-label="Grade radar">
      {[0.25, 0.5, 0.75, 1].map(v => <polygon key={v} points={CATS.map((_, i) => pt(i, v).join(',')).join(' ')} fill="none" stroke="var(--line)" />)}
      {CATS.map(([k, l], i) => {
        const [x, y] = pt(i, 1), [lx, ly] = pt(i, 1.2);
        return (
          <g key={k}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke="var(--line)" />
            <text x={lx} y={ly + 4} textAnchor={Math.abs(lx - cx) < 5 ? 'middle' : lx > cx ? 'start' : 'end'} fontSize="12" fill="var(--mut)">{l.split(' ')[0]}</text>
          </g>
        );
      })}
      {items.map(({ p, col }) => (
        <polygon key={p.id} points={CATS.map(([k], i) => pt(i, (p.grades?.[k] || 0) / 10).join(',')).join(' ')} fill={col} fillOpacity={0.18} stroke={col} strokeWidth={2.5} />
      ))}
    </svg>
  );
}

export const Empty = ({ title, sub }: { title: string; sub: string }) => (
  <section className="band"><h1>{title}</h1><p className="lede">{sub}</p></section>
);
