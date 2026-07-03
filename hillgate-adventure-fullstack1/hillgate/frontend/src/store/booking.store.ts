import { create } from 'zustand';
import { Activity, Slot, BookingFormState } from '@/types';

type BookingStore = BookingFormState & {
  setStep:      (step: BookingFormState['step']) => void;
  setActivity:  (a: Activity) => void;
  setSlot:      (s: Slot | null) => void;
  setDate:      (d: string) => void;
  setGuests:    (n: number) => void;
  setPromo:     (code: string, discount: number) => void;
  clearPromo:   () => void;
  setGuestInfo: (info: Partial<BookingFormState>) => void;
  setPayMethod: (m: BookingFormState['payMethod']) => void;
  setCompleted: (ref: string, total: number) => void;
  reset:        () => void;
  calcTotal:    () => { subtotal: number; discount: number; fee: number; total: number };
};

const INITIAL: BookingFormState = {
  step:             1,
  selectedActivity: null,
  selectedSlot:     null,
  selectedDate:     null,
  guestCount:       1,
  promoCode:        '',
  promoApplied:     false,
  discountAmount:   0,
  firstName:        '',
  lastName:         '',
  email:            '',
  phone:            '',
  notes:            '',
  payMethod:        'card',
  completedBooking: null,
};

export const useBookingStore = create<BookingStore>((set, get) => ({
  ...INITIAL,

  setStep:      (step)  => set({ step }),
  setActivity:  (a)     => set({ selectedActivity: a, selectedSlot: null }),
  setSlot:      (s)     => set({ selectedSlot: s, ...(s ? { selectedDate: s.slotDate } : {}) }),
  setDate:      (d)     => set({ selectedDate: d, selectedSlot: null }),
  setGuests:    (n)     => set({ guestCount: Math.min(20, Math.max(1, n)) }),
  setGuestInfo: (info)  => set(info as any),
  setPayMethod: (m)     => set({ payMethod: m }),
  setCompleted: (ref, total) => set({ completedBooking: { reference: ref, total }, step: 4 }),
  clearPromo:   ()      => set({ promoCode: '', promoApplied: false, discountAmount: 0 }),
  reset:        ()      => set(INITIAL),

  setPromo: (code, discount) =>
    set({ promoCode: code, promoApplied: true, discountAmount: discount }),

  calcTotal: () => {
    const { selectedActivity, guestCount, discountAmount } = get();
    const subtotal = (selectedActivity?.pricePerPerson || 0) * guestCount;
    const discount = discountAmount;
    const fee      = 20;
    const total    = Math.max(0, subtotal - discount) + fee;
    return { subtotal, discount, fee, total };
  },
}));
