-- MarketLink development seed data
-- Source model: database/ER-DIAGRAM.md; sample values supplied in the seed pack.
-- Development/test fixtures only; rows use the reserved 910000+ ID range.
-- Inserts use ON CONFLICT DO NOTHING; the script does not delete rows or change schema.
-- Sample accounts use bcrypt hashes; the three UI demo accounts are configured with scrypt hashes below.
-- Auction product rows require public.products.price to allow NULL.

BEGIN;

-- Fail early if required columns or auction-price nullability are not present.
DO $$
DECLARE missing_columns text;
DECLARE incompatible_columns text;
BEGIN
    SELECT string_agg(format('%s.%s', required.table_name, required.column_name), ', ' ORDER BY required.table_name, required.column_name)
      INTO missing_columns
    FROM (VALUES
      ('users','user_id'),('users','email'),('users','password_hash'),('users','first_name'),('users','last_name'),('users','phone'),('users','account_type'),('users','company_name'),('users','tax_id'),('users','is_active'),('users','created_at'),('users','updated_at'),
      ('roles','role_id'),('roles','role_name'),('roles','description'),
      ('user_roles','user_id'),('user_roles','role_id'),('user_roles','assigned_at'),
      ('seller_requests','seller_request_id'),('seller_requests','user_id'),('seller_requests','reviewed_by'),('seller_requests','request_number'),('seller_requests','status'),('seller_requests','submitted_at'),('seller_requests','reviewed_at'),
      ('categories','category_id'),('categories','name'),('categories','description'),('categories','parent_category_id'),
      ('products','product_id'),('products','seller_id'),('products','category_id'),('products','name'),('products','description'),('products','sale_type'),('products','price'),('products','stock_quantity'),('products','unit'),('products','location'),('products','image_url'),('products','condition'),('products','status'),('products','created_at'),('products','updated_at'),
      ('auctions','auction_id'),('auctions','product_id'),('auctions','starting_price'),('auctions','current_price'),('auctions','minimum_increment'),('auctions','start_time'),('auctions','end_time'),('auctions','status'),
      ('bids','bid_id'),('bids','auction_id'),('bids','bidder_id'),('bids','amount'),('bids','created_at'),
      ('carts','cart_id'),('carts','customer_id'),('carts','created_at'),('carts','updated_at'),
      ('cart_items','cart_item_id'),('cart_items','cart_id'),('cart_items','product_id'),('cart_items','quantity'),('cart_items','added_at'),
      ('orders','order_id'),('orders','customer_id'),('orders','created_at'),('orders','status'),('orders','total_amount'),('orders','shipping_address'),('orders','notes'),
      ('seller_orders','seller_order_id'),('seller_orders','order_id'),('seller_orders','seller_id'),('seller_orders','fulfillment_status'),
      ('order_items','order_item_id'),('order_items','seller_order_id'),('order_items','product_id'),('order_items','quantity'),('order_items','unit_price'),('order_items','subtotal'),
      ('auction_winners','winner_id'),('auction_winners','auction_id'),('auction_winners','buyer_id'),('auction_winners','winning_bid_id'),('auction_winners','final_price'),('auction_winners','order_id'),('auction_winners','awarded_at'),('auction_winners','status'),('auction_winners','offer_expires_at'),
      ('payments','payment_id'),('payments','order_id'),('payments','amount'),('payments','payment_method'),('payments','status'),('payments','transaction_reference'),('payments','idempotency_key'),('payments','created_at'),
      ('stock_reservations','reservation_id'),('stock_reservations','order_item_id'),('stock_reservations','quantity'),('stock_reservations','status'),('stock_reservations','reserved_at'),('stock_reservations','expires_at'),
      ('shipments','shipment_id'),('shipments','order_item_id'),('shipments','shipping_address'),('shipments','status'),('shipments','shipped_at'),('shipments','delivered_at'),('shipments','created_at'),
      ('returns','return_id'),('returns','order_item_id'),('returns','quantity'),('returns','status'),('returns','requested_at'),('returns','seller_received_at'),('returns','refunded_at'),
      ('reviews','review_id'),('reviews','customer_id'),('reviews','product_id'),('reviews','order_item_id'),('reviews','rating'),('reviews','comment'),('reviews','created_at'),
      ('notifications','notification_id'),('notifications','user_id'),('notifications','title'),('notifications','message'),('notifications','is_read'),('notifications','created_at'),
      ('audit_logs','log_id'),('audit_logs','user_id'),('audit_logs','action'),('audit_logs','entity_type'),('audit_logs','entity_id'),('audit_logs','details'),('audit_logs','created_at'),
      ('support_tickets','ticket_id'),('support_tickets','user_id'),('support_tickets','assigned_to'),('support_tickets','subject'),('support_tickets','description'),('support_tickets','status'),('support_tickets','created_at'),('support_tickets','updated_at'),
      ('reports','report_id'),('reports','reported_by'),('reports','product_id'),('reports','review_id'),('reports','reason'),('reports','status'),('reports','created_at')
    ) AS required(table_name, column_name)
    WHERE NOT EXISTS (
      SELECT 1 FROM information_schema.columns c
      WHERE c.table_schema = 'public'
        AND c.table_name = required.table_name
        AND c.column_name = required.column_name
    );

    IF missing_columns IS NOT NULL THEN
      RAISE EXCEPTION 'Seed aborted: database schema is not aligned with the MarketLink model. Missing columns: %', missing_columns;
    END IF;

    SELECT string_agg(format('%s.%s', required.table_name, required.column_name), ', ' ORDER BY required.table_name, required.column_name)
      INTO incompatible_columns
    FROM (VALUES ('products','price')) AS required(table_name, column_name)
    JOIN information_schema.columns c
      ON c.table_schema = 'public'
     AND c.table_name = required.table_name
     AND c.column_name = required.column_name
    WHERE c.is_nullable <> 'YES';

    IF incompatible_columns IS NOT NULL THEN
      RAISE EXCEPTION 'Seed aborted: these columns must allow NULL for auction products: %', incompatible_columns;
    END IF;
