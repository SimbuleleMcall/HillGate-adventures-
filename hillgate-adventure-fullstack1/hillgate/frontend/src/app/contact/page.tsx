// ════════════════════════════════════════════════════════
// src/app/contact/page.tsx
// ════════════════════════════════════════════════════════
'use client';
import { useState } from 'react';
import { MapPin, Phone, Mail, Clock, Send, CheckCircle } from 'lucide-react';
import { Button, Input, Select, Textarea, Alert } from '@/components/ui';
import toast from 'react-hot-toast';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: 'General enquiry', message: '' });
  const [sent,    setSent]    = useState(false);
  const [loading, setLoading] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) { toast.error('Please fill in all required fields'); return; }
    setLoading(true);
    // In production: POST to /api/v1/contact
    await new Promise(r => setTimeout(r, 800));
    setSent(true); setLoading(false);
  };

  return (
    <>
      <div className="page-hero">
        <div className="page-hero-inner py-10">
          <p className="eyebrow mb-2">Get In Touch</p>
          <h1 className="font-display text-display-lg text-cream leading-none">
            CONTACT <span className="text-amber">US</span>
          </h1>
        </div>
      </div>

      <div className="container py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Form */}
          <div className="bg-white rounded-xl shadow-card border border-cream-dark p-7">
            {sent ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 rounded-full bg-green-100 border-2 border-green-400 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle size={32} className="text-green-600" />
                </div>
                <h3 className="font-display text-display-sm text-charcoal mb-2">MESSAGE SENT!</h3>
                <p className="text-stone text-sm">Thank you for reaching out. We'll get back to you within 24 hours.</p>
                <button onClick={() => setSent(false)} className="mt-5 text-xs text-amber underline">Send another message</button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <h2 className="font-bold text-charcoal mb-2">Send us a message</h2>
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Your Name *"   value={form.name}  onChange={set('name')}  placeholder="Full name" />
                  <Input label="Email *" type="email" value={form.email} onChange={set('email')} placeholder="your@email.com" />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="label">Subject</label>
                  <select value={form.subject} onChange={set('subject')} className="select">
                    {['General enquiry','Booking help','Corporate events','Group bookings','Feedback','Complaint'].map(o => <option key={o}>{o}</option>)}
                  </select>
                </div>
                <Textarea label="Message *" value={form.message} onChange={set('message') as any} placeholder="How can we help?" rows={5} />
                <Button type="submit" className="w-full" size="lg" loading={loading} icon={<Send size={15} />}>
                  Send Message
                </Button>
              </form>
            )}
          </div>

          {/* Contact info */}
          <div className="space-y-5">
            <div className="bg-white rounded-xl shadow-card border border-cream-dark p-6">
              <h3 className="font-bold text-charcoal mb-5">Find Us</h3>
              <div className="space-y-4">
                {[
                  { Icon: MapPin, text: 'Hill Gate Adventure Park, R103 Midlands Road, KwaZulu-Natal, 3200' },
                  { Icon: Phone,  text: '+27 31 000 0000' },
                  { Icon: Mail,   text: 'info@hillgateadventure.co.za' },
                  { Icon: Clock,  text: 'Monday – Sunday: 08:00 – 18:00' },
                ].map(({ Icon, text }) => (
                  <div key={text} className="flex items-start gap-3">
                    <Icon size={15} className="text-amber mt-0.5 flex-shrink-0" />
                    <span className="text-sm text-stone">{text}</span>
                  </div>
                ))}
              </div>
              {/* Map placeholder */}
              <div className="mt-5 bg-gradient-to-br from-forest-dark to-forest rounded-lg h-36 flex items-center justify-center">
                <div className="text-center">
                  <MapPin size={28} className="text-amber mx-auto mb-1" />
                  <p className="text-cream text-xs font-semibold">R103 Midlands Road, KZN</p>
                </div>
              </div>
            </div>

            <div className="bg-charcoal rounded-xl p-6 stripe-bg">
              <h4 className="font-display text-display-sm text-cream mb-2">CORPORATE & GROUP BOOKINGS</h4>
              <p className="text-stone text-sm mb-4">Planning a team event for 10+ people? We offer customised packages with catering, facilitation, and branding options.</p>
              <a href="/booking" className="btn-primary inline-flex items-center gap-2 text-sm px-5 py-2.5 rounded-sm font-semibold">
                Request a Quote
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
