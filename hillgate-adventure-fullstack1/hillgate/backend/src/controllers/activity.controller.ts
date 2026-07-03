import { Request, Response, NextFunction } from 'express';
import slugify from 'slugify';
import { pool } from '../config/database';
import { auditLog } from '../services/audit.service';

// ── LIST ACTIVITIES ───────────────────────────────────────
export async function listActivities(req: Request, res: Response, next: NextFunction) {
  try {
    const { category, status = 'active', featured, search, sort = 'sort_order', page = '1', limit = '20' } = req.query as Record<string, string>;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const params: any[] = [];
    let where = 'WHERE 1=1';

    if (status) { params.push(status); where += ` AND a.status = $${params.length}`; }
    if (category) { params.push(category); where += ` AND ac.name = $${params.length}`; }
    if (featured === 'true') where += ' AND a.is_featured = TRUE';
    if (search) { params.push(`%${search}%`); where += ` AND a.name ILIKE $${params.length}`; }

    const orderMap: Record<string, string> = {
      sort_order: 'a.sort_order ASC',
      price_asc: 'a.price_per_person ASC',
      price_desc: 'a.price_per_person DESC',
      rating: 'a.rating_avg DESC',
      popular: 'a.booking_count DESC',
    };
    const order = orderMap[sort] || 'a.sort_order ASC';

    const countParams = [...params];
    const { rows: [{ count }] } = await pool.query(
      `SELECT COUNT(*) FROM activities a LEFT JOIN activity_categories ac ON ac.id = a.category_id ${where}`,
      countParams
    );

    params.push(parseInt(limit), offset);
    const { rows } = await pool.query(
      `SELECT a.id, a.name, a.slug, a.short_desc, a.price_per_person,
              a.duration_minutes, a.min_participants, a.max_participants,
              a.icon, a.cover_image_url, a.badge_text, a.status, a.is_featured,
              a.rating_avg, a.review_count, a.booking_count, a.age_minimum,
              ac.name AS category, ac.label AS category_label
       FROM activities a
       LEFT JOIN activity_categories ac ON ac.id = a.category_id
       ${where}
       ORDER BY ${order}
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.set('X-Total-Count', count);
    res.json({ activities: rows, total: parseInt(count), page: parseInt(page), limit: parseInt(limit) });
  } catch (err) { next(err); }
}

// ── GET ONE ACTIVITY ──────────────────────────────────────
export async function getActivity(req: Request, res: Response, next: NextFunction) {
  try {
    const { idOrSlug } = req.params;
    const col = idOrSlug.includes('-') && idOrSlug.length < 36 ? 'a.slug' : (idOrSlug.length === 36 ? 'a.id' : 'a.slug');
    const { rows: [activity] } = await pool.query(
      `SELECT a.*, ac.name AS category, ac.label AS category_label
       FROM activities a
       LEFT JOIN activity_categories ac ON ac.id = a.category_id
       WHERE ${col} = $1`,
      [idOrSlug]
    );
    if (!activity) return res.status(404).json({ error: 'Activity not found' });

    // Get upcoming slots
    const { rows: slots } = await pool.query(
      `SELECT id, slot_date, start_time, end_time, capacity, booked_count, status
       FROM slots
       WHERE activity_id = $1 AND slot_date >= CURRENT_DATE AND status != 'cancelled'
       ORDER BY slot_date, start_time LIMIT 20`,
      [activity.id]
    );

    // Get recent reviews
    const { rows: reviews } = await pool.query(
      `SELECT r.id, r.rating, r.title, r.comment, r.created_at, r.is_verified,
              u.first_name, LEFT(u.last_name, 1) AS last_initial
       FROM reviews r
       LEFT JOIN users u ON u.id = r.user_id
       WHERE r.activity_id = $1 AND r.status = 'approved'
       ORDER BY r.created_at DESC LIMIT 5`,
      [activity.id]
    );

    res.json({ activity, slots, reviews });
  } catch (err) { next(err); }
}

// ── CREATE ACTIVITY ───────────────────────────────────────
export async function createActivity(req: Request, res: Response, next: NextFunction) {
  try {
    const b = req.body;
    const slug = slugify(b.name, { lower: true, strict: true });

    // Check slug uniqueness
    const { rows: existing } = await pool.query('SELECT id FROM activities WHERE slug = $1', [slug]);
    const finalSlug = existing.length ? `${slug}-${Date.now()}` : slug;

    const { rows: [cat] } = await pool.query('SELECT id FROM activity_categories WHERE name = $1', [b.category]);

    const { rows: [activity] } = await pool.query(
      `INSERT INTO activities (name, slug, description, short_desc, category_id,
        price_per_person, min_participants, max_participants, duration_minutes,
        age_minimum, icon, badge_text, status, is_featured, sort_order, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
       RETURNING *`,
      [b.name, finalSlug, b.description, b.shortDesc, cat?.id || null,
       b.price, b.minParticipants || 1, b.maxParticipants || 20,
       b.durationMinutes || 120, b.ageMinimum || 5,
       b.icon || '⭐', b.badgeText || null,
       b.status || 'active', b.isFeatured || false,
       b.sortOrder || 0, req.user!.id]
    );

    await auditLog(req.user!.id, 'activity.create', 'activity', activity.id, null, { name: b.name }, req);
    res.status(201).json({ activity });
  } catch (err) { next(err); }
}

// ── UPDATE ACTIVITY ───────────────────────────────────────
export async function updateActivity(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const { rows: [old] } = await pool.query('SELECT * FROM activities WHERE id = $1', [id]);
    if (!old) return res.status(404).json({ error: 'Activity not found' });
    const b = req.body;
    const { rows: [activity] } = await pool.query(
      `UPDATE activities SET
        name = COALESCE($1, name), description = COALESCE($2, description),
        short_desc = COALESCE($3, short_desc), price_per_person = COALESCE($4, price_per_person),
        max_participants = COALESCE($5, max_participants), duration_minutes = COALESCE($6, duration_minutes),
        icon = COALESCE($7, icon), badge_text = COALESCE($8, badge_text),
        status = COALESCE($9, status), is_featured = COALESCE($10, is_featured)
       WHERE id = $11 RETURNING *`,
      [b.name, b.description, b.shortDesc, b.price, b.maxParticipants,
       b.durationMinutes, b.icon, b.badgeText, b.status, b.isFeatured, id]
    );
    await auditLog(req.user!.id, 'activity.update', 'activity', id, old, b, req);
    res.json({ activity });
  } catch (err) { next(err); }
}

// ── DELETE ACTIVITY ───────────────────────────────────────
export async function deleteActivity(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    // Soft delete
    const { rows: [act] } = await pool.query(
      `UPDATE activities SET status = 'inactive' WHERE id = $1 RETURNING name`, [id]
    );
    if (!act) return res.status(404).json({ error: 'Activity not found' });
    await auditLog(req.user!.id, 'activity.delete', 'activity', id, { status: 'active' }, { status: 'inactive' }, req);
    res.json({ message: `Activity "${act.name}" deactivated` });
  } catch (err) { next(err); }
}
