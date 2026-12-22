BEGIN;

CREATE TABLE public.user_favorites (
    user_id integer NOT NULL,
    product_id integer NOT NULL,
    created_at timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT user_favorites_pkey PRIMARY KEY (user_id, product_id),
    CONSTRAINT user_favorites_user_id_fkey FOREIGN KEY (user_id)
        REFERENCES public.users(user_id) ON DELETE CASCADE,
    CONSTRAINT user_favorites_product_id_fkey FOREIGN KEY (product_id)
        REFERENCES public.products(product_id) ON DELETE CASCADE
);

CREATE INDEX user_favorites_product_id_idx
    ON public.user_favorites(product_id);

INSERT INTO public.schema_migrations (version, description)
VALUES ('004', 'Persist user favorites');

COMMIT;
