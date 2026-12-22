-- Initial MarketLink PostgreSQL schema, captured from the project's validated database baseline.
-- Apply once to a new, empty database. See database/migrations/README.md.
BEGIN;

CREATE TABLE public.schema_migrations (
    version varchar(100) PRIMARY KEY,
    description text NOT NULL,
    applied_at timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP
);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_type = 'BASE TABLE'
          AND table_name IN ('auction_winners', 'auctions', 'audit_logs', 'bids', 'cart_items', 'carts', 'categories', 'notifications', 'order_items', 'orders', 'payments', 'products', 'reports', 'returns', 'reviews', 'roles', 'seller_orders', 'seller_requests', 'shipments', 'stock_reservations', 'support_tickets', 'user_roles', 'users')
    ) THEN
        RAISE EXCEPTION 'Initial schema migration requires an empty public schema; existing tables were found';
    END IF;
END $$;

CREATE TABLE public."categories" (
    category_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    parent_category_id integer,
    CONSTRAINT categories_parent_category_id_fkey FOREIGN KEY (parent_category_id) REFERENCES categories(category_id) ON DELETE SET NULL,
    CONSTRAINT categories_pkey PRIMARY KEY (category_id),
    CONSTRAINT categories_name_key UNIQUE (name)
);

CREATE TABLE public."roles" (
    role_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    role_name character varying(30) NOT NULL,
    description text,
    CONSTRAINT roles_pkey PRIMARY KEY (role_id),
    CONSTRAINT roles_role_name_key UNIQUE (role_name)
);

CREATE TABLE public."users" (
    user_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    first_name character varying(100) NOT NULL,
    last_name character varying(100) NOT NULL,
    phone character varying(30),
    account_type character varying(20) NOT NULL,
    company_name character varying(150),
    tax_id character varying(30),
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT users_account_type_check CHECK (account_type::text = ANY (ARRAY['individual'::character varying, 'company'::character varying]::text[])),
    CONSTRAINT chk_company_data CHECK (account_type::text = 'individual'::text AND company_name IS NULL OR account_type::text = 'company'::text AND company_name IS NOT NULL),
    CONSTRAINT users_pkey PRIMARY KEY (user_id),
    CONSTRAINT users_email_key UNIQUE (email)
);

CREATE TABLE public."audit_logs" (
    log_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    user_id integer,
    action character varying(100) NOT NULL,
    entity_type character varying(50) NOT NULL,
    entity_id integer,
    details text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL,
    CONSTRAINT audit_logs_pkey PRIMARY KEY (log_id)
);

CREATE TABLE public."carts" (
    cart_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    customer_id integer NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT carts_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT carts_pkey PRIMARY KEY (cart_id),
    CONSTRAINT carts_customer_id_key UNIQUE (customer_id)
);

CREATE TABLE public."notifications" (
    notification_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    user_id integer NOT NULL,
    title character varying(150) NOT NULL,
    message text NOT NULL,
    is_read boolean DEFAULT false NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT notifications_pkey PRIMARY KEY (notification_id)
);

CREATE TABLE public."orders" (
    order_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    customer_id integer NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    status character varying(30) DEFAULT 'PENDING_PAYMENT'::character varying NOT NULL,
    total_amount numeric(12,2) DEFAULT 0 NOT NULL,
    shipping_address text NOT NULL,
    notes text,
    CONSTRAINT orders_total_amount_check CHECK (total_amount >= 0::numeric),
    CONSTRAINT valid_order_status CHECK (status::text = ANY (ARRAY['PENDING_PAYMENT'::character varying, 'CONFIRMED'::character varying, 'PROCESSING'::character varying, 'SHIPPED'::character varying, 'DELIVERED'::character varying, 'CANCELLED'::character varying]::text[])),
    CONSTRAINT orders_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES users(user_id),
    CONSTRAINT orders_pkey PRIMARY KEY (order_id),
    CONSTRAINT orders_order_customer_key UNIQUE (order_id, customer_id)
);

