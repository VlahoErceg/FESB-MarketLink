# Database migrations

## Applying the initial schema

`001_initial_schema.sql` creates the PostgreSQL schema used by the current MarketLink development database. It creates all 23 application tables and records the applied version in `public.schema_migrations`.

Apply it once to a new, empty database from the repository root:

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/migrations/001_initial_schema.sql
```

The migration runs in one transaction. If a table already exists in `public`, it stops and rolls back instead of attempting to overwrite or silently accept an existing schema. Check `public.schema_migrations` to see which migration versions have been applied.

The current local `marketLink` database already has the schema and development data. Do not run this initial migration against that database. Existing databases must be compared with the migration before their baseline is recorded; this migration does not alter or adopt an existing schema.

## Applying subsequent migrations

Apply each numbered migration once, in order, to databases that already have the initial schema:

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/migrations/002_persistent_auth_and_product_condition.sql
```

Migration `002` adds persistent hashed Bearer sessions and the product condition field. Existing products receive the value `Nije navedeno`; development seed products are not assigned an invented condition.

Migration `003` makes an auction's starting price optional and adds an optional buy-now price. Apply it after `002`:

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/migrations/003_auction_buy_now.sql
```

Migration `004` stores favorites by user and product. Apply it after `003`:

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/migrations/004_user_favorites.sql
```

## Loading development data

After applying migrations, load the development accounts, categories and sample products:

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/seeds/development_seed.sql
```

The seed includes the three UI demo accounts documented in the backend README. Do not load development fixtures into a production database.

## Schema source

The SQL captures the physical schema used by the development database and the seed data in PR #33. The detailed proposal in [`../README.md`](../README.md) and the ER model in [`../ER-DIAGRAM.md`](../ER-DIAGRAM.md) have known differences from that physical schema, including account fields and order and shipment columns. Keep this migration aligned with the actual seed target; reconcile the model and documentation in a separate schema update before changing the baseline.

Never edit an already applied migration. Add a new, numbered SQL file for future schema changes.
