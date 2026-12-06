import { useState } from 'react';
import { iso, today, fmtDay } from './dates';
import { done, setsText } from './data';

function DayList({ label, ex, who }) {
  const logged = (ex || []).filter((e) => e.sets.some((s) => +s.r > 0));
  return (
    <div>
      <div className="who"><i className={`dot ${who}`} />{label}</div>
      {logged.length
        ? logged.map((e, i) => <div className="mut" key={i}>{e.name}: {setsText(e)}</div>)
        : <div className="mut">Nothing logged</div>}
    </div>
  );
}

export default function Calendar({ myDays, pDays, pname, hasPartner, date, setDate, logDay }) {
  const [month, setMonth] = useState(() => new Date());
  const y = month.getFullYear();
  const m = month.getMonth();
  const offset = (new Date(y, m, 1).getDay() + 6) % 7; // week starts Monday
  const count = new Date(y, m + 1, 0).getDate();

  let mine = 0, theirs = 0, both = 0;
  const cells = [];
  for (let i = 0; i < offset; i++) cells.push(<div key={'o' + i} />);
  for (let d = 1; d <= count; d++) {
    const k = iso(new Date(y, m, d));
    const a = done(myDays?.[k]);
    const b = done(pDays?.[k]);
    if (a) mine++;
    if (b) theirs++;
    if (a && b) both++;
    cells.push(
      <button key={k} onClick={() => setDate(k)}
        className={`cell${a && b ? ' both' : ''}${k === date ? ' sel' : ''}${k === today() ? ' today' : ''}`}>
        <span>{d}</span>
        <i className="dots">{a && <b className="dot me" />}{b && <b className="dot pe" />}</i>
      </button>
    );
  }

  return (
    <>
      <div className="stats">
        <div className="stat"><b>{mine}</b><span>You</span></div>
        <div className="stat"><b>{theirs}</b><span>{pname}</span></div>
        <div className="stat both"><b>{both}</b><span>Both</span></div>
      </div>

      <div className="card">
        <div className="row sp">
          <button className="ghost" aria-label="Previous month" onClick={() => setMonth(new Date(y, m - 1, 1))}>‹</button>
          <b>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</b>
          <button className="ghost" aria-label="Next month" onClick={() => setMonth(new Date(y, m + 1, 1))}>›</button>
        </div>
        <div className="grid">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => <div className="dow" key={i}>{x}</div>)}
          {cells}
        </div>
      </div>

      <div className="card">
        <h3>{fmtDay(date)}</h3>
        <DayList label="You" ex={myDays?.[date]} who="me" />
        {hasPartner
          ? <DayList label={pname} ex={pDays?.[date]} who="pe" />
          : <p className="mut">Your partner’s workouts will show here once they join.</p>}
        <button className="ghost" onClick={() => logDay(date)}>Log this day</button>
      </div>
    </>
  );
}
