'use client';
import { useState } from 'react';
import { Tag, CheckCircle, XCircle } from 'lucide-react';
import { promoApi, extractError } from '@/lib/api';
import { useBookingStore } from '@/store/booking.store';
import { Button } from '@/components/ui';
import toast from 'react-hot-toast';

export default function PromoInput() {
  const { selectedActivity, guestCount, setPromo, clearPromo, promoApplied, promoCode } = useBookingStore();
  const [code,    setCode]    = useState('');
  const [loading, setLoading] = useState(false);

  const subtotal = (selectedActivity?.pricePerPerson || 0) * guestCount;

  const apply = async () => {
    if (!code.trim()) { toast.error('Enter a promo code'); return; }
    setLoading(true);
    try {
      const { data } = await promoApi.validate({ code: code.trim(), subtotal });
      const label = data.promo.type === 'percentage'
        ? `${data.promo.discountValue}% off`
        : `R${data.promo.discountValue} off`;
      setPromo(code.toUpperCase(), data.discount);
      toast.success(`Promo applied — ${label}!`);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  };

  const remove = () => { clearPromo(); setCode(''); };

  return (
    <div className="bg-cream rounded-md border border-cream-dark p-4">
      <p className="text-xs font-bold text-charcoal mb-2.5 flex items-center gap-1.5">
        <Tag size={12} className="text-amber" /> Promo Code
      </p>
      {promoApplied ? (
        <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-xs px-3 py-2">
          <CheckCircle size={13} className="text-green-600 flex-shrink-0" />
          <span className="text-xs text-green-700 font-semibold flex-1">{promoCode} applied!</span>
          <button onClick={remove} className="text-green-500 hover:text-red-500 transition-colors">
            <XCircle size={13} />
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            value={code}
            onChange={e => setCode(e.target.value.toUpperCase())}
            onKeyDown={e => e.key === 'Enter' && apply()}
            placeholder="e.g. FAMILYFUN"
            className="flex-1 input text-sm font-mono tracking-wider"
          />
          <Button size="sm" variant="outline" loading={loading} onClick={apply}>
            Apply
          </Button>
        </div>
      )}
    </div>
  );
}
