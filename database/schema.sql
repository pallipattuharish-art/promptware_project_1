-- ============================================================================
-- EMERGENCY MANAGEMENT PLATFORM - COMPLETE POSTGRESQL SCHEMA (SUPABASE)
-- ============================================================================
-- Includes 17 core tables, constraints, indexes, triggers, atomic inventory
-- reservation RPC, and Row Level Security (RLS) policies.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper trigger function to keep updated_at current
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL DEFAULT '',
    phone TEXT,
    role TEXT NOT NULL DEFAULT 'citizen' CHECK (
        role IN ('citizen', 'emergency_responder', 'supplier', 'logistics_coordinator', 'admin')
    ),
    organization TEXT,
    region TEXT,
    avatar_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Automatically create a citizen profile on signup; never trust client role for admin
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    requested_role TEXT;
BEGIN
    requested_role := COALESCE(NEW.raw_user_meta_data->>'role', 'citizen');
    -- Prevent self-promotion to admin or privileged roles via public signup
    IF requested_role NOT IN ('citizen', 'supplier') THEN
        requested_role := 'citizen';
    END IF;

    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
        requested_role
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 2. EMERGENCIES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.emergencies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL CHECK (
        category IN (
            'Flood', 'Earthquake', 'Cyclone', 'Fire', 'Landslide',
            'Medical Emergency', 'Food Shortage', 'Water Shortage', 'Other'
        )
    ),
    severity TEXT NOT NULL DEFAULT 'medium' CHECK (
        severity IN ('low', 'medium', 'high', 'critical')
    ),
    status TEXT NOT NULL DEFAULT 'active' CHECK (
        status IN ('active', 'monitoring', 'contained', 'resolved')
    ),
    region TEXT NOT NULL,
    address TEXT,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    affected_people INTEGER NOT NULL DEFAULT 0 CHECK (affected_people >= 0),
    is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
    reported_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    assigned_coordinator UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_emergencies_status ON public.emergencies(status);
CREATE INDEX IF NOT EXISTS idx_emergencies_severity ON public.emergencies(severity);
CREATE INDEX IF NOT EXISTS idx_emergencies_category ON public.emergencies(category);
CREATE INDEX IF NOT EXISTS idx_emergencies_region ON public.emergencies(region);

DROP TRIGGER IF EXISTS trg_emergencies_updated_at ON public.emergencies;
CREATE TRIGGER trg_emergencies_updated_at
    BEFORE UPDATE ON public.emergencies
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. EMERGENCY REQUESTS (Citizen SOS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.emergency_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    emergency_id UUID REFERENCES public.emergencies(id) ON DELETE SET NULL,
    citizen_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    category TEXT NOT NULL CHECK (
        category IN (
            'Flood', 'Earthquake', 'Cyclone', 'Fire', 'Landslide',
            'Medical Emergency', 'Food Shortage', 'Water Shortage', 'Other'
        )
    ),
    status TEXT NOT NULL DEFAULT 'Submitted' CHECK (
        status IN (
            'Submitted', 'Under Review', 'Verified', 'Assigned',
            'In Progress', 'Resolved', 'Rejected'
        )
    ),
    urgency TEXT NOT NULL DEFAULT 'medium' CHECK (
        urgency IN ('low', 'medium', 'high', 'critical')
    ),
    affected_people INTEGER NOT NULL DEFAULT 1 CHECK (affected_people >= 1),
    description TEXT NOT NULL,
    requested_supplies JSONB NOT NULL DEFAULT '[]'::jsonb,
    location_consent BOOLEAN NOT NULL DEFAULT FALSE,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    address TEXT,
    region TEXT,
    photo_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
    duplicate_hash TEXT,
    is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_emergency_requests_citizen ON public.emergency_requests(citizen_id);
CREATE INDEX IF NOT EXISTS idx_emergency_requests_status ON public.emergency_requests(status);
CREATE INDEX IF NOT EXISTS idx_emergency_requests_dup_hash ON public.emergency_requests(duplicate_hash);

DROP TRIGGER IF EXISTS trg_emergency_requests_updated_at ON public.emergency_requests;
CREATE TRIGGER trg_emergency_requests_updated_at
    BEFORE UPDATE ON public.emergency_requests
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. EMERGENCY UPDATES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.emergency_updates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    emergency_id UUID REFERENCES public.emergencies(id) ON DELETE CASCADE,
    request_id UUID REFERENCES public.emergency_requests(id) ON DELETE CASCADE,
    author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    message TEXT NOT NULL,
    status_change TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_emergency_updates_emergency ON public.emergency_updates(emergency_id);
CREATE INDEX IF NOT EXISTS idx_emergency_updates_request ON public.emergency_updates(request_id);

-- ============================================================================
-- 5. SUPPLIERS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.suppliers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    business_name TEXT NOT NULL,
    contact_name TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    contact_phone TEXT NOT NULL,
    region TEXT NOT NULL,
    address TEXT NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    categories JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(owner_id, business_name)
);

