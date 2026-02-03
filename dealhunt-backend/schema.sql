-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Platforms table (now stores live selectors too)
CREATE TABLE platforms (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    display_name VARCHAR(100),
    base_url VARCHAR(255) NOT NULL,
    short_domain VARCHAR(50),
    affiliate_tag VARCHAR(100),
    weight INTEGER DEFAULT 5,
    enabled BOOLEAN DEFAULT true,
    selectors JSONB DEFAULT '{}'::jsonb,
    last_healed TIMESTAMP,
    heal_attempts INTEGER DEFAULT 0,
    heal_status VARCHAR(20) DEFAULT 'healthy', -- healthy, healing, broken
    trending_urls TEXT[],
    category_urls JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Insert dynamic platforms (will be auto-synced with files)
INSERT INTO platforms (name, display_name, base_url, short_domain, affiliate_tag, weight, enabled)
VALUES
  ('amazon', 'Amazon', 'https://www.amazon.in', 'amzn.in', 'dealhunt-21', 10, true),
  ('flipkart', 'Flipkart', 'https://www.flipkart.com', 'fkrt.it', 'dealhunt123', 9, true),
  ('croma', 'Croma', 'https://www.croma.com', null, 'dealhuntcroma', 7, true),
  ('myntra', 'Myntra', 'https://www.myntra.com', null, 'dealhuntmyntra', 6, true)
ON CONFLICT (name) DO NOTHING;

-- Add this line to your existing products table (if not there)
ALTER TABLE products ADD COLUMN IF NOT EXISTS fingerprint VARCHAR(255) UNIQUE;
CREATE INDEX IF NOT EXISTS idx_products_fingerprint ON products(fingerprint);

-- Products
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fingerprint VARCHAR(255) UNIQUE NOT NULL,
    title TEXT NOT NULL,
    brand VARCHAR(100),
    category VARCHAR(100),
    subcategory VARCHAR(100),
    image_url TEXT,
    specifications JSONB DEFAULT '{}'::jsonb,
    ai_tags TEXT[],
    ai_processed BOOLEAN DEFAULT false,
    views_count INTEGER DEFAULT 0,
    watch_count INTEGER DEFAULT 0,
    is_archived BOOLEAN DEFAULT false,
    last_updated TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Product Links (prices per platform)
CREATE TABLE product_links (
    id SERIAL PRIMARY KEY,
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    platform_id INTEGER REFERENCES platforms(id) ON DELETE CASCADE,
    external_id VARCHAR(100) NOT NULL,
    product_url TEXT,
    affiliate_url TEXT,
    current_price DECIMAL(10, 2),
    original_price DECIMAL(10, 2),
    discount_percent INTEGER DEFAULT 0,
    rating DECIMAL(2, 1) DEFAULT 0,
    review_count INTEGER DEFAULT 0,
    in_stock BOOLEAN DEFAULT true,
    last_scraped TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(platform_id, external_id)
);

-- Price History
CREATE TABLE price_history (
    id SERIAL PRIMARY KEY,
    link_id INTEGER REFERENCES product_links(id) ON DELETE CASCADE,
    price DECIMAL(10, 2) NOT NULL,
    recorded_at TIMESTAMP DEFAULT NOW()
);

-- ═══════════════════════════════════════════════
-- USER TABLES
-- ═══════════════════════════════════════════════

-- Users
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    firebase_uid VARCHAR(128) UNIQUE,
    email VARCHAR(255) UNIQUE NOT NULL,
    display_name VARCHAR(255),
    photo_url TEXT,
    fcm_token TEXT,
    subscription_plan VARCHAR(20) DEFAULT 'free',
    subscription_expires_at TIMESTAMP,
    daily_search_count INTEGER DEFAULT 0,
    last_search_reset DATE DEFAULT CURRENT_DATE,
    is_blocked BOOLEAN DEFAULT false,
    block_reason TEXT,
    abuse_score INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    last_login TIMESTAMP DEFAULT NOW()
);

