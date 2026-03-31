---
date: 2026-03-30
source: https://github.com/fractal-nyc/bootcamp-monorepo/blob/main/curriculum/weeks/08-systems/sp2026/01-monday.md
video: https://www.youtube.com/watch?v=xFeWVugaouk (Jordan Has No Life — "Design a URL Shortener")
arcs: [http-and-apis, express-fundamentals, systems-design, deployment]
concepts: [base62-encoding, http-302-redirect, otel-lgtm-observability, load-testing, in-memory-storage, rest-api-design, docker-basics, express-routing, custom-shortcode-collision, metrics-latency-percentiles]
---

# Scaffold: URL Shortener (Systems Engineering Week — Monday)

## What this material covers

Build a URL shortener (like Bit.ly) starting from a single Express
server with in-memory storage. The steel thread is: accept a long URL,
return a short code, redirect when someone visits the short code. Then
instrument it with observability tooling and load-test it.

This is *structurally simpler* than what you built with Schelling
Points. No WebSocket layer, no real-time sync, no multiplayer state
machine. It's stateless HTTP request/response — the thing you already
understand at score 4 (statelessness, fetch-response-api). The video
that went over your head was about scaling this to a billion URLs and
100M users — that's the "Go Deeper" territory. The steel thread is a
single-server Express app with a Map.

The jargon wall you hit is systems-design-at-scale vocabulary:
sharding, consistent hashing, ZooKeeper, KGS, CAP theorem, QPS
estimation. None of that is needed for the steel thread. The video
is showing you where the road goes, not where you start.

**What this moves forward:** systems-design arc (new territory),
express-fundamentals (reps on routes + middleware), deployment arc
(Docker exposure via OTel stack).

## Concepts

### Solid — use as anchors

- **Statelessness** (score 4) — The URL shortener is the textbook
  stateless service. Each request is self-contained: short code in,
  redirect out. No sessions, no WebSocket connections, no game state.
  You know this.

- **Interface-as-contract** (score 5) — The API contract here is
  tiny: one POST, one GET. The short code is the contract between
  writer and reader. Same principle as your storage interface
  abstraction in chatbot.

- **REST API design** — You've designed API contracts for group
  projects. POST /urls returns a resource. GET /:shortCode retrieves
  and acts on it. Standard REST.

- **In-memory storage** — JavaScript Map. You've used in-memory state
  in every game project. The Map is the simplest possible "database."

- **Reference vs. value types** (score 4) — Map stores references.
  When you later swap Map for a real database, the API shape stays
  identical. The interface-as-contract principle in action.

### Growing — reinforcement opportunities

- **Express routing** (express-modular-architecture: 3, reps gap) —
  You've built Express routes before but need more independent reps.
  This project is a clean context for that: two routes, minimal
  middleware, no auth complexity.

- **HTTP redirect mechanics** (request-lifecycle: 3, conceptual gap) —
  You know HTTP request/response. A 302 redirect is: server responds
  with status 302 and a `Location` header; browser follows it. In
  Express: `res.redirect(url)`. 302 (temporary) vs 301 (permanent)
  matters because 301 gets cached by the browser — you'd lose
  analytics visibility. 302 means every click hits your server.

- **Primary key as lookup index** (relational-modeling: 4) — You
  understand foreign keys and relational modeling. Here, the short
  code *is* the primary key. The database is optimized for exactly
  the lookup you do most: short code → long URL. Same principle as
  your userId ownership pattern, applied to a simpler schema.

### New — connect to nearest known concept

- **Base62 encoding** — Converts a number to a string using 62
  characters (0-9, a-z, A-Z). It's base conversion — same math as
  converting decimal to binary, just with a bigger alphabet. 6
  characters of Base62 = 62^6 ≈ 56.8 billion unique codes. Why not
  Base64? Because `+`, `/`, and `=` break in URLs.

  *Bridge:* You know how `toString(16)` converts a number to hex.
  Base62 is the same operation with a custom alphabet string.

- **OTel LGTM (observability stack)** — Four tools in one Docker
  container: **L**oki (collects logs), **G**rafana (dashboard UI),
  **T**empo (distributed traces), **M**imir (time-series metrics).
  OpenTelemetry is the instrumentation SDK — you add it to your
  Express app, and it automatically collects latency, error rates,
  and request traces. Think of it as `console.log` that goes to a
  dashboard instead of the terminal.

  *Bridge:* You already debug with logs. This is structured,
  queryable logging with a visual dashboard.

