import { useEffect, useMemo, useRef, useState } from 'react';
import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from './firebase';
import { setsText, nudge, keyOf, buildStats, categoriesOf, NO_CATEGORY, REP_TARGET } from './data';
import { fmtDay } from './dates';
import { NewExercise } from './Exercises.jsx';

export default function Workout({ uid, days, exercises, date, setDate, pending, onPendingDone }) {
  const [ex, setEx] = useState(null);
  const timers = useRef({});
  const loaded = days !== null;
  const stats = useMemo(() => buildStats(days, exercises), [days, exercises]);

  const persist = (next) => {
    setEx(next);
    const d = date;
    clearTimeout(timers.current[d]);
    timers.current[d] = setTimeout(() => {
      const ref = doc(db, 'users', uid, 'days', d);
      (next.length ? setDoc(ref, { ex: next }) : deleteDoc(ref)).catch(console.error);
    }, 500);
  };

  // Previous logged session of the same exercise, before the selected date.
  const lastOf = (entry) => {
    const prev = stats[keyOf(entry, exercises)]?.sessions.filter((s) => s.date < date);
    return prev && prev.length ? prev[prev.length - 1] : null;
  };

  // Load the chosen day once. If a routine was started, add its exercises that aren't already there.
  useEffect(() => {
    if (!loaded) return;
    const base = structuredClone(days[date] || []);
    let added = false;
    if (pending) {
      pending.forEach((r) => {
        if (base.some((e) => e.id === r.id)) return;
        const prev = lastOf(r);
        const w = prev?.sets[0]?.w ?? '';
        const n = Math.max(1, +r.sets || 3);
        base.push({
          id: r.id, name: r.name, unit: r.unit, group: r.group, target: r.target || '',
          sets: Array.from({ length: n }, () => ({ w, r: '' })),
        });
        added = true;
      });
    }
    setEx(base);
    if (added) persist(base);
    if (pending) onPendingDone?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, loaded]);

  const edit = (fn) => { const next = structuredClone(ex); fn(next); persist(next); };

  const addExercise = (d) => {
    const first = lastOf(d)?.sets[0];
    edit((n) => n.push({
      id: d.id, name: d.name, unit: d.unit, group: d.group,
      sets: [{ w: first?.w ?? '', r: first?.r ?? '' }],
    }));
  };

  if (ex === null) return <p className="msg">Loading…</p>;

  const cats = categoriesOf(exercises);

  return (
    <>
      <div className="card row sp">
        <b>{fmtDay(date)}</b>
        <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
      </div>

      {ex.map((e, i) => {
        const last = lastOf(e);
        return (
          <div className="card" key={i}>
            <div className="row sp">
              <b>{e.name}</b>
              <button className="x" aria-label="Remove exercise" onClick={() => edit((n) => n.splice(i, 1))}>✕</button>
            </div>
            {e.target && <p className="mut">Target: {e.sets.length} × {e.target} reps</p>}
            {last && <p className="mut">Last time: {setsText(last)} ({fmtDay(last.date)})</p>}
            {last && nudge(last) && (
              <p className="nudge">Every set hit {REP_TARGET}+ reps last time. Try {nudge(last)} {e.unit} today.</p>
            )}
            {e.sets.map((s, j) => (
              <div className="set" key={j}>
                <span className="n">{j + 1}</span>
                <input type="number" inputMode="decimal" placeholder={e.unit} value={s.w}
                  onChange={(ev) => edit((n) => { n[i].sets[j].w = ev.target.value; })} />
                <input type="number" inputMode="numeric" placeholder="reps" value={s.r}
                  onChange={(ev) => edit((n) => { n[i].sets[j].r = ev.target.value; })} />
                <button className="x" aria-label="Remove set" onClick={() => edit((n) => n[i].sets.splice(j, 1))}>−</button>
              </div>
            ))}
            <button className="ghost" onClick={() => edit((n) => {
              const p = n[i].sets[n[i].sets.length - 1] || {};
              n[i].sets.push({ w: p.w ?? '', r: p.r ?? '' });
            })}>Add set</button>
          </div>
        );
      })}

      <div className="card">
        <h3>Add an exercise</h3>
        {exercises.length > 0 && (
          <select value="" onChange={(e) => {
            const d = exercises.find((x) => x.id === e.target.value);
            if (d) addExercise(d);
          }}>
            <option value="">Choose from my exercises…</option>
            {cats.map((g) => (
              <optgroup key={g} label={g}>
                {exercises
                  .filter((d) => (d.group || NO_CATEGORY) === g)
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </optgroup>
            ))}
          </select>
        )}
        <p className="mut spaced">{exercises.length ? 'Or create a new one:' : 'Create your first exercise:'}</p>
        <NewExercise uid={uid} groups={cats} onCreated={addExercise} />
      </div>
    </>
  );
}
