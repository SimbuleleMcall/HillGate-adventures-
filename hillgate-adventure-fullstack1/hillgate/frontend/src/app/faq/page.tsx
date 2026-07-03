'use client';
import { useState } from 'react';
import { ChevronDown, Phone, Mail, MessageSquare } from 'lucide-react';
import { clsx } from 'clsx';

const FAQS = [
  { q: 'What should I wear for quad biking?', a: 'Closed-toe shoes, long pants, and clothing you don\'t mind getting dirty. We provide helmets, gloves, and goggles. Avoid loose jewellery and scarves.' },
  { q: 'Is there an age limit for activities?', a: 'Quad biking requires a minimum age of 12. Horseback riding is suitable for ages 5+. Paintball requires age 10+. River boat rides and most team activities are suitable for all ages. Please contact us if you\'re unsure about a specific activity.' },
  { q: 'What is your cancellation policy?', a: 'We offer free cancellation up to 48 hours before your booking. Cancellations within 48 hours of your session receive a 50% refund. No-shows are non-refundable. In case of severe weather, we will contact you to reschedule at no charge.' },
  { q: 'Can I book for a large group or corporate event?', a: 'Absolutely! We specialise in group bookings of 10+ people. We offer customised packages with catering, facilitation, team-building activities, and branding options. Contact us directly for a tailored quote.' },
  { q: 'Are meals included in the packages?', a: 'Our Adventure Family and VIP packages include generous food vouchers redeemable at any of our food stalls. The Starter package includes a R100 food voucher. Individual activity bookings do not include food, but our food village is available all day for all guests.' },
  { q: 'Is the venue accessible for people with disabilities?', a: 'We have accessible parking, ablution facilities, and comfortable viewing areas near most activities. Some activities are not suitable for guests with certain conditions — please contact us in advance so we can make appropriate arrangements and suggest the most suitable options.' },
  { q: 'What happens if it rains on the day of my booking?', a: 'Most activities continue in light to moderate rain, and we supply ponchos. In the case of severe weather, lightning, or unsafe conditions, we will contact you as early as possible to offer a full reschedule or refund. We monitor weather forecasts closely.' },
  { q: 'How do I receive my booking confirmation and tickets?', a: 'Immediately after booking, you\'ll receive an email confirmation with your booking reference and ticket. You can also view and download your tickets anytime by logging into your account under "My Bookings". Simply present your booking reference at the gate on the day.' },
  { q: 'Do you offer photography or video services?', a: 'We have a resident photographer on weekends and public holidays who captures action shots across all activities. Photos are available for purchase through our online gallery after your visit. Contact us to arrange dedicated photography for corporate events.' },
  { q: 'Is there accommodation nearby?', a: 'While we don\'t offer accommodation on-site, the KZN Midlands has excellent options nearby — from cosy B&Bs to luxury lodges. We can recommend partners within 15 minutes of our venue. Ask us when booking.' },
];

export default function FAQPage() {
  const [open, setOpen] = useState<number | null>(null);
  const toggle = (i: number) => setOpen(open === i ? null : i);

  return (
    <>
      <div className="page-hero">
        <div className="page-hero-inner py-10">
          <p className="eyebrow mb-2">Help Centre</p>
          <h1 className="font-display text-display-lg text-cream leading-none">
            FREQUENTLY ASKED <span className="text-amber">QUESTIONS</span>
          </h1>
        </div>
      </div>

      <div className="container py-12">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-xl shadow-card border border-cream-dark overflow-hidden mb-8">
            {FAQS.map((faq, i) => (
              <div key={i} className="border-b border-cream-dark last:border-0">
                <button
                  onClick={() => toggle(i)}
                  className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left hover:bg-cream transition-colors"
                >
                  <span className="text-sm font-semibold text-charcoal">{faq.q}</span>
                  <ChevronDown
                    size={16}
                    className={clsx('text-amber flex-shrink-0 transition-transform duration-200', open === i && 'rotate-180')}
                  />
                </button>
                {open === i && (
                  <div className="px-6 pb-5 text-sm text-stone leading-6 border-t border-cream-dark bg-cream/40">
                    <div className="pt-4">{faq.a}</div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Still need help */}
          <div className="bg-charcoal rounded-xl p-8 stripe-bg text-center">
            <h3 className="font-display text-display-sm text-cream mb-2">STILL HAVE A QUESTION?</h3>
            <p className="text-stone text-sm mb-6">Our team is available Monday–Sunday, 08:00–18:00</p>
            <div className="flex justify-center gap-3 flex-wrap">
              <a href="/contact" className="btn-primary inline-flex items-center gap-2 text-sm px-5 py-2.5 rounded-sm font-semibold">
                <Mail size={14} /> Email Us
              </a>
              <a href="tel:+27310000000" className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white text-sm px-5 py-2.5 rounded-sm font-semibold border border-white/20 transition-colors">
                <Phone size={14} /> +27 31 000 0000
              </a>
              <a href="https://wa.me/27310000000" className="inline-flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white text-sm px-5 py-2.5 rounded-sm font-semibold transition-colors">
                <MessageSquare size={14} /> WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
