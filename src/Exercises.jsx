import { useMemo, useState } from 'react';
import { collection, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from './firebase';
import { buildStats, categoriesOf, NO_CATEGORY } from './data';
import ConvertToKg from './ConvertToKg.jsx';

const NEW = '__new';

// Pass `group` to lock the category. Otherwise pick an existing category or type a new one.
export function NewExercise({ uid, groups = [], group: fixed, onCreated }) {
  const [name, setName] = useState('');
  const [sel, setSel] = useState(null);
  const [custom, setCustom] = useState('');
  const [unit, setUnit] = useState('lbs');

  const value = sel ?? groups[0] ?? NEW;
  const group = fixed || (value === NEW ? custom.trim() : value);

  const create = async () => {
    const n = name.trim();
    if (!n || !group) return;
    const ref = doc(collection(db, 'users', uid, 'exercises'));
    const ex = { name: n, group, unit };
    await setDoc(ref, ex);
    setName(''); setCustom('');
    onCreated?.({ id: ref.id, ...ex });
  };

  return (
    <div className="form">
      <input placeholder="Exercise name" value={name} onChange={(e) => setName(e.target.value)} />
      {!fixed && (
        <select value={value} onChange={(e) => setSel(e.target.value)} aria-label="Category">
          {groups.map((g) => <option key={g} value={g}>{g}</option>)}
          <option value={NEW}>New category…</option>
        </select>
      )}
      {!fixed && value === NEW && (
        <input placeholder="Category name (e.g. Arms)" value={custom} onChange={(e) => setCustom(e.target.value)} />
      )}
      <div className="row">
        <select value={unit} onChange={(e) => setUnit(e.target.value)} aria-label="Unit">
          <option>lbs</option><option>kg</option>
        </select>
        <button className="pri" onClick={create}>Create exercise</button>
      </div>
    </div>
  );
}

const bestText = (b) => (b.top.w > 0 ? `${b.top.w} ${b.unit} × ${b.top.r}` : `${b.top.r} reps`);

export default function Exercises({ uid, exercises, days, onOpen }) {
  const [adding, setAdding] = useState(null);
  const stats = useMemo(() => buildStats(days, exercises), [days, exercises]);
  const cats = categoriesOf(exercises);

  const remove = (d) => {
    if (window.confirm(`Delete ${d.name}? Your past logs of it stay.`)) {
      deleteDoc(doc(db, 'users', uid, 'exercises', d.id));
    }
  };

  return (
    <>
      <ConvertToKg uid={uid} />
      {cats.map((g) => {
        const list = exercises
          .filter((x) => (x.group || NO_CATEGORY) === g)
          .sort((a, b) => a.name.localeCompare(b.name));
        return (
          <details className="card cat" key={g} open>
            <summary><b>{g}</b><span className="mut">{list.length}</span></summary>
            {list.map((d) => {
              const b = stats[d.id]?.best;
              return (
                <div className="exrow" key={d.id}>
                  {b ? (
                    <button className="exopen" onClick={() => onOpen(d.id)}>
                      <span>{d.name}</span>
                      <span className="best">Max {bestText(b)} ›</span>
                    </button>
                  ) : (
                    <div className="exopen">
                      <span>{d.name}</span>
                      <span className="mut">No logs yet</span>
                    </div>
                  )}
                  <button className="x" aria-label={`Delete ${d.name}`} onClick={() => remove(d)}>✕</button>
                </div>
              );
            })}
            {adding === g
              ? <NewExercise uid={uid} group={g} onCreated={() => setAdding(null)} />
              : <button className="ghost" onClick={() => setAdding(g)}>Add to {g}</button>}
          </details>
        );
      })}

      <div className="card">
        <h3>{cats.length ? 'New exercise or category' : 'Create your first exercise'}</h3>
        <NewExercise uid={uid} groups={cats} />
      </div>
    </>
  );
}
