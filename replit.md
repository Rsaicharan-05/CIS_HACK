# Monorepo: Sports Booking + Intelligent Website Change Detection

## Overview

This monorepo hosts two full-stack web applications sharing a single Express API backend and PostgreSQL database.

1. **College Sports Facility Booking & Tournament Tracker** — Manage sports facilities, bookings (with admin approval), and tournaments with auto-generated fixtures.
2. **Intelligent Website Change Detection System (WCD)** — Monitor websites for content changes, detect diffs, classify them (minor/major), send email alerts via Nodemailer, and view version history.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend (Sports Booking)**: React + Vite + Tailwind CSS + shadcn/ui (artifacts/sports-booking) at `/`
- **Frontend (WCD)**: React + Vite + Tailwind CSS + shadcn/ui (artifacts/wcd-app) at `/wcd/`
- **Backend**: Express 5 API server (artifacts/api-server)
- **Database**: PostgreSQL + Drizzle ORM (lib/db)
- **Authentication (Sports)**: JWT (bcryptjs + jsonwebtoken)
- **API codegen**: Orval (from OpenAPI spec in lib/api-spec/openapi.yaml)
- **WCD dependencies**: nodemailer, diff, node-cron, axios
- **Build**: esbuild (backend), Vite (frontend)

## WCD Features

- Add/edit/delete tracked website URLs
- Auto scheduler (every minute checks which sites need scanning per their interval)
- HTML diff using `diff` library — line-by-line comparison
- Change classification: minor (<20 lines, no keywords) vs major (20+ lines or keywords like price, launch, breaking)
- Email alerts via Nodemailer SMTP for major changes
- Full version history with snapshot timeline
- Diff viewer with colored line highlights (green=added, red=removed)
- Dashboard with stats: active sites, total snapshots, major changes today, recent activity

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server with all routes (sports + WCD)
│   ├── sports-booking/     # React + Vite frontend (College Sports Booking)
│   └── wcd-app/            # React + Vite frontend (Website Change Detection)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
└── scripts/                # Utility scripts
```

## Features

- **Authentication**: Register/login with JWT, role-based (user/admin)
- **Facilities**: Browse sports facilities (football, basketball, tennis, cricket, badminton, swimming)
- **Booking System**: Date/time slot booking with double-booking prevention; admin approval workflow
- **Admin Panel**: Manage facilities, approve/reject bookings, create tournaments, update match results
- **Tournament Module**: Create tournaments, join with teams, auto-generate round-robin fixtures, live leaderboard
- **Teams**: Create and manage sports teams

## Database Schema

Tables: users, facilities, bookings, tournaments, teams, team_members, fixtures, tournament_teams

## Demo Users

- Admin: admin@college.edu / password (any password from bcrypt hash `$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi`)
- User: john@student.edu / password

Note: The seeded password hash corresponds to the string "password". Use that to log in.

## API Routes

- `POST /api/auth/register` - Register
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Current user
- `GET/POST /api/facilities` - List/create facilities
- `GET/PUT/DELETE /api/facilities/:id` - Single facility CRUD
- `GET /api/facilities/:id/availability?date=YYYY-MM-DD` - Check slot availability
- `GET/POST /api/bookings` - List/create bookings
- `PATCH /api/bookings/:id/approve` - Approve booking (admin)
- `PATCH /api/bookings/:id/reject` - Reject booking (admin)
- `GET/POST /api/tournaments` - List/create tournaments
- `POST /api/tournaments/:id/join` - Join tournament
- `POST /api/tournaments/:id/generate-fixtures` - Generate fixtures (admin)
- `GET /api/tournaments/:id/leaderboard` - Tournament leaderboard
- `GET /api/tournaments/:id/fixtures` - Tournament fixtures
- `PATCH /api/fixtures/:id/result` - Update match result (admin)
- `GET/POST /api/teams` - List/create teams
- `GET /api/users` - List users (admin)
- `PATCH /api/users/:id/role` - Update user role (admin)

## Running

The app runs via pnpm workspace workflows:
- Frontend dev: `pnpm --filter @workspace/sports-booking run dev` (port from PORT env)
- Backend dev: `pnpm --filter @workspace/api-server run dev`
- DB push: `pnpm --filter @workspace/db run push`
- Codegen: `pnpm --filter @workspace/api-spec run codegen`
