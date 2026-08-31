# CHECKBOXES-WS

A real-time, multiplayer checkbox grid — inspired by the "1 million checkboxes" idea. Every visitor sees the same grid, and toggling a checkbox instantly syncs to everyone else connected, powered by WebSockets (Socket.IO) and Redis pub/sub.

## How it works

- An [Express](https://expressjs.com/) server serves a static front end (`public/index.html`) and exposes a `/checkboxes` endpoint that returns the current state of the grid.
- [Socket.IO](https://socket.io/) handles real-time communication between the server and connected clients.
- [Redis](https://redis.io/) (via `ioredis`) stores the checkbox state (`checkbox-state:v1`) so it persists across server restarts and is shared across connections, and is used for pub/sub so state changes are broadcast to every connected client.
- Basic per-socket rate limiting prevents a single client from spamming toggle events (a client must wait ~5.5 seconds between updates).
- The project ships with a `docker-compose.yml` that runs [Valkey](https://valkey.io/) (a Redis-compatible in-memory store) so you don't need to install Redis locally.

## Tech stack

- Node.js (ESM) + [Express 5](https://expressjs.com/)
- [Socket.IO](https://www.npmjs.com/package/socket.io)
- [ioredis](https://www.npmjs.com/package/ioredis) for Redis connectivity
- Vanilla HTML/CSS/JS front end
- [pnpm](https://pnpm.io/) as the package manager
- Docker Compose for local Redis/Valkey

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)
- [pnpm](https://pnpm.io/installation)
- [Docker](https://www.docker.com/) (to run Redis/Valkey locally), or a running Redis instance on `localhost:6379`

### 1. Clone the repo

```bash
git clone https://github.com/anubha45/CHECKBOXES-WS.git
cd CHECKBOXES-WS
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Start Redis (via Docker Compose)

```bash
docker compose up -d
```

This starts a Valkey instance on port `6379`.

### 4. Run the server

```bash
node index.js
```

By default the server listens on port `8000` (configurable via the `PORT` environment variable).

### 5. Open the app

Visit [http://localhost:8000](http://localhost:8000) in your browser. Open it in multiple tabs/windows to see checkbox state sync in real time.

## API

| Method | Route        | Description                                    |
|--------|--------------|-------------------------------------------------|
| GET    | `/health`    | Health check, returns `{ healthy: true }`       |
| GET    | `/checkboxes`| Returns the current state of all checkboxes     |

### WebSocket events

| Event                        | Direction         | Payload                        | Description                                  |
|-------------------------------|--------------------|---------------------------------|-----------------------------------------------|
| `client:checkbox:change`      | client → server    | `{ index, checked }`            | Client toggles a checkbox                     |
| `server:checkbox:change`      | server → client    | `{ index, checked }`            | Broadcast of a checkbox state change          |
| `server:error`                | server → client    | `{ error }`                     | Sent when a client is rate-limited            |

## Project structure

```
.
├── docker-compose.yml       # Valkey (Redis-compatible) service for local dev
├── index.js                 # Express + Socket.IO server entrypoint
├── redis-conncection.js     # Redis client setup (main, publisher, subscriber)
├── package.json
└── public/
    ├── index.html            # Front-end UI and client-side Socket.IO logic
    └── db.js
```

## Configuration

| Variable | Default | Description         |
|----------|---------|----------------------|
| `PORT`   | `8000`  | Port the server listens on |

Redis connection settings (host/port) are currently hardcoded to `localhost:6379` in `redis-conncection.js`.

## License

ISC
