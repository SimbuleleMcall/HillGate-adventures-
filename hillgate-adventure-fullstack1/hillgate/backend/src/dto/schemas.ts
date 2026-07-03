import { z } from 'zod';

// ── AUTH ──────────────────────────────────────────────────
export const registerSchema = z.object({
  firstName: z.string().min(2).max(100).trim(),
  lastName:  z.string().min(2).max(100).trim(),
  email:     z.string().email().toLowerCase().trim(),
  phone:     z.string().min(10).max(20).optional(),
  password:  z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email:    z.string().email().toLowerCase().trim(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
});

export const resetPasswordSchema = z.object({
  token:    z.string().min(1),
  password: z.string().min(8).max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword:     z.string().min(8).max(128),
});

export const updateProfileSchema = z.object({
  firstName: z.string().min(2).max(100).trim().optional(),
  lastName:  z.string().min(2).max(100).trim().optional(),
  phone:     z.string().max(20).optional(),
});

export type RegisterDto       = z.infer<typeof registerSchema>;
export type LoginDto          = z.infer<typeof loginSchema>;
export type ResetPasswordDto  = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;

// ── BOOKING ───────────────────────────────────────────────
export const createBookingSchema = z.object({
  slotId:       z.string().uuid(),
  guestCount:   z.number().int().min(1).max(20),
  firstName:    z.string().min(2).max(100).trim(),
  lastName:     z.string().min(2).max(100).trim(),
  email:        z.string().email().toLowerCase().trim(),
  phone:        z.string().max(20).optional(),
  notes:        z.string().max(500).optional(),
  promoCode:    z.string().max(50).optional(),
  packageId:    z.string().uuid().optional(),
  activityName: z.string().optional(),
  source:       z.string().optional(),
});

export type CreateBookingDto = z.infer<typeof createBookingSchema>;

// ── ACTIVITY ──────────────────────────────────────────────
export const createActivitySchema = z.object({
  name:            z.string().min(2).max(150).trim(),
  description:     z.string().min(10),
  shortDesc:       z.string().max(300).optional(),
  category:        z.enum(['thrill','nature','team','water','food']),
  pricePerPerson:  z.number().min(0),
  minParticipants: z.number().int().min(1).default(1),
  maxParticipants: z.number().int().min(1).default(20),
  durationMinutes: z.number().int().min(15),
  ageMinimum:      z.number().int().min(0).default(5),
  icon:            z.string().optional(),
  badgeText:       z.string().max(50).optional(),
  status:          z.enum(['active','inactive','maintenance']).default('active'),
  isFeatured:      z.boolean().default(false),
  sortOrder:       z.number().int().default(0),
});

// ── SLOT ──────────────────────────────────────────────────
export const createSlotSchema = z.object({
  activityId: z.string().uuid(),
  slotDate:   z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime:  z.string().regex(/^\d{2}:\d{2}$/),
  endTime:    z.string().regex(/^\d{2}:\d{2}$/),
  capacity:   z.number().int().min(1).max(200),
  guideId:    z.string().uuid().optional(),
  notes:      z.string().max(300).optional(),
});

// ── PROMO ─────────────────────────────────────────────────
export const createPromoSchema = z.object({
  code:          z.string().min(3).max(50).toUpperCase().trim(),
  type:          z.enum(['percentage','flat_amount']),
  discountValue: z.number().positive(),
  minOrderValue: z.number().min(0).default(0),
  maxUses:       z.number().int().positive().optional(),
  perUserLimit:  z.number().int().positive().default(1),
  validFrom:     z.string().optional(),
  validUntil:    z.string().optional(),
});

// ── REVIEW ────────────────────────────────────────────────
export const createReviewSchema = z.object({
  activityId: z.string().uuid(),
  bookingId:  z.string().uuid().optional(),
  rating:     z.number().int().min(1).max(5),
  title:      z.string().max(200).optional(),
  comment:    z.string().min(10).max(2000),
});

// ── PACKAGE ───────────────────────────────────────────────
export const createPackageSchema = z.object({
  name:          z.string().min(2).max(150).trim(),
  description:   z.string().min(10),
  price:         z.number().positive(),
  originalPrice: z.number().positive().optional(),
  savingsLabel:  z.string().max(100).optional(),
  isFeatured:    z.boolean().default(false),
  activityIds:   z.array(z.string().uuid()).optional(),
});
