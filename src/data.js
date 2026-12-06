import { useEffect, useState } from 'react';
import { collection, onSnapshot, doc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';

export const GROUPS = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Glutes', 'Core', 'Other'];

const STARTER = [
  ['Lat pulldown', 'Back'], ['Seated cable row', 'Back'], ['Face pull', 'Shoulders'],
  ['Lateral raise', 'Shoulders'], ['Incline dumbbell press', 'Chest'], ['Chest fly', 'Chest'],
  ['Bicep curl', 'Arms'], ['Triceps extension', 'Arms'], ['Leg press', 'Legs'],
  ['Leg extension', 'Legs'], ['Seated leg curl', 'Legs'], ['Hip thrust', 'Glutes'],
  ['Romanian deadlift', 'Glutes'], ['Glute kickback', 'Glutes'], ['Plank', 'Core'],
];

// Live list of docs in a collection. Returns null until loaded (or if path is falsy).
export function useCollection(path) {
  const [data, setData] = useState(null);
  useEffect(() => {
    if (!path) { setData(null); return; }
    return onSnapshot(
      collection(db, path),
      (s) => setData(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (e) => console.error(path, e)
    );
  }, [path]);
  return data;
}

// [{id:'2026-12-05', ex:[...]}] -> { '2026-12-05': [...] }
export const toMap = (list) => (list ? Object.fromEntries(list.map((d) => [d.id, d.ex || []])) : null);

// A day counts as a workout once at least one set has reps logged.
export const done = (ex) => !!ex && ex.some((e) => e.sets.some((s) => +s.r > 0));

export const setsText = (e) =>
  e.sets.filter((s) => +s.r > 0).map((s) => `${s.w || 0}×${s.r}`).join(', ') + ' ' + e.unit;

export async function addStarterExercises(uid, existing) {
  const have = new Set(existing.map((e) => e.name));
  const batch = writeBatch(db);
  STARTER.filter(([n]) => !have.has(n)).forEach(([name, group]) => {
    const id = 's-' + name.toLowerCase().replace(/\W+/g, '-');
    batch.set(doc(db, 'users', uid, 'exercises', id), { name, group, unit: 'lbs' });
  });
  await batch.commit();
}
