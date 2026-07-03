'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { authApi, extractError } from '@/lib/api';
import { Button } from '@/components/ui';
import Link from 'next/link';

function VerifyContent() {
  const params = useSearchParams();
  const router = useRouter();
  const token  = params.get('token');

  const [status,  setStatus]  = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) { setStatus('error'); setMessage('No verification token found.'); return; }
    authApi.verifyEmail(token)
      .then(() => { setStatus('success'); setTimeout(() => router.push('/auth/login?verified=1'), 3000); })
      .catch(err => { setStatus('error'); setMessage(extractError(err)); });
  }, [token]);

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <Link href="/" className="inline-flex flex-col items-center gap-2 mb-10">
          <div className="w-12 h-12 bg-charcoal rounded-sm flex items-center justify-center font-display text-xl text-amber tracking-widest">HG</div>
          <p className="font-display text-display-sm text-charcoal tracking-widest">HILL GATE</p>
        </Link>

        <div className="bg-white rounded-xl shadow-card-lg border border-cream-dark p-10">
          {status === 'loading' && (
            <>
              <Loader2 size={44} className="animate-spin text-amber mx-auto mb-5" />
              <h2 className="font-display text-display-sm text-charcoal mb-2">VERIFYING EMAIL</h2>
              <p className="text-stone text-sm">Please wait a moment…</p>
            </>
          )}
          {status === 'success' && (
            <>
              <div className="w-16 h-16 rounded-full bg-green-100 border-2 border-green-400 flex items-center justify-center mx-auto mb-5">
                <CheckCircle size={32} className="text-green-600" />
              </div>
              <h2 className="font-display text-display-sm text-charcoal mb-2">EMAIL VERIFIED!</h2>
              <p className="text-stone text-sm mb-6">Your email address has been confirmed. Redirecting you to sign in…</p>
              <Link href="/auth/login"><Button className="w-full">Go to Sign In</Button></Link>
            </>
          )}
          {status === 'error' && (
            <>
              <div className="w-16 h-16 rounded-full bg-red-100 border-2 border-red-300 flex items-center justify-center mx-auto mb-5">
                <XCircle size={32} className="text-red-500" />
              </div>
              <h2 className="font-display text-display-sm text-charcoal mb-2">VERIFICATION FAILED</h2>
              <p className="text-stone text-sm mb-2">{message || 'This verification link is invalid or has expired.'}</p>
              <p className="text-xs text-stone mb-6">Verification links expire after 24 hours. You can request a new one by signing in.</p>
              <div className="flex gap-3">
                <Link href="/auth/login" className="flex-1"><Button className="w-full">Sign In</Button></Link>
                <Link href="/contact"    className="flex-1"><Button variant="outline" className="w-full">Get Help</Button></Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-cream">
        <Loader2 size={32} className="animate-spin text-amber" />
      </div>
    }>
      <VerifyContent />
    </Suspense>
  );
}