END $$;

-- 1. Users
INSERT INTO public.users
(user_id, email, password_hash, first_name, last_name, phone, account_type, company_name, tax_id, is_active, created_at, updated_at)
OVERRIDING SYSTEM VALUE
VALUES
(910001, 'admin@marketlink.test', '$2b$10$N67zx9Nifo9B0Df3LNc0huagWGawfWdeQ1iST4cT2MguQ.yAJwv9q', 'Admin', 'MarketLink', NULL, 'individual', NULL, NULL, true, CURRENT_TIMESTAMP - INTERVAL '100 days', CURRENT_TIMESTAMP - INTERVAL '1 day'),
(910002, 'ana.peric@marketlink.test', '$2b$10$N67zx9Nifo9B0Df3LNc0huagWGawfWdeQ1iST4cT2MguQ.yAJwv9q', 'Ana', 'Perić', '+385911000002', 'individual', NULL, NULL, true, CURRENT_TIMESTAMP - INTERVAL '80 days', CURRENT_TIMESTAMP - INTERVAL '5 days'),
(910003, 'ivan.bilic@marketlink.test', '$2b$10$N67zx9Nifo9B0Df3LNc0huagWGawfWdeQ1iST4cT2MguQ.yAJwv9q', 'Ivan', 'Bilić', '+385911000003', 'individual', NULL, NULL, true, CURRENT_TIMESTAMP - INTERVAL '75 days', CURRENT_TIMESTAMP - INTERVAL '4 days'),
(910004, 'maja.kovac@marketlink.test', '$2b$10$N67zx9Nifo9B0Df3LNc0huagWGawfWdeQ1iST4cT2MguQ.yAJwv9q', 'Maja', 'Kovač', '+385911000004', 'individual', NULL, NULL, true, CURRENT_TIMESTAMP - INTERVAL '40 days', CURRENT_TIMESTAMP - INTERVAL '2 days'),
(910005, 'luka.maric@marketlink.test', '$2b$10$N67zx9Nifo9B0Df3LNc0huagWGawfWdeQ1iST4cT2MguQ.yAJwv9q', 'Luka', 'Marić', '+385911000005', 'individual', NULL, NULL, true, CURRENT_TIMESTAMP - INTERVAL '35 days', CURRENT_TIMESTAMP - INTERVAL '1 day'),
(910006, 'petra.juric@marketlink.test', '$2b$10$N67zx9Nifo9B0Df3LNc0huagWGawfWdeQ1iST4cT2MguQ.yAJwv9q', 'Petra', 'Jurić', '+385911000006', 'individual', NULL, NULL, true, CURRENT_TIMESTAMP - INTERVAL '30 days', CURRENT_TIMESTAMP - INTERVAL '1 day'),
(910007, 'dino.vukovic@marketlink.test', '$2b$10$N67zx9Nifo9B0Df3LNc0huagWGawfWdeQ1iST4cT2MguQ.yAJwv9q', 'Dino', 'Vuković', '+385911000007', 'individual', NULL, NULL, true, CURRENT_TIMESTAMP - INTERVAL '20 days', CURRENT_TIMESTAMP - INTERVAL '3 days'),
(910008, 'nika.radic@marketlink.test', '$2b$10$N67zx9Nifo9B0Df3LNc0huagWGawfWdeQ1iST4cT2MguQ.yAJwv9q', 'Nika', 'Radić', '+385911000008', 'individual', NULL, NULL, true, CURRENT_TIMESTAMP - INTERVAL '10 days', CURRENT_TIMESTAMP - INTERVAL '1 day'),
(910009, 'kupac@marketlink.test', '4edc4dfd59943cf773549dcca03cd41e:67fca610cbb828851b2a4cb94ed6ce282130398dd4b014503790fd93aa5ccb27d722d94955754c5bf6b810ad8c2fc44afddb1c2df0c4bd6cc08f8a6f09373ff6', 'Ivan', 'Horvat', NULL, 'individual', NULL, NULL, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(910010, 'prodavac@marketlink.test', 'de1e29c48e08f9ca0374dfaa9a76717b:2b01232496729b4e0f63276c52cd17cc579bac7d1c2f02b5a5c1df5712ddf539c56377f3fd96688fc1f902c99a5733691dba192a589de491c8178c05e7fbe8d8', 'Marko', 'Kovac', NULL, 'individual', NULL, NULL, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;

-- Keep the existing seeded admin email compatible with the current demo login.
UPDATE public.users
SET password_hash = 'dcba4a1960c8d46c1e5c1f28e7e6016c:1fecac2762494acc140030cba018292a09061fe9f681c3085d0c5f072196ddd0b55ca77be2c9ff4b63572b00b1c06ec2996239499d912e697081b016d02512ac'
WHERE email = 'admin@marketlink.test';

-- 2. Ensure canonical application roles without replacing any pre-existing roles.
INSERT INTO public.roles (role_name, description)
SELECT required.role_name, required.description
FROM (VALUES
    ('buyer'::varchar, 'Kupac na marketplaceu'::text),
    ('seller'::varchar, 'Prodavatelj s odobrenim zahtjevom'::text),
    ('admin'::varchar, 'Administrator platforme'::text)
) AS required(role_name, description)
WHERE NOT EXISTS (
    SELECT 1 FROM public.roles existing WHERE existing.role_name = required.role_name
)
ON CONFLICT (role_name) DO NOTHING;

-- Migrate assignments from the earlier seed's reserved role IDs to the canonical IDs.
-- Keep those seed-created role rows, but rename them so they cannot shadow application roles.
DO $$
DECLARE
    role_map record;
    canonical_role_id integer;
BEGIN
    FOR role_map IN
        SELECT * FROM (VALUES
            (910001, 'buyer'::varchar, 'seed_legacy_buyer_910001'::varchar),
            (910002, 'seller'::varchar, 'seed_legacy_seller_910002'::varchar),
            (910003, 'admin'::varchar, 'seed_legacy_admin_910003'::varchar)
        ) AS role_mappings(seed_role_id, role_name, legacy_name)
    LOOP
        SELECT role_id INTO canonical_role_id
        FROM public.roles
        WHERE role_name = role_map.role_name;

        IF canonical_role_id IS NULL THEN
            RAISE EXCEPTION 'Seed aborted: canonical role % is missing', role_map.role_name;
        END IF;

        IF canonical_role_id <> role_map.seed_role_id THEN
            IF EXISTS (
                SELECT 1
                FROM public.user_roles legacy_assignment
                JOIN public.user_roles canonical_assignment
                  ON canonical_assignment.user_id = legacy_assignment.user_id
                 AND canonical_assignment.role_id = canonical_role_id
                WHERE legacy_assignment.role_id = role_map.seed_role_id
            ) THEN
                RAISE EXCEPTION 'Seed aborted: duplicate assignments exist for role %', role_map.role_name;
            END IF;

            UPDATE public.user_roles
            SET role_id = canonical_role_id
            WHERE role_id = role_map.seed_role_id;

            IF EXISTS (
                SELECT 1 FROM public.roles existing
                WHERE existing.role_name = role_map.legacy_name
                  AND existing.role_id <> role_map.seed_role_id
            ) THEN
                RAISE EXCEPTION 'Seed aborted: reserved legacy role name % is already in use', role_map.legacy_name;
            END IF;

            UPDATE public.roles
            SET role_name = role_map.legacy_name
            WHERE role_id = role_map.seed_role_id;
        END IF;
    END LOOP;
END $$;

INSERT INTO public.user_roles (user_id, role_id, assigned_at)
SELECT assignments.user_id, roles.role_id, assignments.assigned_at
FROM (VALUES
    (910001, 'admin'::varchar, CURRENT_TIMESTAMP - INTERVAL '100 days'),
    (910002, 'buyer'::varchar, CURRENT_TIMESTAMP - INTERVAL '80 days'),
    (910002, 'seller'::varchar, CURRENT_TIMESTAMP - INTERVAL '70 days'),
    (910003, 'buyer'::varchar, CURRENT_TIMESTAMP - INTERVAL '75 days'),
    (910003, 'seller'::varchar, CURRENT_TIMESTAMP - INTERVAL '65 days'),
    (910004, 'buyer'::varchar, CURRENT_TIMESTAMP - INTERVAL '40 days'),
    (910005, 'buyer'::varchar, CURRENT_TIMESTAMP - INTERVAL '35 days'),
    (910006, 'buyer'::varchar, CURRENT_TIMESTAMP - INTERVAL '30 days'),
    (910007, 'buyer'::varchar, CURRENT_TIMESTAMP - INTERVAL '20 days'),
    (910008, 'buyer'::varchar, CURRENT_TIMESTAMP - INTERVAL '10 days'),
    (910009, 'buyer'::varchar, CURRENT_TIMESTAMP),
    (910010, 'seller'::varchar, CURRENT_TIMESTAMP)
) AS assignments(user_id, role_name, assigned_at)
JOIN public.roles ON roles.role_name = assignments.role_name
ON CONFLICT (user_id, role_id) DO NOTHING;

-- 3. Seller requests
INSERT INTO public.seller_requests
(seller_request_id, user_id, reviewed_by, request_number, status, submitted_at, reviewed_at)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910002, 910001, 1, 'APPROVED', CURRENT_TIMESTAMP - INTERVAL '72 days', CURRENT_TIMESTAMP - INTERVAL '70 days'),
(910002, 910003, 910001, 1, 'APPROVED', CURRENT_TIMESTAMP - INTERVAL '67 days', CURRENT_TIMESTAMP - INTERVAL '65 days'),
(910003, 910008, NULL, 1, 'PENDING', CURRENT_TIMESTAMP - INTERVAL '2 days', NULL)
ON CONFLICT DO NOTHING;

-- 4. Categories
INSERT INTO public.categories (category_id, name, description, parent_category_id)
OVERRIDING SYSTEM VALUE VALUES
(910001, 'Lokalni proizvodi', 'Proizvodi lokalnih OPG-ova i malih proizvođača.', NULL),
(910002, 'Voće i povrće', 'Svježe i prerađeno voće i povrće.', 910001),
(910003, 'Med i mliječni proizvodi', 'Med, sir i proizvodi od mlijeka.', 910001),
(910004, 'Rukotvorine', 'Ručno izrađeni predmeti i lokalni obrti.', NULL),
(910005, 'Maslinovo ulje', 'Maslinovo ulje i proizvodi od maslina.', 910001)
ON CONFLICT DO NOTHING;

-- 5. Products: fixed-price products and one-unit auction products
INSERT INTO public.products
(product_id, seller_id, category_id, name, description, sale_type, price, stock_quantity, unit, location, image_url, status, created_at, updated_at)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910002, 910003, 'Dalmatinski med 900 g', 'Livadski med lokalnog proizvođača, pakiranje 900 g.', 'FIXED_PRICE', 9.50, 27, 'tegla', 'Sinj', 'https://placehold.co/800x600/png?text=Dalmatinski+med', 'ACTIVE', CURRENT_TIMESTAMP - INTERVAL '60 days', CURRENT_TIMESTAMP - INTERVAL '2 days'),
(910002, 910003, 910005, 'Ekstra djevičansko maslinovo ulje 1 L', 'Hladno prešano maslinovo ulje iz Dalmacije.', 'FIXED_PRICE', 18.00, 19, 'boca', 'Omiš', 'https://placehold.co/800x600/png?text=Maslinovo+ulje', 'ACTIVE', CURRENT_TIMESTAMP - INTERVAL '55 days', CURRENT_TIMESTAMP - INTERVAL '3 days'),
(910003, 910002, 910002, 'Suhe smokve 500 g', 'Prirodno sušene dalmatinske smokve, bez dodanog šećera.', 'FIXED_PRICE', 7.50, 44, 'pakiranje', 'Sinj', 'https://placehold.co/800x600/png?text=Suhe+smokve', 'ACTIVE', CURRENT_TIMESTAMP - INTERVAL '50 days', CURRENT_TIMESTAMP - INTERVAL '2 days'),
(910004, 910003, 910004, 'Ručno izrađena daska od oraha', 'Jedinstvena kuhinjska daska od masivnog oraha, aukcijska prodaja jednog komada.', 'AUCTION', NULL, 1, 'komad', 'Omiš', 'https://placehold.co/800x600/png?text=Drvena+daska', 'ACTIVE', CURRENT_TIMESTAMP - INTERVAL '20 days', CURRENT_TIMESTAMP - INTERVAL '1 day'),
(910005, 910002, 910003, 'Poklon paket sira i meda', 'Poklon paket lokalnog sira i meda, jedan raspoloživ primjerak na aukciji.', 'AUCTION', NULL, 1, 'paket', 'Sinj', 'https://placehold.co/800x600/png?text=Sir+i+med', 'ACTIVE', CURRENT_TIMESTAMP - INTERVAL '18 days', CURRENT_TIMESTAMP - INTERVAL '1 day'),
(910006, 910003, 910002, 'Domaći krumpir', 'Domaći krumpir iz lokalnog uzgoja.', 'FIXED_PRICE', 1.80, 115, 'kg', 'Trilj', 'https://placehold.co/800x600/png?text=Krumpir', 'ACTIVE', CURRENT_TIMESTAMP - INTERVAL '40 days', CURRENT_TIMESTAMP - INTERVAL '2 days'),
(910007, 910002, 910004, 'Ručno tkana vunena torba', 'Ručno tkana torba, unikatni primjerak ponuđen na aukciji.', 'AUCTION', NULL, 1, 'komad', 'Sinj', 'https://placehold.co/800x600/png?text=Vunena+torba', 'ACTIVE', CURRENT_TIMESTAMP - INTERVAL '15 days', CURRENT_TIMESTAMP - INTERVAL '1 day'),
(910008, 910003, 910004, 'Sapun s lavandom', 'Mali ručno izrađeni sapun s mirisom lavande.', 'FIXED_PRICE', 4.00, 80, 'komad', 'Omiš', 'https://placehold.co/800x600/png?text=Sapun+lavanda', 'ACTIVE', CURRENT_TIMESTAMP - INTERVAL '35 days', CURRENT_TIMESTAMP - INTERVAL '2 days'),
(910009, 910002, 910003, 'Domaća jaja, 10 komada', 'Svježa jaja iz slobodnog uzgoja.', 'FIXED_PRICE', 4.50, 34, 'pakiranje', 'Sinj', 'https://placehold.co/800x600/png?text=Domaća+jaja', 'ACTIVE', CURRENT_TIMESTAMP - INTERVAL '25 days', CURRENT_TIMESTAMP - INTERVAL '1 day'),
(910010, 910003, 910004, 'Bakrena posuda', 'Dekorativna bakrena posuda, jedan komad na aukciji.', 'AUCTION', NULL, 1, 'komad', 'Omiš', 'https://placehold.co/800x600/png?text=Bakrena+posuda', 'ACTIVE', CURRENT_TIMESTAMP - INTERVAL '14 days', CURRENT_TIMESTAMP - INTERVAL '1 day'),
(910011, 910002, 910004, 'Keramička zdjela', 'Ručno oblikovana keramička zdjela, aukcijska prodaja jednog komada.', 'AUCTION', NULL, 1, 'komad', 'Sinj', 'https://placehold.co/800x600/png?text=Keramička+zdjela', 'ACTIVE', CURRENT_TIMESTAMP - INTERVAL '12 days', CURRENT_TIMESTAMP - INTERVAL '1 day')
ON CONFLICT DO NOTHING;

