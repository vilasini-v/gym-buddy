import { useState } from 'react';
import { collection, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from './firebase';
import { GROUPS, addStarterExercises } from './data';

export function NewExercise({ uid, onCreated }) {
  const [name, setName] = useState('');
  const [group, setGroup] = useState(GROUPS[0]);
  const [unit, setUnit] = useState('lbs');

  const create = async () => {
    const n = name.trim();
    if (!n) return;
    const ref = doc(collection(db, 'users', uid, 'exercises'));
    const ex = { name: n, group, unit };
    await setDoc(ref, ex);
    setName('');
    onCreated?.({ id: ref.id, ...ex });
  };

  return (
    <div className="form">
      <input placeholder="Exercise name" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="row">
        <select value={group} onChange={(e) => setGroup(e.target.value)}>
          {GROUPS.map((g) => <option key={g}>{g}</option>)}
        </select>
        <select value={unit} onChange={(e) => setUnit(e.target.value)}>
          <option>lbs</option><option>kg</option>
        </select>
      </div>
      <button className="pri" onClick={create}>Create exercise</button>
    </div>
  );
}

export default function Exercises({ uid, exercises }) {
  const list = [...exercises].sort((a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name));
  return (
    <>
      <div className="card">
        <h3>My exercises</h3>
        {list.map((d) => (
          <div className="row sp" key={d.id}>
            <span>{d.name} <span className="mut">{d.group}, {d.unit}</span></span>
            <button className="x" aria-label={`Delete ${d.name}`} onClick={() => deleteDoc(doc(db, 'users', uid, 'exercises', d.id))}>✕</button>
          </div>
        ))}
        {!list.length && <p className="mut">No exercises yet.</p>}
        {!list.length && <button className="ghost" onClick={() => addStarterExercises(uid, exercises)}>Load starter exercises</button>}
      </div>
      <div className="card">
        <h3>New exercise</h3>
        <NewExercise uid={uid} />
      </div>
    </>
  );
}