CREATE TABLE public."payments" (
    payment_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    order_id integer NOT NULL,
    amount numeric(12,2) NOT NULL,
    payment_method character varying(30) DEFAULT 'simulated'::character varying NOT NULL,
    status character varying(20) DEFAULT 'PENDING'::character varying NOT NULL,
    transaction_reference character varying(100),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    idempotency_key character varying NOT NULL,
    CONSTRAINT payments_amount_check CHECK (amount >= 0::numeric),
    CONSTRAINT payments_status_check CHECK (status::text = ANY (ARRAY['PENDING'::character varying, 'SUCCEEDED'::character varying, 'REJECTED'::character varying, 'TIMED_OUT'::character varying, 'REFUNDED'::character varying]::text[])),
    CONSTRAINT payments_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE RESTRICT,
    CONSTRAINT payments_pkey PRIMARY KEY (payment_id),
    CONSTRAINT payments_idempotency_key_key UNIQUE (idempotency_key),
    CONSTRAINT payments_transaction_reference_key UNIQUE (transaction_reference)
);

CREATE TABLE public."products" (
    product_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    seller_id integer NOT NULL,
    name character varying(150) NOT NULL,
    description text NOT NULL,
    price numeric(10,2),
    stock_quantity integer DEFAULT 0 NOT NULL,
    unit character varying(30),
    status character varying(20) DEFAULT 'ACTIVE'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    category_id integer NOT NULL,
    image_url character varying NOT NULL,
    sale_type character varying NOT NULL,
    location character varying NOT NULL,
    CONSTRAINT products_price_check CHECK (price >= 0::numeric),
    CONSTRAINT products_stock_quantity_check CHECK (stock_quantity >= 0),
    CONSTRAINT products_status_check CHECK (status::text = ANY (ARRAY['ACTIVE'::character varying, 'INACTIVE'::character varying, 'REMOVED'::character varying]::text[])),
    CONSTRAINT products_sale_type_check CHECK (sale_type::text = ANY (ARRAY['FIXED_PRICE'::character varying, 'AUCTION'::character varying]::text[])),
    CONSTRAINT products_category_id_fkey FOREIGN KEY (category_id) REFERENCES categories(category_id),
    CONSTRAINT products_seller_id_fkey FOREIGN KEY (seller_id) REFERENCES users(user_id),
    CONSTRAINT products_pkey PRIMARY KEY (product_id)
);

CREATE TABLE public."auctions" (
    auction_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    product_id integer NOT NULL,
    starting_price numeric NOT NULL,
    current_price numeric NOT NULL,
    minimum_increment numeric NOT NULL,
    start_time timestamp without time zone NOT NULL,
    end_time timestamp without time zone NOT NULL,
    status character varying NOT NULL,
    CONSTRAINT auctions_starting_price_check CHECK (starting_price >= 0::numeric),
    CONSTRAINT auctions_current_price_check CHECK (current_price >= 0::numeric),
    CONSTRAINT auctions_minimum_increment_check CHECK (minimum_increment > 0::numeric),
    CONSTRAINT auctions_status_check CHECK (status::text = ANY (ARRAY['SCHEDULED'::character varying, 'ACTIVE'::character varying, 'ENDED'::character varying, 'CANCELLED'::character varying]::text[])),
    CONSTRAINT auctions_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(product_id),
    CONSTRAINT auctions_pkey PRIMARY KEY (auction_id)
);

CREATE TABLE public."bids" (
    bid_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    auction_id integer NOT NULL,
    bidder_id integer NOT NULL,
    amount numeric NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT bids_amount_check CHECK (amount > 0::numeric),
    CONSTRAINT bids_bidder_id_fkey FOREIGN KEY (bidder_id) REFERENCES users(user_id),
    CONSTRAINT bids_auction_id_fkey FOREIGN KEY (auction_id) REFERENCES auctions(auction_id),
    CONSTRAINT bids_pkey PRIMARY KEY (bid_id),
    -- Required by auction_winners_bidder_bid_fk to ensure the winner is the bidder on that auction.
    CONSTRAINT bids_auction_bid_bidder_key UNIQUE (auction_id, bid_id, bidder_id)
);

CREATE TABLE public."auction_winners" (
    winner_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    auction_id integer NOT NULL,
    buyer_id integer NOT NULL,
    winning_bid_id integer NOT NULL,
    final_price numeric NOT NULL,
    order_id integer NOT NULL,
    awarded_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    status character varying NOT NULL,
    offer_expires_at timestamp without time zone,
    CONSTRAINT auction_winners_status_check CHECK (status::text = ANY (ARRAY['OFFER_PENDING'::character varying, 'PAYMENT_PENDING'::character varying, 'PAID'::character varying, 'PAYMENT_REJECTED'::character varying, 'PAYMENT_TIMED_OUT'::character varying, 'EXPIRED'::character varying]::text[])),
    CONSTRAINT auction_winners_order_buyer_fk FOREIGN KEY (order_id, buyer_id) REFERENCES orders(order_id, customer_id),
    CONSTRAINT auction_winners_auction_id_fkey FOREIGN KEY (auction_id) REFERENCES auctions(auction_id),
    CONSTRAINT auction_winners_buyer_id_fkey FOREIGN KEY (buyer_id) REFERENCES users(user_id),
    CONSTRAINT auction_winners_bidder_bid_fk FOREIGN KEY (auction_id, winning_bid_id, buyer_id) REFERENCES bids(auction_id, bid_id, bidder_id),
    CONSTRAINT auction_winners_pkey PRIMARY KEY (winner_id),
    CONSTRAINT auction_winners_order_id_key UNIQUE (order_id),
    CONSTRAINT auction_winners_winning_bid_id_key UNIQUE (winning_bid_id)
);

