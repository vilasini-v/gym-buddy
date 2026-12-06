import { useMemo, useState } from 'react';
import { GROUPS, history, nudge, REP_TARGET } from './data';

const short = (k) => new Date(k + 'T00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

function Chart({ pts, unit }) {
  const W = 320, H = 160, P = 28;
  const ws = pts.map((p) => p.top.w);
  let lo = Math.min(...ws), hi = Math.max(...ws);
  if (lo === hi) { lo -= 1; hi += 1; }
  const x = (i) => (pts.length === 1 ? W / 2 : P + (i * (W - 2 * P)) / (pts.length - 1));
  const y = (v) => H - P - ((v - lo) / (hi - lo)) * (H - 2 * P);
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.top.w)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={`Top set weight in ${unit} over time`}>
      <line x1={P} x2={W - P} y1={H - P} y2={H - P} stroke="var(--line)" />
      <path d={path} fill="none" stroke="var(--me)" strokeWidth="2.5" strokeLinejoin="round" />
      {pts.map((p, i) => <circle key={p.date} cx={x(i)} cy={y(p.top.w)} r="4" fill="var(--me)" />)}
      <text x="4" y={y(hi) + 4} className="ct">{hi}</text>
      <text x="4" y={y(lo) + 4} className="ct">{lo}</text>
      <text x={P} y={H - 8} className="ct">{short(pts[0].date)}</text>
      {pts.length > 1 && <text x={W - P} y={H - 8} textAnchor="end" className="ct">{short(pts[pts.length - 1].date)}</text>}
    </svg>
  );
}

export default function Progress({ days, exercises }) {
  const [sel, setSel] = useState('');

  const items = useMemo(() => {
    const seen = {};
    Object.keys(days || {}).sort().forEach((k) =>
      (days[k] || []).forEach((e) => { if (e.sets.some((s) => +s.r > 0)) seen[e.id] = { id: e.id, name: e.name }; })
    );
    const grp = Object.fromEntries(exercises.map((e) => [e.id, e.group]));
    return Object.values(seen).map((x) => ({ ...x, group: grp[x.id] || 'Other' }));
  }, [days, exercises]);

  if (days === null) return <p className="msg">Loading…</p>;
  if (!items.length) {
    return (
      <div className="card">
        <h3>Progress</h3>
        <p className="mut">Log a workout with weights and reps, and your charts and personal bests will show up here.</p>
      </div>
    );
  }

  const cur = items.find((i) => i.id === sel) || items[0];
  const hist = history(days, cur.id);
  const first = hist[0];
  const latest = hist[hist.length - 1];
  const best = hist.reduce((b, s) => (s.top.w > b.top.w ? s : b), hist[0]);
  const change = latest.top.w - first.top.w;
  const next = nudge(latest);
  const unit = latest.unit;

  const bests = items
    .map((i) => {
      const h = history(days, i.id);
      const b = h.reduce((m, s) => (s.top.w > m.top.w ? s : m), h[0]);
      return { ...i, best: b };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <div className="card">
        <select value={cur.id} onChange={(e) => setSel(e.target.value)} aria-label="Exercise">
          {GROUPS.concat('Other').map((g) => {
            const list = items.filter((i) => i.group === g).sort((a, b) => a.name.localeCompare(b.name));
            return list.length ? (
              <optgroup key={g} label={g}>{list.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</optgroup>
            ) : null;
          })}
        </select>
      </div>

      <div className="stats">
        <div className="stat"><b>{best.top.w}</b><span>Best ({unit})</span></div>
        <div className="stat"><b>{latest.top.w}</b><span>Latest top set</span></div>
        <div className="stat"><b>{change > 0 ? '+' : ''}{change}</b><span>Since first log</span></div>
      </div>

      <div className="card">
        <h3>Top set weight</h3>
        <Chart pts={hist} unit={unit} />
        {next && <p className="nudge">Every set hit {REP_TARGET}+ reps last time. Next session, try {next} {unit}.</p>}
      </div>

      <div className="card">
        <h3>Recent sessions</h3>
        {[...hist].reverse().slice(0, 6).map((s) => (
          <div className="row sp item" key={s.date}>
            <span className="mut">{short(s.date)}</span>
            <span>{s.sets.map((x) => `${x.w || 0}×${x.r}`).join(', ')}</span>
          </div>
        ))}
      </div>

      <div className="card">
        <h3>Personal bests</h3>
        {bests.map((b) => (
          <div className="row sp item" key={b.id}>
            <span>{b.name}</span>
            <span>{b.best.top.w} {b.best.unit} × {b.best.top.r}</span>
          </div>
        ))}
      </div>
    </>
  );
}