'use client';
import { CATS, GN, ROSTER_GRPS, INCOMING, composite, fmtDate, isLeaving, matches, need, today, weights, type Player, type Prospect, type Settings } from './model';

export function download(filename: string, data: Blob | string, type = 'text/csv') {
  const blob = typeof data === 'string' ? new Blob([data], { type }) : data;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

type Block = { h?: string; t?: string | string[] };
async function pdf(filename: string, title: string, sub: string, blocks: Block[], team: string) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  let y = 56; const L = 54, W = 504;
  const room = (h: number) => { if (y + h > 740) { doc.addPage(); y = 56; } };
  doc.setFillColor(255, 201, 4); doc.rect(0, 0, 612, 8, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.text(title, L, y); y += 18;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(90); doc.text(sub, L, y); doc.setTextColor(0); y += 24;
  for (const b of blocks) {
    if (b.h) { room(30); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text(b.h, L, y); y += 16; doc.setFont('helvetica', 'normal'); }
    doc.setFontSize(10.5);
    for (const line of ([] as string[]).concat(b.t || [])) for (const l of doc.splitTextToSize(String(line), W)) { room(14); doc.text(l, L, y); y += 14; }
    y += 8;
  }
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i); doc.setFontSize(8); doc.setTextColor(120);
    doc.text(`TwoDeep · ${team} · independent work product, not an official team document · ${today()} · ${i}/${pages}`, L, 770);
  }
  download(filename, doc.output('blob'));
}

export function prospectPdf(p: Prospect, s: Settings | null) {
  const c = composite(p, s), w = weights(s, p.grp);
  return pdf(`${p.name.replace(/[^\w]+/g, '_')}_evaluation.pdf`, p.name,
    `${GN[p.grp]} · ${p.src === 'HS' ? p.school : `${p.src}, ${p.school}`} · ${p.ht || '?'}, ${p.wt || '?'} lb${p.verified ? ' (verified)' : ''}`, [
      { h: 'Summary', t: [`Composite: ${c ?? 'not fully graded'} · Confidence: ${p.confidence || '—'} · Stage: ${p.stage}`, `Projection: ${p.projection || '—'}`, `Recommended role: ${p.role || '—'}`, `Production: ${p.production || '—'}`] },
      { h: 'Grades', t: CATS.map(([k, l]) => `${l}: ${p.grades?.[k] || '—'} / 10 (weight ${w[k]})`) },
      { h: 'Strengths', t: p.strengths.filter(Boolean).map(x => '• ' + x) },
      { h: 'Concerns', t: p.concerns.filter(Boolean).map(x => '• ' + x) },
      { h: 'Verify before decision', t: p.missing.filter(Boolean).map(x => '• ' + x) },
      { h: 'Film notes', t: p.note || '—' },
    ], s?.team_name || '');
}

export function needsPdf(players: Player[], prospects: Prospect[], s: Settings | null, risk: boolean) {
  const ns = ROSTER_GRPS.map(g => need(g, players, prospects, s, risk)).sort((a, b) => b.score - a.score);
  const crit = ns.filter(n => n.lvl === 'Critical');
  const next = (s?.season || 2026) + 1;
  return pdf(`${next}_roster_needs.pdf`, `${next} Roster Needs Assessment`, `${s?.team_name || ''} · prepared with TwoDeep · ${fmtDate(today())}`, [
    { h: 'Bottom line', t: `${crit.map(n => GN[n.g]).join(', ') || 'No group'} ${crit.length === 1 ? 'is' : 'are'} critical. ${players.filter(p => isLeaving(p, risk)).length} of ${players.length} rostered players project to depart; ${prospects.filter(p => INCOMING.includes(p.stage)).length} commits are incoming.` },
    ...ns.map(n => ({
      h: `${GN[n.g]}: ${n.lvl} (${n.score})`,
      t: [
        `Departing: ${n.out.map(p => `${p.name} (${p.cls}${p.depth === 1 ? ', starter' : ''})`).join(', ') || 'none'}.`,
        `Returning ${n.ret}, incoming ${n.inc.length}, projected ${n.proj} of ${n.T.n} target. ${n.hasDepth ? `${n.back} of ${n.T.st} starters return.` : 'Starters not yet marked.'}`,
        `Priority: ${n.sGap > 0 ? `${n.sGap} ready-now starter(s) via portal` : 'no immediate starter'}${n.cGap > 0 ? `; ${n.cGap} for depth` : ''}.`,
        ...matches(n.g, players, prospects, s, risk).filter(x => x.c != null).slice(0, 3).map((x, i) => `Top match ${i + 1}: ${x.p.name} (${x.c}) ${x.p.projection ? '— ' + x.p.projection : ''}`),
      ],
    })),
  ], s?.team_name || '');
}