-- 6. Auctions: active, ended with a live winner offer, scheduled, ended without bids, cancelled
INSERT INTO public.auctions
(auction_id, product_id, starting_price, current_price, minimum_increment, start_time, end_time, status)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910004, 25.00, 45.00, 5.00, CURRENT_TIMESTAMP - INTERVAL '1 day', CURRENT_TIMESTAMP + INTERVAL '2 days', 'ACTIVE'),
(910002, 910005, 20.00, 50.00, 5.00, CURRENT_TIMESTAMP - INTERVAL '5 days', CURRENT_TIMESTAMP - INTERVAL '1 day', 'ENDED'),
(910003, 910007, 12.00, 12.00, 2.00, CURRENT_TIMESTAMP + INTERVAL '2 days', CURRENT_TIMESTAMP + INTERVAL '5 days', 'SCHEDULED'),
(910004, 910010, 50.00, 50.00, 5.00, CURRENT_TIMESTAMP - INTERVAL '10 days', CURRENT_TIMESTAMP - INTERVAL '9 days', 'ENDED'),
(910005, 910011, 30.00, 30.00, 3.00, CURRENT_TIMESTAMP + INTERVAL '3 days', CURRENT_TIMESTAMP + INTERVAL '4 days', 'CANCELLED')
ON CONFLICT DO NOTHING;

