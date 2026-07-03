import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { pool } from '../config/database';
import { emailService } from '../services/email.service';
import { auditLog } from '../services/audit.service';

const PAYFAST_MERCHANT_ID = process.env.PAYFAST_MERCHANT_ID!;
const PAYFAST_MERCHANT_KEY = process.env.PAYFAST_MERCHANT_KEY!;
const PAYFAST_PASSPHRASE = process.env.PAYFAST_PASSPHRASE!;
const SANDBOX = process.env.PAYFAST_SANDBOX === 'true';

// ── Build PayFast MD5 Signature ───────────────────────────
function generateSignature(data: Record<string, string>, passPhrase?: string): string {
  let str = Object.keys(data)
    .filter(k => k !== 'signature' && data[k] !== '')
    .sort()
    .map(k => `${k}=${encodeURIComponent(data[k]).replace(/%20/g, '+')}`)
    .join('&');

  if (passPhrase) str += `&passphrase=${encodeURIComponent(passPhrase).replace(/%20/g, '+')}`;
  return crypto.createHash('md5').update(str).digest('hex');
}

// ── Verify PayFast ITN (Instant Transfer Notification) ────
function verifyPayFastNotification(data: Record<string, string>): boolean {
  const receivedSig = data.signature;
  const calculatedSig = generateSignature(data, PAYFAST_PASSPHRASE);
  return receivedSig === calculatedSig;
}

// ── INITIATE PAYMENT ──────────────────────────────────────
export async function initiatePayment(req: Request, res: Response, next: NextFunction) {
  try {
    const { bookingId } = req.body;

    const { rows: [booking] } = await pool.query(
      `SELECT b.*, a.name AS activity_name
       FROM bookings b JOIN activities a ON a.id = b.activity_id
       WHERE b.id = $1`,
      [bookingId]
    );

    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (booking.status !== 'pending') return res.status(400).json({ error: 'Booking is not in pending status' });

    // Verify ownership
    if (req.user?.id && booking.user_id && booking.user_id !== req.user.id) {
      const adminRoles = ['admin', 'super_admin'];
      if (!adminRoles.includes(req.user.role)) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }

    // Build PayFast form data
    const baseUrl = process.env.FRONTEND_URL!;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL!;

    const payfastData: Record<string, string> = {
      merchant_id: PAYFAST_MERCHANT_ID,
      merchant_key: PAYFAST_MERCHANT_KEY,
      return_url: `${baseUrl}/booking/success?ref=${booking.reference}`,
      cancel_url: `${baseUrl}/booking/cancel?ref=${booking.reference}`,
      notify_url: `${apiUrl}/api/v1/payments/notify`,
      name_first: booking.guest_first_name,
      name_last: booking.guest_last_name,
      email_address: booking.guest_email,
      m_payment_id: booking.id,
      amount: parseFloat(booking.total_amount).toFixed(2),
      item_name: `Hill Gate Adventure - ${booking.activity_name}`,
      item_description: `Booking ${booking.reference} - ${booking.guest_count} guest(s)`,
      custom_str1: booking.id,
      custom_str2: booking.reference,
    };

    payfastData.signature = generateSignature(payfastData, PAYFAST_PASSPHRASE);

    // Create pending payment record
    const { rows: [payment] } = await pool.query(
      `INSERT INTO payments (booking_id, amount, method, status, ip_address)
       VALUES ($1, $2, 'payfast', 'pending', $3) RETURNING id`,
      [booking.id, booking.total_amount, req.ip]
    );

    const payfastUrl = SANDBOX
      ? 'https://sandbox.payfast.co.za/eng/process'
      : 'https://www.payfast.co.za/eng/process';

    res.json({ payfastUrl, payfastData, paymentId: payment.id });
  } catch (err) { next(err); }
}

// ── PAYFAST WEBHOOK (ITN) ────────────────────────────────
export async function payfastWebhook(req: Request, res: Response, next: NextFunction) {
  const client = await pool.connect();
  try {
    const data = req.body as Record<string, string>;

    // 1. Verify signature
    if (!verifyPayFastNotification(data)) {
      console.error('PayFast signature verification failed');
      return res.status(400).send('Invalid signature');
    }

    // 2. Verify merchant ID
    if (data.merchant_id !== PAYFAST_MERCHANT_ID) {
      return res.status(400).send('Invalid merchant');
    }

    const bookingId = data.custom_str1;
    const paymentStatus = data.payment_status; // 'COMPLETE', 'FAILED', 'CANCELLED'
    const pfPaymentId = data.pf_payment_id;
    const amount = parseFloat(data.amount_gross);

    await client.query('BEGIN');

    // 3. Get booking and verify amount
    const { rows: [booking] } = await client.query(
      'SELECT * FROM bookings WHERE id = $1 FOR UPDATE', [bookingId]
    );

    if (!booking) {
      await client.query('ROLLBACK');
      return res.status(200).send('OK'); // Always 200 to PayFast
    }

    // Verify amount matches (prevent manipulation)
    const expectedAmount = parseFloat(booking.total_amount);
    if (Math.abs(amount - expectedAmount) > 0.01) {
      console.error(`Amount mismatch: expected ${expectedAmount}, received ${amount}`);
      await client.query('ROLLBACK');
      return res.status(200).send('OK');
    }

    if (paymentStatus === 'COMPLETE') {
      // Update payment
      await client.query(
        `UPDATE payments SET status = 'paid', gateway_reference = $1,
         gateway_response = $2, paid_at = NOW()
         WHERE booking_id = $3`,
        [pfPaymentId, JSON.stringify(data), bookingId]
      );

      // Confirm booking
      await client.query(
        `UPDATE bookings SET status = 'confirmed' WHERE id = $1 AND status = 'pending'`,
        [bookingId]
      );

      // Notify user
      if (booking.user_id) {
        await client.query(
          `INSERT INTO notifications (user_id, type, title, body)
           VALUES ($1,'payment','Payment Successful',$2)`,
          [booking.user_id, `Payment of R${amount} confirmed for booking ${booking.reference}.`]
        );
      }

      await client.query('COMMIT');

      // Send email ticket
      emailService.sendPaymentConfirmation(booking.guest_email, {
        ref: booking.reference, amount, guestName: booking.guest_first_name
      }).catch(() => {});

    } else if (paymentStatus === 'FAILED' || paymentStatus === 'CANCELLED') {
      await client.query(
        `UPDATE payments SET status = 'failed', gateway_reference = $1, gateway_response = $2
         WHERE booking_id = $3`,
        [pfPaymentId, JSON.stringify(data), bookingId]
      );
      await client.query('COMMIT');
    } else {
      await client.query('ROLLBACK');
    }

    await auditLog(null, 'payment.webhook', 'payment', bookingId, null, { status: paymentStatus, pfId: pfPaymentId }, req);
    res.status(200).send('OK');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('PayFast webhook error:', err);
    res.status(200).send('OK'); // Always 200 to prevent PayFast retries
  } finally {
    client.release();
  }
}

// ── GET PAYMENT STATUS ────────────────────────────────────
export async function getPaymentStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const { rows: [payment] } = await pool.query(
      `SELECT p.id, p.status, p.amount, p.method, p.paid_at, p.gateway_reference,
              b.reference AS booking_ref, b.status AS booking_status
       FROM payments p JOIN bookings b ON b.id = p.booking_id
       WHERE p.booking_id = $1`,
      [req.params.bookingId]
    );
    if (!payment) return res.status(404).json({ error: 'Payment not found' });
    res.json({ payment });
  } catch (err) { next(err); }
}