CREATE INDEX IF NOT EXISTS idx_suppliers_owner ON public.suppliers(owner_id);
CREATE INDEX IF NOT EXISTS idx_suppliers_region ON public.suppliers(region);

DROP TRIGGER IF EXISTS trg_suppliers_updated_at ON public.suppliers;
CREATE TRIGGER trg_suppliers_updated_at
    BEFORE UPDATE ON public.suppliers
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 6. RESOURCES (INVENTORY)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (
        category IN (
            'Drinking Water', 'Food Packages', 'Medicines', 'Medical Equipment',
            'Blankets', 'Clothing', 'Rescue Equipment', 'Shelter Materials', 'Other Essentials'
        )
    ),
    quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    reserved_quantity INTEGER NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
    unit TEXT NOT NULL DEFAULT 'units',
    unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (unit_price >= 0),
    reorder_threshold INTEGER NOT NULL DEFAULT 20 CHECK (reorder_threshold >= 0),
    location TEXT NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    expiry_date DATE,
    is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_reserved_le_quantity CHECK (reserved_quantity <= quantity)
);

CREATE INDEX IF NOT EXISTS idx_resources_category ON public.resources(category);
CREATE INDEX IF NOT EXISTS idx_resources_location ON public.resources(location);
CREATE INDEX IF NOT EXISTS idx_resources_supplier ON public.resources(supplier_id);

DROP TRIGGER IF EXISTS trg_resources_updated_at ON public.resources;
CREATE TRIGGER trg_resources_updated_at
    BEFORE UPDATE ON public.resources
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 7. INVENTORY MOVEMENTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.inventory_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_id UUID NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
    movement_type TEXT NOT NULL CHECK (
        movement_type IN ('restock', 'reserve', 'release', 'dispatch', 'adjustment')
    ),
    quantity_delta INTEGER NOT NULL,
    reference_id UUID,
    actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_resource ON public.inventory_movements(resource_id);

-- ============================================================================
-- 8. SUPPLY ORDERS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.supply_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    emergency_id UUID REFERENCES public.emergencies(id) ON DELETE SET NULL,
    supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
    requested_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'pending_approval' CHECK (
        status IN (
            'pending_approval', 'approved', 'accepted', 'rejected',
            'dispatched', 'delivered', 'cancelled'
        )
    ),
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (total_amount >= 0),
    notes TEXT,
    ai_generated BOOLEAN NOT NULL DEFAULT FALSE,
    is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_supply_orders_status ON public.supply_orders(status);
CREATE INDEX IF NOT EXISTS idx_supply_orders_supplier ON public.supply_orders(supplier_id);
CREATE INDEX IF NOT EXISTS idx_supply_orders_emergency ON public.supply_orders(emergency_id);

DROP TRIGGER IF EXISTS trg_supply_orders_updated_at ON public.supply_orders;
CREATE TRIGGER trg_supply_orders_updated_at
    BEFORE UPDATE ON public.supply_orders
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 9. ORDER ITEMS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.supply_orders(id) ON DELETE CASCADE,
    resource_id UUID REFERENCES public.resources(id) ON DELETE SET NULL,
    item_name TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (unit_price >= 0)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);

