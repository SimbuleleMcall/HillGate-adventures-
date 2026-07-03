import { Shield, Leaf, Users, Award } from 'lucide-react';
import Link from 'next/link';

const TEAM = [
  { name: 'Lungelo Dube',     role: 'Head Guide',          bio: '15 years of guiding experience across KZN highlands and coastal trails.',     initials: 'LD', color: '#1A3A2A' },
  { name: 'Priya Naidoo',     role: 'Safety Officer',       bio: 'Certified first aider and activity risk assessor with a zero-incident record.', initials: 'PN', color: '#C8842A' },
  { name: 'Marco Silva',      role: 'Quad Instructor',      bio: 'Off-road specialist and competitive rider with 8 years of instruction.',         initials: 'MS', color: '#8A8070' },
  { name: 'Zanele Mokoena',   role: 'Events Coordinator',   bio: 'Corporate and group event planning expert. 200+ successful events delivered.',   initials: 'ZM', color: '#0F1A14' },
];

const VALUES = [
  { icon: <Shield size={28} />, title: 'Safety First', desc: 'Every activity is conducted by certified professionals. We hold regular safety audits and every guest receives a comprehensive briefing before any activity.' },
  { icon: <Leaf   size={28} />, title: 'Eco Conscious', desc: 'Our trails are designed to minimise ecological impact. We operate a zero-waste food village and invest in reforestation on our 80-hectare property.' },
  { icon: <Users  size={28} />, title: 'Community', desc: 'Over 80% of our team are from the local community. We invest in skills development, youth adventure programmes, and local food vendors.' },
];

export default function AboutPage() {
  return (
    <>
      <div className="page-hero">
        <div className="page-hero-inner py-10">
          <p className="eyebrow mb-2">Our Story</p>
          <h1 className="font-display text-display-lg text-cream leading-none">
            ABOUT <span className="text-amber">HILL GATE</span>
          </h1>
        </div>
      </div>

      <div className="container py-14">
        {/* Story section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mb-16">
          <div>
            <p className="eyebrow mb-2">Est. 2010</p>
            <h2 className="font-display text-display-md text-charcoal mb-1">WHERE ADVENTURE COMES ALIVE</h2>
            <div className="slash-rule" />
            <p className="text-stone text-sm leading-7 mb-4">
              Hill Gate Adventure was founded in 2010 with a single quad bike and a passion for the outdoors. Over 15 years we've grown into KwaZulu-Natal's most-loved adventure destination — a place where families, friends, and corporate teams come to disconnect, challenge themselves, and create lasting memories.
            </p>
            <p className="text-stone text-sm leading-7 mb-6">
              Nestled in the scenic KZN Midlands, our 80-hectare property offers nine distinct activities, a fully equipped food village, and a passionate team of certified guides who put safety and fun first.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {[['15+','Years of Adventure'],['50K+','Happy Guests'],['80ha','Of Pristine Land'],['9','Activities']].map(([num, lbl]) => (
                <div key={lbl} className="bg-cream border border-cream-dark rounded-md p-4">
                  <p className="font-display text-[30px] text-amber leading-none">{num}</p>
                  <p className="text-xs text-stone mt-1">{lbl}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-gradient-to-br from-charcoal to-charcoal-light rounded-xl aspect-square flex items-center justify-center">
            <span className="text-[100px]">🏔️</span>
          </div>
        </div>

        {/* Values */}
        <div className="mb-16">
          <div className="text-center mb-8">
            <p className="eyebrow mb-2">What Drives Us</p>
            <h2 className="font-display text-display-md text-charcoal">OUR VALUES</h2>
            <div className="slash-rule mx-auto" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {VALUES.map(({ icon, title, desc }) => (
              <div key={title} className="bg-white border border-cream-dark rounded-xl p-7 shadow-card text-center">
                <div className="w-14 h-14 rounded-full bg-amber/10 border border-amber/20 flex items-center justify-center mx-auto mb-4 text-amber">
                  {icon}
                </div>
                <h3 className="font-display text-display-sm text-charcoal mb-3">{title.toUpperCase()}</h3>
                <p className="text-stone text-sm leading-6">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Team */}
        <div>
          <div className="text-center mb-8">
            <p className="eyebrow mb-2">The People</p>
            <h2 className="font-display text-display-md text-charcoal">MEET THE TEAM</h2>
            <div className="slash-rule mx-auto" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {TEAM.map(m => (
              <div key={m.name} className="bg-white border border-cream-dark rounded-xl p-6 shadow-card text-center">
                <div className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center font-bold text-xl text-white" style={{ background: m.color }}>
                  {m.initials}
                </div>
                <p className="font-bold text-charcoal text-sm">{m.name}</p>
                <p className="text-[10px] text-amber font-bold uppercase tracking-wider mt-0.5 mb-3">{m.role}</p>
                <p className="text-xs text-stone leading-5">{m.bio}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Award strip */}
        <div className="mt-14 bg-charcoal rounded-xl p-8 stripe-bg flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <Award size={40} className="text-amber flex-shrink-0" />
            <div>
              <p className="font-display text-display-sm text-cream">AWARD-WINNING ADVENTURE</p>
              <p className="text-stone text-xs mt-0.5">KZN Tourism Best Adventure Experience 2023 · TripAdvisor Certificate of Excellence 2022–2024</p>
            </div>
          </div>
          <Link href="/booking" className="btn-primary px-6 py-3 text-sm font-semibold rounded-sm flex-shrink-0">
            Book an Activity
          </Link>
        </div>
      </div>
    </>
  );
}
