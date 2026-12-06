import { useState } from 'react';
import { doc, setDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth, db } from './firebase';

const randomCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
};

export default function Pair({ user }) {
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const attach = (pairId) => setDoc(doc(db, 'users', user.uid), { pairId }, { merge: true });

  const create = async () => {
    setBusy(true); setErr('');
    try {
      const id = randomCode();
      await setDoc(doc(db, 'pairs', id), { members: [user.uid], createdAt: Date.now() });
      await attach(id);
    } catch (e) { setErr('Couldn’t create a code. Check your Firestore rules and try again.'); }
    setBusy(false);
  };

  const join = async () => {
    const id = code.trim().toUpperCase();
    if (!id) return;
    setBusy(true); setErr('');
    try {
      await updateDoc(doc(db, 'pairs', id), { members: arrayUnion(user.uid) });
      await attach(id);
    } catch (e) { setErr('That code didn’t work. Check it, or ask your partner for a new one.'); }
    setBusy(false);
  };

  return (
    <div className="wrap auth">
      <h1 className="big">Pair up</h1>
      <p className="mut">Link your account with your partner’s. Only the two of you can see each other’s workouts.</p>
      <div className="card">
        <h3>One of you: create a code</h3>
        <button className="pri" disabled={busy} onClick={create}>Create pair code</button>
      </div>
      <div className="card">
        <h3>The other: enter the code</h3>
        <div className="row">
          <input placeholder="ABC123" value={code} onChange={(e) => setCode(e.target.value)} maxLength={6} />
          <button className="ghost" disabled={busy} onClick={join}>Join</button>
        </div>
      </div>
      {err && <p className="err">{err}</p>}
      <button className="link" onClick={() => signOut(auth)}>Sign out</button>
    </div>
  );
}
