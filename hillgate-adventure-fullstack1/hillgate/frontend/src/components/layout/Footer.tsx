import Link from 'next/link';
import { MapPin, Phone, Mail, Clock, Facebook, Instagram, Twitter, Youtube } from 'lucide-react';

const ACTIVITIES = ['Quad Biking','Horseback Riding','Paintball','Hiking','River Boat Ride','Obstacle Course','Tug of War','Sack Jumping'];
const INFO_LINKS  = [
  { label: 'About Us',    href: '/about' },
  { label: 'Packages',   href: '/packages' },
  { label: 'Gallery',    href: '/gallery' },
  { label: 'Reviews',    href: '/activities#reviews' },
  { label: 'FAQs',       href: '/faq' },
  { label: 'Blog',       href: '/blog' },
];

export default function Footer() {
  return (
    <footer className="bg-charcoal stripe-bg">
      {/* Trust strip */}
      <div className="border-y border-white/8">
        <div className="container">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-0 divide-x divide-white/8">
            {[
              { icon: '🛡️', title: 'Safety Certified',    desc: 'All activities professionally certified' },
              { icon: '↩️', title: 'Free Cancellation',   desc: 'Up to 48 hours before your session' },
              { icon: '🎧', title: '7-Day Support',        desc: 'Available Mon–Sun, 08:00–18:00' },
              { icon: '🔒', title: 'Secure Payments',      desc: 'SSL encrypted PayFast checkout' },
            ].map(({ icon, title, desc }) => (
              <div key={title} className="flex items-center gap-3 px-5 py-5">
                <span className="text-2xl flex-shrink-0">{icon}</span>
                <div>
                  <p className="text-xs font-bold text-cream">{title}</p>
                  <p className="text-[11px] text-stone mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main footer content */}
      <div className="container py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="lg:col-span-1">
            <Link href="/" className="flex items-center gap-2.5 mb-4 group w-fit">
              <div className="w-10 h-10 bg-amber rounded-sm flex items-center justify-center font-display text-lg text-white tracking-widest group-hover:bg-amber-light transition-colors">
                HG
              </div>
              <div>
                <div className="font-display text-xl text-cream tracking-widest leading-none">HILL GATE</div>
                <div className="text-[9px] text-stone tracking-[0.25em] uppercase mt-0.5">Adventure</div>
              </div>
            </Link>
            <p className="text-stone text-xs leading-6 max-w-[220px] mb-5">
              KwaZulu-Natal's premier adventure destination. Creating unforgettable memories since 2010.
            </p>
            <div className="flex gap-2">
              {[
                { Icon: Facebook,  href: '#' },
                { Icon: Instagram, href: '#' },
                { Icon: Twitter,   href: '#' },
                { Icon: Youtube,   href: '#' },
              ].map(({ Icon, href }, i) => (
                <a
                  key={i}
                  href={href}
                  className="w-8 h-8 rounded-xs bg-white/8 flex items-center justify-center text-stone hover:bg-amber hover:text-white transition-all duration-200"
                >
                  <Icon size={14} />
                </a>
              ))}
            </div>
          </div>

          {/* Activities */}
          <div>
            <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-cream/80 mb-4">Activities</h4>
            <ul className="space-y-2">
              {ACTIVITIES.map(name => (
                <li key={name}>
                  <Link
                    href={`/activities?search=${encodeURIComponent(name)}`}
                    className="text-xs text-stone hover:text-amber transition-colors"
                  >
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Information */}
          <div>
            <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-cream/80 mb-4">Information</h4>
            <ul className="space-y-2">
              {INFO_LINKS.map(({ label, href }) => (
                <li key={href}>
                  <Link href={href} className="text-xs text-stone hover:text-amber transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-cream/80 mb-4">Contact Us</h4>
            <div className="space-y-3">
              {[
                { Icon: MapPin, text: 'R103 Midlands Road, KwaZulu-Natal, 3200' },
                { Icon: Phone,  text: '+27 31 000 0000' },
                { Icon: Mail,   text: 'info@hillgateadventure.co.za' },
                { Icon: Clock,  text: 'Mon–Sun: 08:00–18:00' },
              ].map(({ Icon, text }) => (
                <div key={text} className="flex items-start gap-2.5">
                  <Icon size={13} className="text-amber mt-0.5 flex-shrink-0" />
                  <span className="text-xs text-stone leading-5">{text}</span>
                </div>
              ))}
            </div>

            {/* Newsletter */}
            <div className="mt-6">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cream/60 mb-2.5">Stay Updated</p>
              <div className="flex gap-1.5">
                <input
                  type="email"
                  placeholder="Your email"
                  className="flex-1 px-3 py-2 text-xs bg-white/8 border border-white/12 rounded-xs text-cream placeholder-stone focus:outline-none focus:border-amber transition-colors"
                />
                <button className="px-3 py-2 bg-amber hover:bg-amber-light text-white text-xs font-semibold rounded-xs transition-colors">
                  Go
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/8">
        <div className="container py-4 flex flex-col sm:flex-row justify-between items-center gap-2">
          <p className="text-[10px] text-stone">
            © {new Date().getFullYear()} Hill Gate Adventure (Pty) Ltd. All rights reserved.
          </p>
          <div className="flex gap-4">
            {['Privacy Policy','Terms of Service','Cancellation Policy'].map(t => (
              <Link key={t} href={`/${t.toLowerCase().replace(/ /g,'-')}`} className="text-[10px] text-stone hover:text-amber transition-colors">
                {t}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
