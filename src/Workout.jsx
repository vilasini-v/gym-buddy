import { useEffect, useRef, useState } from 'react';
import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from './firebase';
import { addStarterExercises, setsText } from './data';
import { fmtDay } from './dates';
import { NewExercise } from './Exercises.jsx';

export default function Workout({ uid, days, exercises, date, setDate }) {
  const [ex, setEx] = useState(null);
  const timers = useRef({});
  const loaded = days !== null;

  // Load the chosen day once; after that this screen owns the edits.
  useEffect(() => {
    if (loaded) setEx(structuredClone(days[date] || []));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, loaded]);

  const persist = (next) => {
    setEx(next);
    const d = date;
    clearTimeout(timers.current[d]);
    timers.current[d] = setTimeout(() => {
      const ref = doc(db, 'users', uid, 'days', d);
      (next.length ? setDoc(ref, { ex: next }) : deleteDoc(ref)).catch(console.error);
    }, 500);
  };
  const edit = (fn) => { const next = structuredClone(ex); fn(next); persist(next); };

  const lastOf = (id) => {
    const keys = Object.keys(days || {}).filter((k) => k < date).sort().reverse();
    for (const k of keys) {
      const e = (days[k] || []).find((x) => x.id === id && x.sets.some((s) => +s.r > 0));
      if (e) return { k, e };
    }
    return null;
  };

  const addExercise = (d) => {
    const last = lastOf(d.id);
    const first = last?.e.sets.find((s) => +s.r > 0);
    edit((n) => n.push({ id: d.id, name: d.name, unit: d.unit, sets: [{ w: first?.w ?? '', r: first?.r ?? '' }] }));
  };

  if (ex === null) return <p className="msg">Loading…</p>;

  return (
    <>
      <div className="card row sp">
        <b>{fmtDay(date)}</b>
        <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
      </div>

      {ex.map((e, i) => {
        const last = lastOf(e.id);
        return (
          <div className="card" key={i}>
            <div className="row sp">
              <b>{e.name}</b>
              <button className="x" aria-label="Remove exercise" onClick={() => edit((n) => n.splice(i, 1))}>✕</button>
            </div>
            {last && <p className="mut">Last time: {setsText(last.e)} ({fmtDay(last.k)})</p>}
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
        {exercises.length ? (
          <select value="" onChange={(e) => {
            const d = exercises.find((x) => x.id === e.target.value);
            if (d) addExercise(d);
          }}>
            <option value="">Choose from my exercises…</option>
            {exercises.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.group})</option>)}
          </select>
        ) : (
          <button className="ghost" onClick={() => addStarterExercises(uid, exercises)}>Load starter exercises</button>
        )}
        <p className="mut spaced">Or create a new one:</p>
        <NewExercise uid={uid} onCreated={addExercise} />
      </div>
    </>
  );
}
