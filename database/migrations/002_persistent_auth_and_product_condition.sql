-- Persistent Bearer sessions and product condition for the frontend catalog.
BEGIN;

CREATE TABLE public.auth_sessions (
    token_hash character(64) NOT NULL,
    user_id integer NOT NULL,
    created_at timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT auth_sessions_pkey PRIMARY KEY (token_hash),
    CONSTRAINT auth_sessions_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE
);

CREATE INDEX auth_sessions_user_id_idx ON public.auth_sessions (user_id);

ALTER TABLE public.products
    ADD COLUMN "condition" character varying(50) NOT NULL DEFAULT 'Nije navedeno';

INSERT INTO public.schema_migrations (version, description)
VALUES ('002', 'Persistent auth sessions and product condition');

COMMIT;
