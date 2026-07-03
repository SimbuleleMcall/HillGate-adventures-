'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Check, ArrowLeft, Lock, CreditCard, Smartphone, Building, Banknote, Download } from 'lucide-react';
import { activityApi, slotApi, bookingApi, paymentApi, extractError } from '@/lib/api';
import { useBookingStore } from '@/store';
import { useAuthStore } from '@/store';
import { Activity, Slot } from '@/types';
import { Button, Input, Select, Textarea, Alert, Spinner, Counter, Badge } from '@/components/ui';
import ActivityCard from '@/components/activities/ActivityCard';
import BookingCalendar from '@/components/booking/BookingCalendar';
import OrderSummary from '@/components/booking/OrderSummary';
import PromoInput from '@/components/booking/PromoInput';
import { clsx } from 'clsx';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const STEPS = ['Choose & Date', 'Guest Details', 'Payment', 'Confirmation'];

function BookingContent() {
  const router    = useRouter();
  const params    = useSearchParams();
  const { user }  = useAuthStore();
  const store     = useBookingStore();
  const {
    step, selectedActivity, selectedSlot, selectedDate,
    guestCount, firstName, lastName, email, phone, notes,
    payMethod, completedBooking,
    setStep, setActivity, setSlot, setDate, setGuests,
    setGuestInfo, setPayMethod, setCompleted, reset, calcTotal,
  } = store;

  const [activities,   setActivities]   = useState<Activity[]>([]);
  const [slots,        setSlots]        = useState<Slot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting,   setSubmitting]   = useState(false);
  const [errors,       setErrors]       = useState<Record<string, string>>({});

  // Pre-select activity from URL param or query
  useEffect(() => {
    const actSlug = params.get('activity');
    const stepParam = params.get('step');
    activityApi.list({ limit: 20 }).then(({ data }) => {
      setActivities(data.activities);
      if (actSlug) {
        const found = data.activities.find(a => a.slug === actSlug || a.id === actSlug);
        if (found) setActivity(found);
      }
    });
    if (stepParam) setStep(parseInt(stepParam) as any);

    // Pre-fill if logged in
    if (user) {
      setGuestInfo({ firstName: user.firstName, lastName: user.lastName, email: user.email, phone: user.phone || '' });
    }
    return () => { /* don't reset on unmount — preserve across navigation */ };
  }, []);

  // Load slots when activity + date selected
  useEffect(() => {
    if (!selectedActivity || !selectedDate) return;
    setLoadingSlots(true);
    setSlot(null as any);
    slotApi.list({ activityId: selectedActivity.id, date: selectedDate })
      .then(({ data }) => setSlots(data.slots))
      .catch(() => setSlots([]))
      .finally(() => setLoadingSlots(false));
  }, [selectedActivity?.id, selectedDate]);

  const goStep = (n: typeof step) => {
    if (n > step) return; // only allow going back via buttons
    setStep(n);
  };

  const validateStep1 = () => {
    const e: Record<string, string> = {};
    if (!selectedActivity) e.activity = 'Please select an activity';
    if (!selectedDate)     e.date     = 'Please select a date';
    if (!selectedSlot)     e.slot     = 'Please select a time slot';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep2 = () => {
    const e: Record<string, string> = {};
    if (!firstName.trim()) e.firstName = 'Required';
    if (!lastName.trim())  e.lastName  = 'Required';
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) e.email = 'Valid email required';
    if (!phone.trim())     e.phone     = 'Required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep3 = () => {
    if (payMethod !== 'card') return true;
    const e: Record<string, string> = {};
    const num = (document.getElementById('cc-num') as HTMLInputElement)?.value.replace(/\s/g,'');
    if (!num || num.length !== 16) e.ccNum = 'Enter valid 16-digit card number';
    const exp = (document.getElementById('cc-exp') as HTMLInputElement)?.value;
    if (!exp || exp.length < 5)    e.ccExp = 'Enter valid expiry';
    const cvv = (document.getElementById('cc-cvv') as HTMLInputElement)?.value;
    if (!cvv || cvv.length < 3)    e.ccCvv = 'Enter valid CVV';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const nextStep = async () => {
    setErrors({});
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    if (step === 3) {
      if (!validateStep3()) return;
      await submitBooking();
      return;
    }
    setStep((step + 1) as any);
  };

  const submitBooking = async () => {
    if (!selectedActivity || !selectedSlot) return;
    setSubmitting(true);
    try {
      const { data } = await bookingApi.create({
        slotId:     selectedSlot.id,
        guestCount, firstName, lastName, email, phone, notes,
        promoCode:  store.promoCode || undefined,
        activityName: selectedActivity.name,
      });

      // If paying online, initiate PayFast
      if (payMethod === 'card' || payMethod === 'eft') {
        try {
          const { data: pf } = await paymentApi.initiate(data.booking.id);
          // Build + submit PayFast form
          const form = document.createElement('form');
          form.method = 'POST';
          form.action = pf.payfastUrl;
          Object.entries(pf.payfastData).forEach(([k, v]) => {
            const inp = document.createElement('input');
            inp.type = 'hidden'; inp.name = k; inp.value = v as string;
            form.appendChild(inp);
          });
          document.body.appendChild(form);
          form.submit();
          return; // page navigates to PayFast
        } catch {
          // PayFast error — still confirm booking
        }
      }

      setCompleted(data.booking.reference, calcTotal().total);
      toast.success('Booking confirmed!');
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const downloadTicket = () => {
    if (!completedBooking) return;
    const content = [
      '╔══════════════════════════════════╗',
      '║   HILL GATE ADVENTURE TICKET     ║',
      '╚══════════════════════════════════╝',
      '',
      `Reference:  ${completedBooking.reference}`,
      `Activity:   ${selectedActivity?.name}`,
      `Date:       ${selectedDate ? format(new Date(selectedDate), 'EEEE, d MMMM yyyy') : ''}`,
      `Time:       ${selectedSlot?.startTime} – ${selectedSlot?.endTime}`,
      `Guests:     ${guestCount}`,
      `Total Paid: R ${completedBooking.total.toFixed(2)}`,
      '',
      'Present this ticket at the gate.',
      'Arrive 15 minutes early.',
      '',
      'Hill Gate Adventure · +27 31 000 0000',
      'info@hillgateadventure.co.za',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `${completedBooking.reference}-ticket.txt`; a.click();
    URL.revokeObjectURL(url);
  };

  const { subtotal, discount, fee, total } = calcTotal();

  return (
    <div className="min-h-screen bg-cream">
      {/* Page header */}
      <div className="page-hero">
        <div className="page-hero-inner py-8">
          <p className="eyebrow mb-2">Reserve Your Spot</p>
          <h1 className="font-display text-display-lg text-cream leading-none">
            BOOK AN <span className="text-amber">ACTIVITY</span>
          </h1>
        </div>
      </div>

      <div className="container py-10">
        {/* Step indicator */}
        <div className="bg-white rounded-lg shadow-card border border-cream-dark overflow-hidden mb-8">
          <div className="flex border-b border-cream-dark">
            {STEPS.map((label, i) => {
              const n = (i + 1) as typeof step;
              const done   = step > n;
              const active = step === n;
              return (
                <button
                  key={label}
                  onClick={() => done ? goStep(n) : undefined}
                  disabled={!done}
                  className={clsx(
                    'flex-1 flex flex-col items-center py-4 px-2 text-xs font-semibold border-b-2 transition-all',
                    active ? 'border-amber text-amber bg-amber/5' : done ? 'border-forest text-forest cursor-pointer hover:bg-cream' : 'border-transparent text-stone'
                  )}
                >
                  <div className={clsx(
                    'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold mb-1',
                    active ? 'bg-amber text-white' : done ? 'bg-forest text-white' : 'bg-cream-dark text-stone'
                  )}>
                    {done ? <Check size={12} /> : n}
                  </div>
                  <span className="hidden sm:block">{label}</span>
                </button>
              );
            })}
          </div>

          {/* ── STEP 1: Choose & Date ── */}
          {step === 1 && (
            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                  {/* Activity picker */}
                  <div>
                    <h2 className="text-sm font-bold text-charcoal mb-4 flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-amber text-white text-[10px] font-bold flex items-center justify-center">1</span>
                      Select an Activity
                    </h2>
                    {errors.activity && <Alert variant="error" className="mb-3">{errors.activity}</Alert>}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {activities.filter(a => a.pricePerPerson > 0).map(a => (
                        <button
                          key={a.id}
                          onClick={() => setActivity(a)}
                          className={clsx(
                            'flex items-center gap-3 p-3 rounded-md border text-left transition-all duration-200',
                            selectedActivity?.id === a.id
                              ? 'border-amber bg-amber/8 shadow-amber/20 shadow-sm'
                              : 'border-cream-dark hover:border-amber/50 hover:bg-cream'
                          )}
                        >
                          <span className="text-2xl flex-shrink-0">{a.icon}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-charcoal truncate">{a.name}</p>
                            <p className="text-xs text-stone">{Math.floor(a.durationMinutes/60)}h · Max {a.maxParticipants}</p>
                          </div>
                          <span className="text-sm font-bold text-amber flex-shrink-0">R{a.pricePerPerson}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Calendar */}
                  <div>
                    <h2 className="text-sm font-bold text-charcoal mb-4 flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-amber text-white text-[10px] font-bold flex items-center justify-center">2</span>
                      Select a Date
                    </h2>
                    {errors.date && <Alert variant="error" className="mb-3">{errors.date}</Alert>}
                    <BookingCalendar selectedDate={selectedDate} onSelect={setDate} />
                  </div>

                  {/* Time slots */}
                  <div>
                    <h2 className="text-sm font-bold text-charcoal mb-4 flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-amber text-white text-[10px] font-bold flex items-center justify-center">3</span>
                      Select a Time Slot
                    </h2>
                    {errors.slot && <Alert variant="error" className="mb-3">{errors.slot}</Alert>}
                    {!selectedActivity || !selectedDate ? (
                      <p className="text-xs text-stone italic">Select an activity and date first</p>
                    ) : loadingSlots ? (
                      <div className="flex items-center gap-2 text-sm text-stone"><Spinner size={16} /> Loading slots…</div>
                    ) : slots.length === 0 ? (
                      <Alert variant="warning">No slots available for this date. Try a different date or <a href="/contact" className="underline font-semibold">contact us</a>.</Alert>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        {slots.map(s => {
                          const avail = s.capacity - s.bookedCount;
                          const full  = avail <= 0;
                          const sel   = selectedSlot?.id === s.id;
                          return (
                            <button
                              key={s.id}
                              disabled={full}
                              onClick={() => setSlot(s)}
                              className={clsx(
                                'p-3.5 rounded-md border text-left transition-all duration-200',
                                full ? 'border-cream-dark bg-cream/50 opacity-50 cursor-not-allowed'
                                     : sel  ? 'border-amber bg-amber text-white shadow-amber'
                                            : 'border-cream-dark hover:border-amber hover:bg-amber/5 cursor-pointer'
                              )}
                            >
                              <p className={clsx('text-sm font-bold', sel ? 'text-white' : 'text-charcoal')}>
                                {s.startTime} – {s.endTime}
                              </p>
                              <p className={clsx('text-xs mt-1', sel ? 'text-white/80' : full ? 'text-red-500' : 'text-green-600')}>
                                {full ? 'Full' : `${avail} spot${avail !== 1 ? 's' : ''} remaining`}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Guest count */}
                  <div>
                    <h2 className="text-sm font-bold text-charcoal mb-3 flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-amber text-white text-[10px] font-bold flex items-center justify-center">4</span>
                      Number of Guests
                    </h2>
                    <Counter value={guestCount} max={selectedActivity?.maxParticipants || 20} onChange={setGuests} />
                  </div>
                </div>

                {/* Summary sidebar */}
                <div className="space-y-4">
                  <OrderSummary />
                  <Button className="w-full" size="lg" onClick={nextStep}>
                    Continue to Guest Details →
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 2: Guest Details ── */}
          {step === 2 && (
            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                  <h2 className="text-sm font-bold text-charcoal">Guest Information</h2>
                  <div className="grid grid-cols-2 gap-4">
                    <Input label="First Name *" id="gFN" value={firstName} onChange={e => setGuestInfo({ firstName: e.target.value })} error={errors.firstName} placeholder="First name" />
                    <Input label="Last Name *"  id="gLN" value={lastName}  onChange={e => setGuestInfo({ lastName:  e.target.value })} error={errors.lastName}  placeholder="Last name" />
                  </div>
                  <Input  label="Email Address *" id="gEmail" type="email" value={email} onChange={e => setGuestInfo({ email: e.target.value })} error={errors.email} placeholder="your@email.com" />
                  <Input  label="Phone Number *"  id="gPhone" type="tel"   value={phone} onChange={e => setGuestInfo({ phone: e.target.value })} error={errors.phone} placeholder="+27 80 000 0000" />
                  <Textarea label="Special Requirements" id="gNotes" value={notes} onChange={e => setGuestInfo({ notes: e.target.value })} placeholder="Dietary needs, disabilities, celebrations, allergies…" />
                  <PromoInput />
                </div>
                <div className="space-y-4">
                  <OrderSummary />
                  <div className="flex gap-3">
                    <Button variant="stone" onClick={() => setStep(1)} icon={<ArrowLeft size={14} />}>Back</Button>
                    <Button className="flex-1" onClick={nextStep}>Continue to Payment →</Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 3: Payment ── */}
          {step === 3 && (
            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                  <h2 className="text-sm font-bold text-charcoal">Payment Method</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { key: 'card',   label: 'Card',          icon: <CreditCard  size={18} /> },
                      { key: 'eft',    label: 'EFT',           icon: <Smartphone  size={18} /> },
                      { key: 'wallet', label: 'Wallet',        icon: <Banknote    size={18} /> },
                      { key: 'cash',   label: 'Cash at Gate',  icon: <Building    size={18} /> },
                    ].map(m => (
                      <button
                        key={m.key}
                        onClick={() => setPayMethod(m.key as any)}
                        className={clsx(
                          'p-3.5 rounded-md border flex flex-col items-center gap-2 text-xs font-semibold transition-all',
                          payMethod === m.key
                            ? 'border-amber bg-amber/8 text-amber'
                            : 'border-cream-dark text-stone hover:border-amber/50 hover:text-amber'
                        )}
                      >
                        {m.icon} {m.label}
                      </button>
                    ))}
                  </div>

                  {payMethod === 'card' && (
                    <div className="space-y-4 bg-cream rounded-md p-5 border border-cream-dark">
                      <div className="flex gap-2 mb-1">
                        {[
                          { label: 'VISA', bg: '#1434CB' },
                          { label: 'MC',   bg: '#EB001B' },
                          { label: 'AMEX', bg: '#8A8070' },
                        ].map(({ label, bg }) => (
                          <span key={label} style={{ background: bg }} className="text-white text-[10px] font-bold px-2 py-0.5 rounded-xs">{label}</span>
                        ))}
                      </div>
                      <Input label="Cardholder Name" placeholder="Name as on card" />
                      <Input id="cc-num" label="Card Number" placeholder="0000 0000 0000 0000" maxLength={19} error={errors.ccNum}
                        onChange={e => { const v = e.target.value.replace(/\D/g,'').slice(0,16); e.target.value = v.replace(/(.{4})/g,'$1 ').trim(); }} />
                      <div className="grid grid-cols-2 gap-4">
                        <Input id="cc-exp" label="Expiry" placeholder="MM / YY" maxLength={7} error={errors.ccExp}
                          onChange={e => { const v = e.target.value.replace(/\D/g,'').slice(0,4); e.target.value = v.length > 2 ? `${v.slice(0,2)} / ${v.slice(2)}` : v; }} />
                        <Input id="cc-cvv" label="CVV" placeholder="•••" maxLength={4} error={errors.ccCvv} type="password" />
                      </div>
                    </div>
                  )}

                  {payMethod === 'eft' && (
                    <Alert variant="info">
                      <div className="space-y-1 text-xs">
                        <p className="font-bold">EFT Banking Details</p>
                        <p>Bank: First National Bank</p>
                        <p>Account: Hill Gate Adventure (Pty) Ltd</p>
                        <p>Acc No: 62 000 000 01 · Branch: 250 655</p>
                        <p className="text-amber font-semibold mt-2">Use your booking reference as payment reference.</p>
                      </div>
                    </Alert>
                  )}

                  {payMethod === 'cash' && (
                    <Alert variant="warning">Pay cash at the Hill Gate Adventure gate on arrival. Please arrive 15 minutes early with your booking reference.</Alert>
                  )}

                  <div className="flex items-start gap-2 bg-green-50 border border-green-200 rounded-xs p-3 text-xs text-green-700">
                    <Lock size={13} className="mt-0.5 flex-shrink-0" />
                    Your payment is secured with 256-bit SSL encryption via PayFast.
                  </div>
                </div>
                <div className="space-y-4">
                  <OrderSummary />
                  <p className="text-[10px] text-stone text-center">By completing this booking you agree to our <a href="/terms" className="text-amber underline">Terms</a> and <a href="/cancellation-policy" className="text-amber underline">Cancellation Policy</a>.</p>
                  <Button className="w-full" size="lg" loading={submitting} onClick={nextStep} icon={<Lock size={16} />}>
                    {submitting ? 'Processing…' : `Confirm & Pay R ${total.toFixed(2)}`}
                  </Button>
                  <Button variant="stone" className="w-full" onClick={() => setStep(2)} icon={<ArrowLeft size={14} />}>Back</Button>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 4: Confirmation ── */}
          {step === 4 && completedBooking && (
            <div className="p-8 text-center max-w-xl mx-auto">
              <div className="w-16 h-16 rounded-full bg-green-100 border-2 border-green-400 flex items-center justify-center mx-auto mb-5">
                <Check size={32} className="text-green-600" />
              </div>
              <h2 className="font-display text-display-md text-charcoal mb-2">BOOKING CONFIRMED!</h2>
              <p className="text-stone text-sm mb-5">Your adventure is booked. A confirmation has been sent to <strong>{email}</strong>.</p>

              <div className="bg-cream border-2 border-dashed border-amber rounded-md py-4 px-8 inline-block mb-2">
                <p className="text-[10px] uppercase tracking-widest text-stone mb-1">Booking Reference</p>
                <p className="font-display text-display-sm text-charcoal tracking-widest">{completedBooking.reference}</p>
              </div>
              <p className="text-[10px] text-stone mb-6">Screenshot or save this reference number</p>

              <div className="grid grid-cols-2 gap-3 mb-8 text-left">
                {[
                  { label: 'Activity',   val: selectedActivity?.name },
                  { label: 'Date',       val: selectedDate ? format(new Date(selectedDate), 'EEE d MMM yyyy') : '' },
                  { label: 'Time',       val: selectedSlot ? `${selectedSlot.startTime} – ${selectedSlot.endTime}` : '' },
                  { label: 'Guests',     val: `${guestCount} person${guestCount !== 1 ? 's' : ''}` },
                  { label: 'Total Paid', val: `R ${completedBooking.total.toFixed(2)}` },
                  { label: 'Status',     val: <Badge variant="green">Confirmed</Badge> },
                ].map(({ label, val }) => (
                  <div key={label} className="bg-cream border border-cream-dark rounded-sm p-3">
                    <p className="text-[10px] uppercase tracking-wider text-stone mb-0.5">{label}</p>
                    <p className="text-sm font-semibold text-charcoal">{val}</p>
                  </div>
                ))}
              </div>

              <div className="flex gap-3 justify-center flex-wrap">
                <Button onClick={downloadTicket} icon={<Download size={15} />}>Download Ticket</Button>
                <Button variant="outline" onClick={() => router.push('/dashboard')}>My Bookings</Button>
                <Button variant="stone" onClick={() => { reset(); router.push('/'); }}>Back to Home</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function BookingPage() {
  return <Suspense fallback={<div className="container py-20 text-center"><Spinner size={32} /></div>}><BookingContent /></Suspense>;
}
