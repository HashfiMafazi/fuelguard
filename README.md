# ⛽ FuelGuard

A full-stack, real-time telemetry and payments platform for smart fuel stations — the kind of system that sits behind IoT fuel dispensers, live station dashboards, and fast digital payments.

Built as a complete, containerized stack: a secure **TypeScript/Node.js API**, **PostgreSQL** for durable payment records, **Redis** for live sensor data, and a **Next.js/React** dashboard that streams pump telemetry in real time.

![FuelGuard dashboard — live pump flow chart](docs/dashboard.png)

---

## What it does

- **Accepts payments** from fuel pumps over a secure, API-key-protected endpoint and stores them durably in PostgreSQL (exact `NUMERIC` money, never floats).
- **Ingests live telemetry** (flow rate, tank level) from IoT dispensers into Redis, where readings auto-expire after 30s — fresh data or none, never stale.
- **Serves a live dashboard** that polls the API and draws a continuously updating flow chart, showing pump status (🟢 live / 🟡 idle / 🔴 unreachable).
- **Runs anywhere** as four orchestrated containers — one `docker compose up` boots the entire stack.

---

## Architecture

```
  IoT pump (simulated)
        │  POST /telemetry, POST /payments   (x-api-key)
        ▼
 ┌──────────────┐     writes money      ┌──────────────┐
 │   Backend    │ ────────────────────▶ │  PostgreSQL  │  durable ledger
 │ Express + TS │                       └──────────────┘
 │              │     live readings     ┌──────────────┐
 │              │ ────────────────────▶ │    Redis     │  volatile, 30s TTL
 └──────┬───────┘                       └──────────────┘
        │  GET /telemetry/:pumpId  (polled every 2s)
        ▼
 ┌──────────────┐
 │   Frontend   │  Next.js + React + Recharts live chart
 │  (browser)   │
 └──────────────┘
```

## Tech stack

| Layer        | Technology                                             |
| ------------ | ------------------------------------------------------ |
| Backend      | Node.js, Express 5, TypeScript, `pg`, `redis`, `cors`  |
| Data         | PostgreSQL 18 (durable), Redis 7 (in-memory, TTL)      |
| Frontend     | Next.js (App Router), React, Recharts, Tailwind CSS    |
| Infra        | Docker, Docker Compose (4 services, healthchecks)      |

---

## Quick start

**Requirements:** Docker + Docker Compose.

```bash
git clone https://github.com/HashfiMafazi/fuelguard.git
cd fuelguard
docker compose up --build
```

Then open:

- **Dashboard** → http://localhost:3001
- **API health** → http://localhost:3000/health

To see the dashboard come alive, stream simulated pump telemetry in another terminal:

```bash
./scripts/simulate-pump.sh          # or: ./scripts/simulate-pump.sh P-03
```

Watch the chart fill in live. Stop the script and the pump flips to 🟡 idle after ~30s as the Redis reading expires.

---

## API reference

| Method | Route                  | Auth        | Description                              |
| ------ | ---------------------- | ----------- | ---------------------------------------- |
| GET    | `/health`              | none        | Liveness check                           |
| POST   | `/payments`            | `x-api-key` | Record a payment (validated, persisted)  |
| POST   | `/telemetry`           | `x-api-key` | Push a live pump reading (Redis, 30s TTL)|
| GET    | `/telemetry/:pumpId`   | none        | Latest reading for a pump (404 if stale) |

Example — record a payment:

```bash
curl -X POST http://localhost:3000/payments \
  -H "Content-Type: application/json" \
  -H "x-api-key: super-secret-pump-key-123" \
  -d '{"pumpId": "P-07", "amount": 40.00}'
```

---

## Project structure

```
fuelguard/
├── docker-compose.yml       # orchestrates all 4 services
├── backend/                 # Express + TypeScript API
│   ├── server.ts            # routes, auth middleware, validation
│   ├── db.ts                # PostgreSQL connection pool
│   ├── redis.ts             # Redis client
│   ├── init.sql             # payments table schema (auto-run on first boot)
│   └── Dockerfile
├── frontend/                # Next.js dashboard
│   └── app/page.tsx         # live-polling telemetry chart
├── scripts/
│   └── simulate-pump.sh     # fake IoT dispenser (bash)
└── docs/
    └── dashboard.png
```

## Configuration

The Docker stack is self-contained — credentials are set in `docker-compose.yml` for the demo.
To run a service outside Docker, copy `.env.example` to `backend/.env` and adjust the values.

> ⚠️ The credentials in this repo are demo-only. A production deployment would inject secrets at runtime and restrict CORS to the known frontend origin.

---

## What this project demonstrates

- Designing and securing a REST API: middleware auth, input validation, correct HTTP status codes, SQL-injection-safe parameterized queries.
- Choosing the right store per data type — durable money in PostgreSQL, ephemeral telemetry in Redis with TTL expiry.
- Real-time UI: React state/effects, polling, and a live chart that re-renders only what changed.
- Containerizing a multi-service app with Docker Compose: private networking by service name, persistent volumes, healthchecks, and restart policies.

## License

MIT