- **Load testing** — Sending synthetic traffic to your server to see
  how it performs under pressure. Tools like `k6` let you write
  JavaScript scripts that simulate hundreds/thousands of concurrent
  users. "Realistic traffic" means: some URLs get hit way more than
  others (power law distribution — same phenomenon as the centroid
  degeneracy in Schelling Points, where common words dominate).

  *Bridge:* You've playtested Schelling Points with multiple
  browsers. Load testing is automated playtesting at scale.

- **Metrics: latency percentiles (p50/p95/p99)** — p50 is median
  response time. p99 means 99% of requests are faster than this
  value. The 1% slowest requests reveal your system's worst case.
  The curriculum asks you to measure these for your endpoints.

- **Docker basics** — You'll need to run the OTel LGTM container.
  One command: `docker run` with the right image. Your
  containerization-concepts score (2) gives you the mental model
  ("declarative spec → build → instance") — this is the first
  hands-on rep.

### Prerequisite gap — flag for attention

- **Docker installation and basics** (containerization-concepts: 2,
  reps gap) — The OTel LGTM stack runs in Docker. You understand
  the concept but have zero hands-on reps. You'll need Docker
  Desktop installed and running. The good news: it's one `docker run`
  command, not a Dockerfile build. If Docker becomes a blocker, you
  can defer observability to the end and build the core API first.

## Execution sequence

Ordered by conceptual dependency. Each phase builds on the last.
Time weights are approximate — spend more time where concepts are
new or growing.

**Diagram exercise.** Before each phase marked with **DIAGRAM**, draw
the system as you understand it *before writing code*. Medium is up
to you — paper, whiteboard, Excalidraw, ASCII in a markdown file,
or `/diagram` for a rendered Mermaid SVG. The diagram is the spec:
label every component, every data flow arrow, and every protocol.
If you can't draw it, you don't understand it yet. When you finish
the phase, check whether the diagram was accurate — mismatches are
signal about where your mental model is still forming.

---

### Phase 1: Project setup (~10 min)

**Concepts:** none new — solid ground

```
mkdir ~/Documents/GitHub/url-shortener && cd $_
bun init
# Install Express and types
bun add express
bun add -d @types/express typescript
# Init git
git init && gh repo create url-shortener --public --source=. --push
```

Set up `tsconfig.json`, create `src/` directory, basic Express server
listening on port 3000. Verify it runs with `bun run src/index.ts`.

---

### DIAGRAM 1: The steel thread

Before Phase 2, draw the system you're about to build (Phases 2-5).
This should show:

- The **client** (browser or curl) and what requests it sends
- The **Express server** and what it does with each request type
- The **in-memory Map** and what flows in and out of it
- The **Base62 encoder** and the **ID counter** — where they sit
  in the write path
- The **302 redirect** — what the response looks like (status code +
  Location header), and what the browser does when it receives it
- Both paths labeled: write path (POST /urls) and read path
  (GET /:shortCode)

This is the complete architecture for Phases 2-5. One server, one
storage, two routes. Everything that follows is code for this diagram.

---

### Phase 2: Base62 encoding (~20 min)

**Concepts:** base62-encoding (new)

Write a function: `encode(id: number): string` that converts a
numeric ID to a 6-character Base62 string. The algorithm:

1. Define the alphabet: `0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ`
2. Repeatedly divide by 62, take the remainder as an index into the
   alphabet
3. Pad to 6 characters

This is the core novelty. Understand it before moving on — it's the
same `%` and `Math.floor` pattern as any base conversion. Write a few
test cases: does `encode(0)` return `"000000"`? Does
`encode(62)` return `"000010"`?

Keep a counter (`let nextId = 1`) for generating sequential IDs.

### Phase 3: Write path — POST /urls (~20 min)

**Concepts:** express-routing (growing — reps), rest-api-design (solid)

