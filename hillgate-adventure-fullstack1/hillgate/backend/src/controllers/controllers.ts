import { Request, Response, NextFunction } from 'express';
import { pool } from '../config/database';
import { auditLog } from '../services/audit.service';

// ══════════════════════════════════════════════════════════
//  REVIEW CONTROLLER
// ══════════════════════════════════════════════════════════
export const reviewController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { activityId, status = 'approved', page = '1', limit = '10' } = req.query as Record<string, string>;
      const offset = (parseInt(page) - 1) * parseInt(limit);
      const params: any[] = [status, parseInt(limit), offset];
      let where = 'WHERE r.status = $1';
      if (activityId) { params.unshift(activityId); where += ` AND r.activity_id = $${params.length - 2}`; }

      const { rows } = await pool.query(
        `SELECT r.id, r.rating, r.title, r.comment, r.created_at, r.is_verified, r.helpful_count,
                r.admin_reply, r.replied_at,
                u.first_name, LEFT(u.last_name,1) AS last_initial,
                a.name AS activity_name
         FROM reviews r
         LEFT JOIN users u ON u.id = r.user_id
         LEFT JOIN activities a ON a.id = r.activity_id
         ${where} ORDER BY r.created_at DESC LIMIT $${params.length-1} OFFSET $${params.length}`,
        params
      );
      res.json({ reviews: rows });
    } catch (err) { next(err); }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const { activityId, bookingId, rating, title, comment } = req.body;
      if (!req.user) return res.status(401).json({ error: 'Must be signed in to review' });
      if (rating < 1 || rating > 5) return res.status(400).json({ error: 'Rating must be 1–5' });

      // Verify booking belongs to user and is completed
      if (bookingId) {
        const { rows } = await pool.query(
          `SELECT id FROM bookings WHERE id = $1 AND user_id = $2 AND status = 'completed'`,
          [bookingId, req.user.id]
        );
        if (!rows.length) return res.status(403).json({ error: 'Can only review completed bookings' });
      }

      // Prevent duplicate review
      const { rows: dup } = await pool.query(
        'SELECT id FROM reviews WHERE activity_id = $1 AND user_id = $2',
        [activityId, req.user.id]
      );
      if (dup.length) return res.status(409).json({ error: 'You have already reviewed this activity' });

      const { rows: [review] } = await pool.query(
        `INSERT INTO reviews (user_id, booking_id, activity_id, rating, title, comment, is_verified)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
        [req.user.id, bookingId || null, activityId, rating, title || null, comment, !!bookingId]
      );

      res.status(201).json({ message: 'Review submitted for approval', reviewId: review.id });
    } catch (err) { next(err); }
  },

  async approve(req: Request, res: Response, next: NextFunction) {
    try {
      const { rows: [r] } = await pool.query(
        `UPDATE reviews SET status = 'approved', updated_at = NOW()
         WHERE id = $1 RETURNING activity_id`, [req.params.id]
      );
      if (!r) return res.status(404).json({ error: 'Review not found' });
      await auditLog(req.user!.id, 'review.approve', 'review', req.params.id, null, null, req);
      res.json({ message: 'Review approved' });
    } catch (err) { next(err); }
  },

  async reject(req: Request, res: Response, next: NextFunction) {
    try {
      await pool.query(`UPDATE reviews SET status = 'rejected' WHERE id = $1`, [req.params.id]);
      res.json({ message: 'Review rejected' });
    } catch (err) { next(err); }
  },

  async reply(req: Request, res: Response, next: NextFunction) {
    try {
      await pool.query(
        `UPDATE reviews SET admin_reply = $1, replied_at = NOW(), replied_by = $2 WHERE id = $3`,
        [req.body.reply, req.user!.id, req.params.id]
      );
      res.json({ message: 'Reply added' });
    } catch (err) { next(err); }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await pool.query('DELETE FROM reviews WHERE id = $1', [req.params.id]);
      await auditLog(req.user!.id, 'review.delete', 'review', req.params.id, null, null, req);
      res.json({ message: 'Review deleted' });
    } catch (err) { next(err); }
  },
};

// ══════════════════════════════════════════════════════════
//  SLOT CONTROLLER
// ══════════════════════════════════════════════════════════
export const slotController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { activityId, date, from, to } = req.query as Record<string, string>;
      const params: any[] = [];
      let where = 'WHERE s.slot_date >= CURRENT_DATE';
      if (activityId) { params.push(activityId); where += ` AND s.activity_id = $${params.length}`; }
      if (date) { params.push(date); where += ` AND s.slot_date = $${params.length}`; }
      if (from) { params.push(from); where += ` AND s.slot_date >= $${params.length}`; }
      if (to) { params.push(to); where += ` AND s.slot_date <= $${params.length}`; }

      const { rows } = await pool.query(
        `SELECT s.id, s.slot_date, s.start_time, s.end_time, s.capacity,
                s.booked_count, s.status, s.notes,
                a.name AS activity_name, a.icon AS activity_icon,
                (s.capacity - s.booked_count) AS available_spaces
         FROM slots s JOIN activities a ON a.id = s.activity_id
         ${where} AND s.status != 'cancelled'
         ORDER BY s.slot_date, s.start_time`,
        params
      );
      res.json({ slots: rows });
    } catch (err) { next(err); }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const { activityId, slotDate, startTime, endTime, capacity, notes } = req.body;
      const { rows: [slot] } = await pool.query(
        `INSERT INTO slots (activity_id, slot_date, start_time, end_time, capacity, notes, guide_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        [activityId, slotDate, startTime, endTime, capacity, notes || null, req.body.guideId || null]
      );
      await auditLog(req.user!.id, 'slot.create', 'slot', slot.id, null, slot, req);
      res.status(201).json({ slot });
    } catch (err) { next(err); }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { capacity, status, startTime, endTime, notes } = req.body;
      const { rows: [slot] } = await pool.query(
        `UPDATE slots SET
           capacity = COALESCE($1, capacity), status = COALESCE($2, status),
           start_time = COALESCE($3, start_time), end_time = COALESCE($4, end_time),
           notes = COALESCE($5, notes)
         WHERE id = $6 RETURNING *`,
        [capacity, status, startTime, endTime, notes, id]
      );
      if (!slot) return res.status(404).json({ error: 'Slot not found' });
      res.json({ slot });
    } catch (err) { next(err); }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const { rows: [slot] } = await pool.query(
        `UPDATE slots SET status = 'cancelled' WHERE id = $1 RETURNING *`, [req.params.id]
      );
      if (!slot) return res.status(404).json({ error: 'Slot not found' });
      await auditLog(req.user!.id, 'slot.cancel', 'slot', req.params.id, null, null, req);
      res.json({ message: 'Slot cancelled' });
    } catch (err) { next(err); }
  },
};