CREATE TABLE public."cart_items" (
    cart_item_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    cart_id integer NOT NULL,
    product_id integer NOT NULL,
    quantity integer NOT NULL,
    added_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT cart_items_quantity_check CHECK (quantity > 0),
    CONSTRAINT cart_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
    CONSTRAINT cart_items_cart_id_fkey FOREIGN KEY (cart_id) REFERENCES carts(cart_id) ON DELETE CASCADE,
    CONSTRAINT cart_items_pkey PRIMARY KEY (cart_item_id),
    CONSTRAINT unique_cart_product UNIQUE (cart_id, product_id)
);

CREATE TABLE public."seller_orders" (
    seller_order_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    order_id integer NOT NULL,
    seller_id integer NOT NULL,
    fulfillment_status character varying DEFAULT 'PENDING'::character varying NOT NULL,
    CONSTRAINT seller_orders_seller_id_fkey FOREIGN KEY (seller_id) REFERENCES users(user_id),
    CONSTRAINT seller_orders_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(order_id),
    CONSTRAINT seller_orders_pkey PRIMARY KEY (seller_order_id),
    CONSTRAINT seller_orders_order_id_seller_id_key UNIQUE (order_id, seller_id)
);

CREATE TABLE public."order_items" (
    order_item_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    product_id integer NOT NULL,
    quantity integer NOT NULL,
    unit_price numeric(10,2) NOT NULL,
    subtotal numeric(12,2) NOT NULL,
    status character varying(30) DEFAULT 'PENDING'::character varying NOT NULL,
    seller_order_id integer NOT NULL,
    CONSTRAINT order_items_unit_price_check CHECK (unit_price >= 0::numeric),
    CONSTRAINT order_items_subtotal_check CHECK (subtotal >= 0::numeric),
    CONSTRAINT order_items_status_check CHECK (status::text = ANY (ARRAY['PENDING'::character varying, 'CONFIRMED'::character varying, 'PROCESSING'::character varying, 'SHIPPED'::character varying, 'DELIVERED'::character varying, 'CANCELLED'::character varying]::text[])),
    CONSTRAINT order_items_quantity_check CHECK (quantity > 0),
    CONSTRAINT order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE RESTRICT,
    CONSTRAINT order_items_seller_order_id_fkey FOREIGN KEY (seller_order_id) REFERENCES seller_orders(seller_order_id),
    CONSTRAINT order_items_pkey PRIMARY KEY (order_item_id)
);

CREATE TABLE public."returns" (
    return_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    order_item_id integer NOT NULL,
    quantity integer NOT NULL,
    status character varying DEFAULT 'PENDING'::character varying NOT NULL,
    requested_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    seller_received_at timestamp without time zone,
    refunded_at timestamp without time zone,
    CONSTRAINT returns_quantity_check CHECK (quantity > 0),
    CONSTRAINT returns_status_check CHECK (status::text = ANY (ARRAY['PENDING'::character varying, 'RECEIVED'::character varying, 'REFUNDED'::character varying, 'CANCELLED'::character varying]::text[])),
    CONSTRAINT returns_order_item_id_fkey FOREIGN KEY (order_item_id) REFERENCES order_items(order_item_id),
    CONSTRAINT returns_pkey PRIMARY KEY (return_id)
);

CREATE TABLE public."reviews" (
    review_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    customer_id integer NOT NULL,
    product_id integer NOT NULL,
    order_item_id integer NOT NULL,
    rating integer NOT NULL,
    comment text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT reviews_rating_check CHECK (rating >= 1 AND rating <= 5),
    CONSTRAINT reviews_order_item_id_fkey FOREIGN KEY (order_item_id) REFERENCES order_items(order_item_id),
    CONSTRAINT reviews_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(product_id),
    CONSTRAINT reviews_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES users(user_id),
    CONSTRAINT reviews_pkey PRIMARY KEY (review_id),
    CONSTRAINT reviews_order_item_id_key UNIQUE (order_item_id)
);

