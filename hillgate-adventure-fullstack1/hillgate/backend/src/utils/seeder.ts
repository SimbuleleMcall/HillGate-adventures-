import 'dotenv/config';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function seed() {
  const client = await pool.connect();
  console.log('🌱 Seeding Hill Gate Adventure database…');

  try {
    await client.query('BEGIN');

    // ── Admin user ────────────────────────────────────────
    const adminHash = await bcrypt.hash('admin123', 12);
    const userHash  = await bcrypt.hash('user123',  12);

    await client.query(`
      INSERT INTO users (first_name, last_name, email, phone, password_hash, role, email_verified)
      VALUES
        ('Admin',  'User',    'admin@hga.co.za', '+27310000000', $1, 'admin',    TRUE),
        ('Thabo',  'Mokoena', 'user@hga.co.za',  '+27820000000', $2, 'customer', TRUE),
        ('Priya',  'Naidoo',  'priya@hga.co.za', '+27821111111', $1, 'staff',    TRUE),
        ('Lungelo','Dube',    'lungelo@hga.co.za','+27822222222', $1, 'manager',  TRUE)
      ON CONFLICT (email) DO NOTHING
    `, [adminHash, userHash]);

    console.log('  ✓ Users seeded');

    // ── Activity categories ───────────────────────────────
    await client.query(`
      INSERT INTO activity_categories (name, label, icon, sort_order) VALUES
        ('thrill', 'Thrill Seekers',    '🏍️', 1),
        ('nature', 'Nature & Wildlife', '🌿', 2),
        ('team',   'Team Activities',   '💪', 3),
        ('water',  'Water Experiences', '⛵', 4),
        ('food',   'Food & Dining',     '🍖', 5)
      ON CONFLICT (name) DO NOTHING
    `);

    // ── Activities ────────────────────────────────────────
    const { rows: cats } = await client.query('SELECT id, name FROM activity_categories');
    const catMap = Object.fromEntries(cats.map((c: any) => [c.name, c.id]));

    const activities = [
      { name: 'Quad Biking',     slug: 'quad-biking',     cat: 'thrill', price: 280, min: 1,  max: 8,  dur: 120, age: 12, icon: '🏍️', badge: 'Most Popular', featured: true,  sortOrder: 1,
        desc: 'Tear through rugged off-road trails on powerful quad bikes. Helmets, gloves, and a full safety briefing are provided before you hit the track.' },
      { name: 'Horseback Riding',slug: 'horseback-riding', cat: 'nature', price: 250, min: 1,  max: 10, dur: 90,  age: 5,  icon: '🐴', badge: 'Family Favourite', featured: true, sortOrder: 2,
        desc: 'Guided trail rides through the scenic KZN Midlands countryside. Suitable for all skill levels from complete beginners to experienced riders.' },
      { name: 'Paintball',       slug: 'paintball',        cat: 'thrill', price: 195, min: 4,  max: 20, dur: 120, age: 10, icon: '🎯', badge: 'Group Special', featured: true,  sortOrder: 3,
        desc: 'Intense team paintball battles on our custom-designed multi-zone arena. All equipment including masks, guns, and ammunition fully provided.' },
      { name: 'Hiking',          slug: 'hiking',           cat: 'nature', price: 95,  min: 1,  max: 15, dur: 180, age: 5,  icon: '🏔️', badge: null, featured: false, sortOrder: 4,
        desc: 'Guided nature hikes through indigenous forest, grassland, and stunning midlands scenery. Multiple difficulty levels available.' },
      { name: 'River Boat Ride', slug: 'river-boat-ride',  cat: 'water',  price: 175, min: 2,  max: 12, dur: 60,  age: 3,  icon: '⛵', badge: 'New!', featured: true,  sortOrder: 5,
        desc: 'Peaceful guided river boat cruises with stunning valley views. Ideal for families, couples, and guests looking for a relaxing experience.' },
      { name: 'Tug of War',      slug: 'tug-of-war',       cat: 'team',   price: 75,  min: 8,  max: 30, dur: 60,  age: 5,  icon: '💪', badge: null, featured: false, sortOrder: 6,
        desc: 'Classic team tug of war — the ultimate test of teamwork and strength. Perfect for corporate team-building and group fun days.' },
      { name: 'Sack Jumping',    slug: 'sack-jumping',     cat: 'team',   price: 65,  min: 2,  max: 30, dur: 45,  age: 4,  icon: '🥇', badge: null, featured: false, sortOrder: 7,
        desc: 'Old-school sack race fun for all ages. Competitive, hilarious, and great for parties, team events, and family days out.' },
      { name: 'Obstacle Course', slug: 'obstacle-course',  cat: 'team',   price: 185, min: 4,  max: 16, dur: 150, age: 10, icon: '🚧', badge: 'Challenge', featured: false, sortOrder: 8,
        desc: 'A multi-stage obstacle circuit designed to test teamwork, agility, and endurance. Rope climbs, crawl nets, water obstacles, and more.' },
      { name: 'Food Stalls',     slug: 'food-stalls',      cat: 'food',   price: 0,   min: 1,  max: 100,dur: 480, age: 0,  icon: '🍖', badge: 'Included', featured: false, sortOrder: 9,
        desc: 'Local vendors serving authentic KZN cuisine, traditional braai, fresh salads, and refreshments. Open all day for all guests on site.' },
    ];

    const actIds: Record<string, string> = {};
    for (const a of activities) {
      const { rows: [act] } = await client.query(
        `INSERT INTO activities
           (name, slug, description, short_desc, category_id, price_per_person,
            min_participants, max_participants, duration_minutes, age_minimum,
            icon, badge_text, status, is_featured, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'active',$13,$14)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [a.name, a.slug, a.desc, a.desc.substring(0, 120),
         catMap[a.cat], a.price, a.min, a.max, a.dur, a.age,
         a.icon, a.badge, a.featured, a.sortOrder]
      );
      actIds[a.slug] = act.id;
    }

    console.log('  ✓ Activities seeded');

    // ── Packages ──────────────────────────────────────────
    const packages = [
      {
        name: 'Adventure Starter', slug: 'adventure-starter',
        desc: 'Perfect for first-timers and solo adventurers exploring Hill Gate for the first time.',
        price: 380, originalPrice: 455, savings: 'Save R75', featured: false,
        activities: ['quad-biking', 'hiking'],
      },
      {
        name: 'Adventure Family', slug: 'adventure-family',
        desc: 'The ultimate family day out — memories that will last a lifetime for the whole family.',
        price: 980, originalPrice: 1200, savings: 'Save R220', featured: true,
        activities: ['horseback-riding', 'river-boat-ride', 'sack-jumping', 'tug-of-war'],
      },
      {
        name: 'Adventure VIP', slug: 'adventure-vip',
        desc: 'Premium all-day access with private guide, priority booking, and full activities.',
        price: 1450, originalPrice: 1830, savings: 'Save R380', featured: false,
        activities: ['quad-biking', 'paintball', 'horseback-riding', 'obstacle-course'],
      },
    ];

    for (const p of packages) {
      const { rows: [pkg] } = await client.query(
        `INSERT INTO packages (name, slug, description, price, original_price, savings_label, is_featured)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [p.name, p.slug, p.desc, p.price, p.originalPrice, p.savings, p.featured]
      );
      for (let i = 0; i < p.activities.length; i++) {
        const actId = actIds[p.activities[i]];
        if (actId) {
          await client.query(
            `INSERT INTO package_activities (package_id, activity_id, sort_order)
             VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`,
            [pkg.id, actId, i]
          );
        }
      }
    }

    console.log('  ✓ Packages seeded');

    // ── Time slots (next 14 days) ─────────────────────────
    const slotTemplates = [
      { slug: 'quad-biking',     slots: [['08:00','10:00',8],['10:30','12:30',8],['15:30','17:30',8]] },
      { slug: 'horseback-riding',slots: [['09:00','10:30',10],['14:00','15:30',10]] },
      { slug: 'paintball',       slots: [['10:00','12:00',20],['14:00','16:00',20]] },
      { slug: 'river-boat-ride', slots: [['09:30','10:30',12],['11:00','12:00',12],['15:00','16:00',12]] },
      { slug: 'hiking',          slots: [['08:00','11:00',15],['13:00','16:00',15]] },
      { slug: 'obstacle-course', slots: [['09:00','11:30',16]] },
    ];

    const today = new Date();
    for (let d = 1; d <= 14; d++) {
      const date = new Date(today);
      date.setDate(today.getDate() + d);
      const dateStr = date.toISOString().split('T')[0];
      // Skip Mondays (maintenance day)
      if (date.getDay() === 1) continue;

      for (const tmpl of slotTemplates) {
        const actId = actIds[tmpl.slug];
        if (!actId) continue;
        for (const [start, end, cap] of tmpl.slots) {
          await client.query(
            `INSERT INTO slots (activity_id, slot_date, start_time, end_time, capacity)
             VALUES ($1,$2,$3,$4,$5)
             ON CONFLICT (activity_id, slot_date, start_time) DO NOTHING`,
            [actId, dateStr, start, end, cap]
          );
        }
      }
    }

    console.log('  ✓ Time slots seeded (next 14 days)');

    // ── Promo codes ───────────────────────────────────────
    await client.query(`
      INSERT INTO promo_codes (code, type, discount_value, min_order_value, max_uses, valid_until)
      VALUES
        ('FAMILYFUN', 'percentage', 30, 500,  100, NOW() + INTERVAL '30 days'),
        ('HGA15',     'percentage', 15, 100,  500, NOW() + INTERVAL '90 days'),
        ('CORP100',   'flat_amount',100, 1000, 50,  NOW() + INTERVAL '60 days'),
        ('WELCOME10', 'percentage', 10, 0,    1000, NOW() + INTERVAL '180 days')
      ON CONFLICT (code) DO NOTHING
    `);

    console.log('  ✓ Promo codes seeded');

    // ── Reviews ───────────────────────────────────────────
    const { rows: [customer] } = await client.query(
      `SELECT id FROM users WHERE email = 'user@hga.co.za'`
    );
    if (customer && actIds['quad-biking']) {
      const reviewData = [
        { slug: 'quad-biking',     rating: 5, title: 'Absolutely incredible!',
          comment: 'Quad biking was absolutely incredible! The staff were professional and made sure we were safe the whole time. The trails were challenging but so much fun. Already planning to come back for the paintball next month.' },
        { slug: 'horseback-riding',rating: 5, title: 'Magical trail experience',
          comment: 'The horseback trail was magical — stunning views of the KZN midlands that took our breath away. Our guide was incredibly knowledgeable about the local flora and fauna. Patient with beginners too.' },
        { slug: 'paintball',       rating: 4, title: 'Great corporate day out',
          comment: 'Brought 15 colleagues for a corporate team-building day. The obstacle course was the perfect challenge and the paintball got very competitive! Food stalls were great too. Highly recommend for groups.' },
        { slug: 'river-boat-ride', rating: 5, title: 'Peaceful and beautiful',
          comment: 'River boat ride at sunset was something truly special. Peaceful and beautiful. The only reason for 4 stars is we wished the ride was a bit longer! Will definitely be back.' },
        { slug: 'obstacle-course', rating: 5, title: 'Best birthday ever',
          comment: 'Did the VIP package for my husband\'s birthday. Worth every cent. The private guide made it so personal and special. The food voucher was incredibly generous. Will absolutely be back.' },
      ];

      for (const r of reviewData) {
        const actId = actIds[r.slug];
        if (!actId) continue;
        await client.query(
          `INSERT INTO reviews (user_id, activity_id, rating, title, comment, status, is_verified)
           VALUES ($1,$2,$3,$4,$5,'approved',TRUE)`,
          [customer.id, actId, r.rating, r.title, r.comment]
        );
      }
    }

    console.log('  ✓ Reviews seeded');

    // ── Settings ──────────────────────────────────────────
    await client.query(`
      INSERT INTO settings (key, value, type, description) VALUES
        ('booking_fee',            '20',                                  'number',  'Flat booking fee in ZAR per booking'),
        ('cancellation_hours',     '48',                                  'number',  'Hours before booking for free cancellation'),
        ('max_guests_per_booking', '20',                                  'number',  'Maximum guests per single booking'),
        ('loyalty_rate',           '5',                                   'number',  'ZAR spent per loyalty point earned'),
        ('site_name',              'Hill Gate Adventure',                 'string',  'Site display name'),
        ('contact_email',          'info@hillgateadventure.co.za',        'string',  'Main contact email'),
        ('contact_phone',          '+27 31 000 0000',                     'string',  'Main contact phone'),
        ('payfast_sandbox',        'true',                                'boolean', 'Use PayFast sandbox mode'),
        ('maintenance_day',        '1',                                   'number',  'Day of week for maintenance (0=Sun, 1=Mon)')
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
    `);

    console.log('  ✓ Settings seeded');

    // ── Welcome notification ──────────────────────────────
    await client.query(`
      INSERT INTO notifications (user_id, type, title, body) VALUES
        (NULL, 'promo', 'Family Weekend Special', 'Save 30% on any family package this weekend. Use code FAMILYFUN at checkout.'),
        (NULL, 'system','Hill Gate Adventure is Open!','Welcome to our adventure park. Book an activity and create unforgettable memories.')
    `);

    console.log('  ✓ Notifications seeded');

    await client.query('COMMIT');
    console.log('\n✅ Database seeded successfully!\n');
    console.log('Demo credentials:');
    console.log('  Admin:   admin@hga.co.za  / admin123');
    console.log('  User:    user@hga.co.za   / user123');
    console.log('  Staff:   priya@hga.co.za  / admin123');
    console.log('  Manager: lungelo@hga.co.za/ admin123\n');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seeding failed:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch(() => process.exit(1));
