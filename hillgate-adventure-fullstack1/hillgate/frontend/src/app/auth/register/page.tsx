'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserPlus, Eye, EyeOff, CheckCircle } from 'lucide-react';
import { useAuthStore } from '@/store';
import { extractError } from '@/lib/api';
import { Button, Input, Alert } from '@/components/ui';
import { useRequireGuest } from '@/hooks/useAuth';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  useRequireGuest();
  const { register, isLoading } = useAuthStore();
  const router = useRouter();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', password: '', confirm: '' });
  const [showPw, setShowPw] = useState(false);
  const [error,  setError]  = useState('');
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [k]: e.target.value }));

  const pwStrength = (pw: string) => {
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return score;
  };
  const strength = pwStrength(form.password);
  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'][strength];
  const strengthColor = ['', 'bg-red-400', 'bg-amber', 'bg-amber-light', 'bg-green-500'][strength];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.firstName || !form.lastName || !form.email || !form.phone || !form.password) {
      setError('All fields are required'); return;
    }
    if (form.password.length < 8) { setError('Password must be at least 8 characters'); return; }
    if (form.password !== form.confirm) { setError('Passwords do not match'); return; }
    try {
      await register({ firstName: form.firstName, lastName: form.lastName, email: form.email, phone: form.phone, password: form.password });
      toast.success('Account created! Welcome to Hill Gate Adventure.');
      router.push('/dashboard');
    } catch (err) {
      setError(extractError(err));
    }
  };

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex flex-col items-center gap-2">
            <div className="w-12 h-12 bg-charcoal rounded-sm flex items-center justify-center font-display text-xl text-amber tracking-widest">HG</div>
            <p className="font-display text-display-sm text-charcoal tracking-widest">HILL GATE</p>
            <p className="text-[10px] text-stone uppercase tracking-[0.3em]">Adventure</p>
          </Link>
        </div>

        <div className="bg-white rounded-xl shadow-card-lg border border-cream-dark overflow-hidden">
          <div className="bg-charcoal px-6 py-5">
            <h1 className="font-display text-display-sm text-cream tracking-wider">CREATE ACCOUNT</h1>
            <p className="text-stone text-xs mt-1">Join thousands of adventurers</p>
          </div>

          <form onSubmit={submit} className="p-6 space-y-4">
            {error && <Alert variant="error">{error}</Alert>}

            <div className="grid grid-cols-2 gap-3">
              <Input label="First Name *" value={form.firstName} onChange={set('firstName')} placeholder="First name" autoFocus />
              <Input label="Last Name *"  value={form.lastName}  onChange={set('lastName')}  placeholder="Last name"  />
            </div>
            <Input label="Email Address *" type="email" value={form.email} onChange={set('email')} placeholder="your@email.com" autoComplete="email" />
            <Input label="Phone Number *"  type="tel"   value={form.phone} onChange={set('phone')} placeholder="+27 80 000 0000" />

            <div className="flex flex-col gap-1">
              <label className="label">Password *</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={form.password}
                  onChange={set('password')}
                  placeholder="Min 8 characters"
                  autoComplete="new-password"
                  className="input pr-10"
                />
                <button type="button" onClick={() => setShowPw(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone hover:text-amber transition-colors">
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {form.password && (
                <div className="mt-1.5 space-y-1">
                  <div className="flex gap-1">
                    {[1,2,3,4].map(i => (
                      <div key={i} className={`flex-1 h-1 rounded-full transition-all ${i <= strength ? strengthColor : 'bg-cream-dark'}`} />
                    ))}
                  </div>
                  <p className={`text-[10px] font-semibold ${strength >= 3 ? 'text-green-600' : strength >= 2 ? 'text-amber' : 'text-red-500'}`}>{strengthLabel}</p>
                </div>
              )}
            </div>

            <Input label="Confirm Password *" type="password" value={form.confirm} onChange={set('confirm')} placeholder="Repeat password" autoComplete="new-password" />

            {/* Benefits */}
            <div className="bg-cream rounded-sm p-3 space-y-1.5">
              {['Free account — no credit card required','Manage all your bookings in one place','Earn loyalty points on every adventure'].map(b => (
                <div key={b} className="flex items-center gap-2 text-xs text-stone">
                  <CheckCircle size={12} className="text-amber flex-shrink-0" /> {b}
                </div>
              ))}
            </div>

            <Button type="submit" className="w-full" size="lg" loading={isLoading} icon={<UserPlus size={16} />}>
              Create Account
            </Button>

            <p className="text-center text-xs text-stone">
              Already have an account?{' '}
              <Link href="/auth/login" className="text-amber font-semibold hover:underline">Sign in</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