-- 7. Bids: chronological, within auction windows, and matching each auction's current_price
INSERT INTO public.bids (bid_id, auction_id, bidder_id, amount, created_at)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910001, 910004, 25.00, CURRENT_TIMESTAMP - INTERVAL '20 hours'),
(910002, 910001, 910005, 30.00, CURRENT_TIMESTAMP - INTERVAL '15 hours'),
(910003, 910001, 910006, 35.00, CURRENT_TIMESTAMP - INTERVAL '10 hours'),
(910004, 910001, 910004, 40.00, CURRENT_TIMESTAMP - INTERVAL '5 hours'),
(910005, 910001, 910006, 45.00, CURRENT_TIMESTAMP - INTERVAL '2 hours'),
(910006, 910002, 910005, 25.00, CURRENT_TIMESTAMP - INTERVAL '4 days'),
(910007, 910002, 910006, 30.00, CURRENT_TIMESTAMP - INTERVAL '3 days 18 hours'),
(910008, 910002, 910005, 35.00, CURRENT_TIMESTAMP - INTERVAL '3 days'),
(910009, 910002, 910006, 40.00, CURRENT_TIMESTAMP - INTERVAL '36 hours'),
(910010, 910002, 910005, 50.00, CURRENT_TIMESTAMP - INTERVAL '30 hours')
ON CONFLICT DO NOTHING;

