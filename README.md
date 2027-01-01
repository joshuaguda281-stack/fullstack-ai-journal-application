# Memora

Memora is a responsive, full-stack personal journal built with Next.js, PostgreSQL, Drizzle ORM, and a native C++17 writing-analysis engine.

## Included

- Rich daily journal with headings, fonts, lists, quotes, links, highlighting, alignment, undo/redo, HTML export, moods, tags, favorites, search, and locations
- Browser speech-to-text for hands-free writing
- Sage AI companion with journal-aware prompts, reflections, title suggestions, and writing polish
- C++17 engine for word rhythm, sentiment signals, reading time, and keyword analysis
- Month calendar with journal pages, classes, and custom events
- Editable weekly subject timetable with `.ics` export and print layout
- Interactive OpenStreetMap memory map with place search, geolocation, and saved places
- Writing streaks, word goals, weekly analytics, and mood history
- Book discovery across Project Gutenberg and Open Library public-access editions, plus an admin-curated catalog of authorized reading and PDF links
- Personal saved bookshelf, an in-app Project Gutenberg reader, reading themes, and progress tracking
- Two complete public-domain short books included for offline reading
- Email/password accounts with private, per-account journals, plans, settings, and shelves
- JSON data export and persistent PostgreSQL storage

## Accounts and administrator

Set `ADMIN_EMAIL` to the email address that should receive administrator privileges when its account is created:

```env
ADMIN_EMAIL=admin@example.com
ADMIN_SETUP_TOKEN=replace-with-a-random-secret-at-least-32-characters-long
```

Create that account through the app's sign-up screen using the matching email and setup code. Both values are required; administrator status is assigned on registration and is not granted by a client-side setting. Keep the setup token secret and remove it from the deployment environment after creating the administrator. Users choose their own email and password (minimum 12 characters). Session cookies are HTTP-only and account passwords are stored as scrypt hashes. Email is the account identifier; this credentials flow does not send verification or password-reset emails.

The first administrator account also adopts any data created by the original single-user version of the app. All new journal pages, plans, locations, conversations, settings, and saved books are scoped to their signed-in owner. Configure HTTPS in production so session cookies are marked secure.

Administrators can add a title, source/rights record, and authorized reading or PDF URL to the shared catalog. Add only public-domain or openly licensed works, or material you have permission to distribute. The app links to the source; it does not copy or bypass access controls for copyrighted books.

## Library sources

Search checks Project Gutenberg through [Gutendex](https://gutendex.com/) and Open Library's public-access editions. Full-text reading inside Memora is currently provided for Project Gutenberg; other editions open at their source, where download options and regional rights are determined by that provider. Administrator-added PDF links also open directly from their authorized source.

## AI configuration

Sage works without configuration through a built-in reflective response engine. To connect an OpenAI-compatible chat model, set these server-side variables:

```env
OPENAI_API_KEY=your_key
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
```

The browser never receives the API key.

## C++ engine

The native source is in `cpp/lifeos_engine.cpp`. The Node.js API invokes the compiled `cpp/lifeos_engine` executable. If a binary is not present, the API attempts to compile the source into `/tmp` using `g++`; if compilation is unavailable, a TypeScript analyzer keeps the feature available.

Manual build:

```bash
g++ -std=c++17 -O2 cpp/lifeos_engine.cpp -o cpp/lifeos_engine
```

## Database

For a fresh database, apply the Drizzle schema with:

```bash
npx drizzle-kit push --force
```

For an existing pre-account database, run the account and library migration first, then reconcile the Drizzle schema if needed:

```powershell
psql "$env:DATABASE_URL" -v ON_ERROR_STOP=1 -f drizzle/0001_accounts_and_library.sql
```

In development, the app defaults to `postgresql://postgres:postgres@127.0.0.1:5432/app_db`, matching the Drizzle CLI configuration. Set `DATABASE_URL` to override it. Production requires `DATABASE_URL` to be set explicitly.

## Validation

```bash
npx next typegen
npm exec tsc -- --noEmit --pretty false
npm run build
```

Then call the platform `build_and_start` tool to verify the production server and `/api/health`.

## External services

Book discovery uses [Gutendex](https://gutendex.com/), [Open Library](https://openlibrary.org/), and curated authorized links; full texts for the in-app reader come from [Project Gutenberg](https://www.gutenberg.org/). Map tiles and place search use [OpenStreetMap](https://www.openstreetmap.org/) and Nominatim. External services require network access; built-in content and local writing features continue to work offline.