CREATE TABLE public."reports" (
    report_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    reported_by integer NOT NULL,
    product_id integer,
    review_id integer,
    reason text NOT NULL,
    status character varying(30) DEFAULT 'PENDING'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT reports_status_check CHECK (status::text = ANY (ARRAY['PENDING'::character varying, 'UNDER_REVIEW'::character varying, 'ACCEPTED'::character varying, 'REJECTED'::character varying]::text[])),
    CONSTRAINT report_target_check CHECK (product_id IS NOT NULL AND review_id IS NULL OR product_id IS NULL AND review_id IS NOT NULL),
    CONSTRAINT reports_review_id_fkey FOREIGN KEY (review_id) REFERENCES reviews(review_id) ON DELETE CASCADE,
    CONSTRAINT reports_reported_by_fkey FOREIGN KEY (reported_by) REFERENCES users(user_id),
    CONSTRAINT reports_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
    CONSTRAINT reports_pkey PRIMARY KEY (report_id)
);

CREATE TABLE public."seller_requests" (
    seller_request_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    user_id integer NOT NULL,
    reviewed_by integer,
    request_number integer NOT NULL,
    status character varying DEFAULT 'PENDING'::character varying NOT NULL,
    submitted_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    reviewed_at timestamp without time zone,
    CONSTRAINT seller_requests_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES users(user_id),
    CONSTRAINT seller_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(user_id),
    CONSTRAINT seller_requests_status_check CHECK (status::text = ANY (ARRAY['PENDING'::character varying, 'APPROVED'::character varying, 'REJECTED'::character varying, 'CANCELLED'::character varying]::text[])),
    CONSTRAINT seller_requests_pkey PRIMARY KEY (seller_request_id)
);

CREATE TABLE public."shipments" (
    shipment_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    order_item_id integer NOT NULL,
    tracking_number character varying(100),
    shipping_address text NOT NULL,
    status character varying(30) DEFAULT 'PENDING'::character varying NOT NULL,
    shipped_at timestamp without time zone,
    delivered_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT shipments_status_check CHECK (status::text = ANY (ARRAY['PENDING'::character varying, 'PREPARING'::character varying, 'SHIPPED'::character varying, 'DELIVERED'::character varying, 'FAILED'::character varying]::text[])),
    CONSTRAINT shipments_order_item_id_fkey FOREIGN KEY (order_item_id) REFERENCES order_items(order_item_id) ON DELETE RESTRICT,
    CONSTRAINT shipments_pkey PRIMARY KEY (shipment_id),
    CONSTRAINT shipments_order_item_id_key UNIQUE (order_item_id),
    CONSTRAINT shipments_tracking_number_key UNIQUE (tracking_number)
);

CREATE TABLE public."stock_reservations" (
    reservation_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    order_item_id integer NOT NULL,
    quantity integer NOT NULL,
    status character varying(20) DEFAULT 'RESERVED'::character varying NOT NULL,
    reserved_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    expires_at timestamp without time zone,
    CONSTRAINT stock_reservations_quantity_check CHECK (quantity > 0),
    CONSTRAINT stock_reservations_status_check CHECK (status::text = ANY (ARRAY['RESERVED'::character varying, 'CONFIRMED'::character varying, 'RELEASED'::character varying, 'EXPIRED'::character varying]::text[])),
    CONSTRAINT stock_reservations_order_item_id_fkey FOREIGN KEY (order_item_id) REFERENCES order_items(order_item_id) ON DELETE RESTRICT,
    CONSTRAINT stock_reservations_pkey PRIMARY KEY (reservation_id)
);

CREATE TABLE public."support_tickets" (
    ticket_id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
    user_id integer NOT NULL,
    assigned_to integer,
    subject character varying(200) NOT NULL,
    description text NOT NULL,
    status character varying(30) DEFAULT 'OPEN'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT support_tickets_status_check CHECK (status::text = ANY (ARRAY['OPEN'::character varying, 'IN_PROGRESS'::character varying, 'RESOLVED'::character varying, 'CLOSED'::character varying]::text[])),
    CONSTRAINT support_tickets_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES users(user_id) ON DELETE SET NULL,
    CONSTRAINT support_tickets_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(user_id),
    CONSTRAINT support_tickets_pkey PRIMARY KEY (ticket_id)
);

