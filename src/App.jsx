import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, onSnapshot, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { useCollection, toMap } from './data';
import { today } from './dates';
import Auth from './Auth.jsx';
import Pair from './Pair.jsx';
import Calendar from './Calendar.jsx';
import Workout from './Workout.jsx';
import Exercises from './Exercises.jsx';
import Progress from './Progress.jsx';
import Routines from './Routines.jsx';

export default function App() {
  const [user, setUser] = useState(undefined);
  useEffect(() => onAuthStateChanged(auth, setUser), []);
  if (user === undefined) return <p className="msg">Loading…</p>;
  if (!user) return <Auth />;
  return <Home user={user} />;
}

function Home({ user }) {
  const [profile, setProfile] = useState(undefined);
  useEffect(
    () => onSnapshot(doc(db, 'users', user.uid), (s) => setProfile(s.exists() ? s.data() : null)),
    [user.uid]
  );
  useEffect(() => {
    if (profile === null) {
      const name = user.displayName || (user.email || 'Me').split('@')[0];
      setDoc(doc(db, 'users', user.uid), { name }, { merge: true });
    }
  }, [profile, user]);

  if (!profile) return <p className="msg">Loading…</p>;
  if (!profile.pairId) return <Pair user={user} />;
  return <Main user={user} profile={profile} />;
}

function Main({ user, profile }) {
  const [tab, setTab] = useState('cal');
  const [date, setDate] = useState(today());
  const [progKey, setProgKey] = useState('');
  const [pending, setPending] = useState(null); // routine exercises waiting to be added to the workout
  const [pair, setPair] = useState(null);
  const [pname, setPname] = useState('Partner');

  useEffect(() => onSnapshot(doc(db, 'pairs', profile.pairId), (s) => setPair(s.data() || null)), [profile.pairId]);
  const partnerUid = pair?.members.find((m) => m !== user.uid) || null;

  useEffect(() => {
    if (!partnerUid) return;
    getDoc(doc(db, 'users', partnerUid)).then((s) => setPname(s.data()?.name || 'Partner')).catch(() => {});
  }, [partnerUid]);

  const myDays = toMap(useCollection(`users/${user.uid}/days`));
  const pDays = toMap(useCollection(partnerUid && `users/${partnerUid}/days`));
  const exercises = useCollection(`users/${user.uid}/exercises`);
  const routines = useCollection(`users/${user.uid}/routines`);

  const logDay = (k) => { setDate(k); setTab('work'); };
  const openProgress = (key) => { setProgKey(key); setTab('prog'); window.scrollTo(0, 0); };
  const startRoutine = (r) => {
    setPending(r.exercises || []);
    setDate(today());
    setTab('work');
    window.scrollTo(0, 0);
  };
  const tabs = [['cal', 'Calendar'], ['rt', 'Routines'], ['work', 'Workout'], ['prog', 'Progress'], ['ex', 'Exercises']];

  return (
    <div className="wrap">
      <header>
        <h1>Gym Buddies</h1>
        <button className="link" onClick={() => signOut(auth)}>Sign out</button>
      </header>

      {!partnerUid && (
        <div className="banner">
          Waiting for your partner. Share this code with them: <b className="code">{profile.pairId}</b>
        </div>
      )}

      {tab === 'cal' && (
        <Calendar myDays={myDays} pDays={pDays} pname={pname} hasPartner={!!partnerUid}
          date={date} setDate={setDate} logDay={logDay} />
      )}
      {tab === 'rt' && (
        <Routines uid={user.uid} routines={routines || []} exercises={exercises || []} onStart={startRoutine} />
      )}
      {tab === 'work' && (
        <Workout uid={user.uid} days={myDays} exercises={exercises || []} date={date} setDate={setDate}
          pending={pending} onPendingDone={() => setPending(null)} />
      )}
      {tab === 'prog' && <Progress days={myDays} exercises={exercises || []} selKey={progKey} onSelect={setProgKey} />}
      {tab === 'ex' && <Exercises uid={user.uid} exercises={exercises || []} days={myDays} onOpen={openProgress} />}

      <nav>
        {tabs.map(([k, label]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label}</button>
        ))}
      </nav>
    </div>
  );
}
