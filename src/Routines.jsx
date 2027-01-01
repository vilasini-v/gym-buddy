import { useState } from 'react';
import { collection, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from './firebase';
import { categoriesOf, NO_CATEGORY } from './data';

export default function Routines({ uid, routines, exercises, onStart }) {
  const [editing, setEditing] = useState(null); // { id, name, items }
  const [pick, setPick] = useState('');
  const cats = categoriesOf(exercises);

  const change = (fn) => setEditing((e) => ({ ...e, items: fn(e.items) }));
  const setField = (i, field, val) =>
    change((items) => items.map((it, j) => (j === i ? { ...it, [field]: val } : it)));
  const move = (i, d) =>
    change((items) => {
      const j = i + d;
      if (j < 0 || j >= items.length) return items;
      const next = [...items];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const removeItem = (i) => change((items) => items.filter((_, j) => j !== i));

  const addItem = (id) => {
    const x = exercises.find((d) => d.id === id);
    if (!x) return;
    change((items) => [
      ...items,
      { id: x.id, name: x.name, group: x.group || NO_CATEGORY, unit: x.unit, sets: '3', target: '10-12' },
    ]);
    setPick('');
  };

  const save = async () => {
    const name = editing.name.trim();
    if (!name || !editing.items.length) return;
    const ref = editing.id
      ? doc(db, 'users', uid, 'routines', editing.id)
      : doc(collection(db, 'users', uid, 'routines'));
    await setDoc(ref, { name, exercises: editing.items });
    setEditing(null);
  };

  const remove = (r) => {
    if (window.confirm(`Delete routine "${r.name}"?`)) {
      deleteDoc(doc(db, 'users', uid, 'routines', r.id));
    }
  };

  if (editing) {
    return (
      <div className="card">
        <h3>{editing.id ? 'Edit routine' : 'New routine'}</h3>
        <input placeholder="Routine name (e.g. Push)" value={editing.name}
          onChange={(e) => setEditing({ ...editing, name: e.target.value })} />

        <div className="ritems">
          {editing.items.map((it, i) => (
            <div className="ritem" key={it.id + i}>
              <div className="row sp">
                <b>{it.name}</b>
                <div className="row">
                  <button className="x" aria-label="Move up" onClick={() => move(i, -1)}>↑</button>
                  <button className="x" aria-label="Move down" onClick={() => move(i, 1)}>↓</button>
                  <button className="x" aria-label="Remove" onClick={() => removeItem(i)}>✕</button>
                </div>
              </div>
              <div className="row">
                <input type="number" inputMode="numeric" placeholder="sets" aria-label="Sets"
                  value={it.sets} onChange={(e) => setField(i, 'sets', e.target.value)} />
                <input placeholder="reps, e.g. 10-12" aria-label="Target reps"
                  value={it.target} onChange={(e) => setField(i, 'target', e.target.value)} />
              </div>
            </div>
          ))}
        </div>

        {cats.length > 0 && (
          <select value={pick} onChange={(e) => addItem(e.target.value)} className="spaced">
            <option value="">Add an exercise…</option>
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
        {!cats.length && <p className="mut spaced">Create some exercises first in the Exercises tab.</p>}

        <div className="row spaced">
          <button className="pri" onClick={save}>Save routine</button>
          <button className="ghost" onClick={() => setEditing(null)}>Cancel</button>
        </div>
      </div>
    );
  }

  return (
    <>
      <button className="pri full" onClick={() => setEditing({ id: null, name: '', items: [] })}>
        + New routine
      </button>

      {!routines.length && (
        <p className="mut spaced">
          No routines yet. Make one for each day, like Push, Pull, Legs and Glutes.
        </p>
      )}

      {routines.map((r) => {
        const list = r.exercises || [];
        return (
          <div className="card" key={r.id}>
            <div className="row sp">
              <b>{r.name}</b>
              <span className="mut">{list.length} exercises</span>
            </div>
            <p className="mut">{list.map((x) => x.name).join(' · ')}</p>
            <div className="row">
              <button className="pri" onClick={() => onStart(r)}>Start</button>
              <button className="ghost" onClick={() => setEditing({ id: r.id, name: r.name, items: list })}>Edit</button>
              <button className="x" aria-label={`Delete ${r.name}`} onClick={() => remove(r)}>✕</button>
            </div>
          </div>
        );
      })}
    </>
  );
}
