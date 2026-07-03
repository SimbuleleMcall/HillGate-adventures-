// ════════════════════════════════════════════════════════
// src/app/gallery/page.tsx
// ════════════════════════════════════════════════════════
'use client';
import { useEffect, useState } from 'react';
import { galleryApi } from '@/lib/api';
import { Skeleton } from '@/components/ui';
import { X, ZoomIn } from 'lucide-react';

const PLACEHOLDER_ITEMS = [
  { id:'1', emoji:'🏍️', label:'Quad Biking',      bg:'from-forest-dark to-forest' },
  { id:'2', emoji:'🐴', label:'Horseback Riding', bg:'from-charcoal to-charcoal-light' },
  { id:'3', emoji:'🎯', label:'Paintball',         bg:'from-[#2A0F0F] to-[#4A1A1A]' },
  { id:'4', emoji:'🏔️', label:'Hiking',            bg:'from-[#1A3A2A] to-[#2D5A3D]' },
  { id:'5', emoji:'⛵', label:'Boat Rides',        bg:'from-[#0F2A3A] to-[#1A4A5A]' },
  { id:'6', emoji:'💪', label:'Team Activities',   bg:'from-[#2A1A0F] to-[#3A2A1A]' },
  { id:'7', emoji:'🌄', label:'Scenic Views',      bg:'from-charcoal-light to-charcoal' },
  { id:'8', emoji:'🍖', label:'Food Village',      bg:'from-[#3A2A1A] to-[#2A1A0A]' },
  { id:'9', emoji:'🏕️', label:'Camping Area',      bg:'from-forest to-forest-light' },
  { id:'10',emoji:'🌊', label:'River Activities',  bg:'from-[#1A2A3A] to-[#2A3A4A]' },
  { id:'11',emoji:'🦅', label:'Wildlife',          bg:'from-[#1A3A2A] to-[#0F2219]' },
  { id:'12',emoji:'🌿', label:'Nature Trails',     bg:'from-[#2D5A3D] to-[#1A3A2A]' },
];

export default function GalleryPage() {
  const [selected, setSelected] = useState<typeof PLACEHOLDER_ITEMS[0] | null>(null);

  return (
    <>
      <div className="page-hero">
        <div className="page-hero-inner py-10">
          <p className="eyebrow mb-2">Experience It</p>
          <h1 className="font-display text-display-lg text-cream leading-none">
            ADVENTURE <span className="text-amber">GALLERY</span>
          </h1>
          <p className="text-stone text-sm mt-2">Moments captured from real Hill Gate adventures</p>
        </div>
      </div>

      <div className="container py-12">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {PLACEHOLDER_ITEMS.map(item => (
            <button
              key={item.id}
              onClick={() => setSelected(item)}
              className={`relative rounded-lg overflow-hidden aspect-square bg-gradient-to-br ${item.bg} group cursor-pointer`}
            >
              <div className="absolute inset-0 flex items-center justify-center text-5xl">
                {item.emoji}
              </div>
              <div className="absolute inset-0 bg-charcoal/0 group-hover:bg-charcoal/50 transition-all duration-300 flex items-center justify-center">
                <ZoomIn size={28} className="text-white opacity-0 group-hover:opacity-100 transition-all duration-300 scale-75 group-hover:scale-100" />
              </div>
              <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-charcoal/80 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300">
                <p className="text-white text-xs font-semibold">{item.label}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Upload CTA */}
        <div className="mt-10 text-center">
          <p className="text-stone text-sm">
            Have photos from your Hill Gate adventure?{' '}
            <a href="mailto:info@hillgateadventure.co.za" className="text-amber font-semibold hover:underline">
              Share them with us
            </a>
          </p>
        </div>
      </div>

      {/* Lightbox */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-charcoal/90 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className={`relative w-full max-w-lg aspect-square rounded-xl bg-gradient-to-br ${selected.bg} flex items-center justify-center`} onClick={e => e.stopPropagation()}>
            <span className="text-[120px]">{selected.emoji}</span>
            <div className="absolute bottom-0 left-0 right-0 p-5 bg-gradient-to-t from-charcoal/80 to-transparent rounded-b-xl">
              <p className="text-white font-display text-display-sm tracking-wider">{selected.label.toUpperCase()}</p>
            </div>
            <button onClick={() => setSelected(null)} className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white hover:bg-amber transition-colors">
              <X size={15} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
