// ── USER & AUTH ─────────────────────────────────────────
export type UserRole = 'customer' | 'staff' | 'manager' | 'admin' | 'super_admin';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: UserRole;
  emailVerified: boolean;
  loyaltyPoints: number;
  avatarUrl?: string;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

// ── ACTIVITY ────────────────────────────────────────────
export interface Activity {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDesc?: string;
  category: string;
  categoryLabel: string;
  pricePerPerson: number;
  minParticipants: number;
  maxParticipants: number;
  durationMinutes: number;
  ageMinimum: number;
  icon: string;
  coverImageUrl?: string;
  galleryUrls: string[];
  badgeText?: string;
  status: 'active' | 'inactive' | 'maintenance';
  isFeatured: boolean;
  ratingAvg: number;
  reviewCount: number;
  bookingCount: number;
}

// ── SLOT ────────────────────────────────────────────────
export interface Slot {
  id: string;
  activityId: string;
  activityName?: string;
  activityIcon?: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  capacity: number;
  bookedCount: number;
  availableSpaces: number;
  status: 'open' | 'full' | 'cancelled';
}

// ── PACKAGE ─────────────────────────────────────────────
export interface Package {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice?: number;
  savingsLabel?: string;
  isFeatured: boolean;
  isActive: boolean;
  activities: { id: string; name: string; icon: string }[];
  coverImageUrl?: string;
}

// ── BOOKING ─────────────────────────────────────────────
export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'refunded' | 'no_show';

export interface Booking {
  id: string;
  reference: string;
  status: BookingStatus;
  activityName: string;
  activityIcon?: string;
  slotDate: string;
  startTime: string;
  endTime?: string;
  guestCount: number;
  guestFirstName: string;
  guestLastName: string;
  guestEmail: string;
  guestPhone?: string;
  specialNotes?: string;
  unitPrice: number;
  subtotal: number;
  discountAmount: number;
  bookingFee: number;
  totalAmount: number;
  promoCode?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  createdAt: string;
}

// ── REVIEW ──────────────────────────────────────────────
export interface Review {
  id: string;
  rating: number;
  title?: string;
  comment: string;
  createdAt: string;
  isVerified: boolean;
  helpfulCount: number;
  adminReply?: string;
  firstName?: string;
  lastInitial?: string;
  activityName?: string;
}

// ── PROMO CODE ──────────────────────────────────────────
export interface PromoCode {
  id: string;
  code: string;
  type: 'percentage' | 'flat_amount';
  discountValue: number;
  minOrderValue: number;
  maxUses?: number;
  currentUses: number;
  validUntil?: string;
  isActive: boolean;
}

// ── NOTIFICATION ────────────────────────────────────────
export interface Notification {
  id: string;
  type: 'booking' | 'payment' | 'promo' | 'system' | 'review';
  title: string;
  body: string;
  icon?: string;
  actionUrl?: string;
  isRead: boolean;
  createdAt: string;
}

// ── REPORT / KPI ────────────────────────────────────────
export interface DashboardKPIs {
  totalBookings: number;
  totalRevenue: number;
  mtdBookings: number;
  mtdRevenue: number;
  totalCustomers: number;
  activeActivities: number;
  pendingBookings: number;
  avgRating: number;
}

// ── API RESPONSE ─────────────────────────────────────────
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
  details?: { field: string; message: string }[];
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

// ── BOOKING FORM STATE ──────────────────────────────────
export interface BookingFormState {
  step: 1 | 2 | 3 | 4;
  selectedActivity: Activity | null;
  selectedSlot: Slot | null;
  selectedDate: string | null;
  guestCount: number;
  promoCode: string;
  promoApplied: boolean;
  discountAmount: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  notes: string;
  payMethod: 'card' | 'eft' | 'cash' | 'wallet';
  completedBooking: { reference: string; total: number } | null;
}
