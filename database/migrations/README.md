# Database migrations

## Applying the initial schema

`001_initial_schema.sql` creates the PostgreSQL schema used by the current MarketLink development database. It creates all 23 application tables and records the applied version in `public.schema_migrations`.

Apply it once to a new, empty database from the repository root:

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/migrations/001_initial_schema.sql
```

The migration runs in one transaction. If a table already exists in `public`, it stops and rolls back instead of attempting to overwrite or silently accept an existing schema. Check `public.schema_migrations` to see which migration versions have been applied.

The current local `marketLink` database already has the schema and development data. Do not run this initial migration against that database. Existing databases must be compared with the migration before their baseline is recorded; this migration does not alter or adopt an existing schema.

## Schema source

The SQL captures the physical schema used by the development database and the seed data in PR #33. The detailed proposal in [`../README.md`](../README.md) and the ER model in [`../ER-DIAGRAM.md`](../ER-DIAGRAM.md) have known differences from that physical schema, including account fields, order and shipment columns, nullable fields, and some status constraints. Keep this migration aligned with the actual seed target; reconcile the model and documentation in a separate schema update before changing the baseline.

Never edit an already applied migration. Add a new, numbered SQL file for future schema changes.