-- 8. Carts and cart items (fixed-price products only; auction products are not placed in carts)
INSERT INTO public.carts (cart_id, customer_id, created_at, updated_at)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910006, CURRENT_TIMESTAMP - INTERVAL '2 days', CURRENT_TIMESTAMP - INTERVAL '1 hour'),
(910002, 910007, CURRENT_TIMESTAMP - INTERVAL '1 day', CURRENT_TIMESTAMP - INTERVAL '3 hours')
ON CONFLICT DO NOTHING;

INSERT INTO public.cart_items (cart_item_id, cart_id, product_id, quantity, added_at)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910001, 910002, 1, CURRENT_TIMESTAMP - INTERVAL '1 hour'),
(910002, 910001, 910006, 4, CURRENT_TIMESTAMP - INTERVAL '50 minutes'),
(910003, 910002, 910001, 1, CURRENT_TIMESTAMP - INTERVAL '3 hours'),
(910004, 910002, 910008, 2, CURRENT_TIMESTAMP - INTERVAL '2 hours')
ON CONFLICT DO NOTHING;

-- 9. Orders: one delivered fixed-price order, one multi-seller order, and one pending auction-offer order
INSERT INTO public.orders
(order_id, customer_id, created_at, status, total_amount, shipping_address, notes)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910004, CURRENT_TIMESTAMP - INTERVAL '12 days', 'DELIVERED', 26.50, 'Ulica Domovinskog rata 12, 21230 Sinj', 'Seed scenario: completed fixed-price order.'),
(910002, 910005, CURRENT_TIMESTAMP - INTERVAL '3 days', 'PROCESSING', 31.50, 'Vukovarska 8, 21000 Split', 'Seed scenario: one checkout split between two sellers.'),
(910003, 910005, CURRENT_TIMESTAMP - INTERVAL '10 minutes', 'PENDING_PAYMENT', 50.00, 'Ulica Kralja Zvonimira 4, 21000 Split', 'Seed scenario: checkout order linked to an outstanding auction offer.')
ON CONFLICT DO NOTHING;