-- ============================================================================
-- 10. VEHICLES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.vehicles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    registration_number TEXT UNIQUE NOT NULL,
    vehicle_type TEXT NOT NULL CHECK (
        vehicle_type IN ('truck', 'van', 'ambulance', 'boat', 'helicopter', 'pickup')
    ),
    capacity_kg INTEGER NOT NULL CHECK (capacity_kg > 0),
    driver_name TEXT NOT NULL,
    driver_phone TEXT NOT NULL,
    current_location TEXT,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    last_location_at TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'available' CHECK (
        status IN ('available', 'assigned', 'in_transit', 'maintenance', 'offline')
    ),
    is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vehicles_status ON public.vehicles(status);

DROP TRIGGER IF EXISTS trg_vehicles_updated_at ON public.vehicles;
CREATE TRIGGER trg_vehicles_updated_at
    BEFORE UPDATE ON public.vehicles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 11. DELIVERIES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES public.supply_orders(id) ON DELETE SET NULL,
    emergency_id UUID REFERENCES public.emergencies(id) ON DELETE SET NULL,
    vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
    coordinator_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    origin_address TEXT NOT NULL,
    destination_address TEXT NOT NULL,
    origin_lat DOUBLE PRECISION,
    origin_lng DOUBLE PRECISION,
    dest_lat DOUBLE PRECISION,
    dest_lng DOUBLE PRECISION,
    status TEXT NOT NULL DEFAULT 'scheduled' CHECK (
        status IN ('scheduled', 'loading', 'in_transit', 'delayed', 'delivered', 'cancelled')
    ),
    estimated_arrival TIMESTAMPTZ,
    actual_arrival TIMESTAMPTZ,
    route_summary JSONB,
    delay_reason TEXT,
    is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_deliveries_status ON public.deliveries(status);
CREATE INDEX IF NOT EXISTS idx_deliveries_vehicle ON public.deliveries(vehicle_id);

DROP TRIGGER IF EXISTS trg_deliveries_updated_at ON public.deliveries;
CREATE TRIGGER trg_deliveries_updated_at
    BEFORE UPDATE ON public.deliveries
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 12. DELIVERY LOCATIONS (Recorded GPS / Checkpoint History)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.delivery_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    delivery_id UUID NOT NULL REFERENCES public.deliveries(id) ON DELETE CASCADE,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    location_label TEXT,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_delivery_locations_delivery ON public.delivery_locations(delivery_id);

-- ============================================================================
-- 13. SHELTERS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.shelters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    region TEXT NOT NULL,
    address TEXT NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    capacity INTEGER NOT NULL DEFAULT 100 CHECK (capacity > 0),
    current_occupancy INTEGER NOT NULL DEFAULT 0 CHECK (current_occupancy >= 0),
    facilities JSONB NOT NULL DEFAULT '[]'::jsonb,
    contact_phone TEXT,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'full', 'closed')),
    is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_shelters_updated_at ON public.shelters;
