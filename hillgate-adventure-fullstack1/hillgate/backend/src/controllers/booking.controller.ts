import { Request, Response, NextFunction } from 'express';
import { pool } from '../config/database';
import { emailService } from '../services/email.service';
import { auditLog } from '../services/audit.service';
import { CreateBookingDto } from '../dto/schemas';

// ── BUSINESS LOGIC: Calculate booking price ───────────────
async function calculateBookingPrice(
  activityId: string,
  guestCount: number,
  promoCode?: string
): Promise<{
  unitPrice: number;
  subtotal: number;
  discountAmount: number;
  bookingFee: number;
  totalAmount: number;
  promoCodeId: string | null;
}> {
  // Get activity price
  const { rows: [activity] } = await pool.query(
    'SELECT price_per_person FROM activities WHERE id = $1 AND status = $2',
    [activityId, 'active']
  );
  if (!activity) throw Object.assign(new Error('Activity not found or unavailable'), { status: 404 });

  const { rows: [settings] } = await pool.query(
    'SELECT value FROM settings WHERE key = $1', ['booking_fee']
  );

  const unitPrice = parseFloat(activity.price_per_person);
  const subtotal = unitPrice * guestCount;
  const bookingFee = parseFloat(settings?.value || '20');
  let discountAmount = 0;
  let promoCodeId: string | null = null;

  if (promoCode) {
    const { rows: [promo] } = await pool.query(
      `SELECT id, type, discount_value, max_uses, current_uses, min_order_value, valid_until
       FROM promo_codes WHERE code = $1 AND is_active = TRUE
       AND (valid_until IS NULL OR valid_until > NOW())
       AND (max_uses IS NULL OR current_uses < max_uses)`,
      [promoCode.toUpperCase()]
    );

    if (promo && subtotal >= parseFloat(promo.min_order_value)) {
      promoCodeId = promo.id;
      discountAmount = promo.type === 'percentage'
        ? Math.round((subtotal * parseFloat(promo.discount_value)) / 100 * 100) / 100
        : Math.min(parseFloat(promo.discount_value), subtotal);
    }
  }

  const totalAmount = Math.max(0, subtotal - discountAmount) + bookingFee;
  return { unitPrice, subtotal, discountAmount, bookingFee, totalAmount, promoCodeId };
}

