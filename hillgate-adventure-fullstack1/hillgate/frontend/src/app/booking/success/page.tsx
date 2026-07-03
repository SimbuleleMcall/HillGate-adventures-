// ════════════════════════════════════════════════════════
// src/app/booking/success/page.tsx
// ════════════════════════════════════════════════════════
'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle, Download, LayoutDashboard, Home } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui';

function SuccessContent() {
  const params = useSearchParams();
  const ref    = params.get('ref') || 'HGA-2026-0000';

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="w-20 h-20 rounded-full bg-green-100 border-2 border-green-400 flex items-center justify-center mx-auto mb-6">
          <CheckCircle size={40} className="text-green-600" />
        </div>
        <h1 className="font-display text-display-md text-charcoal mb-2">PAYMENT CONFIRMED!</h1>
        <p className="text-stone text-sm mb-6">Your booking has been confirmed and a receipt has been sent to your email.</p>

        <div className="bg-white rounded-lg border-2 border-dashed border-amber p-6 mb-6">
          <p className="text-[10px] uppercase tracking-widest text-stone mb-1">Booking Reference</p>
          <p className="font-display text-display-md text-charcoal tracking-widest">{ref}</p>
          <p className="text-xs text-stone mt-2">Present this at the gate on arrival</p>
        </div>

        <div className="bg-charcoal rounded-lg p-5 mb-6 text-left space-y-2">
          {['Arrive 15 minutes before your session', 'Wear closed-toe shoes and comfortable clothing', 'Bring this reference (screenshot or email)', 'All safety equipment is provided on site'].map(t => (
            <div key={t} className="flex items-center gap-2 text-xs text-cream/70">
              <CheckCircle size={11} className="text-amber flex-shrink-0" /> {t}
            </div>
          ))}
        </div>

        <div className="flex gap-3 justify-center flex-wrap">
          <Link href="/dashboard"><Button icon={<LayoutDashboard size={15} />}>My Bookings</Button></Link>
          <Link href="/"><Button variant="stone" icon={<Home size={15} />}>Home</Button></Link>
        </div>
      </div>
    </div>
  );
}

export default function BookingSuccessPage() {
  return <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="animate-spin w-8 h-8 border-2 border-amber border-t-transparent rounded-full" /></div>}><SuccessContent /></Suspense>;
}