CREATE TABLE public."user_roles" (
    user_id integer NOT NULL,
    role_id integer NOT NULL,
    assigned_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT user_roles_role_id_fkey FOREIGN KEY (role_id) REFERENCES roles(role_id) ON DELETE RESTRICT,
    CONSTRAINT user_roles_pkey PRIMARY KEY (user_id, role_id)
);

-- Supporting indexes from the current development schema.
CREATE UNIQUE INDEX auctions_one_scheduled_or_active_per_product_uidx ON public.auctions USING btree (product_id) WHERE ((status)::text = ANY ((ARRAY['SCHEDULED'::character varying, 'ACTIVE'::character varying])::text[]));
CREATE UNIQUE INDEX auction_winners_one_pending_offer_per_auction_uidx ON public.auction_winners USING btree (auction_id) WHERE ((status)::text = ANY ((ARRAY['OFFER_PENDING'::character varying, 'PAYMENT_PENDING'::character varying])::text[]));
CREATE UNIQUE INDEX auction_winners_one_paid_offer_per_auction_uidx ON public.auction_winners USING btree (auction_id) WHERE ((status)::text = 'PAID'::text);
CREATE INDEX auctions_product_status_time_idx ON public.auctions USING btree (product_id, status, start_time, end_time);
CREATE INDEX auctions_status_end_time_idx ON public.auctions USING btree (status, end_time);
CREATE INDEX bids_auction_amount_time_idx ON public.bids USING btree (auction_id, amount DESC, created_at DESC, bid_id DESC);
CREATE INDEX bids_bidder_time_idx ON public.bids USING btree (bidder_id, created_at DESC);
CREATE INDEX auction_winners_auction_status_expiry_idx ON public.auction_winners USING btree (auction_id, status, offer_expires_at);
CREATE INDEX auction_winners_buyer_status_expiry_idx ON public.auction_winners USING btree (buyer_id, status, offer_expires_at);
CREATE INDEX audit_logs_user_id_idx ON public.audit_logs USING btree (user_id);
CREATE INDEX cart_items_product_id_idx ON public.cart_items USING btree (product_id);
CREATE INDEX categories_parent_category_id_idx ON public.categories USING btree (parent_category_id);
CREATE INDEX notifications_user_id_idx ON public.notifications USING btree (user_id);
CREATE INDEX order_items_product_id_idx ON public.order_items USING btree (product_id);
CREATE INDEX order_items_seller_order_id_idx ON public.order_items USING btree (seller_order_id);
CREATE INDEX orders_customer_created_at_idx ON public.orders USING btree (customer_id, created_at);
CREATE INDEX payments_order_created_at_idx ON public.payments USING btree (order_id, created_at);
CREATE INDEX products_category_id_idx ON public.products USING btree (category_id);
CREATE INDEX products_seller_id_idx ON public.products USING btree (seller_id);
CREATE INDEX reports_review_id_idx ON public.reports USING btree (review_id);
CREATE INDEX reports_reported_by_idx ON public.reports USING btree (reported_by);
CREATE INDEX reports_product_id_idx ON public.reports USING btree (product_id);
CREATE INDEX returns_order_item_id_idx ON public.returns USING btree (order_item_id);
CREATE INDEX reviews_product_id_idx ON public.reviews USING btree (product_id);
CREATE INDEX reviews_customer_id_idx ON public.reviews USING btree (customer_id);
CREATE INDEX seller_orders_seller_id_idx ON public.seller_orders USING btree (seller_id);
CREATE INDEX seller_requests_reviewed_by_idx ON public.seller_requests USING btree (reviewed_by);
CREATE INDEX seller_requests_user_id_idx ON public.seller_requests USING btree (user_id);
CREATE INDEX stock_reservations_item_status_expiry_idx ON public.stock_reservations USING btree (order_item_id, status, expires_at);
CREATE INDEX support_tickets_assigned_to_idx ON public.support_tickets USING btree (assigned_to);
CREATE INDEX support_tickets_user_id_idx ON public.support_tickets USING btree (user_id);
CREATE INDEX user_roles_role_id_idx ON public.user_roles USING btree (role_id);
CREATE INDEX auction_winners_bid_buyer_auction_idx ON public.auction_winners USING btree (auction_id, winning_bid_id, buyer_id);
CREATE INDEX auction_winners_order_buyer_idx ON public.auction_winners USING btree (order_id, buyer_id);


INSERT INTO public.schema_migrations (version, description)
VALUES ('001', 'Initial MarketLink schema');

COMMIT;