CREATE TRIGGER trg_shelters_updated_at
    BEFORE UPDATE ON public.shelters
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 14. NOTIFICATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    target_role TEXT,
    type TEXT NOT NULL CHECK (
        type IN (
            'new_emergency', 'assigned_request', 'low_inventory',
            'supplier_acceptance', 'vehicle_dispatch', 'delivery_delay',
            'completed_delivery', 'weather_warning', 'system'
        )
    ),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON public.notifications(recipient_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON public.notifications(is_read);

-- ============================================================================
-- 15. AI AGENT RUNS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ai_agent_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_name TEXT NOT NULL,
    emergency_id UUID REFERENCES public.emergencies(id) ON DELETE SET NULL,
    triggered_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    status TEXT NOT NULL CHECK (status IN ('running', 'completed', 'failed', 'timeout')),
    input_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    output_payload JSONB,
    error_message TEXT,
    duration_ms INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_agent_runs_agent ON public.ai_agent_runs(agent_name);
CREATE INDEX IF NOT EXISTS idx_ai_agent_runs_status ON public.ai_agent_runs(status);

-- ============================================================================
-- 16. AI RECOMMENDATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ai_recommendations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id UUID REFERENCES public.ai_agent_runs(id) ON DELETE CASCADE,
    emergency_id UUID REFERENCES public.emergencies(id) ON DELETE SET NULL,
    recommendation_type TEXT NOT NULL,
    summary TEXT NOT NULL,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    requires_human_approval BOOLEAN NOT NULL DEFAULT TRUE,
    approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (
        approval_status IN ('pending', 'approved', 'rejected')
    ),
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_recommendations_status ON public.ai_recommendations(approval_status);

-- ============================================================================
-- 17. AUDIT LOGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    actor_role TEXT,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs(entity_type, entity_id);

-- ============================================================================
-- ATOMIC INVENTORY RESERVATION RPC (Prevents negative stock & double allocation)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.reserve_resource_stock(
    p_resource_id UUID,
    p_quantity INTEGER,
    p_actor_id UUID DEFAULT NULL,
    p_reference_id UUID DEFAULT NULL,
    p_notes TEXT DEFAULT 'Stock reservation'
)
RETURNS public.resources AS $$
DECLARE
    v_resource public.resources;
    v_available INTEGER;
BEGIN
    IF p_quantity <= 0 THEN
        RAISE EXCEPTION 'Reservation quantity must be positive';
    END IF;

    SELECT * INTO v_resource
    FROM public.resources
    WHERE id = p_resource_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Resource % not found', p_resource_id;
    END IF;

    v_available := v_resource.quantity - v_resource.reserved_quantity;
    IF v_available < p_quantity THEN
        RAISE EXCEPTION 'Insufficient available stock: requested %, available %', p_quantity, v_available;
    END IF;

    UPDATE public.resources
    SET reserved_quantity = reserved_quantity + p_quantity
    WHERE id = p_resource_id
    RETURNING * INTO v_resource;

    INSERT INTO public.inventory_movements (
        resource_id, movement_type, quantity_delta, reference_id, actor_id, notes
    ) VALUES (
        p_resource_id, 'reserve', -p_quantity, p_reference_id, p_actor_id, p_notes
    );

    RETURN v_resource;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) HELPER & POLICIES
-- ============================================================================
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT AS $$
    SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supply_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shelters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_agent_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Profiles: users read/update own profile (role locked); admin reads/manages all
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
    FOR SELECT USING (id = auth.uid() OR public.current_user_role() IN ('admin', 'emergency_responder', 'logistics_coordinator'));
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
    FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid() AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS "profiles_admin_all" ON public.profiles;
CREATE POLICY "profiles_admin_all" ON public.profiles
    FOR ALL USING (public.current_user_role() = 'admin');

-- Emergencies: public/authenticated read; responders, coordinators, admins write
DROP POLICY IF EXISTS "emergencies_read_all" ON public.emergencies;
CREATE POLICY "emergencies_read_all" ON public.emergencies
    FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "emergencies_staff_write" ON public.emergencies;