-- 10. Seller orders
INSERT INTO public.seller_orders
(seller_order_id, order_id, seller_id, fulfillment_status)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910001, 910002, 'DELIVERED'),
(910002, 910002, 910003, 'PROCESSING'),
(910003, 910002, 910002, 'PROCESSING'),
(910004, 910003, 910002, 'PENDING')
ON CONFLICT DO NOTHING;

-- 11. Order items (price snapshots; totals reconcile to orders.total_amount)
INSERT INTO public.order_items
(order_item_id, seller_order_id, product_id, quantity, unit_price, subtotal, status)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910001, 910001, 2, 9.50, 19.00, 'DELIVERED'),
(910002, 910001, 910003, 1, 7.50, 7.50, 'DELIVERED'),
(910003, 910002, 910002, 1, 18.00, 18.00, 'PROCESSING'),
(910004, 910002, 910006, 5, 1.80, 9.00, 'PROCESSING'),
(910005, 910003, 910009, 1, 4.50, 4.50, 'PROCESSING'),
(910006, 910004, 910005, 1, 50.00, 50.00, 'PENDING')
ON CONFLICT DO NOTHING;

-- 12. Auction winner: the ER relationship requires one unique order for each winner record
INSERT INTO public.auction_winners
(winner_id, auction_id, buyer_id, winning_bid_id, final_price, order_id, awarded_at, status, offer_expires_at)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910002, 910005, 910010, 50.00, 910003, CURRENT_TIMESTAMP - INTERVAL '23 hours', 'PAYMENT_PENDING', CURRENT_TIMESTAMP + INTERVAL '1 hour')
ON CONFLICT DO NOTHING;

