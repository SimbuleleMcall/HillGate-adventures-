# Hill Gate Adventure — Full-Stack Project

> Adventure Energy + Memories

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14, TypeScript, Tailwind CSS |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL 16 |
| Auth | JWT + Refresh Tokens (httpOnly cookies) |
| ORM | Prisma |
| Cache | Redis |
| Email | Nodemailer (SMTP) |
| Payments | PayFast (SA gateway) |
| File Storage | AWS S3 |
| Security | Helmet, CORS, rate-limit, bcrypt, Zod |
| Reverse Proxy | Nginx |
| Container | Docker + Docker Compose |

## Roles
- `super_admin` — Full system access
- `admin` — CMS, bookings, reports
- `manager` — Packages, pricing, staff view
- `staff` — Slot management, booking view
- `customer` — Book, pay, review

## Quick Start

```bash
# 1. Clone and install
git clone https://github.com/your-org/hillgate-adventure.git
cd hillgate-adventure

# 2. Environment
cp .env.example .env
# Fill in your credentials

# 3. Start all services
docker compose up -d

# 4. Run migrations + seed
npm run db:migrate
npm run db:seed

# 5. Frontend (dev)
cd frontend && npm install && npm run dev

# 6. Backend (dev)
cd backend && npm install && npm run dev
```

## Project Structure

```
hillgate/
├── frontend/          # Next.js app
├── backend/           # Express REST API
├── database/          # Migrations + seeds
├── nginx/             # Reverse proxy config
├── docker-compose.yml
└── .env.example
```
