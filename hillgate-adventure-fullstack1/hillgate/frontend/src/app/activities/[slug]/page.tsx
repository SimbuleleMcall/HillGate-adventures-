'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Clock, Users, Star, ShieldCheck, CalendarPlus, ChevronLeft, CheckCircle } from 'lucide-react';
import { activityApi, extractError } from '@/lib/api';
import { Activity, Slot, Review } from '@/types';
import { Button, Badge, Stars, Skeleton, Alert, Card, SectionHeader } from '@/components/ui';
import { useBookingStore } from '@/store';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import Link from 'next/link';

export default function ActivityDetailPage() {
  const { slug }                  = useParams<{ slug: string }>();
  const router                    = useRouter();
  const { setActivity }           = useBookingStore();
  const [activity, setData]       = useState<Activity | null>(null);
  const [slots,    setSlots]      = useState<Slot[]>([]);
  const [reviews,  setReviews]    = useState<Review[]>([]);
  const [loading,  setLoading]    = useState(true);
  const [error,    setError]      = useState('');

  useEffect(() => {
    activityApi.get(slug)
      .then(({ data }) => {
        setData(data.activity);
        setSlots(data.slots);
        setReviews(data.reviews);
      })
      .catch(err => setError(extractError(err)))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleBook = () => {
    if (!activity) return;
    setActivity(activity);
    router.push('/booking');
  };

  if (loading) return (
    <div className="container py-12 space-y-6">
      <Skeleton className="h-72 rounded-lg" />
      <Skeleton className="h-48 rounded-lg" />
    </div>
  );
  if (error || !activity) return (
    <div className="container py-12">
      <Alert variant="error">{error || 'Activity not found'}</Alert>
      <Link href="/activities"><Button variant="stone" className="mt-4" icon={<ChevronLeft size={14} />}>Back to Activities</Button></Link>
    </div>
  );

  const CAT_COLORS: Record<string, string> = {
    thrill: 'from-forest-dark to-forest', nature: 'from-[#1A3A2A] to-[#2D5A3D]',
    team: 'from-charcoal-light to-charcoal', water: 'from-[#0F2A3A] to-[#1A4A5A]', food: 'from-[#2A1A0F] to-[#3A2A1A]',
  };
  const grad = CAT_COLORS[activity.category] || 'from-charcoal to-charcoal-light';

  return (
    <>
      {/* Hero */}
      <div className={`relative bg-gradient-to-br ${grad} overflow-hidden`}>
        <div className="absolute inset-0 stripe-bg opacity-60" />
        <div className="container py-14 relative z-10">
          <Link href="/activities" className="inline-flex items-center gap-1.5 text-stone/70 hover:text-amber text-xs mb-5 transition-colors">
            <ChevronLeft size={13} /> All Activities
          </Link>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Badge variant="amber">{activity.categoryLabel}</Badge>
                {activity.badgeText && <Badge variant="forest">{activity.badgeText}</Badge>}
              </div>
              <h1 className="font-display text-display-lg text-cream leading-none mb-4">{activity.name.toUpperCase()}</h1>
              <p className="text-cream/60 text-sm leading-7 mb-6 max-w-md">{activity.description}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
                {[
                  { icon: <Clock size={16} />, label: 'Duration', val: `${Math.floor(activity.durationMinutes/60)}h ${activity.durationMinutes%60 ? activity.durationMinutes%60+'m' : ''}` },
                  { icon: <Users size={16} />, label: 'Capacity', val: `Max ${activity.maxParticipants}` },
                  { icon: <Star  size={16} />, label: 'Rating',   val: `${activity.ratingAvg} ★` },
                  { icon: <ShieldCheck size={16} />, label: 'Min Age', val: `${activity.ageMinimum}+` },
                ].map(({ icon, label, val }) => (
                  <div key={label} className="bg-white/10 rounded-md p-3 text-center">
                    <div className="text-amber flex justify-center mb-1">{icon}</div>
                    <p className="font-bold text-cream text-sm">{val}</p>
                    <p className="text-[10px] text-stone uppercase tracking-wider">{label}</p>
                  </div>
                ))}
              </div>
              <Button size="lg" onClick={handleBook} icon={<CalendarPlus size={18} />}>
                Book Now — R {activity.pricePerPerson}/person
              </Button>
            </div>
            <div className="flex justify-center">
              <div className="w-48 h-48 bg-white/10 rounded-full flex items-center justify-center text-8xl">
                {activity.icon}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-10">
            {/* Upcoming Slots */}
            <section>
              <SectionHeader eyebrow="Availability" title="Upcoming Slots" />
              {slots.length === 0 ? (
                <Alert variant="info">No upcoming slots currently available. <Link href="/contact" className="underline font-semibold">Contact us</Link> to arrange a session.</Alert>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {slots.map(s => {
                    const avail = s.capacity - s.bookedCount;
                    const full  = avail <= 0;
                    return (
                      <button
                        key={s.id}
                        onClick={() => { if (!full) { useBookingStore.getState().setActivity(activity); useBookingStore.getState().setSlot(s); router.push('/booking?step=2'); } }}
                        disabled={full}
                        className={`p-4 rounded-md border text-left transition-all duration-200 ${full ? 'border-cream-dark bg-cream/60 opacity-60 cursor-not-allowed' : 'border-cream-dark hover:border-amber hover:bg-amber/5 cursor-pointer'}`}
                      >
                        <p className="text-sm font-bold text-charcoal">{format(new Date(s.slotDate), 'EEE, d MMM yyyy')}</p>
                        <p className="text-xs text-stone mt-1">{s.startTime} – {s.endTime}</p>
                        <div className="flex items-center justify-between mt-2">
                          <div className="w-20 h-1.5 bg-cream-dark rounded-full overflow-hidden">
                            <div className={`h-full rounded-full transition-all ${full ? 'bg-red-400' : 'bg-amber'}`} style={{ width: `${(s.bookedCount / s.capacity) * 100}%` }} />
                          </div>
                          <span className={`text-xs font-semibold ${full ? 'text-red-500' : 'text-green-600'}`}>
                            {full ? 'Full' : `${avail} spot${avail !== 1 ? 's' : ''} left`}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Reviews */}
            <section>
              <SectionHeader
                eyebrow="Guest Reviews"
                title="What People Say"
                subtitle={`${activity.reviewCount} verified review${activity.reviewCount !== 1 ? 's' : ''}`}
              />
              {reviews.length === 0 ? (
                <p className="text-stone text-sm">No reviews yet. Be the first to share your experience!</p>
              ) : (
                <div className="space-y-4">
                  {reviews.map(r => (
                    <Card key={r.id} hover={false} className="p-5">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-full bg-forest flex items-center justify-center text-xs font-bold text-cream">
                            {r.firstName?.[0]}{r.lastInitial}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-charcoal">{r.firstName} {r.lastInitial}.</p>
                            <div className="flex items-center gap-1.5">
                              <Stars rating={r.rating} size={11} />
                              {r.isVerified && <span className="text-[10px] text-green-600 flex items-center gap-0.5"><CheckCircle size={9} /> Verified</span>}
                            </div>
                          </div>
                        </div>
                        <span className="text-[10px] text-stone">{format(new Date(r.createdAt), 'MMM yyyy')}</span>
                      </div>
                      {r.title && <p className="text-sm font-semibold text-charcoal mb-1">{r.title}</p>}
                      <p className="text-xs text-stone leading-5">{r.comment}</p>
                      {r.adminReply && (
                        <div className="mt-3 pl-3 border-l-2 border-amber bg-amber/5 rounded-r-sm p-2">
                          <p className="text-[10px] font-bold text-amber uppercase tracking-wider mb-1">Hill Gate Response</p>
                          <p className="text-xs text-charcoal">{r.adminReply}</p>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Sidebar */}
          <div className="space-y-5">
            {/* Price card */}
            <div className="bg-charcoal rounded-lg p-6 sticky top-20">
              <p className="text-[10px] uppercase tracking-widest text-stone mb-1">Price per person</p>
              <p className="font-display text-display-lg text-amber leading-none mb-1">
                R {activity.pricePerPerson}
              </p>
              {activity.pricePerPerson === 0 && <p className="text-xs text-stone">Free — included with entry</p>}
              <div className="my-4 space-y-2 text-xs text-stone border-t border-white/10 pt-4">
                {[
                  'Safety equipment included',
                  'Professional guide',
                  'Free cancellation 48h prior',
                  'Small group guarantee',
                ].map(f => (
                  <div key={f} className="flex items-center gap-2">
                    <CheckCircle size={12} className="text-amber flex-shrink-0" />
                    <span>{f}</span>
                  </div>
                ))}
              </div>
              <Button className="w-full" size="lg" onClick={handleBook} icon={<CalendarPlus size={16} />}>
                Book This Activity
              </Button>
              <p className="text-center text-[10px] text-stone mt-3">
                + R 20 booking fee · Secure checkout
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