CREATE POLICY "emergencies_staff_write" ON public.emergencies
    FOR ALL USING (public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin'));

-- Emergency Requests: citizens see/create own; staff see/manage all
DROP POLICY IF EXISTS "requests_citizen_own" ON public.emergency_requests;
CREATE POLICY "requests_citizen_own" ON public.emergency_requests
    FOR SELECT USING (citizen_id = auth.uid() OR public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin'));
DROP POLICY IF EXISTS "requests_citizen_insert" ON public.emergency_requests;
CREATE POLICY "requests_citizen_insert" ON public.emergency_requests
    FOR INSERT WITH CHECK (citizen_id = auth.uid());
DROP POLICY IF EXISTS "requests_staff_update" ON public.emergency_requests;
CREATE POLICY "requests_staff_update" ON public.emergency_requests
    FOR UPDATE USING (public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin'));

-- Emergency Updates
DROP POLICY IF EXISTS "updates_read_authenticated" ON public.emergency_updates;
CREATE POLICY "updates_read_authenticated" ON public.emergency_updates
    FOR SELECT USING (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "updates_staff_insert" ON public.emergency_updates;
CREATE POLICY "updates_staff_insert" ON public.emergency_updates
    FOR INSERT WITH CHECK (public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin'));

-- Suppliers: authenticated read verified; owner manages own; admin manages all
DROP POLICY IF EXISTS "suppliers_read" ON public.suppliers;
CREATE POLICY "suppliers_read" ON public.suppliers
    FOR SELECT USING (is_verified = TRUE OR owner_id = auth.uid() OR public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin'));
DROP POLICY IF EXISTS "suppliers_owner_write" ON public.suppliers;
CREATE POLICY "suppliers_owner_write" ON public.suppliers
    FOR ALL USING (owner_id = auth.uid() OR public.current_user_role() = 'admin');

-- Resources: authenticated read; supplier owns its resources; coordinators/responders/admin manage
DROP POLICY IF EXISTS "resources_read" ON public.resources;
CREATE POLICY "resources_read" ON public.resources
    FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "resources_write" ON public.resources;
CREATE POLICY "resources_write" ON public.resources
    FOR ALL USING (
        public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin')
        OR supplier_id IN (SELECT id FROM public.suppliers WHERE owner_id = auth.uid())
    );

-- Inventory movements
DROP POLICY IF EXISTS "movements_read" ON public.inventory_movements;
CREATE POLICY "movements_read" ON public.inventory_movements
    FOR SELECT USING (public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'supplier', 'admin'));
DROP POLICY IF EXISTS "movements_insert" ON public.inventory_movements;
CREATE POLICY "movements_insert" ON public.inventory_movements
    FOR INSERT WITH CHECK (public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'supplier', 'admin'));

-- Supply Orders & Order Items
DROP POLICY IF EXISTS "orders_read" ON public.supply_orders;
CREATE POLICY "orders_read" ON public.supply_orders
    FOR SELECT USING (
        public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin')
        OR supplier_id IN (SELECT id FROM public.suppliers WHERE owner_id = auth.uid())
    );
DROP POLICY IF EXISTS "orders_write" ON public.supply_orders;
CREATE POLICY "orders_write" ON public.supply_orders
    FOR ALL USING (
        public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin')
        OR supplier_id IN (SELECT id FROM public.suppliers WHERE owner_id = auth.uid())
    );

DROP POLICY IF EXISTS "order_items_read" ON public.order_items;
CREATE POLICY "order_items_read" ON public.order_items
    FOR SELECT USING (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "order_items_write" ON public.order_items;
CREATE POLICY "order_items_write" ON public.order_items
    FOR ALL USING (public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin'));

-- Vehicles, Deliveries, Delivery Locations
DROP POLICY IF EXISTS "vehicles_read" ON public.vehicles;
CREATE POLICY "vehicles_read" ON public.vehicles
    FOR SELECT USING (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "vehicles_write" ON public.vehicles;
CREATE POLICY "vehicles_write" ON public.vehicles
    FOR ALL USING (public.current_user_role() IN ('logistics_coordinator', 'emergency_responder', 'admin'));

DROP POLICY IF EXISTS "deliveries_read" ON public.deliveries;
CREATE POLICY "deliveries_read" ON public.deliveries
    FOR SELECT USING (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "deliveries_write" ON public.deliveries;
CREATE POLICY "deliveries_write" ON public.deliveries
    FOR ALL USING (public.current_user_role() IN ('logistics_coordinator', 'emergency_responder', 'admin'));

DROP POLICY IF EXISTS "delivery_locations_read" ON public.delivery_locations;
CREATE POLICY "delivery_locations_read" ON public.delivery_locations
    FOR SELECT USING (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "delivery_locations_write" ON public.delivery_locations;
CREATE POLICY "delivery_locations_write" ON public.delivery_locations
    FOR INSERT WITH CHECK (public.current_user_role() IN ('logistics_coordinator', 'emergency_responder', 'admin'));

-- Shelters: public read; staff write
DROP POLICY IF EXISTS "shelters_read" ON public.shelters;
CREATE POLICY "shelters_read" ON public.shelters
    FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "shelters_write" ON public.shelters;
CREATE POLICY "shelters_write" ON public.shelters
    FOR ALL USING (public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin'));

-- Notifications: recipient or target role
DROP POLICY IF EXISTS "notifications_read" ON public.notifications;
CREATE POLICY "notifications_read" ON public.notifications
    FOR SELECT USING (
        recipient_id = auth.uid()
        OR target_role = public.current_user_role()
        OR public.current_user_role() = 'admin'
    );
DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own" ON public.notifications
    FOR UPDATE USING (recipient_id = auth.uid() OR target_role = public.current_user_role());

-- AI Runs & Recommendations
DROP POLICY IF EXISTS "ai_runs_read" ON public.ai_agent_runs;
CREATE POLICY "ai_runs_read" ON public.ai_agent_runs
    FOR SELECT USING (public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin'));
DROP POLICY IF EXISTS "ai_recommendations_read" ON public.ai_recommendations;
CREATE POLICY "ai_recommendations_read" ON public.ai_recommendations
    FOR SELECT USING (public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin'));
DROP POLICY IF EXISTS "ai_recommendations_write" ON public.ai_recommendations;
CREATE POLICY "ai_recommendations_write" ON public.ai_recommendations
    FOR UPDATE USING (public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin'));

-- Audit Logs: admin only
DROP POLICY IF EXISTS "audit_logs_admin_read" ON public.audit_logs;
CREATE POLICY "audit_logs_admin_read" ON public.audit_logs
    FOR SELECT USING (public.current_user_role() = 'admin');


-- ============================================================================
-- 18. WEATHER ALERTS, 19. USER SETTINGS, 20. AI CONVERSATIONS
-- ============================================================================
ALTER TABLE public.emergency_requests
    ADD COLUMN IF NOT EXISTS assigned_responder_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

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

CREATE TABLE IF NOT EXISTS public.ai_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'te')),
    emergency_type TEXT,
    user_message TEXT NOT NULL,
    assistant_response JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.weather_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "weather_alerts_read_all" ON public.weather_alerts;
CREATE POLICY "weather_alerts_read_all" ON public.weather_alerts FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "weather_alerts_staff_write" ON public.weather_alerts;
CREATE POLICY "weather_alerts_staff_write" ON public.weather_alerts FOR ALL USING (public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin'));
DROP POLICY IF EXISTS "user_settings_own" ON public.user_settings;
CREATE POLICY "user_settings_own" ON public.user_settings FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "ai_conversations_own" ON public.ai_conversations;
CREATE POLICY "ai_conversations_own" ON public.ai_conversations FOR SELECT USING (user_id = auth.uid() OR public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "ai_conversations_insert" ON public.ai_conversations;
CREATE POLICY "ai_conversations_insert" ON public.ai_conversations FOR INSERT WITH CHECK (user_id IS NULL OR user_id = auth.uid());


-- ============================================================================
-- 21. RESPONDER LOCATIONS & REDUCED MOTION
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
DROP POLICY IF EXISTS "responder_locations_staff_read" ON public.responder_locations;
CREATE POLICY "responder_locations_staff_read" ON public.responder_locations FOR SELECT USING (public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin'));
DROP POLICY IF EXISTS "responder_locations_own_write" ON public.responder_locations;
CREATE POLICY "responder_locations_own_write" ON public.responder_locations FOR ALL USING (responder_id = auth.uid() AND public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin')) WITH CHECK (responder_id = auth.uid() AND public.current_user_role() IN ('emergency_responder', 'logistics_coordinator', 'admin'));
