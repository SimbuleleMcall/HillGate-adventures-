'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronRight, Star } from 'lucide-react';
import { activityApi, packageApi, reviewApi } from '@/lib/api';
import { Activity, Package, Review } from '@/types';
import { Button, Card, Stars, SectionHeader, Skeleton } from '@/components/ui';
import ActivityCard from '@/components/activities/ActivityCard';
import PackageCard from '@/components/packages/PackageCard';
import CountdownTimer from '@/components/home/CountdownTimer';
import { format } from 'date-fns';

export default function HomePage() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [packages,   setPackages]   = useState<Package[]>([]);
  const [reviews,    setReviews]    = useState<Review[]>([]);
  const [loading,    setLoading]    = useState(true);

  useEffect(() => {
    Promise.all([
      activityApi.list({ featured: true, limit: 4 }),
      packageApi.list(),
      reviewApi.list({ status: 'approved' }),
    ]).then(([a, p, r]) => {
      setActivities(a.data.activities);
      setPackages(p.data.packages.slice(0, 3));
      setReviews(r.data.reviews.slice(0, 6));
    }).finally(() => setLoading(false));
  }, []);

  return (
    <>
      {/* ── HERO ─────────────────────────────────────── */}
      <section className="relative min-h-[520px] flex items-center bg-charcoal overflow-hidden">
        <div className="absolute inset-0 stripe-bg" />
        <div className="absolute inset-0 bg-gradient-to-r from-charcoal via-charcoal/85 to-charcoal/30" />
        <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-forest/20 [clip-path:polygon(18%_0,100%_0,100%_100%,0%_100%)]" />
        <div className="container relative z-10 py-16">
          <div className="max-w-2xl">
            <p className="eyebrow mb-3">KwaZulu-Natal's Premier Adventure Destination</p>
            <h1 className="font-display text-display-xl text-cream leading-none mb-4">
              ADVENTURE<br />
              <span className="text-amber">ENERGY</span><br />
              + MEMORIES
            </h1>
            <p className="text-cream/60 text-sm leading-7 max-w-md mb-8">
              From quad biking through rugged trails to peaceful river boat rides — unforgettable experiences for families, groups, and corporate teams.
            </p>
            <div className="flex gap-3 flex-wrap">
              <Link href="/booking">
                <Button size="lg" iconRight={<ArrowRight size={17} />}>Book an Activity</Button>
              </Link>
              <Link href="/packages">
                <Button size="lg" variant="ghost">View Packages</Button>
              </Link>
            </div>
            <div className="flex gap-8 mt-10">
              {[['9+','Activities'], ['5K+','Happy Guests'], ['4.8★','Rating']].map(([num, lbl]) => (
                <div key={lbl}>
                  <p className="font-display text-[28px] text-amber leading-none">{num}</p>
                  <p className="text-[10px] uppercase tracking-widest text-stone mt-0.5">{lbl}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── SEARCH WIDGET ────────────────────────────── */}
      <div className="container -mt-8 relative z-10">
        <div className="bg-white rounded-lg shadow-card-lg p-6">
          <div className="flex gap-4 border-b border-cream-dark pb-3 mb-5">
            {['Activities', 'Packages', 'Corporate Events'].map((t, i) => (
              <button key={t} className={`text-xs font-bold pb-1 border-b-2 transition-colors ${i === 0 ? 'text-amber border-amber' : 'text-stone border-transparent hover:text-charcoal'}`}>
                {t}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <div className="flex flex-col gap-1">
              <label className="label">Activity</label>
              <select className="select">
                <option>Any activity</option>
                {activities.map(a => <option key={a.id}>{a.name}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="label">Date</label>
              <input type="date" className="input" defaultValue={new Date().toISOString().split('T')[0]} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="label">Guests</label>
              <select className="select">
                {['1 person','2 people','3–5 people','6–10 people','10+ people'].map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
            <Link href="/activities">
              <Button className="w-full" iconRight={<ArrowRight size={15} />}>Find Adventures</Button>
            </Link>
          </div>
        </div>
      </div>

      {/* ── FEATURED ACTIVITIES ──────────────────────── */}
      <section className="py-16">
        <div className="container">
          <SectionHeader
            eyebrow="Explore"
            title="Featured Activities"
            subtitle="Book your next adventure below"
            action={
              <Link href="/activities">
                <Button variant="outline" size="sm" iconRight={<ChevronRight size={14} />}>View all</Button>
              </Link>
            }
          />
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-72 rounded-lg" />)}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {activities.map(a => <ActivityCard key={a.id} activity={a} />)}
            </div>
          )}
        </div>
      </section>

      {/* ── PROMO BANNER ─────────────────────────────── */}
      <section className="pb-14">
        <div className="container">
          <div className="relative bg-charcoal rounded-xl overflow-hidden p-8 md:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="absolute inset-0 stripe-bg opacity-60" />
            <div className="absolute right-0 top-0 w-1/3 h-full bg-amber/6 [clip-path:polygon(30%_0,100%_0,100%_100%,0%_100%)]" />
            <div className="relative">
              <p className="eyebrow mb-2">Limited Time Offer</p>
              <h3 className="font-display text-display-md text-cream leading-tight">
                FAMILY WEEKEND SPECIAL<br />
                <span className="text-amber">SAVE UP TO 30%</span>
              </h3>
              <p className="text-stone text-sm mt-2 max-w-sm">
                Book any family package this weekend and get a complimentary food voucher worth R150.
                Use code <strong className="text-amber font-mono tracking-wider">FAMILYFUN</strong> at checkout.
              </p>
            </div>
            <div className="relative flex flex-col items-start md:items-end gap-4">
              <CountdownTimer />
              <Link href="/booking">
                <Button size="lg">Claim Offer</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── PACKAGES ─────────────────────────────────── */}
      <section className="py-16 bg-white">
        <div className="container">
          <SectionHeader
            eyebrow="Bundles & Deals"
            title="Popular Packages"
            subtitle="Curated bundles for best value"
            action={
              <Link href="/packages">
                <Button variant="outline" size="sm" iconRight={<ChevronRight size={14} />}>All packages</Button>
              </Link>
            }
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {loading
              ? Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-96 rounded-lg" />)
              : packages.map(p => <PackageCard key={p.id} pkg={p} />)
            }
          </div>
        </div>
      </section>

      {/* ── REVIEWS ──────────────────────────────────── */}
      <section className="py-16">
        <div className="container">
          <SectionHeader
            eyebrow="Social Proof"
            title="What Guests Say"
            subtitle="Real reviews from real adventurers"
            action={
              <div className="flex items-center gap-2">
                <Stars rating={4.8} />
                <span className="text-sm font-semibold text-charcoal">4.8</span>
                <span className="text-xs text-stone">(312 reviews)</span>
              </div>
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {loading
              ? Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-48 rounded-lg" />)
              : reviews.map(r => <ReviewCard key={r.id} review={r} />)
            }
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ────────────────────────────────── */}
      <section className="bg-forest py-14">
        <div className="container text-center">
          <p className="eyebrow mb-3">Ready to Go?</p>
          <h2 className="font-display text-display-lg text-cream mb-4">START YOUR ADVENTURE TODAY</h2>
          <p className="text-cream/50 text-sm mb-8 max-w-md mx-auto">
            Join over 5,000 guests who have experienced the thrill and beauty of Hill Gate Adventure.
          </p>
          <div className="flex gap-3 justify-center flex-wrap">
            <Link href="/booking"><Button size="lg" iconRight={<ArrowRight size={17} />}>Book Now</Button></Link>
            <Link href="/contact"><Button size="lg" variant="ghost">Contact Us</Button></Link>
          </div>
        </div>
      </section>
    </>
  );
}

// ── Inline review card ────────────────────────────────
const AVATAR_COLORS = ['#1A3A2A','#C8842A','#8A8070','#0F1A14','#2D5A3D','#9A6118'];

function ReviewCard({ review }: { review: Review }) {
  const initials = ((review.firstName?.[0] || '?') + (review.lastInitial || '')).toUpperCase();
  const bg = AVATAR_COLORS[initials.charCodeAt(0) % AVATAR_COLORS.length];
  return (
    <Card hover={false} className="p-5">
      <div className="flex items-center gap-3 mb-3">
        <div style={{ background: bg }} className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-charcoal truncate">{review.firstName} {review.lastInitial}.</p>
          <p className="text-[10px] text-stone">{format(new Date(review.createdAt), 'MMM yyyy')}</p>
        </div>
        <Stars rating={review.rating} size={12} />
      </div>
      <p className="text-xs text-stone leading-5 line-clamp-4">{review.comment}</p>
      {review.activityName && (
        <p className="text-[10px] text-amber font-semibold mt-3 flex items-center gap-1">
          <Star size={9} /> {review.activityName}
        </p>
      )}
    </Card>
  );
}
