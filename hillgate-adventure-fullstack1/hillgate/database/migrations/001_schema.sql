-- ============================================================
-- Hill Gate Adventure — Complete Database Schema
-- PostgreSQL 16
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── ENUMS ────────────────────────────────────────────────
CREATE TYPE user_role AS ENUM ('customer', 'staff', 'manager', 'admin', 'super_admin');
CREATE TYPE booking_status AS ENUM ('pending', 'confirmed', 'cancelled', 'completed', 'refunded', 'no_show');
CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'failed', 'refunded', 'partially_refunded');
CREATE TYPE payment_method AS ENUM ('card', 'eft', 'cash', 'wallet', 'payfast');
CREATE TYPE activity_status AS ENUM ('active', 'inactive', 'maintenance');
CREATE TYPE promo_type AS ENUM ('percentage', 'flat_amount');
CREATE TYPE notification_type AS ENUM ('booking', 'payment', 'promo', 'system', 'review');
CREATE TYPE slot_status AS ENUM ('open', 'full', 'cancelled');
CREATE TYPE review_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE staff_status AS ENUM ('active', 'inactive', 'on_leave');

-- ── USERS ────────────────────────────────────────────────
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    first_name      VARCHAR(100) NOT NULL,
    last_name       VARCHAR(100) NOT NULL,
    email           VARCHAR(255) UNIQUE NOT NULL,
    phone           VARCHAR(20),
    password_hash   TEXT NOT NULL,
    role            user_role NOT NULL DEFAULT 'customer',
    email_verified  BOOLEAN NOT NULL DEFAULT FALSE,
    email_verify_token TEXT,
    password_reset_token TEXT,
    password_reset_expires TIMESTAMPTZ,
    refresh_token_hash TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    last_login      TIMESTAMPTZ,
    loyalty_points  INTEGER NOT NULL DEFAULT 0,
    avatar_url      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

-- ── ACTIVITY CATEGORIES ───────────────────────────────────
CREATE TABLE activity_categories (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(50) UNIQUE NOT NULL,  -- thrill, nature, team, water, food
    label       VARCHAR(100) NOT NULL,
    icon        VARCHAR(10),
    sort_order  INTEGER DEFAULT 0
);

