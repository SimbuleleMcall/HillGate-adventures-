// ════════════════════════════════════════════════════════
// src/routes/booking.routes.ts
// ════════════════════════════════════════════════════════
import { Router } from 'express';
import { createBooking, getMyBookings, getBookingById, cancelBooking, getAllBookings } from '../controllers/booking.controller';
import { authenticate, isStaffOrAbove, optionalAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createBookingSchema } from '../dto/schemas';
import { pool } from '../config/database';

const bookingRouter = Router();
bookingRouter.post('/',              optionalAuth,             validate(createBookingSchema), createBooking);
bookingRouter.get ('/my',           authenticate,              getMyBookings);
bookingRouter.get ('/',             authenticate, isStaffOrAbove, getAllBookings);
bookingRouter.get ('/:id',          authenticate,              getBookingById);
bookingRouter.patch('/:id/cancel',  authenticate,              cancelBooking);
bookingRouter.patch('/:id/confirm', authenticate, isStaffOrAbove, async (req, res, next) => {
  try {
    const { rows: [b] } = await pool.query(
      `UPDATE bookings SET status = 'confirmed' WHERE id = $1 RETURNING reference`, [req.params.id]
    );
    if (!b) return res.status(404).json({ error: 'Booking not found' });
    res.json({ message: `Booking ${b.reference} confirmed` });
  } catch (err) { next(err); }
});
export { bookingRouter };

// ════════════════════════════════════════════════════════
// src/routes/payment.routes.ts
// ════════════════════════════════════════════════════════
import { Router as PayRouter } from 'express';
import { initiatePayment, payfastWebhook, getPaymentStatus } from '../controllers/payment.controller';
import { authenticate as authPay, optionalAuth as optPay } from '../middleware/auth.middleware';

const paymentRouter = PayRouter();
paymentRouter.post('/initiate',         optPay, initiatePayment);
paymentRouter.post('/notify',                   payfastWebhook);   // PayFast ITN — no auth
paymentRouter.get ('/:bookingId/status', authPay, getPaymentStatus);
export { paymentRouter };

// ════════════════════════════════════════════════════════
// src/routes/review.routes.ts
// ════════════════════════════════════════════════════════
import { Router as RevRouter } from 'express';
import { reviewController } from '../controllers/controllers';
import { authenticate as authRev, isManagerOrAbove as mgrRev, optionalAuth as optRev } from '../middleware/auth.middleware';
import { validate as valRev } from '../middleware/validate.middleware';
import { createReviewSchema } from '../dto/schemas';

const reviewRouter = RevRouter();
reviewRouter.get ('/',             optRev,  reviewController.list);
reviewRouter.post('/',             authRev, valRev(createReviewSchema), reviewController.create);
reviewRouter.patch('/:id/approve', authRev, mgrRev, reviewController.approve);
reviewRouter.patch('/:id/reject',  authRev, mgrRev, reviewController.reject);
reviewRouter.post ('/:id/reply',   authRev, mgrRev, reviewController.reply);
reviewRouter.delete('/:id',        authRev, mgrRev, reviewController.remove);
export { reviewRouter };

// ════════════════════════════════════════════════════════
// src/routes/slot.routes.ts
// ════════════════════════════════════════════════════════
import { Router as SlotRouter } from 'express';
import { slotController } from '../controllers/controllers';
import { authenticate as authSlot, isStaffOrAbove as stfSlot } from '../middleware/auth.middleware';
import { validate as valSlot } from '../middleware/validate.middleware';
import { createSlotSchema } from '../dto/schemas';

const slotRouter = SlotRouter();
slotRouter.get ('/',    slotController.list);
slotRouter.post('/',    authSlot, stfSlot, valSlot(createSlotSchema), slotController.create);
slotRouter.put ('/:id', authSlot, stfSlot, slotController.update);
slotRouter.delete('/:id', authSlot, stfSlot, slotController.remove);
export { slotRouter };

// ════════════════════════════════════════════════════════
// src/routes/promo.routes.ts
// ════════════════════════════════════════════════════════
import { Router as PromoRouter } from 'express';
import { promoController } from '../controllers/controllers';
import { authenticate as authPromo, isManagerOrAbove as mgrPromo } from '../middleware/auth.middleware';
import { validate as valPromo } from '../middleware/validate.middleware';
import { createPromoSchema } from '../dto/schemas';