-- 13. Simulated successful payments
INSERT INTO public.payments
(payment_id, order_id, amount, payment_method, status, transaction_reference, idempotency_key, created_at)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910001, 26.50, 'simulated', 'SUCCEEDED', 'SEED-TXN-910001', 'seed:payment:order-910001:success', CURRENT_TIMESTAMP - INTERVAL '12 days' + INTERVAL '20 minutes'),
(910002, 910002, 31.50, 'simulated', 'SUCCEEDED', 'SEED-TXN-910002', 'seed:payment:order-910002:success', CURRENT_TIMESTAMP - INTERVAL '3 days' + INTERVAL '25 minutes'),
(910003, 910003, 50.00, 'simulated', 'PENDING', NULL, 'seed:payment:order-910003:pending', CURRENT_TIMESTAMP - INTERVAL '9 minutes')
ON CONFLICT DO NOTHING;

-- 14. Stock reservations: all confirmed after successful simulated payment
INSERT INTO public.stock_reservations
(reservation_id, order_item_id, quantity, status, reserved_at, expires_at)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910001, 2, 'CONFIRMED', CURRENT_TIMESTAMP - INTERVAL '12 days', CURRENT_TIMESTAMP - INTERVAL '12 days' + INTERVAL '15 minutes'),
(910002, 910002, 1, 'CONFIRMED', CURRENT_TIMESTAMP - INTERVAL '12 days', CURRENT_TIMESTAMP - INTERVAL '12 days' + INTERVAL '15 minutes'),
(910003, 910003, 1, 'CONFIRMED', CURRENT_TIMESTAMP - INTERVAL '3 days', CURRENT_TIMESTAMP - INTERVAL '3 days' + INTERVAL '15 minutes'),
(910004, 910004, 5, 'CONFIRMED', CURRENT_TIMESTAMP - INTERVAL '3 days', CURRENT_TIMESTAMP - INTERVAL '3 days' + INTERVAL '15 minutes'),
(910005, 910005, 1, 'CONFIRMED', CURRENT_TIMESTAMP - INTERVAL '3 days', CURRENT_TIMESTAMP - INTERVAL '3 days' + INTERVAL '15 minutes'),
(910006, 910006, 1, 'RESERVED', CURRENT_TIMESTAMP - INTERVAL '10 minutes', CURRENT_TIMESTAMP + INTERVAL '5 minutes')
ON CONFLICT DO NOTHING;

-- 15. Shipments for delivered order items
INSERT INTO public.shipments
(shipment_id, order_item_id, shipping_address, status, shipped_at, delivered_at, created_at)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910001, 'Ulica Domovinskog rata 12, 21230 Sinj', 'DELIVERED', CURRENT_TIMESTAMP - INTERVAL '11 days', CURRENT_TIMESTAMP - INTERVAL '10 days', CURRENT_TIMESTAMP - INTERVAL '12 days'),
(910002, 910002, 'Ulica Domovinskog rata 12, 21230 Sinj', 'DELIVERED', CURRENT_TIMESTAMP - INTERVAL '11 days', CURRENT_TIMESTAMP - INTERVAL '10 days', CURRENT_TIMESTAMP - INTERVAL '12 days')
ON CONFLICT DO NOTHING;

-- 16. Return request within 14 days of delivery
INSERT INTO public.returns
(return_id, order_item_id, quantity, status, requested_at, seller_received_at, refunded_at)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910002, 1, 'PENDING', CURRENT_TIMESTAMP - INTERVAL '8 days', NULL, NULL)
ON CONFLICT DO NOTHING;

