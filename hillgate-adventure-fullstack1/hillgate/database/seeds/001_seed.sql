-- ============================================================
-- Hill Gate Adventure — Demo Seed Data
-- Run AFTER 001_schema.sql
-- Passwords are bcrypt hashed:  admin123 / user123
-- ============================================================

-- ── Activity categories ───────────────────────────────────
INSERT INTO activity_categories (name, label, icon, sort_order) VALUES
  ('thrill', 'Thrill Seekers',    '🏍️', 1),
  ('nature', 'Nature & Wildlife', '🌿', 2),
  ('team',   'Team Activities',   '💪', 3),
  ('water',  'Water Experiences', '⛵', 4),
  ('food',   'Food & Dining',     '🍖', 5)
ON CONFLICT (name) DO NOTHING;

-- ── Demo users ────────────────────────────────────────────
-- Passwords are:  admin123 (admin) and user123 (customer)
-- These are bcrypt hashes with 12 rounds — DO NOT use in prod
INSERT INTO users (first_name, last_name, email, phone, password_hash, role, email_verified) VALUES
  ('Admin',  'User',    'admin@hga.co.za',   '+27310000000',
   '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/ew2wUFoXL3JB3k3gy', 'admin',    TRUE),
  ('Thabo',  'Mokoena', 'user@hga.co.za',    '+27820000000',
   '$2b$12$eImiTXuWVxfM37uY4JANjO7RD8dL3K3Q8EWrJbCxDZpbkHMz4kbL2', 'customer', TRUE),
  ('Priya',  'Naidoo',  'priya@hga.co.za',   '+27821111111',
   '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/ew2wUFoXL3JB3k3gy', 'staff',    TRUE),
  ('Lungelo','Dube',    'lungelo@hga.co.za', '+27822222222',
   '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/ew2wUFoXL3JB3k3gy', 'manager',  TRUE)
ON CONFLICT (email) DO NOTHING;

-- ── Activities ────────────────────────────────────────────
INSERT INTO activities (name, slug, description, short_desc, category_id, price_per_person,
  min_participants, max_participants, duration_minutes, age_minimum, icon, badge_text, status, is_featured, sort_order)
SELECT
  v.name, v.slug, v.description, v.short_desc,
  ac.id, v.price, v.min_p, v.max_p, v.dur, v.age, v.icon, v.badge, 'active', v.featured, v.sort
FROM (VALUES
  ('Quad Biking',     'quad-biking',     '🏍️', 'Most Popular',   TRUE, 1, 280,  1,  8,  120, 12,
   'Tear through rugged off-road trails on powerful quad bikes. Helmets, gloves, and a full safety briefing included.',
   'Conquer KZN''s off-road trails on powerful quad bikes.'),
  ('Horseback Riding','horseback-riding','🐴', 'Family Favourite',TRUE, 2, 250,  1, 10,  90,  5,
   'Guided trail rides through the scenic KZN Midlands. Suitable for all skill levels from beginners to experienced riders.',
   'Scenic guided rides through KZN countryside.'),
  ('Paintball',       'paintball',       '🎯', 'Group Special',   TRUE, 3, 195,  4, 20, 120, 10,
   'Intense team paintball battles on our custom multi-zone arena. All equipment including masks, guns, and ammo provided.',
   'Intense team battles on our custom paintball arena.'),
  ('Hiking',          'hiking',          '🏔️', NULL,             FALSE, 4,  95,  1, 15, 180,  5,
   'Guided nature hikes through indigenous forest and grassland. Multiple difficulty levels available.',
   'Guided hikes through indigenous forest and grassland.'),
  ('River Boat Ride', 'river-boat-ride', '⛵', 'New!',            TRUE, 5, 175,  2, 12,  60,  3,
   'Peaceful guided river boat cruises with stunning valley views. Ideal for families and couples.',
   'Peaceful river cruises with stunning valley views.'),
  ('Tug of War',      'tug-of-war',      '💪', NULL,             FALSE, 6,  75,  8, 30,  60,  5,
   'Classic team tug of war — the ultimate test of teamwork and strength. Perfect for corporate events.',
   'The ultimate team strength challenge.'),
  ('Sack Jumping',    'sack-jumping',    '🥇', NULL,             FALSE, 7,  65,  2, 30,  45,  4,
   'Old-school sack race fun for all ages. Competitive and hilarious for parties and family days.',
   'Hilarious sack race fun for all ages.'),
  ('Obstacle Course', 'obstacle-course', '🚧', 'Challenge',      FALSE, 8, 185,  4, 16, 150, 10,
   'Multi-stage obstacle circuit designed to test teamwork, agility, and endurance. Rope climbs, crawl nets, water obstacles.',
   'Test your teamwork and agility on our obstacle circuit.'),
  ('Food Stalls',     'food-stalls',     '🍖', 'Included',       FALSE, 9,   0,  1,100, 480,  0,
   'Local vendors serving authentic KZN cuisine, traditional braai, and refreshments. Open all day for all guests.',
   'Authentic KZN food and braai all day long.')
) AS v(name, slug, icon, badge, featured, sort, price, min_p, max_p, dur, age, description, short_desc)
JOIN activity_categories ac ON ac.sort_order = v.sort
ON CONFLICT (slug) DO NOTHING;