const promoRouter = PromoRouter();
promoRouter.get ('/',            authPromo, mgrPromo, promoController.list);
promoRouter.post('/validate',              promoController.validate);       // public
promoRouter.post('/',            authPromo, mgrPromo, valPromo(createPromoSchema), promoController.create);
promoRouter.patch('/:id/toggle', authPromo, mgrPromo, promoController.toggle);
promoRouter.delete('/:id',       authPromo, mgrPromo, promoController.remove);
export { promoRouter };

// ════════════════════════════════════════════════════════
// src/routes/package.routes.ts
// ════════════════════════════════════════════════════════
import { Router as PkgRouter } from 'express';
import { authenticate as authPkg, isManagerOrAbove as mgrPkg } from '../middleware/auth.middleware';
import { validate as valPkg } from '../middleware/validate.middleware';
import { createPackageSchema } from '../dto/schemas';
import { pool as pkgPool } from '../config/database';
import { auditLog } from '../services/audit.service';
import slugify from 'slugify';

const packageRouter = PkgRouter();

packageRouter.get('/', async (req, res, next) => {
  try {
    const { rows } = await pkgPool.query(
      `SELECT p.*,
         COALESCE(
           json_agg(json_build_object('id',a.id,'name',a.name,'icon',a.icon)
             ORDER BY pa.sort_order) FILTER (WHERE a.id IS NOT NULL),
           '[]'
         ) AS activities
       FROM packages p
       LEFT JOIN package_activities pa ON pa.package_id = p.id
       LEFT JOIN activities a ON a.id = pa.activity_id
       WHERE p.is_active = TRUE
       GROUP BY p.id
       ORDER BY p.is_featured DESC, p.sort_order, p.name`
    );
    res.json({ packages: rows });
  } catch (err) { next(err); }
});

packageRouter.get('/:id', async (req, res, next) => {
  try {
    const { rows: [pkg] } = await pkgPool.query('SELECT * FROM packages WHERE id = $1', [req.params.id]);
    if (!pkg) return res.status(404).json({ error: 'Package not found' });
    res.json({ package: pkg });
  } catch (err) { next(err); }
});

