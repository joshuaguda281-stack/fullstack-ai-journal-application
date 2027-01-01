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
- Project Gutenberg catalog through Gutendex, a saved bookshelf, an in-app full-text reader, reading themes, and progress tracking
- Two complete public-domain short books included for offline reading
- JSON data export and persistent PostgreSQL storage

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

Apply the Drizzle schema with:

```bash
npx drizzle-kit push --force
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

Book discovery uses [Gutendex](https://gutendex.com/) and full texts come from [Project Gutenberg](https://www.gutenberg.org/). Map tiles and place search use [OpenStreetMap](https://www.openstreetmap.org/) and Nominatim. External services require network access; built-in content and local writing features continue to work offline.