// ── CREATE BOOKING ────────────────────────────────────────
export async function createBooking(req: Request, res: Response, next: NextFunction) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const body = req.body as CreateBookingDto;

    // 1. Verify slot exists and has capacity — use SELECT FOR UPDATE to lock row
    const { rows: [slot] } = await client.query(
      `SELECT s.id, s.activity_id, s.capacity, s.booked_count, s.status,
              s.slot_date, s.start_time, s.end_time
       FROM slots s
       WHERE s.id = $1 AND s.status = 'open'
       FOR UPDATE`,
      [body.slotId]
    );

    if (!slot) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Time slot is not available' });
    }

    const available = slot.capacity - slot.booked_count;
    if (available < body.guestCount) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        error: `Only ${available} spot${available === 1 ? '' : 's'} remaining in this slot`,
        available
      });
    }

    // 2. Calculate pricing
    const pricing = await calculateBookingPrice(slot.activity_id, body.guestCount, body.promoCode);

    // 3. Insert booking
    const { rows: [booking] } = await client.query(
      `INSERT INTO bookings (
        user_id, slot_id, activity_id, package_id,
        guest_first_name, guest_last_name, guest_email, guest_phone,
        guest_count, special_notes,
        unit_price, subtotal, discount_amount, booking_fee, total_amount,
        promo_code_id, status, ip_address, user_agent, source
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'pending',$17,$18,$19)
      RETURNING id, reference, total_amount, status`,
      [
        req.user?.id || null,
        body.slotId, slot.activity_id,
        body.packageId || null,
        body.firstName.trim(), body.lastName.trim(),
        body.email.toLowerCase().trim(), body.phone?.trim(),
        body.guestCount, body.notes || null,
        pricing.unitPrice, pricing.subtotal, pricing.discountAmount,
        pricing.bookingFee, pricing.totalAmount,
        pricing.promoCodeId,
        req.ip, req.headers['user-agent'] || null,
        body.source || 'website',
      ]
    );

    // 4. Increment promo code usage
    if (pricing.promoCodeId) {
      await client.query(
        'UPDATE promo_codes SET current_uses = current_uses + 1 WHERE id = $1',
        [pricing.promoCodeId]
      );
      await client.query(
        'INSERT INTO promo_usages (promo_id, user_id, booking_id) VALUES ($1,$2,$3)',
        [pricing.promoCodeId, req.user?.id || null, booking.id]
      );
    }

    // 5. Update slot count (also handled by DB trigger, but explicit for clarity)
    const newCount = slot.booked_count + body.guestCount;
    if (newCount >= slot.capacity) {
      await client.query('UPDATE slots SET status = $1, booked_count = $2 WHERE id = $3', ['full', newCount, slot.id]);
    } else {
      await client.query('UPDATE slots SET booked_count = $1 WHERE id = $2', [newCount, slot.id]);
    }

    // 6. Create notification for user
    if (req.user?.id) {
      await client.query(
        `INSERT INTO notifications (user_id, type, title, body, action_url)
         VALUES ($1,'booking',$2,$3,$4)`,
        [
          req.user.id,
          'Booking Received',
          `Your booking ${booking.reference} is being processed.`,
          `/dashboard/bookings/${booking.id}`
        ]
      );
    }

    await client.query('COMMIT');

    // 7. Send confirmation email (non-blocking)
    emailService.sendBookingConfirmation(body.email, {
      ref: booking.reference,
      guestName: body.firstName,
      activity: body.activityName || 'Your Activity',
      date: slot.slot_date,
      startTime: slot.start_time,
      guests: body.guestCount,
      total: pricing.totalAmount,
    }).catch(() => {});

    await auditLog(req.user?.id || null, 'booking.create', 'booking', booking.id, null, { ref: booking.reference }, req);

    res.status(201).json({
      message: 'Booking created successfully',
      booking: {
        id: booking.id,
        reference: booking.reference,
        status: booking.status,
        total: pricing.totalAmount,
      }
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

// ── GET MY BOOKINGS ───────────────────────────────────────
export async function getMyBookings(req: Request, res: Response, next: NextFunction) {
  try {
    const page = parseInt(req.query.page as string || '1');
    const limit = parseInt(req.query.limit as string || '10');
    const offset = (page - 1) * limit;

    const { rows } = await pool.query(
      `SELECT b.id, b.reference, b.status, b.guest_count, b.total_amount,
              b.special_notes, b.created_at,
              a.name AS activity_name, a.icon AS activity_icon,
              s.slot_date, s.start_time, s.end_time,
              p.id AS payment_id, p.status AS payment_status
       FROM bookings b
       JOIN activities a ON a.id = b.activity_id
       JOIN slots s ON s.id = b.slot_id
       LEFT JOIN payments p ON p.booking_id = b.id
       WHERE b.user_id = $1
       ORDER BY b.created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.user!.id, limit, offset]
    );

    const { rows: [{ count }] } = await pool.query(
      'SELECT COUNT(*) FROM bookings WHERE user_id = $1', [req.user!.id]
    );

    res.set('X-Total-Count', count);
    res.json({ bookings: rows, total: parseInt(count), page, limit });
  } catch (err) { next(err); }
}

// ── GET BOOKING BY ID ─────────────────────────────────────
export async function getBookingById(req: Request, res: Response, next: NextFunction) {
  try {
    const { rows: [booking] } = await pool.query(
      `SELECT b.*, a.name AS activity_name, a.icon AS activity_icon,
              s.slot_date, s.start_time, s.end_time,
              p.status AS payment_status, p.method AS payment_method,
              p.gateway_reference
       FROM bookings b
       JOIN activities a ON a.id = b.activity_id
       JOIN slots s ON s.id = b.slot_id
       LEFT JOIN payments p ON p.booking_id = b.id
       WHERE b.id = $1`,
      [req.params.id]
    );

    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    // Only owner or admin can view
    const userRole = req.user?.role || '';
    const isAdmin = ['admin', 'super_admin', 'manager', 'staff'].includes(userRole);
    if (!isAdmin && booking.user_id !== req.user?.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ booking });
  } catch (err) { next(err); }
}

// ── CANCEL BOOKING ────────────────────────────────────────
export async function cancelBooking(req: Request, res: Response, next: NextFunction) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: [booking] } = await client.query(
      'SELECT * FROM bookings WHERE id = $1 FOR UPDATE',
      [req.params.id]
    );

    if (!booking) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Booking not found' });
    }

    // Auth check
    const userRole = req.user?.role || '';
    const isAdmin = ['admin', 'super_admin'].includes(userRole);
    if (!isAdmin && booking.user_id !== req.user?.id) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'Access denied' });
    }

    if (['cancelled', 'refunded', 'completed'].includes(booking.status)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: `Cannot cancel a booking with status: ${booking.status}` });
    }

    // Check cancellation window (48h)
    const { rows: [settings] } = await client.query(
      'SELECT value FROM settings WHERE key = $1', ['cancellation_hours']
    );
    const cancelHours = parseInt(settings?.value || '48');

    const slot = await client.query('SELECT slot_date, start_time FROM slots WHERE id = $1', [booking.slot_id]);
    const slotDateTime = new Date(`${slot.rows[0].slot_date}T${slot.rows[0].start_time}`);
    const hoursUntil = (slotDateTime.getTime() - Date.now()) / 3600000;
    const fullRefund = hoursUntil >= cancelHours;

    // Update booking
    await client.query(
      `UPDATE bookings SET status = 'cancelled', cancellation_reason = $1,
       cancelled_by = $2, cancelled_at = NOW() WHERE id = $3`,
      [req.body.reason || 'Customer request', req.user?.id || null, booking.id]
    );

    // Free up slot capacity
    await client.query(
      `UPDATE slots SET booked_count = booked_count - $1,
       status = CASE WHEN booked_count - $1 < capacity THEN 'open' ELSE status END
       WHERE id = $2`,
      [booking.guest_count, booking.slot_id]
    );

    // Update payment status if applicable
    if (fullRefund) {
      await client.query(
        `UPDATE payments SET status = 'refunded', refund_amount = $1, refunded_at = NOW()
         WHERE booking_id = $2 AND status = 'paid'`,
        [booking.total_amount, booking.id]
      );
    } else {
      await client.query(
        `UPDATE payments SET status = 'partially_refunded', refund_amount = $1, refunded_at = NOW()
         WHERE booking_id = $2 AND status = 'paid'`,
        [booking.total_amount * 0.5, booking.id]
      );
    }

    // Notify user
    if (booking.user_id) {
      await client.query(
        `INSERT INTO notifications (user_id, type, title, body)
         VALUES ($1,'booking','Booking Cancelled',$2)`,
        [booking.user_id, `Your booking ${booking.reference} has been cancelled. ${fullRefund ? 'A full refund will be processed within 3–5 business days.' : '50% refund will be processed.'}`]
      );
    }

    await client.query('COMMIT');

    emailService.sendCancellationEmail(booking.guest_email, {
      ref: booking.reference, guestName: booking.guest_first_name, fullRefund
    }).catch(() => {});

    await auditLog(req.user?.id || null, 'booking.cancel', 'booking', booking.id,
      { status: 'confirmed' }, { status: 'cancelled' }, req);

    res.json({
      message: 'Booking cancelled successfully',
      refund: fullRefund ? 'Full refund will be processed in 3–5 business days' : '50% refund (late cancellation)',
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

// ── ADMIN: ALL BOOKINGS ───────────────────────────────────
export async function getAllBookings(req: Request, res: Response, next: NextFunction) {
  try {
    const page = parseInt(req.query.page as string || '1');
    const limit = parseInt(req.query.limit as string || '20');
    const offset = (page - 1) * limit;
    const { status, search, date } = req.query as Record<string, string>;

    let query = `
      SELECT b.id, b.reference, b.status, b.guest_count, b.total_amount,
             b.guest_first_name, b.guest_last_name, b.guest_email, b.created_at,
             a.name AS activity_name, a.icon AS activity_icon,
             s.slot_date, s.start_time
      FROM bookings b
      JOIN activities a ON a.id = b.activity_id
      JOIN slots s ON s.id = b.slot_id
      WHERE 1=1`;

    const params: any[] = [];
    if (status) { params.push(status); query += ` AND b.status = $${params.length}`; }
    if (date) { params.push(date); query += ` AND s.slot_date = $${params.length}`; }
    if (search) {
      params.push(`%${search}%`);
      query += ` AND (b.reference ILIKE $${params.length} OR b.guest_first_name ILIKE $${params.length} OR b.guest_email ILIKE $${params.length})`;
    }

    const countQuery = query.replace(/SELECT.*FROM/, 'SELECT COUNT(*) FROM').split('ORDER BY')[0];
    const { rows: [{ count }] } = await pool.query(countQuery, params);

    params.push(limit, offset);
    query += ` ORDER BY b.created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const { rows } = await pool.query(query, params);
    res.set('X-Total-Count', count);
    res.json({ bookings: rows, total: parseInt(count), page, limit });
  } catch (err) { next(err); }
}