packageRouter.post('/', authPkg, mgrPkg, valPkg(createPackageSchema), async (req: any, res, next) => {
  try {
    const { name, description, price, originalPrice, savingsLabel, isFeatured, activityIds } = req.body;
    const slug = slugify(name, { lower: true, strict: true });
    const { rows: [pkg] } = await pkgPool.query(
      `INSERT INTO packages (name, slug, description, price, original_price, savings_label, is_featured, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [name, slug, description, price, originalPrice || null, savingsLabel || null, isFeatured || false, req.user.id]
    );
    if (activityIds?.length) {
      for (let i = 0; i < activityIds.length; i++) {
        await pkgPool.query(
          'INSERT INTO package_activities (package_id, activity_id, sort_order) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING',
          [pkg.id, activityIds[i], i]
        );
      }
    }
    await auditLog(req.user.id, 'package.create', 'package', pkg.id, null, { name }, req);
    res.status(201).json({ package: pkg });
  } catch (err) { next(err); }
});

packageRouter.put('/:id', authPkg, mgrPkg, async (req: any, res, next) => {
  try {
    const { name, description, price, isFeatured, isActive } = req.body;
    const { rows: [pkg] } = await pkgPool.query(
      `UPDATE packages SET
         name        = COALESCE($1, name),
         description = COALESCE($2, description),
         price       = COALESCE($3, price),
         is_featured = COALESCE($4, is_featured),
         is_active   = COALESCE($5, is_active)
       WHERE id = $6 RETURNING *`,
      [name, description, price, isFeatured, isActive, req.params.id]
    );
    if (!pkg) return res.status(404).json({ error: 'Package not found' });
    res.json({ package: pkg });
  } catch (err) { next(err); }
});

packageRouter.delete('/:id', authPkg, mgrPkg, async (req: any, res, next) => {
  try {
    await pkgPool.query('UPDATE packages SET is_active = FALSE WHERE id = $1', [req.params.id]);
    res.json({ message: 'Package deactivated' });
  } catch (err) { next(err); }
});

export { packageRouter };

// ════════════════════════════════════════════════════════
// src/routes/gallery.routes.ts
// ════════════════════════════════════════════════════════
import { Router as GalRouter } from 'express';
import { authenticate as authGal, isManagerOrAbove as mgrGal } from '../middleware/auth.middleware';
import { pool as galPool } from '../config/database';

const galleryRouter = GalRouter();

galleryRouter.get('/', async (req, res, next) => {
  try {
    const { activityId, featured } = req.query as Record<string, string>;
    const params: any[] = [];
    let where = 'WHERE 1=1';
    if (activityId) { params.push(activityId); where += ` AND activity_id = $${params.length}`; }
    if (featured === 'true') where += ' AND is_featured = TRUE';
    const { rows } = await galPool.query(
      `SELECT * FROM gallery ${where} ORDER BY sort_order, created_at DESC`, params
    );
    res.json({ images: rows });
  } catch (err) { next(err); }
});

galleryRouter.post('/', authGal, mgrGal, async (req: any, res, next) => {
  try {
    const { imageUrl, thumbnailUrl, caption, altText, category, activityId, isFeatured } = req.body;
    const { rows: [img] } = await galPool.query(
      `INSERT INTO gallery (image_url, thumbnail_url, caption, alt_text, category, activity_id, is_featured, uploaded_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [imageUrl, thumbnailUrl || null, caption || null, altText || null, category || null, activityId || null, isFeatured || false, req.user.id]
    );
    res.status(201).json({ image: img });
  } catch (err) { next(err); }
});

galleryRouter.delete('/:id', authGal, mgrGal, async (req, res, next) => {
  try {
    await galPool.query('DELETE FROM gallery WHERE id = $1', [req.params.id]);
    res.json({ message: 'Image deleted' });
  } catch (err) { next(err); }
});

export { galleryRouter };

// ════════════════════════════════════════════════════════
// src/routes/report.routes.ts
// ════════════════════════════════════════════════════════
import { Router as RepRouter } from 'express';
import { reportController } from '../controllers/controllers';
import { authenticate as authRep, isManagerOrAbove as mgrRep } from '../middleware/auth.middleware';

const reportRouter = RepRouter();
reportRouter.get('/dashboard',        authRep, mgrRep, reportController.dashboard);
reportRouter.get('/export/bookings',  authRep, mgrRep, reportController.exportBookings);
export { reportRouter };

// ════════════════════════════════════════════════════════
// src/routes/notification.routes.ts
// ════════════════════════════════════════════════════════
import { Router as NotifRouter } from 'express';
import { notificationController } from '../controllers/controllers';
import { authenticate as authNotif, isManagerOrAbove as mgrNotif } from '../middleware/auth.middleware';

const notifRouter = NotifRouter();
notifRouter.get ('/',           authNotif, notificationController.list);
notifRouter.patch('/:id/read',  authNotif, notificationController.markRead);
notifRouter.patch('/read-all',  authNotif, notificationController.markAllRead);
notifRouter.post ('/broadcast', authNotif, mgrNotif, notificationController.broadcast);
export { notifRouter };

// ════════════════════════════════════════════════════════
// src/routes/admin.routes.ts
// ════════════════════════════════════════════════════════
import { Router as AdminRouter } from 'express';
import { adminController } from '../controllers/controllers';
import { authenticate as authAdmin, isAdmin, isManagerOrAbove as mgrAdmin } from '../middleware/auth.middleware';

const adminRouter = AdminRouter();
adminRouter.get ('/settings',           authAdmin, mgrAdmin,  adminController.getSettings);
adminRouter.put ('/settings/:key',      authAdmin, isAdmin,   adminController.updateSetting);
adminRouter.get ('/users',              authAdmin, isAdmin,   adminController.listUsers);
adminRouter.patch('/users/:id/role',    authAdmin, isAdmin,   adminController.updateUserRole);
adminRouter.patch('/users/:id/toggle',  authAdmin, isAdmin,   adminController.toggleUserStatus);
adminRouter.get ('/audit-log',          authAdmin, isAdmin,   adminController.getAuditLog);
export { adminRouter };

// ════════════════════════════════════════════════════════
// src/routes/user.routes.ts
// ════════════════════════════════════════════════════════
import { Router as UserRouter } from 'express';
import { authenticate as authUser } from '../middleware/auth.middleware';
import { validate as valUser } from '../middleware/validate.middleware';
import { updateProfileSchema } from '../dto/schemas';
import { pool as userPool } from '../config/database';

const userRouter = UserRouter();
userRouter.put('/profile', authUser, valUser(updateProfileSchema), async (req: any, res, next) => {
  try {
    const { firstName, lastName, phone } = req.body;
    const { rows: [u] } = await userPool.query(
      `UPDATE users SET
         first_name = COALESCE($1, first_name),
         last_name  = COALESCE($2, last_name),
         phone      = COALESCE($3, phone),
         updated_at = NOW()
       WHERE id = $4
       RETURNING id, first_name, last_name, email, phone, role, loyalty_points`,
      [firstName || null, lastName || null, phone || null, req.user.id]
    );
    res.json({ user: u });
  } catch (err) { next(err); }
});
export { userRouter };