// ══════════════════════════════════════════════════════════
//  PROMO CONTROLLER
// ══════════════════════════════════════════════════════════
export const promoController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { rows } = await pool.query(
        `SELECT id, code, type, discount_value, min_order_value, max_uses, current_uses,
                per_user_limit, valid_from, valid_until, is_active
         FROM promo_codes ORDER BY created_at DESC`
      );
      res.json({ promos: rows });
    } catch (err) { next(err); }
  },

  async validate(req: Request, res: Response, next: NextFunction) {
    try {
      const { code, activityId, subtotal } = req.body;
      const { rows: [promo] } = await pool.query(
        `SELECT id, type, discount_value, min_order_value, max_uses, current_uses, valid_until
         FROM promo_codes
         WHERE code = $1 AND is_active = TRUE
         AND (valid_until IS NULL OR valid_until > NOW())
         AND (max_uses IS NULL OR current_uses < max_uses)`,
        [code.toUpperCase()]
      );
      if (!promo) return res.status(404).json({ error: 'Invalid or expired promo code' });
      if (subtotal < parseFloat(promo.min_order_value)) {
        return res.status(400).json({
          error: `Minimum order value of R${promo.min_order_value} required for this code`
        });
      }
      const discount = promo.type === 'percentage'
        ? (subtotal * parseFloat(promo.discount_value)) / 100
        : Math.min(parseFloat(promo.discount_value), subtotal);

      res.json({ valid: true, discount: Math.round(discount * 100) / 100, promo });
    } catch (err) { next(err); }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const { code, type, discountValue, minOrderValue, maxUses, perUserLimit, validFrom, validUntil } = req.body;
      const exists = await pool.query('SELECT id FROM promo_codes WHERE code = $1', [code.toUpperCase()]);
      if (exists.rows.length) return res.status(409).json({ error: 'Promo code already exists' });

      const { rows: [promo] } = await pool.query(
        `INSERT INTO promo_codes (code, type, discount_value, min_order_value, max_uses,
           per_user_limit, valid_from, valid_until, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [code.toUpperCase(), type, discountValue, minOrderValue || 0, maxUses || null,
         perUserLimit || 1, validFrom || new Date(), validUntil || null, req.user!.id]
      );
      await auditLog(req.user!.id, 'promo.create', 'promo', promo.id, null, { code }, req);
      res.status(201).json({ promo });
    } catch (err) { next(err); }
  },

  async toggle(req: Request, res: Response, next: NextFunction) {
    try {
      const { rows: [p] } = await pool.query(
        'UPDATE promo_codes SET is_active = NOT is_active WHERE id = $1 RETURNING code, is_active', [req.params.id]
      );
      if (!p) return res.status(404).json({ error: 'Promo not found' });
      res.json({ message: `Promo "${p.code}" ${p.is_active ? 'enabled' : 'disabled'}` });
    } catch (err) { next(err); }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await pool.query('DELETE FROM promo_codes WHERE id = $1', [req.params.id]);
      res.json({ message: 'Promo code deleted' });
    } catch (err) { next(err); }
  },
};

// ══════════════════════════════════════════════════════════
//  REPORT CONTROLLER
// ══════════════════════════════════════════════════════════
export const reportController = {
  async dashboard(req: Request, res: Response, next: NextFunction) {
    try {
      const [kpis, revenueByMonth, topActivities, bookingsByStatus, recentBookings] = await Promise.all([
        pool.query(`
          SELECT
            (SELECT COUNT(*) FROM bookings WHERE status NOT IN ('cancelled')) AS total_bookings,
            (SELECT COALESCE(SUM(total_amount),0) FROM bookings WHERE status = 'confirmed') AS total_revenue,
            (SELECT COUNT(*) FROM bookings WHERE status = 'confirmed' AND created_at >= date_trunc('month', NOW())) AS mtd_bookings,
            (SELECT COALESCE(SUM(total_amount),0) FROM bookings WHERE status = 'confirmed' AND created_at >= date_trunc('month', NOW())) AS mtd_revenue,
            (SELECT COUNT(*) FROM users WHERE role = 'customer') AS total_customers,
            (SELECT COUNT(*) FROM activities WHERE status = 'active') AS active_activities,
            (SELECT COUNT(*) FROM bookings WHERE status = 'pending') AS pending_bookings,
            (SELECT ROUND(AVG(rating)::numeric,2) FROM reviews WHERE status = 'approved') AS avg_rating
        `),
        pool.query(`
          SELECT TO_CHAR(created_at, 'Mon YYYY') AS month,
                 DATE_TRUNC('month', created_at) AS month_date,
                 COUNT(*) AS bookings,
                 COALESCE(SUM(CASE WHEN status='confirmed' THEN total_amount END), 0) AS revenue
          FROM bookings
          WHERE created_at >= NOW() - INTERVAL '6 months'
          GROUP BY month, month_date ORDER BY month_date
        `),
        pool.query(`
          SELECT a.name, a.icon, COUNT(b.id) AS bookings,
                 COALESCE(SUM(b.total_amount),0) AS revenue
          FROM activities a LEFT JOIN bookings b ON b.activity_id = a.id AND b.status = 'confirmed'
          GROUP BY a.id, a.name, a.icon ORDER BY bookings DESC LIMIT 5
        `),
        pool.query(`
          SELECT status, COUNT(*) AS count FROM bookings GROUP BY status
        `),
        pool.query(`
          SELECT b.reference, b.guest_first_name, b.guest_last_name, b.total_amount,
                 b.status, b.created_at, a.name AS activity_name
          FROM bookings b JOIN activities a ON a.id = b.activity_id
          ORDER BY b.created_at DESC LIMIT 10
        `),
      ]);

      res.json({
        kpis: kpis.rows[0],
        revenueByMonth: revenueByMonth.rows,
        topActivities: topActivities.rows,
        bookingsByStatus: bookingsByStatus.rows,
        recentBookings: recentBookings.rows,
      });
    } catch (err) { next(err); }
  },

  async exportBookings(req: Request, res: Response, next: NextFunction) {
    try {
      const { from, to, status } = req.query as Record<string, string>;
      const params: any[] = [];
      let where = 'WHERE 1=1';
      if (status) { params.push(status); where += ` AND b.status = $${params.length}`; }
      if (from) { params.push(from); where += ` AND b.created_at >= $${params.length}`; }
      if (to) { params.push(to); where += ` AND b.created_at <= $${params.length}`; }

      const { rows } = await pool.query(
        `SELECT b.reference, b.guest_first_name, b.guest_last_name, b.guest_email,
                b.guest_phone, b.guest_count, b.total_amount, b.status,
                b.created_at, a.name AS activity, s.slot_date, s.start_time
         FROM bookings b
         JOIN activities a ON a.id = b.activity_id
         JOIN slots s ON s.id = b.slot_id
         ${where} ORDER BY b.created_at DESC`,
        params
      );

      const headers = ['Reference','First Name','Last Name','Email','Phone','Guests','Total','Status','Created','Activity','Date','Time'];
      const csv = [
        headers.join(','),
        ...rows.map(r => [
          r.reference, r.guest_first_name, r.guest_last_name, r.guest_email,
          r.guest_phone || '', r.guest_count, r.total_amount, r.status,
          new Date(r.created_at).toISOString(), r.activity, r.slot_date, r.start_time
        ].map(v => `"${v}"`).join(','))
      ].join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="hillgate-bookings-${Date.now()}.csv"`);
      res.send(csv);
    } catch (err) { next(err); }
  },
};

