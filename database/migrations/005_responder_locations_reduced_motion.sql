-- ============================================================================
-- MIGRATION 005: Authorised Responder GPS Tracking & Reduced Motion Setting
-- ============================================================================

ALTER TABLE public.user_settings
    ADD COLUMN IF NOT EXISTS reduced_motion BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS public.responder_locations (
    responder_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    accuracy_meters DOUBLE PRECISION,
    is_sharing BOOLEAN NOT NULL DEFAULT TRUE,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.responder_locations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "responder_locations_staff_read" ON public.responder_locations
    FOR SELECT USING (
        public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin')
    );

CREATE POLICY "responder_locations_own_write" ON public.responder_locations
    FOR ALL USING (
        responder_id = auth.uid()
        AND public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin')
    )
    WITH CHECK (
        responder_id = auth.uid()
        AND public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin')
    );
