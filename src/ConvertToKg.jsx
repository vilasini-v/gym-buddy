import { useState } from 'react';
import { collection, getDocs, writeBatch } from 'firebase/firestore';
import { db } from './firebase';

const NAMES = ['lat pulldown', 'seated cable row'];
const LB_TO_KG = 0.45359237;
const toHalfKg = (lb) => Math.round(+lb * LB_TO_KG * 2) / 2;
const norm = (s) => String(s || '').trim().toLowerCase();
const isTarget = (name) => NAMES.includes(norm(name));

export default function ConvertToKg({ uid }) {
  const [msg, setMsg] = useState('');

  const run = async () => {
    setMsg('Converting…');
    try {
      const batch = writeBatch(db);
      let libCount = 0, logEntries = 0, dayCount = 0;

      const exSnap = await getDocs(collection(db, 'users', uid, 'exercises'));
      exSnap.forEach((d) => {
        const x = d.data();
        if (isTarget(x.name)) {
          batch.update(d.ref, { unit: 'kg' });
          libCount++;
        }
      });

      const daySnap = await getDocs(collection(db, 'users', uid, 'days'));
      daySnap.forEach((d) => {
        let changed = false;
        const ex = (d.data().ex || []).map((e) => {
          if (!isTarget(e.name)) return e;
          logEntries++;
          if (e.unit === 'kg') return e;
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
          batch.set(d.ref, { ex }, { merge: false });
          dayCount++;
        }
      });

      await batch.commit();
      setMsg(`Found ${libCount} library exercise(s) and ${logEntries} logged entr${logEntries === 1 ? 'y' : 'ies'}. Converted ${dayCount} day(s).`);
    } catch (e) {
      console.error(e);
      setMsg('Failed: ' + (e.message || 'unknown error') + ' (open F12 Console for details)');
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
