'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react';
import { authApi, extractError } from '@/lib/api';
import { Button, Input, Alert } from '@/components/ui';

export default function ForgotPasswordPage() {
  const [email,   setEmail]   = useState('');
  const [sent,    setSent]    = useState(false);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email) { setError('Please enter your email address'); return; }
    setLoading(true);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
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
            <h1 className="font-display text-display-sm text-cream tracking-wider">RESET PASSWORD</h1>
            <p className="text-stone text-xs mt-1">We'll send a reset link to your email</p>
          </div>

          <div className="p-6">
            {sent ? (
              <div className="text-center py-6">
                <div className="w-14 h-14 rounded-full bg-green-100 border-2 border-green-400 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle size={28} className="text-green-600" />
                </div>
                <h3 className="font-bold text-charcoal mb-2">Check your inbox</h3>
                <p className="text-stone text-sm mb-6">
                  If an account exists for <strong>{email}</strong>, you'll receive a reset link within a few minutes.
                </p>
                <p className="text-xs text-stone mb-4">Didn't receive it? Check your spam folder or try again.</p>
                <Button variant="outline" onClick={() => setSent(false)}>Try again</Button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                {error && <Alert variant="error">{error}</Alert>}
                <Input
                  label="Email Address"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  autoFocus
                />
                <Button type="submit" className="w-full" size="lg" loading={loading} icon={<Mail size={16} />}>
                  Send Reset Link
                </Button>
                <Link href="/auth/login" className="flex items-center justify-center gap-1.5 text-xs text-stone hover:text-amber transition-colors">
                  <ArrowLeft size={12} /> Back to sign in
                </Link>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
