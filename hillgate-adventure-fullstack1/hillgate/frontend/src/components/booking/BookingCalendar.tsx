'use client';
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { clsx } from 'clsx';

interface Props {
  selectedDate:    string | null;
  onSelect:        (date: string) => void;
  availableDates?: string[];
}

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS   = ['Su','Mo','Tu','We','Th','Fr','Sa'];

export default function BookingCalendar({ selectedDate, onSelect, availableDates = [] }: Props) {
  const today = new Date();
  const [year,  setYear]  = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  const changeMonth = (delta: number) => {
    let m = month + delta, y = year;
    if (m > 11) { m = 0;  y++; }
    if (m <  0) { m = 11; y--; }
    setMonth(m); setYear(y);
  };

  const toIso   = (d: number) => `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const isPast  = (d: number) => new Date(year, month, d) < new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const isToday = (d: number) => d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
  const hasSlots= (d: number) => availableDates.length === 0 || availableDates.includes(toIso(d));

  return (
    <div className="bg-cream rounded-md p-4 border border-cream-dark">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => changeMonth(-1)}
          className="w-7 h-7 rounded-full bg-white border border-cream-dark hover:border-amber hover:text-amber flex items-center justify-center transition-colors text-charcoal"
        >
          <ChevronLeft size={14} />
        </button>
        <p className="text-sm font-bold text-charcoal">{MONTHS[month]} {year}</p>
        <button
          onClick={() => changeMonth(1)}
          className="w-7 h-7 rounded-full bg-white border border-cream-dark hover:border-amber hover:text-amber flex items-center justify-center transition-colors text-charcoal"
        >
          <ChevronRight size={14} />
        </button>
      </div>

      {/* Day labels */}
      <div className="grid grid-cols-7 mb-2">
        {DAYS.map(d => (
          <div key={d} className="text-center text-[10px] font-bold text-stone uppercase tracking-wider py-1">{d}</div>
        ))}
      </div>

      {/* Days */}
      <div className="grid grid-cols-7 gap-1">
        {Array(new Date(year, month, 1).getDay()).fill(null).map((_, i) => <div key={`e${i}`} />)}
        {Array(new Date(year, month + 1, 0).getDate()).fill(null).map((_, i) => {
          const d   = i + 1;
          const iso = toIso(d);
          const past = isPast(d);
          const sel  = iso === selectedDate;
          const tod  = isToday(d);
          const avail= !past && hasSlots(d);
          return (
            <button
              key={d}
              disabled={past}
              onClick={() => !past && onSelect(iso)}
              className={clsx(
                'aspect-square flex flex-col items-center justify-center rounded-xs text-xs font-medium transition-all duration-150 relative',
                past  && 'text-stone/30 cursor-not-allowed',
                !past && !sel && 'hover:bg-amber/15 hover:text-amber cursor-pointer',
                tod   && !sel && 'font-bold text-amber',
                sel   && 'bg-amber text-white font-bold shadow-amber',
                !past && !sel && !tod && 'text-charcoal',
              )}
            >
              {d}
              {avail && !sel && !past && (
                <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-green-500" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
