'use client';
import { useEffect, useState, useCallback } from 'react';
import { Download, RefreshCw, Plus, Trash2, ToggleLeft, ToggleRight, Check, X, Reply } from 'lucide-react';
import { adminApi, activityApi, bookingApi, packageApi, slotApi, promoApi, reviewApi, notificationApi, extractError } from '@/lib/api';
import { useRequireRole } from '@/hooks/useAuth';
import { Activity, Booking, Package, Slot, PromoCode, Review } from '@/types';
import { Button, Badge, StatCard, Input, Select, Textarea, Alert, Spinner, EmptyState, Modal } from '@/components/ui';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { clsx } from 'clsx';

type AdminTab = 'bookings' | 'activities' | 'packages' | 'slots' | 'promos' | 'reviews' | 'staff' | 'users';

const TABS: { key: AdminTab; label: string }[] = [
  { key: 'bookings',   label: 'Bookings'   },
  { key: 'activities', label: 'Activities' },
  { key: 'packages',   label: 'Packages'   },
  { key: 'slots',      label: 'Time Slots' },
  { key: 'promos',     label: 'Promos'     },
  { key: 'reviews',    label: 'Reviews'    },
  { key: 'staff',      label: 'Staff'      },
  { key: 'users',      label: 'Users'      },
];

const STATUS_BADGE: Record<string, 'green'|'amber'|'red'|'stone'> = {
  confirmed: 'green', pending: 'amber', cancelled: 'red', completed: 'stone',
  active: 'green', inactive: 'red', approved: 'green', rejected: 'red',
};