// ══════════════════════════════════════════════════════════
//  NOTIFICATION CONTROLLER
// ══════════════════════════════════════════════════════════
export const notificationController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { rows } = await pool.query(
        `SELECT * FROM notifications
         WHERE user_id = $1 OR user_id IS NULL
         ORDER BY created_at DESC LIMIT 30`,
        [req.user!.id]
      );
      const unreadCount = rows.filter(n => !n.is_read).length;
      res.json({ notifications: rows, unreadCount });
    } catch (err) { next(err); }
  },

  async markRead(req: Request, res: Response, next: NextFunction) {
    try {
      await pool.query(
        'UPDATE notifications SET is_read = TRUE, read_at = NOW() WHERE id = $1 AND (user_id = $2 OR user_id IS NULL)',
        [req.params.id, req.user!.id]
      );
      res.json({ message: 'Marked as read' });
    } catch (err) { next(err); }
  },

  async markAllRead(req: Request, res: Response, next: NextFunction) {
    try {
      await pool.query(
        'UPDATE notifications SET is_read = TRUE, read_at = NOW() WHERE (user_id = $1 OR user_id IS NULL) AND is_read = FALSE',
        [req.user!.id]
      );
      res.json({ message: 'All notifications marked as read' });
    } catch (err) { next(err); }
  },

  async broadcast(req: Request, res: Response, next: NextFunction) {
    try {
      const { title, body, type = 'system', actionUrl } = req.body;
      await pool.query(
        `INSERT INTO notifications (user_id, type, title, body, action_url)
         VALUES (NULL, $1, $2, $3, $4)`,
        [type, title, body, actionUrl || null]
      );
      await auditLog(req.user!.id, 'notification.broadcast', 'notification', null as any, null, { title }, req);
      res.json({ message: 'Broadcast notification sent' });
    } catch (err) { next(err); }
  },
};

