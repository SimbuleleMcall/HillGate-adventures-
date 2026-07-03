'use client';
import { useEffect, useState } from 'react';
import { packageApi, extractError } from '@/lib/api';
import { Package } from '@/types';
import PackageCard from '@/components/packages/PackageCard';
import { Skeleton, Alert, SectionHeader } from '@/components/ui';

export default function PackagesPage() {
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');

  useEffect(() => {
    packageApi.list()
      .then(({ data }) => setPackages(data.packages))
      .catch(err => setError(extractError(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <div className="page-hero">
        <div className="page-hero-inner py-10">
          <p className="eyebrow mb-2">Bundles & Deals</p>
          <h1 className="font-display text-display-lg text-cream leading-none">
            ADVENTURE <span className="text-amber">PACKAGES</span>
          </h1>
          <p className="text-stone text-sm mt-2 max-w-md">
            More activities, better value — curated bundles for individuals, families, and corporate groups.
          </p>
        </div>
      </div>

      <div className="container py-12">
        {/* Value proposition strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-12">
          {[
            { icon: '💰', title: 'Best Value',       desc: 'Save up to 30% vs booking individually' },
            { icon: '🎁', title: 'Food Included',    desc: 'Every package includes food vouchers' },
            { icon: '📅', title: 'Flexible Dates',   desc: 'Book now, choose your date later' },
          ].map(({ icon, title, desc }) => (
            <div key={title} className="flex items-center gap-3 bg-white rounded-md border border-cream-dark p-4 shadow-card">
              <span className="text-3xl flex-shrink-0">{icon}</span>
              <div>
                <p className="text-sm font-bold text-charcoal">{title}</p>
                <p className="text-xs text-stone mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>

        {error && <Alert variant="error" className="mb-6">{error}</Alert>}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1,2,3].map(i => <Skeleton key={i} className="h-[480px] rounded-lg" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {packages.map(p => <PackageCard key={p.id} pkg={p} />)}
          </div>
        )}

        {/* Custom CTA */}
        <div className="mt-14 bg-charcoal rounded-xl p-8 stripe-bg text-center">
          <p className="eyebrow mb-2">Corporate & Groups</p>
          <h2 className="font-display text-display-md text-cream mb-3">NEED A CUSTOM PACKAGE?</h2>
          <p className="text-stone text-sm max-w-md mx-auto mb-6">
            Planning a team event for 10+ people? We'll build a bespoke package with catering, facilitation, and branding options.
          </p>
          <a href="/contact" className="btn-primary inline-flex items-center gap-2 text-sm px-6 py-3 rounded-sm font-semibold">
            Get a Custom Quote
          </a>
        </div>
      </div>
    </>
  );
}
