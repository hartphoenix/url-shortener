# URL Shortener

Systems engineering exercise: a URL shortener (Bit.ly / TinyURL clone).
Steel thread first, then progressive enhancement.

## Architecture

Single Express server, in-memory storage, two routes.

- **Write path:** POST /urls — accept long URL, generate Base62 short
  code (or accept custom), store mapping, return short URL.
- **Read path:** GET /:shortCode — look up mapping, return 302 redirect.

Storage is a `Map<string, string>` (shortCode → longUrl). Sequential
integer counter feeds the Base62 encoder.

## Stack

- Runtime: `bun`
- Framework: Express (curriculum requirement)
- Language: TypeScript
- Observability: OTel LGTM (Docker container — grafana/otel-lgtm)
- Load testing: autocannon or k6

## Conventions

- Flat file structure in `src/` until complexity demands nesting
- Meaningful commit messages, commit working states frequently
- No frontend — API only. Test with curl or HTTP client.

## Build phases

Scaffold with full detail: `roger/learning/scaffolds/2026-03-30-url-shortener.md`

1. Project setup (Express + TypeScript)
2. Base62 encoding function
3. Write path (POST /urls)
4. Read path (GET /:shortCode) with 302 redirect
5. Validation and edge cases
6. OTel LGTM observability (Docker)
7. Load testing
8. Go Deeper: persistence, analytics, or caching (pick one)

## Key decisions

- **302 not 301** — temporary redirect so every click hits the server
  (analytics visibility, link mutability).
- **Base62 not Base64** — `+`, `/`, `=` break in URL paths.
- **In-memory first** — the steel thread proves the API contract.
  Database is a storage swap, not an architecture change.
- **OTel is optional until it works** — if Docker blocks progress,
  skip to load testing and come back.

## What this is not

This is not a distributed system. No sharding, no replication, no
message queues, no Redis (unless you reach Phase 8). The video
reference (Jordan Has No Life) shows where this architecture goes
at scale. The build starts at single-server.
