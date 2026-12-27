# SoftSkill AI — Backend

API-only Laravel backend for SoftSkill AI, served at `http://localhost:8000/api` (no Blade/Vite frontend; the React SPA lives in `../frontend`).
For full monorepo setup (frontend + backend), see the [root README](../README.md).

## Requirements

Requires PHP 8.3+ (CI runs 8.4) with `mbstring`, `intl`, `pdo_sqlite`/`sqlite3`, `bcmath`, `fileinfo`, and Composer.
SQLite is the local default; MySQL 8+ is supported for production (see `.env.cpanel.example`).

For community uploads, install [php-upload.ini](php-upload.ini) in the PHP configuration scan directory and reload PHP. The web server must also allow request bodies of at least 260 MiB.

## Quick start

```bash
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate
php artisan db:seed
php artisan serve
```

## Useful commands

- `composer test` — clear config and run the Pest test suite
- `composer api:export` — regenerate the OpenAPI document (`api.json`)
- `vendor/bin/pint` — format PHP code (`vendor/bin/pint --dirty --format agent` for changed files)
- `vendor/bin/phpstan analyse` — run Larastan static analysis
- `composer run dev` — start `php artisan dev` (API server + queue listener; no Vite process)
