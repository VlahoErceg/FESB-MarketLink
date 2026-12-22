-- Allow auctions without an opening price and support optional buy-now pricing.
BEGIN;

ALTER TABLE public.auctions
    ALTER COLUMN starting_price DROP NOT NULL;

ALTER TABLE public.auctions
    ADD COLUMN buy_now_price numeric(10,2),
    ADD CONSTRAINT auctions_buy_now_price_check
        CHECK (buy_now_price IS NULL OR buy_now_price > 0);

INSERT INTO public.schema_migrations (version, description)
VALUES ('003', 'Optional auction opening and buy-now prices');

COMMIT;
