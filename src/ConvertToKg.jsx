import { useState } from 'react';
import { collection, getDocs, writeBatch } from 'firebase/firestore';
import { db } from './firebase';

const NAMES = ['lat pulldown', 'seated cable row'];
const LB_TO_KG = 0.45359237;
const toHalfKg = (lb) => Math.round(+lb * LB_TO_KG * 2) / 2;
const isTarget = (name) => NAMES.includes(String(name || '').trim().toLowerCase());

// One-time converter. Safe to run twice: items already in kg are skipped.
export default function ConvertToKg({ uid }) {
  const [msg, setMsg] = useState('');

  const run = async () => {
    setMsg('Converting…');
    try {
      const batch = writeBatch(db);
      let exCount = 0, dayCount = 0;

      // 1) Library: switch the unit to kg
      const exSnap = await getDocs(collection(db, 'users', uid, 'exercises'));
      exSnap.forEach((d) => {
        const x = d.data();
        if (isTarget(x.name) && x.unit !== 'kg') {
          batch.update(d.ref, { unit: 'kg' });
          exCount++;
        }
      });

      // 2) Logs: convert every set's weight and the unit
      const daySnap = await getDocs(collection(db, 'users', uid, 'days'));
      daySnap.forEach((d) => {
        let changed = false;
        const ex = (d.data().ex || []).map((e) => {
          if (!isTarget(e.name) || e.unit === 'kg') return e;
          changed = true;
          return {
            ...e,
            unit: 'kg',
            sets: e.sets.map((s) => ({
              ...s,
              w: s.w === '' || s.w == null ? s.w : toHalfKg(s.w),
            })),
          };
        });
        if (changed) {
          batch.set(d.ref, { ex });
          dayCount++;
        }
      });

      await batch.commit();
      setMsg(`Done: ${exCount} exercise(s) and ${dayCount} workout day(s) converted.`);
    } catch (e) {
      console.error(e);
      setMsg('Something went wrong. Check the console (F12).');
    }
  };

  return (
    <div className="card">
      <h3>Convert to kg</h3>
      <p className="mut">Switches Lat pulldown and Seated cable row to kg, including past logs.</p>
      <button className="pri" onClick={run}>Convert now</button>
      {msg && <p className="mut spaced">{msg}</p>}
    </div>
  );
}