-- User Streaks
CREATE TABLE user_streaks (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    last_active_date DATE,
    streak_broken_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id)
);

-- User Quotas (daily reset)
CREATE TABLE user_quotas (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    date DATE DEFAULT CURRENT_DATE,
    searches_used INTEGER DEFAULT 0,
    searches_limit INTEGER DEFAULT 10,
    bonus_searches INTEGER DEFAULT 0,
    ads_watched INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, date)
);

-- User Rewards
CREATE TABLE user_rewards (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    reward_type VARCHAR(50),
    reward_value TEXT,
    earned_at TIMESTAMP DEFAULT NOW(),
    claimed BOOLEAN DEFAULT FALSE
);

-- User Searches (for history & personalization)
CREATE TABLE user_searches (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    query TEXT NOT NULL,
    category VARCHAR(100),
    results_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ═══════════════════════════════════════════════
-- WISHLIST & ALERTS
-- ═══════════════════════════════════════════════

-- Watchlists
CREATE TABLE watchlists (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    target_price DECIMAL(10, 2),
    notify_on_any_drop BOOLEAN DEFAULT false,
    is_notified BOOLEAN DEFAULT false,
    last_notified_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, product_id)
);

-- Alert History
CREATE TABLE alert_history (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    old_price DECIMAL(10, 2),
    new_price DECIMAL(10, 2),
    platform VARCHAR(50),
    notification_sent BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW()
);

