'use client';
import { ShieldCheck } from 'lucide-react';
import { useBookingStore } from '@/store/booking.store';
import { format } from 'date-fns';

export default function OrderSummary() {
  const {
    selectedActivity, selectedSlot, selectedDate,
    guestCount, promoApplied, discountAmount, calcTotal,
  } = useBookingStore();
  const { subtotal, discount, fee, total } = calcTotal();

  const fmtDate = (d: string) => {
    try { return format(new Date(d), 'EEE d MMM yyyy'); } catch { return d; }
  };

  return (
    <div className="bg-cream rounded-md border border-cream-dark p-5">
      <h3 className="text-sm font-bold text-charcoal mb-4 pb-3 border-b border-cream-dark">
        Booking Summary
      </h3>

      <div className="space-y-2.5 text-xs">
        <Row label="Activity"
          value={selectedActivity?.name ?? <span className="text-stone/50 italic">Not selected</span>}
        />
        <Row label="Date"
          value={selectedDate ? fmtDate(selectedDate) : <span className="text-stone/50 italic">Not selected</span>}
        />
        <Row label="Time"
          value={selectedSlot
            ? `${selectedSlot.startTime} – ${selectedSlot.endTime}`
            : <span className="text-stone/50 italic">Not selected</span>}
        />
        <Row label="Guests"     value={guestCount} />
        <Row label="Unit price" value={selectedActivity ? `R ${selectedActivity.pricePerPerson} × ${guestCount}` : '—'} />
        <Row label="Subtotal"   value={selectedActivity ? `R ${subtotal.toFixed(2)}` : '—'} />

        {promoApplied && discount > 0 && (
          <div className="flex justify-between text-green-700 font-semibold">
            <span>Promo discount</span>
            <span>−R {discount.toFixed(2)}</span>
          </div>
        )}

        <Row label="Booking fee" value={`R ${fee.toFixed(2)}`} />
      </div>

      <div className="mt-3 pt-3 border-t border-cream-dark flex justify-between items-center">
        <span className="text-sm font-bold text-charcoal">Total Due</span>
        <span className="font-display text-display-sm text-amber">
          {selectedActivity ? `R ${total.toFixed(2)}` : 'R 0'}
        </span>
      </div>

      <div className="mt-4 flex items-start gap-2 bg-green-50 border border-green-200 rounded-xs p-2.5 text-[11px] text-green-700">
        <ShieldCheck size={12} className="flex-shrink-0 mt-0.5" />
        Free cancellation up to 48 hours before your session.
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between">
      <span className="text-stone">{label}</span>
      <span className="font-semibold text-charcoal">{value}</span>
    </div>
  );
}
