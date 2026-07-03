'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { XCircle, RefreshCw, Home } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui';

function CancelContent() {
  const params = useSearchParams();
  const ref    = params.get('ref');

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="w-20 h-20 rounded-full bg-red-100 border-2 border-red-300 flex items-center justify-center mx-auto mb-6">
          <XCircle size={40} className="text-red-500" />
        </div>
        <h1 className="font-display text-display-md text-charcoal mb-2">PAYMENT CANCELLED</h1>
        <p className="text-stone text-sm mb-6">
          Your payment was cancelled and no charge was made.
          {ref && <><br /><span className="text-xs font-mono text-amber">Ref: {ref}</span></>}
        </p>
        <p className="text-stone text-sm mb-8">Your booking is still reserved for a short time. You can complete payment now or try a different payment method.</p>

        <div className="flex gap-3 justify-center flex-wrap">
          <Link href="/booking"><Button icon={<RefreshCw size={15} />}>Try Again</Button></Link>
          <Link href="/contact"><Button variant="outline">Contact Support</Button></Link>
          <Link href="/"><Button variant="stone" icon={<Home size={15} />}>Home</Button></Link>
        </div>
      </div>
    </div>
  );
}

export default function BookingCancelPage() {
  return <Suspense fallback={null}><CancelContent /></Suspense>;
}