- Accept `{ url: string, shortCode?: string }` in request body
- If custom `shortCode` provided and not taken → use it
- Otherwise → increment counter, encode to Base62
- Store mapping in a `Map<string, string>` (shortCode → longUrl)
- Return `{ shortCode, shortUrl: "http://localhost:3000/{shortCode}" }`

Don't forget `express.json()` middleware for body parsing.

### Phase 4: Read path — GET /:shortCode (~15 min)

**Concepts:** http-302-redirect (growing), express-routing (reps)

- Look up `shortCode` in the Map
- Found → `res.redirect(302, longUrl)` (or just `res.redirect(longUrl)` — Express defaults to 302)
- Not found → `res.status(404).json({ error: "Not found" })`

Test manually: create a short URL with POST, visit it in the browser,
watch it redirect. This is the moment the steel thread is alive.
Check it against Diagram 1 — does the actual request/response flow
match what you drew?

### Phase 5: Validation and edge cases (~15 min)

**Concepts:** custom-shortcode-collision (new but trivial)

- Validate the incoming URL (try `new URL(url)` — throws if invalid)
- Return 409 Conflict if a custom shortCode is already taken
- Return 400 Bad Request for missing/invalid URL

---

### DIAGRAM 2: Adding observability

Before Phase 6, redraw the system. Everything from Diagram 1 stays,
plus:

- The **OTel LGTM Docker container** as a separate box — it's a
  different process, not part of your Express app
- The **OTel SDK** inside your Express server — show it wrapping or
  sitting alongside your route handlers
- The **telemetry data flow**: what leaves your Express server
  (traces, metrics, logs), what protocol carries it (OTLP over
  HTTP on port 4318), and where it arrives (the collector inside the
  LGTM container)
- Inside the LGTM container: **Loki** (logs), **Tempo** (traces),
  **Mimir** (metrics), **Grafana** (dashboard UI)
- **You** looking at Grafana in a browser on a different port

Key question the diagram should answer: how does a single HTTP
request to your shortener become a data point on a Grafana dashboard?
Trace the full path.

---

### Phase 6: Docker + OTel LGTM observability (~45 min)

**Concepts:** docker-basics (prerequisite gap), otel-lgtm (new),
metrics-latency-percentiles (new)

This is the highest-new-concept phase. Sequence carefully:

1. **Install/verify Docker Desktop** — `docker --version`
2. **Run OTel LGTM container:**
   ```
   docker run -d --name lgtm \
     -p 3000:3000 -p 4317:4317 -p 4318:4318 \
     grafana/otel-lgtm
   ```
   (Note: port 3000 conflicts with your Express app — either change
   your app's port to 8080 or map Grafana to a different port like
   `-p 3001:3000`)
3. **Add OTel SDK to your app:**
   ```
   bun add @opentelemetry/api @opentelemetry/sdk-node \
     @opentelemetry/auto-instrumentations-node \
     @opentelemetry/exporter-metrics-otlp-http \
     @opentelemetry/exporter-trace-otlp-http
   ```
4. **Create instrumentation file** — OTel's Node SDK auto-instruments
   Express. You write a setup file that configures the exporter
   (sends data to the LGTM container on port 4318) and load it
   before your app starts.
5. **Open Grafana** (localhost:3001 or wherever you mapped it),
   explore metrics, look for request duration histograms.

If Docker is a wall, skip to Phase 7 and come back. The core API
works without observability.

After Phase 6, check Diagram 2: can you trace a request from curl
through your Express server, through the OTel SDK, through the
OTLP exporter, into the LGTM container, and onto a Grafana panel?
If any link in that chain is fuzzy, that's the gap.

---

### DIAGRAM 3: The system under load

Before Phase 7, redraw the system one more time. Everything from
Diagram 2 stays, plus:

- The **load tester** (autocannon or k6) as a separate client —
  distinct from you manually curling. Show it generating many
  concurrent connections
