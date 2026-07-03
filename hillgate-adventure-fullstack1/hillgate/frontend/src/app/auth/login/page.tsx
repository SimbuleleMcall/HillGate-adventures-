'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { useAuthStore } from '@/store';
import { extractError } from '@/lib/api';
import { Button, Input, Alert } from '@/components/ui';
import { useRequireGuest } from '@/hooks/useAuth';
import toast from 'react-hot-toast';

export default function LoginPage() {
  useRequireGuest();
  const { login, isLoading } = useAuthStore();
  const router = useRouter();
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPw,   setShowPw]   = useState(false);
  const [error,    setError]    = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email || !password) { setError('Please enter your email and password'); return; }
    try {
      await login(email, password);
      toast.success('Welcome back!');
      router.push('/dashboard');
    } catch (err) {
      setError(extractError(err));
    }
  };

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex flex-col items-center gap-2">
            <div className="w-12 h-12 bg-charcoal rounded-sm flex items-center justify-center font-display text-xl text-amber tracking-widest">HG</div>
            <p className="font-display text-display-sm text-charcoal tracking-widest">HILL GATE</p>
            <p className="text-[10px] text-stone uppercase tracking-[0.3em]">Adventure</p>
          </Link>
        </div>

        <div className="bg-white rounded-xl shadow-card-lg border border-cream-dark overflow-hidden">
          {/* Header */}
          <div className="bg-charcoal px-6 py-5">
            <h1 className="font-display text-display-sm text-cream tracking-wider">SIGN IN</h1>
            <p className="text-stone text-xs mt-1">Welcome back to Hill Gate Adventure</p>
          </div>

          <form onSubmit={submit} className="p-6 space-y-4">
            {error && <Alert variant="error">{error}</Alert>}

            {/* Demo hint */}
            <div className="bg-amber/8 border border-amber/20 rounded-sm p-3 text-xs text-charcoal">
              <p className="font-bold text-amber mb-1">Demo credentials</p>
              <p>Admin: <code className="bg-cream px-1 rounded">admin@hga.co.za</code> / <code className="bg-cream px-1 rounded">admin123</code></p>
              <p className="mt-0.5">User: <code className="bg-cream px-1 rounded">user@hga.co.za</code> / <code className="bg-cream px-1 rounded">user123</code></p>
            </div>

            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="your@email.com"
              autoComplete="email"
              autoFocus
            />

            <div className="flex flex-col gap-1">
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="input pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone hover:text-amber transition-colors"
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <Link href="/auth/forgot-password" className="text-xs text-amber hover:underline">
                Forgot your password?
              </Link>
            </div>

            <Button type="submit" className="w-full" size="lg" loading={isLoading} icon={<LogIn size={16} />}>
              Sign In
            </Button>

            <p className="text-center text-xs text-stone">
              Don't have an account?{' '}
              <Link href="/auth/register" className="text-amber font-semibold hover:underline">
                Create one free
              </Link>
            </p>
          </form>
        </div>

        <p className="text-center text-[11px] text-stone mt-5">
          By signing in you agree to our{' '}
          <Link href="/terms" className="text-amber hover:underline">Terms of Service</Link>{' '}
          and{' '}
          <Link href="/privacy-policy" className="text-amber hover:underline">Privacy Policy</Link>
        </p>
      </div>
    </div>
  );
}
