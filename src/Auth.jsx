import { useState } from 'react';
import {
  signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile,
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db, google } from './firebase';

export default function Auth() {
  const [mode, setMode] = useState('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');

  const run = async (fn) => {
    setErr('');
    try { await fn(); } catch (e) { setErr(e.message.replace('Firebase: ', '')); }
  };

  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      if (mode === 'in') return signInWithEmailAndPassword(auth, email, pw);
      const c = await createUserWithEmailAndPassword(auth, email, pw);
      const n = name.trim() || email.split('@')[0];
      await updateProfile(c.user, { displayName: n });
      await setDoc(doc(db, 'users', c.user.uid), { name: n }, { merge: true });
    });
  };

  return (
    <div className="wrap auth">
      <h1 className="big">Gym Buddies</h1>
      <p className="mut">Log your workouts. See if you both showed up.</p>
      <button className="pri" onClick={() => run(() => signInWithPopup(auth, google))}>Continue with Google</button>
      <p className="mut center">or use email</p>
      <form onSubmit={submit} className="form">
        {mode === 'up' && <input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />}
        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input type="password" placeholder="Password (6+ characters)" value={pw} onChange={(e) => setPw(e.target.value)} required />
        <button className="ghost">{mode === 'in' ? 'Sign in' : 'Create account'}</button>
      </form>
      {err && <p className="err">{err}</p>}
      <button className="link" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
        {mode === 'in' ? 'New here? Create an account' : 'Have an account? Sign in'}
      </button>
    </div>
  );
}