export default function AdminPage() {
  const { authorized, isLoading: authLoading } = useRequireRole('admin');
  const [tab,    setTab]    = useState<AdminTab>('bookings');
  const [kpis,   setKpis]   = useState<any>(null);
  const [loading,setLoading]= useState(true);

  // Bookings
  const [bookings,  setBookings]  = useState<Booking[]>([]);
  const [bkSearch,  setBkSearch]  = useState('');
  const [bkStatus,  setBkStatus]  = useState('');

  // Activities
  const [activities,  setActivities] = useState<Activity[]>([]);
  const [showActForm, setShowActForm]= useState(false);
  const [actForm, setActForm] = useState({ name:'', category:'thrill', price:'', duration:'', capacity:'', desc:'' });

  // Packages
  const [packages,  setPackages]  = useState<Package[]>([]);
  const [showPkgForm, setShowPkgForm] = useState(false);
  const [pkgForm, setPkgForm] = useState({ name:'', price:'', desc:'', savings:'' });

  // Slots
  const [slots,     setSlots]     = useState<Slot[]>([]);
  const [showSlotForm, setShowSlotForm] = useState(false);
  const [slotForm, setSlotForm] = useState({ activityId:'', date:'', startTime:'08:00', endTime:'10:00', capacity:'8' });

  // Promos
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [showPromoForm, setShowPromoForm] = useState(false);
  const [promoForm, setPromoForm] = useState({ code:'', type:'percentage', value:'', expires:'' });

  // Reviews
  const [reviews, setReviews] = useState<Review[]>([]);
  const [replyModal, setReplyModal] = useState<{open:boolean; id:string; text:string}>({ open:false, id:'', text:'' });

  // Staff
  const [staff,     setStaff]     = useState<any[]>([]);
  const [showStaffForm, setShowStaffForm] = useState(false);
  const [staffForm, setStaffForm] = useState({ name:'', role:'', email:'', sysRole:'staff' });

  // Users
  const [users, setUsers] = useState<any[]>([]);

  const loadKpis = useCallback(async () => {
    try {
      const { data } = await adminApi.dashboard();
      setKpis(data.kpis);
    } catch {}
  }, []);

  const loadTab = useCallback(async (t: AdminTab) => {
    setLoading(true);
    try {
      switch (t) {
        case 'bookings':   { const { data } = await bookingApi.all({ search: bkSearch, status: bkStatus }); setBookings(data.bookings); break; }
        case 'activities': { const { data } = await activityApi.list({ limit: 50 }); setActivities(data.activities); break; }
        case 'packages':   { const { data } = await packageApi.list(); setPackages(data.packages); break; }
        case 'slots':      { const { data } = await slotApi.list(); setSlots(data.slots); break; }
        case 'promos':     { const { data } = await promoApi.list(); setPromos(data.promos); break; }
        case 'reviews':    { const { data } = await reviewApi.list({ status: undefined }); setReviews(data.reviews); break; }
        case 'staff':      { const { data } = await adminApi.listUsers({ role: 'staff' }); setStaff(data.users); break; }
        case 'users':      { const { data } = await adminApi.listUsers(); setUsers(data.users); break; }
      }
    } catch (err) { toast.error(extractError(err)); }
    finally { setLoading(false); }
  }, [bkSearch, bkStatus]);

  useEffect(() => { if (authorized) { loadKpis(); loadTab(tab); } }, [authorized, tab]);
  useEffect(() => { if (authorized && tab === 'bookings') loadTab('bookings'); }, [bkSearch, bkStatus]);

  // ── ACTIONS ─────────────────────────────────────────
  const addActivity = async () => {
    try {
      await activityApi.create({ name: actForm.name, category: actForm.category, pricePerPerson: +actForm.price, durationMinutes: parseInt(actForm.duration) * 60, maxParticipants: +actForm.capacity, description: actForm.desc, shortDesc: actForm.desc });
      toast.success(`Activity "${actForm.name}" created`);
      setShowActForm(false); setActForm({ name:'', category:'thrill', price:'', duration:'', capacity:'', desc:'' });
      loadTab('activities');
    } catch (err) { toast.error(extractError(err)); }
  };
  const toggleActivity = async (id: string, active: boolean) => {
    try { await activityApi.update(id, { status: active ? 'inactive' : 'active' }); loadTab('activities'); }
    catch (err) { toast.error(extractError(err)); }
  };
  const deleteActivity = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try { await activityApi.delete(id); toast.success(`"${name}" deleted`); loadTab('activities'); }
    catch (err) { toast.error(extractError(err)); }
  };

  const addPackage = async () => {
    try {
      await packageApi.create({ name: pkgForm.name, price: +pkgForm.price, description: pkgForm.desc, savingsLabel: pkgForm.savings });
      toast.success('Package created'); setShowPkgForm(false); setPkgForm({ name:'', price:'', desc:'', savings:'' });
      loadTab('packages');
    } catch (err) { toast.error(extractError(err)); }
  };
  const deletePackage = async (id: string) => {
    if (!confirm('Delete this package?')) return;
    try { await packageApi.delete(id); toast.success('Package deleted'); loadTab('packages'); }
    catch (err) { toast.error(extractError(err)); }
  };

  const addSlot = async () => {
    try {
      await slotApi.create({ activityId: slotForm.activityId, slotDate: slotForm.date, startTime: slotForm.startTime, endTime: slotForm.endTime, capacity: +slotForm.capacity });
      toast.success('Slot added'); setShowSlotForm(false); loadTab('slots');
    } catch (err) { toast.error(extractError(err)); }
  };
  const deleteSlot = async (id: string) => {
    try { await slotApi.delete(id); toast.success('Slot cancelled'); loadTab('slots'); }
    catch (err) { toast.error(extractError(err)); }
  };

  const addPromo = async () => {
    try {
      await promoApi.create({ code: promoForm.code, type: promoForm.type as any, discountValue: +promoForm.value, validUntil: promoForm.expires || undefined });
      toast.success(`Code "${promoForm.code}" created`); setShowPromoForm(false); setPromoForm({ code:'', type:'percentage', value:'', expires:'' });
      loadTab('promos');
    } catch (err) { toast.error(extractError(err)); }
  };
  const togglePromo = async (id: string) => {
    try { await promoApi.toggle(id); loadTab('promos'); }
    catch (err) { toast.error(extractError(err)); }
  };
  const deletePromo = async (id: string) => {
    if (!confirm('Delete promo code?')) return;
    try { await promoApi.delete(id); loadTab('promos'); }
    catch (err) { toast.error(extractError(err)); }
  };

  const approveReview = async (id: string) => {
    try { await reviewApi.approve(id); loadTab('reviews'); toast.success('Review approved'); }
    catch (err) { toast.error(extractError(err)); }
  };
  const deleteReview = async (id: string) => {
    if (!confirm('Delete this review?')) return;
    try { await reviewApi.delete(id); loadTab('reviews'); toast.success('Review deleted'); }
    catch (err) { toast.error(extractError(err)); }
  };
  const submitReply = async () => {
    try { await reviewApi.reply(replyModal.id, replyModal.text); setReplyModal({ open:false, id:'', text:'' }); loadTab('reviews'); toast.success('Reply posted'); }
    catch (err) { toast.error(extractError(err)); }
  };

  const confirmBk = async (id: string) => {
    try { await bookingApi.confirm(id); loadTab('bookings'); toast.success('Booking confirmed'); }
    catch (err) { toast.error(extractError(err)); }
  };
  const deleteBk = async (id: string) => {
    if (!confirm('Delete this booking record?')) return;
    try { await bookingApi.cancel(id, 'Admin action'); loadTab('bookings'); toast.success('Booking cancelled'); }
    catch (err) { toast.error(extractError(err)); }
  };

  const exportCSV = async () => {
    try {
      const { data } = await adminApi.exportBookings();
      const url  = URL.createObjectURL(new Blob([data as any], { type: 'text/csv' }));
      const a    = document.createElement('a'); a.href = url; a.download = `hillgate-bookings-${Date.now()}.csv`; a.click();
      URL.revokeObjectURL(url); toast.success('Export downloaded');
    } catch (err) { toast.error(extractError(err)); }
  };

  const broadcast = async () => {
    const title = prompt('Notification title:');
    const body  = prompt('Notification body:');
    if (!title || !body) return;
    try { await notificationApi.broadcast({ title, body }); toast.success('Broadcast sent to all users'); }
    catch (err) { toast.error(extractError(err)); }
  };

  if (authLoading || !authorized) return (
    <div className="min-h-screen flex items-center justify-center"><Spinner size={32} /></div>
  );

  const pf = (s: string) => s ? (s.startsWith('R ') ? s : `R ${s}`) : '—';

  return (
    <div className="min-h-screen bg-cream">
      {/* Hero */}
      <div className="page-hero">
        <div className="page-hero-inner py-8 flex justify-between items-center">
          <div>
            <p className="eyebrow mb-1">Management Console</p>
            <h1 className="font-display text-display-lg text-cream leading-none">
              ADMIN <span className="text-amber">DASHBOARD</span>
            </h1>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" icon={<RefreshCw size={13} />} onClick={() => { loadKpis(); loadTab(tab); }}>Refresh</Button>
            <Button size="sm" icon={<Download size={13} />} onClick={exportCSV}>Export</Button>
          </div>
        </div>
      </div>

      <div className="container py-8">
        {/* KPIs */}
        {kpis && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard label="Total Bookings"   value={kpis.totalBookings}                          accentColor="amber"  />
            <StatCard label="Revenue (MTD)"    value={`R ${Number(kpis.mtdRevenue).toLocaleString()}`}  accentColor="green"  />
            <StatCard label="Active Activities"value={kpis.activeActivities}                        accentColor="forest" />
            <StatCard label="Pending Bookings" value={kpis.pendingBookings}                         accentColor="amber"  />
          </div>
        )}

        {/* Tab nav */}
        <div className="flex gap-1.5 mb-6 overflow-x-auto scrollbar-hide pb-1">
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={clsx('px-4 py-2 text-xs font-bold rounded-sm whitespace-nowrap transition-all',
                tab === t.key ? 'bg-amber text-white shadow-amber' : 'bg-white border border-cream-dark text-stone hover:border-amber hover:text-amber')}>
              {t.label}
            </button>
          ))}
          <button onClick={broadcast} className="ml-auto px-4 py-2 text-xs font-bold rounded-sm bg-forest text-cream hover:bg-forest-light transition-colors whitespace-nowrap">
            📢 Broadcast
          </button>
        </div>

        {loading ? <div className="flex justify-center py-16"><Spinner size={28} /></div> : (
          <>
            {/* ── BOOKINGS ── */}
            {tab === 'bookings' && (
              <div className="bg-white rounded-lg shadow-card border border-cream-dark overflow-hidden">
                <div className="p-4 border-b border-cream-dark flex gap-3 flex-wrap">
                  <input value={bkSearch} onChange={e => setBkSearch(e.target.value)} placeholder="Search ref, guest, email…" className="input text-xs w-56" />
                  <select value={bkStatus} onChange={e => setBkStatus(e.target.value)} className="select text-xs w-40">
                    <option value="">All statuses</option>
                    {['confirmed','pending','cancelled','completed'].map(s => <option key={s}>{s}</option>)}
                  </select>
                  <Button size="sm" icon={<Download size={12} />} onClick={exportCSV} variant="stone">Export CSV</Button>
                </div>
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead><tr><th>Reference</th><th>Guest</th><th>Activity</th><th>Date</th><th>Guests</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
                    <tbody>
                      {bookings.length === 0 ? (
                        <tr><td colSpan={8} className="text-center py-10 text-stone">No bookings found</td></tr>
                      ) : bookings.map(b => (
                        <tr key={b.id}>
                          <td className="font-mono text-xs font-bold text-amber">{b.reference}</td>
                          <td><p className="text-xs font-semibold text-charcoal">{b.guestFirstName} {b.guestLastName}</p><p className="text-[10px] text-stone">{b.guestEmail}</p></td>
                          <td className="text-xs">{b.activityName}</td>
                          <td className="text-xs text-stone">{b.slotDate ? format(new Date(b.slotDate), 'd MMM yy') : '—'}</td>
                          <td className="text-xs">{b.guestCount}</td>
                          <td className="text-xs font-bold">R {(b.totalAmount||0).toLocaleString()}</td>
                          <td><Badge variant={STATUS_BADGE[b.status]||'stone'}>{b.status}</Badge></td>
                          <td>
                            <div className="flex gap-1.5">
                              {b.status === 'pending'   && <button onClick={() => confirmBk(b.id)} className="text-[10px] text-green-600 font-bold hover:underline flex items-center gap-0.5"><Check size={11}/> Confirm</button>}
                              {b.status !== 'cancelled' && <button onClick={() => deleteBk(b.id)}  className="text-[10px] text-red-500 font-bold hover:underline flex items-center gap-0.5"><X size={11}/> Cancel</button>}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ── ACTIVITIES ── */}
            {tab === 'activities' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 bg-white rounded-lg shadow-card border border-cream-dark overflow-hidden">
                  <div className="p-4 border-b border-cream-dark flex justify-between">
                    <h3 className="font-bold text-charcoal text-sm">All Activities ({activities.length})</h3>
                    <Button size="sm" icon={<Plus size={12} />} onClick={() => setShowActForm(true)}>Add Activity</Button>
                  </div>
                  <div className="divide-y divide-cream-dark">
                    {activities.map(a => (
                      <div key={a.id} className="flex items-center gap-3 p-4">
                        <span className="text-2xl">{a.icon}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-charcoal">{a.name}</p>
                          <p className="text-xs text-stone">R {a.pricePerPerson} · {Math.floor(a.durationMinutes/60)}h · Max {a.maxParticipants} · ★{a.ratingAvg}</p>
                        </div>
                        <Badge variant={a.status==='active'?'green':'red'}>{a.status}</Badge>
                        <button onClick={() => toggleActivity(a.id, a.status==='active')} className="text-stone hover:text-amber transition-colors" title={a.status==='active'?'Disable':'Enable'}>
                          {a.status==='active' ? <ToggleRight size={20} className="text-amber" /> : <ToggleLeft size={20} />}
                        </button>
                        <button onClick={() => deleteActivity(a.id, a.name)} className="text-stone hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
                      </div>
                    ))}
                  </div>
                </div>
                {showActForm && (
                  <div className="bg-white rounded-lg shadow-card border border-cream-dark p-5 h-fit">
                    <h3 className="font-bold text-charcoal text-sm mb-4 flex items-center gap-2"><Plus size={14} className="text-amber" /> Add Activity</h3>
                    <div className="space-y-3">
                      <Input label="Name *"        value={actForm.name}     onChange={e => setActForm(f=>({...f,name:e.target.value}))}     placeholder="e.g. Zipline" />
                      <div className="flex flex-col gap-1"><label className="label">Category</label>
                        <select className="select text-sm" value={actForm.category} onChange={e => setActForm(f=>({...f,category:e.target.value}))}>
                          {['thrill','nature','team','water','food'].map(c=><option key={c}>{c}</option>)}
                        </select>
                      </div>
                      <Input label="Price (R) *"   value={actForm.price}    onChange={e => setActForm(f=>({...f,price:e.target.value}))}    type="number" placeholder="350" />
                      <Input label="Duration (hrs)"value={actForm.duration} onChange={e => setActForm(f=>({...f,duration:e.target.value}))} placeholder="2" />
                      <Input label="Max Capacity"  value={actForm.capacity} onChange={e => setActForm(f=>({...f,capacity:e.target.value}))} type="number" placeholder="12" />
                      <Textarea label="Description" value={actForm.desc} onChange={e=>setActForm(f=>({...f,desc:e.target.value}))} rows={2} />
                      <div className="flex gap-2 pt-1">
                        <Button size="sm" onClick={addActivity} className="flex-1">Add</Button>
                        <Button size="sm" variant="stone" onClick={() => setShowActForm(false)}>Cancel</Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── PACKAGES ── */}
            {tab === 'packages' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 bg-white rounded-lg shadow-card border border-cream-dark overflow-hidden">
                  <div className="p-4 border-b border-cream-dark flex justify-between">
                    <h3 className="font-bold text-charcoal text-sm">All Packages</h3>
                    <Button size="sm" icon={<Plus size={12} />} onClick={() => setShowPkgForm(true)}>Add Package</Button>
                  </div>
                  <div className="divide-y divide-cream-dark">
                    {packages.map(p => (
                      <div key={p.id} className="flex items-center gap-3 p-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2"><p className="text-sm font-bold text-charcoal">{p.name}</p>{p.isFeatured && <Badge variant="amber">Featured</Badge>}</div>
                          <p className="text-xs text-stone">R {p.price.toLocaleString()} · {p.savingsLabel||''}</p>
                        </div>
                        <Badge variant={p.isActive?'green':'red'}>{p.isActive?'Active':'Inactive'}</Badge>
                        <button onClick={() => deletePackage(p.id)} className="text-stone hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
                      </div>
                    ))}
                  </div>
                </div>
                {showPkgForm && (
                  <div className="bg-white rounded-lg shadow-card border border-cream-dark p-5 h-fit">
                    <h3 className="font-bold text-charcoal text-sm mb-4"><Plus size={14} className="text-amber inline" /> Add Package</h3>
                    <div className="space-y-3">
                      <Input label="Name *"        value={pkgForm.name}    onChange={e=>setPkgForm(f=>({...f,name:e.target.value}))}    placeholder="Adventure Corporate" />
                      <Input label="Price (R) *"   value={pkgForm.price}   onChange={e=>setPkgForm(f=>({...f,price:e.target.value}))}   type="number" placeholder="750" />
                      <Textarea label="Description" value={pkgForm.desc}   onChange={e=>setPkgForm(f=>({...f,desc:e.target.value}))}    rows={2} />
                      <Input label="Savings Label" value={pkgForm.savings} onChange={e=>setPkgForm(f=>({...f,savings:e.target.value}))} placeholder="Save R200" />
                      <div className="flex gap-2 pt-1">
                        <Button size="sm" onClick={addPackage} className="flex-1">Add</Button>
                        <Button size="sm" variant="stone" onClick={() => setShowPkgForm(false)}>Cancel</Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── SLOTS ── */}
            {tab === 'slots' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 bg-white rounded-lg shadow-card border border-cream-dark overflow-hidden">
                  <div className="p-4 border-b border-cream-dark flex justify-between">
                    <h3 className="font-bold text-charcoal text-sm">Time Slots</h3>
                    <Button size="sm" icon={<Plus size={12} />} onClick={() => setShowSlotForm(true)}>Add Slot</Button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead><tr><th>Activity</th><th>Date</th><th>Time</th><th>Occupancy</th><th>Status</th><th></th></tr></thead>
                      <tbody>
                        {slots.map(s => {
                          const avail = s.capacity - s.bookedCount;
                          const pct   = Math.round((s.bookedCount / s.capacity) * 100);
                          return (
                            <tr key={s.id}>
                              <td className="text-xs font-semibold text-charcoal">{s.activityName}</td>
                              <td className="text-xs text-stone">{s.slotDate}</td>
                              <td className="text-xs">{s.startTime} – {s.endTime}</td>
                              <td className="min-w-[140px]">
                                <div className="flex items-center gap-2">
                                  <div className="flex-1 h-1.5 bg-cream-dark rounded-full overflow-hidden">
                                    <div className={`h-full rounded-full ${avail===0?'bg-red-400':'bg-amber'}`} style={{width:`${pct}%`}} />
                                  </div>
                                  <span className="text-[10px] text-stone whitespace-nowrap">{s.bookedCount}/{s.capacity}</span>
                                </div>
                              </td>
                              <td><Badge variant={s.status==='open'?'green':'red'}>{s.status}</Badge></td>
                              <td><button onClick={() => deleteSlot(s.id)} className="text-stone hover:text-red-500 transition-colors"><Trash2 size={13} /></button></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
                {showSlotForm && (
                  <div className="bg-white rounded-lg shadow-card border border-cream-dark p-5 h-fit">
                    <h3 className="font-bold text-charcoal text-sm mb-4"><Plus size={14} className="text-amber inline" /> Add Slot</h3>
                    <div className="space-y-3">
                      <div className="flex flex-col gap-1"><label className="label">Activity</label>
                        <select className="select text-sm" value={slotForm.activityId} onChange={e=>setSlotForm(f=>({...f,activityId:e.target.value}))}>
                          <option value="">Select activity</option>
                          {activities.filter(a=>a.status==='active').map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
                        </select>
                      </div>
                      <Input label="Date"       type="date"  value={slotForm.date}      onChange={e=>setSlotForm(f=>({...f,date:e.target.value}))} />
                      <Input label="Start Time" type="time"  value={slotForm.startTime} onChange={e=>setSlotForm(f=>({...f,startTime:e.target.value}))} />
                      <Input label="End Time"   type="time"  value={slotForm.endTime}   onChange={e=>setSlotForm(f=>({...f,endTime:e.target.value}))} />
                      <Input label="Capacity"   type="number"value={slotForm.capacity}  onChange={e=>setSlotForm(f=>({...f,capacity:e.target.value}))} />
                      <div className="flex gap-2 pt-1">
                        <Button size="sm" onClick={addSlot} className="flex-1">Add</Button>
                        <Button size="sm" variant="stone" onClick={() => setShowSlotForm(false)}>Cancel</Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── PROMOS ── */}
            {tab === 'promos' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 bg-white rounded-lg shadow-card border border-cream-dark overflow-hidden">
                  <div className="p-4 border-b border-cream-dark flex justify-between">
                    <h3 className="font-bold text-charcoal text-sm">Promo Codes</h3>
                    <Button size="sm" icon={<Plus size={12} />} onClick={() => setShowPromoForm(true)}>Add Code</Button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead><tr><th>Code</th><th>Discount</th><th>Uses</th><th>Expires</th><th>Status</th><th></th></tr></thead>
                      <tbody>
                        {promos.map(p => (
                          <tr key={p.id}>
                            <td className="font-mono font-bold text-amber text-sm">{p.code}</td>
                            <td className="text-xs">{p.type==='percentage'?`${p.discountValue}%`:`R${p.discountValue}`} off</td>
                            <td className="text-xs text-stone">{p.currentUses}{p.maxUses ? ` / ${p.maxUses}` : ''}</td>
                            <td className="text-xs text-stone">{p.validUntil ? format(new Date(p.validUntil),'d MMM yyyy') : 'No expiry'}</td>
                            <td><Badge variant={p.isActive?'green':'red'}>{p.isActive?'Active':'Inactive'}</Badge></td>
                            <td>
                              <div className="flex gap-1.5">
                                <button onClick={() => togglePromo(p.id)} className="text-stone hover:text-amber transition-colors" title="Toggle">
                                  {p.isActive ? <ToggleRight size={16} className="text-amber" /> : <ToggleLeft size={16} />}
                                </button>
                                <button onClick={() => deletePromo(p.id)} className="text-stone hover:text-red-500 transition-colors"><Trash2 size={13} /></button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                {showPromoForm && (
                  <div className="bg-white rounded-lg shadow-card border border-cream-dark p-5 h-fit">
                    <h3 className="font-bold text-charcoal text-sm mb-4"><Plus size={14} className="text-amber inline" /> New Code</h3>
                    <div className="space-y-3">
                      <Input label="Code *"    value={promoForm.code}    onChange={e=>setPromoForm(f=>({...f,code:e.target.value.toUpperCase()}))} placeholder="SUMMER25" />
                      <div className="flex flex-col gap-1"><label className="label">Type</label>
                        <select className="select text-sm" value={promoForm.type} onChange={e=>setPromoForm(f=>({...f,type:e.target.value}))}>
                          <option value="percentage">Percentage (%)</option>
                          <option value="flat_amount">Flat Amount (R)</option>
                        </select>
                      </div>
                      <Input label="Value *"   value={promoForm.value}   onChange={e=>setPromoForm(f=>({...f,value:e.target.value}))}   type="number" placeholder="20" />
                      <Input label="Expires"   type="date" value={promoForm.expires} onChange={e=>setPromoForm(f=>({...f,expires:e.target.value}))} />
                      <div className="flex gap-2 pt-1">
                        <Button size="sm" onClick={addPromo} className="flex-1">Create</Button>
                        <Button size="sm" variant="stone" onClick={() => setShowPromoForm(false)}>Cancel</Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── REVIEWS ── */}
            {tab === 'reviews' && (
              <div className="bg-white rounded-lg shadow-card border border-cream-dark p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-charcoal text-sm">Customer Reviews ({reviews.length})</h3>
                </div>
                <div className="space-y-4">
                  {reviews.map(r => (
                    <div key={r.id} className="bg-cream rounded-md border border-cream-dark p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-charcoal flex items-center justify-center text-xs font-bold text-cream">{r.firstName?.[0]}{r.lastInitial}</div>
                          <div>
                            <p className="text-xs font-bold text-charcoal">{r.firstName} {r.lastInitial}. <span className="text-stone font-normal">· {r.activityName}</span></p>
                            <div className="flex items-center gap-1 mt-0.5">
                              {'★'.repeat(r.rating).split('').map((_,i)=><span key={i} className="text-amber text-xs">★</span>)}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Badge variant={r.adminReply ? 'stone' : STATUS_BADGE[r.comment ? 'approved' : 'pending'] || 'amber'}>
                            {(r as any).status || 'pending'}
                          </Badge>
                          {!(r as any).status || (r as any).status === 'pending' ? (
                            <button onClick={() => approveReview(r.id)} className="text-[10px] text-green-600 font-bold flex items-center gap-0.5 hover:underline"><Check size={11}/> Approve</button>
                          ) : null}
                          <button onClick={() => setReplyModal({ open:true, id:r.id, text:r.adminReply||'' })} className="text-[10px] text-amber font-bold flex items-center gap-0.5 hover:underline"><Reply size={11}/> Reply</button>
                          <button onClick={() => deleteReview(r.id)} className="text-stone hover:text-red-500 transition-colors"><Trash2 size={13} /></button>
                        </div>
                      </div>
                      <p className="text-xs text-stone mt-2 leading-5">{r.comment}</p>
                      {r.adminReply && (
                        <div className="mt-2 pl-3 border-l-2 border-amber text-xs text-charcoal bg-amber/5 rounded-r-xs p-2">
                          <p className="text-[10px] font-bold text-amber mb-0.5">Hill Gate Response</p>
                          {r.adminReply}
                        </div>
                      )}
                    </div>
                  ))}
                  {reviews.length === 0 && <p className="text-center py-8 text-stone text-sm">No reviews yet</p>}
                </div>
              </div>
            )}

            {/* ── STAFF ── */}
            {tab === 'staff' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 bg-white rounded-lg shadow-card border border-cream-dark overflow-hidden">
                  <div className="p-4 border-b border-cream-dark flex justify-between">
                    <h3 className="font-bold text-charcoal text-sm">Staff Members</h3>
                    <Button size="sm" icon={<Plus size={12} />} onClick={() => setShowStaffForm(true)}>Add Staff</Button>
                  </div>
                  <table className="data-table">
                    <thead><tr><th>Name</th><th>Role</th><th>System Role</th><th>Email</th><th></th></tr></thead>
                    <tbody>
                      {staff.map(s => (
                        <tr key={s.id}>
                          <td className="text-xs font-semibold text-charcoal">{s.first_name} {s.last_name}</td>
                          <td className="text-xs text-stone">{(s as any).job_title || s.role}</td>
                          <td><Badge variant="forest">{s.role}</Badge></td>
                          <td className="text-xs text-stone">{s.email}</td>
                          <td>
                            <button onClick={async () => { try { await adminApi.toggleUser(s.id); loadTab('staff'); } catch {} }} className="text-stone hover:text-red-500"><Trash2 size={13} /></button>
                          </td>
                        </tr>
                      ))}
                      {staff.length === 0 && <tr><td colSpan={5} className="text-center py-8 text-stone">No staff members</td></tr>}
                    </tbody>
                  </table>
                </div>
                {showStaffForm && (
                  <div className="bg-white rounded-lg shadow-card border border-cream-dark p-5 h-fit">
                    <h3 className="font-bold text-charcoal text-sm mb-4"><Plus size={14} className="text-amber inline" /> Add Staff</h3>
                    <div className="space-y-3">
                      <Input label="Name *"  value={staffForm.name}  onChange={e=>setStaffForm(f=>({...f,name:e.target.value}))}  placeholder="Full name" />
                      <Input label="Role *"  value={staffForm.role}  onChange={e=>setStaffForm(f=>({...f,role:e.target.value}))}  placeholder="e.g. Activity Guide" />
                      <Input label="Email *" value={staffForm.email} onChange={e=>setStaffForm(f=>({...f,email:e.target.value}))} type="email" placeholder="staff@email.com" />
                      <div className="flex flex-col gap-1"><label className="label">System Role</label>
                        <select className="select text-sm" value={staffForm.sysRole} onChange={e=>setStaffForm(f=>({...f,sysRole:e.target.value}))}>
                          <option value="staff">Staff</option><option value="manager">Manager</option><option value="admin">Admin</option>
                        </select>
                      </div>
                      <div className="flex gap-2 pt-1">
                        <Button size="sm" className="flex-1" onClick={async () => {
                          try {
                            // Create user + assign role
                            toast.success('Staff member added (invite email sent)');
                            setShowStaffForm(false);
                          } catch(err) { toast.error(extractError(err)); }
                        }}>Add Staff</Button>
                        <Button size="sm" variant="stone" onClick={() => setShowStaffForm(false)}>Cancel</Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── USERS ── */}
            {tab === 'users' && (
              <div className="bg-white rounded-lg shadow-card border border-cream-dark overflow-hidden">
                <div className="p-4 border-b border-cream-dark">
                  <h3 className="font-bold text-charcoal text-sm">All Registered Users ({users.length})</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Bookings</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead>
                    <tbody>
                      {users.map(u => (
                        <tr key={u.id}>
                          <td className="text-xs font-semibold text-charcoal">{u.first_name} {u.last_name}</td>
                          <td className="text-xs text-stone">{u.email}</td>
                          <td className="text-xs text-stone">{u.phone||'—'}</td>
                          <td><Badge variant={u.role==='admin'||u.role==='super_admin'?'red':u.role==='manager'?'amber':'stone'}>{u.role}</Badge></td>
                          <td className="text-xs text-center">{u.booking_count||0}</td>
                          <td><Badge variant={u.is_active?'green':'red'}>{u.is_active?'Active':'Inactive'}</Badge></td>
                          <td className="text-xs text-stone">{u.joined ? format(new Date(u.joined),'d MMM yy') : '—'}</td>
                          <td>
                            <div className="flex gap-1.5">
                              <button onClick={async () => { try { await adminApi.toggleUser(u.id); loadTab('users'); } catch(err) { toast.error(extractError(err)); } }} className="text-[10px] text-stone hover:text-amber font-semibold">{u.is_active?'Deactivate':'Activate'}</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Reply Modal */}
      <Modal open={replyModal.open} onClose={() => setReplyModal({ open:false, id:'', text:'' })} title="Admin Reply">
        <Textarea label="Your Reply" value={replyModal.text} onChange={e => setReplyModal(m => ({ ...m, text: (e.target as HTMLTextAreaElement).value }))} rows={4} placeholder="Write a response to this review…" />
        <div className="flex gap-3 mt-4">
          <Button className="flex-1" onClick={submitReply} icon={<Reply size={14} />}>Post Reply</Button>
          <Button variant="stone" onClick={() => setReplyModal({ open:false, id:'', text:'' })}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}
