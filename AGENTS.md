# Gathered Type Shop

Use the local setup in README.md. Start with a disposable PostgreSQL database and Mailpit. Use mock payments for local verification. Keep secrets, uploads, local database state and generated build output out of version control.

- `src/app` contains storefront, staff and API routes. Business rules are in `src/domain` and server operations in `src/server`.
- `database` contains shop SQL migrations. `src/migrations` contains Payload migrations. Add new migrations for schema changes to existing releases.
- The shop runtime uses both migration sets. Run `pnpm release` before starting a new instance.
- `src/pos` contains POS sources. `pnpm pos:build` regenerates its assets, and `pnpm build` includes that step.
- Use a distinct `*_test` database with `TEST_DATABASE_URL` for the Vitest suite.
