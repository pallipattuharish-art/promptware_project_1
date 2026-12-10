-- ============================================================================
-- MIGRATION 004: Bilingual Settings, Weather Alerts, AI Conversations,
-- and Responder Assignment Tracking
-- ============================================================================

-- 1. Add assigned_responder_id to emergency_requests
ALTER TABLE public.emergency_requests
    ADD COLUMN IF NOT EXISTS assigned_responder_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_emergency_requests_responder
    ON public.emergency_requests(assigned_responder_id);

-- 2. Weather Alerts (Verified Meteorological & Disaster Warnings)
CREATE TABLE IF NOT EXISTS public.weather_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    region TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    alert_type TEXT NOT NULL DEFAULT 'forecast' CHECK (alert_type IN ('forecast', 'official_warning')),
    source TEXT NOT NULL,
    description TEXT NOT NULL,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_weather_alerts_region ON public.weather_alerts(region);
CREATE INDEX IF NOT EXISTS idx_weather_alerts_active ON public.weather_alerts(is_active);

-- 3. User Settings (Persisted Profile, Notifications, Privacy & Accessibility)
CREATE TABLE IF NOT EXISTS public.user_settings (
    user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'te')),
    font_size TEXT NOT NULL DEFAULT 'normal' CHECK (font_size IN ('normal', 'large')),
    high_contrast BOOLEAN NOT NULL DEFAULT FALSE,
    theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
    notify_emergency_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    notify_weather_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    notify_flood_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    notify_earthquake_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    notify_request_updates BOOLEAN NOT NULL DEFAULT TRUE,
    notify_delivery_updates BOOLEAN NOT NULL DEFAULT TRUE,
    location_sharing_consent BOOLEAN NOT NULL DEFAULT FALSE,
    profile_visibility TEXT NOT NULL DEFAULT 'responders_only' CHECK (profile_visibility IN ('private', 'responders_only')),
    deletion_requested BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. AI Conversations (Bilingual Emergency Safety Assistant Logs)
CREATE TABLE IF NOT EXISTS public.ai_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'te')),
    emergency_type TEXT,
    user_message TEXT NOT NULL,
    assistant_response JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_conversations_user ON public.ai_conversations(user_id);

-- Enable RLS
ALTER TABLE public.weather_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "weather_alerts_read_all" ON public.weather_alerts
    FOR SELECT USING (TRUE);
CREATE POLICY "weather_alerts_staff_write" ON public.weather_alerts
    FOR ALL USING (public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin'));

CREATE POLICY "user_settings_own" ON public.user_settings
    FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "ai_conversations_own" ON public.ai_conversations
    FOR SELECT USING (user_id = auth.uid() OR public.current_user_role() = 'admin');
CREATE POLICY "ai_conversations_insert" ON public.ai_conversations
    FOR INSERT WITH CHECK (user_id IS NULL OR user_id = auth.uid());
