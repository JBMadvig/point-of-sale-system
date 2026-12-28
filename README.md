# Hundebassinet – POS & Inventory Management

A full-stack Point of Sale and inventory management system built with MongoDB, Fastify, React and Node.js, containerized with Docker.

## Current Features

- **Point of Sale** – QR login, live device status, last scanned product and logout. Basket and checkout are still in development.
- **Inventory API** – Track stock, pricing, categories, and total stock value for products (beer, wine, spirits, soda, etc.)
- **Authentication** – Email/password login with JWT, QR code-based login for POS devices, device activation flow
- **User management API** – Role-based access control (User, Admin, Sudo Admin), user avatars, balance tracking
- **Multi-currency support** – Per-user currency selection with live exchange rates (default: DKK)

- **And more to come**

## Tech Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| Frontend  | React 19, TypeScript, Tailwind CSS |
| Backend   | Fastify 5, Node.js 22, TypeScript   |
| Database  | MongoDB 7 (Replica Set)             |
| ORM       | Typegoose                           |
| Auth      | JWT, bcrypt                         |
| Runtime   | Docker, Docker Compose              |

## Getting Started

### Requirements

- [Docker Desktop](https://docs.docker.com/desktop/) (recommended) — includes Docker and Docker Compose
  Or: [Docker Engine](https://docs.docker.com/engine/install/) + [Compose plugin](https://docs.docker.com/compose/install/) (Linux)

### Run the app

```bash
git clone https://github.com/JBMadvig/point-of-sale-system.git
cd point-of-sale-system
cp .env.example .env
openssl rand -hex 32
```

Paste the generated value into `JWT_SECRET` in `.env`. Keep `SERVER_PORT=9001` for the supplied client proxies.

On a new local database, set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` (at least eight characters) to bootstrap the first sudo admin. Leave these fields empty for existing databases. Start the stack with

```bash
docker compose up --build
```

After the first successful login, clear both seed values and recreate the server container. Existing accounts are not modified. If you used the old default admin, change its password. Changing the signing secret invalidates previous login cookies.

The local services use these addresses.

| Service          | URL                                           |
|------------------|-----------------------------------------------|
| React frontend   | https://localhost:4200                         |
| Fastify API      | http://localhost:9001                         |
| MongoDB          | `mongodb://localhost:27017?directConnection=true` |

### Check the login and scan flow

Use two separate browser profiles or devices. The Vite development server uses a local HTTPS certificate. Allow camera access on both devices.

1. Open `/device` on the terminal and activate it with a sudo admin account.
2. Open `/unit/login` on the phone and sign in. Use the development machine's LAN address instead of localhost on a physical phone.
3. Scan the phone's QR code on the terminal. The phone should display the connected terminal's name.
4. Scan a product from the phone and check the last scan on the terminal. Log out on the terminal to return to the QR login screen.

Status tracks live connections on a single API instance. The inventory UI is a placeholder. When a QR code or barcode is new, the scanner closes and the terminal offers a form with the code already filled in. Any signed-in user can create a product with a new code. Only admins and sudo admins can create products without a code or open the inventory list.

### Run checks locally

Use Node 22 and a running local MongoDB 7. The server tests use a unique temporary database and drop only that database afterward. To use a different local test instance, set `TEST_MONGODB_URL`. The test suite supplies its own exchange rates.

```bash
(cd client && npm ci && npm run build && npm run lint)
(cd server && npm ci && npm test && npm run lint)
```

## Connecting to MongoDB with a UI tool

If you use [MongoDB Compass](https://www.mongodb.com/products/tools/compass) or a similar tool, connect with:

```
mongodb://localhost:27017?directConnection=true
```

> **Note:** The connection string in `.env` uses `mongodb://mongodb:27017` — that hostname only resolves inside the Docker network and will not work from your host machine.

The database runs as a single-node Replica Set to support Change Streams and Transactions. `directConnection=true` bypasses cluster discovery and connects directly.

## Project Structure

```
point-of-sale-system/
├── client/               # React frontend
│   └── src/
│       ├── pages/        # Phone and terminal screens
│       ├── providers/    # Authentication, device and socket state
│       └── shared/       # Components and types
├── server/               # Fastify API
│   └── src/
│       ├── routes/       # API endpoints (auth, users, items, currency, health)
│       ├── lib/          # MongoDB models, schemas, JWT/cookie helpers
│       └── services/     # WebSocket, currency exchange
├── docker-compose.yml
├── docker-entrypoint.sh  # MongoDB replica set initialization
└── .env.example
```

## Cleanup

Stop containers (data is preserved):

```bash
docker compose down
```

Stop containers and delete all data (volumes):

> **Warning: this permanently deletes the database.**

```bash
docker compose down -v
```