// ══════════════════════════════════════════════════════════
//  ADMIN CONTROLLER (settings, users, audit)
// ══════════════════════════════════════════════════════════
export const adminController = {
  async getSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const { rows } = await pool.query('SELECT key, value, type, description FROM settings ORDER BY key');
      res.json({ settings: rows });
    } catch (err) { next(err); }
  },

  async updateSetting(req: Request, res: Response, next: NextFunction) {
    try {
      const { key } = req.params;
      const { value } = req.body;
      await pool.query(
        `INSERT INTO settings (key, value, updated_by) VALUES ($1, $2, $3)
         ON CONFLICT (key) DO UPDATE SET value = $2, updated_by = $3, updated_at = NOW()`,
        [key, String(value), req.user!.id]
      );
      await auditLog(req.user!.id, 'settings.update', 'settings', null as any, null, { key, value }, req);
      res.json({ message: 'Setting updated' });
    } catch (err) { next(err); }
  },

  async listUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const { search, role, page = '1', limit = '20' } = req.query as Record<string, string>;
      const offset = (parseInt(page) - 1) * parseInt(limit);
      const params: any[] = [];
      let where = 'WHERE 1=1';
      if (role) { params.push(role); where += ` AND u.role = $${params.length}`; }
      if (search) { params.push(`%${search}%`); where += ` AND (u.email ILIKE $${params.length} OR u.first_name ILIKE $${params.length})`; }

      params.push(parseInt(limit), offset);
      const { rows } = await pool.query(
        `SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.role,
                u.is_active, u.email_verified, u.loyalty_points, u.last_login, u.created_at,
                COUNT(b.id) AS booking_count
         FROM users u LEFT JOIN bookings b ON b.user_id = u.id
         ${where}
         GROUP BY u.id
         ORDER BY u.created_at DESC
         LIMIT $${params.length-1} OFFSET $${params.length}`,
        params
      );
      res.json({ users: rows });
    } catch (err) { next(err); }
  },

  async updateUserRole(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { role } = req.body;
      const validRoles = ['customer', 'staff', 'manager', 'admin', 'super_admin'];
      if (!validRoles.includes(role)) return res.status(400).json({ error: 'Invalid role' });
      if (id === req.user!.id) return res.status(400).json({ error: 'Cannot change your own role' });
      const { rows: [u] } = await pool.query(
        'UPDATE users SET role = $1 WHERE id = $2 RETURNING first_name, email, role', [role, id]
      );
      if (!u) return res.status(404).json({ error: 'User not found' });
      await auditLog(req.user!.id, 'user.role_change', 'user', id, null, { role }, req);
      res.json({ message: `${u.first_name}'s role updated to ${role}` });
    } catch (err) { next(err); }
  },

  async toggleUserStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      if (id === req.user!.id) return res.status(400).json({ error: 'Cannot deactivate your own account' });
      const { rows: [u] } = await pool.query(
        'UPDATE users SET is_active = NOT is_active WHERE id = $1 RETURNING first_name, is_active', [id]
      );
      if (!u) return res.status(404).json({ error: 'User not found' });
      res.json({ message: `${u.first_name} ${u.is_active ? 'activated' : 'deactivated'}` });
    } catch (err) { next(err); }
  },

  async getAuditLog(req: Request, res: Response, next: NextFunction) {
    try {
      const { page = '1', limit = '50', action, userId } = req.query as Record<string, string>;
      const offset = (parseInt(page) - 1) * parseInt(limit);
      const params: any[] = [parseInt(limit), offset];
      let where = 'WHERE 1=1';
      if (action) { params.push(action); where += ` AND al.action = $${params.length}`; }
      if (userId) { params.push(userId); where += ` AND al.user_id = $${params.length}`; }

      const { rows } = await pool.query(
        `SELECT al.*, u.first_name, u.last_name, u.email
         FROM audit_logs al LEFT JOIN users u ON u.id = al.user_id
         ${where} ORDER BY al.created_at DESC
         LIMIT $1 OFFSET $2`,
        params
      );
      res.json({ logs: rows });
    } catch (err) { next(err); }
  },
};
