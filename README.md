# Palenque

A brief description of what this project does and who it's for.

## Table of Contents

- [Installation](#installation)
- [Usage](#usage)
- [Contributing](#contributing)
- [License](#license)

## Installation

Instructions on how to install and set up the project (To be added soon).

## Local schema and image storage migration

Use a Supabase CLI compatible with this project’s configuration; version 2.115 was used for validation. For an existing local Supabase project, apply the schema migration without resetting its data, then migrate category and market images:

```sh
supabase migration up --local
npm run storage:migrate-categories -- --dry-run
npm run storage:migrate-categories
npm run storage:migrate-markets -- --dry-run
npm run storage:migrate-markets
```

Migration `20261204010000_category_unit_integer_keys.sql` preserves category and unit names and existing product relationships while replacing name-based keys with integer IDs. Migration `20261204020000_lookup_id_column_order.sql` places `id` first in both lookup tables while retaining their data, sequences, constraints, grants, and policies. The storage commands move each category image to `categories/category-images/<id>/<id>.<extension>` and each market image to `markets/market-images/<id>/<id>.<extension>`. They preserve the original bytes, verify SHA-256 hashes before updating database paths, and remove the original objects through the Storage API. Each command saves its own retry journal under ignored `supabase/.temp/` and can be rerun after interruption. They accept only a loopback Supabase URL and use the local runtime service-role key; `LOCAL_SUPABASE_URL` and `LOCAL_SUPABASE_SERVICE_ROLE_KEY` can override local connection settings.

To migrate only existing market images, run the two `storage:migrate-markets` commands above; this updates image paths while preserving market IDs and other details.

For a fresh local reset, seeds already reference the new paths. Restore the repository-backed images after resetting:

```sh
supabase db reset --local
npm run storage:restore
```

A reset replaces local database data; use the migration commands above to keep an existing project's rows.

Hosted deployment also requires the SQL migration and updated `vendor-products` and `popular-vendors` Edge Functions. Migrate hosted images using separate tooling that performs the same upload, hash verification, database-path update, and original-file cleanup steps. The included storage migration scripts intentionally reject hosted URLs.
