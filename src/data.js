import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';

export const REP_TARGET = 10; // hit this many reps on every set (3+ sets) and the app suggests adding weight
export const NO_CATEGORY = 'Uncategorized';

export const norm = (s) => String(s || '').trim().toLowerCase();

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

// Match a logged entry to an exercise in your library: by id first, then by name.
export const findExercise = (entry, exercises) =>
  exercises.find((x) => x.id === entry.id) ||
  exercises.find((x) => norm(x.name) === norm(entry.name)) ||
  null;

export const keyOf = (entry, exercises) => {
  const x = findExercise(entry, exercises);
  return x ? x.id : 'n:' + norm(entry.name);
};

// Categories come from your exercises in the cloud.
export const categoriesOf = (exercises) =>
  [...new Set(exercises.map((x) => x.group || NO_CATEGORY))].sort((a, b) => a.localeCompare(b));

// One stats object per exercise: { key, name, group, unit, sessions: [{date, unit, sets, top}], best }
// Name, category and unit come from the library. Logs that match nothing in the library
// (e.g. an exercise you deleted) still appear, using the name saved in the log.
export function buildStats(days, exercises) {
  const byKey = {};
  exercises.forEach((x) => {
    byKey[x.id] = { key: x.id, name: x.name, group: x.group || NO_CATEGORY, unit: x.unit, sessions: [], best: null };
  });
  Object.keys(days || {}).sort().forEach((date) => {
    (days[date] || []).forEach((e) => {
      const sets = e.sets.filter((s) => +s.r > 0);
      if (!sets.length) return;
      const key = keyOf(e, exercises);
      if (!byKey[key]) {
        byKey[key] = { key, name: e.name, group: NO_CATEGORY, unit: e.unit, sessions: [], best: null };
      }
      const top = sets.reduce((b, s) => (+s.w > b.w ? { w: +s.w, r: +s.r } : b), { w: -1, r: 0 });
      byKey[key].sessions.push({ date, unit: e.unit, sets, top });
    });
  });
  Object.values(byKey).forEach((st) => {
    st.best = st.sessions.reduce((b, s) => (!b || s.top.w > b.top.w ? s : b), null);
  });
  return byKey;
}

// Returns the weight to try next, or null. Works on a session.
export function nudge(e) {
  const sets = e.sets.filter((s) => +s.r > 0);
  if (sets.length < 3 || !sets.every((s) => +s.r >= REP_TARGET)) return null;
  const max = Math.max(...sets.map((s) => +s.w || 0));
  if (max <= 0) return null;
  return max + (e.unit === 'kg' ? 2.5 : 5);
}