-- User Reviews (non-intrusive feedback)
CREATE TABLE user_reviews (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    trigger_type VARCHAR(50),
    emoji_rating INTEGER,
    feedback_option VARCHAR(50),
    feedback_text TEXT,
    days_in_wishlist INTEGER,
    was_purchased BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Review Prompts (track to avoid spam)
CREATE TABLE review_prompts (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    prompt_type VARCHAR(50),
    shown_at TIMESTAMP DEFAULT NOW(),
    responded BOOLEAN DEFAULT FALSE,
    dismissed BOOLEAN DEFAULT FALSE
);

-- ═══════════════════════════════════════════════
-- SECURITY & ANTI-ABUSE
-- ═══════════════════════════════════════════════

-- Device Fingerprints
CREATE TABLE device_fingerprints (
    id SERIAL PRIMARY KEY,
    fingerprint_hash VARCHAR(64) UNIQUE,
    android_id VARCHAR(64),
    firebase_iid VARCHAR(64),
    device_model VARCHAR(100),
    screen_resolution VARCHAR(20),
    android_version VARCHAR(10),
    first_seen TIMESTAMP DEFAULT NOW(),
    last_seen TIMESTAMP DEFAULT NOW(),
    is_suspicious BOOLEAN DEFAULT FALSE,
    abuse_score INTEGER DEFAULT 0
);

-- Device Quotas (anonymous users)
CREATE TABLE device_quotas (
    id SERIAL PRIMARY KEY,
    fingerprint_id INTEGER REFERENCES device_fingerprints(id) ON DELETE CASCADE,
    date DATE DEFAULT CURRENT_DATE,
    searches_used INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(fingerprint_id, date)
);

-- Device-User Links
CREATE TABLE device_users (
    id SERIAL PRIMARY KEY,
    fingerprint_id INTEGER REFERENCES device_fingerprints(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    linked_at TIMESTAMP DEFAULT NOW(),
    is_primary BOOLEAN DEFAULT FALSE,
    UNIQUE(fingerprint_id, user_id)
);

-- Abuse Events
CREATE TABLE abuse_events (
    id SERIAL PRIMARY KEY,
    event_type VARCHAR(50) NOT NULL,
    event_category VARCHAR(30) NOT NULL,
    severity INTEGER DEFAULT 1,
    user_id UUID REFERENCES users(id),
    device_id INTEGER REFERENCES device_fingerprints(id),
    ip_address VARCHAR(45),
    user_agent TEXT,
    description TEXT,
    request_path VARCHAR(255),
    request_method VARCHAR(10),
    request_body JSONB,
    evidence JSONB,
    abuse_score_before INTEGER,
    abuse_score_after INTEGER,
    action_taken VARCHAR(50),
    blocked_until TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    reviewed BOOLEAN DEFAULT FALSE,
    reviewed_by INTEGER,
    notes TEXT
);

-- Blocked Email Domains
CREATE TABLE blocked_email_domains (
    id SERIAL PRIMARY KEY,
    domain VARCHAR(255) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- User Sessions
CREATE TABLE user_sessions (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    device_id INTEGER REFERENCES device_fingerprints(id),
    session_token VARCHAR(255),
    started_at TIMESTAMP DEFAULT NOW(),
    last_active TIMESTAMP DEFAULT NOW(),
    ended_at TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

-- ═══════════════════════════════════════════════
-- PAYMENTS & SUBSCRIPTIONS
-- ═══════════════════════════════════════════════

-- Subscription Plans
CREATE TABLE subscription_plans (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    display_name VARCHAR(100),
    price_inr INTEGER NOT NULL,
    duration_days INTEGER NOT NULL,
    daily_searches INTEGER DEFAULT -1,
    wishlist_limit INTEGER DEFAULT -1,
    features JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Payments
CREATE TABLE payments (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    razorpay_order_id VARCHAR(100),
    razorpay_payment_id VARCHAR(100),
    razorpay_signature VARCHAR(255),
    plan_id INTEGER REFERENCES subscription_plans(id),
    amount INTEGER NOT NULL,
    currency VARCHAR(10) DEFAULT 'INR',
    status VARCHAR(20) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT NOW()
);

-- ═══════════════════════════════════════════════
-- ADMIN & CONFIG
-- ═══════════════════════════════════════════════

-- Admins
CREATE TABLE admins (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    name VARCHAR(100),
    role VARCHAR(20) DEFAULT 'admin',
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Remote Config (adjustable from admin)
CREATE TABLE remote_config (
    id SERIAL PRIMARY KEY,
    key VARCHAR(100) UNIQUE NOT NULL,
    value JSONB NOT NULL,
    description TEXT,
    updated_by INTEGER REFERENCES admins(id),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Feature Flags
CREATE TABLE feature_flags (
    id SERIAL PRIMARY KEY,
    flag_name VARCHAR(100) UNIQUE NOT NULL,
    enabled BOOLEAN DEFAULT FALSE,
    rollout_percentage INTEGER DEFAULT 0,
    user_ids UUID[],
    description TEXT,
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Admin Audit Log
CREATE TABLE admin_audit_log (
    id SERIAL PRIMARY KEY,
    admin_id INTEGER REFERENCES admins(id),
    action VARCHAR(100) NOT NULL,
    target_type VARCHAR(50),
    target_id TEXT,
    old_value JSONB,
    new_value JSONB,
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT NOW()
);

-- ═══════════════════════════════════════════════
-- ANALYTICS
-- ═══════════════════════════════════════════════

-- URL Analytics
CREATE TABLE url_analytics (
    id SERIAL PRIMARY KEY,
    original_url TEXT NOT NULL,
    normalized_url TEXT,
    platform VARCHAR(50) NOT NULL,
    product_id VARCHAR(100),
    user_id UUID REFERENCES users(id),
    device_id INTEGER REFERENCES device_fingerprints(id),
    is_anonymous BOOLEAN DEFAULT FALSE,
    found_in_cache BOOLEAN DEFAULT FALSE,
    found_in_db BOOLEAN DEFAULT FALSE,
    scraped_fresh BOOLEAN DEFAULT FALSE,
    scrape_success BOOLEAN,
    cross_platform_found INTEGER DEFAULT 0,
    response_time_ms INTEGER,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ═══════════════════════════════════════════════
-- LOGGING
-- ═══════════════════════════════════════════════

-- Daily Logs
CREATE TABLE daily_logs (
    id SERIAL PRIMARY KEY,
    run_date DATE UNIQUE NOT NULL,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    status VARCHAR(20) DEFAULT 'pending',
    trending_detected JSONB DEFAULT '[]'::jsonb,
    platforms_scraped JSONB DEFAULT '{}'::jsonb,
    total_products_found INTEGER DEFAULT 0,
    total_products_saved INTEGER DEFAULT 0,
    ai_processed INTEGER DEFAULT 0,
    alerts_sent INTEGER DEFAULT 0,
    errors JSONB DEFAULT '[]'::jsonb,
    duration_seconds INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Scrape Sessions
CREATE TABLE scrape_sessions (
    id SERIAL PRIMARY KEY,
    daily_log_id INTEGER REFERENCES daily_logs(id) ON DELETE CASCADE,
    platform VARCHAR(50) NOT NULL,
    category VARCHAR(100),
    query VARCHAR(255),
    products_found INTEGER DEFAULT 0,
    products_saved INTEGER DEFAULT 0,
    started_at TIMESTAMP DEFAULT NOW(),
    completed_at TIMESTAMP,
    status VARCHAR(20) DEFAULT 'running',
    error_message TEXT,
    healed_selectors JSONB DEFAULT '[]'::jsonb
);

-- Error Logs
CREATE TABLE error_logs (
    id SERIAL PRIMARY KEY,
    level VARCHAR(20) DEFAULT 'error',
    category VARCHAR(50),
    message TEXT,
    stack_trace TEXT,
    metadata JSONB,
    request_id VARCHAR(36),
    user_id UUID,
    device_id INTEGER,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Access Logs
CREATE TABLE access_logs (
    id SERIAL PRIMARY KEY,
    method VARCHAR(10),
    path VARCHAR(255),
    status_code INTEGER,
    response_time_ms INTEGER,
    user_id UUID,
    device_id INTEGER,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- AI Healing Log
CREATE TABLE ai_healing_log (
    id SERIAL PRIMARY KEY,
    platform VARCHAR(50),
    old_selector TEXT,
    new_selector TEXT,
    success BOOLEAN,
    groq_tokens_used INTEGER,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ═══════════════════════════════════════════════
-- QUEUE & AUTOMATION
-- ═══════════════════════════════════════════════

-- Scrape Queue
CREATE TABLE scrape_queue (
    id SERIAL PRIMARY KEY,
    url TEXT NOT NULL,
    platform VARCHAR(50),
    source VARCHAR(50) DEFAULT 'server',
    status VARCHAR(20) DEFAULT 'pending',
    priority INTEGER DEFAULT 5,
    attempts INTEGER DEFAULT 0,
    max_attempts INTEGER DEFAULT 3,
    last_error TEXT,
    user_id UUID,
    created_at TIMESTAMP DEFAULT NOW(),
    next_retry_at TIMESTAMP
);

-- Refresh Queue (stale products)
CREATE TABLE refresh_queue (
    id SERIAL PRIMARY KEY,
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    priority INTEGER DEFAULT 5,
    reason VARCHAR(50),
    last_updated TIMESTAMP,
    days_since_update INTEGER,
    status VARCHAR(20) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Archive Index
CREATE TABLE archive_index (
    id SERIAL PRIMARY KEY,
    product_id UUID,
    product_fingerprint VARCHAR(255),
    archive_location TEXT,
    archive_date DATE,
    original_created DATE,
    last_price DECIMAL(10,2),
    last_platform VARCHAR(50),
    data_size_bytes INTEGER,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ═══════════════════════════════════════════════
-- INDEXES
-- ═══════════════════════════════════════════════

CREATE INDEX idx_products_fingerprint ON products(fingerprint);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_views ON products(views_count DESC);
CREATE INDEX idx_products_updated ON products(last_updated DESC);
CREATE INDEX idx_products_archived ON products(is_archived, last_updated);
CREATE INDEX idx_links_product ON product_links(product_id);
CREATE INDEX idx_links_platform ON product_links(platform_id);
CREATE INDEX idx_links_scraped ON product_links(last_scraped DESC);
CREATE INDEX idx_price_history_link ON price_history(link_id, recorded_at DESC);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_firebase ON users(firebase_uid);
CREATE INDEX idx_users_abuse ON users(abuse_score DESC);
CREATE INDEX idx_streaks_user ON user_streaks(user_id);
CREATE INDEX idx_quotas_user_date ON user_quotas(user_id, date);
CREATE INDEX idx_searches_user ON user_searches(user_id, created_at DESC);
CREATE INDEX idx_watchlist_user ON watchlists(user_id);
CREATE INDEX idx_watchlist_product ON watchlists(product_id);
CREATE INDEX idx_alerts_user ON alert_history(user_id, created_at DESC);
CREATE INDEX idx_device_hash ON device_fingerprints(fingerprint_hash);
CREATE INDEX idx_device_quotas ON device_quotas(fingerprint_id, date);
CREATE INDEX idx_abuse_type ON abuse_events(event_type, created_at DESC);
CREATE INDEX idx_abuse_user ON abuse_events(user_id, created_at DESC);
CREATE INDEX idx_abuse_severity ON abuse_events(severity DESC, created_at DESC);
CREATE INDEX idx_url_analytics_platform ON url_analytics(platform, created_at DESC);
CREATE INDEX idx_scrape_queue_status ON scrape_queue(status, priority DESC);
CREATE INDEX idx_refresh_queue_status ON refresh_queue(status, priority DESC);
CREATE INDEX idx_access_logs_date ON access_logs(created_at DESC);
CREATE INDEX idx_error_logs_date ON error_logs(created_at DESC);

-- ═══════════════════════════════════════════════
-- SEED DATA
-- ═══════════════════════════════════════════════

INSERT INTO platforms (name, base_url, affiliate_tag, is_active) VALUES 
    ('amazon', 'https://www.amazon.in', 'dealhunt-21', true),
    ('flipkart', 'https://www.flipkart.com', 'affiliate123', true),
    ('croma', 'https://www.croma.com', 'croma_aff', true),
    ('myntra', 'https://www.myntra.com', 'myntra_aff', true)
ON CONFLICT (name) DO UPDATE SET affiliate_tag = EXCLUDED.affiliate_tag;

INSERT INTO subscription_plans (name, display_name, price_inr, duration_days, daily_searches, wishlist_limit, features) VALUES
    ('free', 'Free', 0, 0, 10, 5, '{"ads": true, "price_history_days": 7}'::jsonb),
    ('pro', 'Pro', 29, 30, 50, 25, '{"ads": false, "price_history_days": 30}'::jsonb),
    ('premium', 'Premium', 79, 30, -1, -1, '{"ads": false, "price_history_days": 90, "predictions": true}'::jsonb)
ON CONFLICT (name) DO UPDATE SET price_inr = EXCLUDED.price_inr;

INSERT INTO blocked_email_domains (domain) VALUES
    ('tempmail.com'), ('throwaway.com'), ('guerrillamail.com'),
    ('10minutemail.com'), ('mailinator.com'), ('yopmail.com')
ON CONFLICT (domain) DO NOTHING;

INSERT INTO remote_config (key, value, description) VALUES
    ('pricing.free.searches', '10', 'Free tier daily searches'),
    ('pricing.free.wishlist', '5', 'Free tier wishlist limit'),
    ('pricing.pro.price_inr', '29', 'Pro plan price'),
    ('pricing.premium.price_inr', '79', 'Premium plan price'),
    ('trial.duration_days', '30', 'Free trial duration'),
    ('limits.anonymous_searches', '3', 'Searches before login required'),
    ('limits.ad_bonus_searches', '3', 'Bonus searches for watching ad'),
    ('streak.daily_bonus', '2', 'Daily streak bonus searches'),
    ('streak.weekly_bonus', '10', 'Weekly streak bonus'),
    ('maintenance.enabled', 'false', 'Maintenance mode'),
    ('maintenance.message', '', 'Maintenance message')
ON CONFLICT (key) DO NOTHING;