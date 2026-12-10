-- ============================================================================
-- TEST & SIMULATION SEED DATA (DEVELOPMENT / HACKATHON DEMO ONLY)
-- ============================================================================
-- IMPORTANT:
-- 1. All records below are clearly marked with is_simulated = TRUE or labeled
--    as [SIMULATED TEST DATA] so they are NEVER mistaken for real-world data.
-- 2. Production environments must NOT depend on these sample records.
-- ============================================================================

INSERT INTO public.emergencies (
    id, title, description, category, severity, status, region, address,
    latitude, longitude, affected_people, is_simulated
) VALUES
(
    '11111111-1111-1111-1111-111111111101',
    '[SIMULATED] River Basin Flood Warning - Sector 4',
    'Simulated flood scenario for demonstration: heavy monsoon rainfall caused river overflow in low-lying villages.',
    'Flood',
    'critical',
    'active',
    'Coastal Delta Region',
    'Sector 4 Riverside Road, Demo District',
    13.0827,
    80.2707,
    420,
    TRUE
),
(
    '11111111-1111-1111-1111-111111111102',
    '[SIMULATED] Highway Landslide Supply Disruption',
    'Simulated landslide scenario blocking primary mountain supply corridor; alternate route required.',
    'Landslide',
    'high',
    'active',
    'Northern Highland',
    'NH-44 Milepost 18, Demo Ridge',
    11.4102,
    76.6950,
    185,
    TRUE
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.resources (
    id, name, category, quantity, reserved_quantity, unit, unit_price,
    reorder_threshold, location, latitude, longitude, is_simulated
) VALUES
(
    '22222222-2222-2222-2222-222222222201',
    '[SIMULATED] Bottled Drinking Water (1L Cases)',
    'Drinking Water',
    1200,
    100,
    'cases',
    4.50,
    200,
    'Central Relief Depot A',
    13.0604,
    80.2496,
    TRUE
),
(
    '22222222-2222-2222-2222-222222222202',
    '[SIMULATED] Emergency Dry Food Rations (72h Kit)',
    'Food Packages',
    850,
    50,
    'kits',
    12.00,
    150,
    'Central Relief Depot A',
    13.0604,
    80.2496,
    TRUE
),
(
    '22222222-2222-2222-2222-222222222203',
    '[SIMULATED] First Aid & Trauma Medical Kits',
    'Medicines',
    18,
    2,
    'boxes',
    45.00,
    30,
    'District Medical Hub B',
    13.0900,
    80.2100,
    TRUE
),
(
    '22222222-2222-2222-2222-222222222204',
    '[SIMULATED] Thermal Blankets & Tarpaulins',
    'Blankets',
    400,
    0,
    'packs',
    9.00,
    100,
    'Northern Staging Warehouse',
    11.4000,
    76.7000,
    TRUE
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.vehicles (
    id, registration_number, vehicle_type, capacity_kg, driver_name,
    driver_phone, current_location, latitude, longitude, last_location_at,
    status, is_simulated
) VALUES
(
    '33333333-3333-3333-3333-333333333301',
    'SIM-TRK-101',
    'truck',
    5000,
    'Simulated Driver A. Kumar',
    '+91-90000-00001',
    'Central Relief Depot A',
    13.0604,
    80.2496,
    NOW(),
    'available',
    TRUE
),
(
    '33333333-3333-3333-3333-333333333302',
    'SIM-VAN-204',
    'van',
    1500,
    'Simulated Driver R. Priya',
    '+91-90000-00002',
    'District Medical Hub B',
    13.0900,
    80.2100,
    NOW(),
    'available',
    TRUE
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.shelters (
    id, name, region, address, latitude, longitude, capacity,
    current_occupancy, facilities, contact_phone, status, is_simulated
) VALUES
(
    '44444444-4444-4444-4444-444444444401',
    '[SIMULATED] Municipal Community Hall Shelter',
    'Coastal Delta Region',
    '12 High Ground Ave, Demo District',
    13.0750,
    80.2600,
    300,
    85,
    '["Drinking Water", "Medical Desk", "Backup Power", "Sanitation"]'::jsonb,
    '+91-90000-11111',
    'open',
    TRUE
),
(
    '44444444-4444-4444-4444-444444444402',
    '[SIMULATED] Highland Polytechnic Relief Camp',
    'Northern Highland',
    '45 Ridge View Road, Demo Ridge',
    11.4150,
    76.7050,
    250,
    40,
    '["Food Kitchen", "Blankets", "First Aid"]'::jsonb,
    '+91-90000-22222',
    'open',
    TRUE
)
ON CONFLICT (id) DO NOTHING;