-- 17. Review for a delivered order item
INSERT INTO public.reviews
(review_id, customer_id, product_id, order_item_id, rating, comment, created_at)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910004, 910001, 910001, 5, 'Odličan med, lijepo zapakiran i brzo dostavljen.', CURRENT_TIMESTAMP - INTERVAL '9 days')
ON CONFLICT DO NOTHING;

-- 18. In-app outbid notifications for earlier bidders in the active auction
INSERT INTO public.notifications
(notification_id, user_id, title, message, is_read, created_at)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910004, 'Ponuda je nadmašena', 'Nova ponuda od 45,00 EUR nadmašila je vašu najvišu ponudu za aukciju Ručno izrađena daska od oraha.', false, CURRENT_TIMESTAMP - INTERVAL '2 hours'),
(910002, 910006, 'Ponuda je nadmašena', 'Nova ponuda od 50,00 EUR nadmašila je vašu najvišu ponudu za aukciju Poklon paket sira i meda.', false, CURRENT_TIMESTAMP - INTERVAL '30 hours')
ON CONFLICT DO NOTHING;

-- 19. Audit log
INSERT INTO public.audit_logs
(log_id, user_id, action, entity_type, entity_id, details, created_at)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910006, 'BID_PLACED', 'auction', 910001, 'Kupac je dao ponudu od 45,00 EUR; nova trenutačna cijena aukcije.', CURRENT_TIMESTAMP - INTERVAL '2 hours')
ON CONFLICT DO NOTHING;

-- 20. Support ticket
INSERT INTO public.support_tickets
(ticket_id, user_id, assigned_to, subject, description, status, created_at, updated_at)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910007, 910001, 'Upit o dostavi narudžbe', 'Kupac želi provjeriti očekivani rok dostave narudžbe. Testni zahtjev za prikaz administratorskog sučelja.', 'OPEN', CURRENT_TIMESTAMP - INTERVAL '1 day', CURRENT_TIMESTAMP - INTERVAL '12 hours')
ON CONFLICT DO NOTHING;

-- 21. Product report (exactly one target: product_id; review_id is NULL)
INSERT INTO public.reports
(report_id, reported_by, product_id, review_id, reason, status, created_at)
OVERRIDING SYSTEM VALUE VALUES
(910001, 910007, 910004, NULL, 'Testna prijava: potrebno je dopuniti opis dimenzija proizvoda.', 'PENDING', CURRENT_TIMESTAMP - INTERVAL '6 hours')
ON CONFLICT DO NOTHING;

-- Advance identity sequences beyond the explicit seed IDs without moving an already higher sequence backwards.
DO $$
DECLARE
    item record;
    sequence_name regclass;
    max_id bigint;
    sequence_last bigint;
BEGIN
    FOR item IN
      SELECT * FROM (VALUES
        ('users','user_id'),('roles','role_id'),('seller_requests','seller_request_id'),('categories','category_id'),('products','product_id'),
        ('auctions','auction_id'),('bids','bid_id'),('carts','cart_id'),('cart_items','cart_item_id'),('orders','order_id'),
        ('seller_orders','seller_order_id'),('order_items','order_item_id'),('auction_winners','winner_id'),('payments','payment_id'),
        ('stock_reservations','reservation_id'),('shipments','shipment_id'),('returns','return_id'),('reviews','review_id'),
        ('notifications','notification_id'),('audit_logs','log_id'),('support_tickets','ticket_id'),('reports','report_id')
      ) AS identity_columns(table_name, column_name)
    LOOP
      sequence_name := pg_get_serial_sequence(format('public.%I', item.table_name), item.column_name)::regclass;
      IF sequence_name IS NOT NULL THEN
        EXECUTE format('SELECT COALESCE(MAX(%I), 1) FROM public.%I', item.column_name, item.table_name) INTO max_id;
        EXECUTE format('SELECT last_value FROM %s', sequence_name) INTO sequence_last;
        PERFORM setval(sequence_name, GREATEST(max_id, COALESCE(sequence_last, 1)), true);
      END IF;
    END LOOP;
END $$;

COMMIT;

-- Quick post-seed count check (run separately if desired):
-- SELECT table_name, (xpath('/row/cnt/text()', query_to_xml(format('SELECT COUNT(*) AS cnt FROM public.%I', table_name), false, true, '')))[1]::text::bigint AS row_count
-- FROM (VALUES ('users'),('roles'),('user_roles'),('seller_requests'),('categories'),('products'),('auctions'),('bids'),('carts'),('cart_items'),('orders'),('seller_orders'),('order_items'),('auction_winners'),('payments'),('stock_reservations'),('shipments'),('returns'),('reviews'),('notifications'),('audit_logs'),('support_tickets'),('reports')) AS t(table_name);
