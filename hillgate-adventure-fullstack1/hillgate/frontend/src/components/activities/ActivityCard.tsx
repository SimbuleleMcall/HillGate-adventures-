'use client';
import Link from 'next/link';
import { Clock, Users } from 'lucide-react';
import { Activity } from '@/types';
import { Badge, Stars } from '@/components/ui';
import { clsx } from 'clsx';

const CAT_BG: Record<string, string> = {
  thrill: 'from-forest-dark to-forest',
  nature: 'from-[#1A3A2A] to-[#2D5A3D]',
  team:   'from-charcoal-light to-charcoal',
  water:  'from-[#0F2A3A] to-[#1A4A5A]',
  food:   'from-[#2A1A0F] to-[#3A2A1A]',
};

export default function ActivityCard({ activity, compact }: { activity: Activity; compact?: boolean }) {
  const grad = CAT_BG[activity.category] || 'from-charcoal to-charcoal-light';
  const dh   = Math.floor(activity.durationMinutes / 60);
  const dm   = activity.durationMinutes % 60;

  return (
    <Link href={`/activities/${activity.slug}`} className="group block">
      <div className="bg-white rounded-lg shadow-card border border-cream-dark overflow-hidden transition-all duration-200 group-hover:shadow-card-lg group-hover:-translate-y-1 group-hover:border-amber/50">
        {/* Hero */}
        <div className={clsx('relative flex items-center justify-center bg-gradient-to-br overflow-hidden', grad, compact ? 'h-36' : 'h-44')}>
          <span className="text-5xl select-none relative z-10">{activity.icon}</span>
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal/60 to-transparent" />
          {activity.badgeText && (
            <div className="absolute top-3 left-3 z-10"><Badge variant="amber">{activity.badgeText}</Badge></div>
          )}
          <div className="absolute bottom-3 right-3 z-10 bg-amber text-white text-xs font-bold px-2.5 py-1 rounded-full">
            {activity.pricePerPerson > 0 ? `R ${activity.pricePerPerson}` : 'Free'}
          </div>
        </div>

        {/* Body */}
        <div className="p-4">
          <h3 className="font-semibold text-charcoal text-sm mb-1 group-hover:text-amber transition-colors">
            {activity.name}
          </h3>
          <div className="flex items-center gap-3 text-[11px] text-stone mb-2">
            <span className="flex items-center gap-1"><Clock size={11} />{dh}h{dm ? ` ${dm}m` : ''}</span>
            <span className="flex items-center gap-1"><Users size={11} />Max {activity.maxParticipants}</span>
          </div>
          {!compact && activity.shortDesc && (
            <p className="text-xs text-stone leading-5 line-clamp-2">{activity.shortDesc}</p>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 pb-4 border-t border-cream-dark pt-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Stars rating={activity.ratingAvg} size={11} />
            <span className="text-xs font-semibold text-charcoal">{activity.ratingAvg}</span>
            <span className="text-[10px] text-stone">({activity.reviewCount})</span>
          </div>
          <span className="text-[11px] font-semibold text-amber group-hover:underline">Book →</span>
        </div>
      </div>
    </Link>
  );
}
