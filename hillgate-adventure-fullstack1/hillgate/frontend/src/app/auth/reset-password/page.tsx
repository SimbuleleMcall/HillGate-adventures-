'use client';
import { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Eye, EyeOff, CheckCircle, Loader2 } from 'lucide-react';
import { authApi, extractError } from '@/lib/api';
import { Button, Input, Alert } from '@/components/ui';
import Link from 'next/link';
import toast from 'react-hot-toast';

function ResetContent() {
  const params = useSearchParams();
  const router = useRouter();
  const token  = params.get('token') || '';

  const [password,  setPassword]  = useState('');
  const [confirm,   setConfirm]   = useState('');
  const [showPw,    setShowPw]    = useState(false);
  const [loading,   setLoading]   = useState(false);
  const [done,      setDone]      = useState(false);
  const [error,     setError]     = useState('');

  const pwStrength = (pw: string) => {
    let s = 0;
    if (pw.length >= 8) s++;
    if (/[A-Z]/.test(pw)) s++;
    if (/[0-9]/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    return s;
  };
  const strength      = pwStrength(password);
  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'][strength];
  const strengthColor = ['', 'bg-red-400', 'bg-amber', 'bg-amber-light', 'bg-green-500'][strength];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!token)              { setError('Invalid reset link. Please request a new one.'); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setLoading(true);
    try {
      await authApi.resetPassword(token, password);
      setDone(true);
      toast.success('Password reset! Please sign in with your new password.');
      setTimeout(() => router.push('/auth/login'), 2500);
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex flex-col items-center gap-2">
            <div className="w-12 h-12 bg-charcoal rounded-sm flex items-center justify-center font-display text-xl text-amber tracking-widest">HG</div>
            <p className="font-display text-display-sm text-charcoal tracking-widest">HILL GATE</p>
          </Link>
        </div>

        <div className="bg-white rounded-xl shadow-card-lg border border-cream-dark overflow-hidden">
          <div className="bg-charcoal px-6 py-5">
            <h1 className="font-display text-display-sm text-cream tracking-wider">NEW PASSWORD</h1>
            <p className="text-stone text-xs mt-1">Choose a strong password for your account</p>
          </div>

          <div className="p-6">
            {done ? (
              <div className="text-center py-4">
                <div className="w-14 h-14 rounded-full bg-green-100 border-2 border-green-400 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle size={28} className="text-green-600" />
                </div>
                <h3 className="font-bold text-charcoal mb-2">Password Updated!</h3>
                <p className="text-stone text-sm">Redirecting you to sign in…</p>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                {!token && (
                  <Alert variant="error">
                    This reset link is invalid or has expired.{' '}
                    <Link href="/auth/forgot-password" className="font-semibold underline">Request a new one</Link>.
                  </Alert>
                )}
                {error && <Alert variant="error">{error}</Alert>}

                <div className="flex flex-col gap-1">
                  <label className="label">New Password *</label>
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="Min 8 characters"
                      autoFocus
                      autoComplete="new-password"
                      className="input pr-10"
                    />
                    <button type="button" onClick={() => setShowPw(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-stone hover:text-amber transition-colors">
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {password && (
                    <div className="mt-1.5 space-y-1">
                      <div className="flex gap-1">
                        {[1,2,3,4].map(i => (
                          <div key={i} className={`flex-1 h-1 rounded-full transition-all ${i <= strength ? strengthColor : 'bg-cream-dark'}`} />
                        ))}
                      </div>
                      <p className={`text-[10px] font-semibold ${strength >= 3 ? 'text-green-600' : strength >= 2 ? 'text-amber' : 'text-red-500'}`}>
                        {strengthLabel}
                      </p>
                    </div>
                  )}
                </div>

                <Input
                  label="Confirm Password *"
                  type="password"
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  placeholder="Repeat your new password"
                  autoComplete="new-password"
                  error={confirm && confirm !== password ? 'Passwords do not match' : ''}
                />

                <Button type="submit" className="w-full" size="lg" loading={loading} disabled={!token}>
                  Reset Password
                </Button>

                <Link href="/auth/login" className="block text-center text-xs text-stone hover:text-amber transition-colors">
                  Back to sign in
                </Link>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-cream">
        <Loader2 size={32} className="animate-spin text-amber" />
      </div>
    }>
      <ResetContent />
    </Suspense>
  );
}
