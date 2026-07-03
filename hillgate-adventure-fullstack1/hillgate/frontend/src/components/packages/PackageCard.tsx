'use client';
import Link from 'next/link';
import { CheckCircle, ArrowRight } from 'lucide-react';
import { Package } from '@/types';
import { Badge, Button } from '@/components/ui';
import { clsx } from 'clsx';

export default function PackageCard({ pkg }: { pkg: Package }) {
  return (
    <div className={clsx(
      'bg-white rounded-lg shadow-card border overflow-hidden transition-all duration-200 relative',
      'hover:shadow-card-lg hover:-translate-y-1',
      pkg.isFeatured ? 'border-amber' : 'border-cream-dark'
    )}>
      {pkg.isFeatured && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 bg-amber text-white text-[10px] font-bold uppercase tracking-wider px-4 py-1 rounded-b-sm z-10">
          Best Value
        </div>
      )}

      {/* Header */}
      <div className="bg-gradient-to-br from-charcoal to-charcoal-light p-6 pt-8">
        <h3 className="font-display text-display-sm text-cream tracking-wide mb-1">{pkg.name}</h3>
        <p className="text-xs text-stone leading-5">{pkg.description}</p>
        <div className="mt-4">
          <p className="text-[10px] uppercase tracking-widest text-stone/60">from</p>
          <p className="font-display text-[42px] text-amber leading-none">R {pkg.price.toLocaleString()}</p>
          <p className="text-[10px] text-stone mt-0.5">per person</p>
        </div>
        {pkg.savingsLabel && <Badge variant="amber" className="mt-3">{pkg.savingsLabel}</Badge>}
      </div>

      {/* Includes */}
      <div className="p-5">
        <ul className="space-y-2 mb-5">
          {pkg.activities.map((a: any) => (
            <li key={typeof a === 'string' ? a : a.id} className="flex items-center gap-2 text-xs text-charcoal border-b border-cream-dark pb-2 last:border-0 last:pb-0">
              <CheckCircle size={13} className="text-amber flex-shrink-0" />
              <span>{typeof a === 'string' ? a : a.name}</span>
            </li>
          ))}
        </ul>
        <Link href={`/booking?package=${pkg.id}`}>
          <Button className="w-full" iconRight={<ArrowRight size={14} />}>
            Book Package
          </Button>
        </Link>
      </div>
    </div>
  );
}
