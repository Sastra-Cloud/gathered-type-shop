# Gathered Type Shop

A self-hosted bookshop with a public catalog, checkout, staff workspace and browser-based point of sale. Includes print and digital editions, inventory, order fulfillment, receipts, and cash sales. A fresh installation starts with an empty catalog.

## Set up with a coding agent

Paste this into a coding agent from a clone of this repository:

> Read README.md and AGENTS.md, then install Gathered Type Shop in this checkout. Use the supplied Compose services for a fresh local PostgreSQL database and Mailpit. Copy .env.example to .env and generate local secrets and a bootstrap password. Run pnpm install --frozen-lockfile, pnpm release, pnpm seed, pnpm build, and pnpm start. Verify the shop opens in English with an empty catalog, check readiness and Staff sign-in, then give me the local URLs and the location of the bootstrap credentials. Use mock payments and keep sample content out of the installation.

The [language guide](docs/languages.md) covers storefront, Staff and POS translations, edition titles and fallbacks.

## Local setup

Install Node.js 24.22.3 or newer, pnpm 10.34.9, and Docker with Compose. Docker provides local PostgreSQL and Mailpit.

```sh
cp .env.example .env
pnpm install --frozen-lockfile
docker compose up -d --wait
pnpm release
pnpm seed
pnpm build
pnpm start
```

Before running `pnpm seed`, set `BOOTSTRAP_EMAIL` and `BOOTSTRAP_PASSWORD` in `.env`. The password must have at least 14 characters. For a local-only session, the example database and mail settings already match Compose. Generate random values for `PAYLOAD_SECRET` and `JOB_TOKEN` with `openssl rand -hex 32`.

- Open [the storefront](http://localhost:3210). The root opens the English catalog. The checkout uses mock payments and email goes to [Mailpit](http://localhost:18025).
- Sign in at [Staff](http://localhost:3210/staff), add a book under **Catalog**, enable its English listing, and add stock for print products. Configure the shop address, opening hours, receipt identity, payment methods and other options under **Settings**. Publish policy pages using the corresponding footer slugs.
- Open [POS](http://localhost:3210/pos/index.html) once signed in. Run `pnpm jobs:run` with the server running to process due tasks such as email and reservation expiry.
- For development, run `pnpm pos:build` before `pnpm dev` if testing POS. For an existing install, run `pnpm release` again after schema changes.

## Configuration and hosting

Set the application environment in your host before running migrations or starting the server. Use a dedicated PostgreSQL database, persistent storage for `media/`, and an HTTPS origin in `APP_URL` with `APP_ENV=production`. Schedule `pnpm jobs:run` against the running instance. The included Dockerfile builds the standalone server and optional book mockup renderer. The container runs migrations at start and has a separate bootstrap command, `pnpm seed`. Monitor `/shop-api/health/live` and `/shop-api/health/ready`.

The storefront supports English and Khmer on a single origin. Set both `SHOP_EN_URL` and `SHOP_KM_URL` for separate hosts. Set `SHOP_STOREFRONT_LOCALES=es` to enable the Spanish storefront, and `SHOP_STOREFRONT_DEFAULT=es` to open it on the application origin. Use settings for staff and POS language preferences. The commerce model uses USD, with optional KHR cash handling and support for ABA PayWay where configured.

To change the storefront name, icons, and POS name, edit `src/domain/brand.json` and replace the assets it references in `public/brand/`. Rebuild the app to update POS release assets. Shop contact and receipt details are editable from Staff. See [.env.example](.env.example) for optional integrations. Finance report delivery, audience synchronization, and Google Analytics need explicit configuration.

## Studio Paperback mockups

Install Rust using the version in `mockups/renderer/rust-toolchain.toml` and run `pnpm mockups:build` to enable store photos in the book editor. The Dockerfile includes the renderer. The Studio Paperback pack and thumbnail are checked in. Regenerate them with `node tools/generate-studio-paperback.mjs`.

## Checks

Run `pnpm test:build` and `pnpm typecheck`. Create a distinct database ending in `_test`, for example `docker compose exec -T postgres createdb -U shop shop_test`, then run:

```sh
TEST_DATABASE_URL=postgres://shop:local-shop-only@127.0.0.1:55432/shop_test pnpm test
```

The database tests recreate tables in that database. Use a disposable local shop and an isolated Mailpit when running browser checks. `pnpm mockups:test` runs the Rust renderer tests.

## License

Nathan Wells licenses the application and original Studio Paperback generator, assets and documentation under the [MIT License](LICENSE). See [asset notices](NOTICE.md) for the logo font, bundled fonts and UI source acknowledgments.
