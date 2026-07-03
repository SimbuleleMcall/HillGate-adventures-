'use client';
import { useEffect, useState } from 'react';
import { CalendarOff, Star, X, RefreshCw, User, Lock, Trophy } from 'lucide-react';
import { bookingApi, extractError } from '@/lib/api';
import { Booking } from '@/types';
import { useRequireAuth } from '@/hooks/useAuth';
import { useAuthStore } from '@/store';
import { Button, Badge, Card, StatCard, Input, Alert, EmptyState, Spinner, SectionHeader } from '@/components/ui';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { clsx } from 'clsx';

const STATUS_BADGE: Record<string, 'green' | 'amber' | 'red' | 'stone'> = {
  confirmed: 'green', pending: 'amber', cancelled: 'red', completed: 'stone',
  refunded: 'stone', no_show: 'red',
};

type DashTab = 'bookings' | 'profile' | 'security';

export default function DashboardPage() {
  const { isAuthenticated, isLoading: authLoading } = useRequireAuth();
  const { user, updateProfile } = useAuthStore();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [total,    setTotal]    = useState(0);
  const [loading,  setLoading]  = useState(true);
  const [tab,      setTab]      = useState<DashTab>('bookings');
  const [cancelling, setCancelling] = useState<string | null>(null);

  // Profile form state
  const [firstName, setFirstName] = useState('');
  const [lastName,  setLastName]  = useState('');
  const [phone,     setPhone]     = useState('');
  const [saving,    setSaving]    = useState(false);

  // Password form state
  const [currPw, setCurrPw] = useState('');
  const [newPw,  setNewPw]  = useState('');
  const [confPw, setConfPw] = useState('');
  const [pwErr,  setPwErr]  = useState('');
  const [pwSaving,setPwSaving] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    bookingApi.myBookings({ limit: 20 })
      .then(({ data }) => { setBookings(data.bookings); setTotal(data.total); })
      .catch(err => toast.error(extractError(err)))
      .finally(() => setLoading(false));
    if (user) { setFirstName(user.firstName); setLastName(user.lastName); setPhone(user.phone || ''); }
  }, [isAuthenticated]);

  const cancelBooking = async (id: string, ref: string) => {
    if (!confirm(`Cancel booking ${ref}? This cannot be undone.`)) return;
    setCancelling(id);
    try {
      await bookingApi.cancel(id, 'Customer request');
      setBookings(bs => bs.map(b => b.id === id ? { ...b, status: 'cancelled' } : b));
      toast.success('Booking cancelled. Refund will be processed within 3–5 business days.');
    } catch (err) { toast.error(extractError(err)); }
    finally { setCancelling(null); }
  };

  const saveProfile = async () => {
    setSaving(true);
    try {
      await updateProfile({ firstName, lastName, phone });
      toast.success('Profile updated successfully!');
    } catch (err) { toast.error(extractError(err)); }
    finally { setSaving(false); }
  };

  const changePassword = async () => {
    setPwErr('');
    if (newPw.length < 8) { setPwErr('Password must be at least 8 characters'); return; }
    if (newPw !== confPw) { setPwErr('Passwords do not match'); return; }
    setPwSaving(true);
    try {
      const { authApi } = await import('@/lib/api');
      await authApi.changePassword({ currentPassword: currPw, newPassword: newPw });
      toast.success('Password updated!');
      setCurrPw(''); setNewPw(''); setConfPw('');
    } catch (err) { setPwErr(extractError(err)); }
    finally { setPwSaving(false); }
  };

  if (authLoading || !isAuthenticated) return (
    <div className="min-h-[60vh] flex items-center justify-center"><Spinner size={32} /></div>
  );

  const initials = user ? (user.firstName[0] + (user.lastName?.[0] || '')).toUpperCase() : '?';
  const upcoming = bookings.filter(b => b.status === 'confirmed' || b.status === 'pending').length;
  const spent    = bookings.filter(b => b.status === 'confirmed' || b.status === 'completed').reduce((s, b) => s + (b.totalAmount || 0), 0);
  const loyaltyPts = user?.loyaltyPoints || Math.floor(spent / 5);

  return (
    <div className="min-h-screen bg-cream">
      {/* Dashboard Hero */}
      <div className="page-hero">
        <div className="page-hero-inner py-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-amber flex items-center justify-center font-display text-2xl text-white">
                {initials}
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest text-stone">Welcome back</p>
                <h1 className="font-display text-display-md text-cream leading-none">
                  {user?.firstName?.toUpperCase()} <span className="text-amber">{user?.lastName?.toUpperCase()}</span>
                </h1>
                <p className="text-stone text-xs mt-0.5">{user?.email}</p>
              </div>
            </div>
            <Button onClick={() => window.location.href = '/booking'} icon={<CalendarOff size={15} />}>
              New Booking
            </Button>
          </div>
        </div>
      </div>

      <div className="container py-8">
        {/* KPI Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard label="Total Bookings"  value={total}                            accentColor="amber"  />
          <StatCard label="Upcoming"        value={upcoming}                         accentColor="green"  />
          <StatCard label="Total Spent"     value={`R ${spent.toLocaleString()}`}    accentColor="forest" />
          <StatCard label="Loyalty Points"  value={`${loyaltyPts} pts`}             accentColor="amber"  />
        </div>

        {/* Tab navigation */}
        <div className="flex gap-0 border-b border-cream-dark mb-6">
          {([['bookings','Bookings'],['profile','Profile'],['security','Security']] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={clsx(
                'px-5 py-3 text-sm font-semibold border-b-2 transition-colors -mb-px',
                tab === key ? 'border-amber text-amber' : 'border-transparent text-stone hover:text-charcoal'
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {/* ── BOOKINGS TAB ── */}
        {tab === 'bookings' && (
          <div className="bg-white rounded-lg shadow-card border border-cream-dark overflow-hidden">
            <div className="p-4 border-b border-cream-dark flex justify-between items-center">
              <h3 className="font-bold text-charcoal text-sm">My Bookings</h3>
              <Button size="sm" variant="outline" icon={<RefreshCw size={12} />}
                onClick={() => bookingApi.myBookings().then(({ data }) => setBookings(data.bookings))}>
                Refresh
              </Button>
            </div>

            {loading ? (
              <div className="p-8 flex justify-center"><Spinner size={24} /></div>
            ) : bookings.length === 0 ? (
              <EmptyState
                icon={<CalendarOff size={36} />}
                title="No bookings yet"
                description="Your upcoming and past bookings will appear here"
                action={<Button onClick={() => window.location.href='/booking'}>Book Your First Adventure</Button>}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Activity</th>
                      <th>Date & Time</th>
                      <th>Guests</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map(b => (
                      <tr key={b.id}>
                        <td className="font-bold text-amber text-xs font-mono">{b.reference}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{b.activityIcon || '⭐'}</span>
                            <span className="text-sm font-semibold text-charcoal">{b.activityName}</span>
                          </div>
                        </td>
                        <td className="text-xs text-stone">
                          {b.slotDate ? format(new Date(b.slotDate), 'd MMM yyyy') : '—'}
                          <br />
                          <span className="text-[10px]">{b.startTime}</span>
                        </td>
                        <td className="text-sm">{b.guestCount}</td>
                        <td className="text-sm font-bold text-charcoal">R {(b.totalAmount || 0).toLocaleString()}</td>
                        <td><Badge variant={STATUS_BADGE[b.status] || 'stone'}>{b.status}</Badge></td>
                        <td>
                          <div className="flex gap-2">
                            {(b.status === 'confirmed' || b.status === 'pending') && (
                              <button
                                onClick={() => cancelBooking(b.id, b.reference)}
                                disabled={cancelling === b.id}
                                className="flex items-center gap-1 text-[11px] text-red-600 hover:text-red-800 font-semibold disabled:opacity-50"
                              >
                                {cancelling === b.id ? <Spinner size={12} /> : <X size={12} />} Cancel
                              </button>
                            )}
                            {b.status === 'completed' && (
                              <button
                                onClick={() => window.location.href = `/activities?review=${b.id}`}
                                className="flex items-center gap-1 text-[11px] text-amber hover:text-amber-dark font-semibold"
                              >
                                <Star size={12} /> Review
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── PROFILE TAB ── */}
        {tab === 'profile' && (
          <div className="max-w-xl">
            <Card hover={false} className="p-6">
              <h3 className="font-bold text-charcoal text-sm mb-5 flex items-center gap-2">
                <User size={15} className="text-amber" /> Profile Settings
              </h3>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <Input label="First Name" value={firstName} onChange={e => setFirstName(e.target.value)} />
                <Input label="Last Name"  value={lastName}  onChange={e => setLastName(e.target.value)}  />
              </div>
              <Input label="Email" value={user?.email || ''} disabled hint="Contact support to change your email" wrapperClass="mb-4" />
              <Input label="Phone" value={phone} onChange={e => setPhone(e.target.value)} wrapperClass="mb-5" />
              <div className="flex items-center gap-3 pt-3 border-t border-cream-dark">
                <div className="flex items-center gap-2">
                  <Trophy size={14} className="text-amber" />
                  <span className="text-xs text-stone">Loyalty Points:</span>
                  <span className="text-sm font-bold text-charcoal">{loyaltyPts} pts</span>
                </div>
                <Button className="ml-auto" loading={saving} onClick={saveProfile}>Save Changes</Button>
              </div>
            </Card>
          </div>
        )}

        {/* ── SECURITY TAB ── */}
        {tab === 'security' && (
          <div className="max-w-xl">
            <Card hover={false} className="p-6">
              <h3 className="font-bold text-charcoal text-sm mb-5 flex items-center gap-2">
                <Lock size={15} className="text-amber" /> Change Password
              </h3>
              {pwErr && <Alert variant="error" className="mb-4">{pwErr}</Alert>}
              <Input label="Current Password"    type="password" value={currPw} onChange={e => setCurrPw(e.target.value)} wrapperClass="mb-4" placeholder="Enter current password" />
              <Input label="New Password"        type="password" value={newPw}  onChange={e => setNewPw(e.target.value)}  wrapperClass="mb-4" placeholder="Min 8 characters" />
              <Input label="Confirm New Password"type="password" value={confPw} onChange={e => setConfPw(e.target.value)} wrapperClass="mb-5" placeholder="Repeat new password" />
              <Button loading={pwSaving} onClick={changePassword}>Update Password</Button>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