- The **traffic pattern**: which endpoints get hit, at what ratio
  (reads >> writes), with what distribution (some short codes get
  hammered, most don't)
- **Where bottlenecks might appear** — mark the points in the
  system where you'd expect to see latency increase or errors
  under heavy load. This is a prediction, not a fact. You'll
  check it against reality.

Key question: looking at this diagram, where is the single-threaded
Node.js event loop in the picture, and what happens to request N+1
while request N is being processed?

---

### Phase 7: Load testing (~30 min)

**Concepts:** load-testing (new)

```
bun add -d autocannon
# or: npm install -g k6
```

Write a script that:
1. Creates N short URLs (POST requests)
2. Hits random short codes (GET requests) with weighted distribution
   — some codes get hit 100x more than others (simulates viral links)
3. Ramps up concurrency: 10 → 50 → 200 concurrent connections

Observe: when does latency spike? When do you start seeing errors?
If OTel is running, watch the dashboard during the load test.
Compare what you see to the bottleneck predictions on Diagram 3.

---

### DIAGRAM 4: Go Deeper (before whichever enhancement you pick)

Before Phase 8, redraw the system with your chosen enhancement.
The architecture changes meaningfully for each option:

- **Database persistence** — the Map becomes a SQLite database on
  disk. Show the boundary between Express and the DB. What crosses
  it? (SQL queries, not Map.get calls.) What stays the same?
  (The API contract to the client.)
- **Click analytics** — a new data entity (Click) and a new
  endpoint. Show where click data gets written during the redirect
  path. Does recording a click slow down the redirect?
- **Caching (Redis)** — a new box between Express and the database.
  Show the read path: check Redis → miss → query DB → populate
  Redis → return. Show the write path: does it write to Redis, or
  only to the DB? (This is the write-around vs write-through
  decision from the video.)

---

### Phase 8: Go Deeper (stretch — pick one)

If the steel thread is solid, choose one enhancement:

- **Database persistence** — swap Map for SQLite (via better-sqlite3
  or Drizzle). The interface stays the same; the storage changes.
  This is the interface-as-contract principle you already know at
  score 5.
- **Click analytics** — record a click count (or full Click entity)
  on each redirect. Add a GET /urls/:shortCode/stats endpoint.
- **Caching** — add Redis between the app and database. Check cache
  first, fall through to DB on miss.

## Resurfaced gaps

Concepts from current-state that this project touches:

- **containerization-concepts** (score 2, reps gap) — OTel LGTM
  requires running a Docker container. First real hands-on rep.
- **request-lifecycle** (score 3, conceptual gap) — Two clean
  request paths (POST create, GET redirect) with middleware
  (json parsing, potentially logging). Simpler than auth middleware
  chains, good for solidifying the mental model.
- **express-modular-architecture** (score 3, reps gap) — Small
  enough project to build routes from scratch without scaffolding.

## Goal connection

Directly serves **sustainable income** goal (systems design
capability demonstration) and opens the **systems-design** arc.
The "design → build → instrument → measure → explain" discipline
from this week is the exact skill loop consulting work requires.

## Pre-work

- **Docker Desktop** — install and verify it runs (`docker run hello-world`). If you don't have it, do this before Phase 6.
- No other pre-work needed. The steel thread builds entirely on
  concepts you already have at score 3+.

## Jargon glossary (from the video)

Terms Jordan uses that you don't need for the steel thread, but
will encounter in "Go Deeper" and interviews:

| Term | Plain English |
|------|---------------|
| QPS (Queries Per Second) | How many requests your server handles per second |
| DAU (Daily Active Users) | Number of unique users per day |
| Sharding / Partitioning | Splitting your database across multiple machines |
| Consistent hashing | A way to distribute data across shards so adding a machine doesn't reshuffle everything |
| KGS (Key Generation Service) | A separate service that pre-generates unique short codes |
| ZooKeeper | Coordination service that assigns ID ranges to servers |
| CAP theorem | You can have Consistency + Availability + Partition tolerance — pick two |
| Write-around cache | Only cache on read, not on write. Good for read-heavy systems |
| LRU eviction | When cache is full, drop the Least Recently Used entry |
| Snowflake ID | Twitter's scheme for generating unique IDs across distributed servers |
| NoSQL | Databases optimized for key-value or document lookups, not relational joins |
| Celebrity problem | One viral URL getting so much traffic it overloads the server/cache shard holding it |
| Back-of-envelope estimation | Quick math to estimate storage, bandwidth, throughput needs |
| p99 latency | 99th percentile — the slowest 1% of requests |
| Read/write splitting | Separate servers for reads vs writes, scaled independently |
| Replication | Copying data to multiple machines for fault tolerance |
