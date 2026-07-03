'use client';
import { useEffect, useState } from 'react';

function getNextSundayMidnight(): Date {
  const now  = new Date();
  const diff = ((7 - now.getDay()) % 7) || 7;
  const t    = new Date(now);
  t.setDate(now.getDate() + diff);
  t.setHours(23, 59, 59, 0);
  return t;
}

export default function CountdownTimer() {
  const [time, setTime] = useState({ h: 0, m: 0, s: 0 });

  useEffect(() => {
    const target = getNextSundayMidnight();
    const tick = () => {
      const diff = target.getTime() - Date.now();
      if (diff <= 0) return;
      setTime({
        h: Math.floor(diff / 3600000),
        m: Math.floor((diff % 3600000) / 60000),
        s: Math.floor((diff % 60000) / 1000),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="flex gap-3">
      {(['h', 'm', 's'] as const).map((unit, i) => (
        <div key={unit} className="text-center">
          <p className="font-display text-[30px] text-amber leading-none">{pad([time.h, time.m, time.s][i])}</p>
          <p className="text-[9px] uppercase tracking-widest text-stone/60 mt-0.5">{unit}</p>
        </div>
      ))}
    </div>
  );
}