-- ── ACTIVITIES ───────────────────────────────────────────
CREATE TABLE activities (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(150) NOT NULL,
    slug            VARCHAR(150) UNIQUE NOT NULL,
    description     TEXT NOT NULL,
    short_desc      VARCHAR(300),
    category_id     INTEGER REFERENCES activity_categories(id) ON DELETE SET NULL,
    price_per_person NUMERIC(10,2) NOT NULL DEFAULT 0,
    min_participants INTEGER NOT NULL DEFAULT 1,
    max_participants INTEGER NOT NULL DEFAULT 20,
    duration_minutes INTEGER NOT NULL DEFAULT 120,
    age_minimum     INTEGER DEFAULT 5,
    icon            VARCHAR(10),
    cover_image_url TEXT,
    gallery_urls    TEXT[] DEFAULT '{}',
    badge_text      VARCHAR(50),
    status          activity_status NOT NULL DEFAULT 'active',
    is_featured     BOOLEAN NOT NULL DEFAULT FALSE,
    rating_avg      NUMERIC(3,2) DEFAULT 0,
    review_count    INTEGER DEFAULT 0,
    booking_count   INTEGER DEFAULT 0,
    sort_order      INTEGER DEFAULT 0,
    meta_title      VARCHAR(200),
    meta_desc       TEXT,
    created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_activities_status ON activities(status);
CREATE INDEX idx_activities_category ON activities(category_id);
CREATE INDEX idx_activities_featured ON activities(is_featured);

-- ── TIME SLOTS ────────────────────────────────────────────
CREATE TABLE slots (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    activity_id     UUID NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
    slot_date       DATE NOT NULL,
    start_time      TIME NOT NULL,
    end_time        TIME NOT NULL,
    capacity        INTEGER NOT NULL,
    booked_count    INTEGER NOT NULL DEFAULT 0,
    status          slot_status NOT NULL DEFAULT 'open',
    guide_id        UUID REFERENCES users(id) ON DELETE SET NULL,
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT no_overbooking CHECK (booked_count <= capacity),
    UNIQUE(activity_id, slot_date, start_time)
);

CREATE INDEX idx_slots_activity_date ON slots(activity_id, slot_date);
CREATE INDEX idx_slots_date ON slots(slot_date);
CREATE INDEX idx_slots_status ON slots(status);

-- ── PACKAGES ─────────────────────────────────────────────
CREATE TABLE packages (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(150) NOT NULL,
    slug            VARCHAR(150) UNIQUE NOT NULL,
    description     TEXT NOT NULL,
    price           NUMERIC(10,2) NOT NULL,
    original_price  NUMERIC(10,2),
    savings_label   VARCHAR(100),
    is_featured     BOOLEAN NOT NULL DEFAULT FALSE,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    max_guests      INTEGER DEFAULT 50,
    cover_image_url TEXT,
    sort_order      INTEGER DEFAULT 0,
    created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── PACKAGE <-> ACTIVITIES (many-to-many) ─────────────────
CREATE TABLE package_activities (
    package_id      UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
    activity_id     UUID NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
    sort_order      INTEGER DEFAULT 0,
    notes           VARCHAR(200),
    PRIMARY KEY(package_id, activity_id)
);

-- ── PROMO CODES ───────────────────────────────────────────
CREATE TABLE promo_codes (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code            VARCHAR(50) UNIQUE NOT NULL,
    type            promo_type NOT NULL DEFAULT 'percentage',
    discount_value  NUMERIC(10,2) NOT NULL,
    min_order_value NUMERIC(10,2) DEFAULT 0,
    max_uses        INTEGER,
    current_uses    INTEGER NOT NULL DEFAULT 0,
    per_user_limit  INTEGER DEFAULT 1,
    valid_from      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    valid_until     TIMESTAMPTZ,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    activity_ids    UUID[] DEFAULT NULL,  -- NULL = applies to all
    package_ids     UUID[] DEFAULT NULL,
    created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_promos_code ON promo_codes(code);
CREATE INDEX idx_promos_active ON promo_codes(is_active);

-- ── PROMO CODE USAGES ─────────────────────────────────────
CREATE TABLE promo_usages (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    promo_id        UUID NOT NULL REFERENCES promo_codes(id) ON DELETE CASCADE,
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    booking_id      UUID,  -- FK set after bookings table
    used_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── BOOKINGS ─────────────────────────────────────────────
CREATE TABLE bookings (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reference       VARCHAR(20) UNIQUE NOT NULL,
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    slot_id         UUID NOT NULL REFERENCES slots(id) ON DELETE RESTRICT,
    activity_id     UUID NOT NULL REFERENCES activities(id) ON DELETE RESTRICT,
    package_id      UUID REFERENCES packages(id) ON DELETE SET NULL,

    -- Guest details (captured even if not logged in)
    guest_first_name  VARCHAR(100) NOT NULL,
    guest_last_name   VARCHAR(100) NOT NULL,
    guest_email       VARCHAR(255) NOT NULL,
    guest_phone       VARCHAR(20),
    guest_count       INTEGER NOT NULL DEFAULT 1,
    special_notes     TEXT,

    -- Pricing
    unit_price        NUMERIC(10,2) NOT NULL,
    subtotal          NUMERIC(10,2) NOT NULL,
    discount_amount   NUMERIC(10,2) NOT NULL DEFAULT 0,
    booking_fee       NUMERIC(10,2) NOT NULL DEFAULT 20,
    total_amount      NUMERIC(10,2) NOT NULL,
    promo_code_id     UUID REFERENCES promo_codes(id) ON DELETE SET NULL,

    status            booking_status NOT NULL DEFAULT 'pending',
    cancellation_reason TEXT,
    cancelled_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    cancelled_at      TIMESTAMPTZ,

    -- Tracking
    ip_address        INET,
    user_agent        TEXT,
    source            VARCHAR(50) DEFAULT 'website',

    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_bookings_user ON bookings(user_id);
CREATE INDEX idx_bookings_slot ON bookings(slot_id);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_ref ON bookings(reference);
CREATE INDEX idx_bookings_date ON bookings(created_at);

-- Add FK from promo_usages to bookings
ALTER TABLE promo_usages ADD CONSTRAINT fk_promo_usage_booking
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL;

-- ── PAYMENTS ─────────────────────────────────────────────
CREATE TABLE payments (
    id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id        UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    amount            NUMERIC(10,2) NOT NULL,
    currency          VARCHAR(3) NOT NULL DEFAULT 'ZAR',
    method            payment_method NOT NULL,
    status            payment_status NOT NULL DEFAULT 'pending',
    gateway_reference VARCHAR(255),   -- PayFast payment ID
    gateway_response  JSONB,          -- Full gateway payload
    payfast_token     VARCHAR(255),   -- For subscriptions
    refund_amount     NUMERIC(10,2),
    refund_reason     TEXT,
    refunded_at       TIMESTAMPTZ,
    paid_at           TIMESTAMPTZ,
    ip_address        INET,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_booking ON payments(booking_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_gateway_ref ON payments(gateway_reference);

-- ── REVIEWS ──────────────────────────────────────────────
CREATE TABLE reviews (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    booking_id      UUID REFERENCES bookings(id) ON DELETE SET NULL,
    activity_id     UUID REFERENCES activities(id) ON DELETE CASCADE,
    rating          SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title           VARCHAR(200),
    comment         TEXT NOT NULL,
    status          review_status NOT NULL DEFAULT 'pending',
    admin_reply     TEXT,
    replied_at      TIMESTAMPTZ,
    replied_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    is_verified     BOOLEAN NOT NULL DEFAULT FALSE,  -- verified purchase
    helpful_count   INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reviews_activity ON reviews(activity_id);
CREATE INDEX idx_reviews_status ON reviews(status);
CREATE INDEX idx_reviews_user ON reviews(user_id);

-- ── GALLERY ──────────────────────────────────────────────
CREATE TABLE gallery (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    activity_id     UUID REFERENCES activities(id) ON DELETE SET NULL,
    image_url       TEXT NOT NULL,
    thumbnail_url   TEXT,
    caption         VARCHAR(300),
    alt_text        VARCHAR(200),
    category        VARCHAR(50),
    is_featured     BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order      INTEGER DEFAULT 0,
    uploaded_by     UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── STAFF ────────────────────────────────────────────────
CREATE TABLE staff (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_title       VARCHAR(150) NOT NULL,
    department      VARCHAR(100),
    certifications  TEXT[] DEFAULT '{}',
    bio             TEXT,
    status          staff_status NOT NULL DEFAULT 'active',
    hired_date      DATE,
    emergency_contact_name  VARCHAR(200),
    emergency_contact_phone VARCHAR(20),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── NOTIFICATIONS ─────────────────────────────────────────
CREATE TABLE notifications (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID REFERENCES users(id) ON DELETE CASCADE,  -- NULL = broadcast
    type            notification_type NOT NULL DEFAULT 'system',
    title           VARCHAR(200) NOT NULL,
    body            TEXT NOT NULL,
    icon            VARCHAR(50),
    action_url      TEXT,
    is_read         BOOLEAN NOT NULL DEFAULT FALSE,
    read_at         TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifs_user ON notifications(user_id);
CREATE INDEX idx_notifs_unread ON notifications(user_id, is_read);

-- ── AUDIT LOG ─────────────────────────────────────────────
CREATE TABLE audit_logs (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    action          VARCHAR(100) NOT NULL,  -- e.g. 'booking.create', 'activity.update'
    resource_type   VARCHAR(50),            -- 'booking', 'activity', 'user'
    resource_id     UUID,
    old_values      JSONB,
    new_values      JSONB,
    ip_address      INET,
    user_agent      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_action ON audit_logs(action);
CREATE INDEX idx_audit_date ON audit_logs(created_at);

-- ── SETTINGS (key-value store for admin config) ───────────
CREATE TABLE settings (
    key             VARCHAR(100) PRIMARY KEY,
    value           TEXT,
    type            VARCHAR(20) DEFAULT 'string',  -- string, boolean, json, number
    description     TEXT,
    updated_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── TRIGGERS: auto-update updated_at ─────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_activities_updated_at BEFORE UPDATE ON activities FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_slots_updated_at BEFORE UPDATE ON slots FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_bookings_updated_at BEFORE UPDATE ON bookings FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_payments_updated_at BEFORE UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_reviews_updated_at BEFORE UPDATE ON reviews FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_staff_updated_at BEFORE UPDATE ON staff FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_packages_updated_at BEFORE UPDATE ON packages FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── TRIGGER: auto-update activity rating average ──────────
CREATE OR REPLACE FUNCTION update_activity_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE activities SET
    rating_avg = (SELECT ROUND(AVG(rating)::numeric, 2) FROM reviews WHERE activity_id = COALESCE(NEW.activity_id, OLD.activity_id) AND status = 'approved'),
    review_count = (SELECT COUNT(*) FROM reviews WHERE activity_id = COALESCE(NEW.activity_id, OLD.activity_id) AND status = 'approved')
  WHERE id = COALESCE(NEW.activity_id, OLD.activity_id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_activity_rating AFTER INSERT OR UPDATE OR DELETE ON reviews
FOR EACH ROW EXECUTE FUNCTION update_activity_rating();

-- ── TRIGGER: maintain slot booking count ─────────────────
CREATE OR REPLACE FUNCTION update_slot_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status NOT IN ('cancelled') THEN
    UPDATE slots SET booked_count = booked_count + NEW.guest_count WHERE id = NEW.slot_id;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status NOT IN ('cancelled') AND NEW.status IN ('cancelled', 'refunded') THEN
      UPDATE slots SET booked_count = booked_count - OLD.guest_count WHERE id = OLD.slot_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_slot_count AFTER INSERT OR UPDATE ON bookings
FOR EACH ROW EXECUTE FUNCTION update_slot_count();

-- ── TRIGGER: loyalty points ───────────────────────────────
CREATE OR REPLACE FUNCTION award_loyalty_points()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'completed' AND OLD.status != 'completed' AND NEW.user_id IS NOT NULL THEN
    UPDATE users SET loyalty_points = loyalty_points + FLOOR(NEW.total_amount / 5)
    WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_loyalty AFTER UPDATE ON bookings
FOR EACH ROW EXECUTE FUNCTION award_loyalty_points();

-- ── BOOKING REFERENCE GENERATOR ───────────────────────────
CREATE OR REPLACE FUNCTION generate_booking_ref()
RETURNS TRIGGER AS $$
BEGIN
  NEW.reference = 'HGA-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(nextval('booking_seq')::TEXT, 5, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE booking_seq START 1000;
CREATE TRIGGER trg_booking_ref BEFORE INSERT ON bookings
FOR EACH ROW EXECUTE FUNCTION generate_booking_ref();

-- ── SEED: Categories ──────────────────────────────────────
INSERT INTO activity_categories (name, label, icon, sort_order) VALUES
('thrill', 'Thrill Seekers', '🏍️', 1),
('nature', 'Nature & Wildlife', '🌿', 2),
('team', 'Team Activities', '💪', 3),
('water', 'Water Experiences', '⛵', 4),
('food', 'Food & Dining', '🍖', 5);

-- ── SEED: Default Settings ────────────────────────────────
INSERT INTO settings (key, value, type, description) VALUES
('booking_fee', '20', 'number', 'Flat booking fee in ZAR per booking'),
('cancellation_hours', '48', 'number', 'Hours before booking when free cancellation applies'),
('max_guests_per_booking', '20', 'number', 'Maximum guests allowed per single booking'),
('loyalty_rate', '5', 'number', 'ZAR spent per loyalty point earned'),
('site_name', 'Hill Gate Adventure', 'string', 'Site display name'),
('contact_email', 'info@hillgateadventure.co.za', 'string', 'Main contact email'),
('contact_phone', '+27 31 000 0000', 'string', 'Main contact phone');