-- ── Packages ──────────────────────────────────────────────
INSERT INTO packages (name, slug, description, price, original_price, savings_label, is_featured) VALUES
  ('Adventure Starter','adventure-starter',
   'Perfect for first-timers and solo adventurers.',
   380, 455, 'Save R75', FALSE),
  ('Adventure Family', 'adventure-family',
   'The ultimate family day out — memories for a lifetime.',
   980, 1200, 'Save R220', TRUE),
  ('Adventure VIP',    'adventure-vip',
   'Premium all-day access with private guide and priority slots.',
   1450, 1830, 'Save R380', FALSE)
ON CONFLICT (slug) DO NOTHING;

-- ── Package activities ────────────────────────────────────
DO $$
DECLARE
  starter_id UUID; family_id UUID; vip_id UUID;
  quad_id UUID; horse_id UUID; paint_id UUID;
  hike_id UUID; boat_id UUID; sack_id UUID; tug_id UUID; obs_id UUID;
BEGIN
  SELECT id INTO starter_id FROM packages WHERE slug = 'adventure-starter';
  SELECT id INTO family_id  FROM packages WHERE slug = 'adventure-family';
  SELECT id INTO vip_id     FROM packages WHERE slug = 'adventure-vip';

  SELECT id INTO quad_id  FROM activities WHERE slug = 'quad-biking';
  SELECT id INTO horse_id FROM activities WHERE slug = 'horseback-riding';
  SELECT id INTO paint_id FROM activities WHERE slug = 'paintball';
  SELECT id INTO hike_id  FROM activities WHERE slug = 'hiking';
  SELECT id INTO boat_id  FROM activities WHERE slug = 'river-boat-ride';
  SELECT id INTO sack_id  FROM activities WHERE slug = 'sack-jumping';
  SELECT id INTO tug_id   FROM activities WHERE slug = 'tug-of-war';
  SELECT id INTO obs_id   FROM activities WHERE slug = 'obstacle-course';

  INSERT INTO package_activities (package_id, activity_id, sort_order) VALUES
    (starter_id, quad_id,  0),(starter_id, hike_id,  1),
    (family_id,  horse_id, 0),(family_id,  boat_id,  1),(family_id, sack_id, 2),(family_id, tug_id, 3),
    (vip_id,     quad_id,  0),(vip_id,     paint_id, 1),(vip_id,    horse_id,2),(vip_id,    obs_id, 3)
  ON CONFLICT DO NOTHING;
END $$;

-- ── Promo codes ───────────────────────────────────────────
INSERT INTO promo_codes (code, type, discount_value, min_order_value, max_uses, valid_until) VALUES
  ('FAMILYFUN', 'percentage', 30, 500,  100, NOW() + INTERVAL '30 days'),
  ('HGA15',     'percentage', 15, 100,  500, NOW() + INTERVAL '90 days'),
  ('CORP100',   'flat_amount',100, 1000, 50,  NOW() + INTERVAL '60 days'),
  ('WELCOME10', 'percentage', 10, 0,    1000, NOW() + INTERVAL '180 days')
ON CONFLICT (code) DO NOTHING;

-- ── Default settings ──────────────────────────────────────
INSERT INTO settings (key, value, type, description) VALUES
  ('booking_fee',            '20',                           'number',  'Flat booking fee per booking in ZAR'),
  ('cancellation_hours',     '48',                           'number',  'Hours before session for free cancellation'),
  ('max_guests_per_booking', '20',                           'number',  'Max guests per single booking'),
  ('loyalty_rate',           '5',                            'number',  'ZAR per loyalty point'),
  ('site_name',              'Hill Gate Adventure',          'string',  'Site name'),
  ('contact_email',          'info@hillgateadventure.co.za', 'string',  'Main contact email'),
  ('contact_phone',          '+27 31 000 0000',              'string',  'Main contact phone')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ── Welcome notifications (broadcast) ─────────────────────
INSERT INTO notifications (type, title, body) VALUES
  ('promo',  'Family Weekend Special', 'Save 30% on any family package this weekend. Use code FAMILYFUN at checkout.'),
  ('system', 'Welcome to Hill Gate!',  'Explore our 9 activities and book your adventure today.')
ON CONFLICT DO NOTHING;
